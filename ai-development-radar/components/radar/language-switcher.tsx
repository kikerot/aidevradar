"use client";

import { usePathname, useRouter } from "next/navigation";
import { LOCALES, splitLocalePath, withLocalePath } from "@/lib/i18n";
import { useI18n } from "@/components/radar/language-provider";

export function LanguageSwitcher() {
  const { locale, t } = useI18n();
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { pathname: unprefixed } = splitLocalePath(pathname);

  return (
    <div
      role="group"
      aria-label={t("language.label")}
      className="flex shrink-0 overflow-hidden rounded-full border border-white/10 text-[11px] font-semibold tracking-wide"
    >
      {LOCALES.map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => router.push(withLocalePath(unprefixed, code))}
            aria-pressed={active}
            aria-label={t(`language.${code}`)}
            className={`px-2.5 py-1 uppercase transition ${
              active
                ? "bg-amber-400 text-zinc-950"
                : "bg-transparent text-zinc-400 hover:text-zinc-100"
            }`}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}
