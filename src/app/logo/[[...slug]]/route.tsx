import { ImageResponse } from "next/og";

export const runtime = "edge";

// PegTag logo with text — matches PegTagLogo.tsx (Tag icon + "Peg" + "Tag")
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug?: string[] }> }
) {
  const { slug } = await params;
  const isJpeg = slug?.includes("jpg") ?? new URL(request.url).searchParams.get("format") === "jpg";

  // Matches PegTagLogo: md = icon 24px, text-xl 20px, gap-2 8px. Scale 5× for 1200px width.
  const size = { width: 1200, height: 280 };
  const tagPath =
    "M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z";
  const iconPx = 120; // 24×5
  const fontPx = 100; // 20×5
  const gapPx = 40; // 8×5

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          padding: "0 80px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: gapPx,
          }}
        >
          {/* Lucide Tag icon — same as PegTagLogo.tsx, orange #ea580c */}
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ea580c"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={tagPath} />
            <circle cx="7.5" cy="7.5" r="0.5" fill="#ea580c" />
          </svg>
          {/* Peg (dark) + Tag (orange), font-bold tracking-tight */}
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              fontFamily: "system-ui, -apple-system, sans-serif",
              fontSize: fontPx,
              fontWeight: 700,
              letterSpacing: "-0.025em",
            }}
          >
            <span style={{ color: "#0f172a" }}>Peg</span>
            <span style={{ color: "#ea580c" }}>Tag</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      ...(isJpeg ? { contentType: "image/jpeg" as const } : {}),
    }
  );
}
