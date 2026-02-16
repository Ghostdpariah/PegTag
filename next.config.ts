import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "pegtag.com.ng" }],
        destination: "https://pegtag.io/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.pegtag.com.ng" }],
        destination: "https://pegtag.io/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
