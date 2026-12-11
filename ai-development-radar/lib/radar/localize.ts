import type { Locale } from "@/lib/i18n";
import type { DailyRadarEdition, RadarItemBase } from "@/lib/radar/types";

function pick(es: string | null | undefined, en: string | null | undefined): string | null | undefined {
  const eng = en?.trim();
  return eng || es;
}

function localizeItem<T extends RadarItemBase>(item: T): T {
  return {
    ...item,
    description: pick(item.description, item.description_en),
    summary: pick(item.summary, item.summary_en),
    why_it_matters: pick(item.why_it_matters, item.why_it_matters_en),
    selection_reason: pick(item.selection_reason, item.selection_reason_en),
  };
}

/**
 * The daily edition is authored in Spanish with optional *_en translations
 * backfilled by the translate step. On the English locale surface the *_en
 * variants and fall back to the Spanish base when a translation is missing.
 * The Spanish locale returns the edition unchanged.
 */
export function localizeEdition(edition: DailyRadarEdition, locale: Locale): DailyRadarEdition {
  if (locale !== "en") return edition;

  return {
    ...edition,
    repos: edition.repos.map(localizeItem),
    skills: edition.skills.map(localizeItem),
    mcps: edition.mcps.map(localizeItem),
    llms: edition.llms.map(localizeItem),
    videos: edition.videos.map(localizeItem),
    tools: edition.tools.map(localizeItem),
    price_changes: edition.price_changes.map((p) => ({
      ...p,
      why_it_matters: pick(p.why_it_matters, p.why_it_matters_en),
    })),
    try_this_week: edition.try_this_week.map((r) => ({
      ...r,
      reason: pick(r.reason, r.reason_en),
      summary: pick(r.summary, r.summary_en),
      recommended_action: pick(r.recommended_action, r.recommended_action_en),
    })),
  };
}
