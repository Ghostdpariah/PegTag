// src/components/DashboardHeader.tsx
import Link from "next/link";
import { PegTagLogo } from "./PegTagLogo";
import {
  LayoutDashboard,
  LogOut,
  Plus,
  ShieldAlert,
  Settings,
  FileText,
} from "lucide-react";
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
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Left: Brand */}
        <Link
          href="/dashboard"
          className="flex items-center gap-2 hover:opacity-80 transition-opacity"
        >
          <PegTagLogo size="sm" />
          <span className="hidden md:inline-flex px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            {tier} Workspace
          </span>
        </Link>

        {/* Center: Navigation (Desktop) */}
        <nav className="hidden md:flex items-center gap-1">
          <Link href="/dashboard">
            <Button
              variant="ghost"
              className="text-slate-600 font-bold hover:text-slate-900 hover:bg-slate-50"
            >
              <LayoutDashboard className="h-4 w-4 mr-2" /> Overview
            </Button>
          </Link>
          <Link href="/dashboard/disputes">
            <Button
              variant="ghost"
              className="text-slate-600 font-bold hover:text-slate-900 hover:bg-slate-50"
            >
              <ShieldAlert className="h-4 w-4 mr-2" /> Disputes
            </Button>
          </Link>
        </nav>

        {/* Right: Actions & Profile */}
        <div className="flex items-center gap-3">
          <Link href="/create">
            <Button
              size="sm"
              className="bg-orange-600 hover:bg-orange-700 text-white rounded-full font-bold uppercase text-[10px] tracking-widest shadow-md"
            >
              <Plus className="h-3 w-3 sm:mr-1" />
              <span className="hidden sm:inline">New Lock</span>
            </Button>
          </Link>

          <div className="h-6 w-[1px] bg-slate-200 mx-2" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="relative h-9 w-9 rounded-full p-0"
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
              {/* Mobile Links */}
              <DropdownMenuItem asChild className="md:hidden">
                <Link href="/dashboard">
                  <LayoutDashboard className="mr-2 h-4 w-4" /> Dashboard
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="md:hidden">
                <Link href="/dashboard/disputes">
                  <ShieldAlert className="mr-2 h-4 w-4" /> Disputes
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem disabled={true} className="text-slate-400">
                <Settings className="mr-2 h-4 w-4" /> Settings (In Dashboard)
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {/* ✅ SIGN OUT FORM - Directly integrated */}
              <form action="/auth/signout" method="post" className="w-full">
                <button
                  type="submit"
                  className="w-full flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-red-50 hover:text-red-600 text-red-600 font-bold"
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
