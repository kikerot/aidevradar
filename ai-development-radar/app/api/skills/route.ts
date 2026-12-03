import { timingSafeEqual } from "node:crypto";
import { getVercelOidcToken } from "@vercel/oidc";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_VIEWS = new Set(["trending", "hot", "all-time"]);

function authorize(request: Request): boolean {
  const expected = process.env.RADAR_PROXY_SECRET;
  const received = request.headers.get("x-radar-secret");
  if (!expected || !received) {
    return false;
  }

  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

/**
 * Proxy to skills.sh using Vercel OIDC.
 * Requires a Vercel deployment with OIDC Federation enabled — not available on the VPS Node runtime.
 */
export async function GET(request: Request) {
  if (!authorize(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const requestedView = url.searchParams.get("view") || "trending";
  const view = ALLOWED_VIEWS.has(requestedView) ? requestedView : "trending";
  const perPage = Math.min(Number(url.searchParams.get("per_page")) || 100, 500);

  let token: string;
  try {
    token = await getVercelOidcToken();
  } catch {
    return Response.json(
      {
        error: "oidc_unavailable",
        message:
          "Vercel OIDC token is not available. Point SKILLS_PROXY_URL at a Vercel deploy of this app with OIDC enabled.",
      },
      { status: 503 },
    );
  }

  const response = await fetch(
    `https://skills.sh/api/v1/skills?view=${view}&per_page=${perPage}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  const data = await response.json().catch(() => ({
    error: "invalid_upstream",
    message: "skills.sh did not return JSON.",
  }));

  return Response.json(data, { status: response.status });
}
