import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./app.css";

export const metadata: Metadata = {
  title: "iwards app",
  description: "Connect your wallet and claim gift cards from your $IWARDS + xStocks holdings on Ink.",
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return children;
}
