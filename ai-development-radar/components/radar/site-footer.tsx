"use client";

import { BrandLogo } from "@/components/radar/brand-logo";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import { BRAND_DOMAIN, BRAND_EMAIL, BRAND_NAME } from "@/lib/brand";

const TODAY = [
  { href: "/radar", key: "nav.radar" },
  { href: "/new", key: "nav.nuevo" },
  { href: "/trending", key: "nav.trending" },
  { href: "/rising", key: "footer.linkRising" },
  { href: "/price-drops", key: "nav.drops" },
] as const;

const CATALOG = [
  { href: "/repositories", key: "nav.repos" },
  { href: "/skills", key: "nav.skills" },
  { href: "/mcp", key: "nav.mcp" },
  { href: "/models", key: "nav.models" },
  { href: "/tools", key: "nav.tools" },
  { href: "/videos", key: "nav.videos" },
] as const;

const LEGAL = [
  { href: "/legal", key: "footer.linkLegal" },
  { href: "/privacy", key: "footer.linkPrivacy" },
] as const;

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: ReadonlyArray<{ href: string; key: string }>;
}) {
  const { t } = useI18n();
  return (
    <nav aria-label={title}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-signal">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((item) => (
          <li key={item.href}>
            <LocaleLink
              href={item.href}
              className="text-sm text-zinc-400 transition hover:text-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
            >
              {t(item.key)}
            </LocaleLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  const { t } = useI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-signal/55 to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-signal/[0.06] to-transparent"
      />

      <div className="relative mx-auto max-w-6xl px-5 py-12 md:py-16">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 lg:grid-cols-12 lg:gap-x-10">
          <div className="col-span-2 flex max-w-md flex-col sm:col-span-3 lg:col-span-5">
            <LocaleLink
              href="/"
              className="w-fit opacity-90 transition hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
            >
              <BrandLogo className="h-7 md:h-8" />
            </LocaleLink>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">{t("footer.tagline")}</p>
            <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-signal">
              {t("footer.colContact")}
            </p>
            <p className="mt-3 text-sm text-zinc-400">{t("footer.contact")}</p>
            <a
              href={`mailto:${BRAND_EMAIL}`}
              className="mt-3 inline-flex w-fit items-center gap-2.5 rounded-sm border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-[13px] text-zinc-200 transition hover:border-signal/45 hover:text-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-signal shadow-signal" aria-hidden />
              {BRAND_EMAIL}
            </a>
          </div>

          <div className="lg:col-span-2">
            <FooterColumn title={t("footer.colToday")} links={TODAY} />
          </div>
          <div className="lg:col-span-3">
            <FooterColumn title={t("footer.colCatalog")} links={CATALOG} />
          </div>
          <div className="lg:col-span-2">
            <FooterColumn title={t("footer.colLegal")} links={LEGAL} />
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-600">
              {t("footer.sourcesLabel")}
            </span>
            {t("footer.sources")}
          </p>
          <p className="font-mono text-[11px] tracking-wide text-zinc-500">
            {t("footer.copyright", { year, name: BRAND_NAME })}
            <span className="mx-2 text-zinc-700">·</span>
            {BRAND_DOMAIN}
          </p>
        </div>
      </div>
    </footer>
  );
}
