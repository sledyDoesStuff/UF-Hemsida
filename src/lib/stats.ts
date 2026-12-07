import type { StatsDay, StorefrontStats } from "@/lib/types";

/**
 * Shop statistics: days are counted in Swedish time, and both backends feed
 * their raw rows through buildStorefrontStats() so the numbers match.
 */

export const STATS_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/** "YYYY-MM-DD" for the given moment in Europe/Stockholm. */
export function stockholmDay(date: Date | string | number = Date.now()): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(date));
}

/** Calendar arithmetic on "YYYY-MM-DD" strings (DST-safe). */
export function addDays(day: string, delta: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + delta * DAY_MS).toISOString().slice(0, 10);
}

/** The last `count` days, oldest first, ending today (Swedish time). */
export function lastDays(count: number, today = stockholmDay()): string[] {
  return Array.from({ length: count }, (_, i) => addDays(today, i - count + 1));
}

export interface RawStats {
  views: { day: string; views: number; productClicks: number }[];
  productClicks: { productId: string; day: string; clicks: number }[];
  /** Orders that were paid (paid or shipped), with their creation time. */
  paidOrders: { createdAt: string; totalSek: number }[];
  productNames: Map<string, string>;
}

export function buildStorefrontStats(raw: RawStats, days = STATS_DAYS, today = stockholmDay()): StorefrontStats {
  const range = lastDays(days, today);
  const byDay = new Map<string, StatsDay>(
    range.map((day) => [day, { day, views: 0, productClicks: 0, orders: 0, revenueSek: 0 }]),
  );
  for (const row of raw.views) {
    const entry = byDay.get(row.day);
    if (entry) {
      entry.views += row.views;
      entry.productClicks += row.productClicks;
    }
  }
  for (const order of raw.paidOrders) {
    const entry = byDay.get(stockholmDay(order.createdAt));
    if (entry) {
      entry.orders += 1;
      entry.revenueSek += order.totalSek;
    }
  }

  const clicks = new Map<string, number>();
  for (const row of raw.productClicks) {
    if (byDay.has(row.day)) clicks.set(row.productId, (clicks.get(row.productId) ?? 0) + row.clicks);
  }
  const topProducts = [...clicks]
    .map(([productId, count]) => ({ productId, name: raw.productNames.get(productId) ?? "Borttagen produkt", clicks: count }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 5);

  return { days: range.map((day) => byDay.get(day)!), topProducts };
}

export function sumStats(days: StatsDay[]) {
  return days.reduce(
    (sum, d) => ({
      views: sum.views + d.views,
      productClicks: sum.productClicks + d.productClicks,
      orders: sum.orders + d.orders,
      revenueSek: sum.revenueSek + d.revenueSek,
    }),
    { views: 0, productClicks: 0, orders: 0, revenueSek: 0 },
  );
}
