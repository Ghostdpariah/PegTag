// src/app/layout.tsx
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google"; // ✅ Added JetBrains Mono
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { Navbar } from "@/components/landing/Navbar";
import { cn } from "@/lib/utils";

// ✅ Optimized Font Loading
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "PegTag | Market-Verified Price Tags",
  description: "Secure pricing for volatile markets.",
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
          "min-h-screen font-sans antialiased",
          inter.variable,
          jetbrains.variable,
        )}
      >
        <Navbar />
        <main className="min-h-screen">{children}</main>
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
