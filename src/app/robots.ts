import type { MetadataRoute } from "next";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard/", "/api/", "/auth/", "/create", "/dev/", "/logo/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
