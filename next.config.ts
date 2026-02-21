import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  async headers() {
    return [
      {
        source: "/dashboard",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }],
      },
      {
        source: "/dashboard/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }],
      },
    ];
  },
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
  async rewrites() {
    return [
      // Serve PegTag icon for favicon.ico so desktop/mobile don't show default (e.g. Vercel)
      { source: "/favicon.ico", destination: "/icon" },
      // Serve help content from /support so /help works even when app/help segment is not picked up
      { source: "/help", destination: "/support" },
      { source: "/help/", destination: "/support" },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG || "",
  project: process.env.SENTRY_PROJECT || "",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
});
