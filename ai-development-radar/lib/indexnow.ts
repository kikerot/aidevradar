import "server-only";
import { getSiteUrl } from "@/lib/site";

// IndexNow key — public by design. Search engines verify ownership by fetching
// `/<key>.txt`, so it must match the committed file at public/<key>.txt exactly.
// Do not rotate it without updating that file too.
export const INDEXNOW_KEY = "5f2c9e8a4b7d1f3c6a9e2b8d4f7c1a5e";

const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

export type IndexNowResult = { ok: boolean; status: number; detail: string };

/**
 * Submit URLs to the IndexNow shared endpoint (Bing, Seznam, Naver, Yandex).
 * IndexNow only accepts "changed" URLs, so callers should pass a small, fresh set.
 */
export async function submitToIndexNow(urls: string[]): Promise<IndexNowResult> {
  if (!urls.length) return { ok: true, status: 0, detail: "no urls" };

  const site = getSiteUrl();
  const host = new URL(site).host;

  const payload = {
    host,
    key: INDEXNOW_KEY,
    keyLocation: `${site}/${INDEXNOW_KEY}.txt`,
    urlList: urls,
  };

  try {
    const res = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, detail: text.slice(0, 200) };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}
