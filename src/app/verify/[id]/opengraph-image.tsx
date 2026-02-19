// src/app/verify/[id]/opengraph-image.tsx
import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";

export const runtime = "edge";

export const alt = "PegTag Verified Price";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FALLBACK_IMAGE = (
  <div
    style={{
      width: "100%",
      height: "100%",
      background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "system-ui, sans-serif",
    }}
  >
    <div style={{ fontSize: 28, fontWeight: 600, color: "#64748b" }}>
      PegTag · Verify Price
    </div>
  </div>
);

interface Props {
  params: Promise<{ id: string }>;
}

export default async function Image(props: Props) {
  const { id } = await props.params;

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey) {
      return new ImageResponse(FALLBACK_IMAGE, { ...size });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: lock, error } = await supabase
      .from("price_locks")
      .select("final_price, tags ( product_name, peg_currency )")
      .eq("id", id)
      .single();

    if (error || !lock || !lock.tags) {
      return new ImageResponse(FALLBACK_IMAGE, { ...size });
    }

    const tagData = Array.isArray(lock.tags) ? lock.tags[0] : lock.tags;
    const productName = (tagData as { product_name?: string })?.product_name ?? "Price Tag";
    const priceNum = Number(lock.final_price);
    const formattedPrice =
      Number.isFinite(priceNum) && priceNum >= 0
        ? new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 0,
            minimumFractionDigits: 0,
          })
            .format(priceNum)
            .replace(/₦/, "₦ ")
        : "₦ —";

    // Clean single-card OG: white card on subtle gradient, clear hierarchy
    return new ImageResponse(
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(160deg, #fafafa 0%, #f1f5f9 50%, #e2e8f0 100%)",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: "90%",
          maxWidth: 1000,
          padding: 56,
          backgroundColor: "#ffffff",
          borderRadius: 24,
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.12)",
        }}
      >
        <div
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: "#ea580c",
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            marginBottom: 16,
          }}
        >
          PegTag
        </div>
        <div
          style={{
            fontSize: 42,
            fontWeight: 800,
            color: "#0f172a",
            textAlign: "center",
            lineHeight: 1.25,
            marginBottom: 24,
            maxWidth: 800,
          }}
        >
          {productName.length > 50 ? productName.slice(0, 47) + "…" : productName}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 8,
          }}
        >
          <span
            style={{
              fontSize: 15,
              fontWeight: 600,
              color: "#64748b",
            }}
          >
            Locked price
          </span>
          <span
            style={{
              fontSize: 48,
              fontWeight: 800,
              color: "#ea580c",
              letterSpacing: "-0.02em",
            }}
          >
            {formattedPrice}
          </span>
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 13,
            fontWeight: 500,
            color: "#94a3b8",
          }}
        >
          Verify and pay securely
        </div>
      </div>
    </div>,
      { ...size },
    );
  } catch {
    return new ImageResponse(FALLBACK_IMAGE, { ...size });
  }
}
