"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Cookie } from "lucide-react";
import { useConsent } from "@/components/radar/consent/consent-context";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export function CookieDialog() {
  const { t } = useI18n();
  const {
    dialogOpen,
    preferences,
    closePreferences,
    acceptAll,
    rejectNonEssential,
    saveSelection,
  } = useConsent();
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [analytics, setAnalytics] = useState(preferences?.analytics ?? false);

  useEffect(() => {
    if (dialogOpen) {
      setAnalytics(preferences?.analytics ?? false);
    }
  }, [dialogOpen, preferences?.analytics]);

  useEffect(() => {
    if (!dialogOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusables = () =>
      panelRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ?? [];

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && preferences != null) {
        event.preventDefault();
        closePreferences();
        return;
      }
      if (event.key !== "Tab") return;
      const nodes = [...focusables()];
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    const firstButton = panelRef.current?.querySelector<HTMLElement>("button");
    firstButton?.focus();

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previous?.focus?.();
    };
  }, [dialogOpen, preferences, closePreferences]);

  if (!dialogOpen) return null;

  const canDismiss = preferences != null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-4 sm:items-center">
      <div
        aria-hidden
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
        onClick={canDismiss ? closePreferences : undefined}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className={cn(
          "relative z-[81] w-full max-w-lg rounded-lg border border-outline-variant bg-surface-container-low p-5 shadow-2xl shadow-black/50",
          "ring-1 ring-signal/20",
        )}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-outline-variant/60 bg-surface-container text-signal">
            <Cookie className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-semibold tracking-tight text-on-surface">
              {t("consent.title")}
            </h2>
            <p id={descId} className="mt-2 text-sm leading-relaxed text-on-surface-variant">
              {t("consent.description")}{" "}
              <LocaleLink
                href="/privacy"
                className="text-on-surface underline-offset-2 transition hover:text-signal hover:underline"
              >
                {t("consent.privacyLink")}
              </LocaleLink>
              .
            </p>
          </div>
        </div>

        <ul className="mt-5 space-y-3">
          <li className="rounded-md border border-outline-variant/60 bg-surface-container-low px-3 py-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-on-surface">{t("consent.necessaryTitle")}</p>
                <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
                  {t("consent.necessaryBody")}
                </p>
              </div>
              <span className="shrink-0 rounded-sm border border-outline-variant/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                {t("consent.alwaysOn")}
              </span>
            </div>
          </li>
          <li className="rounded-md border border-outline-variant/60 bg-surface-container-low px-3 py-3">
            <label className="flex cursor-pointer items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-on-surface">{t("consent.analyticsTitle")}</p>
                <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
                  {t("consent.analyticsBody")}
                </p>
              </div>
              <Checkbox
                checked={analytics}
                onCheckedChange={(value) => setAnalytics(value === true)}
                aria-label={t("consent.analyticsTitle")}
                className="mt-0.5 border-zinc-500 data-[state=checked]:border-signal data-[state=checked]:bg-signal data-[state=checked]:text-zinc-950"
              />
            </label>
          </li>
        </ul>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={rejectNonEssential}
            className="inline-flex h-9 items-center justify-center rounded-md border border-outline-variant bg-transparent px-3 text-sm text-on-surface-variant transition hover:border-outline hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
          >
            {t("consent.reject")}
          </button>
          <button
            type="button"
            onClick={() => saveSelection(analytics)}
            className="inline-flex h-9 items-center justify-center rounded-md border border-outline-variant bg-surface-container px-3 text-sm text-on-surface transition hover:border-signal/40 hover:text-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
          >
            {t("consent.save")}
          </button>
          <button
            type="button"
            onClick={acceptAll}
            className="inline-flex h-9 items-center justify-center rounded-md bg-signal px-3 text-sm font-medium text-zinc-950 transition hover:bg-signal/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
          >
            {t("consent.acceptAll")}
          </button>
        </div>
      </div>
    </div>
  );
}
