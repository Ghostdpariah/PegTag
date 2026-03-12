// src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { SiteHeader } from "@/components/SiteHeader"; // ✅ Use the smart header
import { AuthHashHandler } from "@/components/AuthHashHandler";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "PegTag | The Volatility-Proof Price Tag",
    template: "%s | PegTag",
  },
  description:
    "Buy abroad, sell in Nigeria? We protect your price from exchange rate volatility and your replacement cost so you can restock. One link, price under control.",
  keywords: [
    "price tags",
    "exchange rate",
    "Nigeria",
    "profit margin",
    "Naira",
    "merchant tools",
    "volatility",
    "payment verification",
  ],
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "PegTag",
  },
  twitter: {
    card: "summary_large_image",
  },
  icons: {
    icon: [{ url: "/icon", type: "image/png", sizes: "32x32" }],
    apple: [{ url: "/apple-icon", type: "image/png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={cn(
          "min-h-screen font-sans antialiased pb-[env(safe-area-inset-bottom)]",
          inter.variable,
          jetbrains.variable,
        )}
      >
        {/* ✅ Dynamic Header: Switches between Landing/Dashboard automatically */}
        <SiteHeader />
        {/* ✅ Handles magic link implicit flow: redirect to dashboard when auth tokens arrive in hash */}
        <AuthHashHandler />

        {/* pt clears fixed header (h-16) + safe-area on notched devices */}
        <main className="min-h-screen pt-[calc(4rem+env(safe-area-inset-top))] overflow-x-hidden">{children}</main>

        <Toaster position="top-center" richColors />
        <Analytics />
      </body>
    </html>
  );
}
