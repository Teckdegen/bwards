import { connection } from "next/server";

import { getIwardsUsdPrice } from "@/lib/dexscreener/price";
import { getStockPrices } from "@/lib/perks/prices";


/** Live stock prices (Yahoo → DexScreener) + $IWARDS (DexScreener, once it is live). */
export async function GET() {
  await connection();
  const [stocks, iwards] = await Promise.all([getStockPrices(), getIwardsUsdPrice()]);
  return Response.json({ stocks, iwards }, { headers: { "Cache-Control": "s-maxage=30, stale-while-revalidate=60" } });
}
