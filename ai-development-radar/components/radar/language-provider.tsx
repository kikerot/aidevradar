"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import {
  getMessages,
  persistLocale,
  splitLocalePath,
  translate,
  type Locale,
  type Messages,
} from "@/lib/i18n";

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  messages: Messages;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({
  children,
  initialLocale,
}: {
  children: React.ReactNode;
  initialLocale: Locale;
}) {
  const pathname = usePathname() || "/";
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const fromWindow = splitLocalePath(window.location.pathname).locale;
    const fromPath = splitLocalePath(pathname).locale;
    const next = fromWindow || fromPath || initialLocale;
    setLocaleState(next);
    persistLocale(next);
  }, [pathname, initialLocale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    persistLocale(next);
  }, []);

  const dict = useMemo(() => getMessages(locale), [locale]);
  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(dict, key, vars),
    [dict],
  );

  const value = useMemo(
    () => ({ locale, setLocale, messages: dict, t }),
    [locale, setLocale, dict, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n debe usarse dentro de LanguageProvider");
  }
  return ctx;
}
