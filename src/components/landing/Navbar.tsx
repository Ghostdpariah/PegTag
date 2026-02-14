"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PegTagLogo } from "@/components/PegTagLogo";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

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
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
