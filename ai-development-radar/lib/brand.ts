export const BRAND_NAME = "AI Dev Radar";
export const BRAND_DOMAIN = "aidevradar.com";
export const BRAND_EMAIL = "radar@aidevradar.com";
export const PRODUCTION_SITE_URL = "https://aidevradar.com";

/** Palette from the Stitch editorial design system. */
export const BRAND_COLORS = {
  ink: "#111211",
  signal: "#F0BA63",
  beam: "#432C00",
  beamGlow: "#FFDEAE",
} as const;

export const BRAND = {
  name: BRAND_NAME,
  domain: BRAND_DOMAIN,
  url: PRODUCTION_SITE_URL,
  email: BRAND_EMAIL,
  legalName: "AI Dev Radar",
  logo: "/brand/logo.png",
  logoHeader: "/brand/logo-header.png",
  favicon: "/brand/favicon-192.png",
} as const;
