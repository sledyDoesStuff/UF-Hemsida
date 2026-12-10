"use client";

import * as React from "react";
import { QRCodeSVG } from "qrcode.react";
import { CircleCheck, Clock, LoaderCircle, ScanLine, Smartphone, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { submitFeeSwishAction } from "@/app/actions/dashboard";
import { SwishInfoRow } from "@/components/checkout/swish-payment";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { swishAppUrl, swishQrPayload } from "@/lib/swish";
import type { FeeSwishStatus } from "@/lib/types";
import { formatSek } from "@/lib/utils";

export interface FeeSwishPanelProps {
  number: string;
  displayNumber: string;
  recipientName: string | null;
  reference: string;
  amountSek: number;
  /** The latest request, with dates already formatted on the server. */
  latest: { status: FeeSwishStatus; note: string | null; createdLabel: string; amountSek: number } | null;
}

/** The registration fee swished straight to UF-Torget, approved by an admin. */
export function FeeSwishPanel({ number, displayNumber, recipientName, reference, amountSek, latest }: FeeSwishPanelProps) {
  const t = useT();
  const [payerName, setPayerName] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  if (latest?.status === "pending") {
    return (
      <div className="flex gap-4 rounded-2xl border-2 border-sun bg-sun-soft/60 p-5" role="status">
        <Clock className="mt-0.5 size-6 shrink-0 text-sun-strong" aria-hidden />
        <div className="min-w-0">
          <p className="font-bold">{t("Väntar på godkännande")}</p>
          <p className="mt-1 text-sm text-amber-950 dark:text-[#fef3c7]">
            {t("Ni har meddelat att ni swishade {belopp} med meddelandet {ref} ({datum}). Vi kollar betalningen och publicerar butiken – oftast samma dag.", {
              belopp: formatSek(latest.amountSek),
              ref: reference,
              datum: latest.createdLabel,
            })}
          </p>
        </div>
      </div>
    );
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await submitFeeSwishAction(payerName);
      if (result.ok) toast.success(t(result.message ?? ""));
      else {
        setError(result.fieldErrors?.payerName ? t(result.fieldErrors.payerName) : null);
        toast.error(t(result.error));
      }
    });
  };

  return (
    <div className="grid gap-5">
      {latest?.status === "rejected" && (
        <div className="flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900" role="alert">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-bold">{t("Vi kunde inte hitta er Swish-betalning")}</p>
            {latest.note && <p className="mt-1 italic">{latest.note}</p>}
            <p className="mt-1">
              {t("Kontrollera att ni swishade {belopp} till {nummer} med meddelandet {ref} och skicka in igen.", {
                belopp: formatSek(amountSek),
                nummer: displayNumber,
                ref: reference,
              })}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-start">
        <div className="grid gap-3">
          <SwishInfoRow label={t("Belopp")} value={formatSek(amountSek)} copyValue={String(amountSek)} copyLabel={t("beloppet")} />
          <SwishInfoRow
            label={t("Swish-nummer")}
            value={displayNumber}
            copyValue={number}
            copyLabel={t("Swish-numret")}
            hint={
              recipientName && (
                <>
                  {t("Mottagare i Swish-appen:")} <strong className="text-foreground">{recipientName}</strong>
                </>
              )
            }
          />
          <SwishInfoRow
            highlight
            label={
              <span className="inline-flex items-center gap-1 text-sun-strong">
                <TriangleAlert className="size-3.5" aria-hidden /> {t("Meddelande (Viktigt!)")}
              </span>
            }
            value={reference}
            copyValue={reference}
            copyLabel={t("referensen")}
            hint={
              <span className="text-amber-900">
                {t("Skriv exakt {ref} som meddelande i Swish – då vet vi att betalningen gäller er butik.", { ref: reference })}
              </span>
            }
          />
        </div>

        <div className="flex flex-col items-center gap-3 rounded-3xl border bg-background p-5 text-center">
          <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
            <QRCodeSVG
              value={swishQrPayload(number, amountSek, reference)}
              size={180}
              level="M"
              marginSize={1}
              title={t("Swish-QR: {pris} till {nummer}, meddelande {ref}", {
                pris: formatSek(amountSek),
                nummer: displayNumber,
                ref: reference,
              })}
            />
          </div>
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
            <ScanLine className="size-4 text-sun-strong" aria-hidden /> {t("Skanna med Swish-appen")}
          </p>
          <Button asChild variant="outline" size="sm" className="md:hidden">
            <a href={swishAppUrl(number, amountSek, reference)}>
              <Smartphone /> {t("Öppna Swish")}
            </a>
          </Button>
        </div>
      </div>

      <form onSubmit={submit} className="grid gap-3 rounded-2xl bg-secondary/60 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="grid gap-1.5">
          <Label htmlFor="avgift-swish-namn">{t("Vem swishade? (valfritt)")}</Label>
          <Input
            id="avgift-swish-namn"
            value={payerName}
            onChange={(event) => setPayerName(event.target.value)}
            maxLength={80}
            placeholder={t("T.ex. Kim Andersson")}
            aria-invalid={error ? true : undefined}
            aria-describedby="avgift-swish-namn-hint"
            autoComplete="name"
          />
          <p id="avgift-swish-namn-hint" className="text-xs text-muted-foreground">
            {error ?? t("Namnet på Swish-kontot hjälper oss att hitta betalningen.")}
          </p>
        </div>
        <Button type="submit" size="lg" variant="amber" disabled={pending} className="sm:mb-6">
          {pending ? <LoaderCircle className="animate-spin" /> : <CircleCheck />}
          {t("Vi har swishat")}
        </Button>
      </form>
    </div>
  );
}
