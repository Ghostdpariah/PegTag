"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Clock, Tag, ShieldCheck, AlertCircle } from "lucide-react";
import { formatNaira, formatTagDate, type PegTagData } from "@/lib/pegtag";
import { PegTagLogo } from "./PegTagLogo";
import { cn } from "@/lib/utils";

export function PegTagCard({
  tag,
  className,
}: {
  tag: PegTagData;
  className?: string;
}) {
  const [timeLeft, setTimeLeft] = useState("");
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    // ✅ FIX: Enhanced Timer Logic to handle Hours/Minutes/Seconds properly
    const updateTimer = () => {
      const now = new Date().getTime();
      const validUntil = new Date(tag.validUntil).getTime();
      const distance = validUntil - now;

      if (distance < 0) {
        setIsExpired(true);
        setTimeLeft("Expired");
      } else {
        const hours = Math.floor(distance / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);

        // If more than 0 hours, show "2h 30m 10s", else just "30m 10s"
        if (hours > 0) {
          setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
        } else {
          setTimeLeft(`${minutes}m ${seconds}s`);
        }
      }
    };

    updateTimer(); // Run immediately
    const timer = setInterval(updateTimer, 1000);

    return () => clearInterval(timer);
  }, [tag.validUntil]);

  return (
    <div className={cn("relative group perspective-1000", className)}>
      {/* Receipt Container */}
      <div className="bg-white relative rounded-[24px] shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden transition-all hover:rotate-x-2">
        {/* 1. Header (Brand + ID) */}
        <div className="bg-slate-900 p-5 text-white flex justify-between items-start">
          <div>
            <div className="scale-75 origin-top-left opacity-90">
              <PegTagLogo theme="dark" />
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-[10px] font-mono font-bold tracking-widest text-slate-300">
              <Tag className="h-3 w-3" />
              {tag.id}
            </div>
          </div>
          <div className="bg-white p-1.5 rounded-lg">
            <QRCodeSVG
              value={`${typeof window !== "undefined" ? window.location.origin : ""}/verify/${tag.id}`}
              size={48}
            />
          </div>
        </div>

        {/* 2. Zig-Zag Divider (CSS Trick) */}
        <div className="h-4 bg-slate-900 relative">
          <div
            className="absolute top-0 left-0 w-full h-full bg-white"
            style={{
              clipPath:
                "polygon(0 100%, 5% 0, 10% 100%, 15% 0, 20% 100%, 25% 0, 30% 100%, 35% 0, 40% 100%, 45% 0, 50% 100%, 55% 0, 60% 100%, 65% 0, 70% 100%, 75% 0, 80% 100%, 85% 0, 90% 100%, 95% 0, 100% 100%)",
            }}
          ></div>
        </div>

        {/* 3. Main Content */}
        <div className="p-6 space-y-6">
          {/* Product Info */}
          <div className="text-center space-y-1">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">
              Item Verified
            </h3>
            <p className="text-xl font-black text-slate-900 leading-tight">
              {tag.productName}
            </p>
          </div>

          <div className="h-px bg-slate-100 w-full" />

          {/* Price Block */}
          <div className="text-center">
            <div className="inline-block relative">
              <span className="text-4xl font-black text-slate-900 tracking-tighter">
                {formatNaira(tag.finalPrice)}
              </span>
              {tag.protectionMode === "protected" && (
                <div className="absolute -right-6 -top-2">
                  <ShieldCheck className="h-5 w-5 text-green-500 fill-green-100" />
                </div>
              )}
            </div>
            {/* ✅ FIXED: More customer-friendly text */}
            <p className="text-xs text-slate-400 font-medium mt-1">
              Guaranteed Price
            </p>
          </div>

          {/* Status Footer */}
          <div
            className={`rounded-xl p-3 flex items-center justify-between border ${
              isExpired
                ? "bg-red-50 border-red-100 text-red-700"
                : "bg-orange-50 border-orange-100 text-orange-800"
            }`}
          >
            <div className="flex items-center gap-2">
              {isExpired ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <Clock className="h-4 w-4" />
              )}
              <span className="text-xs font-bold uppercase tracking-wide">
                {isExpired ? "Tag Expired" : "Valid Until"}
              </span>
            </div>
            <div className="text-right">
              <p className="text-xs font-black">
                {isExpired ? "Invalid" : formatTagDate(tag.validUntil)}
              </p>
              {!isExpired && (
                <p className="text-[10px] opacity-80 font-mono">{timeLeft}</p>
              )}
            </div>
          </div>
        </div>

        {/* 4. Watermark */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 opacity-[0.03] pointer-events-none">
          <PegTagLogo size="lg" />
        </div>
      </div>
    </div>
  );
}
