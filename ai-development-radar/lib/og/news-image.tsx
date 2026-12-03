import { ImageResponse } from "next/og";
import { getNewsBySlug } from "@/lib/radar/server";
import { newsEditorial } from "@/lib/radar/news-map";
import { BRAND_COLORS, BRAND_NAME } from "@/lib/brand";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function newsOpenGraphImage(slug: string) {
  const story = await getNewsBySlug(slug);
  const { headline, summary } = story
    ? newsEditorial(story, "es")
    : { headline: "AI news for developers", summary: "" };

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: BRAND_COLORS.ink,
          backgroundImage:
            "radial-gradient(ellipse 80% 50% at 0% 0%, rgba(0,168,255,0.22), transparent 55%), radial-gradient(ellipse 70% 45% at 100% 100%, rgba(109,74,255,0.28), transparent 50%)",
          color: "white",
          padding: 72,
        }}
      >
        <div style={{ display: "flex", gap: 18, fontSize: 28, letterSpacing: 4, textTransform: "uppercase" }}>
          <span style={{ color: BRAND_COLORS.signal }}>AI News</span>
          <span style={{ color: "#71717a" }}>· verificado para developers</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 58, fontWeight: 700, lineHeight: 1.15 }}>{headline}</div>
          <div style={{ fontSize: 30, color: "#d4d4d8", lineHeight: 1.35 }}>
            {summary.length > 180 ? `${summary.slice(0, 177)}…` : summary}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#a1a1aa" }}>
          <span>Reproducible AI news</span>
          <span>{BRAND_NAME}</span>
        </div>
      </div>
    ),
    size,
  );
}
