"use client";

import * as React from "react";

import { DEFAULT_THEME, THEME_STORAGE_KEY, isThemePreference, type ThemePreference } from "@/lib/theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

function readPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

function applyTheme(preference: ThemePreference) {
  const dark = preference === "dark" || (preference === "system" && window.matchMedia(DARK_QUERY).matches);
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

export function setThemePreference(preference: ThemePreference) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Private mode etc. – the choice still applies until the page is reloaded.
  }
  applyTheme(preference);
  for (const listener of listeners) listener();
}

function subscribePreference(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** The saved choice – null while rendering on the server and during hydration. */
export function useThemePreference(): ThemePreference | null {
  return React.useSyncExternalStore(subscribePreference, readPreference, () => null);
}

function subscribeResolved(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** What is actually shown right now ("light" on the server). */
export function useResolvedTheme(): "light" | "dark" {
  return React.useSyncExternalStore(
    subscribeResolved,
    () => (document.documentElement.classList.contains("dark") ? "dark" : "light"),
    () => "light",
  );
}

/** Keeps "Automatiskt" in step with the device, and other tabs in step with this one. */
export function ThemeSync() {
  React.useEffect(() => {
    const media = window.matchMedia(DARK_QUERY);
    const sync = () => applyTheme(readPreference());
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) sync();
    };
    media.addEventListener("change", sync);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return null;
}
