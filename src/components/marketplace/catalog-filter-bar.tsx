"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Leaf, LoaderCircle, Package, Search, Store, X } from "lucide-react";

import { usePagePathname, useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { type CatalogView, catalogHref, parseCatalogParams } from "@/lib/catalog-params";
import { CATEGORIES, ORDERED_REGIONS, SORT_OPTIONS } from "@/lib/constants";
import { hasActiveFilters } from "@/lib/data/catalog-filter";
import type { CatalogFilters, CatalogSort, CategorySlug, OfferingType, RegionSlug } from "@/lib/types";
import { cn } from "@/lib/utils";

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon?: React.ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex shrink-0 rounded-full border bg-card p-1 shadow-xs">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap transition outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              active ? "bg-navy text-white shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function CatalogFilterBar() {
  const router = useRouter();
  const t = useT();
  const pathname = usePagePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = React.useTransition();
  const { filters, view } = parseCatalogParams(Object.fromEntries(searchParams.entries()));

  const update = (patch: Partial<CatalogFilters> & { view?: CatalogView }) => {
    const href = catalogHref({ ...filters, view, ...patch });
    startTransition(() => router.replace(href.replace("/utforska", pathname), { scroll: false }));
  };

  const typeValue = filters.type ?? "alla";

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <form
          key={filters.q ?? ""}
          role="search"
          className="relative flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            const value = new FormData(event.currentTarget).get("q");
            update({ q: typeof value === "string" && value.trim() ? value.trim() : undefined });
          }}
        >
          <label htmlFor="katalog-sok" className="sr-only">
            {t("Sök")}
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            id="katalog-sok"
            name="q"
            type="search"
            defaultValue={filters.q ?? ""}
            placeholder={t("Sök t.ex. kaffe, tygkasse, cykelservice…")}
            className="h-12 w-full rounded-full border border-input bg-card pr-28 pl-11 text-[15px] shadow-xs outline-none placeholder:text-muted-foreground/80 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
          />
          <Button type="submit" size="sm" className="absolute top-1/2 right-2 -translate-y-1/2">
            {t("Sök")}
          </Button>
        </form>
        <Segmented<CatalogView>
          label={t("Visa")}
          value={view}
          onChange={(next) => update({ view: next })}
          options={[
            { value: "produkter", label: t("Produkter & tjänster"), icon: <Package className="size-3.5" aria-hidden /> },
            { value: "foretag", label: t("UF-företag"), icon: <Store className="size-3.5" aria-hidden /> },
          ]}
        />
      </div>

      <div className="scrollbar-none relative -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        <label className="shrink-0">
          <span className="sr-only">{t("Län")}</span>
          <NativeSelect
            value={filters.region ?? ""}
            onChange={(e) => update({ region: (e.target.value || undefined) as RegionSlug | undefined })}
            className="w-48 [&_select]:h-10 [&_select]:rounded-full"
          >
            <option value="">{t("Alla län")}</option>
            {ORDERED_REGIONS.map((r) => (
              <option key={r.slug} value={r.slug}>
                {t(r.label)}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="shrink-0">
          <span className="sr-only">{t("Kategori")}</span>
          <NativeSelect
            value={filters.category ?? ""}
            onChange={(e) => update({ category: (e.target.value || undefined) as CategorySlug | undefined })}
            className="w-48 [&_select]:h-10 [&_select]:rounded-full"
          >
            <option value="">{t("Alla kategorier")}</option>
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {t(c.label)}
              </option>
            ))}
          </NativeSelect>
        </label>
        <Segmented<OfferingType | "alla">
          label={t("Produkt eller tjänst")}
          value={typeValue}
          onChange={(next) => update({ type: next === "alla" ? undefined : next })}
          options={[
            { value: "alla", label: t("Alla") },
            { value: "product", label: t("Produkter") },
            { value: "service", label: t("Tjänster") },
          ]}
        />
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(filters.sustainable)}
          onClick={() => update({ sustainable: filters.sustainable ? undefined : true })}
          className={cn(
            "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            filters.sustainable
              ? "border-emerald-300 bg-brand-soft text-brand-strong"
              : "bg-card text-muted-foreground hover:text-foreground",
          )}
        >
          <Leaf className="size-4" aria-hidden /> {t("Hållbart UF")}
          <span
            aria-hidden
            className={cn(
              "relative h-4 w-7 rounded-full transition",
              filters.sustainable ? "bg-brand" : "bg-input",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 size-3 rounded-full bg-white shadow transition-all",
                filters.sustainable ? "left-3.5" : "left-0.5",
              )}
            />
          </span>
        </button>
        {view === "produkter" && (
          <label className="shrink-0 sm:ml-auto">
            <span className="sr-only">{t("Sortera")}</span>
            <NativeSelect
              value={filters.sort ?? "nyast"}
              onChange={(e) => update({ sort: e.target.value as CatalogSort })}
              className="w-44 [&_select]:h-10 [&_select]:rounded-full"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {t(o.label)}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}
        {hasActiveFilters(filters) && (
          <Button
            variant="ghost"
            size="sm"
            className="shrink-0 text-muted-foreground"
            onClick={() => startTransition(() => router.replace(view === "foretag" ? "/utforska?visa=foretag" : "/utforska", { scroll: false }))}
          >
            <X /> {t("Rensa filter")}
          </Button>
        )}
        <span
          className={cn("inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground transition-opacity", isPending ? "opacity-100" : "opacity-0")}
          aria-live="polite"
        >
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
          {isPending ? t("Uppdaterar…") : ""}
        </span>
      </div>
    </div>
  );
}

export function CatalogFilterBarFallback() {
  return (
    <div className="space-y-3" aria-hidden>
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="h-12 flex-1 rounded-full border bg-card" />
        <div className="h-11 w-72 rounded-full border bg-card" />
      </div>
      <div className="flex gap-2">
        <div className="h-10 w-48 rounded-full border bg-card" />
        <div className="h-10 w-48 rounded-full border bg-card" />
        <div className="h-10 w-56 rounded-full border bg-card" />
      </div>
    </div>
  );
}
