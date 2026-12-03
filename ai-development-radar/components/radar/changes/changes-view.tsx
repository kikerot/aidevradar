"use client";

import { useEffect } from "react";
import { LocaleLink } from "@/components/radar/locale-link";
import { DataConfidenceBadge } from "@/components/radar/trust/data-confidence-badge";
import { useI18n } from "@/components/radar/language-provider";
import { trackPlausibleEvent } from "@/lib/analytics/plausible-events";
import { signalPolarity } from "@/lib/radar/signals/taxonomy";
import type { SignalEvent, SignalEventsResult } from "@/lib/radar/signals/queries";
import { ALL_SIGNAL_TYPES } from "@/lib/radar/signals/taxonomy";
import { formatPct } from "@/lib/site";
import { typeMessageKey } from "@/lib/i18n";

const ENTITY_TYPES = ["repo", "skill", "mcp", "llm", "tool", "news", "video"] as const;

function SignalEventRow({ event }: { event: SignalEvent }) {
  const { t } = useI18n();
  const polarity = signalPolarity(event.signalType);
  const typeKey = `signals.type.${event.signalType}` as const;
  const metric =
    event.magnitude != null && Math.abs(event.magnitude) >= 0.5
      ? formatPct(event.magnitude)
      : event.magnitude != null
        ? String(event.magnitude)
        : null;

  const row = (
    <article className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p
            className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${
              polarity === "positive" ? "text-emerald-400" : "text-amber-400"
            }`}
          >
            {t(typeKey)}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">{t(typeMessageKey(event.entityType))}</p>
          <h3 className="mt-1 font-medium text-zinc-100">{event.title}</h3>
          {event.summary ? (
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">{event.summary}</p>
          ) : null}
          <p className="mt-2 text-[10px] uppercase tracking-wider text-zinc-600">
            {t("changes.detected")}: {event.detectedAt.slice(0, 16).replace("T", " ")}
            {event.verified ? ` · ${t("changes.verified")}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {metric ? <p className="font-mono text-sm text-zinc-200">{metric}</p> : null}
          <DataConfidenceBadge level={event.verified ? "high" : "medium"} />
        </div>
      </div>
    </article>
  );

  if (!event.href) return row;

  return (
    <LocaleLink
      href={event.href}
      className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
    >
      {row}
    </LocaleLink>
  );
}

export function ChangesView({
  result,
  query,
}: {
  result: SignalEventsResult;
  query: { since?: string; until?: string; type?: string; entity?: string; page: number };
}) {
  const { t } = useI18n();

  useEffect(() => {
    trackPlausibleEvent("changes_view", {
      page: query.page,
      total: result.total,
      stale: result.stale,
    });
  }, [query.page, result.total, result.stale]);

  const buildHref = (patch: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    const merged = { ...query, ...patch };
    if (merged.since) params.set("since", merged.since);
    if (merged.until) params.set("until", merged.until);
    if (merged.type && merged.type !== "all") params.set("type", String(merged.type));
    if (merged.entity && merged.entity !== "all") params.set("entity", String(merged.entity));
    if (merged.page && merged.page > 1) params.set("page", String(merged.page));
    const qs = params.toString();
    return qs ? `/changes?${qs}` : "/changes";
  };

  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  return (
    <article className="mx-auto max-w-4xl px-5 py-10">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-signal">{t("changes.kicker")}</p>
      <h1 className="mt-2 text-3xl font-semibold text-zinc-50">{t("changes.title")}</h1>
      <p className="mt-4 text-sm leading-relaxed text-zinc-400">{t("changes.lead")}</p>

      {result.stale ? (
        <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
          {t("changes.staleWarning")}
        </p>
      ) : null}

      <form className="mt-8 grid gap-4 sm:grid-cols-2" method="get">
        <label className="block text-xs text-zinc-500">
          {t("changes.filterType")}
          <select
            name="type"
            defaultValue={query.type ?? "all"}
            className="mt-1 w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-zinc-100"
          >
            <option value="all">{t("changes.allTypes")}</option>
            {ALL_SIGNAL_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`signals.type.${type}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs text-zinc-500">
          {t("changes.filterEntity")}
          <select
            name="entity"
            defaultValue={query.entity ?? "all"}
            className="mt-1 w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-zinc-100"
          >
            <option value="all">{t("changes.allEntities")}</option>
            {ENTITY_TYPES.map((entity) => (
              <option key={entity} value={entity}>
                {t(typeMessageKey(entity))}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="sm:col-span-2 w-fit rounded-lg border border-signal/40 bg-signal/10 px-4 py-2 text-sm font-medium text-signal"
        >
          {t("changes.applyFilters")}
        </button>
      </form>

      {result.events.length === 0 ? (
        <p className="mt-10 text-sm text-zinc-500">{t("changes.empty")}</p>
      ) : (
        <ol className="mt-8 space-y-3">
          {result.events.map((event) => (
            <li key={event.id}>
              <SignalEventRow event={event} />
            </li>
          ))}
        </ol>
      )}

      {totalPages > 1 ? (
        <nav className="mt-8 flex items-center justify-between text-sm text-zinc-400" aria-label="Pagination">
          {query.page > 1 ? (
            <LocaleLink href={buildHref({ page: query.page - 1 })} className="text-signal hover:underline">
              ← {t("changes.prev")}
            </LocaleLink>
          ) : (
            <span />
          )}
          <span>
            {t("changes.pageOf", { page: query.page, total: totalPages })}
          </span>
          {query.page < totalPages ? (
            <LocaleLink href={buildHref({ page: query.page + 1 })} className="text-signal hover:underline">
              {t("changes.next")} →
            </LocaleLink>
          ) : (
            <span />
          )}
        </nav>
      ) : null}

      <p className="mt-10 text-sm text-zinc-500">
        <LocaleLink href="/methodology" className="text-signal hover:underline">
          {t("changes.methodologyLink")}
        </LocaleLink>
      </p>
    </article>
  );
}
