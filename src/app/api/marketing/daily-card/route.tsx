import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

// ✅ 1. Force Node.js Runtime (Stable)
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Inputs
    const rateParam = searchParams.get("rate");
    const titleParam = searchParams.get("title");
    const textParam = searchParams.get("text");
    const breadcrumbParam = searchParams.get("breadcrumb");

    const date = new Date().toLocaleDateString("en-NG", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    // --- MODE 1: MARKET PULSE (Dark Mode) ---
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
            backgroundColor: "#0f172a",
            padding: "80px",
            fontFamily: "sans-serif",
            color: "white",
          }}
        >
          {/* Header with INLINED LOGO (No Component, No Transform) */}
          <div
            style={{
              display: "flex",
              width: "100%",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            {/* LOGO START */}
            <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  width: "50px",
                  height: "50px",
                }}
              >
                <svg
                  width="50"
                  height="50"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#ea580c"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l5 5a2 2 0 0 0 2.828 0l7.172-7.172a2 2 0 0 0 0-2.828l-5-5z" />
                  <path d="M6 6h.01" />
                </svg>
                {/* The Dot */}
                <div
                  style={{
                    position: "absolute",
                    top: -4,
                    right: -4,
                    width: 14,
                    height: 14,
                    backgroundColor: "#10b981",
                    borderRadius: "50%",
                    border: "3px solid #0f172a",
                  }}
                />
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 48,
                  fontWeight: 800,
                  color: "white",
                  letterSpacing: "-0.03em",
                }}
              >
                Peg<span style={{ color: "#ea580c" }}>Tag</span>
              </div>
            </div>
            {/* LOGO END */}

            <div
              style={{
                padding: "10px 24px",
                border: "2px solid #334155",
                borderRadius: "50px",
                fontSize: 24,
                fontWeight: 600,
                color: "#94a3b8",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Official Market Pulse
            </div>
          </div>

          {/* Center Data */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <div
              style={{
                fontSize: 32,
                color: "#94a3b8",
                fontWeight: 500,
                letterSpacing: "0.1em",
              }}
            >
              USD / NGN RATE
            </div>
            <div
              style={{
                fontSize: 180,
                fontWeight: 900,
                color: "white",
                lineHeight: 1,
              }}
            >
              ₦{Number(rateParam).toLocaleString()}
            </div>
            <div
              style={{
                marginTop: "40px",
                display: "flex",
                alignItems: "center",
                gap: "16px",
                backgroundColor: "rgba(234, 88, 12, 0.15)",
                padding: "16px 40px",
                borderRadius: "100px",
                border: "1px solid rgba(234, 88, 12, 0.3)",
              }}
            >
              <div
                style={{
                  width: 16,
                  height: 16,
                  backgroundColor: "#ea580c",
                  borderRadius: "50%",
                }}
              />
              <div
                style={{
                  color: "#ea580c",
                  fontSize: 28,
                  fontWeight: 700,
                  letterSpacing: "0.05em",
                }}
              >
                LIVE ORACLE DATA
              </div>
            </div>
          </div>

          {/* Footer */}
          <div
            style={{
              display: "flex",
              width: "100%",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <div style={{ fontSize: 24, color: "#64748b" }}>{date}</div>
            <div style={{ fontSize: 28, color: "#94a3b8", fontWeight: 600 }}>
              pegtag.com.ng
            </div>
          </div>
        </div>,
        { width: 1080, height: 1080 },
      );
    }

    // --- MODE 2: MERCHANT INSIGHT (Light Mode) ---
    const title = (titleParam || "MERCHANT TIP").toUpperCase();
    let rawText = textParam || "System online. Ready for input.";

    if (rawText.length > 110) {
      rawText = rawText.substring(0, 107) + "...";
    }

    return new ImageResponse(
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "space-between",
          backgroundColor: "#ffffff",
          padding: "80px",
          fontFamily: "sans-serif",
          color: "#0f172a",
        }}
      >
        {/* Header with INLINED LOGO */}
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
                position: "relative",
                display: "flex",
                width: "50px",
                height: "50px",
              }}
            >
              <svg
                width="50"
                height="50"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ea580c"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l5 5a2 2 0 0 0 2.828 0l7.172-7.172a2 2 0 0 0 0-2.828l-5-5z" />
                <path d="M6 6h.01" />
              </svg>
              <div
                style={{
                  position: "absolute",
                  top: -4,
                  right: -4,
                  width: 14,
                  height: 14,
                  backgroundColor: "#10b981",
                  borderRadius: "50%",
                  border: "3px solid #ffffff",
                }}
              />
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 48,
                fontWeight: 800,
                color: "#0f172a",
                letterSpacing: "-0.03em",
              }}
            >
              Peg<span style={{ color: "#ea580c" }}>Tag</span>
            </div>
          </div>

          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: "#cbd5e1",
              letterSpacing: "0.15em",
              textTransform: "uppercase",
            }}
          >
            PegTag Academy
          </div>
        </div>

        {/* Content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "30px",
            maxWidth: "950px",
          }}
        >
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              color: "#ea580c",
              letterSpacing: "0.05em",
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div style={{ width: 50, height: 6, backgroundColor: "#ea580c" }} />
            {title}
          </div>
          <div
            style={{
              fontSize: 80,
              fontWeight: 900,
              color: "#0f172a",
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
            }}
          >
            {rawText}
          </div>
        </div>

        {/* Footer */}
        <div style={{ width: "100%" }}>
          <div
            style={{
              width: "100%",
              height: "2px",
              backgroundColor: "#e2e8f0",
              marginBottom: "30px",
            }}
          />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div style={{ fontSize: 24, color: "#64748b", fontWeight: 500 }}>
              {breadcrumbParam || "Price for replacement, not yesterday"}
            </div>
            <div style={{ fontSize: 28, color: "#ea580c", fontWeight: 700 }}>
              pegtag.com.ng
            </div>
          </div>
        </div>
      </div>,
      { width: 1080, height: 1080 },
    );
  } catch (e: any) {
    console.error("OG Image Error:", e);
    // ✅ 3. Return readable error so we can debug if it fails again
    return new Response(`Failed to generate image. Error: ${e.message}`, {
      status: 500,
    });
  }
}
