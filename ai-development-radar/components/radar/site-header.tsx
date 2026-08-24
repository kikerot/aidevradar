"use client";

import { LanguageSwitcher } from "@/components/radar/language-switcher";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import { withLocalePath } from "@/lib/i18n/routing";

const NAV = [
  { href: "/radar", key: "nav.radar" },
  { href: "/trending", key: "nav.trending" },
  { href: "/new", key: "nav.nuevo" },
  { href: "/repositories", key: "nav.repos" },
  { href: "/skills", key: "nav.skills" },
  { href: "/mcp", key: "nav.mcp" },
  { href: "/models", key: "nav.models" },
  { href: "/price-drops", key: "nav.drops" },
];

export function SiteHeader() {
  const { t, locale } = useI18n();

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07080c]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <LocaleLink href="/" className="group flex flex-col">
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-400">
            {t("header.brandKicker")}
          </span>
          <span className="text-lg font-semibold tracking-tight text-zinc-50">{t("header.brandName")}</span>
        </LocaleLink>
        <nav className="hidden items-center gap-5 text-sm text-zinc-400 md:flex">
          {NAV.map((item) => (
            <LocaleLink key={item.href} href={item.href} className="transition hover:text-zinc-50">
              {t(item.key)}
            </LocaleLink>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <form action={withLocalePath("/trending", locale)} className="hidden lg:block">
            <label className="sr-only" htmlFor="radar-search">
              {t("header.search")}
            </label>
            <input
              id="radar-search"
              name="q"
              placeholder={t("header.searchPlaceholder")}
              className="w-56 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-amber-400/60"
            />
          </form>
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="mt-16 border-t border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-zinc-500">
        <p>{t("footer.tagline")}</p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          <LocaleLink href="/new" className="hover:text-zinc-200">
            {t("footer.linkNew")}
          </LocaleLink>
          <LocaleLink href="/trending" className="hover:text-zinc-200">
            {t("footer.linkTrending")}
          </LocaleLink>
          <LocaleLink href="/radar" className="hover:text-zinc-200">
            {t("footer.linkRadar")}
          </LocaleLink>
          <LocaleLink href="/repositories" className="hover:text-zinc-200">
            {t("footer.linkRepos")}
          </LocaleLink>
        </nav>
        <p>{t("footer.sources")}</p>
      </div>
    </footer>
  );
}
