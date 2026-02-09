import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

// ✅ 1. Edge Runtime (Fast & Safe with new SVG fix)
export const runtime = "edge";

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
          {/* Header */}
          <div
            style={{
              display: "flex",
              width: "100%",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Logo dark={false} />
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
                  display: "flex",
                  width: 16,
                  height: 16,
                  backgroundColor: "#ea580c",
                  borderRadius: "8px",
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

    // ✅ Default text shows MAX length so you can test the layout
    let rawText =
      textParam ||
      "Inflation is silent theft. Pricing for replacement cost is the only way to protect your business capital.";

    if (rawText.length > 120) {
      rawText = rawText.substring(0, 117) + "...";
    }

    return new ImageResponse(
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "space-between", // Keeps Header top, Footer bottom
          backgroundColor: "#ffffff",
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
          <Logo dark={true} />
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

        {/* ✅ Content Area: Uses flex-grow to fill the middle space perfectly */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center", // Vertically centers the text block
            flexGrow: 1,
            width: "100%",
            paddingTop: "40px",
            paddingBottom: "40px",
            gap: "30px",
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
            <div
              style={{
                display: "flex",
                width: 50,
                height: 6,
                backgroundColor: "#ea580c",
              }}
            />
            {title}
          </div>
          {/* Typography Logic: Handles wrapping automatically */}
          <div
            style={{
              fontSize: 80,
              fontWeight: 900,
              color: "#0f172a",
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
              maxWidth: "950px", // Prevents touching edges
            }}
          >
            {rawText}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{ display: "flex", width: "100%", flexDirection: "column" }}
        >
          <div
            style={{
              display: "flex",
              width: "100%",
              height: "2px",
              backgroundColor: "#e2e8f0",
              marginBottom: "30px",
            }}
          />
          <div
            style={{
              display: "flex",
              width: "100%",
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
    return new Response(`Failed to generate image: ${e.message}`, {
      status: 500,
    });
  }
}

// ✅ FIXED LOGO COMPONENT
// - Added flexShrink: 0 so it never squashes
// - Adjusted SVG viewBox and Width to look correct
function Logo({ dark }: { dark: boolean }) {
  const textColor = dark ? "#0f172a" : "white";
  const borderColor = dark ? "#ffffff" : "#0f172a"; // Border around green dot matches background

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "20px",
        flexShrink: 0,
      }}
    >
      {/* Icon Container: Fixed size, no squashing */}
      <div
        style={{
          position: "relative",
          display: "flex",
          width: 60,
          height: 60,
          flexShrink: 0,
        }}
      >
        <svg width="60" height="60" viewBox="0 0 24 24" fill="none">
          {/* Tag Shape */}
          <path
            d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l5 5a2 2 0 0 0 2.828 0l7.172-7.172a2 2 0 0 0 0-2.828l-5-5z"
            stroke="#ea580c"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6 6h.01"
            stroke="#ea580c"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Green Dot inside SVG */}
          <circle
            cx="19"
            cy="5"
            r="3.5"
            fill="#10b981"
            stroke={borderColor}
            strokeWidth="1.5"
          />
        </svg>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 56,
          fontWeight: 900,
          color: textColor,
          letterSpacing: "-0.04em",
          lineHeight: 1,
        }}
      >
        Peg<span style={{ color: "#ea580c" }}>Tag</span>
      </div>
    </div>
  );
}
