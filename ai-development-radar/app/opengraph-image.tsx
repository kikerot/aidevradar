import { ImageResponse } from "next/og";
import { BRAND_NAME } from "@/lib/brand";

export const alt = "AI Dev Radar — novedades de IA para desarrolladores / AI news for developers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#07080c",
          color: "white",
          padding: 72,
        }}
      >
        <div
          style={{
            fontSize: 22,
            letterSpacing: 6,
            color: "#fbbf24",
            textTransform: "uppercase",
          }}
        >
          {BRAND_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>
            Novedades de IA para desarrolladores
          </div>
          <div style={{ fontSize: 32, color: "#a1a1aa" }}>AI news for developers</div>
        </div>
        <div style={{ fontSize: 24, color: "#a1a1aa" }}>aidevradar.com</div>
      </div>
    ),
    size,
  );
}
