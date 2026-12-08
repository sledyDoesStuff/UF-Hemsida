import type { MetadataRoute } from "next";

import { isDemoMode, siteUrl } from "@/lib/env";

/** Demo mode is a test site full of example data: keep it out of search engines. */
export default function robots(): MetadataRoute.Robots {
  if (isDemoMode()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/admin", "/kassa", "/api/", "/auth/"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
