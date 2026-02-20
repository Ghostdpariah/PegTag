import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Free tier to start. Starter, Growth, and Business plans with more locks, Paystack, branding, and analytics. Transparent pricing for Nigerian merchants.",
};

export default function PricingLayout({
  children,
}: { children: React.ReactNode }) {
  return children;
}
