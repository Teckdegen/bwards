/**
 * Live USD prices via DexScreener (chain slug: "base").
 * Clanker v5 tokens trade in a Uniswap v4 pool, which DexScreener indexes.
 * Prefer the highest-liquidity pair that lists the token as base.
 */
import { BWARDS_TOKEN_CA } from "@/lib/perks/token";

const DEX_CHAIN = "base";
const TTL_MS = 30_000;

type CacheEntry = { at: number; usd: number };
const priceCache = new Map<string, CacheEntry>();

type DexPair = {
  chainId?: string;
  priceUsd?: string | null;
  liquidity?: { usd?: number | null } | null;
  baseToken?: { address?: string } | null;
};

function envFallbackUsd(): number {
  const n = Number(process.env["BWARDS_USD"] || 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const liqUsd = (p: DexPair) => {
  const n = p.liquidity?.usd;
  return typeof n === "number" && Number.isFinite(n) ? n : 0;
};

const parseUsd = (raw: string | null | undefined) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

function usdFromPairs(token: string, pairs: DexPair[]): number {
  const want = token.toLowerCase();
  const onChain = pairs.filter((p) => !p.chainId || p.chainId.toLowerCase() === DEX_CHAIN);
  const asBase = onChain.filter((p) => p.baseToken?.address?.toLowerCase() === want);
  const pool = (asBase.length ? asBase : onChain)
    .filter((p) => parseUsd(p.priceUsd) > 0)
    .sort((a, b) => liqUsd(b) - liqUsd(a))[0];
  return pool ? parseUsd(pool.priceUsd) : 0;
}

async function fetchPairsForToken(token: string): Promise<DexPair[]> {
  const addr = token.toLowerCase();
  const urls = [
    `https://api.dexscreener.com/token-pairs/v1/${DEX_CHAIN}/${addr}`,
    `https://api.dexscreener.com/latest/dex/tokens/${addr}`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (compatible; Bwards/1.0)" },
        signal: AbortSignal.timeout(12_000),
        cache: "no-store",
      });
      if (!res.ok) continue;
      const body: unknown = await res.json();
      if (Array.isArray(body)) return body as DexPair[];
      if (body && typeof body === "object" && Array.isArray((body as { pairs?: unknown }).pairs)) {
        return (body as { pairs: DexPair[] }).pairs;
      }
    } catch {
      /* try next */
    }
  }
  return [];
}

/** USD per token from DexScreener on Base. */
export async function getDexTokenUsdPrice(token: string): Promise<number> {
  if (!/^0x[a-fA-F0-9]{40}$/.test(token)) return 0;
  const key = token.toLowerCase();
  const hit = priceCache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.usd;
  try {
    const usd = usdFromPairs(token, await fetchPairsForToken(token));
    if (usd > 0) {
      priceCache.set(key, { at: Date.now(), usd });
      return usd;
    }
  } catch {
    /* fall through */
  }
  return hit ? hit.usd : 0;
}

/** $BWARDS USD for the hardcoded Clanker CA. */
export async function getBwardsUsdPrice(): Promise<number> {
  const live = await getDexTokenUsdPrice(BWARDS_TOKEN_CA);
  return live > 0 ? live : envFallbackUsd() || 0;
}
