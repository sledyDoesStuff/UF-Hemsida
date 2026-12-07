"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import { Check, LoaderCircle, Smartphone } from "lucide-react";
import { toast } from "sonner";

import { saveSwishSettingsAction } from "@/app/actions/dashboard";
import { Field } from "@/components/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { swishNumberKind } from "@/lib/swish";

export interface SwishSettings {
  enabled: boolean;
  number: string;
  recipientName: string;
}

/** "Alternativ 2" on /dashboard/betalningar – manual Swish for UF companies under 18. */
export function SwishSettingsCard({ initial }: { initial: SwishSettings }) {
  const t = useT();
  const [saved, setSaved] = React.useState(initial);
  const [enabled, setEnabled] = React.useState(initial.enabled);
  const [number, setNumber] = React.useState(initial.number);
  const [recipientName, setRecipientName] = React.useState(initial.recipientName);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pending, startTransition] = React.useTransition();

  const dirty = enabled !== saved.enabled || number !== saved.number || recipientName !== saved.recipientName;
  const kind = number.trim() ? swishNumberKind(number) : null;

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveSwishSettingsAction({ enabled, number, recipientName });
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(t(result.error));
        return;
      }
      const next = { enabled, number: result.data?.number ?? "", recipientName: recipientName.trim() };
      setNumber(next.number);
      setRecipientName(next.recipientName);
      setSaved(next);
      setErrors({});
      toast.success(t(result.message ?? ""));
    });
  };

  return (
    <section aria-labelledby="swish-rubrik" className="rounded-3xl border bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sun-soft text-sun-strong">
            <Smartphone className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("Alternativ 2")}</p>
            <h3 id="swish-rubrik" className="text-lg font-bold tracking-tight">
              {t("Swish – manuell betalning")}
            </h3>
          </div>
        </div>
        <Badge variant={saved.enabled ? "amber" : "muted"} className="px-3 py-1 text-sm">
          {saved.enabled ? t("Aktiv i kassan") : t("Av")}
        </Badge>
      </div>

      <p className="mt-4 text-muted-foreground">
        {t("Perfekt om ingen i teamet har fyllt 18. Kunden får ert Swish-nummer, beloppet och ett unikt referensnummer (t.ex. {ref}) i kassan. När pengarna kommit in bekräftar ni betalningen under Beställningar.", { ref: "UF-4821" })}
      </p>

      <form onSubmit={save} className="mt-6 grid gap-5" noValidate>
        <div className="flex items-center justify-between gap-4 rounded-2xl border bg-background p-4">
          <Label htmlFor="swish-aktiv" className="grid gap-1 leading-snug">
            <span className="font-semibold">{t("Aktivera Swish i kassan")}</span>
            <span className="text-xs font-normal text-muted-foreground">
              {t("Kunderna kan välja ”Betala med Swish” när de handlar hos er.")}
            </span>
          </Label>
          <Switch id="swish-aktiv" checked={enabled} onCheckedChange={setEnabled} />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="swish-nummer"
            label={t("Swish-nummer")}
            error={errors.number}
            hint={
              kind === "business"
                ? t("✓ Swish Företag (123-nummer)")
                : kind === "mobile"
                  ? t("✓ Mobilnummer – visas bara för kunder som lagt en beställning")
                  : t("123-nummer eller mobilnummer")
            }
          >
            <Input
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="123 456 78 90"
              inputMode="tel"
              autoComplete="off"
            />
          </Field>
          <Field id="swish-mottagare" label={t("Mottagarnamn")} error={errors.recipientName} hint={t("Som visas i Swish-appen")}>
            <Input
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="EcoWrap UF"
              autoComplete="off"
              maxLength={80}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" variant="amber" disabled={pending || !dirty}>
            {pending ? <LoaderCircle className="animate-spin" /> : <Check />}
            {t("Spara")}
          </Button>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {dirty ? t("Du har osparade ändringar.") : t("Alla ändringar är sparade.")}
          </p>
        </div>
      </form>
    </section>
  );
}
