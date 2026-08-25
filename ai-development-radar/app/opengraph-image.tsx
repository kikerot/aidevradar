import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { BRAND_COLORS, BRAND_NAME } from "@/lib/brand";

export const alt = "AI Dev Radar — novedades de IA para desarrolladores / AI news for developers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public/brand/logo-header.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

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
        {/* OG canvas: next/image is not available inside ImageResponse. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={360} height={72} alt="" />
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>
            Novedades de IA para desarrolladores
          </div>
          <div style={{ fontSize: 32, color: "#a1a1aa" }}>AI news for developers</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: BRAND_COLORS.signal }}>
          <span>aidevradar.com</span>
          <span>{BRAND_NAME}</span>
        </div>
      </div>
    ),
    size,
  );
}
