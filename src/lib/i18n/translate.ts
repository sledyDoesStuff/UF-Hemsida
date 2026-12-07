import type { Locale } from "./config";

/** English texts keyed by the Swedish original. A missing key falls back to Swedish. */
export type Messages = Readonly<Record<string, string>>;
export type TranslateVars = Readonly<Record<string, string | number>>;
/** t("Hej {namn}!", { namn }) – the Swedish text is both the key and the fallback. */
export type Translate = (swedish: string, vars?: TranslateVars) => string;

export function interpolate(text: string, vars?: TranslateVars): string {
  if (!vars) return text;
  return text.replace(/\{([\p{L}\p{N}_]+)\}/gu, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

export function createTranslate(messages: Messages | null): Translate {
  return (swedish, vars) => interpolate(messages?.[swedish] ?? swedish, vars);
}

/** Picks the Swedish or English variant of a pair – for texts kept next to their data. */
export function pick<T>(locale: Locale, sv: T, en: T): T {
  return locale === "en" ? en : sv;
}

/** "1 erbjudande" / "3 erbjudanden" – both forms are Swedish keys containing {n}. */
export function plural(t: Translate, n: number, one: string, many: string): string {
  return t(n === 1 ? one : many, { n });
}
