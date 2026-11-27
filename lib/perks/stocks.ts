import { STOCK_DECIMALS, STOCKS as BASE_STOCKS, logoFor } from "@/app/lib/stocks";

export { STOCK_DECIMALS };

export type StockId = (typeof BASE_STOCKS)[number]["ticker"];

export type StockDef = {
  id: StockId;
  name: string;
  /** Coinbase-issued ERC-20 stock token on Base (8453). */
  address: `0x${string}`;
  /** Yahoo Finance symbol for the live USD price. */
  symbol: string;
  image: string;
  /** Cryptorefills gift card family for this club. Edit to taste. */
  brandId: string;
  brandName: string;
  /** Fallback USD per token if Yahoo + DexScreener both fail. */
  usdPerToken: number;
};

const EXTRA: Record<StockId, Pick<StockDef, "symbol" | "brandId" | "brandName" | "usdPerToken">> = {
  AAPLc: { symbol: "AAPL", brandId: "apple", brandName: "Apple", usdPerToken: 230 },
  NVDAc: { symbol: "NVDA", brandId: "steam", brandName: "Steam", usdPerToken: 180 },
  TSLAc: { symbol: "TSLA", brandId: "uber", brandName: "Uber", usdPerToken: 400 },
  AMZNc: { symbol: "AMZN", brandId: "amazon", brandName: "Amazon", usdPerToken: 220 },
  METAc: { symbol: "META", brandId: "meta-quest", brandName: "Meta Quest", usdPerToken: 700 },
  GOOGLc: { symbol: "GOOGL", brandId: "google-play", brandName: "Google Play", usdPerToken: 250 },
  MSFTc: { symbol: "MSFT", brandId: "xbox", brandName: "Xbox", usdPerToken: 500 },
  MSTRc: { symbol: "MSTR", brandId: "amazon", brandName: "Amazon", usdPerToken: 350 },
  SNDKc: { symbol: "SNDK", brandId: "best-buy", brandName: "Best Buy", usdPerToken: 60 },
  SPCXc: { symbol: "SPCX", brandId: "uber", brandName: "Uber", usdPerToken: 200 },
};

export const STOCKS: StockDef[] = BASE_STOCKS.map((s) => ({
  id: s.ticker,
  name: s.name,
  address: s.address as `0x${string}`,
  image: logoFor(s.ticker),
  ...EXTRA[s.ticker],
}));

export const STOCK_IDS = STOCKS.map((s) => s.id);

export function isStockId(v: unknown): v is StockId {
  return typeof v === "string" && (STOCK_IDS as string[]).includes(v);
}

export const REGIONS = [
  { code: "US", label: "United States", flag: "🇺🇸" },
  { code: "GB", label: "United Kingdom", flag: "🇬🇧" },
  { code: "CA", label: "Canada", flag: "🇨🇦" },
  { code: "DE", label: "Germany", flag: "🇩🇪" },
  { code: "FR", label: "France", flag: "🇫🇷" },
  { code: "AU", label: "Australia", flag: "🇦🇺" },
  { code: "NL", label: "Netherlands", flag: "🇳🇱" },
  { code: "ES", label: "Spain", flag: "🇪🇸" },
] as const;
