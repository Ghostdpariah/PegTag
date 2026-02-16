"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PegTagLogo } from "@/components/PegTagLogo";
import { Button } from "@/components/ui/button";
import { Menu, X, LayoutDashboard, Plus, LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import type { User } from "@supabase/supabase-js";

interface NavbarProps {
  user?: User | null;
}

export function Navbar({ user = null }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const isSignedIn = !!user;

  const navLinks = [
    // { label: "How we protect you", href: "/protection" },
    { label: "Features", href: "/features" },
    { label: "How It Works", href: "/how-it-works" },
    { label: "Pricing", href: "/pricing" },
    { label: "Terms of Service", href: "/terms" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-xl border-b border-border/60">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="hover:opacity-80 transition-opacity duration-200">
            <PegTagLogo size="sm" />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    "text-xs font-bold uppercase tracking-widest transition-colors duration-200",
                    isActive
                      ? "text-orange-600"
                      : "text-muted-foreground hover:text-foreground hover:text-orange-600/80",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-3">
            {isSignedIn ? (
              <>
                <Link href="/dashboard">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs font-bold uppercase tracking-widest"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 mr-1.5" />
                    Dashboard
                  </Button>
                </Link>
                <Link href="/create">
                  <Button
                    variant="default"
                    size="sm"
                    className="bg-orange-600 hover:bg-orange-700 font-bold uppercase tracking-widest text-[10px] rounded-full"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                    New Lock
                  </Button>
                </Link>
                <form action={signOutAction}>
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    className="text-xs font-bold uppercase tracking-widest text-slate-500 hover:text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5 mr-1.5" />
                    Sign Out
                  </Button>
                </form>
              </>
            ) : (
              <>
                <Link href="/auth">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs font-bold uppercase tracking-widest"
                  >
                    Log In
                  </Button>
                </Link>
                <Link href="/auth">
                  <Button
                    variant="default"
                    size="sm"
                    className="bg-orange-600 hover:bg-orange-700 font-bold uppercase tracking-widest text-[10px] rounded-full"
                  >
                    Start Free
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-secondary transition-colors duration-200 active:scale-95"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileOpen && (
          <div className="md:hidden pb-6 pt-2 space-y-4 border-t border-border/50 animate-in fade-in slide-in-from-top-4 duration-300">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "block text-sm font-bold uppercase tracking-widest py-2 transition-colors duration-200",
                  pathname === link.href
                    ? "text-orange-600"
                    : "text-muted-foreground hover:text-foreground hover:text-orange-600/80",
                )}
              >
                {link.label}
              </Link>
            ))}
            <div className="flex flex-col gap-2 pt-2">
              {isSignedIn ? (
                <>
                  <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start text-xs font-bold uppercase tracking-widest"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 mr-2" /> Dashboard
                    </Button>
                  </Link>
                  <Link href="/create" onClick={() => setMobileOpen(false)}>
                    <Button
                      variant="default"
                      size="sm"
                      className="w-full bg-orange-600 hover:bg-orange-700 font-bold uppercase tracking-widest text-[10px] rounded-full"
                    >
                      <Plus className="h-3.5 w-3.5 mr-2" /> New Lock
                    </Button>
                  </Link>
                  <form action={signOutAction} className="w-full">
                    <Button
                      type="submit"
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start text-xs font-bold uppercase tracking-widest text-slate-500 hover:text-red-600 hover:bg-red-50"
                      onClick={() => setMobileOpen(false)}
                    >
                      <LogOut className="h-3.5 w-3.5 mr-2" /> Sign Out
                    </Button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/auth" onClick={() => setMobileOpen(false)}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start text-xs font-bold uppercase tracking-widest"
                    >
                      Log In
                    </Button>
                  </Link>
                  <Link href="/auth" onClick={() => setMobileOpen(false)}>
                    <Button
                      variant="default"
                      size="sm"
                      className="w-full bg-orange-600 hover:bg-orange-700 font-bold uppercase tracking-widest text-[10px] rounded-full"
                    >
                      Start Free
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
