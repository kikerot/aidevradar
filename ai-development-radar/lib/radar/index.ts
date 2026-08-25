export type {
  DailyRadarEdition,
  InstallDifficulty,
  ItemExtras,
  PriceChange,
  RadarCatalogItem,
  RadarDaily,
  RadarLevel,
  RadarMcp,
  RadarMetric,
  RadarModel,
  RadarNeighbor,
  RadarRecommendation,
  RadarRecommendationType,
  RadarRepository,
  RadarSkill,
  RadarVideoPick,
  TrendStatus,
} from "@/lib/radar/types";

// Client-safe helpers (no DB). Server data access: `@/lib/radar/server`.
export { parseDailyRadarVideos, toRadarVideo } from "@/lib/radar/video-map";

export { composeDailySignal, resolveDailySummary } from "@/lib/radar/compose-signal";

export {
  asNumber,
  asRecordArray,
  asString,
  buildEdition,
  collectIds,
  formatDelta,
  formatRadarDate,
  isSignificantPriceChange,
  isValidRadarDate,
  normalizePriority,
  normalizeRadarType,
  parseRecommendations,
  parseVideos,
  scoreLabel,
  trendFromScore,
} from "@/lib/radar/utils";

export {
  RADAR_LEVELS,
  RADAR_LEVEL_HINT_KEY,
  RADAR_LEVEL_ICON,
  RADAR_LEVEL_MESSAGE_KEY,
  RADAR_LEVEL_RANGE,
  RADAR_LEVEL_SAMPLE_SCORE,
  hypeBand,
  isBreakout,
  radarLevelFrom,
  radarLevelFromScore,
  radarLevelMessageKey,
  videoLevelMessageKey,
} from "@/lib/radar/levels";

export type { BreakoutSignals } from "@/lib/radar/levels";
