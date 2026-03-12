// src/components/DashboardHeader.tsx
import Link from "next/link";
import { PegTagLogo } from "./PegTagLogo";
import { LayoutDashboard, LogOut, Plus, ShieldAlert } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface DashboardHeaderProps {
  user: any;
  merchant?: any;
}

export function DashboardHeader({ user, merchant }: DashboardHeaderProps) {
  // Initials for Avatar
  const initials = user.email?.substring(0, 2).toUpperCase() || "ME";
  const tier = merchant?.subscription_tier || "free";
  const isFree = tier === "free";

  return (
    <header className="fixed top-0 left-0 right-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm pt-[env(safe-area-inset-top)]">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Left: Brand */}
        <Link
          href="/"
          className="flex items-center gap-2 hover:opacity-80 transition-opacity duration-200"
        >
          <PegTagLogo size="sm" />
          <span className="hidden md:inline-flex px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            {tier} Workspace
          </span>
        </Link>

        {/* Right: Actions & Profile */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
          <Link href="/create" className="shrink-0">
            <Button
              size="sm"
              className="h-8 sm:h-9 px-2.5 sm:px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-full font-bold uppercase text-[10px] tracking-widest shadow-md transition-all duration-200"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-1 shrink-0" />
              <span className="hidden sm:inline">New Tag</span>
            </Button>
          </Link>

          <div className="h-5 sm:h-6 w-px bg-slate-200 shrink-0" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="relative h-9 w-9 rounded-full p-0 hover:bg-slate-100 transition-colors duration-200"
            >
                <Avatar className="h-9 w-9 border border-slate-200">
                  <AvatarFallback className="bg-slate-900 text-white font-bold text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none text-slate-900">
                    Merchant Account
                  </p>
                  <p className="text-xs leading-none text-slate-500 truncate">
                    {user.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {/* Mobile Links - Sidebar hidden on mobile, so keep nav in dropdown */}
              <DropdownMenuItem asChild className="lg:hidden">
                <Link href="/dashboard">
                  <LayoutDashboard className="mr-2 h-4 w-4" /> Overview
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="lg:hidden">
                <Link href="/dashboard/disputes">
                  <ShieldAlert className="mr-2 h-4 w-4" /> Disputes
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="lg:hidden">
                <Link href="/create">
                  <Plus className="mr-2 h-4 w-4" /> New Tag
                </Link>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <form action={signOutAction} className="w-full">
                <button
                  type="submit"
                  className="w-full flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-red-50 hover:text-red-600 text-red-600 font-bold focus:bg-red-50"
                >
                  <LogOut className="mr-2 h-4 w-4" /> Sign Out
                </button>
              </form>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
