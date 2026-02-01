"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import {
  mapDatabaseToPegTag,
  formatNaira,
  formatTagDate,
  getValidityStatus,
  type PegTagData,
} from "@/lib/pegtag";
import { PegTagLogo } from "@/components/PegTagLogo";
import { DownloadReceiptButton } from "@/components/DownloadReceiptButton";
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  Clock,
  ArrowRight,
  CalendarDays,
  Share2,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
// ✅ IMPORT: Using the library you already have
import { QRCodeSVG } from "qrcode.react";

interface VerifyClientProps {
  id: string;
}

export default function VerifyClient({ id }: VerifyClientProps) {
  const [tag, setTag] = useState<PegTagData | null>(null);
  const [loading, setLoading] = useState(true);
  // ✅ NEW: Track URL for the QR
  const [currentUrl, setCurrentUrl] = useState("");

  useEffect(() => {
    // 1. Get the actual URL (e.g., https://pegtag.com/verify/...)
    if (typeof window !== "undefined") {
      setCurrentUrl(window.location.href);
    }

    async function fetchTag() {
      const supabase = createClient();
      const { data: rawTag } = await supabase
        .from("price_locks")
        .select(
          `id, product_name, final_price, peg_currency, valid_until, created_at, oracle_status, ui_mode, input_cost, margin`,
        )
        .eq("id", id.toUpperCase())
        .single();

      if (rawTag) {
        setTag(mapDatabaseToPegTag(rawTag));
      }
      setLoading(false);
    }
    fetchTag();
  }, [id]);

  const handleShare = async () => {
    if (!tag) return;
    const shareData = {
      title: `PegTag: ${tag.productName}`,
      text: `View verified price tag for ${tag.productName}: ${formatNaira(tag.finalPrice)}`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Link copied to clipboard");
      }
    } catch (err) {
      console.error("Share failed", err);
    }
  };

  if (loading)
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
      </div>
    );
  if (!tag) return <NotFoundScreen id={id} />;

  const timeStatus = getValidityStatus(tag.validUntil);
  const isExpired = !timeStatus.isValid;
  const isProtected = tag.protectionMode === "protected";

  let statusTheme = {
    color: "bg-slate-100 text-slate-600 border-slate-200",
    icon: Clock,
    title: "Unknown Status",
    desc: "Please check details carefully.",
  };

  if (isExpired) {
    statusTheme = {
      color: "bg-red-50 text-red-700 border-red-100",
      icon: XCircle,
      title: "Price Expired",
      desc: "This price tag is no longer valid. Request a new one.",
    };
  } else if (isProtected) {
    statusTheme = {
      color: "bg-green-50 text-green-700 border-green-200",
      icon: ShieldCheck,
      // ✅ CHANGED: Customer friendly language
      title: "Verified Authentic",
      desc: "This price is backed by live market data.",
    };
  } else {
    statusTheme = {
      color: "bg-amber-50 text-amber-700 border-amber-200",
      icon: AlertTriangle,
      title: "Manual Rate",
      // ✅ CHANGED: Softer warning
      desc: "Merchant set this rate manually.",
    };
  }

  const StatusIcon = statusTheme.icon;
  const cleanId = tag.id.replace("PEG-", "");

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex flex-col items-center py-8 px-4">
      {/* Header */}
      <div className="w-full max-w-md flex items-center justify-between mb-8">
        <Link href="/" className="hover:opacity-80 transition-opacity">
          <PegTagLogo size="lg" />
        </Link>

        {!isExpired && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-full text-xs font-black uppercase tracking-widest shadow-lg shadow-slate-200 hover:bg-black transition-all active:scale-95"
            >
              <Share2 className="h-3.5 w-3.5" /> Share
            </button>
            <DownloadReceiptButton
              elementId="digital-receipt"
              filename={`PegTag-${cleanId}`}
            />
          </div>
        )}
      </div>

      {/* Digital Receipt Card */}
      <div
        id="digital-receipt"
        className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 mb-8 animate-in slide-in-from-bottom-4 duration-700"
      >
        <div
          className={cn(
            "p-8 flex flex-col items-center text-center border-b",
            statusTheme.color,
          )}
        >
          <div className="bg-white p-3 rounded-2xl shadow-sm mb-4">
            <StatusIcon className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-black uppercase tracking-tight mb-1">
            {statusTheme.title}
          </h1>
          <p className="text-sm font-medium opacity-90 max-w-[280px]">
            {statusTheme.desc}
          </p>
        </div>

        <div className="p-8 space-y-8 bg-white">
          <div className="text-center space-y-2">
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
              Authorized Price
            </p>
            <div className="text-5xl font-black text-slate-900 tracking-tighter">
              {formatNaira(tag.finalPrice)}
            </div>
          </div>

          <div className="h-px bg-slate-100 w-full" />

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                Item
              </p>
              <p className="font-bold text-slate-900 leading-tight break-words">
                {tag.productName}
              </p>
            </div>

            <div className="space-y-1 text-right">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                Ref ID
              </p>
              <p className="font-mono font-bold text-slate-900 tracking-tight">
                {cleanId}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                Created
              </p>
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <CalendarDays className="h-3 w-3 text-slate-400" />
                {formatTagDate(tag.createdAt)}
              </div>
            </div>

            <div className="space-y-1 text-right">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                Valid Until
              </p>
              <p
                className={cn(
                  "font-bold tabular-nums",
                  isExpired ? "text-red-600 line-through" : "text-green-700",
                )}
              >
                {formatTagDate(tag.validUntil)}
              </p>
            </div>
          </div>

          {/* ✅ NEW: QR Code Section (Safe to add) */}
          <div className="flex flex-col items-center justify-center pt-2 pb-2">
            <div className="bg-white p-2 rounded-xl border border-slate-100 shadow-sm">
              <QRCodeSVG
                value={currentUrl || "https://pegtag.com"}
                size={80}
                level="L"
                bgColor="#ffffff"
                fgColor="#0f172a"
              />
            </div>
            <p className="text-[9px] text-slate-400 font-bold uppercase mt-2 tracking-widest">
              Scan to Verify
            </p>
          </div>

          {isExpired ? (
            <div className="text-center p-4 bg-red-50 rounded-xl">
              <p className="text-xs font-bold text-red-600">
                This offer has expired.
              </p>
            </div>
          ) : (
            <div className="bg-slate-50 rounded-xl p-4 flex items-center justify-between border border-slate-100">
              <span className="text-xs font-bold text-slate-500">
                Payment is safe within window
              </span>
              <ShieldCheck className="h-4 w-4 text-slate-300" />
            </div>
          )}
        </div>

        <div className="bg-slate-50 p-4 text-center border-t border-slate-100">
          <p className="text-[9px] text-slate-400 uppercase font-bold tracking-widest">
            Secure Ledger Record
          </p>
        </div>
      </div>

      {!isExpired && (
        <Link href="/">
          <button className="group flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-full text-xs font-black uppercase tracking-widest text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-all shadow-sm">
            Create your own PegTag
            <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </Link>
      )}

      {isExpired && (
        <Link href="/" className="w-full max-w-md">
          <button className="w-full py-4 bg-orange-600 text-white rounded-xl font-black uppercase tracking-widest hover:bg-orange-700 transition-all shadow-lg shadow-orange-100 mb-8 active:scale-95">
            Generate New Tag
          </button>
        </Link>
      )}
    </main>
  );
}

function NotFoundScreen({ id }: { id: string }) {
  return (
    <main className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
      <div className="bg-white p-8 rounded-3xl shadow-xl text-center max-w-sm w-full border border-slate-100">
        <div className="bg-red-50 text-red-600 h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-6">
          <XCircle className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-black text-slate-900 uppercase mb-2">
          Tag Not Found
        </h1>
        <p className="text-sm text-slate-500 mb-8 leading-relaxed">
          The reference ID{" "}
          <span className="font-mono font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded text-xs">
            {id}
          </span>{" "}
          does not exist.
        </p>
        <Link href="/">
          <button className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-black transition-all">
            Go Home <ArrowRight className="h-4 w-4" />
          </button>
        </Link>
      </div>
    </main>
  );
}
