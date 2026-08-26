import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const secret = request.headers.get("x-radar-secret");
  if (!process.env.REVALIDATE_SECRET || secret !== process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/trending");
  revalidatePath("/new");
  revalidatePath("/rising");
  revalidatePath("/repositories");
  revalidatePath("/skills");
  revalidatePath("/mcp");
  revalidatePath("/models");
  revalidatePath("/tools");
  revalidatePath("/news");
  revalidatePath("/price-drops");
  revalidatePath("/radar");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ revalidated: true, at: new Date().toISOString() });
}
