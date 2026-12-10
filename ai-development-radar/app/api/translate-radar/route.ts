import { NextResponse } from "next/server";
import { backfillDailyEn } from "@/lib/radar/translate-en";

export const maxDuration = 120;

// Authorized by either:
// - Vercel cron (Authorization: Bearer $CRON_SECRET), or
// - the existing revalidation webhook convention (x-radar-secret: $REVALIDATE_SECRET).
function isAuthorized(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && request.headers.get("authorization") === `Bearer ${cronSecret}`) {
    return true;
  }
  const secret = process.env.REVALIDATE_SECRET;
  if (secret && request.headers.get("x-radar-secret") === secret) {
    return true;
  }
  return false;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await backfillDailyEn(2);
  return NextResponse.json({ ok: true, ...result });
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await backfillDailyEn(2);
  return NextResponse.json({ ok: true, ...result });
}
