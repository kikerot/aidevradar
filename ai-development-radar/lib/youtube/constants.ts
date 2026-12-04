/** Búsquedas orientadas a tutoriales / novedades de tooling (no hype genérico). */
export const YOUTUBE_RADAR_QUERIES = [
  'tutorial OR "how to" OR guía ("Claude Code" OR Cursor OR Copilot OR Codex)',
  '("agent skills" OR "Claude skills" OR MCP) (tutorial OR explainer OR "how to" OR guía)',
  '("Gemini" OR "OpenAI" OR Claude) (modelo OR model OR API) (novedades OR release OR tutorial OR "how to")',
  'n8n (tutorial OR "how to" OR guía OR MCP OR agent OR automatización OR automation)',
  '("local LLM" OR Ollama OR "coding agent") (tutorial OR setup OR "how to" OR guía)',
] as const;

/** Canales ES de referencia: siempre se monitorizan (ventana semanal). */
export const YOUTUBE_SEED_CHANNELS = [
  { id: "UC8LeXCWOalN8SxlrPcG-PaQ", handle: "midudev", name: "midudev" },
  { id: "UC4FHiPgS1KXkUMx3dxBUtPg", handle: "HolaMundoDev", name: "HolaMundo" },
  { id: "UCxPD7bsocoAMq8Dj18kmGyQ", handle: "mouredev", name: "MoureDev" },
  { id: "UCX9NJ471o7Wie1DQe94RVIg", handle: "Fazt", name: "Fazt" },
  { id: "UCMn28O1sQGochG94HdlthbA", handle: "FaztCode", name: "Fazt Code" },
  { id: "UCVsiHnTNORDqa9558-x9RSw", handle: "FatzDev", name: "Fatz Dev" },
  { id: "UCl5-lvQyfILb-l2abPk4Ntg", handle: "la_inteligencia_artificial", name: "Inteligencia Artificial" },
  { id: "UCOTko-zmnQTcOxSRdg5_uOQ", handle: "dotCSVlab", name: "Dot CSV Lab" },
  { id: "UCy5znSnfMsDwaLlROnZ7Qbg", handle: "DotCSV", name: "Dot CSV" },
  { id: "UCeHLJ4KCTC9GT5afsl9DY7A", handle: "Jorge_Marfil", name: "Jorge Marfil" },
  { id: "UCCJlFHWLtyoILfWLjtlyc7Q", handle: "jorgemarfil_ia", name: "Marfil Lab" },
  { id: "UCwYlw2jpIeEC7l9bH9BQMZQ", handle: "EugeOller", name: "Euge Oller" },
] as const;

/** Idiomas de contenido admitidos en revisión / listados públicos. */
export const YOUTUBE_ALLOWED_CONTENT_LANGS = ["en", "es"] as const;

export const YOUTUBE_SEARCH_WINDOW_HOURS = 48;
/** Ventana para canales seed + sección "nuevos" en UI (semana). */
export const YOUTUBE_SEED_WINDOW_HOURS = 336;
export const YOUTUBE_RECENT_WINDOW_HOURS = 168;
export const YOUTUBE_INTENSIVE_MONITOR_HOURS = 48;
export const YOUTUBE_SNAPSHOT_INTERVAL_HOURS = 3;
/** Shorts / microcontenido: se descartan del radar. */
export const YOUTUBE_SHORT_MAX_SECONDS = 180;
/** Mínimo para tutoriales / novedades útiles (3 min). */
export const YOUTUBE_MIN_CONTENT_SECONDS = 180;
export const YOUTUBE_SEARCH_MAX_RESULTS = 25;
/** Tipos de contenido que la UI prioriza tras Gemini. */
export const YOUTUBE_PREFERRED_CONTENT_TYPES = [
  "tutorial",
  "explainer",
  "demo",
  "news",
] as const;
export const YOUTUBE_SEED_MAX_RESULTS = 8;
export const YOUTUBE_VIDEOS_BATCH_SIZE = 50;
export const YOUTUBE_CHANNELS_BATCH_SIZE = 50;
export const YOUTUBE_CHANNEL_BASELINE_TTL_DAYS = 7;
export const YOUTUBE_CHANNEL_BASELINE_SAMPLE = 8;
export const YOUTUBE_LLM_CANDIDATE_LIMIT = 15;
export const YOUTUBE_DAILY_VIDEO_LIMIT = 3;
export const YOUTUBE_HOME_VIDEO_LIMIT = 3;
export const YOUTUBE_MIN_PUBLIC_RELEVANCE = 40;
/** Umbral "trending"; si no hay suficientes, la UI hace fallback por impact. */
export const YOUTUBE_TRENDING_MIN_RADAR = 60;

export const YOUTUBE_COMMENT_WEIGHT = 4;

export const YOUTUBE_IMPACT_WEIGHTS = {
  viewsPerHour: 0.3,
  growth: 0.2,
  engagement: 0.15,
  channel: 0.15,
  recency: 0.1,
  relevance: 0.1,
} as const;

export const YOUTUBE_RADAR_WEIGHTS = {
  impact: 0.6,
  relevance: 0.4,
} as const;

export const YOUTUBE_SCORE_CAPS = {
  viewsPerHour: 20_000,
  growthVelocity: 15_000,
  engagementRate: 0.08,
  channelMultiplier: 10,
  recencyHours: YOUTUBE_SEARCH_WINDOW_HOURS,
} as const;

export const YOUTUBE_BREAKOUT = {
  minRadarScore: 95,
  viewsPerHour: 8_000,
  acceleration: 2_500,
  channelMultiplier: 5,
  engagementRate: 0.06,
} as const;

export const YOUTUBE_BEST_EXPLANATION = {
  minRelevance: 90,
  maxImpact: 88,
  minRadarScore: 70,
} as const;
