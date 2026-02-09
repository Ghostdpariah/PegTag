import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  // --- INPUTS ---
  const rateParam = searchParams.get("rate");
  const titleParam = searchParams.get("title");
  const textParam = searchParams.get("text");

  // 3. Breadcrumbs Logic (Philosophy > Sales)
  // We can pass this from the URL or default to a rotation
  const breadcrumbParam = searchParams.get("breadcrumb");
  const defaultBreadcrumbs = [
    "Built for FX-exposed merchants",
    "Price for replacement, not yesterday",
    "Verification > Screenshots",
    "Volatility protection for retail",
  ];
  // Pick a random one if not provided
  const randomBreadcrumb =
    defaultBreadcrumbs[Math.floor(Math.random() * defaultBreadcrumbs.length)];
  const footerTagline = breadcrumbParam || randomBreadcrumb;

  // Common Date
  const date = new Date().toLocaleDateString("en-NG", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  // --- MODE 1: MARKET PULSE (The "Urgency" Card) ---
  if (rateParam) {
    const rateValue = Number(rateParam).toLocaleString();
    return new ImageResponse(
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#0f172a", // Slate 900
          backgroundImage:
            "radial-gradient(circle at 50% 0%, #1e293b, #0f172a)",
          padding: "80px",
          fontFamily: "sans-serif",
          color: "white",
        }}
      >
        {/* Top */}
        <div
          style={{
            display: "flex",
            width: "100%",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <LogoBadge dark={false} />
          <div
            style={{
              padding: "10px 24px",
              border: "1px solid #334155",
              borderRadius: "50px",
              fontSize: 20,
              fontWeight: 600,
              color: "#94a3b8",
              letterSpacing: "0.05em",
              textTransform: "uppercase",
            }}
          >
            Official Market Pulse
          </div>
        </div>

        {/* Center: The Data */}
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
              fontSize: 28,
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
              lineHeight: 1,
              color: "white",
              textShadow: "0 0 60px rgba(234, 88, 12, 0.4)",
            }}
          >
            ₦{rateValue}
          </div>

          <div
            style={{
              marginTop: "40px",
              display: "flex",
              alignItems: "center",
              gap: "12px",
              backgroundColor: "rgba(234, 88, 12, 0.1)",
              padding: "12px 32px",
              borderRadius: "100px",
              border: "1px solid rgba(234, 88, 12, 0.3)",
            }}
          >
            <div
              style={{
                width: 12,
                height: 12,
                backgroundColor: "#ea580c",
                borderRadius: "50%",
                boxShadow: "0 0 10px #ea580c",
              }}
            />
            <div
              style={{
                color: "#ea580c",
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: "0.05em",
              }}
            >
              LIVE ORACLE DATA
            </div>
          </div>
        </div>

        {/* Footer */}
        <Footer
          date={date}
          tagline="Secure your inventory value today."
          dark={true}
        />
      </div>,
      { width: 1080, height: 1080 },
    );
  }

  // --- MODE 2: MERCHANT INSIGHT (The "Education" Card) ---
  const title = (titleParam || "MERCHANT TIP").toUpperCase();
  // 1. TEXT CONTROL: Clamp text to 110 chars to prevent breakage
  let rawText =
    textParam ||
    "Inflation is silent theft. If you are not pricing for replacement cost, you are slowly liquidating your own business.";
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
        backgroundImage: "linear-gradient(to bottom right, #f8fafc, #e2e8f0)",
        padding: "80px",
        fontFamily: "sans-serif",
        color: "#0f172a",
      }}
    >
      {/* Top */}
      <div
        style={{
          display: "flex",
          width: "100%",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <LogoBadge dark={true} />
        <div
          style={{
            fontSize: 20,
            fontWeight: 800,
            color: "#cbd5e1",
            letterSpacing: "0.15em",
            textTransform: "uppercase",
          }}
        >
          PegTag Academy
        </div>
      </div>

      {/* Center: The Insight */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "30px",
          maxWidth: "900px",
        }}
      >
        <div
          style={{
            fontSize: 28,
            fontWeight: 800,
            color: "#ea580c",
            letterSpacing: "0.05em",
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div style={{ width: 40, height: 4, backgroundColor: "#ea580c" }} />
          {title}
        </div>

        {/* Typography designed for readability */}
        <div
          style={{
            fontSize: 72,
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
            color: "#1e293b",
          }}
        >
          {rawText}
        </div>
      </div>

      {/* Footer: Philosophy Breadcrumb */}
      <div style={{ width: "100%" }}>
        <div
          style={{
            width: "100%",
            height: "2px",
            backgroundColor: "#e2e8f0",
            marginBottom: "30px",
          }}
        />
        <Footer date={date} tagline={footerTagline} dark={false} />
      </div>
    </div>,
    { width: 1080, height: 1080 },
  );
}

// --- HELPER COMPONENTS ---

function LogoBadge({ dark }: { dark: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
      <div
        style={{
          width: "60px",
          height: "60px",
          backgroundColor: "#ea580c",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "14px",
          color: "white",
          fontSize: "36px",
          fontWeight: 900,
        }}
      >
        P
      </div>
      <div
        style={{
          fontSize: 36,
          fontWeight: 900,
          color: dark ? "#0f172a" : "white",
          letterSpacing: "-0.04em",
        }}
      >
        PEGTAG
      </div>
    </div>
  );
}

function Footer({
  date,
  tagline,
  dark,
}: {
  date: string;
  tagline: string;
  dark: boolean;
}) {
  const textColor = dark ? "#94a3b8" : "#64748b";
  const brandColor = dark ? "white" : "#0f172a";

  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <div style={{ fontSize: 24, color: brandColor, fontWeight: 700 }}>
          {tagline}
        </div>
        <div style={{ fontSize: 18, color: textColor, fontWeight: 500 }}>
          {date}
        </div>
      </div>
      <div style={{ fontSize: 24, color: textColor, fontWeight: 600 }}>
        pegtag.com.ng
      </div>
    </div>
  );
}
