import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  Leaf,
  MessageCircle,
  PackagePlus,
  Rocket,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  TrendingUp,
} from "lucide-react";

import { CategoryIcon } from "@/components/marketplace/category-icon";
import { CompanyCard } from "@/components/marketplace/company-card";
import { ProductCard } from "@/components/marketplace/product-card";
import { QuickSearch } from "@/components/marketplace/quick-search";
import { CardGridSkeleton } from "@/components/marketplace/skeletons";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CATEGORIES, CURRENT_SCHOOL_YEAR } from "@/lib/constants";
import { data } from "@/lib/data";
import { getT } from "@/lib/i18n/server";
import { LISTING_FEE_SEK } from "@/lib/plans";

const HERO_COLLAGE = [
  { src: "/placeholders/products/ecowrap-3-pack.svg", label: "EcoWrap UF", price: "189 kr", className: "top-0 left-6 w-44 rotate-[-6deg] sm:w-52" },
  { src: "/placeholders/products/kaffe-fyris.svg", label: "KaffeKultur UF", price: "119 kr", className: "top-10 right-0 w-40 rotate-[5deg] sm:w-48" },
  { src: "/placeholders/products/rebag-seglarvaska.svg", label: "ReBag Stockholm UF", price: "449 kr", className: "bottom-0 left-16 w-48 rotate-[3deg] sm:w-56" },
];

const STEPS = [
  {
    icon: Store,
    title: "1. Skapa profil",
    text: "Berätta om er idé, ert team och er skola. Ni ser en live-förhandsvisning av butiken medan ni fyller i.",
  },
  {
    icon: PackagePlus,
    title: "2. Lägg upp produkter/tjänster",
    text: "Bilder, priser i kronor och lagersaldo. Allt från vaxdukar till cykelservice och hemsidor.",
  },
  {
    icon: TrendingUp,
    title: "3. Nå fler kunder",
    text: "Sälj till hela Sverige – med kort och Klarna via Stripe, eller Swish om ni är under 18.",
  },
];

export default async function HomePage() {
  const t = await getT();
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-dots pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="pointer-events-none absolute -top-32 -right-32 size-[28rem] rounded-full bg-emerald-200/40 blur-3xl" />
        <div className="pointer-events-none absolute top-40 -left-40 size-[24rem] rounded-full bg-amber-200/40 blur-3xl" />
        <div className="container-page relative grid items-center gap-12 pt-12 pb-16 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:pt-20 lg:pb-24">
          <div className="space-y-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-card px-3.5 py-1.5 text-xs font-semibold text-brand-strong shadow-sm sm:text-sm">
              <Sparkles className="size-4 text-sun" aria-hidden /> {t("Läsåret {år} · Kort, Klarna & Swish", { år: CURRENT_SCHOOL_YEAR })}
            </p>
            <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              {t("Upptäck framtidens entreprenörer –")}{" "}
              <span className="relative whitespace-nowrap text-brand-strong">
                {t("stötta lokala")}
                <svg aria-hidden viewBox="0 0 300 12" className="absolute -bottom-2 left-0 h-3 w-full text-sun" preserveAspectRatio="none">
                  <path d="M2 9c60-6 120-8 296-4" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </span>{" "}
              {t("UF-företag")}
            </h1>
            <p className="max-w-xl text-lg text-pretty text-muted-foreground sm:text-xl">
              {t("Handla hållbara produkter, smart tech och personliga tjänster direkt från elever som driver UF-företag i hela Sverige. Varje köp är en investering i någons första företag.")}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="xl">
                <Link href="/registrera">
                  <Rocket /> {t("Registrera ditt UF-företag")}
                </Link>
              </Button>
              <Button asChild size="xl" variant="outline">
                <Link href="/utforska">
                  {t("Utforska UF-företag")} <ArrowRight />
                </Link>
              </Button>
            </div>
            <Suspense fallback={<Skeleton className="h-5 w-72" />}>
              <HeroStats />
            </Suspense>
          </div>

          <div className="relative mx-auto hidden h-[26rem] w-full max-w-md md:block" aria-hidden>
            {HERO_COLLAGE.map((item) => (
              <div
                key={item.src}
                className={`absolute rounded-3xl border bg-card p-2.5 shadow-xl shadow-emerald-950/10 transition duration-500 hover:rotate-0 ${item.className}`}
              >
                <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
                  <Image src={item.src} alt="" fill sizes="220px" className="object-cover" priority />
                </div>
                <div className="flex items-center justify-between gap-2 px-1.5 pt-2.5 pb-1 text-xs">
                  <span className="truncate font-semibold">{item.label}</span>
                  <span className="font-bold text-brand-strong">{item.price}</span>
                </div>
              </div>
            ))}
            <div className="absolute top-1/2 -left-6 flex items-center gap-2 rounded-2xl border bg-card px-3 py-2 text-xs font-semibold shadow-lg">
              <BadgeCheck className="size-4 text-brand" /> {t("Registrerat UF-företag")}
            </div>
            <div className="absolute right-2 bottom-16 flex items-center gap-2 rounded-2xl bg-navy px-3 py-2 text-xs font-semibold text-white shadow-lg">
              <Smartphone className="size-4 text-sun" /> Swish: UF-4821
            </div>
          </div>
        </div>

        <div className="container-page relative -mt-4 pb-6 lg:-mt-8">
          <QuickSearch />
          <div className="scrollbar-none mt-4 flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((category) => (
              <Link
                key={category.slug}
                href={`/utforska?kategori=${category.slug}`}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold ring-1 ring-inset transition hover:-translate-y-0.5 ${category.tone}`}
              >
                <CategoryIcon category={category.slug} className="size-4" /> {t(category.label)}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Utvalda UF-företag */}
      <section aria-labelledby="utvalda" className="container-page py-16">
        <SectionHeading
          id="utvalda"
          eyebrow={t("Utvalda UF-företag")}
          title={t("Unga företag med stora idéer")}
          description={t("Handplockade UF-företag från hela landet – från hållbart hantverk till kaffe och kod.")}
          action={
            <Button asChild variant="outline">
              <Link href="/utforska?visa=foretag">
                {t("Se alla UF-företag")} <ArrowRight />
              </Link>
            </Button>
          }
        />
        <Suspense fallback={<CardGridSkeleton count={6} />}>
          <FeaturedCompanies />
        </Suspense>
      </section>

      {/* Hur det fungerar */}
      <section aria-labelledby="hur" className="border-y bg-card">
        <div className="container-page py-16">
          <SectionHeading
            id="hur"
            align="center"
            eyebrow={t("Hur det fungerar")}
            title={t("Från idé till första kund på en eftermiddag")}
            description={t("Ni sköter er försäljning – vi gör det enkelt att synas. {avgift} kr i registreringsavgift per läsår, sedan betalar ni bara när ni säljer.", { avgift: LISTING_FEE_SEK })}
          />
          <ol className="grid gap-5 md:grid-cols-3">
            {STEPS.map((step) => (
              <li key={step.title} className="relative rounded-3xl border bg-background p-7">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-brand text-primary-foreground shadow-sm">
                  <step.icon className="size-6" aria-hidden />
                </span>
                <h3 className="mt-5 text-lg font-bold">{t(step.title)}</h3>
                <p className="mt-2 text-muted-foreground">{t(step.text)}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex justify-center">
            <Button asChild size="lg">
              <Link href="/for-uf-foretag">
                {t("Läs mer för UF-företag")} <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Nya produkter */}
      <section aria-labelledby="nytt" className="container-page py-16">
        <SectionHeading
          id="nytt"
          eyebrow={t("Nytt på torget")}
          title={t("Senaste produkterna & tjänsterna")}
          action={
            <Button asChild variant="outline">
              <Link href="/utforska">
                {t("Visa alla")} <ArrowRight />
              </Link>
            </Button>
          }
        />
        <Suspense fallback={<CardGridSkeleton count={8} variant="product" />}>
          <LatestProducts />
        </Suspense>
      </section>

      {/* Trygg handel */}
      <section aria-labelledby="trygg" className="container-page pb-4">
        <div className="grid gap-8 overflow-hidden rounded-[2rem] bg-navy p-8 text-white sm:p-12 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div className="space-y-4">
            <p className="text-sm font-bold tracking-wide text-emerald-300 uppercase">{t("Trygg handel")}</p>
            <h2 id="trygg" className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
              {t("Alla företag är registrerade UF-företag för läsåret {år}", { år: CURRENT_SCHOOL_YEAR })}
            </h2>
            <p className="text-white/70">
              {t("Varje UF-företag intygar sin registrering hos Ung Företagsamhet när de skapar sin butik, och verifierade företag får en grön bock.")}
            </p>
            <Button asChild variant="amber" size="lg">
              <Link href="/om#trygghet">{t("Så skyddas du som köpare")}</Link>
            </Button>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: ShieldCheck, title: "Registrerade UF-företag", text: "Endast aktiva UF-företag får sälja på torget." },
              { icon: CreditCard, title: "Kort & Klarna via Stripe", text: "Betalningen verifieras automatiskt." },
              { icon: Smartphone, title: "Swish med referens", text: "Unikt referensnummer per order – lätt att stämma av." },
              { icon: MessageCircle, title: "Direktkontakt", text: "Frågor går direkt till eleverna som driver företaget." },
            ].map((item) => (
              <li key={item.title} className="rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
                <item.icon className="size-5 text-emerald-300" aria-hidden />
                <p className="mt-3 font-semibold">{t(item.title)}</p>
                <p className="mt-1 text-sm text-white/65">{t(item.text)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA för UF-elever */}
      <section className="container-page pt-16">
        <div className="relative overflow-hidden rounded-[2rem] border border-emerald-200 bg-brand-soft p-8 sm:p-12">
          <Leaf className="absolute -right-6 -bottom-6 size-48 rotate-12 text-emerald-200" aria-hidden />
          <div className="relative max-w-2xl space-y-4">
            <h2 className="text-3xl font-extrabold tracking-tight text-balance">{t("Driver du ett UF-företag?")}</h2>
            <p className="text-lg text-emerald-950/70">
              {t("Skapa en snygg butik på några minuter, ta betalt med kort, Klarna eller Swish och nå kunder i hela Sverige.")}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/registrera">
                  <Rocket /> {t("Registrera ditt UF-företag")}
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/for-uf-foretag">{t("Så funkar det")}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

async function HeroStats() {
  const stats = await data.getMarketplaceStats();
  const t = await getT();
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
      <span>
        <strong className="text-foreground">{stats.companies}</strong> {t("UF-företag")}
      </span>
      <span aria-hidden>·</span>
      <span>
        <strong className="text-foreground">{stats.products}</strong> {t("produkter & tjänster")}
      </span>
      <span aria-hidden>·</span>
      <span>
        <strong className="text-foreground">{stats.regions}</strong> {t("län")}
      </span>
    </p>
  );
}

async function FeaturedCompanies() {
  let companies = await data.listCompanies({}, { featuredOnly: true, limit: 6 });
  if (companies.length < 3) companies = await data.listCompanies({}, { limit: 6 });
  const t = await getT();
  if (companies.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed bg-card p-10 text-center">
        <p className="font-semibold">{t("Inga UF-företag ännu")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t("Bli först ut – registrera ert UF-företag idag!")}</p>
      </div>
    );
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {companies.map((company, index) => (
        <CompanyCard key={company.id} company={company} priority={index < 3} />
      ))}
    </div>
  );
}

async function LatestProducts() {
  const products = await data.listProducts({ sort: "nyast" }, { limit: 8 });
  const t = await getT();
  if (products.length === 0) return <p className="text-muted-foreground">{t("Inga produkter ännu.")}</p>;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
