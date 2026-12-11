import postgres from "postgres";
import "server-only";

const QUERY_TIMEOUT_MS = 10_000;

declare global {
  // eslint-disable-next-line no-var
  var __radarSql: ReturnType<typeof postgres> | undefined;
}

function createSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("Missing DATABASE_URL");
  }
  return postgres(url, {
    // Serverless functions multiply connections; keep the pool small against Supabase's pooler.
    max: 8,
    idle_timeout: 20,
    connect_timeout: 8,
    prepare: false,
  });
}

export function getSql() {
  if (!globalThis.__radarSql) {
    globalThis.__radarSql = createSql();
  }
  return globalThis.__radarSql;
}

export function isSoftDbError(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error && "message" in error
        ? String((error as { message?: unknown }).message ?? "")
        : String(error ?? "");
  const code =
    typeof error === "object" && error && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : "";
  if (!msg && !code) return false;
  return (
    code === "ECONNREFUSED" ||
    code === "ETIMEDOUT" ||
    code === "ENOTFOUND" ||
    code === "57P01" ||
    code === "57P03" ||
    code === "53300" ||
    code === "08006" ||
    code === "08001" ||
    msg.includes("connect") ||
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("aborted") ||
    msg.includes("ECONNREFUSED") ||
    msg.includes("does not exist") ||
    msg.includes("relation") ||
    msg.includes("Missing DATABASE_URL")
  );
}

export function onDbError<T>(error: unknown, fallback: T): T {
  if (isSoftDbError(error)) {
    console.warn(
      "Postgres unavailable:",
      error instanceof Error ? error.message.slice(0, 160) : String(error).slice(0, 160),
    );
    return fallback;
  }
  throw error;
}

/** Run a query with a hard wall-clock timeout so page renders never hang. */
export async function withDbTimeout<T>(work: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await Promise.race([
      work(),
      new Promise<T>((_, reject) => {
        setTimeout(() => reject(new Error("query timeout")), QUERY_TIMEOUT_MS);
      }),
    ]);
  } catch (error) {
    return onDbError(error, fallback);
  }
}

/**
 * Same timeout, but propagates database failures instead of returning a
 * fallback. Use it when a null fallback would turn a transient DB error into a
 * 404 (detail pages, daily editions).
 */
export async function withDbTimeoutStrict<T>(work: () => Promise<T>): Promise<T> {
  return await Promise.race([
    work(),
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error("query timeout")), QUERY_TIMEOUT_MS);
    }),
  ]);
}
