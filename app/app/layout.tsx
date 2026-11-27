import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./app.css";

export const metadata: Metadata = {
  title: "Bwards App",
  description: "Connect your wallet and claim gift cards from your $BWARDS + stock holdings on Base.",
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return children;
}
