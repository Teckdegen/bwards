"use client";

import dynamic from "next/dynamic";

const Boot = () => (
  <div className="stake-page stake-page--boot">
    <p>Loading app…</p>
  </div>
);

/** Wallet/AppKit needs the DOM — never SSR this route (same as the reference's ssr: false). */
const App = dynamic(
  async () => {
    const [{ WalletProvider }, { AppShell }] = await Promise.all([
      import("@/lib/wallet/provider"),
      import("./AppShell"),
    ]);
    return function WalletApp() {
      return (
        <WalletProvider>
          <AppShell />
        </WalletProvider>
      );
    };
  },
  { ssr: false, loading: Boot },
);

export default function AppPage() {
  return <App />;
}
