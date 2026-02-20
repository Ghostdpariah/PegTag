import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "Create a tag with our calculator, share one link, and let the buyer lock and pay. PegTag verifies the price and payment—no chasing.",
};

export default function HowItWorksLayout({
  children,
}: { children: React.ReactNode }) {
  return children;
}
