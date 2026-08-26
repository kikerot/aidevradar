"use client";

import type { ReactNode } from "react";
import { ConsentStateProvider } from "@/components/radar/consent/consent-context";
import { CookieDialog } from "@/components/radar/consent/cookie-dialog";
import { CookieSettingsButton } from "@/components/radar/consent/cookie-settings-button";
import { PlausibleBeacon } from "@/components/radar/consent/plausible-beacon";
import { useConsent } from "@/components/radar/consent/consent-context";

function ConsentChrome() {
  const { ready, preferences } = useConsent();
  if (!ready) return null;
  return (
    <>
      <CookieDialog />
      {preferences != null ? <CookieSettingsButton /> : null}
      <PlausibleBeacon />
    </>
  );
}

export function ConsentProvider({ children }: { children: ReactNode }) {
  return (
    <ConsentStateProvider>
      {children}
      <ConsentChrome />
    </ConsentStateProvider>
  );
}

export { useConsent } from "@/components/radar/consent/consent-context";
