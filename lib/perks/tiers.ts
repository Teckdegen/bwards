/**
 * Monthly reward tiers. Both sides gate the card:
 * - $BWARDS USD held (wallet-wide)
 * - Stock USD held in the club you claim from
 *
 * A club's tier is the highest tier where BOTH amounts clear the bar.
 * Example: $3,200 $BWARDS + $300 AMZNc → Plus ($10), because AMZNc is under Black's $500.
 */
export const STOCK_MIN_USD = 100;

export const BWARDS_TIERS = [
  { id: "access", name: "Access", bwardsHoldUsd: 250, stockMinUsd: 100, card: 5, claimsPerMonth: 1 },
  { id: "plus", name: "Plus", bwardsHoldUsd: 1_000, stockMinUsd: 250, card: 10, claimsPerMonth: 1 },
  { id: "black", name: "Black", bwardsHoldUsd: 3_000, stockMinUsd: 500, card: 25, claimsPerMonth: 1 },
  { id: "reserve", name: "Reserve", bwardsHoldUsd: 10_000, stockMinUsd: 1_000, card: 50, claimsPerMonth: 2 },
] as const;

export type BwardsTier = (typeof BWARDS_TIERS)[number];
export type BwardsTierId = BwardsTier["id"];
export type ResolvedTier = BwardsTier | null;

/** Wallet tier from $BWARDS alone — sets how many cards a month. */
export function resolveTier(bwardsUsd: number): ResolvedTier {
  let matched: ResolvedTier = null;
  for (const tier of BWARDS_TIERS) if (bwardsUsd >= tier.bwardsHoldUsd) matched = tier;
  return matched;
}

/** Club tier: highest tier where both $BWARDS and this stock clear the bar. */
export function resolveClubTier(bwardsUsd: number, stockUsd: number): ResolvedTier {
  let matched: ResolvedTier = null;
  for (const tier of BWARDS_TIERS) {
    if (bwardsUsd >= tier.bwardsHoldUsd && stockUsd >= tier.stockMinUsd) matched = tier;
  }
  return matched;
}

/** The next tier up from $BWARDS holdings, for "hold $X more" hints. */
export function nextTier(bwardsUsd: number) {
  return BWARDS_TIERS.find((t) => bwardsUsd < t.bwardsHoldUsd) ?? null;
}

/**
 * What it takes to get the next bigger card from one club:
 * how much more $BWARDS and how much more of the stock, in USD.
 */
export function nextUnlock(bwardsUsd: number, stockUsd: number) {
  const current = resolveClubTier(bwardsUsd, stockUsd);
  const tier = BWARDS_TIERS.find((t) => t.card > (current?.card ?? 0));
  if (!tier) return null;
  const needBwards = Math.max(0, tier.bwardsHoldUsd - bwardsUsd);
  const needStock = Math.max(0, tier.stockMinUsd - stockUsd);
  return { tier, needBwards, needStock, total: needBwards + needStock };
}
