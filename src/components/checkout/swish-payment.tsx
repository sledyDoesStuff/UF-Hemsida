"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { CircleCheck, Clock, LoaderCircle, PartyPopper, ScanLine, Smartphone, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { CopyButton } from "@/components/checkout/copy-button";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { formatSwishNumber, swishAppUrl, swishDigits, swishQrPayload } from "@/lib/swish";
import type { PublicOrder } from "@/lib/types";
import { formatSek } from "@/lib/utils";

/** One line of payment details with a copy button (also used for the registration fee). */
export function SwishInfoRow({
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
  const t = useT();

  const number = order.company.swishNumber;
  const reference = order.swishReference;

  if (order.status === "paid" || order.status === "shipped") {
    return (
      <StatusPanel
        icon={<CircleCheck className="size-8" aria-hidden />}
        tone="success"
        title={t("Betalningen är bekräftad!")}
        text={`${t("{namn} har tagit emot din Swish-betalning.", { namn: order.company.name })} ${order.status === "shipped" ? t("Ordern är skickad.") : t("De hör av sig om leveransen.")}`}
        reference={reference}
      />
    );
  }

  if (order.status === "cancelled") {
    return (
      <StatusPanel
        icon={<TriangleAlert className="size-8" aria-hidden />}
        tone="danger"
        title={t("Ordern är avbruten")}
        text={
          order.company.contactEmail
            ? t("{namn} har avbrutit ordern, t.ex. för att ingen betalning kom in. Har du redan swishat? Kontakta UF-företaget på {epost}.", { namn: order.company.name, epost: order.company.contactEmail })
            : t("{namn} har avbrutit ordern, t.ex. för att ingen betalning kom in. Har du redan swishat? Kontakta UF-företaget.", { namn: order.company.name })
        }
        reference={reference}
      />
    );
  }

  if (!number || !reference) {
    return (
      <StatusPanel
        icon={<TriangleAlert className="size-8" aria-hidden />}
        tone="danger"
        title={t("Swish-uppgifterna saknas")}
        text={t("UF-företaget har ändrat sina Swish-inställningar. Kontakta dem så hjälper de dig att slutföra köpet.")}
        reference={reference}
      />
    );
  }

  if (confirmed) {
    return (
      <StatusPanel
        icon={<PartyPopper className="size-8" aria-hidden />}
        tone="success"
        title={t("Tack! Vi har meddelat UF-företaget")}
        text={t("{namn} kontrollerar sin Swish och bekräftar betalningen. Du får besked via e-post. Spara gärna referensen.", { namn: order.company.name })}
        reference={reference}
        footer={
          <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="size-4" aria-hidden /> {t("Status: Väntar på bekräftelse från {namn}", { namn: order.company.name })}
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
      toast.error(t("Kunde inte skicka bekräftelsen. Försök igen."));
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="grid gap-6 rounded-3xl border bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t("Betala med Swish")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("Ordern är reserverad hos {namn}.", { namn: order.company.name })}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sun-soft px-3 py-1 text-xs font-semibold text-sun-strong">
          <Clock className="size-3.5" aria-hidden /> {t("Väntar på betalning")}
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-start">
        <div className="grid gap-3">
          <SwishInfoRow label={t("Belopp")} value={formatSek(order.totalSek)} copyValue={String(order.totalSek)} copyLabel={t("beloppet")} />
          <SwishInfoRow
            label={t("Swish-nummer")}
            value={formatSwishNumber(number)}
            copyValue={swishDigits(number)}
            copyLabel={t("Swish-numret")}
            hint={
              order.company.swishRecipientName && (
                <>
                  {t("Mottagare i Swish-appen:")} <strong className="text-foreground">{order.company.swishRecipientName}</strong>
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
                {t("Skriv exakt {ref} som meddelande i Swish – annars kan UF-företaget inte koppla betalningen till din order.", { ref: reference })}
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
              title={t("Swish-QR: {pris} till {nummer}, meddelande {ref}", { pris: formatSek(order.totalSek), nummer: formatSwishNumber(number), ref: reference })}
            />
          </div>
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
            <ScanLine className="size-4 text-sun-strong" aria-hidden /> {t("Skanna med Swish-appen")}
          </p>
          <p className="max-w-[14rem] text-xs text-muted-foreground">
            {t("Belopp, nummer och meddelande fylls i automatiskt.")}
          </p>
          <Button asChild variant="outline" size="sm" className="md:hidden">
            <a href={swishAppUrl(number, order.totalSek, reference)}>
              <Smartphone /> {t("Öppna Swish")}
            </a>
          </Button>
        </div>
      </div>

      <ol className="grid gap-2 rounded-2xl bg-secondary/60 p-4 text-sm sm:grid-cols-3">
        <li>
          <strong>1.</strong> {t("Skanna QR-koden eller fyll i uppgifterna i Swish.")}
        </li>
        <li>
          <strong>2.</strong> {t("Kontrollera belopp och meddelande {ref}.", { ref: reference })}
        </li>
        <li>
          <strong>3.</strong> {t("Godkänn i Swish och tryck på knappen nedan.")}
        </li>
      </ol>

      <Button size="xl" variant="amber" onClick={onConfirm} disabled={confirming} className="w-full">
        {confirming ? <LoaderCircle className="animate-spin" /> : <CircleCheck />}
        {t("Jag har swishat")}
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
  const t = useT();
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
        <p className="rounded-full bg-sun-soft px-4 py-1.5 text-sm font-semibold text-sun-strong">{t("Referens: {ref}", { ref: reference })}</p>
      )}
      {footer}
      <Button asChild variant="outline" className="mt-2">
        <Link href="/utforska">{t("Fortsätt handla")}</Link>
      </Button>
    </div>
  );
}
