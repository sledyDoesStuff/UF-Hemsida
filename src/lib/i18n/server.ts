import "server-only";

import { cookies } from "next/headers";
import { lang } from "next/root-params";

import { DEFAULT_LOCALE, LOCALE_COOKIE, type Locale, isLocale } from "./config";
import { messagesFor } from "./messages";
import { type Translate, createTranslate } from "./translate";

/** The language of the page being rendered (Server Components). */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getT(): Promise<Translate> {
  return createTranslate(messagesFor(await getLocale()));
}

/** Server Actions and Route Handlers have no root params – they read the cookie. */
export async function getRequestLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getRequestT(): Promise<Translate> {
  return createTranslate(messagesFor(await getRequestLocale()));
}
