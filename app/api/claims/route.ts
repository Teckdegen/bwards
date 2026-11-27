import { listClaimsForWallet } from "@/lib/store/claims";


export async function GET(req: Request) {
  const wallet = new URL(req.url).searchParams.get("wallet") ?? "";
  if (!/^0x[a-fA-F0-9]{40}$/.test(wallet)) return Response.json([], { status: 400 });
  try {
    return Response.json(await listClaimsForWallet(wallet));
  } catch {
    return Response.json([]);
  }
}
