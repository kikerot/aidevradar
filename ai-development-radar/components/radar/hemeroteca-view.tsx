"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ItemLink } from "@/components/radar/item-link";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import type { DailyRadarEdition } from "@/lib/radar/types";
import { formatRadarDate } from "@/lib/radar/utils";
import { cn } from "@/lib/utils";

type ArchiveEntry = {
  radar_date: string;
  title: string | null;
};

function monthKey(date: string) {
  return date.slice(0, 7);
}

function shiftMonth(key: string, delta: number) {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthCells(key: string) {
  const [year, month] = key.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: Array<string | null> = Array.from({ length: offset }, () => null);
  for (let day = 1; day <= days; day += 1) {
    cells.push(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function HemerotecaView({
  editions,
  selected,
}: {
  editions: ArchiveEntry[];
  selected: DailyRadarEdition | null;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const available = new Set(editions.map((edition) => edition.radar_date));
  const latest = editions[0]?.radar_date ?? null;
  const today = new Date().toISOString().slice(0, 10);
  const initialMonth = monthKey(selected?.radar_date ?? latest ?? today);
  const [cursor, setCursor] = useState(initialMonth);

  useEffect(() => {
    setCursor(monthKey(selected?.radar_date ?? latest ?? today));
  }, [selected?.radar_date, latest, today]);

  const [year, month] = cursor.split("-").map(Number);
  const monthLabel = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-ES", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
  const monthTitle = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);

  const weekdays =
    locale === "en"
      ? ["M", "T", "W", "T", "F", "S", "S"]
      : ["L", "M", "X", "J", "V", "S", "D"];

  function pick(date: string) {
    setCursor(monthKey(date));
    router.push(`${pathname}?fecha=${date}`, { scroll: false });
  }

  const counts = selected
    ? [
        { label: t("daily.countRepos"), value: selected.counts.repos },
        { label: t("daily.countSkills"), value: selected.counts.skills },
        { label: t("daily.countMcps"), value: selected.counts.mcps },
        { label: t("daily.countModels"), value: selected.counts.llms },
        { label: t("daily.countVideos"), value: selected.counts.videos },
        { label: t("daily.countTools"), value: selected.counts.tools },
      ].filter((item) => item.value > 0)
    : [];

  const sections = selected
    ? [
        { key: "types.repo", type: "repo", items: selected.repos },
        { key: "types.skill", type: "skill", items: selected.skills },
        { key: "types.mcp", type: "mcp", items: selected.mcps },
        { key: "types.llm", type: "llm", items: selected.llms },
        { key: "types.video", type: "video", items: selected.videos },
        { key: "types.tool", type: "tool", items: selected.tools },
      ].filter((section) => section.items.length > 0)
    : [];

  const picks = selected?.try_this_week?.slice(0, 3) ?? [];

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <header>
        <p className="font-mono text-mono-sm uppercase tracking-[0.18em] text-signal">
          {t("hemeroteca.kicker")}
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-on-surface md:text-5xl">
          {t("hemeroteca.title")}
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-on-surface-variant">{t("hemeroteca.lead")}</p>
      </header>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-outline-variant p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-on-surface-variant">
              {t("hemeroteca.pickDate")}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCursor(shiftMonth(cursor, -1))}
                className="inline-flex size-8 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
                aria-label={t("hemeroteca.prevMonth")}
              >
                <ChevronLeft className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setCursor(shiftMonth(cursor, 1))}
                className="inline-flex size-8 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
                aria-label={t("hemeroteca.nextMonth")}
              >
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </div>
          </div>

          <p className="mt-4 text-lg font-medium text-on-surface">{monthTitle}</p>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center">
            {weekdays.map((day, index) => (
              <span key={`${day}-${index}`} className="py-1 font-mono text-[11px] uppercase text-on-surface-variant">
                {day}
              </span>
            ))}
            {monthCells(cursor).map((date, index) => {
              if (!date) return <span key={`empty-${index}`} />;
              const hasEdition = available.has(date);
              const isSelected = selected?.radar_date === date;
              const isToday = date === today;
              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => pick(date)}
                  aria-label={formatRadarDate(date, locale)}
                  aria-current={isSelected ? "date" : undefined}
                  className={cn(
                    "relative flex h-10 items-center justify-center rounded font-mono text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70",
                    hasEdition
                      ? "bg-surface-container-low text-on-surface hover:bg-surface-container-high"
                      : "text-on-surface-variant/50 hover:bg-surface-container-low",
                    isSelected && "bg-signal/15 font-semibold text-signal ring-1 ring-signal hover:bg-signal/20",
                    isToday && !isSelected && "ring-1 ring-signal/50",
                  )}
                >
                  {Number(date.slice(-2))}
                  {hasEdition && !isSelected ? (
                    <span className="absolute bottom-1 size-1 rounded-full bg-signal" aria-hidden />
                  ) : null}
                </button>
              );
            })}
          </div>

          <p className="mt-4 flex items-center gap-2 text-xs text-on-surface-variant">
            <span className="inline-block size-1.5 rounded-full bg-signal" aria-hidden />
            {t("hemeroteca.available")}
          </p>

          <LocaleLink
            href="/radar"
            className="mt-5 inline-block text-sm text-on-surface-variant underline-offset-4 hover:text-signal hover:underline"
          >
            {t("hemeroteca.legacy")}
          </LocaleLink>
        </section>

        <section className="rounded-2xl border border-outline-variant p-5 md:p-7">
          {selected ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-on-surface-variant">
                    {formatRadarDate(selected.radar_date, locale)}
                    {selected.radar_date === latest ? ` · ${t("hemeroteca.latest")}` : ""}
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-semibold text-on-surface md:text-3xl">
                    {selected.title || t("home.h1")}
                  </h2>
                </div>
                <LocaleLink
                  href={`/radar/${selected.radar_date}`}
                  className="inline-flex items-center gap-2 rounded-full border border-signal/40 bg-signal/10 px-4 py-2 text-sm font-semibold text-signal transition hover:bg-signal/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
                >
                  {t("hemeroteca.openEdition")} →
                </LocaleLink>
              </div>

              {selected.daily_summary ? (
                <p className="mt-4 max-w-3xl leading-relaxed text-on-surface-variant">{selected.daily_summary}</p>
              ) : null}

              {counts.length ? (
                <div className="mt-5 flex flex-wrap gap-2">
                  {counts.map((item) => (
                    <span
                      key={item.label}
                      className="rounded-full border border-outline-variant px-3 py-1 text-xs text-on-surface-variant"
                    >
                      <span className="font-mono text-on-surface">{item.value}</span> {item.label}
                    </span>
                  ))}
                </div>
              ) : null}

              {picks.length ? (
                <div className="mt-7">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                    {t("daily.worthTitle")}
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {picks.map((item) => (
                      <li key={`${item.type}-${item.name}`} className="text-sm">
                        <ItemLink name={item.name} type={item.type} slug={item.slug} href={item.url} />
                        {item.reason || item.summary ? (
                          <span className="text-on-surface-variant"> — {item.reason || item.summary}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                {sections.map((section) => (
                  <div key={section.key}>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-on-surface-variant">
                      {t(section.key)}
                    </h3>
                    <ul className="mt-2 space-y-1.5">
                      {section.items.slice(0, 5).map((item) => (
                        <li key={`${section.type}-${item.id ?? item.name}`} className="truncate text-sm">
                          <ItemLink name={item.name} type={section.type} slug={item.slug} href={item.url} />
                        </li>
                      ))}
                      {section.items.length > 5 ? (
                        <li className="text-xs text-on-surface-variant">+{section.items.length - 5}</li>
                      ) : null}
                    </ul>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center text-center">
              <p className="text-lg font-medium text-on-surface">{t("hemeroteca.noEdition")}</p>
              <p className="mt-2 max-w-sm text-sm text-on-surface-variant">{t("hemeroteca.pickDate")}</p>
            </div>
          )}
        </section>
      </div>

      {!editions.length ? <p className="mt-8 text-sm text-on-surface-variant">{t("hemeroteca.empty")}</p> : null}
    </main>
  );
}
