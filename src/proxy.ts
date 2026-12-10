import { NextResponse, type NextRequest } from "next/server";

import { DEFAULT_LOCALE, LOCALES, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, isLocale } from "@/lib/i18n/config";
import { updateSession } from "@/lib/supabase/proxy";

/** Routes outside app/[lang]: API and the Supabase auth callback. */
const UNLOCALIZED = /^\/(api|auth)(\/|$)/;

/**
 * Visitors on the site's own *.netlify.app address are sent to the real domain
 * (NEXT_PUBLIC_SITE_URL), so nobody ends up signed in on the wrong address. Deploy previews
 * and branch deploys ("…--site.netlify.app") and the API (Stripe webhooks, returns) are left alone.
 */
function canonicalHostRedirect(request: NextRequest): NextResponse | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (!configured) return null;
  let canonical: URL;
  try {
    canonical = new URL(configured);
  } catch {
    return null;
  }

  const hosts = [request.headers.get("x-forwarded-host"), request.headers.get("host"), request.nextUrl.host]
    .map((value) => value?.split(",")[0].trim().toLowerCase().replace(/:\d+$/, ""))
    .filter((value): value is string => Boolean(value));
  // Never redirect a request that is already on the real domain (no loops, whatever the headers say).
  if (hosts.length === 0 || hosts.includes(canonical.hostname)) return null;
  if (!hosts.some((host) => host.endsWith(".netlify.app") && !host.includes("--"))) return null;

  const target = new URL(`${request.nextUrl.pathname}${request.nextUrl.search}`, canonical.origin);
  return NextResponse.redirect(target, 308);
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!pathname.startsWith("/api/")) {
    const redirect = canonicalHostRedirect(request);
    if (redirect) return redirect;
  }
  if (UNLOCALIZED.test(pathname)) return updateSession(request);

  // Supabase falls back to the Site URL (/?code=…) when a link's redirect isn't on its allow list.
  // Finish the sign-in anyway instead of showing the start page logged out.
  const authCode = request.nextUrl.searchParams.get("code");
  if (pathname === "/" && authCode && /^[0-9a-f-]{20,64}$/i.test(authCode)) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    url.search = "";
    url.searchParams.set("code", authCode);
    url.searchParams.set("next", "/dashboard");
    return NextResponse.redirect(url);
  }

  // A language link (/en/utforska) remembers the choice and drops the prefix.
  const prefix = LOCALES.find((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`));
  if (prefix) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(prefix.length + 1) || "/";
    const response = NextResponse.redirect(url);
    response.cookies.set(LOCALE_COOKIE, prefix, { path: "/", maxAge: LOCALE_COOKIE_MAX_AGE, sameSite: "lax" });
    return response;
  }

  // Every page is served from app/[lang] – same URL in both languages.
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(cookie) ? cookie : DEFAULT_LOCALE;
  const target = request.nextUrl.clone();
  target.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  target.search = search;
  return updateSession(request, (req) => NextResponse.rewrite(target, { request: req }));
}

export const config = {
  matcher: [
    // Everything except static assets, images, robots/sitemap and the Stripe webhook (raw body).
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|placeholders/|brand/|api/stripe/webhook|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
