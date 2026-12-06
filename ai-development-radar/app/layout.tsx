import type { Metadata, Viewport } from "next";
import { Bitter, Geist, Geist_Mono } from "next/font/google";
import { ConsentProvider } from "@/components/radar/consent/consent-provider";
import { SiteFooter } from "@/components/radar/site-footer";
import { SiteHeader } from "@/components/radar/site-header";
import { LanguageProvider } from "@/components/radar/language-provider";
import { ThemeProvider } from "@/components/radar/theme-provider";
import { JsonLd } from "@/components/radar/json-ld";
import { BRAND_COLORS, BRAND_NAME } from "@/lib/brand";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { htmlLang } from "@/lib/i18n/routing";
import { PAGE_COPY, siteJsonLd } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

// Stay close to the Supabase project (eu-west-3) to avoid cross-region query timeouts.
export const preferredRegion = "cdg1";

const display = Bitter({
  variable: "--font-display",
  display: "swap",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const sans = Geist({
  variable: "--font-sans",
  display: "swap",
  subsets: ["latin"],
});

const mono = Geist_Mono({
  variable: "--font-mono",
  display: "swap",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F5F0" },
    { media: "(prefers-color-scheme: dark)", color: BRAND_COLORS.ink },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = PAGE_COPY.home[locale];
  const site = getSiteUrl();
  return {
    metadataBase: new URL(site),
    title: {
      default: `${copy.title} | ${BRAND_NAME}`,
      template: `%s · ${BRAND_NAME}`,
    },
    description: copy.description,
    applicationName: BRAND_NAME,
    category: locale === "en" ? "AI news for developers" : "Novedades de IA para desarrolladores",
    icons: {
      icon: [
        { url: "/brand/favicon.svg?v=4", type: "image/svg+xml" },
        { url: "/brand/favicon-16.png?v=4", sizes: "16x16", type: "image/png" },
        { url: "/brand/favicon-32.png?v=4", sizes: "32x32", type: "image/png" },
        { url: "/brand/favicon-48.png?v=4", sizes: "48x48", type: "image/png" },
        { url: "/brand/favicon-192.png?v=4", sizes: "192x192", type: "image/png" },
        { url: "/brand/favicon-512.png?v=4", sizes: "512x512", type: "image/png" },
      ],
      shortcut: "/favicon.ico?v=4",
      apple: [{ url: "/brand/apple-touch-icon.png?v=4", sizes: "180x180", type: "image/png" }],
    },
    openGraph: {
      siteName: BRAND_NAME,
      locale: locale === "en" ? "en_US" : "es_ES",
      type: "website",
    },
    alternates: {
      types: {
        "application/rss+xml": `${site}/rss.xml`,
      },
    },
    twitter: {
      card: "summary_large_image",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getRequestLocale();
  return (
    <html lang={htmlLang(locale)} suppressHydrationWarning>
      <body className={`${display.variable} ${sans.variable} ${mono.variable} ${sans.className} min-h-screen font-sans text-on-surface`}>
        <ThemeProvider>
          <JsonLd data={siteJsonLd(locale)} />
          <LanguageProvider initialLocale={locale}>
            <ConsentProvider>
              <SiteHeader />
              {children}
              <SiteFooter />
            </ConsentProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
