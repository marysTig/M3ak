import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fr, type TranslationDict } from "./fr";
import { ar } from "./ar";

export type Locale = "fr" | "ar";

const STORAGE_KEY = "m3ak_locale";

type NestedKeyOf<T> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends string
        ? K
        : `${K}.${NestedKeyOf<T[K]>}`;
    }[keyof T & string]
  : never;

export type TranslationKey = NestedKeyOf<TranslationDict>;

const dictionaries: Record<Locale, any> = { fr, ar };

let currentGlobalLocale: Locale = "fr";

function readInitialLocale(): Locale {
  if (typeof window === "undefined") return "fr";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "ar" || saved === "fr") {
      currentGlobalLocale = saved;
      return saved;
    }
  } catch {}
  return "fr";
}

function resolveKey(dict: any, key: string): string {
  const parts = key.split(".");
  let cur = dict;
  for (const part of parts) {
    if (cur && typeof cur === "object" && part in cur) {
      cur = cur[part];
    } else {
      return key;
    }
  }
  return typeof cur === "string" ? cur : key;
}

function interpolate(str: string, params?: Record<string, string | number>): string {
  if (!params) return str;
  return str.replace(/\{\{(\w+)\}\}/g, (_, k) =>
    params[k] !== undefined ? String(params[k]) : `{{${k}}}`
  );
}

/**
 * Helper utilisable en dehors des composants React (ex: lib/db/*, helpers).
 */
export function getCurrentLocale(): Locale {
  return currentGlobalLocale;
}

export function translate(
  key: TranslationKey | string,
  params?: Record<string, string | number>,
  localeOverride?: Locale
): string {
  const loc = localeOverride ?? currentGlobalLocale;
  const raw = resolveKey(dictionaries[loc], key);
  const fallback = raw === key && loc !== "fr" ? resolveKey(dictionaries.fr, key) : raw;
  return interpolate(fallback, params);
}

/**
 * Traduit les messages d'erreur courants retournés par Supabase Auth / PostgREST.
 */
export function translateSupabaseError(message: string | null | undefined, localeOverride?: Locale): string {
  const msg = (message || "").trim();
  if (!msg) return translate("errors.unexpectedError", undefined, localeOverride);

  const lower = msg.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return translate("errors.invalidCredentials", undefined, localeOverride);
  }
  if (lower.includes("user already registered") || lower.includes("already been registered")) {
    return translate("errors.emailInUse", undefined, localeOverride);
  }
  if (lower.includes("password should be at least")) {
    return translate("errors.weakPassword", undefined, localeOverride);
  }
  if (lower.includes("jwt expired") || lower.includes("pgrst303")) {
    return translate("errors.sessionExpired", undefined, localeOverride);
  }
  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return translate("errors.networkError", undefined, localeOverride);
  }
  return msg;
}

/**
 * Formate les nombres en chiffres occidentaux (0-9) quel que soit l'affichage FR ou AR.
 */
export function formatNumber(value: number, localeOverride?: Locale): string {
  const loc = localeOverride ?? currentGlobalLocale;
  try {
    return new Intl.NumberFormat(loc === "ar" ? "ar-DZ-u-nu-latn" : "fr-FR").format(value);
  } catch {
    return value.toLocaleString("fr-FR");
  }
}

/**
 * Formate les dates en conservant des chiffres lisibles (0-9).
 */
export function formatDate(
  date: string | number | Date,
  options?: Intl.DateTimeFormatOptions,
  localeOverride?: Locale
): string {
  const loc = localeOverride ?? currentGlobalLocale;
  const d = date instanceof Date ? date : new Date(date);
  try {
    return new Intl.DateTimeFormat(loc === "ar" ? "ar-DZ-u-nu-latn" : "fr-FR", options).format(d);
  } catch {
    return d.toLocaleDateString("fr-FR");
  }
}

interface I18nContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  isRtl: boolean;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey | string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  const applyDocumentDirection = useCallback((loc: Locale) => {
    currentGlobalLocale = loc;
    if (typeof document !== "undefined") {
      document.documentElement.lang = loc;
      document.documentElement.dir = loc === "ar" ? "rtl" : "ltr";
    }
  }, []);

  useEffect(() => {
    applyDocumentDirection(locale);
  }, [locale, applyDocumentDirection]);

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      applyDocumentDirection(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {}
    },
    [applyDocumentDirection]
  );

  const toggleLocale = useCallback(() => {
    setLocale(locale === "fr" ? "ar" : "fr");
  }, [locale, setLocale]);

  const t = useCallback(
    (key: TranslationKey | string, params?: Record<string, string | number>) => {
      return translate(key, params, locale);
    },
    [locale]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      dir: locale === "ar" ? "rtl" : "ltr",
      isRtl: locale === "ar",
      setLocale,
      toggleLocale,
      t,
    }),
    [locale, setLocale, toggleLocale, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: currentGlobalLocale,
      dir: currentGlobalLocale === "ar" ? "rtl" : "ltr",
      isRtl: currentGlobalLocale === "ar",
      setLocale: (loc) => {
        currentGlobalLocale = loc;
      },
      toggleLocale: () => {},
      t: (key, params) => translate(key, params, currentGlobalLocale),
    };
  }
  return ctx;
}

