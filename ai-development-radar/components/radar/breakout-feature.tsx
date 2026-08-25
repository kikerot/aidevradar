"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { RadarLevelIcon } from "@/components/radar/radar-level-icon";
import { RadarMark } from "@/components/radar/radar-mark";
import { useI18n } from "@/components/radar/language-provider";
import { radarMessageKey, typeMessageKey } from "@/lib/i18n";
import type { RadarCatalogItem } from "@/lib/radar/types";
import { formatCompact, formatPct, itemPath } from "@/lib/site";

export function BreakoutFeature({
  item,
  variant = "hero",
}: {
  item: RadarCatalogItem;
  variant?: "hero" | "card";
}) {
  const { t, locale } = useI18n();
  const href = item.slug ? itemPath(item.type, item.slug) : null;
  const why = item.why_it_matters || item.ai_summary || item.description;
  const growth =
    item.type === "skill" ? item.installs_growth_percentage : item.stars_growth_percentage;
  const gained = item.type === "skill" ? item.installs_gained : item.stars_gained;
  const meta = [
    growth != null ? `${formatPct(growth)} ${t("entity.growth").toLowerCase()}` : null,
    gained != null ? formatCompact(gained, locale) : item.stars != null ? `${formatCompact(item.stars, locale)} ${t("table.stars").toLowerCase()}` : null,
    item.developer_value_score != null
      ? `${t("scores.value")} ${Math.round(Number(item.developer_value_score))}`
      : null,
  ].filter(Boolean);

  const card = variant === "card";
  const body = card ? (
    <article className="flex h-full flex-col rounded-2xl border border-beam/40 bg-beam/[0.08] p-5">
      <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-beam-glow">
        <RadarLevelIcon score={item.radar_score} priority={item.radar_priority} size="xs" alt="" priorityLoad />
        {t("home.breakoutKicker")}
      </p>
      <p className="mt-3 text-xs uppercase tracking-[0.14em] text-zinc-500">{t(typeMessageKey(item.type))}</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight text-zinc-50">{item.name}</h2>
      {meta.length ? <p className="mt-2 font-mono text-xs text-zinc-400">{meta.join(" · ")}</p> : null}
      {why ? <p className="mt-3 flex-1 text-sm leading-relaxed text-zinc-400">{why}</p> : <div className="flex-1" />}
      <div className="mt-4">
        <RadarMark
          score={item.radar_score}
          label={t(radarMessageKey(item.radar_priority, item.radar_score))}
          size="sm"
        />
      </div>
      {href ? <p className="mt-3 text-sm font-medium text-beam-glow">{t("home.breakoutWhy")} →</p> : null}
    </article>
  ) : (
    <article className="rounded-3xl border border-beam/40 bg-beam/[0.12] p-6 shadow-beam md:p-8">
      <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-beam-glow">
        <RadarLevelIcon score={item.radar_score} priority={item.radar_priority} size="xs" alt="" priorityLoad />
        {t("home.breakoutKicker")}
      </p>
      <div className="mt-5 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.14em] text-zinc-500">{t(typeMessageKey(item.type))}</p>
          <h2 className="mt-1 text-3xl tracking-tight text-zinc-50 md:text-4xl">{item.name}</h2>
          {meta.length ? <p className="mt-3 font-mono text-sm text-zinc-400">{meta.join(" · ")}</p> : null}
          {why ? <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-400">{why}</p> : null}
          {href ? (
            <p className="mt-5 text-sm font-medium text-beam-glow">
              {t("home.breakoutWhy")} →
            </p>
          ) : null}
        </div>
        <RadarMark
          score={item.radar_score}
          label={t(radarMessageKey(item.radar_priority, item.radar_score))}
          size="lg"
          layout="stack"
          showRange
        />
      </div>
    </article>
  );

  if (!href) return body;
  return (
    <LocaleLink href={href} className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70">
      {body}
    </LocaleLink>
  );
}

export { pickBreakout } from "@/lib/radar/home-map";
