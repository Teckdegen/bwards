/**
 * The exact text a holder signs before we pay. Built the same way on the client
 * (to sign) and the server (to verify), so nothing is parsed from user input.
 * Signing is free: it's a message signature, not a transaction.
 */
export function claimMessage(p: {
  wallet: string;
  stockId: string;
  email: string;
  region: string;
  nonce: string;
  issuedAt: string;
}) {
  return [
    "bwards.fun wants you to confirm you own this wallet to claim a gift card.",
    "",
    "Signing is free and does not send a transaction or move any tokens.",
    "",
    `Wallet: ${p.wallet}`,
    `Club: ${p.stockId}`,
    `Send card to: ${p.email}`,
    `Region: ${p.region}`,
    `Chain: Base (8453)`,
    `Nonce: ${p.nonce}`,
    `Issued At: ${p.issuedAt}`,
  ].join("\n");
}

/** How long a signed claim stays valid. */
export const PROOF_TTL_MS = 5 * 60_000;
