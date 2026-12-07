import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Where demo mode serves uploaded images from when they are kept in Netlify Blobs. */
export const DEMO_IMAGE_PATH = "/api/demo-bild/";

/** Demo uploads are already small WebP files – next/image serves them as they are. */
export function isPreoptimizedImage(src: string): boolean {
  return src.startsWith("data:") || src.startsWith(DEMO_IMAGE_PATH);
}

const sekFormatter = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 0 });

/** 1249 -> "1 249 kr" (med hårt mellanslag som tusentalsavgränsare). */
export function formatSek(amount: number): string {
  return `${sekFormatter.format(amount)} kr`;
}

type DateLocale = "sv" | "en";
const DATE_TAGS: Record<DateLocale, string> = { sv: "sv-SE", en: "en-GB" };

const dateTimeFormatters = {} as Record<DateLocale, Intl.DateTimeFormat>;
const dateFormatters = {} as Record<DateLocale, Intl.DateTimeFormat>;

/** Formaterar alltid i svensk tid så att server och klient ger samma text. */
export function formatDateTime(iso: string, locale: DateLocale = "sv"): string {
  dateTimeFormatters[locale] ??= new Intl.DateTimeFormat(DATE_TAGS[locale], {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Stockholm",
  });
  return dateTimeFormatters[locale].format(new Date(iso));
}

export function formatDate(iso: string, locale: DateLocale = "sv"): string {
  dateFormatters[locale] ??= new Intl.DateTimeFormat(DATE_TAGS[locale], {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Stockholm",
  });
  return dateFormatters[locale].format(new Date(iso));
}

export function initials(name: string): string {
  const words = name
    .replace(/\bUF\b/gi, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "UF";
  const letters = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0];
  return letters.toUpperCase();
}

const SWEDISH_CHARS: Record<string, string> = { å: "a", ä: "a", ö: "o", é: "e", ü: "u" };

/** "KaffeKultur UF" -> "kaffekultur-uf" */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[åäöéü]/g, (c) => SWEDISH_CHARS[c] ?? c)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Ser till att en extern länk har protokoll, t.ex. "instagram.com/x" -> "https://instagram.com/x". */
export function ensureUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}
