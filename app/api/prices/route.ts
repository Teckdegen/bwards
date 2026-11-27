import { connection } from "next/server";

import { getBwardsUsdPrice } from "@/lib/dexscreener/price";
import { getStockPrices } from "@/lib/perks/prices";


/** Live stock prices (Yahoo → DexScreener) + $BWARDS (DexScreener, Clanker v4 pool). */
export async function GET() {
  await connection();
  const [stocks, bwards] = await Promise.all([getStockPrices(), getBwardsUsdPrice()]);
  return Response.json({ stocks, bwards }, { headers: { "Cache-Control": "s-maxage=30, stale-while-revalidate=60" } });
}
