import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel manages its own server output; standalone is only for the Docker/VPS build.
  output: process.env.VERCEL ? undefined : "standalone",
  reactStrictMode: true,
  agentRules: false,
  serverExternalPackages: ["postgres"],
  images: {
    // Tool logos use <img> and only official-domain HTTPS hosts (lib/tools/logo.ts).
    // Do not add a wildcard CDN here.
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "yt3.ggpht.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.aidevradar.com" }],
        destination: "https://aidevradar.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
