"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { SectionHeader } from "@/components/radar/section-header";
import { EmptyRadarSection } from "@/components/radar/empty-radar-section";
import { useI18n } from "@/components/radar/language-provider";
import { formatRadarDate } from "@/lib/radar/utils";

export function RadarArchiveView({
  editions,
}: {
  editions: Array<{
    radar_date: string;
    title: string | null;
    daily_summary: string | null;
  }>;
}) {
  const { t, locale } = useI18n();

  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <SectionHeader kicker={t("daily.archiveKicker")} title={t("daily.archiveTitle")} />
      <p className="max-w-2xl text-lg text-on-surface-variant">{t("daily.archiveLead")}</p>
      <LocaleLink
        href="/hemeroteca"
        className="mt-5 inline-flex items-center gap-2 rounded-full border border-signal/40 bg-signal/10 px-4 py-2 text-sm font-semibold text-signal transition hover:bg-signal/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
      >
        {t("hemeroteca.title")} →
      </LocaleLink>
      {editions.length ? (
        <ol className="mt-10 space-y-3">
          {editions.map((edition) => (
            <li key={edition.radar_date}>
              <LocaleLink
                href={`/radar/${edition.radar_date}`}
                className="block rounded-2xl border border-outline-variant p-5 transition hover:border-signal/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
              >
                <p className="font-mono text-xs text-on-surface-variant">{formatRadarDate(edition.radar_date, locale)}</p>
                <h2 className="mt-1 text-lg font-medium text-on-surface">
                  {edition.title || t("daily.brand")}
                </h2>
                {edition.daily_summary ? (
                  <p className="mt-2 line-clamp-2 text-sm text-on-surface-variant">{edition.daily_summary}</p>
                ) : null}
              </LocaleLink>
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-8">
          <EmptyRadarSection message={t("daily.archiveEmpty")} />
        </div>
      )}
    </main>
  );
}
