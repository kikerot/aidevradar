import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";
import { getSiteUrl } from "@/lib/site";
import type { Locale } from "@/lib/i18n/config";
import { ogLocale, withLocalePath } from "@/lib/i18n/routing";

export type PageCopy = { title: string; description: string };

export const PAGE_COPY: Record<string, Record<Locale, PageCopy>> = {
  home: {
    es: {
      title: "Novedades IA para desarrolladores",
      description:
        "Radar diario de novedades de IA para desarrolladores: repos, skills, MCP, modelos LLM, AI Tools y vídeos ordenados por señal, no por hype. Actualizado cada mañana.",
    },
    en: {
      title: "AI news for developers",
      description:
        "Daily radar of AI news for developers: repos, skills, MCP, LLM models, AI Tools and YouTube videos ranked by signal, not hype. Updated every morning.",
    },
  },
  homeV2: {
    es: {
      title: "Inteligencia de IA para developers — hoy",
      description:
        "Selección editorial, mayor cambio, señales verificadas y oportunidades de coste en IA para desarrolladores. Datos de GitHub, Skills.sh, MCP, OpenRouter y YouTube.",
    },
    en: {
      title: "Developer AI intelligence — today",
      description:
        "Editorial pick, biggest change, verified signals and cost opportunities in AI for developers. Data from GitHub, Skills.sh, MCP, OpenRouter and YouTube.",
    },
  },
  trending: {
    es: {
      title: "Tendencias IA para developers",
      description:
        "Herramientas de IA que más crecen hoy para desarrolladores, ordenadas por Radar Score: repos, skills, MCP y modelos.",
    },
    en: {
      title: "Trending AI tools for developers",
      description:
        "AI tools growing fastest today for developers, ranked by Radar Score: repos, agent skills, MCP servers and models.",
    },
  },
  new: {
    es: {
      title: "Nuevas herramientas de IA",
      description:
        "Novedades de IA para desarrolladores de la última importación del radar: repositorios, skills, MCP y modelos.",
    },
    en: {
      title: "New AI tools for developers",
      description:
        "AI updates for developers from the latest radar import: repositories, agent skills, MCP servers and models.",
    },
  },
  rising: {
    es: {
      title: "IA en alza para developers",
      description:
        "Ranking por Radar Score en AI Dev Radar: lo más alto del catálogo, aunque el score aún sea bajo.",
    },
    en: {
      title: "Rising AI tools for developers",
      description:
        "Ranked by Radar Score on AI Dev Radar — top catalog items even when scores are still low.",
    },
  },
  repositories: {
    es: {
      title: "Repositorios de IA en GitHub",
      description:
        "Repositorios de inteligencia artificial en GitHub que siguen los developers: stars, crecimiento y Radar Score.",
    },
    en: {
      title: "AI GitHub repositories",
      description:
        "AI repositories on GitHub that developers are actually using: stars, growth and Radar Score.",
    },
  },
  skills: {
    es: {
      title: "Skills de agentes de IA",
      description:
        "Skills de agentes de IA (Skills.sh) con más instalaciones y señal para desarrolladores.",
    },
    en: {
      title: "AI agent skills",
      description: "AI agent skills from Skills.sh ranked by installs and developer signal.",
    },
  },
  mcp: {
    es: {
      title: "Servidores MCP para developers",
      description:
        "Servidores Model Context Protocol que importan para desarrolladores: registro oficial, señal y Radar Score.",
    },
    en: {
      title: "MCP servers for developers",
      description:
        "Model Context Protocol servers that matter for developers: official registry, signal and Radar Score.",
    },
  },
  models: {
    es: {
      title: "Modelos LLM: precios y novedades",
      description:
        "Novedades de modelos LLM para desarrolladores: precio, contexto, capacidades y cambios en OpenRouter.",
    },
    en: {
      title: "LLM models: prices and what's new",
      description:
        "LLM model news for developers: price, context, capabilities and OpenRouter changes.",
    },
  },
  videos: {
    es: {
      title: "AI Developer Videos: Trending AI Coding & Agent Videos",
      description:
        "Discover the most relevant YouTube videos about AI coding, developer tools, agents, MCP, LLMs and software development.",
    },
    en: {
      title: "AI Developer Videos: Trending AI Coding & Agent Videos",
      description:
        "Discover the most relevant YouTube videos about AI coding, developer tools, agents, MCP, LLMs and software development.",
    },
  },
  tools: {
    es: {
      title: "AI Tools for Developers",
      description:
        "Herramientas de IA que usan los developers: precios verificados, planes gratuitos y sus límites, cambios de producto y Radar Score. No es un marketplace genérico.",
    },
    en: {
      title: "AI Tools for Developers",
      description:
        "AI tools developers actually use: verified pricing, free tiers and limits, product updates, and Radar scores — not a generic app marketplace.",
    },
  },
  news: {
    es: {
      title: "Noticias de IA para desarrolladores",
      description:
        "Cambios del ecosistema de IA que un developer necesita saber: anuncios oficiales, infraestructura, agentes y señales de alto impacto — no un portal genérico de noticias.",
    },
    en: {
      title: "Developer AI News",
      description:
        "AI ecosystem changes developers actually need to know: official launches, infrastructure, agents, and high-signal events — not a generic news portal.",
    },
  },
  recursos: {
    es: {
      title: "Recursos de diseño con IA",
      description:
        "Recursos de diseño con IA vistos en redes sociales, verificados y etiquetados a mano: inspiración, prompts, tipografías y herramientas. Buscables por etiqueta y precio.",
    },
    en: {
      title: "AI design resources",
      description:
        "AI design resources spotted on social media, verified and tagged by hand: inspiration, prompts, typefaces and tools. Searchable by tag and pricing.",
    },
  },
  drops: {
    es: {
      title: "Bajadas de precio de modelos IA",
      description:
        "Modelos de IA que han bajado de precio en OpenRouter. Útil para developers que optimizan coste.",
    },
    en: {
      title: "AI model price drops",
      description:
        "AI models that got cheaper on OpenRouter. Useful for developers watching inference cost.",
    },
  },
  radar: {
    es: {
      title: "Radar diario de IA para developers",
      description:
        "Archivo del radar diario de novedades de IA para desarrolladores: una edición por día, sin relleno.",
    },
    en: {
      title: "Daily AI radar for developers",
      description:
        "Archive of the daily AI news radar for developers: one edition per day, no filler.",
    },
  },
  legal: {
    es: {
      title: "Aviso legal",
      description:
        "Aviso legal de AI Dev Radar: identificación del servicio, contenido editorial, afiliados y contacto.",
    },
    en: {
      title: "Legal notice",
      description:
        "Legal notice for AI Dev Radar: how the service is identified, editorial content, affiliates and contact.",
    },
  },
  privacy: {
    es: {
      title: "Política de privacidad",
      description:
        "Política de privacidad de AI Dev Radar: no pedimos datos personales para usar el radar. Cookies técnicas y contacto.",
    },
    en: {
      title: "Privacy policy",
      description:
        "Privacy policy for AI Dev Radar: you do not need to provide personal data to use the radar. Technical cookies and contact.",
    },
  },
  methodology: {
    es: {
      title: "Metodología y scoring",
      description:
        "Cómo calculamos Radar Score y las señales verificadas en AI Dev Radar. Pesos de producción, versionado y taxonomía unificada.",
    },
    en: {
      title: "Methodology and scoring",
      description:
        "How AI Dev Radar calculates Radar Score and verified signals. Production weights, versioning and unified taxonomy.",
    },
  },
  changes: {
    es: {
      title: "Cambios y señales",
      description:
        "Feed histórico de cambios verificados: precios, adopción, lanzamientos y breakouts en repos, skills, MCP, modelos, tools y noticias.",
    },
    en: {
      title: "Changes and signals",
      description:
        "Historical feed of verified changes: pricing, adoption, releases and breakouts across repos, skills, MCP, models, tools and news.",
    },
  },
  about: {
    es: {
      title: "Quiénes somos y cómo trabajamos",
      description:
        "El equipo editorial de AI Dev Radar, cómo verificamos fuentes, cómo corregimos errores y por qué publicamos solo noticias y tests reproducibles para developers.",
    },
    en: {
      title: "Who we are and how we work",
      description:
        "The AI Dev Radar editorial team, how we verify sources, how we correct mistakes, and why we only publish reproducible news and tests for developers.",
    },
  },
  howWeTest: {
    es: {
      title: "Cómo probamos modelos y skills",
      description:
        "Método de prueba de AI Dev Radar: mismos prompts, mismos modelos, resultados públicos y decisiones basadas en evidencia reproducible.",
    },
    en: {
      title: "How we test models and skills",
      description:
        "AI Dev Radar's testing method: same prompts, same models, public results, and decisions based on reproducible evidence.",
    },
  },
};

export function localizedUrl(path: string, locale: Locale) {
  const base = getSiteUrl();
  const localized = withLocalePath(path, locale);
  return localized === "/" ? base : `${base}${localized}`;
}

export function languageAlternates(path: string): Record<string, string> {
  return {
    es: localizedUrl(path, "es"),
    en: localizedUrl(path, "en"),
    "x-default": localizedUrl(path, "es"),
  };
}

// Coerces a value that may be a JS Date (Postgres `timestamptz`) or an ISO string
// into a valid ISO-8601 string. Prevents `[object Object]` leaking into og:* tags.
export function toIsoDateString(value: string | Date | null | undefined): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toISOString();
}

export function pageMetadata({
  locale,
  path,
  title,
  description,
  absoluteTitle = false,
  index = true,
  ogType = "website",
  publishedTime,
  modifiedTime,
}: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  absoluteTitle?: boolean;
  index?: boolean;
  ogType?: "website" | "article";
  publishedTime?: string | Date;
  modifiedTime?: string | Date;
}): Metadata {
  const url = localizedUrl(path, locale);
  const fullTitle = `${title} | ${BRAND_NAME}`;
  const robots = {
    index,
    follow: true,
    googleBot: {
      index,
      follow: true,
      "max-image-preview": "large" as const,
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  };
  return {
    title: absoluteTitle ? { absolute: fullTitle } : title,
    description,
    alternates: {
      canonical: url,
      languages: languageAlternates(path),
    },
    robots,
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: BRAND_NAME,
      locale: ogLocale(locale),
      alternateLocale: locale === "en" ? ["es_ES"] : ["en_US"],
      type: ogType,
      ...(ogType === "article" && publishedTime
        ? {
            publishedTime: toIsoDateString(publishedTime),
            modifiedTime: toIsoDateString(modifiedTime),
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
    },
  };
}

export function siteJsonLd(locale: Locale) {
  const url = localizedUrl("/", locale);
  const copy = PAGE_COPY.home[locale];
  const searchPath = withLocalePath("/trending", locale);
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: BRAND_NAME,
      url: getSiteUrl(),
      logo: `${getSiteUrl()}/opengraph-image`,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: BRAND_NAME,
      url,
      inLanguage: locale === "en" ? "en" : "es",
      description: copy.description,
      publisher: { "@type": "Organization", name: BRAND_NAME, url: getSiteUrl() },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${getSiteUrl()}${searchPath}?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

export function itemListJsonLd(name: string, items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: item.url,
    })),
  };
}

export function faqJsonLd(items: Array<{ q: string; a: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function entitySeoTitle(name: string, locale: Locale, stored?: string | null) {
  if (locale === "en") return `${name}: trends, growth and AI developer analysis`;
  return stored || `${name}: tendencias, crecimiento y análisis para developers`;
}

export function entitySeoDescription(name: string, locale: Locale, stored?: string | null) {
  if (locale === "en") {
    return `Track ${name} growth, developer value and Radar Score. AI news and analysis for developers on AI Dev Radar.`;
  }
  return (
    stored ||
    `Sigue el crecimiento, el valor para developers y el Radar Score de ${name}. Novedades de IA en AI Dev Radar.`
  );
}

export function toolSeoTitle(name: string, locale: Locale, stored?: string | null) {
  if (stored && stored.trim()) return stored.trim();
  if (locale === "en") return `${name} Pricing, Free Tier, Limits & Alternatives`;
  return `${name}: precios, plan gratuito, límites y alternativas`;
}

export function toolSeoDescription(
  name: string,
  locale: Locale,
  input: {
    purpose?: string | null;
    verifiedAt?: string | null;
    stored?: string | null;
  },
) {
  if (input.stored && input.stored.trim()) return input.stored.trim();
  const purpose = (input.purpose ?? "").trim();
  const parsed = input.verifiedAt ? new Date(input.verifiedAt) : null;
  const date =
    parsed && !Number.isNaN(parsed.getTime())
      ? new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-ES", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }).format(parsed)
      : null;
  if (locale === "en") {
    const head = purpose
      ? `${name}: ${purpose.replace(/\.$/, "")}.`
      : `${name} pricing, free tier and limits for developers.`;
    const pricing = "Verified pricing and free-tier limits on AI Dev Radar — we do not invent numbers.";
    const verified = date ? ` Last verified ${date}.` : "";
    return `${head} ${pricing}${verified}`.slice(0, 320);
  }
  const head = purpose
    ? `${name}: ${purpose.replace(/\.$/, "")}.`
    : `Precios, plan gratuito y límites de ${name} para developers.`;
  const pricing = "Precios verificados y límites del plan gratuito en AI Dev Radar; no inventamos cifras.";
  const verified = date ? ` Última verificación: ${date}.` : "";
  return `${head} ${pricing}${verified}`.slice(0, 320);
}
