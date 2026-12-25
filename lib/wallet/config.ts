import { WagmiAdapter } from "@reown/appkit-adapter-wagmi";
import { ink } from "@reown/appkit/networks";
import { createAppKit, type AppKit } from "@reown/appkit/react";
import { http } from "viem";
import type { Config } from "wagmi";

const projectId = process.env["NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID"] || "demo-project-id";

export const walletConnectConfigured = projectId !== "demo-project-id";

/** Wallets connect to Ink only: xStocks and $IWARDS live there. (The gift card treasury is on Base, server-side.) */
const networks = [ink] as const;

let wagmiAdapter: WagmiAdapter | null = null;
let appKit: AppKit | null = null;

export function getWagmiAdapter() {
  if (typeof window === "undefined") throw new Error("Wallet adapter is browser-only");
  if (!wagmiAdapter) {
    wagmiAdapter = new WagmiAdapter({
      networks: [...networks],
      projectId,
      transports: {
        [ink.id]: http(process.env["NEXT_PUBLIC_INK_RPC_URL"] || "https://rpc-gel.inkonchain.com"),
      },
    });
  }
  return wagmiAdapter;
}

export function getWagmiConfig(): Config {
  return getWagmiAdapter().wagmiConfig as Config;
}

export function ensureAppKit() {
  if (typeof window === "undefined") return null;
  if (appKit) return appKit;
  appKit = createAppKit({
    adapters: [getWagmiAdapter()],
    networks: [...networks],
    defaultNetwork: ink,
    projectId,
    metadata: {
      name: "iwards",
      description: "Hold $IWARDS + xStocks on Ink. Claim gift cards.",
      url: window.location.origin,
      icons: [`${window.location.origin}/logo.png`],
    },
    themeMode: "light",
    themeVariables: { "--w3m-accent": "#0052FF" },
    features: { analytics: false },
  });
  return appKit;
}

export function openConnect() {
  if (typeof window === "undefined") return;
  ensureAppKit()?.open();
}
