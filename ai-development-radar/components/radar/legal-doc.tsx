import Link from "next/link";
import { Fragment } from "react";
import { BRAND_DOMAIN, BRAND_EMAIL, BRAND_NAME, PRODUCTION_SITE_URL } from "@/lib/brand";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import { getMessages, translate } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { withLocalePath } from "@/lib/i18n/routing";

const LEGAL_SECTIONS = ["identity", "purpose", "ip", "disclaimer", "affiliates", "links", "contact"] as const;
const PRIVACY_SECTIONS = ["principle", "collect", "contact", "cookies", "hosting", "updates"] as const;

function withMailto(text: string) {
  if (!text.includes(BRAND_EMAIL)) return text;
  return text.split(BRAND_EMAIL).map((part, index, parts) => (
    <Fragment key={index}>
      {part}
      {index < parts.length - 1 ? (
        <a href={`mailto:${BRAND_EMAIL}`} className="text-on-surface underline-offset-2 transition hover:text-on-surface hover:underline">
          {BRAND_EMAIL}
        </a>
      ) : null}
    </Fragment>
  ));
}

export async function LegalDoc({ doc }: { doc: "legal" | "privacy" }) {
  const locale = await getRequestLocale();
  const dict = getMessages(locale);
  const vars = {
    email: BRAND_EMAIL,
    name: BRAND_NAME,
    domain: BRAND_DOMAIN,
    url: PRODUCTION_SITE_URL,
    cookie: LOCALE_COOKIE,
  };
  const t = (key: string) => translate(dict, key, vars);
  const sections = doc === "legal" ? LEGAL_SECTIONS : PRIVACY_SECTIONS;
  const otherHref = doc === "legal" ? "/privacy" : "/legal";

  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">{t(`${doc}.kicker`)}</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-on-surface">{t(`${doc}.title`)}</h1>
      <p className="mt-3 text-sm text-on-surface-variant">{t(`${doc}.updated`)}</p>
      <p className="mt-4 text-sm">
        <Link href={withLocalePath(otherHref, locale)} className="text-on-surface-variant transition hover:text-on-surface">
          {t(`${doc}.other`)}
        </Link>
      </p>
      {sections.map((id) => (
        <section key={id} className="mt-10">
          <h2 className="text-lg font-semibold text-on-surface">{t(`${doc}.${id}Title`)}</h2>
          {t(`${doc}.${id}Body`)
            .split("\n\n")
            .map((paragraph) => (
              <p key={paragraph} className="mt-3 leading-relaxed text-on-surface-variant">
                {withMailto(paragraph)}
              </p>
            ))}
        </section>
      ))}
    </main>
  );
}
