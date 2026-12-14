import type { Metadata } from "next";
import "./globals.css";

/** The public site URL, hardcoded so share previews always point at bwards.fun. */
const SITE_URL = "https://bwards.fun";
const OG_IMAGE = { url: `${SITE_URL}/og.png`, width: 1200, height: 630, alt: "Trailr" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Trailr",
  openGraph: { title: "Trailr", siteName: "Trailr", type: "website", url: SITE_URL, images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: "Trailr", images: [OG_IMAGE.url] },
  description: "Trailr lets you go long or short on how movies perform. Perpetual futures priced on real box office, built on Base.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
