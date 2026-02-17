import { Tag } from "lucide-react";

interface PegTagLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  theme?: "light" | "dark"; // ✅ Added to support dark headers
}

export function PegTagLogo({
  size = "md",
  showText = true,
  theme = "light",
}: PegTagLogoProps) {
  const iconSizes = {
    sm: "h-5 w-5",
    md: "h-6 w-6",
    lg: "h-8 w-8",
  };

  const textSizes = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
  };

  const isDark = theme === "dark";

  return (
    <div className="flex items-center gap-2">
      <Tag className={`${iconSizes[size]} shrink-0 ${isDark ? "text-white" : "text-primary"}`} />
      {showText && (
        <span
          className={`${textSizes[size]} font-bold tracking-tight ${isDark ? "text-white" : ""}`}
        >
          Peg<span className={isDark ? "text-white" : "text-primary"}>Tag</span>
        </span>
      )}
    </div>
  );
}
