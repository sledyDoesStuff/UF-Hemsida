import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Heart, Leaf, MessageCircle, ShieldCheck, Smartphone, Sprout } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CURRENT_SCHOOL_YEAR } from "@/lib/constants";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Om plattformen"),
    description: t("UF-Torget är marknadsplatsen där Sveriges UF-företag säljer produkter och tjänster. Så funkar trygg handel."),
  };
}

const FAQ = [
  {
    q: "Vad är ett UF-företag?",
    a: "Ett UF-företag drivs av gymnasieelever under ett läsår inom Ung Företagsamhet. Eleverna tar fram en affärsidé, startar företaget, säljer och avvecklar det i slutet av året.",
  },
  {
    q: "Vem skickar min beställning?",
    a: "UF-företaget själva. Du ser frakt eller upphämtning i kassan, och kan alltid kontakta teamet direkt via butikssidan.",
  },
  {
    q: "Hur fungerar betalning med Swish?",
    a: "Du lägger beställningen och får UF-företagets Swish-nummer, beloppet och ett unikt referensnummer – skanna QR-koden eller fyll i manuellt. UF-företaget bekräftar när betalningen kommit in.",
  },
  {
    q: "Vad händer om något blir fel?",
    a: "Kontakta UF-företaget först – de vill att du ska bli nöjd. Kortbetalningar via Stripe omfattas dessutom av kortutgivarens skydd.",
  },
];

export default async function AboutPage() {
  const t = await getT();
  return (
    <div className="container-page py-12 sm:py-16">
      <header className="mx-auto max-w-3xl space-y-5 text-center">
        <p className="text-sm font-bold tracking-wide text-brand-strong uppercase">{t("Om plattformen")}</p>
        <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
          {t("Vi gör det enkelt att handla av – och stötta – framtidens entreprenörer")}
        </h1>
        <p className="text-lg text-muted-foreground">
          {t("UF-Torget samlar UF-företag från hela Sverige på ett ställe. Eleverna får en riktig kanal att sälja i, och du hittar unika produkter med en historia bakom.")}
        </p>
      </header>

      <ul className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
        {[
          { icon: Sprout, title: "Riktiga företag", text: "Varje butik drivs av elever som lär sig entreprenörskap på riktigt." },
          { icon: Leaf, title: "Lokalt & hållbart", text: "Filtrera på Hållbart UF och handla nära – många erbjuder upphämtning." },
          { icon: Heart, title: "Varje köp räknas", text: "Intäkterna går direkt till UF-företaget och deras årsresultat." },
        ].map((item) => (
          <li key={item.title} className="rounded-3xl border bg-card p-6 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-strong">
              <item.icon className="size-6" aria-hidden />
            </span>
            <h2 className="mt-4 font-bold">{t(item.title)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t(item.text)}</p>
          </li>
        ))}
      </ul>

      <section id="trygghet" className="mx-auto mt-16 max-w-5xl scroll-mt-24 rounded-[2rem] bg-navy p-8 text-white sm:p-12">
        <h2 className="text-3xl font-extrabold tracking-tight">{t("Trygg handel")}</h2>
        <p className="mt-3 max-w-2xl text-white/70">
          {t("Alla företag på UF-Torget är registrerade UF-företag för läsåret {år}. Så här skyddar vi dig som köpare:", { år: CURRENT_SCHOOL_YEAR })}
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {[
            {
              icon: BadgeCheck,
              title: "Registrerade UF-företag",
              text: "Varje UF-företag intygar sin registrering hos Ung Företagsamhet. Verifierade företag får en grön bock.",
            },
            {
              icon: ShieldCheck,
              title: "Säkra kortbetalningar",
              text: "Kort och Klarna hanteras av Stripe – UF-Torget eller UF-företaget ser aldrig dina kortuppgifter.",
            },
            {
              icon: Smartphone,
              title: "Swish med unik referens",
              text: "Varje Swish-order får ett eget referensnummer så att betalningen kan matchas mot rätt beställning.",
            },
            {
              icon: MessageCircle,
              title: "Nära kontakt",
              text: "Frågor går direkt till teamet bakom företaget via butikssidan eller e-post.",
            },
          ].map((item) => (
            <li key={item.title} className="rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
              <item.icon className="size-5 text-emerald-300" aria-hidden />
              <h3 className="mt-3 font-semibold">{t(item.title)}</h3>
              <p className="mt-1 text-sm text-white/65">{t(item.text)}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-xs text-white/50">
          {t("UF-Torget är en oberoende marknadsplats och är inte ansluten till Ung Företagsamhet Sverige.")}
        </p>
      </section>

      <section id="fragor" className="mx-auto mt-16 max-w-3xl scroll-mt-24">
        <h2 className="text-3xl font-extrabold tracking-tight">{t("Vanliga frågor")}</h2>
        <div className="mt-6 divide-y rounded-3xl border bg-card">
          {FAQ.map((item) => (
            <details key={item.q} className="group p-6 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {t(item.q)}
                <span className="text-xl leading-none text-brand-strong transition group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(item.a)}</p>
            </details>
          ))}
        </div>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/utforska">{t("Utforska UF-företag")}</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/for-uf-foretag">{t("Är du UF-elev?")}</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
