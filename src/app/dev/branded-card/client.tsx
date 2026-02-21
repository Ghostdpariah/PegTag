"use client";

import { PegTagCard } from "@/components/PegTagCard";
import { DownloadReceiptButton } from "@/components/DownloadReceiptButton";

// Public placeholder logo (works without Supabase). PegTagCard's buildLogoUrl returns URLs starting with "http" as-is.
const SAMPLE_LOGO_URL =
  "https://placehold.co/120x40/ffffff/0ea5e9?text=ACME&font=source-sans-pro";

const MOCK_TAG = {
  id: "LOCK-BRANDED-SAMPLE",
  tagId: "TAG-BRANDED-SAMPLE",
  productName: "MacBook Pro 14\"",
  finalPrice: 1850000,
  costInput: 999,
  margin: 12,
  pegCurrency: "USD" as const,
  protectionMode: "protected" as const,
  validUntil: new Date(Date.now() + 15 * 60000).toISOString(),
  createdAt: new Date().toISOString(),
  riskScoreSnapshot: 10,
  fxRateSnapshot: 1620,
  trustScoreSnapshot: 88,
  includesVat: true,
  useBrandedTag: true,
  priceNegotiable: false,
  viewCount: 3,
};

export function BrandedCardClient() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          With logo + brand color
        </p>
        <PegTagCard
          tag={MOCK_TAG}
          merchantTier="starter"
          customLogo={SAMPLE_LOGO_URL}
          customColor="#0ea5e9"
          businessName="Acme Store"
          useBrandedTag={true}
        />
        <div className="mt-3 flex items-center gap-2">
          <DownloadReceiptButton
            elementId="tag-receipt"
            filename={`PegTag-${MOCK_TAG.id}`}
            receiptPayload={{
              tag: MOCK_TAG,
              merchantTier: "starter",
              customLogo: SAMPLE_LOGO_URL,
              customColor: "#0ea5e9",
              businessName: "Acme Store",
              useBrandedTag: true,
            }}
          />
          <span className="text-xs text-slate-500">Download / Preview</span>
        </div>
      </div>

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          Another brand (orange)
        </p>
        <PegTagCard
          tag={{ ...MOCK_TAG, id: "LOCK-BRANDED-2", productName: "AirPods Pro" }}
          merchantTier="growth"
          customLogo="https://placehold.co/120x40/ffffff/ea580c?text=STORE&font=source-sans-pro"
          customColor="#ea580c"
          businessName="Demo Store"
          useBrandedTag={true}
        />
      </div>
    </div>
  );
}
