import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

// ✅ CHANGE 1: Remove 'edge' runtime to prevent silent crashes
// export const runtime = "edge";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Inputs
    const rateParam = searchParams.get("rate");
    const titleParam = searchParams.get("title");
    const textParam = searchParams.get("text");
    const breadcrumbParam = searchParams.get("breadcrumb");

    // Defaults
    const date = new Date().toLocaleDateString("en-NG", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    // --- MODE 1: MARKET PULSE ---
    if (rateParam) {
      return new ImageResponse(
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#0f172a", // Solid Slate 900 (No Gradients for safety)
            padding: "80px",
            fontFamily: "sans-serif",
            color: "white",
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              width: "100%",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
              <div
                style={{
                  width: "60px",
                  height: "60px",
                  backgroundColor: "#ea580c",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "12px",
                  color: "white",
                  fontSize: "32px",
                  fontWeight: 900,
                }}
              >
                P
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: "white" }}>
                PEGTAG
              </div>
            </div>
            <div style={{ fontSize: 24, color: "#94a3b8", fontWeight: 600 }}>
              MARKET PULSE
            </div>
          </div>

          {/* Content */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <div style={{ fontSize: 32, color: "#94a3b8" }}>USD / NGN RATE</div>
            <div
              style={{
                fontSize: 160,
                fontWeight: 900,
                color: "white",
                lineHeight: 1,
              }}
            >
              ₦{Number(rateParam).toLocaleString()}
            </div>
          </div>

          {/* Footer */}
          <div style={{ fontSize: 24, color: "#64748b" }}>{date}</div>
        </div>,
        { width: 1080, height: 1080 },
      );
    }

    // --- MODE 2: EDUCATION (TEXT) ---
    const title = (titleParam || "MERCHANT TIP").toUpperCase();
    const text = textParam || "Test successful. The content engine is online.";

    return new ImageResponse(
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "space-between",
          backgroundColor: "#ffffff", // Solid White
          padding: "80px",
          fontFamily: "sans-serif",
          color: "#0f172a",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            width: "100%",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div
              style={{
                width: "60px",
                height: "60px",
                backgroundColor: "#ea580c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "12px",
                color: "white",
                fontSize: "32px",
                fontWeight: 900,
              }}
            >
              P
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: "#0f172a" }}>
              PEGTAG
            </div>
          </div>
          <div style={{ fontSize: 24, color: "#94a3b8", fontWeight: 800 }}>
            EDUCATION
          </div>
        </div>

        {/* Content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "30px",
            maxWidth: "900px",
          }}
        >
          <div style={{ fontSize: 32, fontWeight: 800, color: "#ea580c" }}>
            {title}
          </div>
          <div
            style={{
              fontSize: 70,
              fontWeight: 900,
              color: "#0f172a",
              lineHeight: 1.1,
            }}
          >
            {text}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            width: "100%",
            borderTop: "2px solid #e2e8f0",
            paddingTop: "30px",
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <div style={{ fontSize: 24, color: "#64748b" }}>
            {breadcrumbParam || "Price for replacement, not yesterday"}
          </div>
          <div style={{ fontSize: 24, color: "#ea580c", fontWeight: 700 }}>
            pegtag.com.ng
          </div>
        </div>
      </div>,
      { width: 1080, height: 1080 },
    );
  } catch (e: any) {
    // ✅ Change 3: Error Handling so we don't get a blank page
    return new Response(`Failed to generate image: ${e.message}`, {
      status: 500,
    });
  }
}
