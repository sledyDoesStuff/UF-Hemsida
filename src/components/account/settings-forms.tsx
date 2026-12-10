"use client";

import * as React from "react";
import { Check, KeyRound, LoaderCircle, LogOut, Monitor, Moon, Save, Sun, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { changePasswordAction, deleteAccountAction, saveCustomerProfileAction, signOutEverywhereAction } from "@/app/actions/account";
import type { AuthFormState } from "@/app/actions/auth";
import { Field } from "@/components/form-field";
import { useT } from "@/components/i18n/i18n-provider";
import { setThemePreference, useThemePreference } from "@/components/theme/theme";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ThemePreference } from "@/lib/theme";
import type { CustomerProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Toast for a server action's message, once per new result. */
function useResultToast(state: AuthFormState) {
  const t = useT();
  React.useEffect(() => {
    if (state.message) toast.success(t(state.message));
  }, [state, t]);
}

export function ProfileForm({ profile }: { profile: CustomerProfile }) {
  const [state, action, pending] = React.useActionState<AuthFormState, FormData>(saveCustomerProfileAction, {});
  const t = useT();
  useResultToast(state);
  return (
    <form action={action} className="grid gap-4" noValidate>
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{t(state.error)}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="uppgift-namn" label={t("Namn")} error={state.fieldErrors?.name}>
          <Input name="name" autoComplete="name" defaultValue={profile.name} maxLength={100} />
        </Field>
        <Field id="uppgift-telefon" label={t("Telefon")} error={state.fieldErrors?.phone}>
          <Input name="phone" type="tel" autoComplete="tel" defaultValue={profile.phone} maxLength={30} />
        </Field>
      </div>
      <Field id="uppgift-adress" label={t("Gatuadress")} error={state.fieldErrors?.address}>
        <Input name="address" autoComplete="street-address" defaultValue={profile.address} maxLength={200} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <Field id="uppgift-postnummer" label={t("Postnummer")} error={state.fieldErrors?.postalCode}>
          <Input name="postalCode" autoComplete="postal-code" inputMode="numeric" defaultValue={profile.postalCode} maxLength={10} />
        </Field>
        <Field id="uppgift-ort" label={t("Ort")} error={state.fieldErrors?.city}>
          <Input name="city" autoComplete="address-level2" defaultValue={profile.city} maxLength={80} />
        </Field>
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" /> : <Save />} {t("Spara uppgifterna")}
        </Button>
      </div>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = React.useActionState<AuthFormState, FormData>(changePasswordAction, {});
  const t = useT();
  const formRef = React.useRef<HTMLFormElement>(null);
  useResultToast(state);
  React.useEffect(() => {
    if (state.message) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} action={action} className="grid gap-4" noValidate>
      {state.error && !state.fieldErrors && (
        <Alert variant="destructive">
          <AlertDescription>{t(state.error)}</AlertDescription>
        </Alert>
      )}
      <Field id="losen-nuvarande" label={t("Nuvarande lösenord")} error={state.fieldErrors?.current ? t(state.fieldErrors.current) : undefined}>
        <Input name="current" type="password" autoComplete="current-password" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="losen-nytt" label={t("Nytt lösenord")} error={state.fieldErrors?.password} hint={t("Minst 8 tecken.")}>
          <Input name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Field id="losen-igen" label={t("Upprepa det nya lösenordet")} error={state.fieldErrors?.confirm}>
          <Input name="confirm" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" /> : <KeyRound />} {t("Byt lösenord")}
        </Button>
      </div>
    </form>
  );
}

const THEME_OPTIONS: { value: ThemePreference; label: string; hint: string; icon: typeof Sun }[] = [
  { value: "light", label: "Ljust", hint: "UF-Torgets vanliga utseende.", icon: Sun },
  { value: "dark", label: "Mörkt", hint: "Skonsamt för ögonen på kvällen.", icon: Moon },
  { value: "system", label: "Automatiskt", hint: "Följer inställningen på din enhet.", icon: Monitor },
];

/** Ljust / Mörkt / Automatiskt – applies at once and is remembered in this browser. */
export function ThemeChoice() {
  const t = useT();
  const preference = useThemePreference();
  return (
    <div role="radiogroup" aria-label={t("Utseende")} className="grid gap-3 sm:grid-cols-3">
      {THEME_OPTIONS.map((option) => {
        const active = preference === option.value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setThemePreference(option.value)}
            className={cn(
              "group relative grid gap-3 rounded-2xl border bg-background p-3 text-left transition outline-none hover:-translate-y-0.5 hover:border-brand focus-visible:ring-[3px] focus-visible:ring-ring/50",
              active && "border-brand ring-2 ring-brand/30",
            )}
          >
            <ThemePreview mode={option.value} />
            <span className="flex items-center gap-2 font-semibold">
              <Icon className="size-4 text-muted-foreground" aria-hidden /> {t(option.label)}
              {active && <Check className="ml-auto size-4 text-brand-strong" aria-hidden />}
            </span>
            <span className="-mt-2 text-xs text-muted-foreground">{t(option.hint)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** A tiny page sketch in the colours of each option. */
function ThemePreview({ mode }: { mode: ThemePreference }) {
  const light = (
    <div className="grid h-full gap-1.5 bg-[#faf9f6] p-2">
      <div className="h-1.5 w-1/2 rounded-full bg-[#1a202c]/80" />
      <div className="grid grid-cols-2 gap-1.5">
        <div className="h-6 rounded-md bg-white shadow-sm" />
        <div className="h-6 rounded-md bg-[#ecfdf5]" />
      </div>
      <div className="h-2 w-1/3 rounded-full bg-[#10b981]" />
    </div>
  );
  const dark = (
    <div className="grid h-full gap-1.5 bg-[#0d1117] p-2">
      <div className="h-1.5 w-1/2 rounded-full bg-[#e6e9ef]/80" />
      <div className="grid grid-cols-2 gap-1.5">
        <div className="h-6 rounded-md bg-[#151b23]" />
        <div className="h-6 rounded-md bg-[#0f2a21]" />
      </div>
      <div className="h-2 w-1/3 rounded-full bg-[#10b981]" />
    </div>
  );
  return (
    <div className="relative h-20 overflow-hidden rounded-xl ring-1 ring-border" aria-hidden>
      {mode === "light" && light}
      {mode === "dark" && dark}
      {mode === "system" && (
        <div className="grid h-full grid-cols-2">
          <div className="overflow-hidden">{light}</div>
          <div className="overflow-hidden">{dark}</div>
        </div>
      )}
    </div>
  );
}

export function SignOutEverywhereButton() {
  const t = useT();
  const [pending, startTransition] = React.useTransition();
  return (
    <Button type="button" variant="outline" disabled={pending} onClick={() => startTransition(() => signOutEverywhereAction())}>
      {pending ? <LoaderCircle className="animate-spin" /> : <LogOut />} {t("Logga ut från alla enheter")}
    </Button>
  );
}

export function DeleteAccountButton({ ownsCompany }: { ownsCompany: boolean }) {
  const t = useT();
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const remove = () =>
    startTransition(async () => {
      const result = await deleteAccountAction();
      // Success redirects; only errors come back.
      if (result && !result.ok) toast.error(t(result.error));
      setOpen(false);
    });
  if (ownsCompany) {
    return (
      <p className="rounded-2xl bg-secondary/70 p-3 text-sm text-muted-foreground">
        {t("Kontot driver ett UF-företag och kan inte tas bort här. Kontakta UF-Torget så hjälper vi er att avsluta butiken.")}
      </p>
    );
  }
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive">
          <Trash2 /> {t("Ta bort mitt konto")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("Ta bort kontot?")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("Kontot och dina sparade uppgifter raderas och du loggas ut. Beställningar du har gjort finns kvar hos UF-företagen (de behöver dem för sin bokföring) men kopplas bort från dig. Det går inte att ångra.")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t("Avbryt")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault();
              remove();
            }}
            disabled={pending}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {pending ? <LoaderCircle className="animate-spin" /> : <Trash2 />} {t("Ta bort kontot")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
