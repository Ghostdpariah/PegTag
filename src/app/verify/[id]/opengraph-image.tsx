// src/app/verify/[id]/opengraph-image.tsx
import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";

export const runtime = "edge";

export const alt = "Verified Price Tag";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

interface Props {
  params: { id: string };
}

export default async function Image(props: Props) {
  const tagId = props.params.id?.toUpperCase();

  // 1. Use SERVICE_ROLE_KEY to bypass RLS for public bot scraping
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  // 2. NEW QUERY: Join price_locks with tags to get the product_name
  const { data: lock } = await supabase
    .from("price_locks")
    .select(
      `
      final_price,
      tags ( product_name, peg_currency )
    `,
    )
    .eq("id", tagId)
    .single();

  if (!lock || !lock.tags) {
    return new ImageResponse(
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 60,
          fontWeight: "bold",
          color: "#94a3b8",
        }}
      >
        Ledger Record Not Found
      </div>,
      { ...size },
    );
  }

  // ✅ SAFE ACCESS: Handle array or object return type for foreign keys
  const tagData = Array.isArray(lock.tags) ? lock.tags[0] : lock.tags;

  // Format Price
  const formattedPrice = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(lock.final_price);

  return new ImageResponse(
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "row",
        backgroundColor: "#fff",
      }}
    >
      {/* Left Side: Brand Area */}
      <div
        style={{
          width: "35%",
          height: "100%",
          backgroundColor: "#ea580c",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px",
        }}
      >
        <div
          style={{
            fontSize: 40,
            fontWeight: 900,
            color: "white",
            marginBottom: "10px",
          }}
        >
          PEGTAG
        </div>
        <div
          style={{
            fontSize: 20,
            color: "rgba(255,255,255,0.8)",
            textAlign: "center",
          }}
        >
          VERIFIED LEDGER RECORD
        </div>
      </div>

      {/* Right Side: Receipt Details */}
      <div
        style={{
          width: "65%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "60px",
        }}
      >
        <div
          style={{
            fontSize: 24,
            color: "#64748b",
            fontWeight: 700,
            marginBottom: "20px",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          Item Details
        </div>
        <div
          style={{
            fontSize: 60,
            fontWeight: 900,
            color: "#0f172a",
            lineHeight: 1.1,
            marginBottom: "30px",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {tagData?.product_name}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "30px",
            backgroundColor: "#f8fafc",
            borderRadius: "20px",
            border: "2px solid #e2e8f0",
          }}
        >
          <div style={{ fontSize: 24, color: "#64748b", marginBottom: "10px" }}>
            Locked Price
          </div>
          <div
            style={{
              fontSize: 80,
              fontWeight: 900,
              color: "#ea580c",
              letterSpacing: "-0.05em",
            }}
          >
            {formattedPrice}
          </div>
        </div>
      </div>
    </div>,
    { ...size },
  );
}
