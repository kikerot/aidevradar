"use client";

import { BrandLogo } from "@/components/radar/brand-logo";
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
  { href: "/tools", key: "nav.tools" },
  { href: "/videos", key: "nav.videos" },
  { href: "/price-drops", key: "nav.drops" },
];

export function SiteHeader() {
  const { t, locale } = useI18n();

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <LocaleLink href="/" className="shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70">
          <BrandLogo priority />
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
              className="w-56 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-signal/60"
            />
          </form>
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
