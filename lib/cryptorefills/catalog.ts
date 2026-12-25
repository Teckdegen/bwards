import { crFetch, type GiftCardSummary } from "@/lib/cryptorefills/client";

type RawBrand = Record<string, unknown>;

function asString(v: unknown) {
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

function asNumber(v: unknown) {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function logoFrom(raw: RawBrand) {
  const logo = raw["logo"] ?? raw["image"] ?? raw["image_url"];
  return typeof logo === "string" ? logo : null;
}

function packagesFrom(raw: RawBrand): GiftCardSummary["packages"] {
  const pkgs = raw["packages"] ?? raw["denominations"] ?? raw["products"];
  if (!Array.isArray(pkgs)) return [];
  return pkgs
    .map((p) => {
      if (typeof p === "number" || typeof p === "string") {
        const value = asNumber(p);
        if (value <= 0) return null;
        return { id: String(value), value, label: String(value) };
      }
      const row = (p ?? {}) as Record<string, unknown>;
      const value = asNumber(
        row["value"] ?? row["amount"] ?? row["denomination"] ?? row["face_value"],
      );
      const id = asString(row["id"] ?? row["sku"] ?? value);
      if (!id || value <= 0) return null;
      return {
        id,
        value,
        label: asString(row["label"] ?? row["name"]) || String(value),
      };
    })
    .filter(Boolean) as GiftCardSummary["packages"];
}

function rangeFrom(raw: RawBrand): GiftCardSummary["range"] {
  const range = raw["range"] ?? raw["product_range"];
  if (range && typeof range === "object") {
    const r = range as Record<string, unknown>;
    const min = asNumber(r["min"] ?? r["minimum"]);
    const max = asNumber(r["max"] ?? r["maximum"]);
    const step = asNumber(r["step"]) || 1;
    if (min > 0 && max >= min) return { min, max, step };
  }
  const min = asNumber(raw["min_value"] ?? raw["min"]);
  const max = asNumber(raw["max_value"] ?? raw["max"]);
  if (min > 0 && max >= min) {
    return { min, max, step: asNumber(raw["step"]) || 1 };
  }
  return null;
}

function mapBrand(raw: RawBrand): GiftCardSummary {
  const id = asString(
    raw["id"] ?? raw["family_name"] ?? raw["brand_name"] ?? raw["slug"] ?? raw["name"],
  );
  return {
    id,
    name: asString(raw["name"] ?? raw["title"] ?? id),
    countryCode: asString(raw["country_code"] ?? raw["country"]) || null,
    image: logoFrom(raw),
    inStock: raw["in_stock"] !== false,
    categories: Array.isArray(raw["categories"])
      ? raw["categories"].map(asString)
      : [],
    packages: packagesFrom(raw),
    range: rangeFrom(raw),
  };
}

/** ISO country → gift card face currency (local catalog). */
export const COUNTRY_CURRENCY: Record<string, string> = {
  US: "USD",
  GB: "GBP",
  CA: "CAD",
  AU: "AUD",
  DE: "EUR",
  FR: "EUR",
  NL: "EUR",
  ES: "EUR",
};

export function currencyForCountry(country: string) {
  return COUNTRY_CURRENCY[country.toUpperCase()] || "USD";
}

/**
 * Pick the available face value closest to the engine target.
 * Exact match wins; on a tie prefer the lower amount (safer for treasury).
 */
export function pickClosestValue(target: number, values: number[]): number | null {
  const clean = values.filter((v) => Number.isFinite(v) && v > 0);
  if (!clean.length) return null;
  let best = clean[0]!;
  for (const v of clean) {
    const d = Math.abs(v - target);
    const bd = Math.abs(best - target);
    if (d < bd || (d === bd && v < best)) best = v;
  }
  return best;
}

export type ResolvedDenomination =
  | {
      mode: "fixed";
      value: number;
      currency: string;
      /** Cryptorefills denomination string, e.g. "25 USD" */
      denomination: string;
    }
  | {
      mode: "range";
      value: number;
      currency: string;
      denomination: "range";
      productValue: number;
    };

/**
 * Resolve engine USD target → real Cryptorefills denomination for country.
 * Converts USD → local currency first, then picks closest fixed / range value.
 */
export function resolveDenomination(input: {
  /** Already converted to local currency units. */
  targetLocal: number;
  country: string;
  packages: Array<{ value: number }>;
  range: { min: number; max: number; step: number } | null;
}): ResolvedDenomination | null {
  const currency = currencyForCountry(input.country);
  const target = input.targetLocal;

  if (input.range) {
    const { min, max, step } = input.range;
    let value = Math.min(max, Math.max(min, target));
    if (step > 0) {
      value = Math.round(value / step) * step;
      value = Math.min(max, Math.max(min, value));
    }
    return {
      mode: "range",
      value,
      currency,
      denomination: "range",
      productValue: value,
    };
  }

  const closest = pickClosestValue(
    target,
    input.packages.map((p) => p.value),
  );
  if (closest == null) return null;

  return {
    mode: "fixed",
    value: closest,
    currency,
    denomination: `${closest} ${currency}`,
  };
}

export async function listGiftCardBrands(country = "US") {
  const data = await crFetch<{ data?: RawBrand[]; products?: RawBrand[] }>({
    path: `/v5/products/country/${encodeURIComponent(country)}?type=giftcard&lang=en`,
  });
  const rows = data.data ?? data.products ?? [];
  return rows.map(mapBrand).filter((b) => b.id);
}

export async function getBrandPackages(brandId: string, country = "US") {
  const cc = country.toUpperCase();
  try {
    const data = await crFetch<{
      data?: RawBrand[];
      products?: RawBrand[];
    } & RawBrand>({
      path: `/v5/products/country/${encodeURIComponent(cc)}?family_name=${encodeURIComponent(brandId)}&lang=en`,
    });
    const rows = data.data ?? data.products;
    if (Array.isArray(rows) && rows.length) {
      const mapped = rows.map(mapBrand);
      const hit =
        mapped.find(
          (b) =>
            b.id.toLowerCase() === brandId.toLowerCase() ||
            b.name.toLowerCase().includes(brandId.toLowerCase()),
        ) ?? mapped[0];
      if (hit && (hit.packages.length || hit.range)) return hit;
    }
    if (!rows) {
      const mapped = mapBrand(data);
      if (mapped.packages.length || mapped.range) return mapped;
    }
  } catch {
    /* fall through */
  }

  try {
    const data = await crFetch<RawBrand>({
      path: `/v5/products/${encodeURIComponent(brandId)}?country_code=${encodeURIComponent(cc)}`,
    });
    const mapped = mapBrand(data);
    if (mapped.packages.length || mapped.range) return mapped;
  } catch {
    /* fall through */
  }

  const all = await listGiftCardBrands(cc);
  return (
    all.find(
      (b) =>
        b.id.toLowerCase() === brandId.toLowerCase() ||
        b.name.toLowerCase().includes(brandId.toLowerCase()),
    ) ?? null
  );
}
