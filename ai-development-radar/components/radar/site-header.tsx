"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { BrandLogo } from "@/components/radar/brand-logo";
import { LanguageSwitcher } from "@/components/radar/language-switcher";
import { ThemeToggle } from "@/components/radar/theme-toggle";
import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { splitLocalePath, withLocalePath } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";

const TRENDING = [
  { href: "/trending", key: "nav.trending" },
  { href: "/new", key: "nav.nuevo" },
  { href: "/price-drops", key: "nav.drops" },
] as const;

const ECOSYSTEM = [
  { href: "/repositories", key: "nav.repos" },
  { href: "/skills", key: "nav.skills" },
  { href: "/mcp", key: "nav.mcp" },
] as const;

function stripPath(pathname: string) {
  return splitLocalePath(pathname).pathname;
}

function isExactHome(path: string) {
  return path === "/";
}

function isPrefixActive(path: string, href: string) {
  return path === href || path.startsWith(`${href}/`);
}

function isGroupActive(path: string, hrefs: readonly string[]) {
  return hrefs.some((href) => isPrefixActive(path, href));
}

function navLinkClass(active: boolean) {
  return cn(
    "inline-flex items-center gap-1 border-b py-[21px] font-sans text-label-lg transition-colors duration-state-change",
    active
      ? "border-primary text-primary"
      : "border-transparent text-on-surface-variant hover:text-on-surface",
  );
}

function mobileSubLinkClass(active: boolean) {
  return cn(
    "flex w-full items-center py-2 font-sans text-sm transition-colors",
    active ? "text-primary" : "text-on-surface-variant hover:text-primary",
  );
}

function mobileLinkClass(active: boolean) {
  return cn(
    "flex w-full items-center border-b border-outline-variant/60 py-3 font-sans text-base transition-colors",
    active ? "text-primary" : "text-on-surface hover:text-primary",
  );
}

function SearchField({
  id,
  locale,
  label,
  placeholder,
  className,
}: {
  id: string;
  locale: "es" | "en";
  label: string;
  placeholder: string;
  className?: string;
}) {
  return (
    <form action={withLocalePath("/trending", locale)} className={cn("relative", className)}>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-on-surface-variant"
        aria-hidden
      />
      <input
        id={id}
        name="q"
        placeholder={placeholder}
        className="w-full rounded border border-outline-variant bg-surface-container-low py-1.5 pl-8 pr-3 font-sans text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none xl:w-48"
      />
    </form>
  );
}

function NavDropdown({
  label,
  active,
  items,
  t,
}: {
  label: string;
  active: boolean;
  items: readonly { href: string; key: string }[];
  t: (key: string) => string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn("outline-none", navLinkClass(active))}>
        {label}
        <ChevronDown className="size-3.5 opacity-70" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="min-w-48 rounded border border-outline-variant bg-surface-container p-1.5 text-on-surface"
      >
        {items.map((item) => (
          <DropdownMenuItem
            key={item.href}
            asChild
            className="rounded-sm px-3.5 py-2 font-sans text-body-sm text-on-surface-variant focus:bg-surface-container-high focus:text-on-surface"
          >
            <LocaleLink href={item.href}>{t(item.key)}</LocaleLink>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SiteHeader() {
  const { t, locale } = useI18n();
  const pathname = usePathname() || "/";
  const path = stripPath(pathname);
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchId = useId();
  const mobileSearchId = useId();
  const drawerId = useId();

  const radarActive = isExactHome(path);
  const newsActive = isPrefixActive(path, "/news");
  const hemerotecaActive = isPrefixActive(path, "/hemeroteca");
  const trendingActive = isGroupActive(path, TRENDING.map((item) => item.href));
  const ecosystemActive = isGroupActive(path, ECOSYSTEM.map((item) => item.href));
  const toolsActive = isPrefixActive(path, "/tools");
  const recursosActive = isPrefixActive(path, "/recursos");
  const modelsActive = isPrefixActive(path, "/models");
  const videosActive = isPrefixActive(path, "/videos");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-gutter-lg px-4 md:px-page-margin">
        <div className="flex min-w-0 items-center gap-gutter-xl">
          <LocaleLink href="/" className="shrink-0">
            <BrandLogo priority />
          </LocaleLink>
          <nav className="hidden items-center gap-3 xl:flex xl:gap-4" aria-label={t("home.kicker")}>
            <LocaleLink href="/" className={navLinkClass(radarActive)} aria-current={radarActive ? "page" : undefined}>
              {t("nav.radar")}
            </LocaleLink>
            <LocaleLink href="/news" className={navLinkClass(newsActive)} aria-current={newsActive ? "page" : undefined}>
              {t("nav.news")}
            </LocaleLink>
            <LocaleLink
              href="/hemeroteca"
              className={navLinkClass(hemerotecaActive)}
              aria-current={hemerotecaActive ? "page" : undefined}
            >
              {t("nav.hemeroteca")}
            </LocaleLink>
            <LocaleLink href="/trending" className={navLinkClass(trendingActive)}>
              {t("nav.trending")}
            </LocaleLink>
            <NavDropdown label={t("nav.ecosystem")} active={ecosystemActive} items={ECOSYSTEM} t={t} />
            <LocaleLink href="/tools" className={navLinkClass(toolsActive)}>
              {t("nav.tools")}
            </LocaleLink>
            <LocaleLink href="/recursos" className={navLinkClass(recursosActive)}>
              {t("nav.recursos")}
            </LocaleLink>
            <LocaleLink href="/models" className={navLinkClass(modelsActive)}>
              {t("nav.models")}
            </LocaleLink>
            <LocaleLink href="/videos" className={navLinkClass(videosActive)}>
              {t("nav.videos")}
            </LocaleLink>
          </nav>
        </div>

        <div className="hidden items-center gap-gutter-md xl:flex">
          <SearchField
            id={searchId}
            locale={locale}
            label={t("header.search")}
            placeholder={locale === "en" ? "Search the radar" : "Buscar en el radar"}
            className="hidden xl:block"
          />
          <ThemeToggle />
          <LanguageSwitcher />
        </div>

        <div className="flex items-center gap-2 xl:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded border border-outline-variant text-on-surface"
            aria-expanded={open}
            aria-controls={drawerId}
            aria-label={t("header.openMenu")}
            onClick={() => setOpen(true)}
          >
            <Menu className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        id={drawerId}
        className="fixed inset-0 z-40 m-0 h-full max-h-none w-full max-w-none bg-surface p-0 text-on-surface backdrop:bg-black/70"
        onClose={() => setOpen(false)}
      >
        <div className="flex h-full flex-col overflow-y-auto px-4 py-4">
          <div className="flex items-center justify-between gap-3 border-b border-outline-variant pb-4">
            <BrandLogo />
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded border border-outline-variant"
              aria-label={t("header.closeMenu")}
              onClick={() => setOpen(false)}
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <nav className="mt-6 space-y-5 text-base" aria-label={t("home.kicker")}>
            <LocaleLink href="/" className={mobileLinkClass(radarActive)} onClick={() => setOpen(false)}>
              {t("nav.radar")}
            </LocaleLink>
            <LocaleLink href="/news" className={mobileLinkClass(newsActive)} onClick={() => setOpen(false)}>
              {t("nav.news")}
            </LocaleLink>
            <LocaleLink
              href="/hemeroteca"
              className={mobileLinkClass(hemerotecaActive)}
              onClick={() => setOpen(false)}
            >
              {t("nav.hemeroteca")}
            </LocaleLink>
            <div>
              <p className="font-mono text-mono-sm uppercase text-primary">{t("nav.trendingGroup")}</p>
              <ul className="mt-2 space-y-2 border-l border-outline-variant pl-4">
                {TRENDING.map((item) => (
                  <li key={item.href}>
                    <LocaleLink
                      href={item.href}
                      className={mobileSubLinkClass(isPrefixActive(path, item.href))}
                      onClick={() => setOpen(false)}
                    >
                      {t(item.key)}
                    </LocaleLink>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-mono text-mono-sm uppercase text-primary">{t("nav.ecosystem")}</p>
              <ul className="mt-2 space-y-2 border-l border-outline-variant pl-4">
                {ECOSYSTEM.map((item) => (
                  <li key={item.href}>
                    <LocaleLink
                      href={item.href}
                      className={mobileSubLinkClass(isPrefixActive(path, item.href))}
                      onClick={() => setOpen(false)}
                    >
                      {t(item.key)}
                    </LocaleLink>
                  </li>
                ))}
              </ul>
            </div>
            <LocaleLink href="/tools" className={mobileLinkClass(toolsActive)} onClick={() => setOpen(false)}>
              {t("nav.tools")}
            </LocaleLink>
            <LocaleLink href="/recursos" className={mobileLinkClass(recursosActive)} onClick={() => setOpen(false)}>
              {t("nav.recursos")}
            </LocaleLink>
            <LocaleLink href="/models" className={mobileLinkClass(modelsActive)} onClick={() => setOpen(false)}>
              {t("nav.models")}
            </LocaleLink>
            <LocaleLink href="/videos" className={mobileLinkClass(videosActive)} onClick={() => setOpen(false)}>
              {t("nav.videos")}
            </LocaleLink>
          </nav>
          <div className="mt-8 space-y-4 border-t border-outline-variant pt-5">
            <SearchField
              id={mobileSearchId}
              locale={locale}
              label={t("header.search")}
              placeholder={t("header.searchPlaceholder")}
              className="w-full"
            />
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      </dialog>
    </header>
  );
}
