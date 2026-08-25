"use client";

import { LocaleLink } from "@/components/radar/locale-link";
import { JsonLd, RankingTable, SectionTitle } from "@/components/radar/item-table";
import { BreakoutFeature, pickBreakout } from "@/components/radar/breakout-feature";
import { VideoRadarCard } from "@/components/radar/videos/VideoRadarCard";
import { useI18n } from "@/components/radar/language-provider";
import type { RadarCatalogItem } from "@/lib/radar/types";
import type { RadarVideo } from "@/lib/youtube/types";
import { TryModelCta } from "@/components/radar/try-model-cta";
import { ToolMobileCard } from "@/components/radar/tools/tool-row";
import { formatUsd, getSiteUrl, itemPath } from "@/lib/site";
import { faqJsonLd, localizedUrl } from "@/lib/seo";
import { withLocalePath } from "@/lib/i18n/routing";
import { typeMessageKey } from "@/lib/i18n";

type TryThis = { name?: string; type?: string; reason?: string };

export function HomeView({
  trending,
  repos,
  skills,
  models,
  videos,
  tools,
  counts,
  drops,
  tryThis,
}: {
  trending: RadarCatalogItem[];
  repos: RadarCatalogItem[];
  skills: RadarCatalogItem[];
  models: RadarCatalogItem[];
  videos: RadarVideo[];
  tools: RadarCatalogItem[];
  counts: { repo: number; skill: number; mcp: number; llm: number; video: number; tool?: number };
  drops: Record<string, unknown>[];
  tryThis: TryThis[];
}) {
  const { t, locale } = useI18n();
  const site = getSiteUrl();
  const breakout = pickBreakout(trending);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: t("home.jsonLd"),
    itemListElement: trending.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: item.slug ? `${site}${withLocalePath(itemPath(item.type, item.slug), locale)}` : localizedUrl("/", locale),
    })),
  };
  const toolsJsonLd = tools.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: t("home.toolsTitle"),
        itemListElement: tools.slice(0, 5).map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          url: item.slug ? `${site}${withLocalePath(itemPath(item.type, item.slug), locale)}` : localizedUrl("/tools", locale),
        })),
      }
    : null;
  const faq = [
    { q: t("home.faq1q"), a: t("home.faq1a") },
    { q: t("home.faq2q"), a: t("home.faq2a") },
    { q: t("home.faq3q"), a: t("home.faq3a") },
  ];

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <JsonLd data={jsonLd} />
      {toolsJsonLd ? <JsonLd data={toolsJsonLd} /> : null}
      <JsonLd data={faqJsonLd(faq)} />
      <section className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-signal">
          {t("home.kicker")}
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-50 md:text-5xl">
          {t("home.h1")}
        </h1>
        <p className="mt-4 text-lg text-zinc-400">{t("home.lead")}</p>
      </section>

      {breakout ? (
        <section className="mt-10">
          <BreakoutFeature item={breakout} />
        </section>
      ) : null}

      <section className="mt-12">
        <SectionTitle kicker={t("home.trendingKicker")} title={t("home.trendingTitle")} href="/trending" />
        <RankingTable items={trending} columns="home" showLegend />
      </section>

      <section className="mt-12">
        <SectionTitle kicker={t("home.videosKicker")} title={t("home.videosTitle")} href="/videos" />
        {videos.length ? (
          <div className="space-y-4">
            {videos.slice(0, 3).map((item) => (
              <VideoRadarCard key={item.video_id} item={item} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">{t("home.videosEmpty")}</p>
        )}
      </section>

      <section className="mt-12">
        <SectionTitle kicker={t("home.todayKicker")} title={t("home.todayTitle")} href="/new" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {[
            [t("home.countRepos"), counts.repo, "/repositories"],
            [t("home.countSkills"), counts.skill, "/skills"],
            [t("home.countMcps"), counts.mcp, "/mcp"],
            [t("home.countModels"), counts.llm, "/models"],
            [t("home.countVideos"), counts.video, "/videos"],
            [t("home.countTools"), counts.tool ?? 0, "/tools"],
          ].map(([label, value, href]) => (
            <LocaleLink
              key={String(href)}
              href={String(href)}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 hover:border-signal/40"
            >
              <p className="text-sm text-zinc-500">{label}</p>
              <p className="mt-2 font-mono text-3xl text-zinc-50">{value}</p>
            </LocaleLink>
          ))}
        </div>
      </section>

      {tools.length ? (
        <section className="mt-12">
          <SectionTitle kicker={t("home.toolsKicker")} title={t("home.toolsTitle")} href="/tools" />
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {tools.slice(0, 5).map((item, index) => (
              <li key={item.id}>
                <ToolMobileCard item={item} rank={index + 1} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-12">
        <SectionTitle kicker={t("home.reposKicker")} title={t("home.reposTitle")} href="/repositories" />
        <RankingTable items={repos} columns="repos" />
      </section>

      <section className="mt-12">
        <SectionTitle kicker={t("home.skillsKicker")} title={t("home.skillsTitle")} href="/skills" />
        <RankingTable items={skills} columns="skills" />
      </section>

      <section className="mt-12">
        <SectionTitle kicker={t("home.modelsKicker")} title={t("home.modelsTitle")} href="/models" />
        <RankingTable items={models} columns="models" />
      </section>

      <section className="mt-12">
        <SectionTitle kicker={t("home.dropsKicker")} title={t("home.dropsTitle")} href="/price-drops" />
        {drops.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {drops.map((drop) => {
              const slug = typeof drop.slug === "string" ? drop.slug : null;
              return (
                <li key={String(drop.item_id)} className="rounded-2xl border border-white/10 p-4">
                  {slug ? (
                    <LocaleLink
                      href={itemPath("llm", slug)}
                      className="font-medium text-zinc-100 hover:text-signal"
                    >
                      {String(drop.name)}
                    </LocaleLink>
                  ) : (
                    <p className="font-medium text-zinc-100">{String(drop.name)}</p>
                  )}
                  <p className="mt-2 font-mono text-sm text-zinc-400">
                    {formatUsd(Number(drop.previous_input_price))} → {formatUsd(Number(drop.price_input_per_million))} / 1M
                  </p>
                  <p className="mt-1 text-emerald-400">
                    ↓ {Math.abs(Number(drop.input_price_change_percentage ?? 0))}%
                  </p>
                  <TryModelCta url={typeof drop.url === "string" ? drop.url : null} compact />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-zinc-500">{t("home.dropsEmpty")}</p>
        )}
      </section>

      <section className="mt-12">
        <SectionTitle kicker={t("home.picksKicker")} title={t("home.picksTitle")} />
        {tryThis.length ? (
          <ol className="space-y-3">
            {tryThis.map((row, index) => (
              <li key={`${row.name}-${index}`} className="rounded-2xl border border-white/10 p-4">
                <p className="text-sm text-zinc-500">
                  {index + 1}. {row.type ? t(typeMessageKey(row.type)) : t("common.pick")}
                </p>
                <p className="font-medium text-zinc-50">{row.name}</p>
                {row.reason ? <p className="mt-1 text-sm text-zinc-400">{row.reason}</p> : null}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-zinc-500">
            {t("home.picksEmptyPrefix")}{" "}
            <span className="font-mono text-zinc-300">AI Dev Radar — Daily Builder</span>{" "}
            {t("home.picksEmptySuffix")}
          </p>
        )}
      </section>

      <section className="mt-16 max-w-3xl">
        <h2 className="text-xl font-semibold text-zinc-50">{t("home.faqTitle")}</h2>
        <dl className="mt-6 space-y-6">
          {faq.map((item) => (
            <div key={item.q}>
              <dt className="font-medium text-zinc-100">{item.q}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-zinc-400">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
