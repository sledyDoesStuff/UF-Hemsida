"use client";

import { useT } from "@/components/i18n/i18n-provider";
import { richText } from "@/components/i18n/rich-text";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, KeyRound, LoaderCircle, LogIn, Mail, Rocket, ShoppingBag, UserPlus } from "lucide-react";

import {
  type AuthFormState,
  requestPasswordResetAction,
  signInAction,
  signUpAction,
  signUpCustomerAction,
  updatePasswordAction,
} from "@/app/actions/auth";
import { Field } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignInForm({ next, linkError, signedOutEverywhere }: { next: string; linkError?: boolean; signedOutEverywhere?: boolean }) {
  const [state, action, pending] = React.useActionState<AuthFormState, FormData>(signInAction, {});
  const t = useT();
  return (
    <form action={action} className="grid gap-5" noValidate>
      {linkError && !state.error && (
        <Alert variant="warning">
          <AlertDescription>{t("Länken har gått ut eller redan använts. Logga in eller begär en ny länk.")}</AlertDescription>
        </Alert>
      )}
      {signedOutEverywhere && !state.error && (
        <Alert variant="success">
          <AlertDescription>{t("Du är utloggad från alla enheter.")}</AlertDescription>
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
      <Link href="/glomt-losenord" className="-mt-2 justify-self-end text-sm font-semibold text-brand-strong hover:underline">
        {t("Glömt lösenordet?")}
      </Link>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" /> : <LogIn />} {t("Logga in")}
      </Button>
      <div className="grid gap-1 text-center text-sm text-muted-foreground">
        <p>
          {t("Inget konto ännu?")}{" "}
          <Link href="/skapa-konto" className="font-semibold text-brand-strong hover:underline">
            {t("Skapa ett kundkonto")}
          </Link>
        </p>
        <p>
          {t("Driver du ett UF-företag?")}{" "}
          <Link href="/registrera" className="font-semibold text-brand-strong hover:underline">
            {t("Registrera ert UF-företag")}
          </Link>
        </p>
      </div>
    </form>
  );
}

/** /skapa-konto – for people who want to shop: order history and a faster checkout. */
export function CustomerSignUpForm() {
  const [state, action, pending] = React.useActionState<AuthFormState, FormData>(signUpCustomerAction, {});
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
      <Field id="kund-namn" label={t("Namn")} error={state.fieldErrors?.name} hint={t("Valfritt – fylls i åt dig i kassan.")}>
        <Input name="name" autoComplete="name" maxLength={100} />
      </Field>
      <Field id="kund-epost" label={t("E-post")} error={state.fieldErrors?.email}>
        <Input name="email" type="email" autoComplete="email" defaultValue={state.email} required />
      </Field>
      <Field id="kund-losenord" label={t("Lösenord")} error={state.fieldErrors?.password} hint={t("Minst 8 tecken.")}>
        <Input name="password" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <p className="text-xs text-muted-foreground">
        {richText(t("Genom att skapa ett konto godkänner du UF-Torgets <villkor>villkor</villkor> och <integritet>integritetspolicy</integritet>."), {
          villkor: (chunk) => (
            <Link href="/villkor" target="_blank" className="font-semibold underline underline-offset-2 hover:text-foreground">
              {chunk}
            </Link>
          ),
          integritet: (chunk) => (
            <Link href="/integritet" target="_blank" className="font-semibold underline underline-offset-2 hover:text-foreground">
              {chunk}
            </Link>
          ),
        })}
      </p>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" /> : <UserPlus />} {t("Skapa konto")}
      </Button>
      <div className="grid gap-1 text-center text-sm text-muted-foreground">
        <p>
          {t("Har du redan ett konto?")}{" "}
          <Link href="/logga-in" className="font-semibold text-brand-strong hover:underline">
            {t("Logga in")}
          </Link>
        </p>
        <p>
          {t("Driver du ett UF-företag?")}{" "}
          <Link href="/registrera" className="font-semibold text-brand-strong hover:underline">
            {t("Registrera ert UF-företag")}
          </Link>
        </p>
      </div>
    </form>
  );
}

/** On /registrera: for shoppers who clicked "Registrera UF" but only want to buy things. */
export function ShopperSignUpLink() {
  const t = useT();
  return (
    <Link
      href="/skapa-konto"
      className="group flex items-center gap-3 rounded-2xl border bg-muted/40 px-4 py-3 text-sm transition-colors hover:bg-muted"
    >
      <ShoppingBag className="size-4 shrink-0 text-brand-strong" aria-hidden />
      <span className="flex-1 text-muted-foreground">
        {t("Vill du bara handla?")}{" "}
        <span className="font-semibold text-brand-strong group-hover:underline">{t("Skapa ett kundkonto i stället")}</span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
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
      <ShopperSignUpLink />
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
      <p className="text-xs text-muted-foreground">
        {richText(t("Genom att skapa ett konto godkänner ni UF-Torgets <villkor>villkor</villkor> och <integritet>integritetspolicy</integritet>."), {
        villkor: (chunk) => (
          <Link href="/villkor" target="_blank" className="font-semibold underline underline-offset-2 hover:text-foreground">
            {chunk}
          </Link>
        ),
        integritet: (chunk) => (
          <Link href="/integritet" target="_blank" className="font-semibold underline underline-offset-2 hover:text-foreground">
            {chunk}
          </Link>
        ),
      })}
      </p>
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

export function ResetRequestForm({ linkError }: { linkError?: boolean }) {
  const [state, action, pending] = React.useActionState<AuthFormState, FormData>(requestPasswordResetAction, {});
  const t = useT();

  if (state.message) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl border bg-brand-soft/50 p-8 text-center">
        <Mail className="size-10 text-brand-strong" aria-hidden />
        <p className="font-semibold">{t(state.message)}</p>
        <p className="text-sm text-muted-foreground">{t("Hittar du inte mejlet? Kolla skräpposten.")}</p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-5" noValidate>
      {linkError && !state.error && (
        <Alert variant="warning">
          <AlertDescription>{t("Länken har gått ut eller redan använts. Begär en ny länk nedan.")}</AlertDescription>
        </Alert>
      )}
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{t(state.error)}</AlertDescription>
        </Alert>
      )}
      <Field id="aterstall-epost" label={t("E-post")} error={state.fieldErrors?.email} hint={t("Adressen ni loggar in med.")}>
        <Input name="email" type="email" autoComplete="email" defaultValue={state.email} required />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" /> : <Mail />} {t("Skicka länk")}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t("Kom du på det?")}{" "}
        <Link href="/logga-in" className="font-semibold text-brand-strong hover:underline">
          {t("Logga in")}
        </Link>
      </p>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = React.useActionState<AuthFormState, FormData>(updatePasswordAction, {});
  const t = useT();
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{t(state.error)}</AlertDescription>
        </Alert>
      )}
      <Field id="nytt-losenord" label={t("Nytt lösenord")} error={state.fieldErrors?.password} hint={t("Minst 8 tecken.")}>
        <Input name="password" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <Field id="nytt-losenord-igen" label={t("Upprepa lösenordet")} error={state.fieldErrors?.confirm}>
        <Input name="confirm" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" /> : <KeyRound />} {t("Spara lösenordet")}
      </Button>
    </form>
  );
}
