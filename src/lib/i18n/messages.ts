import type { Locale } from "./config";
import { en } from "./en";
import type { Messages } from "./translate";

export function messagesFor(locale: Locale): Messages | null {
  return locale === "en" ? en : null;
}
