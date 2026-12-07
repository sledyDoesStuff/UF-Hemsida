"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import Link from "next/link";
import { CircleCheck, LoaderCircle, LogIn, Rocket } from "lucide-react";

import { type AuthFormState, signInAction, signUpAction } from "@/app/actions/auth";
import { Field } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignInForm({ next, linkError }: { next: string; linkError?: boolean }) {
  const [state, action, pending] = React.useActionState<AuthFormState, FormData>(signInAction, {});
  const t = useT();
  return (
    <form action={action} className="grid gap-5" noValidate>
      {linkError && !state.error && (
        <Alert variant="warning">
          <AlertDescription>{t("Länken har gått ut eller redan använts. Logga in eller begär en ny länk.")}</AlertDescription>
        </Alert>
      )}
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{t(state.error)}</AlertDescription>
        </Alert>
      )}
      <input type="hidden" name="next" value={next} />
      <Field id="login-epost" label={t("E-post")} error={state.fieldErrors?.email}>
        <Input name="email" type="email" autoComplete="email" defaultValue={state.email} required />
      </Field>
      <Field id="login-losenord" label={t("Lösenord")} error={state.fieldErrors?.password}>
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" /> : <LogIn />} {t("Logga in")}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t("Inget konto ännu?")}{" "}
        <Link href="/registrera" className="font-semibold text-brand-strong hover:underline">
          {t("Registrera ert UF-företag")}
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm() {
  const [state, action, pending] = React.useActionState<AuthFormState, FormData>(signUpAction, {});
  const t = useT();

  if (state.message) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl border bg-brand-soft/50 p-8 text-center">
        <CircleCheck className="size-10 text-brand-strong" aria-hidden />
        <p className="font-semibold">{t(state.message)}</p>
        <p className="text-sm text-muted-foreground">{t("Hittar du inte mejlet? Kolla skräpposten.")}</p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-5" noValidate>
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{t(state.error)}</AlertDescription>
        </Alert>
      )}
      <Field id="reg-epost" label={t("E-post")} error={state.fieldErrors?.email} hint={t("Använd gärna UF-företagets gemensamma adress.")}>
        <Input name="email" type="email" autoComplete="email" defaultValue={state.email} required />
      </Field>
      <Field id="reg-losenord" label={t("Lösenord")} error={state.fieldErrors?.password} hint={t("Minst 8 tecken.")}>
        <Input name="password" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <div className="grid gap-1.5">
        <div className="flex items-start gap-3">
          <Checkbox id="reg-uf" name="ufConfirm" className="mt-0.5" aria-invalid={state.fieldErrors?.ufConfirm ? true : undefined} />
          <Label htmlFor="reg-uf" className="leading-snug font-medium">
            {t("Jag driver ett UF-företag som är registrerat hos Ung Företagsamhet för det här läsåret.")}
          </Label>
        </div>
        {state.fieldErrors?.ufConfirm && <p className="text-xs font-medium text-destructive">{t(state.fieldErrors.ufConfirm)}</p>}
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" /> : <Rocket />} {t("Skapa konto")}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t("Har ni redan ett konto?")}{" "}
        <Link href="/logga-in" className="font-semibold text-brand-strong hover:underline">
          {t("Logga in")}
        </Link>
      </p>
    </form>
  );
}
