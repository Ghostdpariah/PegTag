"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ShieldAlert, Plus, HelpCircle, Bug, BarChart3, RefreshCw } from "lucide-react";
import { PegTagLogo } from "@/components/PegTagLogo";
import { cn } from "@/lib/utils";

const baseNavItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/disputes", label: "Disputes", icon: ShieldAlert },
  { href: "/dashboard/auto-refresh", label: "Volatility", icon: RefreshCw },
  { href: "/create", label: "New Tag", icon: Plus },
];

export function DashboardSidebar({ showCohortAnalytics = false }: { showCohortAnalytics?: boolean }) {
  const pathname = usePathname();
  const navItems = [
    ...baseNavItems,
    ...(showCohortAnalytics ? [{ href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 }] : []),
  ];

  return (
    <aside className="hidden lg:flex w-20 xl:w-64 flex-col bg-[#0f172a] text-white">
      <div className="p-5 xl:p-6 border-b border-white/5">
        <Link
          href="/dashboard"
          className="flex items-center gap-3 group"
        >
          <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center group-hover:bg-orange-500/30 transition-colors">
            <PegTagLogo size="sm" showText={false} theme="dark" />
          </div>
          <span className="hidden xl:block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
            PegTag
          </span>
        </Link>
      </div>

      <nav className="flex-1 p-3 xl:p-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }, i) => {
          const isActive =
            href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              style={{ animationDelay: `${i * 50}ms` }}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 xl:px-4 py-3.5 text-sm font-bold transition-all duration-200 group",
                isActive
                  ? "bg-orange-500 text-white shadow-lg shadow-orange-500/25"
                  : "text-slate-400 hover:bg-white/5 hover:text-white",
              )}
            >
              <Icon
                className={cn(
                  "w-5 h-5 shrink-0",
                  isActive ? "text-white" : "text-slate-500 group-hover:text-slate-300",
                )}
              />
              <span className="hidden xl:inline">{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/5 space-y-1">
        <a
          href="mailto:support@pegtag.io?subject=Support%20request"
          className="flex items-center gap-3 rounded-xl px-3 xl:px-4 py-3 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
        >
          <HelpCircle className="w-5 h-5 shrink-0" />
          <span className="hidden xl:inline">Support</span>
        </a>
        <a
          href="mailto:support@pegtag.io?subject=Bug%20report"
          className="flex items-center gap-3 rounded-xl px-3 xl:px-4 py-3 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
        >
          <Bug className="w-5 h-5 shrink-0" />
          <span className="hidden xl:inline">Report a bug</span>
        </a>
        <div className="hidden xl:block pt-2 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-600">
          Price Infrastructure
        </div>
      </div>
    </aside>
  );
}
