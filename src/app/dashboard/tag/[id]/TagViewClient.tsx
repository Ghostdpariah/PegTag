"use client";

import Link from "next/link";
import { MessageCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PegTagCard } from "@/components/PegTagCard";
import { DownloadReceiptButton } from "@/components/DownloadReceiptButton";
import { AddTagToImageButton } from "@/components/AddTagToImageButton";
import { InvoiceButton } from "@/components/InvoiceButton";
import { formatNaira } from "@/lib/pegtag";
import type { PegTagData } from "@/lib/pegtag";
import type { SubscriptionTier } from "@/lib/tiers";

interface TagViewClientProps {
  tag: PegTagData;
  merchantTier: SubscriptionTier;
  customLogo?: string | null;
  customColor?: string;
  businessName?: string | null;
}

export default function TagViewClient({
  tag,
  merchantTier,
  customLogo = null,
  customColor = "#ea580c",
  businessName = null,
}: TagViewClientProps) {
  const verifyUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/verify/${tag.id}`
      : "";

  return (
    <div className="container max-w-xl mx-auto px-4 py-8 space-y-6 animate-in fade-in duration-200">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </Link>

      <div id="pegtag-result" className="space-y-4">
        <PegTagCard
          tag={tag}
          merchantTier={merchantTier}
          customLogo={customLogo}
          customColor={customColor}
          businessName={businessName}
          useBrandedTag={tag.useBrandedTag}
        />
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2 items-center">
            <Button
              onClick={() =>
                window.open(
                  `https://wa.me/?text=${encodeURIComponent(
                    `*${tag.productName}*\nPrice: ${formatNaira(tag.finalPrice)}\nVerify: ${verifyUrl}`,
                  )}`,
                  "_blank",
                )
              }
              className="flex-1 min-w-[140px] h-12 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold rounded-xl shadow-lg shadow-green-100"
            >
              <MessageCircle className="mr-2 h-5 w-5 shrink-0" /> WhatsApp
            </Button>
            <DownloadReceiptButton
              elementId="tag-receipt"
              filename={`PegTag-${tag.id}`}
              receiptPayload={{
                tag,
                merchantTier,
                customLogo,
                customColor,
                businessName,
                useBrandedTag: tag.useBrandedTag,
              }}
            />
            {tag.status === "PAID" && merchantTier === "growth" && <InvoiceButton lockId={tag.id} />}
            {(merchantTier === "starter" || merchantTier === "growth") && (
              <AddTagToImageButton
                elementId="tag-receipt"
                filename={`PegTag-${tag.id}`}
                compact
                lockId={tag.id}
              />
            )}
          </div>
          <Button variant="ghost" asChild className="h-10 text-sm w-fit">
            <Link href="/dashboard">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
