/**
 * Light / dark appearance (/installningar → Utseende). The choice is kept in
 * localStorage, so it is per browser and needs no account. An inline script in
 * the root layout applies it before the first paint – no flash of the wrong theme.
 */
export const THEME_STORAGE_KEY = "uf-theme";

export const THEME_PREFERENCES = ["light", "dark", "system"] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

/** UF-Torget's look is light; dark is opt-in (or "system" to follow the device). */
export const DEFAULT_THEME: ThemePreference = "light";

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && (THEME_PREFERENCES as readonly string[]).includes(value);
}

export const THEME_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var d=p==="dark"||(p==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light"}catch(e){}})()`;
