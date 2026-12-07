import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Eye,
  Lock,
  type LucideIcon,
  Minus,
  MousePointerClick,
  Percent,
  ShoppingBag,
  Sparkles,
} from "lucide-react";

import { TopProducts, VisitsChart } from "@/components/dashboard/visits-chart";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { data, requireOwnCompany } from "@/lib/data";
import { PLANS } from "@/lib/plans";
import { STATS_DAYS, sumStats } from "@/lib/stats";
import type { StatsDay } from "@/lib/types";
import { cn, formatSek } from "@/lib/utils";

export const metadata: Metadata = { title: "Statistik" };

const numberFormat = new Intl.NumberFormat("sv-SE");
const percentFormat = new Intl.NumberFormat("sv-SE", { style: "percent", maximumFractionDigits: 1 });
const tableDate = new Intl.DateTimeFormat("sv-SE", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export default function StatisticsPage() {
  return (
    <Suspense fallback={<StatisticsSkeleton />}>
      <Statistics />
    </Suspense>
  );
}

async function Statistics() {
  const { company } = await requireOwnCompany("/dashboard/statistik");
  if (company.plan !== "plus") {
    const stats = await data.getStorefrontStats(company.id, STATS_DAYS);
    return <PlusTeaser views={sumStats(stats.days).views} />;
  }

  const [stats, longer] = await Promise.all([
    data.getStorefrontStats(company.id, STATS_DAYS),
    data.getStorefrontStats(company.id, STATS_DAYS * 2),
  ]);
  const now = sumStats(stats.days);
  const before = sumStats(longer.days.slice(0, STATS_DAYS));
  const conversion = now.views > 0 ? now.orders / now.views : 0;
  const conversionBefore = before.views > 0 ? before.orders / before.views : 0;

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Statistik</h2>
        <p className="text-muted-foreground">
          Senaste {STATS_DAYS} dagarna, jämfört med {STATS_DAYS} dagarna innan. Besök räknas en gång per webbläsarflik och
          dag – inga cookies.
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile label="Besök" icon={Eye} value={numberFormat.format(now.views)} delta={change(now.views, before.views)} />
        <KpiTile
          label="Produktklick"
          icon={MousePointerClick}
          value={numberFormat.format(now.productClicks)}
          delta={change(now.productClicks, before.productClicks)}
        />
        <KpiTile
          label="Beställningar"
          icon={ShoppingBag}
          value={numberFormat.format(now.orders)}
          delta={change(now.orders, before.orders)}
          note={now.revenueSek > 0 ? `${formatSek(now.revenueSek)} i intäkter` : undefined}
        />
        <KpiTile
          label="Konvertering"
          icon={Percent}
          value={percentFormat.format(conversion)}
          delta={change(conversion, conversionBefore)}
          note="Beställningar per besök"
        />
      </ul>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-labelledby="besok-rubrik" className="min-w-0 rounded-3xl border bg-card p-5 sm:p-6">
          <h3 id="besok-rubrik" className="text-lg font-bold tracking-tight">
            Besök per dag
          </h3>
          <p className="mb-5 text-sm text-muted-foreground">Håll muspekaren över en dag för detaljer.</p>
          <VisitsChart days={stats.days} />
          <StatsTable days={stats.days} />
        </section>

        <section aria-labelledby="topp-rubrik" className="rounded-3xl border bg-card p-5 sm:p-6">
          <h3 id="topp-rubrik" className="text-lg font-bold tracking-tight">
            Mest klickade
          </h3>
          <p className="mb-4 text-sm text-muted-foreground">Produktklick senaste {STATS_DAYS} dagarna.</p>
          <TopProducts products={stats.topProducts} />
        </section>
      </div>
    </div>
  );
}

/** Relative change, or null when there is nothing to compare with. */
function change(now: number, before: number): number | null {
  if (before === 0) return null;
  return (now - before) / before;
}

function KpiTile({
  label,
  icon: Icon,
  value,
  delta,
  note,
}: {
  label: string;
  icon: LucideIcon;
  value: string;
  delta: number | null;
  note?: string;
}) {
  const flat = delta !== null && Math.abs(delta) < 0.005;
  const up = delta !== null && !flat && delta > 0;
  const DeltaIcon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <li className="flex h-full flex-col gap-3 rounded-3xl border bg-card p-4 sm:p-5">
      <span className="flex items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
        {label}
        <span className="grid size-8 place-items-center rounded-xl bg-secondary text-foreground">
          <Icon className="size-4" aria-hidden />
        </span>
      </span>
      <span className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{value}</span>
      <span className="grid gap-0.5 text-xs">
        {delta === null ? (
          <span className="text-muted-foreground">Ingen jämförelse än</span>
        ) : (
          <span className={cn("inline-flex items-center gap-1 font-medium", up ? "text-brand-strong" : "text-muted-foreground")}>
            <DeltaIcon className="size-3.5" aria-hidden />
            {flat ? "Oförändrat" : `${up ? "+" : "−"}${percentFormat.format(Math.abs(delta))}`}
            <span className="font-normal text-muted-foreground">mot förra perioden</span>
          </span>
        )}
        {note && <span className="text-muted-foreground">{note}</span>}
      </span>
    </li>
  );
}

function StatsTable({ days }: { days: StatsDay[] }) {
  return (
    <details className="group mt-5 border-t pt-4">
      <summary className="cursor-pointer text-sm font-semibold text-brand-strong hover:underline">Visa som tabell</summary>
      <div className="mt-3 max-h-80 overflow-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Besök, produktklick och beställningar per dag</caption>
          <thead className="sticky top-0 bg-card">
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th scope="col" className="py-2 font-medium">
                Dag
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Besök
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Produktklick
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Beställningar
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Intäkter
              </th>
            </tr>
          </thead>
          <tbody className="divide-y tabular-nums">
            {[...days].reverse().map((day) => (
              <tr key={day.day}>
                <th scope="row" className="py-1.5 text-left font-normal text-muted-foreground">
                  {tableDate.format(new Date(`${day.day}T12:00:00Z`))}
                </th>
                <td className="py-1.5 text-right">{day.views}</td>
                <td className="py-1.5 text-right">{day.productClicks}</td>
                <td className="py-1.5 text-right">{day.orders}</td>
                <td className="py-1.5 text-right">{day.revenueSek > 0 ? formatSek(day.revenueSek) : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Bas: one real number as a taste, the rest behind Plus. */
function PlusTeaser({ views }: { views: number }) {
  const bars = [32, 45, 38, 52, 61, 48, 40, 55, 70, 64, 58, 76, 68, 82];
  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Statistik</h2>
        <p className="text-muted-foreground">Se hur många som besöker butiken och vad de klickar på.</p>
      </div>
      <section className="grid overflow-hidden rounded-3xl border bg-card md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col justify-center gap-4 p-6 sm:p-8">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-sun-strong">
            <Lock className="size-4" aria-hidden /> Ingår i Plus
          </p>
          <p className="text-2xl font-bold tracking-tight text-balance">
            Er butik hade {numberFormat.format(views)} besök de senaste {STATS_DAYS} dagarna.
          </p>
          <p className="text-muted-foreground">
            Med Plus ser ni besök och produktklick dag för dag, vilka produkter som lockar mest och hur många besök som blir
            beställningar. Statistiken samlas redan in – den finns där direkt när ni uppgraderar.
          </p>
          <Button asChild variant="navy" size="lg" className="justify-self-start">
            <Link href="/dashboard/abonnemang">
              <Sparkles /> Uppgradera till Plus – {PLANS.plus.monthlyPriceSek} kr/mån <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="relative hidden min-h-64 items-end gap-[2px] bg-secondary/50 px-8 pt-10 pb-8 md:flex" aria-hidden>
          {bars.map((height, i) => (
            <div key={i} className="flex h-full flex-1 items-end justify-center">
              <div className="w-full max-w-6 rounded-t-[4px] bg-emerald-600/25" style={{ height: `${height}%` }} />
            </div>
          ))}
          <div className="absolute inset-0 grid place-items-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-card shadow-md">
              <Lock className="size-5 text-muted-foreground" />
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}

function StatisticsSkeleton() {
  return (
    <div className="grid gap-6" role="status" aria-label="Laddar statistiken…">
      <Skeleton className="h-10 w-64" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-3xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-3xl" />
    </div>
  );
}
