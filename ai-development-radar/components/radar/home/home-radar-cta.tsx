"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";

export function HomeRadarCta({ href }: { href: string }) {
  const { t } = useI18n();
  return (
    <section className="mt-12 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">{t("home.dailyCtaKicker")}</p>
      <h2 className="mt-2 text-xl font-semibold text-zinc-50">{t("home.dailyCtaTitle")}</h2>
      <p className="mt-2 max-w-2xl text-sm text-zinc-400">{t("home.dailyCtaLead")}</p>
      <LocaleLink
        href={href}
        className="mt-4 inline-flex rounded-full bg-signal px-4 py-2 text-sm font-semibold text-ink hover:bg-signal/90"
      >
        {t("home.dailyCtaButton")}
      </LocaleLink>
    </section>
  );
}
