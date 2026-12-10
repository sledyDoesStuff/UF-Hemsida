"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { ACCOUNT_KIND_KEY, landingPathFor } from "@/lib/account";
import { DEMO_SESSION_COOKIE, demoAccounts } from "@/lib/data/demo-backend";
import { isDemoMode, siteUrl } from "@/lib/env";
import { getRequestT } from "@/lib/i18n/server";
import { safeNextPath } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";
import {
  customerSignUpSchema,
  fieldErrors,
  firstError,
  newPasswordFormSchema,
  resetRequestSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation";

export interface AuthFormState {
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  email?: string;
}

const DEMO_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};

export async function signInAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (isDemoMode()) return { error: "I demoläget loggar du in genom att välja ett exempelföretag nedan." };

  const email = String(formData.get("email") ?? "");
  const parsed = signInSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error), email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    const unconfirmed = /confirm/i.test(error.message);
    return {
      error: unconfirmed
        ? "Bekräfta din e-postadress först – kolla inkorgen (och skräpposten)."
        : "Fel e-post eller lösenord.",
      email,
    };
  }
  // A page sent the visitor here (?next=) → back to it; otherwise customers to "Mitt konto", UF owners to the panel.
  const next = formData.get("next");
  if (typeof next === "string" && next !== "") redirect(safeNextPath(next));
  redirect(await landingPathFor(data.user));
}

export async function signUpAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (isDemoMode()) return { error: "Använd knappen för demoläget nedan." };

  const email = String(formData.get("email") ?? "");
  const parsed = signUpSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error), email };
  if (formData.get("ufConfirm") !== "on") {
    return {
      error: "Bekräfta att du driver ett registrerat UF-företag.",
      fieldErrors: { ufConfirm: "Krävs för att registrera ett UF-företag." },
      email,
    };
  }

  const origin = siteUrl((await headers()).get("origin") ?? undefined);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/dashboard/skapa`,
      data: { [ACCOUNT_KIND_KEY]: "uf" },
    },
  });
  if (error) {
    return {
      error: /already|registered/i.test(error.message)
        ? "Det finns redan ett konto med den e-postadressen. Logga in i stället."
        : "Kunde inte skapa kontot. Försök igen om en stund.",
      email,
    };
  }
  if (data.session) redirect("/dashboard/skapa");
  return {
    message: (await getRequestT())(
      "Nästan klart! Vi har skickat en bekräftelselänk till {epost}. Klicka på länken för att skapa ert UF-företag.",
      { epost: parsed.data.email },
    ),
    email,
  };
}

/** /skapa-konto – a customer account: order history, saved checkout details. */
export async function signUpCustomerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (isDemoMode()) return { error: "Använd knappen för demoläget nedan." };

  const email = String(formData.get("email") ?? "");
  const parsed = customerSignUpSchema.safeParse({ email, password: formData.get("password"), name: formData.get("name") ?? "" });
  if (!parsed.success) return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error), email };

  const origin = siteUrl((await headers()).get("origin") ?? undefined);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/konto`,
      data: { [ACCOUNT_KIND_KEY]: "kund", ...(parsed.data.name ? { full_name: parsed.data.name } : {}) },
    },
  });
  if (error) {
    return {
      error: /already|registered/i.test(error.message)
        ? "Det finns redan ett konto med den e-postadressen. Logga in i stället."
        : "Kunde inte skapa kontot. Försök igen om en stund.",
      email,
    };
  }
  if (data.session) redirect("/konto?valkommen=1");
  return {
    message: (await getRequestT())(
      "Nästan klart! Vi har skickat en bekräftelselänk till {epost}. Klicka på länken för att börja använda ditt konto.",
      { epost: parsed.data.email },
    ),
    email,
  };
}

/**
 * "Glömt lösenordet?" – e-mails a link that signs the owner in and opens /nytt-losenord.
 * The answer is the same whether or not the address has an account, so the form can't be
 * used to find out who is registered.
 */
export async function requestPasswordResetAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (isDemoMode()) return { error: "I demoläget finns inga lösenord – välj ett exempelföretag under Logga in." };

  const email = String(formData.get("email") ?? "");
  const parsed = resetRequestSchema.safeParse({ email });
  if (!parsed.success) return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error), email };

  const origin = siteUrl((await headers()).get("origin") ?? undefined);
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/nytt-losenord`,
  });
  if (error && error.status === 429) {
    return { error: "För många försök. Vänta en stund och försök igen.", email };
  }
  return {
    message: (await getRequestT())(
      "Om det finns ett konto för {epost} har vi skickat en länk för att välja ett nytt lösenord. Länken gäller i en timme.",
      { epost: parsed.data.email },
    ),
    email,
  };
}

/** /nytt-losenord – the reset link has signed the owner in; save the new password. */
export async function updatePasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (isDemoMode()) return { error: "I demoläget finns inga lösenord – välj ett exempelföretag under Logga in." };

  const parsed = newPasswordFormSchema.safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return { error: "Länken har gått ut eller redan använts. Begär en ny länk." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      error: /different|same/i.test(error.message)
        ? "Välj ett annat lösenord än det gamla."
        : /weak|pwned|leaked/i.test(error.message)
          ? "Lösenordet är för lätt att gissa. Välj ett längre eller ovanligare."
          : "Kunde inte spara lösenordet. Försök igen om en stund.",
    };
  }
  redirect("/dashboard?losenord=nytt");
}

/** Demo mode: sign in as one of the example UF companies. */
export async function demoSignInAction(formData: FormData): Promise<void> {
  if (!isDemoMode()) redirect("/logga-in");
  const ownerId = String(formData.get("ownerId") ?? "");
  if (!(await demoAccounts()).some((account) => account.ownerId === ownerId)) redirect("/logga-in");
  (await cookies()).set(DEMO_SESSION_COOKIE, ownerId, DEMO_COOKIE_OPTIONS);
  redirect(safeNextPath(formData.get("next")));
}

/** Demo mode: a fresh customer account (no company) → "Mitt konto". */
export async function demoCustomerSignInAction(): Promise<void> {
  if (!isDemoMode()) redirect("/skapa-konto");
  const id = `demo-kund-${crypto.randomUUID().slice(0, 8)}`;
  (await cookies()).set(DEMO_SESSION_COOKIE, id, DEMO_COOKIE_OPTIONS);
  redirect("/konto?valkommen=1");
}

/** Demo mode: a fresh account without a company → straight to onboarding. */
export async function demoSignUpAction(): Promise<void> {
  if (!isDemoMode()) redirect("/registrera");
  const id = `demo-user-${crypto.randomUUID().slice(0, 8)}`;
  (await cookies()).set(DEMO_SESSION_COOKIE, id, DEMO_COOKIE_OPTIONS);
  redirect("/dashboard/skapa");
}

export async function signOutAction(): Promise<void> {
  if (isDemoMode()) {
    (await cookies()).delete(DEMO_SESSION_COOKIE);
  } else {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
