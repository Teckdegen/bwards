import { CLAIMS_CLOSED, tokenLive } from "@/lib/perks/token";
import { issueNonce, storeReady } from "@/lib/store/claims";

/** Step 1 of a claim: get a one-time nonce to put in the message the wallet signs. */
export async function POST(req: Request) {
  let wallet = "";
  try {
    wallet = String(((await req.json()) as { wallet?: string }).wallet ?? "");
  } catch {
    /* fall through */
  }
  if (!/^0x[a-fA-F0-9]{40}$/.test(wallet)) return Response.json({ error: "Invalid wallet." }, { status: 400 });
  if (!tokenLive()) return Response.json({ error: CLAIMS_CLOSED }, { status: 503 });
  if (!storeReady()) return Response.json({ error: "Claims are not open yet." }, { status: 503 });
  return Response.json(await issueNonce(wallet));
}
