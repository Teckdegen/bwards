import { resolveClubTier, resolveTier, STOCK_MIN_USD, type ResolvedTier } from "@/lib/perks/tiers";
import type { StockId } from "@/lib/perks/stocks";

export type RewardResult = {
  stockId?: StockId;
  tokens: number;
  /** Stock position USD (price × tokens) */
  stockUsd: number;
  /** $IWARDS position USD */
  iwardsUsd: number;
  /** alias of stockUsd, stored on claim rows */
  holdUsd: number;
  /** Tier for this club (both gates). */
  tier: ResolvedTier;
  /** Wallet tier from $IWARDS alone (sets cards per month). */
  walletTier: ResolvedTier;
  cardUsd: number;
  eligible: boolean;
  reason?: "NO_IWARDS" | "NO_STOCK" | null;
};

/**
 * Monthly, dual-gated reward:
 *   Access  $250+ $IWARDS   + $100+ stock  → $5
 *   Plus    $1,000+         + $250+        → $10
 *   Black   $3,000+         + $500+        → $25
 *   Reserve $10,000+        + $1,000+      → $50 (2 cards / month)
 */
export function computeReward(input: {
  stockTokens: number;
  stockUsdPerToken: number;
  iwardsTokens: number;
  iwardsUsdPerToken: number;
}): RewardResult {
  const stockUsd = Math.max(0, input.stockTokens) * Math.max(0, input.stockUsdPerToken);
  const iwardsUsd = Math.max(0, input.iwardsTokens) * Math.max(0, input.iwardsUsdPerToken);
  const walletTier = resolveTier(iwardsUsd);
  const tier = resolveClubTier(iwardsUsd, stockUsd);
  const base = { tokens: input.stockTokens, stockUsd, iwardsUsd, holdUsd: stockUsd, walletTier };

  if (!walletTier) return { ...base, tier: null, cardUsd: 0, eligible: false, reason: "NO_IWARDS" };
  if (!tier || stockUsd < STOCK_MIN_USD) return { ...base, tier: null, cardUsd: 0, eligible: false, reason: "NO_STOCK" };
  return { ...base, tier, cardUsd: tier.card, eligible: true, reason: null };
}
