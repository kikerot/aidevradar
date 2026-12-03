import { formatCompact, formatPct, formatUsd } from "@/lib/site";
import type { Locale } from "@/lib/i18n";
import type {
  DailyRadarEdition,
  PriceChange,
  RadarMcp,
  RadarModel,
  RadarRepository,
  RadarSkill,
  RadarVideoPick,
} from "@/lib/radar/types";

type SignalSource = Pick<
  DailyRadarEdition,
  "radar_date" | "title" | "repos" | "skills" | "mcps" | "llms" | "videos" | "tools" | "price_changes" | "try_this_week"
>;

function displayName(name: string) {
  const trimmed = name.trim();
  if (!trimmed.includes("/")) return trimmed;
  const parts = trimmed.split("/").filter(Boolean);
  return parts[parts.length - 1] || trimmed;
}

function why(item: { why_it_matters?: string | null; selection_reason?: string | null; summary?: string | null; description?: string | null }) {
  return (item.why_it_matters || item.selection_reason || item.summary || item.description || "").trim();
}

function delta(value: number | null | undefined, locale: Locale) {
  if (value == null || Number.isNaN(Number(value))) return null;
  const n = Number(value);
  const compact = formatCompact(Math.abs(n), locale);
  if (n > 0) return `+${compact}`;
  if (n < 0) return `−${compact}`;
  return compact;
}

function repoSignal(item: RadarRepository, locale: Locale) {
  const week = delta(item.stars_gained_7d, locale);
  if (week) return locale === "en" ? `${week} stars this week` : `${week} ⭐ esta semana`;
  const day = delta(item.stars_gained_24h, locale);
  if (day) return locale === "en" ? `${day} stars in 24h` : `${day} ⭐ en 24h`;
  const growth = item.growth_percentage != null ? formatPct(item.growth_percentage) : null;
  if (growth && growth !== "—") return locale === "en" ? `${growth} growth` : `${growth} de crecimiento`;
  return null;
}

function skillSignal(item: RadarSkill, locale: Locale) {
  const gained = delta(item.installs_gained, locale);
  if (gained) return locale === "en" ? `${gained} installs in 24h` : `${gained} instalaciones en 24h`;
  if (item.installs != null) {
    const total = formatCompact(item.installs, locale);
    return locale === "en" ? `${total} installs` : `${total} instalaciones`;
  }
  return null;
}

function listJoin(names: string[], locale: Locale) {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  const last = names[names.length - 1];
  const head = names.slice(0, -1).join(", ");
  return locale === "en" ? `${head} and ${last}` : `${head} y ${last}`;
}

function themeOf(source: SignalSource, locale: Locale) {
  const blob = [
    ...source.repos,
    ...source.skills,
    ...source.mcps,
    ...source.llms,
    ...source.videos,
    ...source.tools,
  ]
    .map((item) => `${item.name} ${why(item)}`)
    .join(" ")
    .toLowerCase();

  if (/mcp|memory|memoria|plugin|skill|agent|agente|secret|hsm|observab/.test(blob)) {
    return locale === "en"
      ? "the shift from chat-with-code toward infrastructure around agents: memory, skills, MCP and models that can run longer tasks"
      : "el paso de “chat con código” a infraestructura alrededor de agentes: memoria, skills, MCP y modelos pensados para tareas largas";
  }
  if (/price|precio|free|gratis|cost/.test(blob) || source.price_changes.length) {
    return locale === "en"
      ? "cost and availability: which models got cheaper, which stay free, and what is actually being used"
      : "coste y disponibilidad: qué modelos han bajado de precio, cuáles siguen gratis y dónde están experimentando ahora mismo los developers";
  }
  return locale === "en"
    ? "practical signal for builders, ranked by real adoption instead of hype"
    : "la señal práctica para builders, ordenada por adopción real y no por hype";
}

function repoLine(item: RadarRepository, locale: Locale) {
  const name = displayName(item.name);
  const signal = repoSignal(item, locale);
  const reason = why(item);
  if (signal && reason) return `${name} (${signal}): ${reason}`;
  if (signal) return `${name} (${signal})`;
  if (reason) return `${name}: ${reason}`;
  return name;
}

function skillLine(item: RadarSkill, locale: Locale) {
  const name = displayName(item.name);
  const signal = skillSignal(item, locale);
  const reason = why(item);
  if (signal && reason) return `${name} (${signal}): ${reason}`;
  if (signal) return `${name} (${signal})`;
  if (reason) return `${name}: ${reason}`;
  return name;
}

function mcpLine(item: RadarMcp) {
  const name = displayName(item.name);
  const reason = why(item);
  return reason ? `${name}: ${reason}` : name;
}

function modelLine(item: RadarModel, locale: Locale) {
  const name = displayName(item.name);
  const bits = [
    item.provider,
    item.weekly_rank ? `#${item.weekly_rank}` : null,
    item.is_free === true ? (locale === "en" ? "free" : "gratis") : null,
    item.price_input != null ? `${formatUsd(item.price_input)} / 1M in` : null,
  ].filter(Boolean);
  const reason = why(item);
  const head = bits.length ? `${name} (${bits.join(" · ")})` : name;
  return reason ? `${head}: ${reason}` : head;
}

function videoLine(item: RadarVideoPick, locale: Locale) {
  const name = displayName(item.name);
  const signal =
    item.views_per_hour != null
      ? locale === "en"
        ? `${formatCompact(item.views_per_hour, locale)} views/hour`
        : `${formatCompact(item.views_per_hour, locale)} views/h`
      : null;
  const reason = why(item);
  if (signal && reason) return `${name} (${signal}): ${reason}`;
  if (signal) return `${name} (${signal})`;
  if (reason) return `${name}: ${reason}`;
  return name;
}

function toolLine(item: DailyRadarEdition["tools"][number]) {
  const name = displayName(item.name);
  const bits = [
    item.pricing_summary,
    item.latest_change,
    item.percentage_change != null ? formatPct(item.percentage_change) : null,
  ].filter(Boolean);
  const reason = why(item);
  const head = bits.length ? `${name} (${bits.join(" · ")})` : name;
  return reason ? `${head}: ${reason}` : head;
}

function priceLine(item: PriceChange, locale: Locale) {
  const name = displayName(item.model);
  const change = item.input_change_percentage ?? item.output_change_percentage ?? item.change_percentage;
  const from = item.previous_input ?? item.previous_price;
  const to = item.current_input ?? item.current_price;
  const pct = change != null ? formatPct(change) : null;
  if (from != null && to != null) {
    const span = `${formatUsd(from)} → ${formatUsd(to)}`;
    return pct ? `${name}: ${span} (${pct})` : `${name}: ${span}`;
  }
  const reason = item.why_it_matters;
  if (pct && reason) return `${name} (${pct}): ${reason}`;
  if (pct) return locale === "en" ? `${name} moved ${pct}` : `${name} se movió ${pct}`;
  return reason ? `${name}: ${reason}` : name;
}

export function composeDailySignal(source: SignalSource, locale: Locale = "es"): string | null {
  const repos = source.repos.slice(0, 5);
  const skills = source.skills.slice(0, 5);
  const mcps = source.mcps.slice(0, 3);
  const models = source.llms.slice(0, 3);
  const videos = source.videos.slice(0, 3);
  const tools = source.tools.slice(0, 5);
  const prices = source.price_changes.slice(0, 3);
  const pick = source.try_this_week[0] ?? repos[0] ?? skills[0] ?? models[0] ?? mcps[0] ?? tools[0] ?? videos[0];

  if (!repos.length && !skills.length && !mcps.length && !models.length && !videos.length && !tools.length && !prices.length) {
    return null;
  }

  const paragraphs: string[] = [];
  const theme = themeOf(source, locale);
  const leadName = pick ? displayName(pick.name) : null;
  const leadWhy = pick ? why(pick) : "";

  if (locale === "en") {
    paragraphs.push(
      leadName
        ? `The clearest signal today is ${theme}. ${leadName} is the item I would look at first${leadWhy ? `: ${leadWhy}` : "."}`
        : `The clearest signal today is ${theme}.`,
    );
    if (repos.length) {
      paragraphs.push(
        `For repositories I am ranking real GitHub movement, not launch-week noise. ${repos.map((item) => repoLine(item, locale)).join(" ")}`,
      );
    }
    if (skills.length) {
      paragraphs.push(
        `Skills.sh is moving around reusable agent skills. ${skills.map((item) => skillLine(item, locale)).join(" ")}`,
      );
    }
    if (mcps.length) {
      paragraphs.push(
        `On the Official MCP Registry the interesting servers are less generic and more about memory, security or coordination. ${mcps.map(mcpLine).join(" ")}`,
      );
    }
    if (models.length) {
      paragraphs.push(
        `OpenRouter measures usage, not quality, so I treat it as an adoption signal. ${models.map((item) => modelLine(item, locale)).join(" ")}`,
      );
    }
    if (videos.length) {
      paragraphs.push(
        `On YouTube I am ranking impact for developers, not raw view count. ${videos.map((item) => videoLine(item, locale)).join(" ")}`,
      );
    }
    if (tools.length) {
      paragraphs.push(
        `On AI tools I only keep verified pricing and material product changes — no invented numbers. ${tools.map((item) => toolLine(item)).join(" ")}`,
      );
    }
    if (prices.length) {
      paragraphs.push(
        `Price and availability changes that actually matter: ${prices.map((item) => priceLine(item, locale)).join(" ")}`,
      );
    }
    if (leadName) {
      const rest = listJoin(
        [...repos, ...skills, ...models, ...tools, ...videos].slice(0, 4).map((item) => displayName(item.name)),
        locale,
      );
      paragraphs.push(
        `What I would try this week: start with ${leadName}${rest && rest !== leadName ? `, then keep ${rest} on the radar` : ""}. I would not chase another generic chat wrapper; the opportunity is in execution models, specialized skills, persistent context and MCP trust.`,
      );
    }
  } else {
    paragraphs.push(
      leadName
        ? `La señal más clara de hoy es ${theme}. ${leadName} es lo que investigaría primero${leadWhy ? `: ${leadWhy}` : "."}`
        : `La señal más clara de hoy es ${theme}.`,
    );
    if (repos.length) {
      paragraphs.push(
        `Para los repositorios he priorizado el movimiento real de GitHub, no el ruido de lanzamiento. ${repos.map((item) => repoLine(item, locale)).join(" ")}`,
      );
    }
    if (skills.length) {
      paragraphs.push(
        `Skills.sh muestra movimiento alrededor de skills reutilizables. ${skills.map((item) => skillLine(item, locale)).join(" ")}`,
      );
    }
    if (mcps.length) {
      paragraphs.push(
        `En el Official MCP Registry los servidores interesantes ya no son genéricos: van hacia memoria, seguridad o coordinación entre agentes. ${mcps.map(mcpLine).join(" ")}`,
      );
    }
    if (models.length) {
      paragraphs.push(
        `OpenRouter mide uso, no calidad, así que lo empleo como señal de adopción. ${models.map((item) => modelLine(item, locale)).join(" ")}`,
      );
    }
    if (videos.length) {
      paragraphs.push(
        `En YouTube priorizo repercusión real para developers, no las views brutas. ${videos.map((item) => videoLine(item, locale)).join(" ")}`,
      );
    }
    if (tools.length) {
      paragraphs.push(
        `En AI Tools solo cuento precios verificados y cambios de producto materiales: no invento cifras. ${tools.map((item) => toolLine(item)).join(" ")}`,
      );
    }
    if (prices.length) {
      paragraphs.push(
        `Cambios de precio y disponibilidad que sí importan: ${prices.map((item) => priceLine(item, locale)).join(" ")}`,
      );
    }
    if (leadName) {
      const rest = listJoin(
        [...repos, ...skills, ...models, ...tools, ...videos].slice(0, 4).map((item) => displayName(item.name)),
        locale,
      );
      paragraphs.push(
        `Qué probaría esta semana: empezaría por ${leadName}${rest && rest !== leadName ? ` y dejaría en el radar ${rest}` : ""}. No perseguiría otro wrapper de chat genérico; la oportunidad está en mejores modelos de ejecución, skills especializadas, contexto persistente y confianza MCP.`,
      );
    }
  }

  const text = paragraphs.map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n\n");
  const hasChanges = prices.length > 0 || tools.some((t) => t.latest_change || t.percentage_change != null);
  if (hasChanges) {
    const changesNote =
      locale === "en"
        ? "For the full verified change history (pricing, adoption spikes, releases), see the Changes feed — each signal includes type, magnitude and source."
        : "Para el histórico completo de cambios verificados (precios, picos de adopción, lanzamientos), consulta el feed de Cambios — cada señal incluye tipo, magnitud y fuente.";
    return [text, changesNote].filter(Boolean).join("\n\n") || null;
  }
  return text || null;
}

export function resolveDailySummary(source: SignalSource, locale: Locale, stored?: string | null) {
  const existing = stored?.trim();
  if (locale === "es" && existing) return existing;
  return composeDailySignal(source, locale) || existing || null;
}
