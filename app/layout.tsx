import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bwards — Hold to Earn",
  description: "Bwards turns the stocks you hold into gift cards and member perks every month. No selling, just holding.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
