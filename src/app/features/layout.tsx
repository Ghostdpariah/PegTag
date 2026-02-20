import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Calculator & pricing formula, rate alerts, anti-griefing, trust score, dashboard analytics, and audit trail. Enterprise-grade infrastructure for merchants.",
};

export default function FeaturesLayout({
  children,
}: { children: React.ReactNode }) {
  return children;
}
