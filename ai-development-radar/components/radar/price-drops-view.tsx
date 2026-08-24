"use client";

import { SectionTitle } from "@/components/radar/item-table";
import { useI18n } from "@/components/radar/language-provider";
import { formatUsd } from "@/lib/site";

export function PriceDropsView({ drops }: { drops: Record<string, unknown>[] }) {
  const { t } = useI18n();

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <SectionTitle kicker={t("pages.dropsKicker")} title={t("pages.dropsTitle")} as="h1" />
      {drops.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {drops.map((row) => (
            <li key={String(row.item_id)} className="rounded-2xl border border-white/10 p-4">
              <p className="font-medium text-zinc-100">{String(row.name)}</p>
              <p className="mt-1 text-sm text-zinc-500">{String(row.provider ?? "")}</p>
              <p className="mt-3 font-mono text-sm text-zinc-300">
                {t("pages.dropsInput")} {formatUsd(Number(row.previous_input_price))} →{" "}
                {formatUsd(Number(row.price_input_per_million))}
              </p>
              <p className="font-mono text-sm text-zinc-300">
                {t("pages.dropsOutput")} {formatUsd(Number(row.previous_output_price))} →{" "}
                {formatUsd(Number(row.price_output_per_million))}
              </p>
              <p className="mt-2 text-emerald-400">
                {t("pages.dropsInput")} {Number(row.input_price_change_percentage ?? 0)}% · {t("pages.dropsOutput")}{" "}
                {Number(row.output_price_change_percentage ?? 0)}%
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-500">{t("pages.dropsEmpty")}</p>
      )}
    </main>
  );
}
