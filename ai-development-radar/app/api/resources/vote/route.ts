import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getSql, withDbTimeout } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SALT = process.env.VOTE_SALT || "aidevradar-vote-salt";

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get("x-real-ip") ||
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

function hashIp(ip: string): string {
  return createHash("sha256").update(`${SALT}:${ip}`).digest("hex");
}

export async function POST(request: Request) {
  let slug = "";
  try {
    const body = (await request.json()) as { slug?: unknown };
    slug = typeof body?.slug === "string" ? body.slug.trim() : "";
  } catch {
    return NextResponse.json({ ok: false, error: "bad request" }, { status: 400 });
  }
  if (!slug) return NextResponse.json({ ok: false, error: "missing slug" }, { status: 400 });

  const ipHash = hashIp(getClientIp(request));
  const sql = getSql();

  type VoteOutcome =
    | { status: "ok"; votes: number }
    | { status: "already_voted"; votes: number }
    | { status: "not_found"; votes: number }
    | { status: "error"; votes: number };

  const result = await withDbTimeout<VoteOutcome>(
    async () => {
      const rows = await sql<{ id: string; votes: number }[]>`
        select id, votes from public.design_resources
        where slug = ${slug} and active = true
        limit 1
      `;
      const resource = rows[0];
      if (!resource) return { status: "not_found", votes: 0 };

      const inserted = await sql<{ id: string }[]>`
        insert into public.design_resource_votes (resource_id, ip_hash)
        values (${resource.id}::uuid, ${ipHash})
        on conflict (resource_id, ip_hash) do nothing
        returning id
      `;

      if (inserted.length === 0) {
        return { status: "already_voted", votes: Number(resource.votes) };
      }

      const updated = await sql<{ votes: number }[]>`
        update public.design_resources
        set votes = votes + 1
        where id = ${resource.id}::uuid
        returning votes
      `;
      return { status: "ok", votes: Number(updated[0]?.votes ?? resource.votes + 1) };
    },
    { status: "error", votes: 0 },
  );

  if (result.status === "not_found") {
    return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  }
  if (result.status === "error") {
    return NextResponse.json({ ok: false, error: "error" }, { status: 500 });
  }
  if (result.status === "already_voted") {
    return NextResponse.json({ ok: false, alreadyVoted: true, votes: result.votes });
  }
  return NextResponse.json({ ok: true, votes: result.votes });
}
