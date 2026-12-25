import { getTreasuryUsdcBalance, type TreasuryStatus } from "@/lib/cryptorefills/payout";
import { treasuryReserved } from "@/lib/store/claims";

export type TreasuryView = TreasuryStatus & {
  /** USDC minus what in-flight claims have reserved. */
  availableUsd: number;
  /** True when real (non-demo) payouts can go out right now. */
  payoutsOpen: boolean;
};

let cache: { at: number; view: TreasuryView } | null = null;

/** Cached ~20s so page loads don't hammer the RPC. Pass fresh=true right before paying. */
export async function getTreasury(fresh = false): Promise<TreasuryView> {
  if (!fresh && cache && Date.now() - cache.at < 20_000) return cache.view;
  let status: TreasuryStatus;
  try {
    status = await getTreasuryUsdcBalance();
  } catch {
    status = { configured: false, balanceUsd: 0, ethBalance: 0, gasOk: false, address: null, message: "Treasury unreachable" };
  }
  const reserved = await treasuryReserved().catch(() => 0);
  const availableUsd = Math.max(0, status.balanceUsd - reserved);
  const payoutsOpen =
    status.configured && status.gasOk && availableUsd >= 5 && Boolean(process.env["CRYPTOREFILLS_PARTNER_ID"]);
  const view = { ...status, availableUsd, payoutsOpen };
  cache = { at: Date.now(), view };
  return view;
}
