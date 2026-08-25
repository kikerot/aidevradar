"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import type { BiggestPriceDrop } from "@/lib/radar/types";
import { formatUsd } from "@/lib/site";

export function BiggestPriceDropCard({ drop }: { drop: BiggestPriceDrop }) {
  const { t } = useI18n();
  const dimension =
    drop.dimension === "input"
      ? t("home.dropInput")
      : drop.dimension === "output"
        ? t("home.dropOutput")
        : drop.dimension;
  const body = (
    <article className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">{t("home.biggestDrop")}</p>
      <h2 className="mt-3 text-xl font-semibold tracking-tight text-zinc-50">{drop.name}</h2>
      {dimension ? <p className="mt-1 text-xs uppercase tracking-[0.14em] text-zinc-500">{dimension}</p> : null}
      <p className="mt-4 font-mono text-sm text-zinc-300">
        <s className="text-zinc-500">{formatUsd(drop.previous)}</s>
        <span className="mx-2 text-zinc-600">→</span>
        {formatUsd(drop.current)}
      </p>
      <p className="mt-2 text-emerald-400">↓ {Math.abs(drop.percentage).toFixed(Math.abs(drop.percentage) >= 10 ? 0 : 1)}%</p>
      <p className="mt-auto pt-4 font-mono text-xs text-zinc-500">{drop.effectiveDate}</p>
      {drop.href ? <p className="mt-2 text-sm font-medium text-signal">{t("home.dropDetails")} →</p> : null}
    </article>
  );

  if (!drop.href) return body;
  return (
    <LocaleLink href={drop.href} className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70">
      {body}
    </LocaleLink>
  );
}
