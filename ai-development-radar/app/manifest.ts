import type { MetadataRoute } from "next";
import { BRAND_NAME } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND_NAME} — AI news for developers`,
    short_name: BRAND_NAME,
    description: "Daily AI news radar for developers: repos, skills, MCP and models.",
    start_url: "/",
    display: "standalone",
    background_color: "#07080c",
    theme_color: "#07080c",
    lang: "es",
  };
}
