import {
  createPublicClient,
  createWalletClient,
  formatUnits,
  http,
  parseUnits,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";

/**
 * Base is used ONLY here: treasury USDC → Cryptorefills order address.
 * Stock + $BWARDS balances are also read on Base (see lib/perks/holdings.ts).
 */

const USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as const;

const erc20Abi = [
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "transfer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "decimals",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint8" }],
  },
] as const;

function rpcUrl() {
  return process.env["BASE_RPC_URL"] || "https://mainnet.base.org";
}

function payoutKey(): Hex | null {
  const raw = process.env["BASE_PAYOUT_PRIVATE_KEY"];
  if (!raw) return null;
  return (raw.startsWith("0x") ? raw : `0x${raw}`) as Hex;
}

/** Central treasury wallet — funds every Bwards gift-card payout. */
export async function payOrderFromPayoutWallet(input: {
  to: `0x${string}`;
  amountUsdc: number;
}): Promise<
  | { ok: true; txHash: Hex }
  | { ok: false; code: string; message: string }
> {
  const key = payoutKey();
  if (!key) {
    return {
      ok: false,
      code: "NO_PAYOUT_KEY",
      message:
        "You're eligible for a payout, but we can't process that now. Try again later.",
    };
  }

  const account = privateKeyToAccount(key);
  const transport = http(rpcUrl());
  const publicClient = createPublicClient({ chain: base, transport });
  const walletClient = createWalletClient({
    account,
    chain: base,
    transport,
  });

  const decimals = await publicClient.readContract({
    address: USDC_BASE,
    abi: erc20Abi,
    functionName: "decimals",
  });

  const amount = parseUnits(
    input.amountUsdc.toFixed(Math.min(6, decimals)),
    decimals,
  );

  const bal = await publicClient.readContract({
    address: USDC_BASE,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [account.address],
  });

  if (bal < amount) {
    return {
      ok: false,
      code: "INSUFFICIENT_USDC",
      message:
        "You're eligible for a payout, but we can't process that now. Try again later.",
    };
  }

  try {
    const txHash = await walletClient.writeContract({
      address: USDC_BASE,
      abi: erc20Abi,
      functionName: "transfer",
      args: [input.to, amount],
    });
    await publicClient.waitForTransactionReceipt({ hash: txHash });
    return { ok: true, txHash };
  } catch {
    return {
      ok: false,
      code: "TRANSFER_FAILED",
      message:
        "You're eligible for a payout, but we can't process that now. Try again later.",
    };
  }
}

/** Below this much ETH the treasury can't reliably pay gas for a USDC transfer on Base. */
export const MIN_GAS_ETH = 0.0002;

export type TreasuryStatus = {
  configured: boolean;
  balanceUsd: number;
  ethBalance: number;
  gasOk: boolean;
  address: string | null;
  message: string;
};

/** Live USDC + ETH balance of the payout wallet (the one behind BASE_PAYOUT_PRIVATE_KEY). */
export async function getTreasuryUsdcBalance(): Promise<TreasuryStatus> {
  const key = payoutKey();
  if (!key) {
    return { configured: false, balanceUsd: 0, ethBalance: 0, gasOk: false, address: null, message: "Payout wallet not configured" };
  }
  const account = privateKeyToAccount(key);
  const publicClient = createPublicClient({ chain: base, transport: http(rpcUrl()) });
  const [raw, decimals, wei] = await Promise.all([
    publicClient.readContract({ address: USDC_BASE, abi: erc20Abi, functionName: "balanceOf", args: [account.address] }),
    publicClient.readContract({ address: USDC_BASE, abi: erc20Abi, functionName: "decimals" }),
    publicClient.getBalance({ address: account.address }),
  ]);
  const ethBalance = Number(formatUnits(wei, 18));
  return {
    configured: true,
    balanceUsd: Number(formatUnits(raw, decimals)),
    ethBalance,
    gasOk: ethBalance >= MIN_GAS_ETH,
    address: account.address,
    message: "ok",
  };
}
