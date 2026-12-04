"use client";

import { Cookie } from "lucide-react";
import { useConsent } from "@/components/radar/consent/consent-context";
import { useI18n } from "@/components/radar/language-provider";

export function CookieSettingsButton() {
  const { t } = useI18n();
  const { openPreferences, dialogOpen } = useConsent();

  if (dialogOpen) return null;

  return (
    <button
      type="button"
      onClick={openPreferences}
      aria-label={t("consent.openSettings")}
      title={t("consent.openSettings")}
      className="fixed bottom-4 left-4 z-[70] inline-flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant bg-surface/90 text-on-surface-variant shadow-lg shadow-black/40 backdrop-blur transition hover:border-signal/50 hover:text-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70 sm:bottom-5 sm:left-5"
    >
      <Cookie className="h-4 w-4" aria-hidden />
    </button>
  );
}
