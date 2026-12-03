"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { SectionTitle } from "@/components/radar/item-table";
import { DataConfidenceBadge } from "@/components/radar/trust/data-confidence-badge";
import { useI18n } from "@/components/radar/language-provider";
import { trackPlausibleEvent } from "@/lib/analytics/plausible-events";
import { typeMessageKey } from "@/lib/i18n";
import type { SignalCard } from "@/lib/radar/types";

export function TopSignals({ signals }: { signals: SignalCard[] }) {
  const { t } = useI18n();
  if (!signals.length) return null;

  return (
    <section className="mt-12">
      <SectionTitle kicker={t("home.v2.signalsKicker")} title={t("home.v2.signalsTitle")} href="/trending" />
      <ol className="mt-4 space-y-2">
        {signals.map((signal, index) => {
          const labelKey = `home.v2.signalType.${signal.signalType}` as const;
          const row = (
            <article className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 sm:flex-row sm:items-center">
              <span className="w-6 shrink-0 font-mono text-xs text-zinc-500">{index + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] uppercase tracking-[0.14em] text-signal">{t(labelKey)}</p>
                <p className="mt-0.5 text-xs text-zinc-500">{t(typeMessageKey(signal.entityType))}</p>
                <h3 className="mt-1 font-medium text-zinc-100">{signal.name}</h3>
                {signal.takeaway ? (
                  <p className="mt-1 line-clamp-2 text-sm text-zinc-500">{signal.takeaway}</p>
                ) : null}
              </div>
              <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                {signal.metric ? <p className="font-mono text-sm text-zinc-300">{signal.metric}</p> : null}
                <DataConfidenceBadge level={signal.dataConfidence} />
              </div>
            </article>
          );

          if (!signal.href) {
            return (
              <li key={signal.id}>{row}</li>
            );
          }

          return (
            <li key={signal.id}>
              <LocaleLink
                href={signal.href}
                className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
                onClick={() =>
                  trackPlausibleEvent("signal_click", {
                    signal_type: signal.signalType,
                    entity_type: signal.entityType,
                  })
                }
              >
                {row}
              </LocaleLink>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
