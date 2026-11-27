import { STOCKS, type StockId } from "@/lib/perks/stocks";
import { getDexTokenUsdPrice } from "@/lib/dexscreener/price";

export type PriceMap = Record<StockId, number>;

type Cache = { at: number; prices: PriceMap };

let cache: Cache | null = null;
const TTL_MS = 60_000;

function envPrice(id: StockId): number {
  const n = Number(process.env[`${id.toUpperCase()}_USD`] || 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

async function fetchYahooPrice(symbol: string): Promise<number | null> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1d`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; Bwards/1.0)", Accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    chart?: { result?: Array<{ meta?: { regularMarketPrice?: number; previousClose?: number } }> };
  };
  const meta = json.chart?.result?.[0]?.meta;
  const price = meta?.regularMarketPrice ?? meta?.previousClose;
  return typeof price === "number" && price > 0 ? price : null;
}

/** Yahoo (underlying share) → DexScreener (the c-token on Base) → env → static fallback. */
export async function getStockPrices(): Promise<PriceMap> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.prices;

  const prices = {} as PriceMap;
  await Promise.all(
    STOCKS.map(async (s) => {
      let p: number | null = null;
      try {
        p = await fetchYahooPrice(s.symbol);
      } catch {
        /* next */
      }
      if (!p) {
        try {
          p = (await getDexTokenUsdPrice(s.address)) || null;
        } catch {
          /* next */
        }
      }
      prices[s.id] = p || envPrice(s.id) || s.usdPerToken;
    }),
  );

  cache = { at: Date.now(), prices };
  return prices;
}

export async function getStockPrice(id: StockId): Promise<number> {
  const all = await getStockPrices();
  return all[id] || 0;
}
