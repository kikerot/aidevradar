"use client";

import { useEffect } from "react";
import Script from "next/script";
import { useConsent } from "@/components/radar/consent/consent-context";
import { getPlausibleDomain } from "@/lib/consent";

declare global {
  interface Window {
    plausible?: ((event: string, options?: { callback?: () => void }) => void) & {
      q?: unknown[];
    };
  }
}

export function PlausibleBeacon() {
  const { preferences } = useConsent();
  const domain = getPlausibleDomain();
  const enabled = Boolean(preferences?.analytics && domain);

  useEffect(() => {
    if (enabled) return;
    if (typeof window === "undefined") return;
    window.plausible = function noop() {
      /* analytics declined or unset */
    };
  }, [enabled]);

  if (!enabled || !domain) return null;

  return (
    <Script
      defer
      data-domain={domain}
      src="https://plausible.io/js/script.js"
      strategy="afterInteractive"
    />
  );
}
