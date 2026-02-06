import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";

export const runtime = "edge";

export const alt = "Verified Price Tag";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

// ✅ Fix Type: Next.js 15 treats params as a Promise
interface Props {
  params: Promise<{ id: string }>;
}

export default async function Image(props: Props) {
  // ✅ 1. Await params properly
  const params = await props.params;
  const tagId = params.id?.toUpperCase(); // ✅ Fix Case Sensitivity

  // ✅ 2. Use SERVICE_ROLE_KEY to bypass RLS (Permissions)
  // This allows the WhatsApp bot to see the tag details even for Guest users
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!, // ⚠️ Ensure this is in your .env
  );

  const { data: tag } = await supabase
    .from("price_locks")
    .select("product_name, final_price, peg_currency")
    .eq("id", tagId)
    .single();

  if (!tag) {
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
        Tag Not Found
      </div>,
      { ...size },
    );
  }

  // Format Price
  const formattedPrice = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(tag.final_price);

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
      {/* Left Side: Orange Brand Area */}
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
          VERIFIED PRICE LOCK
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
          {tag.product_name}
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
          <div
            style={{
              fontSize: 24,
              color: "#64748b",
              marginBottom: "10px",
            }}
          >
            Confirmed Price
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
    {
      ...size,
    },
  );
}
