"use client";

/** Site UI locale (es/en chrome). Independent of YouTube video content language. */
import { usePathname } from "next/navigation";
import { LOCALES, persistLocale, splitLocalePath, withLocalePath } from "@/lib/i18n";
import { useI18n } from "@/components/radar/language-provider";

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();
  const pathname = usePathname() || "/";
  const { pathname: unprefixed } = splitLocalePath(pathname);

  return (
    <div
      role="group"
      aria-label={t("language.label")}
      className="flex shrink-0 overflow-hidden rounded border border-outline-variant"
    >
      {LOCALES.map((code) => {
        const active = locale === code;
        const href = withLocalePath(unprefixed, code);
        return (
          <a
            key={code}
            href={href}
            hrefLang={code}
            aria-current={active ? "page" : undefined}
            aria-label={t(`language.${code}`)}
            onClick={(event) => {
              persistLocale(code);
              setLocale(code);
              if (code === locale) {
                event.preventDefault();
                return;
              }
              event.preventDefault();
              window.location.assign(href);
            }}
            className={`px-2.5 py-1 font-mono text-mono-sm uppercase transition-colors duration-state-change ${
              active
                ? "bg-surface-container-high text-primary"
                : "bg-surface text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {code}
          </a>
        );
      })}
    </div>
  );
}
