/**
 * $IWARDS on Ink. The token has not launched yet: paste its contract address into
 * IWARDS_TOKEN_CA when it does. While this is null, claims stay closed and nothing is paid out.
 */
export const IWARDS_TOKEN_CA: `0x${string}` | null = null;

export const IWARDS_TOKEN = {
  symbol: "IWARDS",
  name: "$IWARDS",
  address: IWARDS_TOKEN_CA as `0x${string}` | null,
  /** Check decimals() on the contract when the address goes in. */
  decimals: 18,
} as const;

export const tokenLive = () => IWARDS_TOKEN.address !== null;

export const CLAIMS_CLOSED = "Claims open when $IWARDS launches.";
