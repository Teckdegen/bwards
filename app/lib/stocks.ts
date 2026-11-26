/**
 * Coinbase-issued stock tokens on Base mainnet (chain 8453).
 * Source: base.org/stocks. Each address was checked on-chain: symbol() matches, decimals() = 8.
 * Splits/dividends are handled by an on-chain multiplier, so token balance != share count over time.
 *
 * Logos live in /public/logos/<ticker>.svg. Apple, NVIDIA, Tesla, Meta, Google, Strategy and SpaceX
 * come from Simple Icons (CC0). Amazon, Microsoft and SanDisk are simple stand-ins; replace them
 * with official brand files when you have them.
 */
export const STOCK_DECIMALS = 8;

export const STOCKS = [
  { ticker: "AAPLc", name: "Apple", address: "0xb200000000000000000000C2e324d24d7eEcd1fb" },
  { ticker: "NVDAc", name: "NVIDIA", address: "0xb20000000000000000000078ee7ce2fE4908108C" },
  { ticker: "TSLAc", name: "Tesla", address: "0xb2000000000000000000001e800a7f5189430cD0" },
  { ticker: "AMZNc", name: "Amazon", address: "0xb200000000000000000000d9192b6B456483C2E8" },
  { ticker: "METAc", name: "Meta", address: "0xb2000000000000000000008bC8786B856E61707C" },
  { ticker: "GOOGLc", name: "Alphabet", address: "0xb2000000000000000000002D0BA3164cc74f58B7" },
  { ticker: "MSFTc", name: "Microsoft", address: "0xB200000000000000000000Ab99cFa739E253872B" },
  { ticker: "MSTRc", name: "Strategy", address: "0xb2000000000000000000004884b426556b92883d" },
  { ticker: "SNDKc", name: "SanDisk", address: "0xb200000000000000000000397293Cb8cda9a10c5" },
  { ticker: "SPCXc", name: "SpaceX", address: "0xb2000000000000000000007b9fcbd005511aCBd5" },
] as const;

export type Ticker = (typeof STOCKS)[number]["ticker"];

export const logoFor = (ticker: string) => `/logos/${ticker}.svg`;

/** Tier comes from the USD value of the stock held in that club. */
export const TIERS = [
  { name: "Access", hold: "$100", card: "$5", extra: "Monthly gift card" },
  { name: "Plus", hold: "$500", card: "$25", extra: "Gift card + member drops" },
  { name: "Black", hold: "$1,500", card: "$75", extra: "Gift card + research calls" },
  { name: "Reserve", hold: "$5,000", card: "$250", extra: "Everything + early access" },
] as const;

/** Deterministic, decorative sparkline points (not market data). */
export function sparkline(seed: number, n = 28, w = 120, h = 36, trend = 0.4) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let v = 0.5;
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    v = Math.min(0.95, Math.max(0.05, v + (rnd() - 0.5 + trend * 0.04) * 0.22));
    pts.push(`${((i / (n - 1)) * w).toFixed(1)},${((1 - v) * h).toFixed(1)}`);
  }
  return pts.join(" ");
}
