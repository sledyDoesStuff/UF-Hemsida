import Link from "next/link";

import { LanguageChoice } from "@/components/i18n/language-switcher";
import { Logo } from "@/components/site/logo";
import { CATEGORIES, CURRENT_SCHOOL_YEAR } from "@/lib/constants";
import { isDemoMode } from "@/lib/env";
import { getT } from "@/lib/i18n/server";
import { operator } from "@/lib/operator";

const COLUMNS = [
  {
    title: "Utforska",
    links: [
      { href: "/utforska", label: "Marknadsplats" },
      { href: "/utforska?visa=foretag", label: "Alla UF-företag" },
      { href: "/kategorier", label: "Kategorier" },
      { href: "/utforska?hallbart=1", label: "Hållbart UF" },
      { href: "/skapa-konto", label: "Skapa ett kundkonto" },
      { href: "/installningar", label: "Inställningar" },
    ],
  },
  {
    title: "För UF-företag",
    links: [
      { href: "/registrera", label: "Registrera ditt UF-företag" },
      { href: "/for-uf-foretag", label: "Så funkar det" },
      { href: "/for-uf-foretag#betalningar", label: "Betalningar: kort, Klarna & Swish" },
      { href: "/logga-in", label: "Logga in" },
    ],
  },
  {
    title: "Om UF-Torget",
    links: [
      { href: "/om", label: "Om plattformen" },
      { href: "/om#trygghet", label: "Trygg handel" },
      { href: "/om#fragor", label: "Vanliga frågor" },
      { href: "/villkor", label: "Villkor" },
      { href: "/integritet", label: "Integritet & cookies" },
    ],
  },
];

export async function SiteFooter() {
  const demo = isDemoMode();
  const t = await getT();
  const contact = operator();
  return (
    <footer className="mt-24 bg-navy text-navy-foreground">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-4">
          <Logo inverted />
          <p className="max-w-xs text-sm leading-relaxed text-white/70">
            {t("Marknadsplatsen där Sveriges UF-företag säljer produkter och tjänster – och där du stöttar framtidens entreprenörer.")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <Link
                key={c.slug}
                href={`/utforska?kategori=${c.slug}`}
                className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/80 transition hover:bg-white/20"
              >
                {t(c.label)}
              </Link>
            ))}
          </div>
        </div>
        {COLUMNS.map((column) => (
          <div key={column.title}>
            <h2 className="text-sm font-bold text-white">{t(column.title)}</h2>
            <ul className="mt-4 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-white/70 transition hover:text-white">
                    {t(link.label)}
                  </Link>
                </li>
              ))}
              {column.title === "Om UF-Torget" && contact.configured && (
                <li>
                  <a href={`mailto:${contact.email}`} className="text-sm text-white/70 transition hover:text-white">
                    {t("Kontakta oss")}
                  </a>
                </li>
              )}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-white/55 md:flex-row md:items-center md:justify-between">
          <p>
            {t("© 2026 UF-Torget · Läsåret {år}. En oberoende marknadsplats för elever som driver UF-företag – inte ansluten till Ung Företagsamhet Sverige.", { år: CURRENT_SCHOOL_YEAR })}
          </p>
          <LanguageChoice inverted className="md:order-last" />
          {demo && (
            <p className="font-semibold text-amber-300">
              {t("Demoläge: exempeldata, inga riktiga betalningar.")}
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
