"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import { ArrowRight, Check, CreditCard, FlaskConical, LoaderCircle, RefreshCw, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { refreshStripeStatusAction, simulateStripeApprovalAction } from "@/app/actions/dashboard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { StripeConnectStatus } from "@/lib/types";

const STATUS_BADGE = {
  not_connected: { label: "Ej kopplad", variant: "muted" },
  pending: { label: "Under granskning", variant: "amber" },
  active: { label: "Aktiv", variant: "emerald" },
} as const satisfies Record<StripeConnectStatus, { label: string; variant: "muted" | "amber" | "emerald" }>;

/** "Alternativ 1" on /dashboard/betalningar – Stripe Connect (kort & Klarna). */
export function StripeConnectCard({
  status,
  detailsSubmitted,
  available,
  simulated,
  placeholder,
  cardFeePercent,
}: {
  status: StripeConnectStatus;
  detailsSubmitted: boolean;
  /** Stripe keys configured on the server (or simulated in demo mode). */
  available: boolean;
  /** Demo mode – no real Stripe calls. */
  simulated: boolean;
  /** Seed-data account (acct_demo_…) while real Stripe is configured. */
  placeholder: boolean;
  /** UF-Torget's share of card/Klarna sales on the company's plan. */
  cardFeePercent: number;
}) {
  const t = useT();
  const [pending, setPending] = React.useState<"connect" | "refresh" | "simulate" | null>(null);
  const badge = placeholder ? STATUS_BADGE.not_connected : STATUS_BADGE[status];

  const connect = async () => {
    setPending("connect");
    try {
      const response = await fetch("/api/stripe/connect", { method: "POST" });
      const body = (await response.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!response.ok || !body?.url) {
        throw new Error(body?.error ?? "Kunde inte starta kopplingen till Stripe. Försök igen.");
      }
      // Leave the spinner on while the browser navigates to Stripe.
      window.location.assign(body.url);
    } catch (error) {
      toast.error(t(error instanceof Error ? error.message : "Kunde inte starta kopplingen till Stripe."));
      setPending(null);
    }
  };

  const runAction = async (kind: "refresh" | "simulate", action: typeof refreshStripeStatusAction) => {
    setPending(kind);
    const result = await action();
    setPending(null);
    if (result.ok) toast.success(t(result.message ?? ""));
    else toast.error(t(result.error));
  };

  const busy = pending !== null;
  const showConnect = status === "not_connected" || placeholder;

  return (
    <section aria-labelledby="stripe-rubrik" className="rounded-3xl border bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
            <CreditCard className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("Alternativ 1")}</p>
            <h3 id="stripe-rubrik" className="text-lg font-bold tracking-tight">
              {t("Stripe Connect – Kort & Klarna")}
            </h3>
          </div>
        </div>
        <Badge variant={badge.variant} className="px-3 py-1 text-sm">
          {badge.label}
        </Badge>
      </div>

      <p className="mt-4 text-muted-foreground">
        {t("Automatiska onlinebetalningar. Kunden betalar med kort eller Klarna direkt till ert eget Stripe-konto, och pengarna betalas ut till ert bankkonto.")}
      </p>
      <ul className="mt-4 grid gap-2 text-sm">
        {[
          "Ordern markeras som betald automatiskt",
          "Klarna – kunden kan betala senare eller dela upp",
          "Utbetalning direkt till ert bankkonto",
        ].map((point) => (
          <li key={point} className="flex items-start gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden /> {t(point)}
          </li>
        ))}
      </ul>

      <p className="mt-4 rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">
        <strong className="text-foreground">{t("Avgifter:")}</strong>{" "}
        {t("Stripes ordinarie avgift dras från varje betalning på ert Stripe-konto (ni betalar den själva), och UF-Torget tar {procent} %.", { procent: cardFeePercent })}{" "}
        {cardFeePercent > 2 ? t("Med Plus är UF-Torgets del bara 2 %.") : null}
      </p>

      <Alert variant="warning" className="mt-5">
        <TriangleAlert aria-hidden />
        <AlertDescription>
          <p>
            {t("För att använda Stripe måste kontoinnehavaren vara 18 år (t.ex. en myndig teammedlem eller målsman). Under 18? Aktivera Swish nedan!")}
          </p>
        </AlertDescription>
      </Alert>

      {placeholder && (
        <p className="mt-4 rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">
          {t("Butiken har ett exempelkonto från testdatan. Koppla ett riktigt Stripe-konto för att ta emot kortbetalningar.")}
        </p>
      )}
      {!placeholder && status === "pending" && (
        <p className="mt-4 rounded-2xl bg-sun-soft/60 p-4 text-sm text-amber-900">
          {detailsSubmitted
            ? t("Stripe granskar era uppgifter. Det brukar gå snabbt – kort och Klarna visas i kassan så fort kontot är godkänt.")
            : t("Verifieringen hos Stripe är inte klar. Fortsätt där ni slutade för att aktivera kortbetalningar.")}
        </p>
      )}
      {!placeholder && status === "active" && (
        <p className="mt-4 rounded-2xl bg-brand-soft/70 p-4 text-sm text-emerald-900">
          {t("Klart! Kunderna kan betala med kort och Klarna i er kassa.")}
        </p>
      )}
      {!available && (
        <p className="mt-4 rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">
          {t("Kortbetalningar är inte aktiverade på den här installationen av UF-Torget ännu. Använd Swish så länge.")}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {showConnect && (
          <Button size="lg" onClick={connect} disabled={busy || !available}>
            {pending === "connect" ? <LoaderCircle className="animate-spin" /> : <CreditCard />}
            {t("Koppla Stripe-konto")}
          </Button>
        )}
        {!showConnect && status === "pending" && !detailsSubmitted && (
          <Button size="lg" onClick={connect} disabled={busy || !available}>
            {pending === "connect" ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
            {t("Fortsätt verifieringen hos Stripe")}
          </Button>
        )}
        {!showConnect && !simulated && (
          <Button variant="outline" size="lg" onClick={() => runAction("refresh", refreshStripeStatusAction)} disabled={busy}>
            {pending === "refresh" ? <LoaderCircle className="animate-spin" /> : <RefreshCw />}
            {t("Uppdatera status")}
          </Button>
        )}
        {simulated && status === "pending" && (
          <Button
            variant="amber"
            size="lg"
            onClick={() => runAction("simulate", simulateStripeApprovalAction)}
            disabled={busy}
          >
            {pending === "simulate" ? <LoaderCircle className="animate-spin" /> : <FlaskConical />}
            {t("Simulera godkännande (demo)")}
          </Button>
        )}
      </div>
    </section>
  );
}
