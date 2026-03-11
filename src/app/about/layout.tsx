import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description:
    "PegTag is the intelligence layer between Nigerian merchants and currency fluctuation. We protect profit margins, not deposits.",
};

export default function AboutLayout({
  children,
}: { children: React.ReactNode }) {
  return children;
}
