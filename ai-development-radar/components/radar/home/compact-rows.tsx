"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { SectionTitle } from "@/components/radar/item-table";
import { TrustedRadarMark } from "@/components/radar/trust/trusted-radar-mark";
import { ToolHomeRow } from "@/components/radar/tools/tool-row";
import { useI18n } from "@/components/radar/language-provider";
import type { CompactRow, RadarCatalogItem } from "@/lib/radar/types";
import type { RadarType } from "@/lib/site";

function CompactList({
  rows,
  kind,
}: {
  rows: CompactRow[];
  kind: "repos" | "skills" | "models";
}) {
  const { t } = useI18n();
  const meta = {
    repos: { href: "/repositories", kicker: "home.compactReposKicker", title: "home.reposTitle" },
    skills: { href: "/skills", kicker: "home.compactSkillsKicker", title: "home.skillsTitle" },
    models: { href: "/models", kicker: "home.compactModelsKicker", title: "home.modelsTitle" },
  }[kind];

  if (!rows.length) return null;

  return (
    <section>
      <SectionTitle kicker={t(meta.kicker)} title={t(meta.title)} href={meta.href} />
      <ol className="space-y-2">
        {rows.map((row, index) => (
          <li
            key={row.id}
            className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5"
          >
            <span className="w-5 shrink-0 font-mono text-xs text-zinc-500">{index + 1}</span>
            <div className="min-w-0 flex-1">
              {row.href ? (
                <LocaleLink href={row.href} className="block truncate font-medium text-zinc-100 hover:text-signal">
                  {row.name}
                </LocaleLink>
              ) : (
                <p className="truncate text-zinc-100">{row.name}</p>
              )}
              <p className="mt-0.5 font-mono text-[11px] text-zinc-500">{row.metric}</p>
            </div>
            <TrustedRadarMark
              item={{ type: row.entityType as RadarType, radar_score: row.radarScore, score_readiness: row.scoreReadiness }}
              size="xs"
            />
          </li>
        ))}
      </ol>
    </section>
  );
}

export function CompactRows({
  tools,
  compact,
}: {
  tools: RadarCatalogItem[];
  compact: {
    repos: CompactRow[];
    skills: CompactRow[];
    models: CompactRow[];
  };
}) {
  const { t } = useI18n();

  return (
    <div className="mt-12 space-y-10">
      {tools.length ? (
        <section>
          <SectionTitle kicker={t("home.topToolsKicker")} title={t("home.topToolsTitle")} href="/tools" />
          <ul className="space-y-2">
            {tools.map((item, index) => (
              <li key={item.id}>
                <ToolHomeRow item={item} rank={index + 1} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-3">
        <CompactList rows={compact.repos} kind="repos" />
        <CompactList rows={compact.skills} kind="skills" />
        <CompactList rows={compact.models} kind="models" />
      </div>
    </div>
  );
}
