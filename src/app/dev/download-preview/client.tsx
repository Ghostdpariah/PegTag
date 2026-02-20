"use client";

import { PegTagCard } from "@/components/PegTagCard";
import { DownloadReceiptButton } from "@/components/DownloadReceiptButton";

const MOCK_TAG = {
  id: "LOCK-DEV-DOWNLOAD-PREVIEW",
  tagId: "TAG-DEV-DOWNLOAD",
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

export function DownloadPreviewClient() {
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
      <div className="flex items-center justify-center gap-2">
        <DownloadReceiptButton
          elementId="tag-receipt"
          filename={`PegTag-${MOCK_TAG.id}`}
          receiptPayload={{
            tag: MOCK_TAG,
            merchantTier: "starter",
            customLogo: null,
            customColor: "#ea580c",
            businessName: "Demo Store",
            useBrandedTag: true,
          }}
        />
        <span className="text-xs text-slate-500">
          Download (disk) · <strong>Preview (eye)</strong> = how the image will look
        </span>
      </div>
    </div>
  );
}
