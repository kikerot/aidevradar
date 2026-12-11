"use client";

import { ItemLink } from "@/components/radar/item-link";
import { useI18n } from "@/components/radar/language-provider";
import type { ToolRelationRow } from "@/lib/radar/types";
import { relationTypeMessageKey } from "@/lib/tools/display";

export function ToolRelations({ relations }: { relations: ToolRelationRow[] }) {
  const { t } = useI18n();
  if (!relations.length) return null;

  const alternatives = relations.filter((row) => row.relation_type === "alternative");
  const related = relations.filter((row) => row.relation_type !== "alternative");
  const relatedGroups = new Map<string, ToolRelationRow[]>();
  for (const row of related) {
    const list = relatedGroups.get(row.relation_type) ?? [];
    list.push(row);
    relatedGroups.set(row.relation_type, list);
  }

  return (
    <div className="mt-10 space-y-10">
      {alternatives.length ? (
        <section>
          <h2 className="text-lg font-semibold text-on-surface">{t("tools.alternatives")}</h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {alternatives.map((row) => (
              <li key={row.item.id} className="rounded-2xl border border-outline-variant p-4">
                <ItemLink name={row.item.name} type={row.item.type} slug={row.item.slug} href={row.item.url} />
                <p className="mt-2 text-sm text-on-surface-variant">
                  Radar {row.item.radar_score == null ? "—" : Math.round(Number(row.item.radar_score))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {[...relatedGroups.entries()].map(([type, rows]) => (
        <section key={type}>
          <h2 className="text-lg font-semibold text-on-surface">{t(relationTypeMessageKey(type))}</h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {rows.map((row) => (
              <li key={`${type}-${row.item.id}`} className="rounded-2xl border border-outline-variant p-4">
                <ItemLink name={row.item.name} type={row.item.type} slug={row.item.slug} href={row.item.url} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
