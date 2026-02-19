"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/landing/Navbar";
import { DashboardHeader } from "@/components/DashboardHeader";
import type { User } from "@supabase/supabase-js";

const MARKETING_PATHS = ["/", "/pricing", "/how-it-works", "/features", "/terms", "/privacy", "/help", "/support", "/protection"];

interface HeaderSwitcherProps {
  user: User | null;
  merchant: { subscription_tier?: string } | null;
}

export function HeaderSwitcher({ user, merchant }: HeaderSwitcherProps) {
  const pathname = usePathname();
  const isMarketingPage = MARKETING_PATHS.some(
    (p) => pathname === p || (p !== "/" && pathname?.startsWith(`${p}/`))
  );

  // Signed-in user on marketing page: show Navbar with Dashboard link
  if (user && isMarketingPage) {
    return <Navbar user={user} />;
  }

  // Signed-in user on app page: show Dashboard header
  if (user) {
    return <DashboardHeader user={user} merchant={merchant} />;
  }

  // Guest: show marketing Navbar
  return <Navbar />;
}
