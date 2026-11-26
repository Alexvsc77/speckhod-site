import type { MetadataRoute } from "next";

import { configuredPublicUrl } from "@/modules/catalog/content";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const url = configuredPublicUrl();
  if (!url) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/tracking", "/order/success", "/api", "/legal"],
    },
    sitemap: new URL("/sitemap.xml", url).toString(),
  };
}
