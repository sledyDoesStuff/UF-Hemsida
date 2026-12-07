"use client";

import Link from "next/link";

import { useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-9 shrink-0", className)}>
      <rect width="64" height="64" rx="16" fill="#10B981" />
      <path d="M16 27h32l-3 21a4 4 0 0 1-4 3.4H23a4 4 0 0 1-4-3.4L16 27Z" fill="#fff" />
      <path d="M24 27v-4a8 8 0 0 1 16 0v4" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <circle cx="46" cy="18" r="6" fill="#F59E0B" />
    </svg>
  );
}

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  const t = useT();
  return (
    <Link
      href="/"
      className={cn("flex items-center gap-2.5 rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", className)}
      aria-label={t("UF-Torget – till startsidan")}
    >
      <LogoMark />
      <span className={cn("text-lg font-extrabold tracking-tight", inverted ? "text-white" : "text-foreground")}>
        UF<span className={inverted ? "text-emerald-300" : "text-brand-strong"}>-Torget</span>
      </span>
    </Link>
  );
}
