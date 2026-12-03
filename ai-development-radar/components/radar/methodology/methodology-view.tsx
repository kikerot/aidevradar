"use client";

import { useEffect } from "react";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import { trackPlausibleEvent } from "@/lib/analytics/plausible-events";
import type { MethodologyContent } from "@/lib/methodology/content";
import { sumWeightRecord } from "@/lib/methodology/weights";

function WeightTable({ title, rows }: { title: string; rows: Array<{ label: string; value: number }> }) {
  const total = rows.reduce((acc, row) => acc + row.value, 0);
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-white/5">
              <td className="py-2 text-zinc-400">{row.label}</td>
              <td className="py-2 text-right font-mono text-zinc-200">{row.value}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-white/10">
            <td className="pt-2 text-xs uppercase tracking-wider text-zinc-500">Total</td>
            <td className="pt-2 text-right font-mono text-signal">{total}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export function MethodologyView({ content }: { content: MethodologyContent }) {
  const { t, locale } = useI18n();
  const { version, liveWeights } = content;
  const changelog = locale === "en" ? version.changelogEn : version.changelogEs;

  useEffect(() => {
    trackPlausibleEvent("methodology_view", { version: version.version });
  }, [version.version]);

  const toolRows = Object.entries(liveWeights.toolScore).map(([label, value]) => ({ label, value }));
  const catalogRows = Object.entries(liveWeights.catalogFamily.repoMcpLlmSkill).map(([label, value]) => ({
    label,
    value,
  }));
  const newsRows = Object.entries(liveWeights.newsImpact).map(([label, value]) => ({ label, value }));

  return (
    <article className="mx-auto max-w-4xl px-5 py-10">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-signal">{t("methodology.kicker")}</p>
      <h1 className="mt-2 text-3xl font-semibold text-zinc-50">{t("methodology.title")}</h1>
      <p className="mt-4 text-sm leading-relaxed text-zinc-400">{t("methodology.lead")}</p>

      <div className="mt-6 flex flex-wrap gap-3 text-xs text-zinc-500">
        <span className="rounded-full border border-white/10 px-3 py-1 font-mono">
          v{version.version}
        </span>
        <span>
          {t("methodology.effective")}: {version.effectiveAt.slice(0, 10)}
        </span>
      </div>

      {changelog ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-zinc-100">{t("methodology.changelogTitle")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">{changelog}</p>
        </section>
      ) : null}

      <section className="mt-10 space-y-4">
        <h2 className="text-lg font-semibold text-zinc-100">{t("methodology.weightsTitle")}</h2>
        <p className="text-sm text-zinc-400">{t("methodology.weightsLead")}</p>
        <WeightTable title={t("methodology.toolScore")} rows={toolRows} />
        <WeightTable title={t("methodology.catalogScore")} rows={catalogRows} />
        <WeightTable title={t("methodology.newsImpact")} rows={newsRows} />
        <p className="text-xs text-zinc-500">
          {t("methodology.newsBonus", { cap: liveWeights.newsCommunityBonusCap })}
        </p>
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm text-zinc-400">
          <p className="font-medium text-zinc-200">{t("methodology.youtubeTitle")}</p>
          <p className="mt-2">{t("methodology.youtubeLead")}</p>
          <p className="mt-2 font-mono text-xs text-zinc-500">
            impact={sumWeightRecord(liveWeights.youtubeImpact).toFixed(2)} · radar=
            {sumWeightRecord(liveWeights.youtubeRadar).toFixed(2)}
          </p>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-zinc-100">{t("methodology.signalsTitle")}</h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">{t("methodology.signalsLead")}</p>
        <LocaleLink
          href="/changes"
          className="mt-4 inline-flex text-sm font-medium text-signal hover:underline"
        >
          {t("methodology.changesLink")} →
        </LocaleLink>
      </section>
    </article>
  );
}
