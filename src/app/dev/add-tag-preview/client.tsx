"use client";

import { PegTagCard } from "@/components/PegTagCard";
import { DownloadReceiptButton } from "@/components/DownloadReceiptButton";
import { AddTagToImageButton } from "@/components/AddTagToImageButton";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import { formatNaira } from "@/lib/pegtag";

const MOCK_TAG = {
  id: "LOCK-DEV123",
  tagId: "TAG-DEV456",
  productName: "iPhone 15 Pro Max",
  finalPrice: 2232100,
  costInput: 1199,
  margin: 15,
  pegCurrency: "USD" as const,
  protectionMode: "protected" as const,
  validUntil: new Date(Date.now() + 20 * 60000).toISOString(),
  createdAt: new Date().toISOString(),
  riskScoreSnapshot: 10,
  fxRateSnapshot: 1620,
  trustScoreSnapshot: 92,
  includesVat: true,
  useBrandedTag: true,
};

export function AddTagPreviewClient() {
  return (
    <div className="space-y-4">
      <PegTagCard
        tag={MOCK_TAG}
        merchantTier="starter"
        customLogo={null}
        customColor="#ea580c"
        businessName="Demo Store"
        useBrandedTag={true}
      />
      <div className="flex flex-col gap-2">
        <div className="flex gap-2 items-center">
          <Button
            onClick={() =>
              window.open(
                `https://wa.me/?text=${encodeURIComponent(
                  `*${MOCK_TAG.productName}*\nPrice: ${formatNaira(MOCK_TAG.finalPrice)}\nVerify: https://pegtag.com.ng/verify/${MOCK_TAG.id}`
                )}`,
                "_blank"
              )
            }
            className="flex-1 h-12 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold rounded-xl"
          >
            <MessageCircle className="mr-2 h-5 w-5" /> Share on WhatsApp
          </Button>
          <DownloadReceiptButton
            elementId="tag-receipt"
            filename={`PegTag-${MOCK_TAG.id}`}
          />
          <AddTagToImageButton
            elementId="tag-receipt"
            filename={`PegTag-${MOCK_TAG.id}`}
            compact
            lockId={MOCK_TAG.id}
          />
        </div>
        <p className="text-[10px] text-slate-500 text-center">
          Download tag • Add tag to product image (overlay icon)
        </p>
      </div>
    </div>
  );
}
