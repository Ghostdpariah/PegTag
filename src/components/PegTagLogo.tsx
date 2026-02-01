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

  // ✅ VISUAL FIX: Only change text color if explicitly in dark mode
  const textColor = theme === "dark" ? "text-white" : "";

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <Tag className={`${iconSizes[size]} text-primary`} />
        <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-verified rounded-full" />
      </div>
      {showText && (
        <span
          className={`${textSizes[size]} font-bold tracking-tight ${textColor}`}
        >
          Peg<span className="text-primary">Tag</span>
        </span>
      )}
    </div>
  );
}
