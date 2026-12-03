"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { TrustedRadarMark } from "@/components/radar/trust/trusted-radar-mark";
import { DataConfidenceBadge } from "@/components/radar/trust/data-confidence-badge";
import { useI18n } from "@/components/radar/language-provider";
import { trackPlausibleEvent } from "@/lib/analytics/plausible-events";
import { typeMessageKey } from "@/lib/i18n";
import type { EditorPickCard } from "@/lib/radar/types";
import type { RadarType } from "@/lib/site";

export function EditorPickSpotlight({ pick }: { pick: EditorPickCard }) {
  const { t } = useI18n();

  const body = (
    <article className="rounded-3xl border border-signal/30 bg-gradient-to-br from-signal/10 via-white/[0.04] to-transparent p-6 md:p-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-signal">
        {t("home.v2.editorsPickKicker")}
      </p>
      <p className="mt-3 text-xs uppercase tracking-[0.14em] text-zinc-500">
        {pick.type ? t(typeMessageKey(String(pick.type))) : t("common.pick")}
      </p>
      <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-50 md:text-3xl">{pick.name}</h2>
      {pick.whyPicked ? (
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-zinc-300 md:text-base">{pick.whyPicked}</p>
      ) : null}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {pick.audience ? (
          <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3">
            <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{t("home.v2.audience")}</p>
            <p className="mt-1 text-sm text-zinc-300">{pick.audience}</p>
          </div>
        ) : null}
        {pick.recommendedAction ? (
          <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3">
            <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{t("home.v2.action")}</p>
            <p className="mt-1 text-sm text-zinc-300">{pick.recommendedAction}</p>
          </div>
        ) : null}
      </div>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <TrustedRadarMark item={{ ...pick, type: (pick.type ?? "repo") as RadarType }} size="md" showTrustMeta />
        {pick.keyMetric ? <p className="font-mono text-sm text-zinc-400">{pick.keyMetric}</p> : null}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <DataConfidenceBadge level={pick.dataConfidence} />
        {pick.trustLine ? (
          <span className="text-[10px] uppercase tracking-wider text-zinc-500">
            {t("home.v2.updated")}: {pick.trustLine}
          </span>
        ) : null}
      </div>
      {pick.href ? (
        <p className="mt-5 text-sm font-medium text-signal">{t("home.v2.viewAnalysis")} →</p>
      ) : null}
    </article>
  );

  if (!pick.href) return body;

  return (
    <LocaleLink
      href={pick.href}
      className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
      onClick={() => trackPlausibleEvent("editor_pick_click", { entity_type: String(pick.type ?? "unknown") })}
    >
      {body}
    </LocaleLink>
  );
}
