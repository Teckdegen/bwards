/**
 * Monthly reward tiers. Both sides gate the card:
 * - $IWARDS USD held (wallet-wide)
 * - Stock USD held in the club you claim from
 *
 * A club's tier is the highest tier where BOTH amounts clear the bar.
 * Example: $3,200 $IWARDS + $300 AMZNx → Plus ($10), because AMZNx is under Black's $500.
 */
export const STOCK_MIN_USD = 100;

export const IWARDS_TIERS = [
  { id: "access", name: "Access", iwardsHoldUsd: 250, stockMinUsd: 100, card: 5, claimsPerMonth: 1 },
  { id: "plus", name: "Plus", iwardsHoldUsd: 1_000, stockMinUsd: 250, card: 10, claimsPerMonth: 1 },
  { id: "black", name: "Black", iwardsHoldUsd: 3_000, stockMinUsd: 500, card: 25, claimsPerMonth: 1 },
  { id: "reserve", name: "Reserve", iwardsHoldUsd: 10_000, stockMinUsd: 1_000, card: 50, claimsPerMonth: 2 },
] as const;

export type IwardsTier = (typeof IWARDS_TIERS)[number];
export type IwardsTierId = IwardsTier["id"];
export type ResolvedTier = IwardsTier | null;

/** Wallet tier from $IWARDS alone — sets how many cards a month. */
export function resolveTier(iwardsUsd: number): ResolvedTier {
  let matched: ResolvedTier = null;
  for (const tier of IWARDS_TIERS) if (iwardsUsd >= tier.iwardsHoldUsd) matched = tier;
  return matched;
}

/** Club tier: highest tier where both $IWARDS and this stock clear the bar. */
export function resolveClubTier(iwardsUsd: number, stockUsd: number): ResolvedTier {
  let matched: ResolvedTier = null;
  for (const tier of IWARDS_TIERS) {
    if (iwardsUsd >= tier.iwardsHoldUsd && stockUsd >= tier.stockMinUsd) matched = tier;
  }
  return matched;
}

/** The next tier up from $IWARDS holdings, for "hold $X more" hints. */
export function nextTier(iwardsUsd: number) {
  return IWARDS_TIERS.find((t) => iwardsUsd < t.iwardsHoldUsd) ?? null;
}

/**
 * What it takes to get the next bigger card from one club:
 * how much more $IWARDS and how much more of the stock, in USD.
 */
export function nextUnlock(iwardsUsd: number, stockUsd: number) {
  const current = resolveClubTier(iwardsUsd, stockUsd);
  const tier = IWARDS_TIERS.find((t) => t.card > (current?.card ?? 0));
  if (!tier) return null;
  const needIwards = Math.max(0, tier.iwardsHoldUsd - iwardsUsd);
  const needStock = Math.max(0, tier.stockMinUsd - stockUsd);
  return { tier, needIwards, needStock, total: needIwards + needStock };
}
