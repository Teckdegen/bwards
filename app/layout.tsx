import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://bwards.vercel.app"),
  title: "Bwards",
  openGraph: { title: "Bwards", siteName: "Bwards", type: "website" },
  twitter: { card: "summary_large_image", title: "Bwards" },
  description: "Bwards turns the stocks you hold into gift cards and member perks every month. No selling, just holding.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
