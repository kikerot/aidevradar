import { NEWS_SCORE_WEIGHTS } from "@/lib/news/constants";
import { TOOL_SCORE_WEIGHTS } from "@/lib/tools/constants";
import { CATALOG_FAMILY_WEIGHTS, sumWeightRecord } from "@/lib/methodology/weights";
import { YOUTUBE_IMPACT_WEIGHTS, YOUTUBE_RADAR_WEIGHTS } from "@/lib/youtube/constants";

function assertSum(label: string, record: Record<string, number>, expected: number) {
  const total = sumWeightRecord(record);
  if (total !== expected) {
    console.error(`${label}: expected ${expected}, got ${total}`);
    process.exitCode = 1;
  }
}

function assertApproxSum(label: string, record: Record<string, number>, expected: number) {
  const total = Object.values(record).reduce((a, b) => a + b, 0);
  if (Math.abs(total - expected) > 0.001) {
    console.error(`${label}: expected ~${expected}, got ${total}`);
    process.exitCode = 1;
  }
}

assertSum("toolScore", TOOL_SCORE_WEIGHTS, 100);
assertSum("catalog.repoMcpLlmSkill", CATALOG_FAMILY_WEIGHTS.repoMcpLlmSkill, 100);
assertSum("newsImpact", NEWS_SCORE_WEIGHTS, 100);
assertApproxSum("youtubeImpact", YOUTUBE_IMPACT_WEIGHTS, 1);
assertApproxSum("youtubeRadar", YOUTUBE_RADAR_WEIGHTS, 1);

if (process.exitCode) {
  console.error("Methodology weight audit failed.");
} else {
  console.log("Methodology weight audit passed.");
}
