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
    default: "PegTag | Market-Verified Price Tags",
    template: "%s | PegTag",
  },
  description:
    "Market-verified price tags for volatile markets. Calculator, protected FX rates, analytics, and one shareable link. Built for serious merchants.",
  keywords: [
    "price tags",
    "market verified pricing",
    "exchange rate",
    "Naira",
    "merchant tools",
    "payment verification",
    "Nigeria",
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

        {/* pt-16 clears fixed header (h-16) — no extra top padding on pages */}
        <main className="min-h-screen pt-16">{children}</main>

        <Toaster position="top-center" richColors />
        <Analytics />
      </body>
    </html>
  );
}
