export const BRAND_NAME = "AI Dev Radar";
export const BRAND_DOMAIN = "aidevradar.com";
export const BRAND_EMAIL = "radar@aidevradar.com";
export const PRODUCTION_SITE_URL = "https://aidevradar.com";

/** Colors sampled from icons/logo.png (cyan → indigo) and icons/favicon.png. */
export const BRAND_COLORS = {
  ink: "#05060f",
  signal: "#00A8FF",
  beam: "#6D4AFF",
  beamGlow: "#C4B5FD",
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
