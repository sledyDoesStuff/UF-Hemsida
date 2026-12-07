"use client";

import { useLocale, useT } from "@/components/i18n/i18n-provider";
import * as React from "react";

import type { StatsDay } from "@/lib/types";
import { cn, formatSek } from "@/lib/utils";

import { LOCALE_TAGS, type Locale } from "@/lib/i18n/config";
import { plural } from "@/lib/i18n/translate";

const formatters = (locale: Locale) => ({
  day: new Intl.DateTimeFormat(LOCALE_TAGS[locale], { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }),
  axis: new Intl.DateTimeFormat(LOCALE_TAGS[locale], { day: "numeric", month: "short", timeZone: "UTC" }),
});
const asDate = (day: string) => new Date(`${day}T12:00:00Z`);

/** 0 → nice round max with 3–4 ticks: 0 / 10 / 20 / 30 … */
function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step * 100) / 100);
}

/**
 * Visits per day (single series → no legend; the card title names it).
 * Columns ≤ 24px with a 4px rounded top on one baseline, hairline grid,
 * hover/keyboard tooltip per day. The same numbers are in the table below.
 */
export function VisitsChart({ days }: { days: StatsDay[] }) {
  const t = useT();
  const locale = useLocale();
  const { day: dayLabel, axis: axisLabel } = React.useMemo(() => formatters(locale), [locale]);
  const [active, setActive] = React.useState<number | null>(null);
  const plotRef = React.useRef<HTMLDivElement>(null);
  const ticks = niceTicks(Math.max(...days.map((d) => d.views)));
  const top = ticks[ticks.length - 1] || 1;
  const current = active === null ? null : days[active];

  const indexAt = (clientX: number) => {
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const i = Math.floor(((clientX - rect.left) / rect.width) * days.length);
    return Math.max(0, Math.min(days.length - 1, i));
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const last = days.length - 1;
    const moves: Record<string, number> = {
      ArrowLeft: Math.max(0, (active ?? last + 1) - 1),
      ArrowRight: Math.min(last, (active ?? -1) + 1),
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]);
    } else if (event.key === "Escape") setActive(null);
  };

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
      {/* Y-axis */}
      <div className="relative h-52 w-7 text-right text-[11px] text-muted-foreground tabular-nums" aria-hidden>
        {ticks.map((tick) => (
          <span key={tick} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(tick / top) * 100}%` }}>
            {tick}
          </span>
        ))}
      </div>

      <div
        ref={plotRef}
        role="group"
        tabIndex={0}
        aria-label={t("Besök per dag, senaste 30 dagarna. Använd piltangenterna för att läsa av en dag.")}
        onPointerMove={(e) => setActive(indexAt(e.clientX))}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((a) => a ?? days.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
        className="relative h-52 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {/* Gridlines */}
        {ticks.map((tick) => (
          <div
            key={tick}
            aria-hidden
            className="absolute inset-x-0 border-t border-border"
            style={{ bottom: `${(tick / top) * 100}%` }}
          />
        ))}

        {/* Columns: the whole day slot is the hit target, the bar is ≤ 24px. */}
        <div className="absolute inset-0 flex items-end gap-[2px]" aria-hidden>
          {days.map((day, i) => (
            <div key={day.day} className="flex h-full min-w-0 flex-1 items-end justify-center">
              <div
                className={cn(
                  "w-full max-w-6 rounded-t-[4px] transition-colors",
                  active === i ? "bg-emerald-800" : "bg-emerald-600",
                )}
                style={{ height: `${(day.views / top) * 100}%`, minHeight: day.views > 0 ? 2 : 0 }}
              />
            </div>
          ))}
        </div>

        {current && active !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 w-max min-w-36 rounded-xl border bg-popover px-3 py-2 text-xs shadow-lg"
            style={{
              left: `${((active + 0.5) / days.length) * 100}%`,
              transform: `translateX(${active > days.length * 0.6 ? "calc(-100% - 10px)" : "10px"})`,
            }}
          >
            <p className="text-sm font-semibold tabular-nums">{t("{antal} besök", { antal: current.views })}</p>
            <p className="text-muted-foreground">{dayLabel.format(asDate(current.day))}</p>
            <p className="mt-1 text-muted-foreground tabular-nums">
              {t("{antal} produktklick", { antal: current.productClicks })} ·{" "}
              {plural(t, current.orders, "{n} beställning", "{n} beställningar")}
              {current.revenueSek > 0 && ` · ${formatSek(current.revenueSek)}`}
            </p>
          </div>
        )}
      </div>

      {/* X-axis: one label a week, plus the last day */}
      <span />
      <div className="relative mt-1.5 h-4 text-[11px] text-muted-foreground" aria-hidden>
        {days.map((day, i) =>
          (days.length - 1 - i) % 7 === 0 ? (
            <span
              key={day.day}
              className={cn("absolute whitespace-nowrap", i === days.length - 1 ? "right-0" : "-translate-x-1/2")}
              style={i === days.length - 1 ? undefined : { left: `${((i + 0.5) / days.length) * 100}%` }}
            >
              {i === days.length - 1 ? t("Idag") : axisLabel.format(asDate(day.day))}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}

/** Top products by clicks – a single-series bar list, value at the tip. */
export function TopProducts({ products }: { products: { productId: string; name: string; clicks: number }[] }) {
  const t = useT();
  const max = Math.max(1, ...products.map((p) => p.clicks));
  if (products.length === 0) return <p className="text-sm text-muted-foreground">{t("Inga produktklick än.")}</p>;
  return (
    <ol className="grid gap-3">
      {products.map((product) => (
        <li key={product.productId} className="grid gap-1">
          <span className="truncate text-sm font-medium">{product.name}</span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 rounded-r-[4px] bg-emerald-600" style={{ width: `${(product.clicks / max) * 85}%` }} />
            <span className="text-xs text-muted-foreground tabular-nums">{product.clicks}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
