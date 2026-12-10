"use client";

import { BrandLogo } from "@/components/radar/brand-logo";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import { BRAND_DOMAIN, BRAND_NAME } from "@/lib/brand";

const LINKS = [
  { href: "/radar", key: "nav.radar" },
  { href: "/hemeroteca", key: "nav.hemeroteca" },
  { href: "/news", key: "nav.news" },
  { href: "/trending", key: "nav.trending" },
  { href: "/models", key: "nav.models" },
  { href: "/tools", key: "nav.tools" },
  { href: "/about", key: "footer.linkAbout" },
  { href: "/methodology", key: "footer.linkMethodology" },
  { href: "/privacy", key: "footer.linkPrivacy" },
] as const;

export function SiteFooter() {
  const { t, locale } = useI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 border-t border-outline-variant bg-surface">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-gutter-lg md:flex-row md:items-center md:justify-between md:px-page-margin">
        <div className="flex flex-col gap-2">
          <BrandLogo />
          <p className="font-mono text-mono-sm text-on-surface-variant">
            {locale === "en"
              ? "Daily technical bulletin and verifiable archive"
              : "Boletín técnico diario y archivo verificable"}
          </p>
        </div>
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label={t("footer.colCatalog")}>
          {LINKS.map((item) => (
            <LocaleLink
              key={item.href}
              href={item.href}
              className="font-sans text-body-sm text-on-surface-variant transition-colors duration-state-change hover:text-primary"
            >
              {t(item.key)}
            </LocaleLink>
          ))}
        </nav>
      </div>
      <div className="border-t border-outline-variant">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-3 font-mono text-mono-sm text-on-surface-variant sm:flex-row sm:items-center sm:justify-between md:px-page-margin">
          <span>{t("footer.copyright", { year, name: BRAND_NAME })}</span>
          <span>{BRAND_DOMAIN}</span>
        </div>
      </div>
    </footer>
  );
}
