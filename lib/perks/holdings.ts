import { createPublicClient, formatUnits, http, type Address } from "viem";
import { ink } from "viem/chains";

import { getIwardsUsdPrice } from "@/lib/dexscreener/price";
import { computeReward, type RewardResult } from "@/lib/perks/engine";
import { getStockPrice } from "@/lib/perks/prices";
import { STOCK_DECIMALS, STOCKS, type StockId } from "@/lib/perks/stocks";
import { IWARDS_TOKEN } from "@/lib/perks/token";

const erc20Abi = [
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
] as const;

function client() {
  return createPublicClient({ chain: ink, transport: http(process.env["INK_RPC_URL"] || "https://rpc-gel.inkonchain.com") });
}

export function getStock(id: StockId) {
  return STOCKS.find((s) => s.id === id) ?? null;
}

/** Read ERC-20 balance on Ink (xStocks + $IWARDS). */
async function readErc20(wallet: string, token: `0x${string}`, decimals = 18) {
  const raw = await client().readContract({
    address: token,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [wallet as Address],
  });
  return Number(formatUnits(raw, decimals));
}

export async function readStockTokens(wallet: string, stockId: StockId) {
  const stock = getStock(stockId);
  if (!stock) return 0;
  return readErc20(wallet, stock.address, STOCK_DECIMALS);
}

export async function readIwardsTokens(wallet: string) {
  if (!IWARDS_TOKEN.address) return 0;
  return readErc20(wallet, IWARDS_TOKEN.address, IWARDS_TOKEN.decimals);
}

/** Server-side truth for a claim: on-chain balances × live prices → reward. */
export async function evaluateWalletStock(
  wallet: string,
  stockId: StockId,
): Promise<RewardResult & { stockId: StockId; brandId: string; brandName: string; name: string }> {
  const stock = getStock(stockId)!;
  const [stockTokens, stockUsdPerToken, iwardsTokens, iwardsUsdPerToken] = await Promise.all([
    readStockTokens(wallet, stockId),
    getStockPrice(stockId),
    readIwardsTokens(wallet),
    getIwardsUsdPrice(),
  ]);

  const reward = computeReward({ stockTokens, stockUsdPerToken, iwardsTokens, iwardsUsdPerToken });
  return { ...reward, stockId, brandId: stock.brandId, brandName: stock.brandName, name: stock.name };
}
