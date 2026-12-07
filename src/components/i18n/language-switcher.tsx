"use client";

import * as React from "react";
import { Globe, LoaderCircle } from "lucide-react";

import { useLocale, useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { LOCALES, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, LOCALE_NAMES, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/** Saves the choice and reloads: the proxy serves the same URL in the new language. */
function useSwitchLocale() {
  const [pending, setPending] = React.useState<Locale | null>(null);
  const switchTo = (locale: Locale) => {
    setPending(locale);
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
    window.location.reload();
  };
  return { pending, switchTo };
}

/** Header button: shows the other language ("EN" on Swedish pages, "SV" on English ones). */
export function LanguageToggle({ className }: { className?: string }) {
  const locale = useLocale();
  const t = useT();
  const { pending, switchTo } = useSwitchLocale();
  const other: Locale = locale === "sv" ? "en" : "sv";
  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("gap-1.5 rounded-full px-2.5 font-semibold", className)}
      onClick={() => switchTo(other)}
      disabled={pending !== null}
      aria-label={t("Byt språk till {språk}", { språk: LOCALE_NAMES[other] })}
      title={LOCALE_NAMES[other]}
    >
      {pending ? <LoaderCircle className="animate-spin" /> : <Globe />}
      <span lang={other}>{other.toUpperCase()}</span>
    </Button>
  );
}

/** "Svenska | English" – for menus and the footer. */
export function LanguageChoice({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  const locale = useLocale();
  const t = useT();
  const { pending, switchTo } = useSwitchLocale();
  return (
    <div role="group" aria-label={t("Språk")} className={cn("inline-flex items-center gap-1", className)}>
      <Globe className={cn("mr-1 size-4", inverted ? "text-white/60" : "text-muted-foreground")} aria-hidden />
      {LOCALES.map((option) => {
        const active = option === locale;
        return (
          <button
            key={option}
            type="button"
            lang={option}
            aria-pressed={active}
            disabled={pending !== null}
            onClick={() => !active && switchTo(option)}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              inverted
                ? active
                  ? "bg-white text-navy"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
                : active
                  ? "bg-navy text-white"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            {LOCALE_NAMES[option]}
          </button>
        );
      })}
    </div>
  );
}
