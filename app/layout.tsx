import type { Metadata } from "next";
import "./globals.css";

/** The public site URL, hardcoded so share previews always point at perks.ink. */
const SITE_URL = "https://perks.ink";
const OG_IMAGE = { url: `${SITE_URL}/og.png`, width: 1200, height: 630, alt: "iwards" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "iwards",
  openGraph: { title: "iwards", siteName: "iwards", type: "website", url: SITE_URL, images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: "iwards", images: [OG_IMAGE.url] },
  description: "iwards gives you gift cards every month for holding xStocks on Ink. No selling, just holding.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
