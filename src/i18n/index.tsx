import { createContext, Fragment, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { dictionaries } from "./strings";

export type Locale =
  | "en" | "de" | "es" | "fr" | "id" | "sw" | "pt" | "vi" | "tr" | "ru"
  | "hi" | "bn" | "zh" | "ja" | "ko" | "ar" | "fa" | "ur";

/**
 * Languages offered in the picker, each named in its own language. `tag` is the
 * document language; `intl` overrides it for dates and numbers (Arabic, Persian
 * and Bengali use Western digits, and Persian the Gregorian calendar, so dates
 * and values match the record's own); `dir` marks right-to-left scripts.
 */
export const languages: { code: Locale; name: string; tag: string; intl?: string; dir?: "rtl" }[] = [
  { code: "en", name: "English", tag: "en" },
  { code: "de", name: "Deutsch", tag: "de-DE" },
  { code: "es", name: "Español", tag: "es" },
  { code: "fr", name: "Français", tag: "fr" },
  { code: "id", name: "Bahasa Indonesia", tag: "id-ID" },
  { code: "sw", name: "Kiswahili", tag: "sw" },
  { code: "pt", name: "Português", tag: "pt-BR" },
  { code: "vi", name: "Tiếng Việt", tag: "vi-VN" },
  { code: "tr", name: "Türkçe", tag: "tr-TR" },
  { code: "ru", name: "Русский", tag: "ru-RU" },
  { code: "hi", name: "हिन्दी", tag: "hi-IN" },
  { code: "bn", name: "বাংলা", tag: "bn-BD", intl: "bn-BD-u-nu-latn" },
  { code: "zh", name: "中文（简体）", tag: "zh-CN" },
  { code: "ja", name: "日本語", tag: "ja-JP" },
  { code: "ko", name: "한국어", tag: "ko-KR" },
  { code: "ar", name: "العربية", tag: "ar", intl: "ar-u-nu-latn", dir: "rtl" },
  { code: "fa", name: "فارسی", tag: "fa-IR", intl: "fa-IR-u-ca-gregory-nu-latn", dir: "rtl" },
  { code: "ur", name: "اردو", tag: "ur-PK", dir: "rtl" },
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
const lang = () => languages.find((l) => l.code === current)!;
export const localeTag = () => lang().intl ?? lang().tag;
/** Text direction of the current language. */
export const textDir = (): "ltr" | "rtl" => lang().dir ?? "ltr";

/**
 * A label (like "Allergies") as it reads mid-sentence: lower-cased with the
 * language's own rules (Turkish dotted i), except in German, where nouns keep
 * their capital.
 */
export const midSentence = (s: string) => (current === "de" ? s : s.toLocaleLowerCase(localeTag()));

/** Translate a UI string. Keys are the English text; {placeholders} are filled from `vars`. */
export function t(key: string, vars?: Record<string, string | number>): string {
  const s = current === "en" ? key : dictionaries[current][key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;
}

/**
 * Pick the singular or plural key for a count, using the language's plural rules
 * (French and Hindi use the singular for 0 and 1). Languages with more forms, like
 * Russian, add them to their dictionary as "<plural key>|few" and so on.
 */
export function tn(n: number, one: string, many: string, vars?: Record<string, string | number>) {
  const category = new Intl.PluralRules(localeTag()).select(n);
  const extra = current === "en" ? undefined : dictionaries[current][`${many}|${category}`];
  if (extra) return t(extra, { n, ...vars });
  return t(category === "one" ? one : many, { n, ...vars });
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
    document.documentElement.lang = lang().tag;
    document.documentElement.dir = textDir();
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
