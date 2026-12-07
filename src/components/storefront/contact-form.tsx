"use client";

import * as React from "react";
import { LoaderCircle, Mail, Send } from "lucide-react";
import { toast } from "sonner";

import { sendMessageAction } from "@/app/actions/messages";
import { Field } from "@/components/form-field";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function ContactForm({
  companyId,
  companyName,
  contactEmail,
  productId = null,
  productName,
  preview = false,
  onSent,
}: {
  companyId: string;
  companyName: string;
  contactEmail: string | null;
  productId?: string | null;
  productName?: string;
  preview?: boolean;
  onSent?: () => void;
}) {
  const [pending, startTransition] = React.useTransition();
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const idPrefix = React.useId();
  const t = useT();

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (preview) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    startTransition(async () => {
      const result = await sendMessageAction({
        companyId,
        productId,
        name: String(values.get("name") ?? ""),
        email: String(values.get("email") ?? ""),
        body: String(values.get("body") ?? ""),
        website: String(values.get("website") ?? ""),
      });
      if (result.ok) {
        setErrors({});
        form.reset();
        toast.success(result.message ? t(result.message) : t("Meddelandet är skickat!"));
        onSent?.();
      } else {
        setErrors(result.fieldErrors ?? {});
        toast.error(t(result.error));
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      {contactEmail && (
        <a
          href={`mailto:${contactEmail}?subject=${encodeURIComponent(productName ? t("Fråga om {produkt}", { produkt: productName }) : t("Hej {namn}!", { namn: companyName }))}`}
          className="flex items-center gap-3 rounded-2xl border bg-secondary/50 p-3 text-sm transition hover:bg-secondary"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-card text-brand-strong">
            <Mail className="size-4" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-xs text-muted-foreground">{t("Mejla oss direkt")}</span>
            <span className="block truncate font-semibold">{contactEmail}</span>
          </span>
        </a>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${idPrefix}-namn`} label={t("Ditt namn")} error={errors.name}>
          <Input name="name" autoComplete="name" required disabled={preview} />
        </Field>
        <Field id={`${idPrefix}-epost`} label={t("Din e-post")} error={errors.email}>
          <Input name="email" type="email" autoComplete="email" required disabled={preview} />
        </Field>
      </div>
      <Field id={`${idPrefix}-meddelande`} label={t("Meddelande")} error={errors.body}>
        <Textarea
          name="body"
          rows={4}
          required
          disabled={preview}
          placeholder={productName ? t("Hej! Jag är intresserad av {produkt}…", { produkt: productName }) : t("Hej! Jag undrar…")}
        />
      </Field>
      {/* Honeypot för spam-robotar */}
      <div className="hidden" aria-hidden>
        <label>
          Webbplats <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Button type="submit" disabled={pending || preview} className="w-full sm:w-auto sm:justify-self-end">
        {pending ? <LoaderCircle className="animate-spin" /> : <Send />}
        {t("Skicka meddelande")}
      </Button>
    </form>
  );
}
