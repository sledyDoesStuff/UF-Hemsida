import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ChartColumn,
  CreditCard,
  Eye,
  Inbox,
  PackagePlus,
  Rocket,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Users,
} from "lucide-react";

import { PlanCard } from "@/components/plans/plan-card";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { CURRENT_SCHOOL_YEAR } from "@/lib/constants";
import { LISTING_FEE_SEK, PLANS, plusBreakEvenSek } from "@/lib/plans";
import { formatSek } from "@/lib/utils";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("För UF-företag"),
    description: t("Skapa en butik för ert UF-företag på några minuter. Ta betalt med kort och Klarna via Stripe – eller med Swish om ni är under 18."),
  };
}

const FEATURES = [
  { icon: Store, title: "Egen butikssida", text: "Omslagsbild, logga, om oss, sociala medier och ert team – på en snygg profil." },
  { icon: Eye, title: "Live-förhandsvisning", text: "Se exakt hur butiken ser ut medan ni fyller i, innan ni publicerar." },
  { icon: PackagePlus, title: "Produkter & tjänster", text: "Priser i kronor, lagersaldo och bilder. Sälj fysiska varor eller boka tjänster." },
  { icon: Inbox, title: "Beställningar & meddelanden", text: "Allt samlat i UF-panelen – bekräfta Swish, markera som skickat och svara kunder." },
  { icon: ChartColumn, title: "Koll på försäljningen", text: "Se intäkter och ordrar direkt – och med Plus även besök, klick och konvertering." },
  { icon: Users, title: "Hela teamet syns", text: "Visa VD, ekonomi, marknadsföring och sälj – kunder gillar att se vilka ni är." },
];

/** Placeholders used by the texts below (filled in at render time, after translation). */
const VARS = {
  avgift: LISTING_FEE_SEK,
  bas: PLANS.bas.cardFeePercent,
  plusPris: PLANS.plus.monthlyPriceSek,
  plus: PLANS.plus.cardFeePercent,
};

const FAQ = [
  {
    q: "Vad kostar det?",
    a: "{avgift} kr i registreringsavgift, en gång per läsår. Med Bas tar UF-Torget sedan {bas} % av kort- och Klarnaförsäljningen – med Plus ({plusPris} kr/mån) bara {plus} %. Swish-betalningar går direkt till er och UF-Torget tar ingen avgift på dem.",
  },
  {
    q: "Vem betalar Stripes avgifter?",
    a: "Ni. Kortbetalningarna går direkt till ert eget Stripe-konto, och Stripe drar sin ordinarie avgift där innan pengarna betalas ut. Swish-avgiften beror på er bank.",
  },
  {
    q: "Kan vi säga upp Plus?",
    a: "Ja, när som helst – det finns ingen bindningstid. Plus gäller månaden ut. Sedan syns de tre första produkterna och resten döljs, inget raderas.",
  },
  {
    q: "Vi är under 18 – kan vi ändå ta betalt?",
    a: "Ja! Aktivera Swish med ert företags 123-nummer eller kassörens mobilnummer. Kunden får ett unikt referensnummer och en QR-kod, och ni bekräftar betalningen i panelen när pengarna kommit in.",
  },
  {
    q: "Vem kan koppla Stripe?",
    a: "Stripe kräver att kontoinnehavaren är minst 18 år, till exempel en myndig teammedlem eller en målsman. Pengarna betalas ut till det bankkonto som kopplas.",
  },
  {
    q: "Måste vi vara registrerade hos Ung Företagsamhet?",
    a: "Ja. UF-Torget är bara för UF-företag som är registrerade för det aktuella läsåret – ni intygar det när ni skapar butiken.",
  },
];

export default async function ForCompaniesPage() {
  const t = await getT();
  return (
    <>
      <section className="relative overflow-hidden border-b bg-card">
        <div className="bg-dots pointer-events-none absolute inset-0 opacity-50" />
        <div className="container-page relative grid gap-10 py-16 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:py-20">
          <div className="space-y-6">
            <p className="text-sm font-bold tracking-wide text-brand-strong uppercase">{t("För UF-företag")}</p>
            <h1 className="text-4xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl">
              {t("Ge ert UF-företag en butik som känns som en riktig startup")}
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              {t("Skapa profil, lägg upp produkter och börja sälja – på en eftermiddag. {avgift} kr för hela läsåret, sedan betalar ni bara när ni säljer.", VARS)}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="xl">
                <Link href="/registrera">
                  <Rocket /> {t("Registrera ditt UF-företag")}
                </Link>
              </Button>
              <Button asChild size="xl" variant="outline">
                <Link href="/logga-in">{t("Logga in")}</Link>
              </Button>
            </div>
          </div>
          <ol className="grid gap-3">
            {[
              ["1", "Skapa profil", "Namn, län, skola, kategori, pitch och team."],
              ["2", "Lägg upp produkter/tjänster", "Bilder, priser och lager – förhandsgranska live."],
              ["3", "Publicera och nå fler kunder", "Betala {avgift} kr och dela länken på Instagram och TikTok."],
            ].map(([n, title, text]) => (
              <li key={n} className="flex items-start gap-4 rounded-3xl border bg-background p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand text-lg font-extrabold text-primary-foreground">
                  {n}
                </span>
                <span>
                  <span className="block font-bold">{t(title)}</span>
                  <span className="block text-sm text-muted-foreground">{t(text, VARS)}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-16">
        <SectionHeading eyebrow={t("Allt ni behöver")} title={t("Byggt för hur UF-företag faktiskt jobbar")} />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.title} className="rounded-3xl border bg-card p-6">
              <f.icon className="size-6 text-brand-strong" aria-hidden />
              <h3 className="mt-4 font-bold">{t(f.title)}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t(f.text)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="betalningar" className="scroll-mt-24 border-y bg-card">
        <div className="container-page py-16">
          <SectionHeading
            align="center"
            eyebrow={t("Betalningar")}
            title={t("Två sätt att ta betalt – välj det som passar er")}
            description={t("Många UF-elever är under 18 och kan inte ha ett eget Stripe-konto. Därför har UF-Torget en dubbel kassa.")}
          />
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-3xl border bg-background p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-navy text-white">
                  <CreditCard className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{t("Alternativ 1")}</p>
                  <h3 className="text-lg font-bold">Stripe Connect – kort & Klarna</h3>
                </div>
              </div>
              <ul className="mt-5 grid gap-2.5 text-sm">
                <li className="flex gap-2">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> {t("Betalningen verifieras automatiskt – ordern markeras som betald direkt.")}
                </li>
                <li className="flex gap-2">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> {t("Kunden kan dela upp betalningen med Klarna.")}
                </li>
                <li className="flex gap-2">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sun-strong" aria-hidden /> {t("Kontoinnehavaren måste vara 18 år, t.ex. en myndig teammedlem eller målsman.")}
                </li>
              </ul>
            </div>
            <div className="rounded-3xl border border-amber-200 bg-sun-soft/60 p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-sun text-navy">
                  <Smartphone className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-bold tracking-wide text-amber-800/70 uppercase">{t("Alternativ 2")}</p>
                  <h3 className="text-lg font-bold">{t("Swish – perfekt för er under 18")}</h3>
                </div>
              </div>
              <ul className="mt-5 grid gap-2.5 text-sm">
                <li className="flex gap-2">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> {t("Använd företagets 123-nummer eller kassörens mobilnummer.")}
                </li>
                <li className="flex gap-2">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> {t("Kunden får QR-kod och ett unikt referensnummer (t.ex. UF-9274).")}
                </li>
                <li className="flex gap-2">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> {t("Ni bekräftar betalningen i panelen – lagret reserveras under tiden.")}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="priser" aria-labelledby="priser-rubrik" className="container-page scroll-mt-24 py-16">
        <SectionHeading
          id="priser-rubrik"
          align="center"
          eyebrow={t("Priser")}
          title={t("Ett pris för att synas – sedan väljer ni nivå")}
          description={t("Registreringsavgiften ({avgift} kr) betalas en gång och gäller hela läsåret {år}. Betala med kort eller Swish.", { ...VARS, år: CURRENT_SCHOOL_YEAR })}
        />
        <div className="mx-auto grid max-w-4xl items-stretch gap-5 md:grid-cols-2">
          <PlanCard plan={PLANS.bas} />
          <PlanCard plan={PLANS.plus}>
            <p className="rounded-2xl bg-sun-soft/70 p-3 text-sm text-amber-950 dark:text-[#fef3c7]">
              <Sparkles className="mr-1.5 inline size-4 align-[-3px] text-sun-strong" aria-hidden />
              {t("Lönar sig redan vid ca {belopp} i kortförsäljning per månad. Ingen bindningstid.", { belopp: formatSek(plusBreakEvenSek()) })}
            </p>
          </PlanCard>
        </div>
        <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-muted-foreground">
          {t("Stripes egna avgifter för kort och Klarna dras från ert Stripe-konto. Swish-betalningar går direkt till ert Swish-nummer – UF-Torget tar ingen avgift på dem.")}
        </p>
      </section>

      <section className="container-page border-t py-16">
        <SectionHeading eyebrow={t("Frågor & svar")} title={t("Bra att veta innan ni börjar")} />
        <dl className="grid gap-4 md:grid-cols-2">
          {FAQ.map((item) => (
            <div key={item.q} className="rounded-3xl border bg-card p-6">
              <dt className="font-bold">{t(item.q)}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(item.a, VARS)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-10 flex justify-center">
          <Button asChild size="xl">
            <Link href="/registrera">
              {t("Kom igång")} <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
