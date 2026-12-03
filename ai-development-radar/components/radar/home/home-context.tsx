"use client";

import { useI18n } from "@/components/radar/language-provider";
import type { Locale } from "@/lib/i18n";

function formatEditionDate(date: string, locale: Locale) {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  return new Date(Date.UTC(year, month - 1, day, 12)).toLocaleDateString(locale === "en" ? "en-GB" : "es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function HomeContext({
  radarDate,
  variant = "legacy",
}: {
  radarDate: string | null;
  variant?: "legacy" | "v2";
}) {
  const { t, locale } = useI18n();
  const prefix = variant === "v2" ? "home.v2" : "home";
  return (
    <section>
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-signal">
        {t(`${prefix}.kicker`)}
        {radarDate ? ` · ${formatEditionDate(radarDate, locale)}` : null}
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-50 md:text-3xl lg:text-4xl">
        {t(`${prefix}.h1`)}
      </h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-400 md:text-base">{t(`${prefix}.lead`)}</p>
    </section>
  );
}
