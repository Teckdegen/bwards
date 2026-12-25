import { fulfillIwardsGiftCard } from "@/lib/cryptorefills/fulfill";
import { getTreasury } from "@/lib/cryptorefills/treasury";
import { createPublicClient, http, type Hex } from "viem";
import { ink } from "viem/chains";

import { evaluateWalletStock } from "@/lib/perks/holdings";
import { CLAIMS_CLOSED, tokenLive } from "@/lib/perks/token";
import { isStockId, REGIONS } from "@/lib/perks/stocks";
import {
  countClaimsThisMonth,
  insertPaidClaim,
  releaseStockThisMonth,
  releaseTreasury,
  reserveStockThisMonth,
  reserveTreasury,
  consumeNonce,
  storeReady,
} from "@/lib/store/claims";
import { claimMessage, PROOF_TTL_MS } from "@/lib/wallet/proof";


const DEFERRED = "You're eligible for a payout, but we can't process that now. Try again later.";
const PAUSED = "You're eligible! Payouts are paused while the treasury refills. Try again soon.";

/** USDC to set aside for a card: face value + ~5% for Cryptorefills pricing/FX, min $1. */
const costWithBuffer = (cardUsd: number) => Math.round((cardUsd + Math.max(1, cardUsd * 0.05)) * 100) / 100;

type Fail = { ok: false; code: string; message: string };
const fail = (code: string, message: string, status = 200) =>
  Response.json({ ok: false, code, message } satisfies Fail, { status });

const inkClient = createPublicClient({
  chain: ink,
  transport: http(process.env["INK_RPC_URL"] || "https://rpc-gel.inkonchain.com"),
});

/**
 * Instant claim (same flow as the reference app), mainnet only:
 * 0) Wallet signature: proves the caller owns the wallet (one-time nonce, 5 min)
 * 1) Ink balances × live prices → cardUsd
 * 2) Already claimed this club this month / monthly tier limit (Upstash)
 * 3) Treasury check (USDC after reservations + ETH gas) → Cryptorefills order + Base USDC pay
 * 4) Push paid row into History
 */
export async function POST(req: Request) {
  if (!tokenLive()) return fail("NOT_OPEN", CLAIMS_CLOSED, 503);
  let body: {
    wallet?: string;
    email?: string;
    stockId?: string;
    region?: string;
    nonce?: string;
    issuedAt?: string;
    signature?: string;
  };
  try {
    body = await req.json();
  } catch {
    return fail("BAD_INPUT", "Invalid request.", 400);
  }
  const wallet = String(body.wallet ?? "");
  const email = String(body.email ?? "").trim();
  const region = String(body.region ?? "US").toUpperCase();
  const stockId = body.stockId;

  if (!/^0x[a-fA-F0-9]{40}$/.test(wallet)) return fail("BAD_INPUT", "Invalid wallet.", 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("BAD_INPUT", "Enter a valid email.", 400);
  if (!isStockId(stockId)) return fail("BAD_INPUT", "Unknown stock.", 400);
  if (!REGIONS.some((r) => r.code === region)) return fail("BAD_INPUT", "Unsupported region.", 400);

  if (!storeReady()) return fail("NO_STORE", DEFERRED);

  // 0) Ownership: the wallet must have signed this exact claim with our one-time nonce.
  const signature = String(body.signature ?? "");
  if (!/^0x[0-9a-fA-F]+$/.test(signature)) return fail("NO_SIGNATURE", "Sign the message in your wallet to claim.", 401);
  const pending = await consumeNonce(wallet);
  if (!pending || pending.nonce !== body.nonce || pending.issuedAt !== body.issuedAt) {
    return fail("BAD_NONCE", "That signature expired. Tap claim again to sign a fresh one.", 401);
  }
  if (Date.now() - Date.parse(pending.issuedAt) > PROOF_TTL_MS) {
    return fail("BAD_NONCE", "That signature expired. Tap claim again to sign a fresh one.", 401);
  }
  const message = claimMessage({ wallet, stockId, email, region, nonce: pending.nonce, issuedAt: pending.issuedAt });
  let owner = false;
  try {
    // Handles normal wallets (ECDSA) and smart wallets like Coinbase Smart Wallet (ERC-1271 / ERC-6492).
    owner = await inkClient.verifyMessage({ address: wallet as Hex, message, signature: signature as Hex });
  } catch {
    owner = false;
  }
  if (!owner) return fail("BAD_SIGNATURE", "Signature doesn't match this wallet.", 401);

  let reward;
  try {
    reward = await evaluateWalletStock(wallet, stockId);
  } catch {
    return fail("BALANCE_READ", DEFERRED);
  }

  if (!reward.eligible || !reward.cardUsd || !reward.tier || !reward.walletTier) {
    return fail(
      "NO_TIER",
      reward.reason === "NO_STOCK"
        ? "Hold at least $100 of this stock to claim its gift card."
        : "Hold at least $250 of $IWARDS (and $100 of this stock) to unlock Access.",
    );
  }

  if (!(await reserveStockThisMonth(wallet, stockId))) {
    return fail("ALREADY_CLAIMED", "You already claimed this club's card this month.");
  }

  const usedThisMonth = await countClaimsThisMonth(wallet);
  const monthLimit = reward.walletTier.claimsPerMonth;
  if (usedThisMonth >= monthLimit) {
    await releaseStockThisMonth(wallet, stockId);
    return fail(
      "MONTHLY_LIMIT",
      `You've used your ${monthLimit} card${monthLimit === 1 ? "" : "s"} for this month on ${reward.walletTier.name}. New cards open on the 1st.`,
    );
  }

  // Payout only happens if the BASE_PAYOUT_PRIVATE_KEY wallet can cover it right now:
  // enough USDC (after other in-flight claims), ETH for gas, and Cryptorefills set up.
  const treasury = await getTreasury(true);
  const need = costWithBuffer(reward.cardUsd);
  if (!treasury.configured || !treasury.gasOk || treasury.availableUsd < need || !process.env["CRYPTOREFILLS_PARTNER_ID"]) {
    await releaseStockThisMonth(wallet, stockId);
    return fail("TREASURY_LOW", PAUSED);
  }
  const reservedTotal = await reserveTreasury(need);
  if (treasury.balanceUsd - reservedTotal < 0) {
    await releaseTreasury(need);
    await releaseStockThisMonth(wallet, stockId);
    return fail("TREASURY_LOW", PAUSED);
  }
  let fulfilled;
  try {
    fulfilled = await fulfillIwardsGiftCard({
      brandId: reward.brandId,
      faceValueUsd: reward.cardUsd,
      email,
      region,
      wallet,
      stockId,
    });
  } finally {
    await releaseTreasury(need);
  }
  if (!fulfilled.ok) {
    await releaseStockThisMonth(wallet, stockId);
    return fail(fulfilled.code, fulfilled.code === "INSUFFICIENT_USDC" ? PAUSED : fulfilled.message);
  }
  const result = fulfilled;

  await insertPaidClaim({
    wallet,
    stock_id: stockId,
    stock_name: reward.name,
    brand_name: reward.brandName,
    email,
    tokens: reward.tokens,
    hold_usd: reward.holdUsd,
    card_usd: result.cardFaceValue,
    reward_usd: reward.cardUsd,
    card_currency: result.cardCurrency,
    region,
    message: result.message,
    order_id: result.orderId,
    tx_hash: result.txHash,
  });

  return Response.json({
    ok: true,
    orderId: result.orderId,
    cardUsd: result.cardFaceValue,
    cardCurrency: result.cardCurrency,
    cardPhrase: result.cardPhrase,
    brandName: reward.brandName,
    message: result.message,
  });
}
