import type { Metadata } from "next";
import { Barlow_Condensed } from "next/font/google";
import { SmartRcClient } from "@/components/card/smart-rc-client";

const barlowCondensed = Barlow_Condensed({
  variable: "--font-card-condensed",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "2026 Smart RC Rider Card | tripmeter",
  description:
    "Create your interactive 2026 motorcycle Rider & Machine card and export a 9:16 PNG for Instagram Story and WhatsApp Status. Free, local-only, no login.",
  alternates: {
    canonical: "https://tripmeter-five.vercel.app/card/2026",
  },
  openGraph: {
    title: "2026 Smart RC Rider Card | tripmeter",
    description:
      "Flip your 2026 bike recap card, get a bike-tailored roast, and share a crisp 9:16 story on Instagram and WhatsApp.",
    url: "https://tripmeter-five.vercel.app/card/2026",
    siteName: "tripmeter",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "2026 Smart RC Rider Card | tripmeter",
    description:
      "Create your flippable 2026 Rider & Machine card and share 9:16 to Instagram & WhatsApp. Zero login.",
  },
};

export default function Card2026Page() {
  return (
    <div className={barlowCondensed.variable}>
      <SmartRcClient />
    </div>
  );
}
