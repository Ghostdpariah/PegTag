import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  icon?: React.ReactNode;
  value: React.ReactNode;
  subtitle?: string;
  footer?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  className?: string;
  valueClassName?: string;
  style?: React.CSSProperties;
}

export function MetricCard({
  title,
  icon,
  value,
  subtitle,
  footer,
  action,
  className,
  valueClassName = "text-2xl font-black text-slate-900 font-mono tabular-nums",
  style,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        "group bg-white/90 backdrop-blur rounded-2xl p-6 shadow-sm border border-slate-200/80 relative overflow-hidden",
        "hover:shadow-lg hover:border-slate-300/80 transition-all duration-300",
        "before:content-[''] before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:bg-orange-500/90 before:rounded-l-2xl",
        "after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-px after:h-3/4 after:bg-gradient-to-b after:from-transparent after:via-slate-200 after:to-transparent",
        className,
      )}
      style={style}
    >
      <div className="space-y-2 relative z-10">
        <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.15em] flex items-center gap-2">
          {icon && (
            <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-orange-50 text-orange-600 group-hover:bg-orange-100 transition-colors">
              {icon}
            </span>
          )}
          {title}
        </p>
        <div className={cn("mt-1 font-mono", valueClassName)}>{value}</div>
        {subtitle && (
          <p className="text-xs text-slate-500 mt-1 font-medium">{subtitle}</p>
        )}
      </div>
      {(footer || action) && (
        <div className="mt-5 pt-4 border-t border-dashed border-slate-200 flex items-center justify-between gap-4">
          {footer}
          {action && (
            <Button
              variant="ghost"
              size="sm"
              onClick={action.onClick}
              className="text-xs font-bold text-orange-600 hover:bg-orange-50 hover:text-orange-700 shrink-0"
            >
              {action.label} <ArrowRight className="ml-1 w-3 h-3" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
