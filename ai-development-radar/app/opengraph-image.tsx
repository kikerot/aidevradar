import { ImageResponse } from "next/og";
import { BRAND_COLORS, BRAND_NAME } from "@/lib/brand";

export const alt = "AI Development Radar — novedades de IA para desarrolladores";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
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
          color: "#F1EEE6",
          padding: 64,
          border: "1px solid #272826",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 10, height: 10, borderRadius: 99, background: BRAND_COLORS.signal }} />
            <span style={{ fontSize: 22 }}>{BRAND_NAME}</span>
          </div>
          <span style={{ fontSize: 18, color: "#ACABA9" }}>Edición diaria</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 68, lineHeight: 1.05 }}>
            Novedades de IA para desarrolladores
          </div>
          <div style={{ fontSize: 26, color: "#ACABA9" }}>
            Verificado, medido y reproducible
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, color: "#ACABA9" }}>
          <span>aidevradar.com</span>
          <span>Datos y fuentes públicas</span>
        </div>
      </div>
    ),
    size,
  );
}
