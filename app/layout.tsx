import type { Metadata } from "next";
import "./globals.css";

/** The public site URL, hardcoded so share previews always point at bwards.fun. */
const SITE_URL = "https://bwards.fun";
const OG_IMAGE = { url: `${SITE_URL}/og.png`, width: 1200, height: 630, alt: "Bwards" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Bwards",
  openGraph: { title: "Bwards", siteName: "Bwards", type: "website", url: SITE_URL, images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: "Bwards", images: [OG_IMAGE.url] },
  description: "Bwards turns the stocks you hold into gift cards and member perks every month. No selling, just holding.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
