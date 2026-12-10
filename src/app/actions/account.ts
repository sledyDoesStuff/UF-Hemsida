"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { AuthFormState } from "@/app/actions/auth";
import { DataError, data, getViewer, userMessage } from "@/lib/data";
import { DEMO_SESSION_COOKIE } from "@/lib/data/demo-backend";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { changePasswordSchema, customerProfileSchema, fieldErrors, firstError } from "@/lib/validation";

/** /installningar → "Dina uppgifter": name, phone and address that fill in the checkout. */
export async function saveCustomerProfileAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const viewer = await getViewer();
  if (!viewer) return { error: "Du är utloggad. Logga in igen." };
  const parsed = customerProfileSchema.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    address: formData.get("address") ?? "",
    postalCode: formData.get("postalCode") ?? "",
    city: formData.get("city") ?? "",
  });
  if (!parsed.success) return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  try {
    await data.saveCustomerProfile(viewer, parsed.data);
  } catch (error) {
    console.error("[account] could not save the profile", error);
    return { error: userMessage(error, "Kunde inte spara dina uppgifter.") };
  }
  return { message: "Dina uppgifter är sparade." };
}

/** /installningar → "Byt lösenord": checks the current password first. */
export async function changePasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (isDemoMode()) return { error: "I demoläget finns inga lösenord." };
  const parsed = changePasswordSchema.safeParse({
    current: formData.get("current") ?? "",
    password: formData.get("password") ?? "",
    confirm: formData.get("confirm") ?? "",
  });
  if (!parsed.success) return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: current } = await supabase.auth.getUser();
  const email = current.user?.email;
  if (!email) return { error: "Du är utloggad. Logga in igen." };

  const { error: wrong } = await supabase.auth.signInWithPassword({ email, password: parsed.data.current });
  if (wrong) {
    const message = wrong.status === 429 ? "För många försök. Vänta en stund och försök igen." : "Det nuvarande lösenordet stämmer inte.";
    return { error: message, fieldErrors: wrong.status === 429 ? undefined : { current: message } };
  }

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
  return { message: "Lösenordet är bytt." };
}

/** "Logga ut från alla enheter": ends every session of the account, this one included. */
export async function signOutEverywhereAction(): Promise<void> {
  if (isDemoMode()) {
    (await cookies()).delete(DEMO_SESSION_COOKIE);
  } else {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "global" });
  }
  redirect("/logga-in?utloggad=alla");
}

/** "Ta bort kontot". Only returns on errors – success signs out and redirects. */
export async function deleteAccountAction(): Promise<{ ok: false; error: string }> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Du är utloggad. Logga in igen." };
  try {
    await data.deleteAccount(viewer);
  } catch (error) {
    if (!(error instanceof DataError)) console.error("[account] could not delete the account", error);
    return { ok: false, error: userMessage(error, "Kunde inte ta bort kontot.") };
  }
  if (isDemoMode()) {
    (await cookies()).delete(DEMO_SESSION_COOKIE);
  } else {
    // The user is gone, so the server may refuse the sign-out – the cookies are cleared either way.
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  }
  redirect("/installningar?borttaget=1");
}
