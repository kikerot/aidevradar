"use client";

import { useMemo, useState } from "react";
import { JsonLd } from "@/components/radar/json-ld";
import { SectionHeader } from "@/components/radar/section-header";
import { ResourceLogo } from "@/components/radar/resources/resource-logo";
import { ResourceVoteButton } from "@/components/radar/resources/resource-vote-button";
import { useI18n } from "@/components/radar/language-provider";
import {
  RESOURCE_TAG_ORDER,
  resourcePricingBadgeClass,
  resourcePricingLabel,
  resourceTagLabel,
} from "@/lib/radar/resource-labels";
import type { DesignResource, DesignResourcePricing } from "@/lib/radar/types";

const PRICING_FILTERS: (DesignResourcePricing | null)[] = [null, "gratis", "freemium", "de_pago"];

function chipClass(active: boolean) {
  return active
    ? "border-primary bg-primary text-on-primary"
    : "border-outline-variant text-on-surface-variant hover:border-outline hover:text-on-surface";
}

export function ResourcesView({ resources }: { resources: DesignResource[] }) {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState("");
  const [pricing, setPricing] = useState<DesignResourcePricing | null>(null);
  const [tags, setTags] = useState<string[]>([]);

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((resource) => {
      if (pricing && resource.pricing !== pricing) return false;
      if (tags.length && !tags.every((tag) => resource.tags.includes(tag))) return false;
      if (!q) return true;
      const haystack = [
        resource.name,
        resource.tagline_es,
        resource.tagline_en,
        resource.description_es,
        resource.description_en,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [resources, query, pricing, tags]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: t("handy.title"),
    itemListElement: resources.map((resource, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: resource.name,
      url: resource.url,
      description:
        (locale === "en"
          ? resource.seo_description_en || resource.description_en
          : resource.seo_description_es || resource.description_es) ?? undefined,
    })),
  };

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <JsonLd data={jsonLd} />
      <SectionHeader
        kicker={t("handy.kicker")}
        title={t("handy.title")}
        description={
          locale === "en"
            ? "AI design resources spotted on social media, verified by hand and tagged so you can find them from here."
            : "Recursos de diseño con IA vistos en redes sociales, verificados a mano y etiquetados para que los encuentres desde aquí."
        }
      />

      <div className="mb-6 flex flex-col gap-4">
        <label className="sr-only" htmlFor="recursos-search">
          {t("handy.searchLabel")}
        </label>
        <input
          id="recursos-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("handy.searchPlaceholder")}
          className="w-full max-w-xl rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-sans text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-mono-sm uppercase text-on-surface-variant">
            {t("handy.pricingLabel")}
          </span>
          {PRICING_FILTERS.map((value) => (
            <button
              key={value ?? "all"}
              type="button"
              onClick={() => setPricing(value)}
              className={`rounded border px-2.5 py-1 font-mono text-mono-sm transition-colors ${chipClass(pricing === value)}`}
            >
              {value ? resourcePricingLabel(value, locale) : t("handy.allLabel")}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-mono-sm uppercase text-on-surface-variant">
            {t("handy.tagsLabel")}
          </span>
          {RESOURCE_TAG_ORDER.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              aria-pressed={tags.includes(tag)}
              className={`rounded border px-2.5 py-1 font-mono text-mono-sm transition-colors ${chipClass(tags.includes(tag))}`}
            >
              {resourceTagLabel(tag, locale)}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded border border-outline-variant bg-surface-container-low px-4 py-6 text-sm text-on-surface-variant">
          {t("handy.empty")}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((resource) => {
            const description =
              locale === "en"
                ? resource.description_en || resource.description_es
                : resource.description_es || resource.description_en;
            const source =
              resource.source_label && resource.source_url
                ? { label: resource.source_label, url: resource.source_url }
                : resource.source_url
                  ? { label: resource.source_url, url: resource.source_url }
                  : null;
            return (
              <li key={resource.id}>
                <article className="flex h-full flex-col gap-3 rounded border border-outline-variant bg-surface-container-low p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <ResourceLogo name={resource.name} logoUrl={resource.logo_url} className="size-10" />
                      <h2 className="font-sans text-title-sm text-on-surface">
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-primary"
                        >
                          {resource.name}
                        </a>
                      </h2>
                    </div>
                    <span
                      className={`shrink-0 rounded border px-2 py-0.5 font-mono text-mono-sm ${resourcePricingBadgeClass(resource.pricing)}`}
                    >
                      {resourcePricingLabel(resource.pricing, locale)}
                    </span>
                  </div>

                  <p className="text-pretty font-sans text-body-sm text-on-surface-variant">
                    {description}
                  </p>

                  {resource.tags.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {resource.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={`rounded px-2 py-0.5 font-mono text-mono-sm transition-colors ${chipClass(tags.includes(tag))}`}
                        >
                          {resourceTagLabel(tag, locale)}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-outline-variant pt-3">
                    <div className="flex items-center gap-3">
                      <ResourceVoteButton slug={resource.slug} initialVotes={resource.votes} />
                      {source ? (
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-mono-sm text-on-surface-variant hover:text-primary"
                        >
                          {t("handy.sourcePrefix")}: {source.label}
                        </a>
                      ) : null}
                    </div>
                    <a
                      href={resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-sans text-label-sm text-primary hover:text-on-primary-container"
                    >
                      {locale === "en" ? "Visit →" : "Visitar →"}
                    </a>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
