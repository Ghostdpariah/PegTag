import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import Header from "@/components/Header"; // ✅ 1. Import the Smart Header

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PegTag | Oracle-Verified Price Tags",
  description: "Secure pricing for volatile markets.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {/* ✅ 2. The Header lives here now. It will show on History, Create, and Home. */}
        <Header />

        <main className="min-h-screen">{children}</main>

        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
