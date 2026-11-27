import { connection } from "next/server";

import { getTreasury } from "@/lib/cryptorefills/treasury";

/** Public, read-only view of the payout wallet so holders can see payouts are funded. */
export async function GET() {
  await connection();
  const t = await getTreasury();
  return Response.json({
    configured: t.configured,
    address: t.address,
    usdc: Math.floor(t.balanceUsd * 100) / 100,
    available: Math.floor(t.availableUsd * 100) / 100,
    gasOk: t.gasOk,
    payoutsOpen: t.payoutsOpen,
  });
}
