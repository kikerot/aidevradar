"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { SectionTitle } from "@/components/radar/item-table";
import { TryModelCta } from "@/components/radar/try-model-cta";
import { useI18n } from "@/components/radar/language-provider";
import { formatUsd, itemPath } from "@/lib/site";

export function PriceDropsView({ drops }: { drops: Record<string, unknown>[] }) {
  const { t } = useI18n();

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <SectionTitle kicker={t("pages.dropsKicker")} title={t("pages.dropsTitle")} as="h1" />
      {drops.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {drops.map((row) => {
            const slug = typeof row.slug === "string" ? row.slug : null;
            return (
              <li key={String(row.item_id)} className="rounded-2xl border border-outline-variant p-4">
                {slug ? (
                  <LocaleLink
                    href={itemPath("llm", slug)}
                    className="font-medium text-on-surface hover:text-signal"
                  >
                    {String(row.name)}
                  </LocaleLink>
                ) : (
                  <p className="font-medium text-on-surface">{String(row.name)}</p>
                )}
                <p className="mt-1 text-sm text-on-surface-variant">{String(row.provider ?? "")}</p>
                <p className="mt-3 font-mono text-sm text-on-surface-variant">
                  {t("pages.dropsInput")} {formatUsd(Number(row.previous_input_price))} →{" "}
                  {formatUsd(Number(row.price_input_per_million))}
                </p>
                <p className="font-mono text-sm text-on-surface-variant">
                  {t("pages.dropsOutput")} {formatUsd(Number(row.previous_output_price))} →{" "}
                  {formatUsd(Number(row.price_output_per_million))}
                </p>
                <p className="mt-2 text-success">
                  {t("pages.dropsInput")} {Number(row.input_price_change_percentage ?? 0)}% · {t("pages.dropsOutput")}{" "}
                  {Number(row.output_price_change_percentage ?? 0)}%
                </p>
                <TryModelCta url={typeof row.url === "string" ? row.url : null} compact />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-on-surface-variant">{t("pages.dropsEmpty")}</p>
      )}
    </main>
  );
}
