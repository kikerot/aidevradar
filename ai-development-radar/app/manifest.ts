import type { MetadataRoute } from "next";
import { BRAND_COLORS, BRAND_NAME } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND_NAME} — AI news for developers`,
    short_name: BRAND_NAME,
    description: "Daily AI news radar for developers: repos, skills, MCP and models.",
    start_url: "/",
    display: "standalone",
    background_color: BRAND_COLORS.ink,
    theme_color: BRAND_COLORS.ink,
    lang: "es",
    icons: [
      { src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/app-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
