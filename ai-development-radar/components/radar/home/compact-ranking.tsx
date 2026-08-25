"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { RadarMark } from "@/components/radar/radar-mark";
import { SectionTitle } from "@/components/radar/item-table";
import { useI18n } from "@/components/radar/language-provider";
import { radarMessageKey } from "@/lib/i18n";
import type { RadarCatalogItem } from "@/lib/radar/types";
import { formatCompact, formatPct, formatUsd, itemPath } from "@/lib/site";

type RankingKind = "repos" | "skills" | "models";

const META: Record<RankingKind, { href: string; kicker: string; title: string }> = {
  repos: { href: "/repositories", kicker: "home.compactReposKicker", title: "home.reposTitle" },
  skills: { href: "/skills", kicker: "home.compactSkillsKicker", title: "home.skillsTitle" },
  models: { href: "/models", kicker: "home.compactModelsKicker", title: "home.modelsTitle" },
};

function itemMetric(kind: RankingKind, item: RadarCatalogItem, locale: "es" | "en") {
  if (kind === "repos") {
    return [
      `${formatCompact(item.stars, locale)}`,
      formatPct(item.stars_growth_percentage),
    ].join(" · ");
  }
  if (kind === "skills") {
    return [
      formatCompact(item.installs, locale),
      formatPct(item.installs_growth_percentage),
    ].join(" · ");
  }
  return [item.provider ?? "—", item.price_input != null ? formatUsd(item.price_input) : "—"].join(" · ");
}

export function CompactRanking({
  kind,
  items,
}: {
  kind: RankingKind;
  items: RadarCatalogItem[];
}) {
  const { t, locale } = useI18n();
  const meta = META[kind];

  return (
    <section>
      <SectionTitle kicker={t(meta.kicker)} title={t(meta.title)} href={meta.href} />
      {items.length ? (
        <ol className="space-y-2">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5"
            >
              <span className="w-5 shrink-0 font-mono text-xs text-zinc-500">{index + 1}</span>
              <div className="min-w-0 flex-1">
                {item.slug ? (
                  <LocaleLink
                    href={itemPath(item.type, item.slug)}
                    className="block truncate font-medium text-zinc-100 hover:text-signal"
                  >
                    {item.name}
                  </LocaleLink>
                ) : (
                  <p className="truncate text-zinc-100">{item.name}</p>
                )}
                <p className="mt-0.5 font-mono text-[11px] text-zinc-500">{itemMetric(kind, item, locale)}</p>
              </div>
              <RadarMark
                score={item.radar_score}
                label={t(radarMessageKey(item.radar_priority, item.radar_score))}
                size="xs"
              />
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-zinc-500">{t("common.empty")}</p>
      )}
    </section>
  );
}
