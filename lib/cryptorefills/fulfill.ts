/**
 * Bwards fulfillment — Cryptorefills gift card, funded by Base USDC treasury.
 *
 * Engine USD target → FX to local currency → closest denomination for brand+country.
 * Settlement is always USDC on Base via order.coin_amount.
 */
import {
  currencyForCountry,
  getBrandPackages,
  resolveDenomination,
} from "@/lib/cryptorefills/catalog";
import {
  cryptorefillsConfigured,
  crFetch,
  payoutConfigured,
} from "@/lib/cryptorefills/client";
import { convertUsdToLocal, formatCardPhrase } from "@/lib/cryptorefills/fx";
import { payOrderFromPayoutWallet } from "@/lib/cryptorefills/payout";

export type FulfillmentInput = {
  brandId: string;
  /** Engine target face value in USD (tier card). */
  faceValueUsd: number;
  email: string;
  region: string;
  wallet: string;
  stockId: string;
};

export type FulfillmentResult =
  | {
      ok: true;
      orderId: string;
      payUsdc: number;
      cardFaceValue: number;
      cardCurrency: string;
      /** e.g. "5 euros" */
      cardPhrase: string;
      txHash: string;
      message: string;
    }
  | {
      ok: false;
      code: string;
      message: string;
    };

const DEFERRED =
  "You're eligible for a payout, but we can't process that now. Try again later.";

export async function fulfillBwardsGiftCard(
  input: FulfillmentInput,
): Promise<FulfillmentResult> {
  if (!cryptorefillsConfigured() || !payoutConfigured()) {
    return { ok: false, code: "NOT_LIVE", message: DEFERRED };
  }

  if (!(input.faceValueUsd > 0)) {
    return {
      ok: false,
      code: "BAD_ALLOCATION",
      message: "Invalid gift card allocation from payout engine.",
    };
  }

  const country = input.region.toUpperCase();
  const coin = process.env["CRYPTOREFILLS_COIN"] || "USDC";
  const network = process.env["CRYPTOREFILLS_NETWORK"] || "Base";
  const currency = currencyForCountry(country);

  try {
    const brand = await getBrandPackages(input.brandId, country);
    if (!brand) {
      return { ok: false, code: "NO_PRODUCT", message: DEFERRED };
    }

    const targetLocal = await convertUsdToLocal(input.faceValueUsd, currency);

    const resolved = resolveDenomination({
      targetLocal,
      country,
      packages: brand.packages,
      range: brand.range,
    });

    if (!resolved) {
      return { ok: false, code: "NO_DENOMINATION", message: DEFERRED };
    }

    const delivery: Record<string, unknown> = {
      beneficiary_account: input.email,
      brand_name: brand.name || input.brandId,
      family_name: input.brandId,
      country_code: country,
      denomination: resolved.denomination,
    };
    if (resolved.mode === "range") {
      delivery["product_value"] = resolved.productValue;
    }

    const orderBody = {
      country_code: country,
      family_name: input.brandId,
      brand_name: brand.name || input.brandId,
      denomination: resolved.denomination,
      ...(resolved.mode === "range"
        ? { product_value: resolved.productValue }
        : {}),
      coin,
      network,
      beneficiary_account: input.email,
      email: input.email,
      payment: {
        type: "via",
        payment_via: "USER_WALLET",
        coin,
        network,
      },
      deliveries: [delivery],
      lang: "en",
    };

    await crFetch({
      path: "/v5/orders/validations",
      method: "POST",
      body: orderBody,
    });

    const order = await crFetch<{
      id?: string;
      order_id?: string;
      wallet_address?: string;
      coin_amount?: number | string;
    }>({
      path: "/v5/orders",
      method: "POST",
      body: orderBody,
    });

    const payUsdc = Number(order.coin_amount);
    const payAddress = order.wallet_address as `0x${string}` | undefined;
    const orderId = order.id || order.order_id;

    if (!payAddress || !Number.isFinite(payUsdc) || !orderId) {
      return { ok: false, code: "ORDER_BAD", message: DEFERRED };
    }

    const paid = await payOrderFromPayoutWallet({
      to: payAddress,
      amountUsdc: payUsdc,
    });

    if (!paid.ok) {
      return { ok: false, code: paid.code, message: paid.message };
    }

    const cardPhrase = formatCardPhrase(resolved.value, resolved.currency);

    return {
      ok: true,
      orderId,
      payUsdc,
      cardFaceValue: resolved.value,
      cardCurrency: resolved.currency,
      cardPhrase,
      txHash: paid.txHash,
      message: `${cardPhrase} was sent to ${input.email}.`,
    };
  } catch {
    return { ok: false, code: "FULFILL_FAILED", message: DEFERRED };
  }
}
