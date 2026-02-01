import { ImageResponse } from "next/og";

// Route segment config
export const runtime = "edge";

// Image metadata
export const alt = "PegTag - The Inflation-Proof Price Tag";
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#fff",
        backgroundImage:
          "radial-gradient(circle at 25px 25px, #ea580c 2%, transparent 0%), radial-gradient(circle at 75px 75px, #ea580c 2%, transparent 0%)",
        backgroundSize: "100px 100px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "20px",
        }}
      >
        {/* Logo Icon */}
        <svg
          width="80"
          height="80"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#ea580c"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" />
          <path d="M7 7h.01" />
        </svg>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 80,
          fontWeight: 900,
          letterSpacing: "-0.05em",
          color: "#0f172a",
          marginBottom: "20px",
        }}
      >
        PEGTAG
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 30,
          fontWeight: 700,
          color: "#ea580c",
          textTransform: "uppercase",
          letterSpacing: "0.1em",
        }}
      >
        Don't Sell at a Loss.
      </div>
    </div>,
    {
      ...size,
    },
  );
}
