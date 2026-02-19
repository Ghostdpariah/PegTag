"use client";

import * as React from "react";
import { Info } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/**
 * Info icon that shows content on click. Works on mobile (unlike Tooltip which is hover-only).
 * Use for supplementary info that should be accessible on touch devices.
 */
interface InfoPopoverProps {
  /** Accessible label for the trigger button */
  ariaLabel: string;
  /** Optional title shown above content */
  title?: string;
  /** Content - can be string or ReactNode */
  children: React.ReactNode;
  /** Popover position */
  side?: "top" | "right" | "bottom" | "left";
  /** Additional class for trigger button */
  triggerClassName?: string;
  /** Additional class for content */
  contentClassName?: string;
  /** Icon size */
  iconSize?: "sm" | "md";
  /** Optional id for aria-describedby on associated inputs */
  id?: string;
}

export function InfoPopover({
  ariaLabel,
  title,
  children,
  side = "top",
  triggerClassName,
  contentClassName,
  iconSize = "md",
  id,
}: InfoPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-1 shrink-0",
            iconSize === "sm" ? "p-0.5" : "p-1.5",
            triggerClassName,
          )}
          aria-label={ariaLabel}
        >
          <Info className={iconSize === "sm" ? "h-3 w-3" : "h-4 w-4"} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side={side}
        align="center"
        className={cn("max-w-[280px] p-3 text-xs", contentClassName)}
        id={id}
      >
        {title && (
          <p className="font-semibold mb-1 text-slate-900">{title}</p>
        )}
        <div className="text-slate-600 leading-relaxed">
          {children}
        </div>
      </PopoverContent>
    </Popover>
  );
}
