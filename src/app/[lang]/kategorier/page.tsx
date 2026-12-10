import { Suspense, cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { CategoryIcon } from "@/components/marketplace/category-icon";
import { CATEGORIES } from "@/lib/constants";
import { data } from "@/lib/data";
import type { CategorySlug } from "@/lib/types";
import { plural } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Kategorier"),
    description: t("Hitta rätt UF-företag inom Design & Hantverk, Tech & Appar, Mat & Dryck, Hållbarhet, Tjänster och Event."),
  };
}

const getCounts = cache(() => data.getCategoryCounts());

async function CategoryCount({ slug }: { slug: CategorySlug }) {
  const counts = await getCounts();
  const t = await getT();
  return <>{plural(t, counts[slug] ?? 0, "{n} UF-företag", "{n} UF-företag")}</>;
}

export default async function CategoriesPage() {
  const t = await getT();
  return (
    <div className="container-page py-10 sm:py-12">
      <header className="mb-10 max-w-3xl space-y-3">
        <p className="text-sm font-bold tracking-wide text-brand-strong uppercase">{t("Kategorier")}</p>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{t("Vad är du sugen på?")}</h1>
        <p className="text-lg text-muted-foreground">
          {t("Från handgjorda presenter till hemsidor och festfixare. UF-företagen täcker det mesta.")}
        </p>
      </header>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((category) => (
          <li key={category.slug}>
            <Link
              href={`/utforska?kategori=${category.slug}`}
              className="group flex h-full flex-col gap-5 rounded-3xl border bg-card p-7 transition duration-300 outline-none hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-900/5 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className={cn("flex size-14 items-center justify-center rounded-2xl ring-1 ring-inset", category.tone)}>
                <CategoryIcon category={category.slug} className="size-7" />
              </span>
              <span className="space-y-2">
                <span className="block text-xl font-bold">{t(category.label)}</span>
                <span className="block text-muted-foreground">{t(category.description)}</span>
              </span>
              <span className="mt-auto flex items-center justify-between text-sm font-semibold">
                <span className="text-muted-foreground">
                  <Suspense fallback={<span className="inline-block h-4 w-20 animate-pulse rounded-md bg-muted align-middle" />}>
                    <CategoryCount slug={category.slug} />
                  </Suspense>
                </span>
                <span className="inline-flex items-center gap-1 text-brand-strong">
                  {t("Utforska")} <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
