import "server-only";

import { getSql, withDbTimeout } from "@/lib/db";
import {
  METHODOLOGY_WEIGHTS,
  methodologyWeightsSnapshot,
  type MethodologyWeightsSnapshot,
} from "@/lib/methodology/weights";

export type MethodologyVersion = {
  version: string;
  effectiveAt: string;
  publishedAt: string;
  changelogEs: string;
  changelogEn: string;
  weightsSnapshot: MethodologyWeightsSnapshot;
};

export type MethodologyContent = {
  version: MethodologyVersion;
  /** Live TS constants — audit compares against DB snapshot when present. */
  liveWeights: MethodologyWeightsSnapshot;
};

type MethodologyRow = {
  version: string;
  effective_at: Date | string;
  published_at: Date | string;
  changelog_es: string;
  changelog_en: string;
  weights_snapshot: MethodologyWeightsSnapshot | null;
};

function mapRow(row: MethodologyRow): MethodologyVersion {
  return {
    version: row.version,
    effectiveAt:
      row.effective_at instanceof Date ? row.effective_at.toISOString() : String(row.effective_at),
    publishedAt:
      row.published_at instanceof Date ? row.published_at.toISOString() : String(row.published_at),
    changelogEs: row.changelog_es,
    changelogEn: row.changelog_en,
    weightsSnapshot: row.weights_snapshot ?? methodologyWeightsSnapshot(),
  };
}

const FALLBACK_VERSION: MethodologyVersion = {
  version: "1.0.0",
  effectiveAt: "2026-08-26T00:00:00.000Z",
  publishedAt: "2026-08-26T00:00:00.000Z",
  changelogEs: "Versión inicial documentada desde constantes de producción.",
  changelogEn: "Initial version documented from production constants.",
  weightsSnapshot: methodologyWeightsSnapshot(),
};

export async function getCurrentMethodology(): Promise<MethodologyContent> {
  const liveWeights = METHODOLOGY_WEIGHTS;
  const version = await withDbTimeout(async () => {
    const sql = getSql();
    const rows = await sql<MethodologyRow[]>`
      select version, effective_at, published_at, changelog_es, changelog_en, weights_snapshot
      from public.methodology_versions
      where is_current = true
      order by published_at desc
      limit 1
    `;
    return rows[0] ? mapRow(rows[0]) : FALLBACK_VERSION;
  }, FALLBACK_VERSION);

  return { version, liveWeights };
}
