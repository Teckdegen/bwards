/**
 * $BWARDS — Clanker v5 token on Base (hardcoded CA).
 * Live USD from DexScreener (Uniswap v4 pool).
 */
export const BWARDS_TOKEN_CA = "0x68a05A2230D24cB2b2E1bD6fF750f4c071bBccCC" as const;

export const BWARDS_TOKEN = {
  symbol: "BWARDS",
  name: "$BWARDS",
  address: BWARDS_TOKEN_CA as `0x${string}`,
  decimals: 18,
  /** Client fallback until the live price loads */
  usdPerToken: 0.00001,
} as const;

export const BWARDS_CLANKER_URL = `https://clanker.world/clanker/${BWARDS_TOKEN_CA}`;
