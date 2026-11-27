import { resolveClubTier, resolveTier, STOCK_MIN_USD, type ResolvedTier } from "@/lib/perks/tiers";
import type { StockId } from "@/lib/perks/stocks";

export type RewardResult = {
  stockId?: StockId;
  tokens: number;
  /** Stock position USD (price × tokens) */
  stockUsd: number;
  /** $BWARDS position USD */
  bwardsUsd: number;
  /** alias of stockUsd, stored on claim rows */
  holdUsd: number;
  /** Tier for this club (both gates). */
  tier: ResolvedTier;
  /** Wallet tier from $BWARDS alone (sets cards per month). */
  walletTier: ResolvedTier;
  cardUsd: number;
  eligible: boolean;
  reason?: "NO_BWARDS" | "NO_STOCK" | null;
};

/**
 * Monthly, dual-gated reward:
 *   Access  $250+ $BWARDS   + $100+ stock  → $5
 *   Plus    $1,000+         + $250+        → $10
 *   Black   $3,000+         + $500+        → $25
 *   Reserve $10,000+        + $1,000+      → $50 (2 cards / month)
 */
export function computeReward(input: {
  stockTokens: number;
  stockUsdPerToken: number;
  bwardsTokens: number;
  bwardsUsdPerToken: number;
}): RewardResult {
  const stockUsd = Math.max(0, input.stockTokens) * Math.max(0, input.stockUsdPerToken);
  const bwardsUsd = Math.max(0, input.bwardsTokens) * Math.max(0, input.bwardsUsdPerToken);
  const walletTier = resolveTier(bwardsUsd);
  const tier = resolveClubTier(bwardsUsd, stockUsd);
  const base = { tokens: input.stockTokens, stockUsd, bwardsUsd, holdUsd: stockUsd, walletTier };

  if (!walletTier) return { ...base, tier: null, cardUsd: 0, eligible: false, reason: "NO_BWARDS" };
  if (!tier || stockUsd < STOCK_MIN_USD) return { ...base, tier: null, cardUsd: 0, eligible: false, reason: "NO_STOCK" };
  return { ...base, tier, cardUsd: tier.card, eligible: true, reason: null };
}
