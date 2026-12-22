import { SafeAnalytics } from "@/components/analytics/safe-analytics";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteOdometerLoader } from "@/components/odometer/site-odometer-loader";
import { SwRegistrar } from "@/components/pwa/sw-registrar";
import "./globals.css";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#f1f3f4",
};

export const metadata: Metadata = {
  title: "tripmeter • Mobile Cockpit & PDI",
  description:
    "Mobile-first vehicle operating system and showroom PDI inspection",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [
      {
        url: "/tripmeter-primary-1024.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col">
        <SwRegistrar />
        <SiteOdometerLoader>{children}</SiteOdometerLoader>
        <SafeAnalytics />
      </body>
    </html>
  );
}
