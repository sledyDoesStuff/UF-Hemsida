import Form from "next/form";
import { MapPin, Search, Shapes } from "lucide-react";

import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { CATEGORIES, ORDERED_REGIONS } from "@/lib/constants";
import { getT } from "@/lib/i18n/server";

/** Snabbsök på startsidan – ett vanligt GET-formulär till /utforska (fungerar även utan JavaScript). */
export async function QuickSearch() {
  const t = await getT();
  return (
    <Form
      action="/utforska"
      role="search"
      aria-label={t("Sök bland UF-företag")}
      className="grid gap-2 rounded-3xl border bg-card p-2 shadow-xl shadow-emerald-950/5 md:grid-cols-[1.5fr_1fr_1fr_auto] md:gap-1.5 md:rounded-full"
    >
      <label className="relative flex items-center">
        <span className="sr-only">{t("Sökord")}</span>
        <Search className="pointer-events-none absolute left-4 size-4.5 text-muted-foreground" aria-hidden />
        <input
          name="q"
          type="search"
          placeholder={t("Sök produkt, tjänst eller UF-företag…")}
          className="h-12 w-full rounded-2xl bg-transparent pr-3 pl-11 text-[15px] outline-none placeholder:text-muted-foreground/80 focus-visible:ring-[3px] focus-visible:ring-ring/40 md:rounded-full"
        />
      </label>
      <label className="relative">
        <span className="sr-only">{t("Län eller stad")}</span>
        <MapPin className="pointer-events-none absolute top-1/2 left-4 z-10 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <NativeSelect name="lan" defaultValue="" className="[&_select]:h-12 [&_select]:rounded-2xl [&_select]:border-transparent [&_select]:bg-secondary/60 [&_select]:pl-10 [&_select]:shadow-none md:[&_select]:rounded-full">
          <option value="">{t("Hela Sverige")}</option>
          {ORDERED_REGIONS.map((region) => (
            <option key={region.slug} value={region.slug}>
              {t(region.label)}
            </option>
          ))}
        </NativeSelect>
      </label>
      <label className="relative">
        <span className="sr-only">{t("Kategori")}</span>
        <Shapes className="pointer-events-none absolute top-1/2 left-4 z-10 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <NativeSelect name="kategori" defaultValue="" className="[&_select]:h-12 [&_select]:rounded-2xl [&_select]:border-transparent [&_select]:bg-secondary/60 [&_select]:pl-10 [&_select]:shadow-none md:[&_select]:rounded-full">
          <option value="">{t("Alla kategorier")}</option>
          {CATEGORIES.map((category) => (
            <option key={category.slug} value={category.slug}>
              {t(category.label)}
            </option>
          ))}
        </NativeSelect>
      </label>
      <Button type="submit" size="xl" className="h-12 md:px-8">
        <Search /> {t("Sök")}
      </Button>
    </Form>
  );
}
