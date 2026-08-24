import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { SiteFooter, SiteHeader } from "@/components/radar/site-header";
import { LanguageProvider } from "@/components/radar/language-provider";
import { JsonLd } from "@/components/radar/json-ld";
import { BRAND_NAME } from "@/lib/brand";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { htmlLang } from "@/lib/i18n/routing";
import { PAGE_COPY, siteJsonLd } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  display: "swap",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07080c",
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
    openGraph: {
      siteName: BRAND_NAME,
      locale: locale === "en" ? "en_US" : "es_ES",
      type: "website",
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
    <html lang={htmlLang(locale)} className="dark" suppressHydrationWarning>
      <body className={`${geistSans.className} min-h-screen bg-[#07080c] text-zinc-100 antialiased`}>
        <JsonLd data={siteJsonLd(locale)} />
        <LanguageProvider initialLocale={locale}>
          <SiteHeader />
          {children}
          <SiteFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
