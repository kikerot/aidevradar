"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/radar/brand-logo";
import { LanguageSwitcher } from "@/components/radar/language-switcher";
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
  { href: "/news", key: "nav.news" },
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
    "rounded-sm transition hover:text-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70",
    active ? "text-zinc-50" : "text-zinc-400",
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
    <form action={withLocalePath("/trending", locale)} className={className}>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name="q"
        placeholder={placeholder}
        className="w-full rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-signal/60 md:w-56"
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
      <DropdownMenuTrigger
        className={cn(
          "inline-flex items-center gap-1 outline-none",
          navLinkClass(active),
          "data-[state=open]:text-zinc-50",
        )}
      >
        {label}
        <ChevronDown className="size-3.5 opacity-70" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="min-w-[11rem] border-white/10 bg-zinc-950 text-zinc-200"
      >
        {items.map((item) => (
          <DropdownMenuItem key={item.href} asChild className="focus:bg-white/10 focus:text-zinc-50">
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
  const trendingActive = isGroupActive(path, TRENDING.map((item) => item.href));
  const ecosystemActive = isGroupActive(path, ECOSYSTEM.map((item) => item.href));
  const toolsActive = isPrefixActive(path, "/tools");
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
    <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <LocaleLink href="/" className="shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70">
          <BrandLogo priority />
        </LocaleLink>
        <nav className="hidden items-center gap-5 text-sm md:flex" aria-label={t("home.kicker")}>
          <LocaleLink href="/" className={navLinkClass(radarActive)} aria-current={radarActive ? "page" : undefined}>
            {t("nav.radar")}
          </LocaleLink>
          <NavDropdown label={t("nav.trendingGroup")} active={trendingActive} items={TRENDING} t={t} />
          <NavDropdown label={t("nav.ecosystem")} active={ecosystemActive} items={ECOSYSTEM} t={t} />
          <LocaleLink href="/tools" className={navLinkClass(toolsActive)} aria-current={toolsActive ? "page" : undefined}>
            {t("nav.tools")}
          </LocaleLink>
          <LocaleLink href="/models" className={navLinkClass(modelsActive)} aria-current={modelsActive ? "page" : undefined}>
            {t("nav.models")}
          </LocaleLink>
          <LocaleLink href="/videos" className={navLinkClass(videosActive)} aria-current={videosActive ? "page" : undefined}>
            {t("nav.videos")}
          </LocaleLink>
        </nav>
        <div className="flex items-center gap-3">
          <SearchField
            id={searchId}
            locale={locale}
            label={t("header.search")}
            placeholder={t("header.searchPlaceholder")}
            className="hidden md:block"
          />
          <div className="hidden md:block">
            <LanguageSwitcher />
          </div>
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-full border border-white/10 text-zinc-200 md:hidden"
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
        className="fixed inset-0 z-40 m-0 h-full max-h-none w-full max-w-none bg-ink p-0 text-zinc-100 backdrop:bg-black/70"
        onClose={() => setOpen(false)}
      >
        <div className="flex h-full flex-col overflow-y-auto px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-zinc-200">{t("header.openMenu")}</p>
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-full border border-white/10"
              aria-label={t("header.closeMenu")}
              onClick={() => setOpen(false)}
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <nav className="mt-6 space-y-6 text-base" aria-label={t("home.kicker")}>
            <LocaleLink href="/" className={cn("block", navLinkClass(radarActive))} aria-current={radarActive ? "page" : undefined} onClick={() => setOpen(false)}>
              {t("nav.radar")}
            </LocaleLink>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
                {t("nav.trendingGroup")}
              </p>
              <ul className="mt-2 space-y-2">
                {TRENDING.map((item) => (
                  <li key={item.href}>
                    <LocaleLink href={item.href} className={navLinkClass(isPrefixActive(path, item.href))} onClick={() => setOpen(false)}>
                      {t(item.key)}
                    </LocaleLink>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
                {t("nav.ecosystem")}
              </p>
              <ul className="mt-2 space-y-2">
                {ECOSYSTEM.map((item) => (
                  <li key={item.href}>
                    <LocaleLink href={item.href} className={navLinkClass(isPrefixActive(path, item.href))} onClick={() => setOpen(false)}>
                      {t(item.key)}
                    </LocaleLink>
                  </li>
                ))}
              </ul>
            </div>
            <LocaleLink href="/tools" className={cn("block", navLinkClass(toolsActive))} aria-current={toolsActive ? "page" : undefined} onClick={() => setOpen(false)}>
              {t("nav.tools")}
            </LocaleLink>
            <LocaleLink href="/models" className={cn("block", navLinkClass(modelsActive))} aria-current={modelsActive ? "page" : undefined} onClick={() => setOpen(false)}>
              {t("nav.models")}
            </LocaleLink>
            <LocaleLink href="/videos" className={cn("block", navLinkClass(videosActive))} aria-current={videosActive ? "page" : undefined} onClick={() => setOpen(false)}>
              {t("nav.videos")}
            </LocaleLink>
          </nav>
          <div className="mt-8 space-y-4">
            <SearchField
              id={mobileSearchId}
              locale={locale}
              label={t("header.search")}
              placeholder={t("header.searchPlaceholder")}
            />
            <LanguageSwitcher />
          </div>
        </div>
      </dialog>
    </header>
  );
}
