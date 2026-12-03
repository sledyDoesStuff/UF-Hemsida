import type { CompanyProfileInput } from "@/lib/data/backend";
import { type CompanyProfileValues, normalizeSocialUrl } from "@/lib/validation";

/** Form values (handles like "@ecowrap.uf") → stored profile (full URLs, nulls). */
export function toProfileInput(values: CompanyProfileValues): CompanyProfileInput {
  const { instagram, tiktok, linkedin, website, contactEmail, ...rest } = values;
  return {
    ...rest,
    instagramUrl: normalizeSocialUrl("instagram", instagram),
    tiktokUrl: normalizeSocialUrl("tiktok", tiktok),
    linkedinUrl: normalizeSocialUrl("linkedin", linkedin),
    websiteUrl: normalizeSocialUrl("website", website),
    contactEmail: contactEmail || null,
  };
}

/** Stored URL → what the owner typed (shows "@handle" for Instagram/TikTok). */
export function socialInputValue(kind: "instagram" | "tiktok" | "linkedin" | "website", url: string | null): string {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/^\/+|\/+$/g, "");
    if (kind === "instagram" && /instagram\.com$/i.test(parsed.hostname) && path && !path.includes("/")) return `@${path}`;
    if (kind === "tiktok" && /tiktok\.com$/i.test(parsed.hostname) && path.startsWith("@") && !path.includes("/")) return path;
  } catch {
    // fall through
  }
  return url;
}
