import { ImageResponse } from "next/og";
import { getItemBySlug } from "@/lib/radar/server";
import { BRAND_COLORS, BRAND_NAME } from "@/lib/brand";
import type { RadarType } from "@/lib/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TYPE_LABEL: Record<RadarType, string> = {
  repo: "Repository",
  skill: "Skill",
  mcp: "MCP",
  llm: "Model",
  video: "Video",
  tool: "Tool",
};

export async function entityOpenGraphImage(type: RadarType, slug: string) {
  const item = await getItemBySlug(type, slug);
  const score = item?.radar_score == null ? "—" : String(Math.round(Number(item.radar_score)));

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
        <div style={{ fontSize: 28, letterSpacing: 6, color: BRAND_COLORS.signal, textTransform: "uppercase" }}>
          {TYPE_LABEL[type]}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 700 }}>{item?.name ?? slug}</div>
          <div style={{ fontSize: 36, color: "#d4d4d8" }}>Radar Score</div>
          <div style={{ fontSize: 84, fontWeight: 700, color: BRAND_COLORS.signal }}>{score} / 100</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#a1a1aa" }}>
          <span>AI news for developers</span>
          <span>{BRAND_NAME}</span>
        </div>
      </div>
    ),
    size,
  );
}
