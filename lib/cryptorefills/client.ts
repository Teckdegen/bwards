function env(key: string, fallback = "") {
  return process.env[key] ?? fallback;
}

export type GiftCardSummary = {
  id: string;
  name: string;
  countryCode: string | null;
  image: string | null;
  inStock: boolean;
  categories?: string[];
  packages: Array<{ id: string; value: number; label?: string | null }>;
  range: { min: number; max: number; step: number } | null;
};

export type GiftCardOrderStatus =
  | "pending"
  | "paid"
  | "delivered"
  | "failed"
  | "refunded"
  | "expired";

export function cryptorefillsConfigured() {
  return Boolean(env("CRYPTOREFILLS_PARTNER_ID"));
}

export function payoutConfigured() {
  return Boolean(env("BASE_PAYOUT_PRIVATE_KEY"));
}

type CrFetchOpts = {
  path: string;
  method?: string;
  body?: unknown;
  ip?: string;
  ua?: string;
};

export async function crFetch<T = unknown>({
  path,
  method = "GET",
  body,
  ip,
  ua,
}: CrFetchOpts): Promise<T> {
  const partnerId = env("CRYPTOREFILLS_PARTNER_ID");
  if (!partnerId) throw new Error("Cryptorefills is not configured");

  const base = env("CRYPTOREFILLS_API_BASE", "https://api.cryptorefills.com");
  const version = env("CRYPTOREFILLS_APP_VERSION", "1.0.0");
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Cr-Application": partnerId,
      "X-Cr-Version": version,
      "X-Forwarded-For": ip || env("CRYPTOREFILLS_DEFAULT_IP", "0.0.0.0"),
      "User-Agent": ua || "Bwards/1.0",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Cryptorefills ${res.status}: ${text.slice(0, 240)}`);
  }

  return (await res.json()) as T;
}
