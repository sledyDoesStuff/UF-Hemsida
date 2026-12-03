"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { CircleCheck, Clock, LoaderCircle, PartyPopper, ScanLine, Smartphone, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { CopyButton } from "@/components/checkout/copy-button";
import { Button } from "@/components/ui/button";
import { formatSwishNumber, swishAppUrl, swishDigits, swishQrPayload } from "@/lib/swish";
import type { PublicOrder } from "@/lib/types";
import { formatSek } from "@/lib/utils";

function Row({
  label,
  value,
  copyValue,
  copyLabel,
  hint,
  highlight = false,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  copyValue: string;
  copyLabel: string;
  hint?: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div className={highlight ? "rounded-2xl border-2 border-sun bg-sun-soft p-4" : "rounded-2xl border bg-background p-4"}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
          <p className="mt-1 truncate text-2xl font-extrabold tracking-tight tabular-nums">{value}</p>
        </div>
        <CopyButton value={copyValue} label={copyLabel} />
      </div>
      {hint && <div className="mt-2 text-sm text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function SwishPayment({ order }: { order: PublicOrder }) {
  const router = useRouter();
  const [confirming, setConfirming] = React.useState(false);
  const [confirmed, setConfirmed] = React.useState(Boolean(order.buyerConfirmedAt));

  const number = order.company.swishNumber;
  const reference = order.swishReference;

  if (order.status === "paid" || order.status === "shipped") {
    return (
      <StatusPanel
        icon={<CircleCheck className="size-8" aria-hidden />}
        tone="success"
        title="Betalningen är bekräftad!"
        text={`${order.company.name} har tagit emot din Swish-betalning. ${order.status === "shipped" ? "Ordern är skickad." : "De hör av sig om leveransen."}`}
        reference={reference}
      />
    );
  }

  if (order.status === "cancelled") {
    return (
      <StatusPanel
        icon={<TriangleAlert className="size-8" aria-hidden />}
        tone="danger"
        title="Ordern är avbruten"
        text={`${order.company.name} har avbrutit ordern, t.ex. för att ingen betalning kom in. Har du redan swishat? Kontakta UF-företaget${order.company.contactEmail ? ` på ${order.company.contactEmail}` : ""}.`}
        reference={reference}
      />
    );
  }

  if (!number || !reference) {
    return (
      <StatusPanel
        icon={<TriangleAlert className="size-8" aria-hidden />}
        tone="danger"
        title="Swish-uppgifterna saknas"
        text="UF-företaget har ändrat sina Swish-inställningar. Kontakta dem så hjälper de dig att slutföra köpet."
        reference={reference}
      />
    );
  }

  if (confirmed) {
    return (
      <StatusPanel
        icon={<PartyPopper className="size-8" aria-hidden />}
        tone="success"
        title="Tack! Vi har meddelat UF-företaget"
        text={`${order.company.name} kontrollerar sin Swish och bekräftar betalningen. Du får besked via e-post. Spara gärna referensen.`}
        reference={reference}
        footer={
          <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="size-4" aria-hidden /> Status: Väntar på bekräftelse från {order.company.name}
          </p>
        }
      />
    );
  }

  const onConfirm = async () => {
    setConfirming(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/swish-sent`, { method: "POST" });
      if (!res.ok) throw new Error();
      setConfirmed(true);
      router.refresh();
    } catch {
      toast.error("Kunde inte skicka bekräftelsen. Försök igen.");
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="grid gap-6 rounded-3xl border bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Betala med Swish</h1>
          <p className="mt-1 text-sm text-muted-foreground">Ordern är reserverad hos {order.company.name}.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sun-soft px-3 py-1 text-xs font-semibold text-sun-strong">
          <Clock className="size-3.5" aria-hidden /> Väntar på betalning
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-start">
        <div className="grid gap-3">
          <Row label="Belopp" value={formatSek(order.totalSek)} copyValue={String(order.totalSek)} copyLabel="beloppet" />
          <Row
            label="Swish-nummer"
            value={formatSwishNumber(number)}
            copyValue={swishDigits(number)}
            copyLabel="Swish-numret"
            hint={
              order.company.swishRecipientName && (
                <>
                  Mottagare i Swish-appen: <strong className="text-foreground">{order.company.swishRecipientName}</strong>
                </>
              )
            }
          />
          <Row
            highlight
            label={
              <span className="inline-flex items-center gap-1 text-sun-strong">
                <TriangleAlert className="size-3.5" aria-hidden /> Meddelande (Viktigt!)
              </span>
            }
            value={reference}
            copyValue={reference}
            copyLabel="referensen"
            hint={
              <span className="text-amber-900">
                Skriv exakt <strong>{reference}</strong> som meddelande i Swish – annars kan UF-företaget inte koppla
                betalningen till din order.
              </span>
            }
          />
        </div>

        <div className="flex flex-col items-center gap-3 rounded-3xl border bg-background p-5 text-center">
          <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
            <QRCodeSVG
              value={swishQrPayload(number, order.totalSek, reference)}
              size={200}
              level="M"
              marginSize={1}
              title={`Swish-QR: ${formatSek(order.totalSek)} till ${formatSwishNumber(number)}, meddelande ${reference}`}
            />
          </div>
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
            <ScanLine className="size-4 text-sun-strong" aria-hidden /> Skanna med Swish-appen
          </p>
          <p className="max-w-[14rem] text-xs text-muted-foreground">
            Belopp, nummer och meddelande fylls i automatiskt.
          </p>
          <Button asChild variant="outline" size="sm" className="md:hidden">
            <a href={swishAppUrl(number, order.totalSek, reference)}>
              <Smartphone /> Öppna Swish
            </a>
          </Button>
        </div>
      </div>

      <ol className="grid gap-2 rounded-2xl bg-secondary/60 p-4 text-sm sm:grid-cols-3">
        <li>
          <strong>1.</strong> Skanna QR-koden eller fyll i uppgifterna i Swish.
        </li>
        <li>
          <strong>2.</strong> Kontrollera belopp och meddelande <strong>{reference}</strong>.
        </li>
        <li>
          <strong>3.</strong> Godkänn i Swish och tryck på knappen nedan.
        </li>
      </ol>

      <Button size="xl" variant="amber" onClick={onConfirm} disabled={confirming} className="w-full">
        {confirming ? <LoaderCircle className="animate-spin" /> : <CircleCheck />}
        Jag har swishat
      </Button>
    </div>
  );
}

function StatusPanel({
  icon,
  tone,
  title,
  text,
  reference,
  footer,
}: {
  icon: React.ReactNode;
  tone: "success" | "danger";
  title: string;
  text: string;
  reference: string | null;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border bg-card p-8 text-center sm:p-12">
      <span
        className={
          tone === "success"
            ? "flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand-strong"
            : "flex size-16 items-center justify-center rounded-full bg-red-50 text-red-700"
        }
      >
        {icon}
      </span>
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
      <p className="max-w-md text-muted-foreground">{text}</p>
      {reference && (
        <p className="rounded-full bg-sun-soft px-4 py-1.5 text-sm font-semibold text-sun-strong">Referens: {reference}</p>
      )}
      {footer}
      <Button asChild variant="outline" className="mt-2">
        <Link href="/utforska">Fortsätt handla</Link>
      </Button>
    </div>
  );
}
