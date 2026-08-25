import { createClient } from "@supabase/supabase-js";

const FETCH_TIMEOUT_MS = 8_000;

function unavailableResponse(message: string, status = 503) {
  return new Response(JSON.stringify({ message, code: "SUPABASE_UNAVAILABLE" }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function publicFetch(input: RequestInfo | URL, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(input, { ...init, signal: controller.signal });
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return unavailableResponse(`Supabase unavailable (${response.status})`, response.status || 503);
    }
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "fetch failed";
    return unavailableResponse(message);
  } finally {
    clearTimeout(timeout);
  }
}

export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: publicFetch,
    },
  });
}
