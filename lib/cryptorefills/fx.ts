/**
 * USD → local gift-card currency for denomination matching.
 * Settlement stays USDC; this only sizes the face value in EUR/GBP/etc.
 * Rates from Frankfurter (ECB); hardcoded fallbacks if unreachable.
 */

const TTL_MS = 60 * 60 * 1000; // 1 hour

type Cache = { at: number; rates: Record<string, number> };
let cache: Cache | null = null;

const FALLBACK: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.36,
  AUD: 1.53,
};

async function fetchUsdRates(): Promise<Record<string, number>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rates;

  try {
    const res = await fetch(
      "https://api.frankfurter.app/latest?from=USD&to=EUR,GBP,CAD,AUD",
      { signal: AbortSignal.timeout(8_000) },
    );
    if (!res.ok) throw new Error(`fx ${res.status}`);
    const json = (await res.json()) as { rates?: Record<string, number> };
    const rates: Record<string, number> = { USD: 1, ...(json.rates ?? {}) };
    cache = { at: Date.now(), rates };
    return rates;
  } catch {
    return { ...FALLBACK };
  }
}

/** How many units of `currency` equal 1 USD. */
export async function usdToLocalRate(currency: string): Promise<number> {
  const code = currency.toUpperCase();
  if (code === "USD") return 1;
  const rates = await fetchUsdRates();
  const n = rates[code] ?? FALLBACK[code];
  return Number.isFinite(n) && n! > 0 ? n! : 1;
}

/** Convert engine USD target → local face-value target. */
export async function convertUsdToLocal(
  usd: number,
  currency: string,
): Promise<number> {
  const rate = await usdToLocalRate(currency);
  return Math.round(usd * rate * 100) / 100;
}

/** Spoken currency name for success / history copy. */
export function currencyWord(amount: number, currency: string): string {
  const code = currency.toUpperCase();
  const n = Math.abs(amount);
  const plural = n !== 1;
  switch (code) {
    case "EUR":
      return plural ? "euros" : "euro";
    case "GBP":
      return plural ? "pounds" : "pound";
    case "CAD":
      return plural ? "Canadian dollars" : "Canadian dollar";
    case "AUD":
      return plural ? "Australian dollars" : "Australian dollar";
    case "USD":
    default:
      return plural ? "dollars" : "dollar";
  }
}

/** e.g. "5 euros", "1 pound", "25 dollars" */
export function formatCardPhrase(amount: number, currency: string): string {
  const n = Number(amount);
  const pretty = Number.isInteger(n)
    ? String(n)
    : n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return `${pretty} ${currencyWord(n, currency)}`;
}
