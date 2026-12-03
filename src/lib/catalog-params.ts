import { CATEGORY_BY_SLUG, REGION_BY_SLUG, SORT_OPTIONS } from "@/lib/constants";
import type { CatalogFilters, CatalogSort, CategorySlug, RegionSlug } from "@/lib/types";

/** Swedish URL parameters used by /utforska, e.g. ?q=kaffe&lan=skane&kategori=mat-dryck&typ=tjanst&hallbart=1 */
export type CatalogView = "produkter" | "foretag";

export interface CatalogQuery {
  filters: CatalogFilters;
  view: CatalogView;
}

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

export function parseCatalogParams(params: RawParams): CatalogQuery {
  const q = first(params.q).slice(0, 80);
  const region = first(params.lan);
  const category = first(params.kategori);
  const type = first(params.typ);
  const sort = first(params.sortera);
  return {
    view: first(params.visa) === "foretag" ? "foretag" : "produkter",
    filters: {
      q: q || undefined,
      region: region in REGION_BY_SLUG ? (region as RegionSlug) : undefined,
      category: category in CATEGORY_BY_SLUG ? (category as CategorySlug) : undefined,
      type: type === "produkt" ? "product" : type === "tjanst" ? "service" : undefined,
      sustainable: first(params.hallbart) === "1" || undefined,
      sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as CatalogSort) : undefined,
    },
  };
}

export function catalogHref(query: Partial<CatalogFilters> & { view?: CatalogView }): string {
  const params = new URLSearchParams();
  if (query.view === "foretag") params.set("visa", "foretag");
  if (query.q) params.set("q", query.q);
  if (query.region) params.set("lan", query.region);
  if (query.category) params.set("kategori", query.category);
  if (query.type) params.set("typ", query.type === "product" ? "produkt" : "tjanst");
  if (query.sustainable) params.set("hallbart", "1");
  if (query.sort && query.sort !== "nyast") params.set("sortera", query.sort);
  const search = params.toString();
  return search ? `/utforska?${search}` : "/utforska";
}
