import { ImageResponse } from "@vercel/og";
import { NextRequest } from "next/server";
import { formatNaira, getValidityStatus, type PegTagData } from "@/lib/pegtag";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";
import { PEGTAG_BRAND_COLOR } from "@/lib/brand";
import QRCode from "qrcode";

export const runtime = "nodejs";

const WIDTH = 400;
const HEIGHT = 560;

function getVerifyUrl(lockId: string, baseUrl?: string | null): string {
  const base = (baseUrl ?? process.env.NEXT_PUBLIC_APP_URL ?? "https://pegtag.io").replace(
    /\/$/,
    ""
  );
  return `${base}/verify/${lockId}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body == null || typeof body !== "object" || Array.isArray(body)) {
      return new Response(JSON.stringify({ error: "Invalid body" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    const {
      tag: rawTag,
      merchantTier = "free",
      customLogo = null,
      customColor = "#ea580c",
      businessName = null,
      verifyBaseUrl = null,
    } = body as {
      tag: PegTagData;
      merchantTier?: SubscriptionTier;
      customLogo?: string | null;
      customColor?: string;
      businessName?: string | null;
      verifyBaseUrl?: string | null;
    };

    if (!rawTag || typeof rawTag !== "object" || !rawTag.id) {
      return new Response(JSON.stringify({ error: "tag required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const tag: PegTagData = {
      ...rawTag,
      id: String(rawTag.id),
      productName: String(rawTag.productName ?? ""),
      finalPrice: Number(rawTag.finalPrice) || 0,
      fxRateSnapshot: Number(rawTag.fxRateSnapshot) || 0,
      validUntil: String(rawTag.validUntil ?? new Date().toISOString()),
      validityMinutes: rawTag.validityMinutes ?? null,
      protectionMode: rawTag.protectionMode === "protected" ? "protected" : "manual",
      includesVat: Boolean(rawTag.includesVat),
    };

    const tier = PRICING_TIERS[merchantTier as SubscriptionTier] ?? PRICING_TIERS.free;
    const branding = tier.branding;
    const tierAllowsBranded = branding !== "pegtag" && (customLogo || businessName);
    const isBranded =
      (body.useBrandedTag ?? tag.useBrandedTag ?? true) && tierAllowsBranded;
    const brandColor = isBranded ? (customColor ?? "#ea580c") : PEGTAG_BRAND_COLOR;

    let isValid = true;
    let label = "Active";
    let color = "text-green-600 bg-green-50";
    let isNotStarted = false;
    let validityMinutes: number | undefined;
    try {
      const status = getValidityStatus(tag.validUntil, tag.validityMinutes);
      isValid = status.isValid;
      label = status.label;
      color = status.color;
      isNotStarted = status.isNotStarted;
      validityMinutes = status.validityMinutes;
    } catch {
      // keep defaults if date parsing fails
    }

    const isProtected = tag.protectionMode === "protected";
    const vatLabel = tag.includesVat ? "VAT inclusive" : "VAT exclusive";
    const shortId = tag.id.split("-").pop() ?? String(tag.id).slice(-8);
    const rawProductTitle = businessName
      ? `${businessName} — ${tag.productName}`
      : tag.productName;
    const productTitle = String(rawProductTitle).slice(0, 300);

    const validityText = isNotStarted
      ? (tag.validityMinutes ?? validityMinutes) != null
        ? isProtected
          ? `Buyer must complete payment within ${tag.validityMinutes ?? validityMinutes} min after agreeing to pay`
          : `Buyer must complete payment within ${tag.validityMinutes ?? validityMinutes} min after agreeing to pay (+24h to upload proof)`
        : "Starts when buyer opens link"
      : isValid
        ? `Buyer must complete payment within ${tag.validityMinutes ?? validityMinutes ?? 10} min after agreeing to pay`
        : "Payment window expired — buyer did not complete in time";

    // No external logo: Satori's img fetch can fail and break the whole response. Text-only header guarantees no server failure.
    const verifyUrl = getVerifyUrl(tag.id, verifyBaseUrl);
    let qrDataUrl: string;
    try {
      qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 128, margin: 0 });
    } catch {
      // QR generation can rarely throw (e.g. invalid URL length); use placeholder so we still return an image
      qrDataUrl =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    }

    const displayRate = Number.isFinite(tag.fxRateSnapshot) ? tag.fxRateSnapshot : 0;
    const displayPrice = Number.isFinite(tag.finalPrice) ? tag.finalPrice : 0;

    return new ImageResponse(
      (
        <div
          style={{
            width: WIDTH,
            height: HEIGHT,
            display: "flex",
            flexDirection: "column",
            backgroundColor: "white",
            borderRadius: 24,
            border: "1px solid #e2e8f0",
            boxShadow: "0 25px 50px -12px rgba(0,0,0,0.1)",
            overflow: "hidden",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          {/* Header — text only so we never depend on external image fetch */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-start",
              padding: "20px 24px",
              backgroundColor: brandColor,
              color: "white",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1, minWidth: 0 }}>
              {isBranded && (businessName || customLogo) ? (
                <span style={{ fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,0.95)" }}>
                  {businessName || "Store"}
                </span>
              ) : (
                <span style={{ fontSize: 20, fontWeight: 700 }}>PegTag</span>
              )}
              <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: 8,
                    backgroundColor: "rgba(255,255,255,0.2)",
                    border: "1px solid rgba(255,255,255,0.3)",
                    letterSpacing: "0.05em",
                  }}
                >
                  #{shortId}
                </span>
                {!isBranded && (
                  <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.1em", opacity: 0.9 }}>
                    PegTag
                  </span>
                )}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", marginLeft: 16 }}>
              <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.1em", opacity: 0.9 }}>
                Locked Rate
              </span>
              <span style={{ fontSize: 16, fontWeight: 700 }}>
                ₦{displayRate.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Body */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: 24,
              gap: 20,
              flex: 1,
            }}
          >
            <h3
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: "#0f172a",
                margin: 0,
                lineHeight: 1.3,
                wordBreak: "break-word",
              }}
            >
              {productTitle}
            </h3>

            <div
              style={{
                padding: "16px",
                borderRadius: 12,
                backgroundColor: "#f8fafc",
                border: "1px solid #f1f5f9",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                }}
              >
                <span style={{ fontSize: 10, fontWeight: 600, color: "#94a3b8", letterSpacing: "0.05em" }}>
                  Final Price
                </span>
                <span style={{ fontSize: 24, fontWeight: 700, color: "#0f172a" }}>
                  {formatNaira(displayPrice)}
                </span>
              </div>
              <span style={{ fontSize: 10, fontWeight: 500, color: "#64748b", marginTop: 4, display: "block" }}>
                {vatLabel}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  padding: "6px 12px",
                  borderRadius: 8,
                  letterSpacing: "0.05em",
                  ...(color.includes("green")
                    ? { backgroundColor: "#ecfdf5", color: "#059669" }
                    : color.includes("red")
                      ? { backgroundColor: "#fef2f2", color: "#dc2626" }
                      : { backgroundColor: "#fffbeb", color: "#d97706" }),
                }}
              >
                {label}
              </span>
              {isProtected && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    padding: "6px 12px",
                    borderRadius: 8,
                    backgroundColor: "#ecfdf5",
                    color: "#047857",
                    border: "1px solid #a7f3d0",
                  }}
                >
                  Auto-Pegged
                </span>
              )}
            </div>

            <span style={{ fontSize: 10, color: "#64748b" }}>
              {(tag.viewCount ?? 0)} view{(tag.viewCount ?? 0) !== 1 ? "s" : ""}
            </span>

            <div
              style={{
                display: "flex",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 16,
                paddingTop: 16,
                borderTop: "1px solid #f1f5f9",
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 9, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.1em", margin: 0 }}>
                  Lock validity
                </p>
                <p style={{ fontSize: 10, color: "#475569", margin: "4px 0 0 0", lineHeight: 1.4 }}>
                  {validityText}
                </p>
              </div>
              <div
                style={{
                  width: 64,
                  height: 64,
                  padding: 8,
                  backgroundColor: "white",
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                }}
              >
                <img src={qrDataUrl} width={64} height={64} alt="" style={{ display: "block" }} />
              </div>
            </div>
          </div>
        </div>
      ),
      {
        width: WIDTH,
        height: HEIGHT,
      }
    );
  } catch (e) {
    console.error("receipt-image", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Image generation failed" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
