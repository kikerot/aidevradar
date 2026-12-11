"use client";

import { RadarLevelIcon } from "@/components/radar/radar-level-icon";
import { useI18n } from "@/components/radar/language-provider";
import {
  RADAR_LEVELS,
  RADAR_LEVEL_HINT_KEY,
  RADAR_LEVEL_MESSAGE_KEY,
} from "@/lib/radar/levels";

export function RadarLevelLegend() {
  const { t } = useI18n();

  return (
    <section
      className="mt-4 rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-4 md:px-5"
      aria-labelledby="radar-legend-title"
    >
      <h3 id="radar-legend-title" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-on-surface-variant">
        {t("legend.title")}
      </h3>
      <p className="mt-1 text-xs text-on-surface-variant">{t("legend.lead")}</p>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {RADAR_LEVELS.map((level) => {
          const label = t(RADAR_LEVEL_MESSAGE_KEY[level]);
          return (
            <li key={level} className="flex items-start gap-3">
              <RadarLevelIcon priority={level} size="sm" alt={label} />
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-on-surface">{label}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">{t(RADAR_LEVEL_HINT_KEY[level])}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
