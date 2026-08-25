"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { RadarMark } from "@/components/radar/radar-mark";
import { useI18n } from "@/components/radar/language-provider";
import { radarMessageKey, typeMessageKey } from "@/lib/i18n";
import type { EditorPick } from "@/lib/radar/types";
import { formatCompact, formatPct } from "@/lib/site";

export function EditorsPickCard({ pick }: { pick: EditorPick }) {
  const { t, locale } = useI18n();
  const why = pick.reason || pick.summary;
  const metric =
    pick.growth_percentage != null
      ? formatPct(pick.growth_percentage)
      : pick.stars != null
        ? `${formatCompact(pick.stars, locale)} ${t("table.stars").toLowerCase()}`
        : null;
  const body = (
    <article className="flex h-full flex-col rounded-2xl border border-signal/25 bg-white/[0.03] p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">{t("home.editorsPick")}</p>
      <p className="mt-3 text-xs uppercase tracking-[0.14em] text-zinc-500">
        {pick.type ? t(typeMessageKey(String(pick.type))) : t("common.pick")}
      </p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight text-zinc-50">{pick.name}</h2>
      {why ? <p className="mt-3 flex-1 text-sm leading-relaxed text-zinc-400">{why}</p> : <div className="flex-1" />}
      <div className="mt-4 flex items-end justify-between gap-3">
        <RadarMark
          score={pick.radar_score}
          label={t(radarMessageKey(pick.radar_priority ?? pick.recommendation, pick.radar_score))}
          size="sm"
        />
        {metric ? <p className="font-mono text-xs text-zinc-400">{metric}</p> : null}
      </div>
      {pick.href ? <p className="mt-3 text-sm font-medium text-signal">{t("tools.analysis")} →</p> : null}
    </article>
  );

  if (!pick.href) return body;
  return (
    <LocaleLink href={pick.href} className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70">
      {body}
    </LocaleLink>
  );
}
