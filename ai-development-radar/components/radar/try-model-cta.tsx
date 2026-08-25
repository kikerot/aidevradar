"use client";

import { useI18n } from "@/components/radar/language-provider";
import { modelAffiliateLink } from "@/lib/affiliate";

export function TryModelCta({
  url,
  compact = false,
}: {
  url: string | null | undefined;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const link = modelAffiliateLink(url);
  if (!link) return null;

  return (
    <div className={compact ? "mt-3 flex flex-col gap-1" : "mt-4 flex flex-col gap-2"}>
      <a
        href={link.href}
        target="_blank"
        rel={link.rel}
        className="inline-flex w-fit items-center rounded-full bg-signal px-4 py-2 text-sm font-semibold text-ink transition hover:bg-signal/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
      >
        {link.partner === "openrouter" ? t("entity.tryOpenRouter") : t("entity.tryModel")}
      </a>
      {link.sponsored ? (
        <p className="text-xs text-zinc-500">{t("entity.affiliateNote")}</p>
      ) : null}
    </div>
  );
}
