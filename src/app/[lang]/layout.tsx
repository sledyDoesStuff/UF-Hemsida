import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";

import { I18nProvider } from "@/components/i18n/i18n-provider";
import { Providers } from "@/components/providers";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { TrustBar } from "@/components/site/trust-bar";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import { LOCALES, LOCALE_TAGS, isLocale } from "@/lib/i18n/config";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { messagesFor } from "@/lib/i18n/messages";
import { getT } from "@/lib/i18n/server";

import "../globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ lang: locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  const locale = await lang();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${SITE_NAME} · ${t(SITE_TAGLINE)}`, template: `%s · ${SITE_NAME}` },
    description: t(SITE_DESCRIPTION),
    openGraph: {
      type: "website",
      locale: locale === "en" ? "en_GB" : "sv_SE",
      siteName: SITE_NAME,
      description: t(SITE_DESCRIPTION),
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF9F6" },
    { media: "(prefers-color-scheme: dark)", color: "#0D1117" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await lang();
  if (!isLocale(locale)) notFound();
  const t = await getT();
  return (
    // The theme script sets class="dark" before React hydrates – hence suppressHydrationWarning.
    <html lang={LOCALE_TAGS[locale].slice(0, 2)} className={`${jakarta.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <a
          href="#innehall"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          {t("Hoppa till innehållet")}
        </a>
        <I18nProvider locale={locale} messages={messagesFor(locale)}>
          <Providers>
            <TrustBar />
            <SiteHeader />
            <main id="innehall" className="flex-1">
              {children}
            </main>
            <SiteFooter />
          </Providers>
        </I18nProvider>
      </body>
    </html>
  );
}
