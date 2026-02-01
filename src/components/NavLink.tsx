"use client";

import Link, { LinkProps } from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";

// CTO NOTE: Extend standard Next.js LinkProps so we don't block standard features
// like 'replace', 'scroll', or 'prefetch'.
interface NavLinkProps extends LinkProps {
  children: ReactNode;
  className?: string;
  activeClassName?: string;
  exact?: boolean; // New prop to control matching strictness
}

export function NavLink({
  href,
  children,
  className,
  activeClassName = "text-slate-900 bg-slate-50", // Sane default
  exact = false,
  ...props // Pass through standard Link props
}: NavLinkProps) {
  const pathname = usePathname();
  const path = href.toString();

  // Robust Matching Logic:
  // 1. Exact Match: pathname === href (e.g. Home '/')
  // 2. Partial Match: pathname starts with href (e.g. '/history/123' lights up '/history')
  const isActive = exact
    ? pathname === path
    : pathname.startsWith(path) &&
      (pathname === path || pathname[path.length] === "/");

  return (
    <Link
      href={href}
      className={cn(
        "transition-colors duration-200", // Enforce base transition
        className,
        isActive && activeClassName,
      )}
      {...props}
    >
      {children}
    </Link>
  );
}
