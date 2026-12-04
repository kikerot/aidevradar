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
    <div className="rounded border border-outline-variant bg-surface-container-low p-gutter-md">
      <h3 className="text-sm font-semibold text-on-surface">{title}</h3>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-outline-variant">
              <td className="py-2 text-on-surface-variant">{row.label}</td>
              <td className="py-2 text-right font-mono text-on-surface">{row.value}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-outline-variant">
            <td className="pt-2 text-xs uppercase tracking-wider text-on-surface-variant">Total</td>
            <td className="pt-2 text-right font-mono text-primary">{total}</td>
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

  return (
    <article className="mx-auto max-w-4xl px-5 py-10">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">{t("methodology.kicker")}</p>
      <h1 className="mt-2 text-3xl font-semibold text-on-surface">{t("methodology.title")}</h1>
      <p className="mt-4 text-sm leading-relaxed text-on-surface-variant">{t("methodology.lead")}</p>

      <div className="mt-6 flex flex-wrap gap-3 text-xs text-on-surface-variant">
        <span className="rounded border border-outline-variant px-3 py-1 font-mono">
          v{version.version}
        </span>
        <span>
          {t("methodology.effective")}: {version.effectiveAt.slice(0, 10)}
        </span>
      </div>

      {changelog ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-on-surface">{t("methodology.changelogTitle")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{changelog}</p>
        </section>
      ) : null}

      <section className="mt-10 space-y-4">
        <h2 className="text-lg font-semibold text-on-surface">{t("methodology.weightsTitle")}</h2>
        <p className="text-sm text-on-surface-variant">{t("methodology.weightsLead")}</p>
        <WeightTable title={t("methodology.toolScore")} rows={toolRows} />
        <WeightTable title={t("methodology.catalogScore")} rows={catalogRows} />
        <div className="rounded border border-outline-variant bg-surface-container-low p-gutter-md text-sm text-on-surface-variant">
          <p className="font-medium text-on-surface">{t("methodology.youtubeTitle")}</p>
          <p className="mt-2">{t("methodology.youtubeLead")}</p>
          <p className="mt-2 font-mono text-xs text-on-surface-variant">
            impact={sumWeightRecord(liveWeights.youtubeImpact).toFixed(2)} · radar=
            {sumWeightRecord(liveWeights.youtubeRadar).toFixed(2)}
          </p>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-on-surface">{t("methodology.signalsTitle")}</h2>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{t("methodology.signalsLead")}</p>
        <LocaleLink
          href="/changes"
          className="mt-4 inline-flex text-sm font-medium text-primary hover:underline"
        >
          {t("methodology.changesLink")} →
        </LocaleLink>
      </section>
    </article>
  );
}
