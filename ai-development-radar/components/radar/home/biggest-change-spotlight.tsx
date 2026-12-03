"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { DataConfidenceBadge } from "@/components/radar/trust/data-confidence-badge";
import { useI18n } from "@/components/radar/language-provider";
import { trackPlausibleEvent } from "@/lib/analytics/plausible-events";
import type { ChangeSpotlight } from "@/lib/radar/types";
import { typeMessageKey } from "@/lib/i18n";

export function BiggestChangeSpotlight({ change }: { change: ChangeSpotlight }) {
  const { t } = useI18n();
  const kindKey = `home.v2.changeKind.${change.changeKind}` as const;

  const body = (
    <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 md:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">
        {t("home.v2.biggestChangeKicker")}
      </p>
      <p className="mt-2 text-xs uppercase tracking-[0.14em] text-zinc-500">
        {t(typeMessageKey(change.entityType))} · {t(kindKey)}
      </p>
      <h3 className="mt-2 text-xl font-semibold text-zinc-50">{change.headline}</h3>
      <p className="mt-3 text-sm leading-relaxed text-zinc-400">{change.takeaway}</p>
      {change.metric ? (
        <p className="mt-3 font-mono text-sm text-emerald-400">{change.metric}</p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <DataConfidenceBadge level={change.dataConfidence} />
        {change.trustLine ? (
          <span className="text-[10px] uppercase tracking-wider text-zinc-500">
            {t("home.v2.updated")}: {change.trustLine}
          </span>
        ) : null}
      </div>
      {change.href ? <p className="mt-4 text-sm font-medium text-signal">{t("home.v2.exploreChange")} →</p> : null}
    </article>
  );

  if (!change.href) return body;

  return (
    <LocaleLink
      href={change.href}
      className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
      onClick={() =>
        trackPlausibleEvent("biggest_change_click", {
          change_kind: change.changeKind,
          entity_type: change.entityType,
        })
      }
    >
      {body}
    </LocaleLink>
  );
}
