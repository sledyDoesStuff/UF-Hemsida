/**
 * UF-Torget is written in Swedish; English is a translation layer on top.
 *
 * The language lives in a cookie. src/proxy.ts rewrites every page request to
 * /sv/… or /en/… internally (app/[lang]), so URLs and links stay the same in
 * both languages and both are prerendered.
 */
export const LOCALES = ["sv", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "sv";
export const LOCALE_COOKIE = "uf_lang";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const LOCALE_NAMES: Record<Locale, string> = { sv: "Svenska", en: "English" };
/** BCP 47 tags for Intl formatting and <html lang>. */
export const LOCALE_TAGS: Record<Locale, string> = { sv: "sv-SE", en: "en-GB" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** "/sv/utforska" → "/utforska" (server prerenders see the rewritten path, browsers the real one). */
export function stripLocale(pathname: string): string {
  const match = /^\/(sv|en)(?=\/|$)/.exec(pathname);
  return match ? pathname.slice(match[0].length) || "/" : pathname;
}
