"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  createConsent,
  readStoredConsent,
  writeStoredConsent,
  type ConsentPreferences,
} from "@/lib/consent";

export type ConsentContextValue = {
  ready: boolean;
  preferences: ConsentPreferences | null;
  dialogOpen: boolean;
  openPreferences: () => void;
  closePreferences: () => void;
  acceptAll: () => void;
  rejectNonEssential: () => void;
  saveSelection: (analytics: boolean) => void;
};

const ConsentContext = createContext<ConsentContextValue | null>(null);

export function ConsentStateProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [preferences, setPreferences] = useState<ConsentPreferences | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const stored = readStoredConsent();
    setPreferences(stored);
    setDialogOpen(stored == null);
    setReady(true);
  }, []);

  const persist = useCallback((analytics: boolean) => {
    const next = createConsent(analytics);
    writeStoredConsent(next);
    setPreferences(next);
    setDialogOpen(false);
  }, []);

  const openPreferences = useCallback(() => setDialogOpen(true), []);
  const closePreferences = useCallback(() => {
    if (preferences != null) setDialogOpen(false);
  }, [preferences]);

  const acceptAll = useCallback(() => persist(true), [persist]);
  const rejectNonEssential = useCallback(() => persist(false), [persist]);
  const saveSelection = useCallback((analytics: boolean) => persist(analytics), [persist]);

  const value = useMemo(
    () => ({
      ready,
      preferences,
      dialogOpen,
      openPreferences,
      closePreferences,
      acceptAll,
      rejectNonEssential,
      saveSelection,
    }),
    [
      ready,
      preferences,
      dialogOpen,
      openPreferences,
      closePreferences,
      acceptAll,
      rejectNonEssential,
      saveSelection,
    ],
  );

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

export function useConsent() {
  const ctx = useContext(ConsentContext);
  if (!ctx) {
    throw new Error("useConsent debe usarse dentro de ConsentProvider");
  }
  return ctx;
}
