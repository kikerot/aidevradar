import { LocaleLink } from "@/components/radar/locale-link";
import { useI18n } from "@/components/radar/language-provider";
import { ResourceLogo } from "@/components/radar/resources/resource-logo";
import { ResourceVoteButton } from "@/components/radar/resources/resource-vote-button";
import {
  resourcePricingBadgeClass,
  resourcePricingLabel,
  resourceTagLabel,
} from "@/lib/radar/resource-labels";
import type { DesignResource } from "@/lib/radar/types";

export function SiempreAMano({ resources }: { resources: DesignResource[] }) {
  const { t, locale } = useI18n();
  if (resources.length === 0) return null;

  return (
    <section aria-labelledby="siempre-a-mano-heading" className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md border-b border-outline-variant pb-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-mono text-mono-sm uppercase text-primary">
            {t("handy.kicker")}
          </span>
          <h2 id="siempre-a-mano-heading" className="max-w-[60ch] text-pretty font-sans text-title-lg text-on-surface">
            {t("handy.title")}
          </h2>
        </div>
        <LocaleLink
          href="/recursos"
          className="font-sans text-label-md text-primary hover:text-on-primary-container"
        >
          {t("handy.viewAll")} →
        </LocaleLink>
      </div>

      <ul className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 xl:grid-cols-3">
        {resources.map((resource) => {
          const tagline =
            locale === "en" ? resource.tagline_en || resource.tagline_es : resource.tagline_es || resource.tagline_en;
          return (
            <li key={resource.id}>
              <div className="group flex h-full flex-col gap-gutter-sm rounded border border-outline-variant bg-surface-container-low p-gutter-lg transition-colors duration-state-change hover:border-outline">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ResourceLogo name={resource.name} logoUrl={resource.logo_url} />
                    <h3 className="font-sans text-title-sm text-on-surface">
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="transition-colors duration-state-change hover:text-primary"
                      >
                        {resource.name}
                      </a>
                    </h3>
                  </div>
                  <span
                    className={`shrink-0 rounded border px-2 py-0.5 font-mono text-mono-sm ${resourcePricingBadgeClass(resource.pricing)}`}
                  >
                    {resourcePricingLabel(resource.pricing, locale)}
                  </span>
                </div>
                <p className="line-clamp-2 text-pretty font-sans text-body-sm text-on-surface-variant">
                  {tagline}
                </p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-gutter-xs">
                  <ResourceVoteButton slug={resource.slug} initialVotes={resource.votes} />
                  {resource.tags.length ? (
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {resource.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-surface-container-high px-2 py-0.5 font-mono text-mono-sm text-on-surface-variant"
                        >
                          {resourceTagLabel(tag, locale)}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
