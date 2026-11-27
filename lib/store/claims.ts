/**
 * Claim storage on Upstash Redis (replaces the reference app's Supabase table).
 *
 *   claim:{wallet}:{stock}:{month}  SET NX  — one card per club per month
 *   claims:{wallet}:{month}         INCR    — monthly tier limit (1, or 2 on Reserve)
 *   history:{wallet}              LPUSH   — paid history (last 50)
 *
 * Without UPSTASH_REDIS_REST_URL / _TOKEN it falls back to process memory,
 * which is fine for local testing only.
 */
import { Redis } from "@upstash/redis";


export type ClaimRow = {
  id: string;
  wallet: string;
  stock_id: string;
  stock_name: string;
  brand_name: string;
  email: string;
  tokens: number;
  hold_usd: number;
  card_usd: number;
  /** USD value of the card (engine target), for totals across currencies */
  reward_usd?: number;
  card_currency: string;
  region: string;
  status: "paid";
  message: string | null;
  order_id: string | null;
  tx_hash: string | null;
  created_at: string;
};

const DAY_S = 86_400;
/** Keys outlive the month they belong to by a few days. */
const MONTH_TTL_S = DAY_S * 35;

let redis: Redis | null | undefined;
/** Upstash's own names, or the ones Vercel's Upstash/KV integration injects. */
function redisEnv() {
  const url = process.env["UPSTASH_REDIS_REST_URL"] || process.env["KV_REST_API_URL"];
  const token = process.env["UPSTASH_REDIS_REST_TOKEN"] || process.env["KV_REST_API_TOKEN"];
  return url && token ? { url, token } : null;
}
export function redisConfigured() {
  return redisEnv() !== null;
}
/**
 * Real claims need Redis in production: memory is per server instance on Vercel,
 * so limits kept there could be dodged. Local dev can use memory.
 */
export function storeReady() {
  return redisConfigured() || process.env.NODE_ENV !== "production";
}
function getRedis(): Redis | null {
  if (redis !== undefined) return redis;
  const env = redisEnv();
  redis = env ? new Redis(env) : null;
  return redis;
}

/**
 * Treasury reservations: USDC promised to claims that are mid-payment.
 * Stops two claims at once both spending the same last dollars.
 */
const RESERVED_KEY = "treasury:reserved";
export async function reserveTreasury(usd: number): Promise<number> {
  const r = getRedis();
  if (r) {
    const total = Number(await r.incrbyfloat(RESERVED_KEY, usd));
    await r.expire(RESERVED_KEY, 600);
    return total;
  }
  const total = Number(memGet(RESERVED_KEY) ?? 0) + usd;
  mem.kv.set(RESERVED_KEY, { v: String(total), exp: Date.now() + 600_000 });
  return total;
}
export async function releaseTreasury(usd: number) {
  const r = getRedis();
  if (r) {
    const left = Number(await r.incrbyfloat(RESERVED_KEY, -usd));
    if (left <= 0.0001) await r.del(RESERVED_KEY);
    return;
  }
  const left = Math.max(0, Number(memGet(RESERVED_KEY) ?? 0) - usd);
  mem.kv.set(RESERVED_KEY, { v: String(left), exp: Date.now() + 600_000 });
}
export async function treasuryReserved(): Promise<number> {
  const r = getRedis();
  if (r) return Math.max(0, Number((await r.get<number>(RESERVED_KEY)) ?? 0));
  return Math.max(0, Number(memGet(RESERVED_KEY) ?? 0));
}

/** In-memory fallback (survives hot reloads via globalThis). */
type Mem = { kv: Map<string, { v: string; exp: number }>; lists: Map<string, string[]> };
const g = globalThis as unknown as { __bwardsMem?: Mem };
const mem: Mem = (g.__bwardsMem ??= { kv: new Map(), lists: new Map() });
const memGet = (k: string) => {
  const hit = mem.kv.get(k);
  if (!hit) return null;
  if (hit.exp < Date.now()) {
    mem.kv.delete(k);
    return null;
  }
  return hit.v;
};

function utcMonth() {
  return new Date().toISOString().slice(0, 7);
}
const w = (wallet: string) => wallet.toLowerCase();
const lockKey = (wallet: string, stockId: string) => `claim:${w(wallet)}:${stockId}:${utcMonth()}`;
const countKey = (wallet: string) => `claims:${w(wallet)}:${utcMonth()}`;
const historyKey = (wallet: string) => `history:${w(wallet)}`;

/** Reserve this month's slot for this club. false = already claimed this month. */
export async function reserveStockThisMonth(wallet: string, stockId: string): Promise<boolean> {
  const r = getRedis();
  if (r) return (await r.set(lockKey(wallet, stockId), "1", { nx: true, ex: MONTH_TTL_S })) === "OK";
  const k = lockKey(wallet, stockId);
  if (memGet(k)) return false;
  mem.kv.set(k, { v: "1", exp: Date.now() + MONTH_TTL_S * 1000 });
  return true;
}

/** Release the slot if fulfillment failed, so they can retry. */
export async function releaseStockThisMonth(wallet: string, stockId: string) {
  const r = getRedis();
  if (r) await r.del(lockKey(wallet, stockId));
  else mem.kv.delete(lockKey(wallet, stockId));
}

export async function countClaimsThisMonth(wallet: string): Promise<number> {
  const r = getRedis();
  if (r) return Number((await r.get<number>(countKey(wallet))) ?? 0);
  return Number(memGet(countKey(wallet)) ?? 0);
}

export async function insertPaidClaim(row: Omit<ClaimRow, "id" | "created_at" | "status">): Promise<ClaimRow> {
  const full: ClaimRow = {
    ...row,
    wallet: w(row.wallet),
    id: crypto.randomUUID(),
    status: "paid",
    created_at: new Date().toISOString(),
  };
  const r = getRedis();
  if (r) {
    await r
      .pipeline()
      .incr(countKey(row.wallet))
      .expire(countKey(row.wallet), MONTH_TTL_S)
      .lpush(historyKey(row.wallet), JSON.stringify(full))
      .ltrim(historyKey(row.wallet), 0, 49)
      .expire(historyKey(row.wallet), 60 * 60 * 24 * 365 * 5)
      .exec();
  } else {
    const n = Number(memGet(countKey(row.wallet)) ?? 0) + 1;
    mem.kv.set(countKey(row.wallet), { v: String(n), exp: Date.now() + MONTH_TTL_S * 1000 });
    const list = mem.lists.get(historyKey(row.wallet)) ?? [];
    list.unshift(JSON.stringify(full));
    mem.lists.set(historyKey(row.wallet), list.slice(0, 50));
  }
  return full;
}

/** Paid claims only — History UI. */
export async function listClaimsForWallet(wallet: string): Promise<ClaimRow[]> {
  const r = getRedis();
  const raw = r
    ? await r.lrange<string | ClaimRow>(historyKey(wallet), 0, 49)
    : (mem.lists.get(historyKey(wallet)) ?? []);
  const rows = raw.map((x) => (typeof x === "string" ? (JSON.parse(x) as ClaimRow) : x));

  return rows;
}

/**
 * Sign-in nonces: one per wallet, single use, 5 minutes.
 *   nonce:{wallet} → {"nonce","issuedAt"}
 */
export type NonceRecord = { nonce: string; issuedAt: string };
const nonceKey = (wallet: string) => `nonce:${w(wallet)}`;

export async function issueNonce(wallet: string): Promise<NonceRecord> {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const rec: NonceRecord = {
    nonce: Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(""),
    issuedAt: new Date().toISOString(),
  };
  const r = getRedis();
  if (r) await r.set(nonceKey(wallet), JSON.stringify(rec), { ex: 300 });
  else mem.kv.set(nonceKey(wallet), { v: JSON.stringify(rec), exp: Date.now() + 300_000 });
  return rec;
}

/** Returns the wallet's pending nonce and deletes it, so each signature works once. */
export async function consumeNonce(wallet: string): Promise<NonceRecord | null> {
  const r = getRedis();
  let raw: string | NonceRecord | null;
  if (r) raw = await r.getdel<string | NonceRecord>(nonceKey(wallet));
  else {
    raw = memGet(nonceKey(wallet));
    mem.kv.delete(nonceKey(wallet));
  }
  if (!raw) return null;
  return typeof raw === "string" ? (JSON.parse(raw) as NonceRecord) : raw;
}
