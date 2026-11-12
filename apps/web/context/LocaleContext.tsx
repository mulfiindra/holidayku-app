"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  Locale,
  translations,
  getTranslation,
  formatCurrency as formatCurrencyUtil,
  formatDate as formatDateUtil,
  TranslationDict,
} from "@/lib/i18n";

export interface LocaleContextType {
  locale: Locale;
  setLocale: (newLocale: Locale) => void;
  t: (path: string, fallback?: string) => string;
  dict: TranslationDict;
  formatCurrency: (amount: number | string) => string;
  formatDate: (
    dateInput: string | Date | null | undefined,
    options?: Intl.DateTimeFormatOptions
  ) => string;
}

const STORAGE_KEY = "holidayku_locale";

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // Deterministic SSR & initial hydration state (matches server and client exactly)
  const [locale, setLocaleState] = useState<Locale>("id");

  // Read saved client locale after mount to avoid server/client hydration mismatch
  useEffect(() => {
    try {
      const saved =
        (localStorage.getItem(STORAGE_KEY) as Locale) ||
        (localStorage.getItem("locale") as Locale);
      if (saved === "id" || saved === "en") {
        setLocaleState(saved);
        if (typeof document !== "undefined") {
          document.documentElement.lang = saved;
        }
      }
    } catch {
      // localStorage may fail
    }
  }, []);

  // Keep document html lang attribute in sync
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    try {
      localStorage.setItem(STORAGE_KEY, newLocale);
      localStorage.setItem("locale", newLocale);
      if (typeof document !== "undefined") {
        document.documentElement.lang = newLocale;
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const t = useCallback(
    (path: string, fallback?: string) => {
      return getTranslation(locale, path, fallback);
    },
    [locale]
  );

  const formatCurrency = useCallback(
    (amount: number | string) => {
      return formatCurrencyUtil(amount, locale);
    },
    [locale]
  );

  const formatDate = useCallback(
    (
      dateInput: string | Date | null | undefined,
      options?: Intl.DateTimeFormatOptions
    ) => {
      return formatDateUtil(dateInput, locale, options);
    },
    [locale]
  );

  const dict = useMemo(() => {
    return translations[locale] as unknown as TranslationDict;
  }, [locale]);

  const value = useMemo<LocaleContextType>(
    () => ({
      locale,
      setLocale,
      t,
      dict,
      formatCurrency,
      formatDate,
    }),
    [locale, setLocale, t, dict, formatCurrency, formatDate]
  );

  return (
    <LocaleContext.Provider value={value}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextType {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within a LocaleProvider");
  }
  return context;
}
