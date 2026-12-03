import type { CatalogFilters, CatalogSort } from "@/lib/types";

/** Case- and accent-insensitive "contains" used by the demo store. */
export function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

export function matchesQuery(q: string | undefined, ...fields: (string | null | undefined)[]): boolean {
  if (!q) return true;
  const needle = normalizeSearch(q);
  if (!needle) return true;
  return fields.some((field) => field && normalizeSearch(field).includes(needle));
}

/** Strips characters with special meaning in PostgREST filter strings. */
export function sanitizeForPostgrest(q: string): string {
  return q.replace(/[,()*%\\:"'.]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

export function sortProducts<T extends { priceSek: number; createdAt: string }>(items: T[], sort: CatalogSort = "nyast"): T[] {
  const copy = [...items];
  if (sort === "pris-lag") return copy.sort((a, b) => a.priceSek - b.priceSek);
  if (sort === "pris-hog") return copy.sort((a, b) => b.priceSek - a.priceSek);
  return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function hasActiveFilters(filters: CatalogFilters): boolean {
  return Boolean(filters.q || filters.region || filters.category || filters.type || filters.sustainable);
}
