"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

import { DEFAULT_LOCALE, type Locale, stripLocale } from "@/lib/i18n/config";
import { type Messages, type Translate, createTranslate } from "@/lib/i18n/translate";

const I18nContext = React.createContext<{ locale: Locale; t: Translate }>({
  locale: DEFAULT_LOCALE,
  t: createTranslate(null),
});

export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages | null; children: React.ReactNode }) {
  const value = React.useMemo(() => ({ locale, t: createTranslate(messages) }), [locale, messages]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): Translate {
  return React.useContext(I18nContext).t;
}

export function useLocale(): Locale {
  return React.useContext(I18nContext).locale;
}

/** usePathname() without the internal /sv or /en prefix, identical on server and client. */
export function usePagePathname(): string {
  return stripLocale(usePathname());
}
