import { createContext, Fragment, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { dictionaries } from "./strings";

export type Locale = "en" | "fr" | "es" | "pt" | "zh";

/** Languages offered in the picker, each named in its own language. */
export const languages: { code: Locale; name: string; tag: string }[] = [
  { code: "en", name: "English", tag: "en" },
  { code: "fr", name: "Français", tag: "fr" },
  { code: "es", name: "Español", tag: "es" },
  { code: "pt", name: "Português", tag: "pt-BR" },
  { code: "zh", name: "中文（简体）", tag: "zh-CN" },
];

const KEY = "patient-app.locale";
const isLocale = (v: unknown): v is Locale => languages.some((l) => l.code === v);

function initialLocale(): Locale {
  try {
    const saved = localStorage.getItem(KEY);
    if (isLocale(saved)) return saved;
  } catch {
    /* storage unavailable */
  }
  const nav = typeof navigator !== "undefined" ? navigator.language?.slice(0, 2) : "";
  return isLocale(nav) ? nav : "en";
}

// The current locale lives at module level so plain functions (the FHIR
// mappers, date formatting) can translate their labels too.
let current: Locale = initialLocale();

export const getLocale = () => current;
/** BCP 47 tag for Intl date and number formatting. */
export const localeTag = () => languages.find((l) => l.code === current)!.tag;

/** Translate a UI string. Keys are the English text; {placeholders} are filled from `vars`. */
export function t(key: string, vars?: Record<string, string | number>): string {
  const s = current === "en" ? key : dictionaries[current][key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;
}

/** Pick the singular or plural key for a count. French uses the singular for 0 and 1. */
export function tn(n: number, one: string, many: string, vars?: Record<string, string | number>) {
  const single = current === "fr" ? n < 2 : n === 1;
  return t(single ? one : many, { n, ...vars });
}

const Ctx = createContext<{ locale: Locale; setLocale: (l: Locale) => void }>({ locale: current, setLocale: () => {} });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setState] = useState<Locale>(current);
  const setLocale = useCallback((l: Locale) => {
    current = l;
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* ignore */
    }
    setState(l);
  }, []);
  useEffect(() => {
    document.documentElement.lang = localeTag();
  }, [locale]);
  // Re-mount the tree on change so every string, including ones already
  // computed, is rebuilt in the new language. Routes live in the URL, so
  // the person stays on the same page.
  return (
    <Ctx.Provider value={{ locale, setLocale }}>
      <Fragment key={locale}>{children}</Fragment>
    </Ctx.Provider>
  );
}

export const useI18n = () => useContext(Ctx);
