import type { MetadataRoute } from "next";

import { data } from "@/lib/data";
import { isDemoMode, siteUrl } from "@/lib/env";

const PAGES = ["/", "/utforska", "/kategorier", "/for-uf-foretag", "/om", "/registrera", "/villkor", "/integritet"];

/** Public pages plus every published shop. Generated on request, so new shops show up at once. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages: MetadataRoute.Sitemap = PAGES.map((path) => ({
    url: `${base}${path === "/" ? "" : path}`,
    changeFrequency: path === "/" || path === "/utforska" ? "daily" : "monthly",
    priority: path === "/" ? 1 : 0.6,
  }));
  if (isDemoMode()) return pages;
  const companies = await data.listCompanies({});
  return [
    ...pages,
    ...companies.map((company) => ({
      url: `${base}/uf/${company.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
