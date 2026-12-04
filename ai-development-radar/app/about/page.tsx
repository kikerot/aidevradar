import type { Metadata } from "next";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site";
import { withLocalePath } from "@/lib/i18n/routing";

export const revalidate = false;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/about", ...PAGE_COPY.about[locale] });
}

const COPY = {
  es: {
    eyebrow: "Equipo editorial",
    title: "Quiénes somos y cómo trabajamos",
    intro:
      "AI Dev Radar es un medio independiente sobre herramientas, modelos y noticias de IA para developers. No publicamos rumores sin fuente ni listas genéricas: cada pieza tiene que poder verificarse y, cuando aplica, reproducirse.",
    sections: [
      {
        title: "Qué publicamos",
        body: [
          "Noticias del ecosistema de IA con una fuente primaria identificable: anuncios oficiales, documentación, repositorios y posts técnicos de los propios equipos.",
          "Fichas de modelos, skills, MCP y herramientas con datos medidos: precio, contexto, adopción y cambios en el tiempo.",
          "Tests comparativos con el mismo prompt y el mismo skill en distintos modelos, con el código y los resultados publicados.",
        ],
      },
      {
        title: "Cómo verificamos",
        body: [
          "Cada noticia se contrasta con su fuente primaria. Si solo existe una mención secundaria, se marca como señal y no como noticia confirmada.",
          "Los datos de precio y contexto se leen de la fuente del proveedor y se guardan con fecha. Los cambios se conservan en el histórico; no reescribimos el pasado.",
          "Cuando una cifra no se puede comprobar, la publicación se queda fuera del índice hasta que haya evidencia suficiente.",
        ],
      },
      {
        title: "Independencia y financiación",
        body: [
          "El sitio se financia con enlaces de afiliado claramente marcados y, en el futuro, con patrocinios identificados. Ningún proveedor paga por aparecer mejor puntuado.",
          "Los enlaces salientes a proveedores pueden ser de afiliado. Eso no cambia el análisis ni el orden del radar.",
        ],
      },
      {
        title: "Correcciones",
        body: [
          "Si detectas un error, escríbenos indicando la URL y la fuente que lo contradice. Corregimos el texto y dejamos constancia de la fecha del cambio.",
          "Las correcciones relevantes se anotan al final de la pieza. No eliminamos una noticia para ocultar un error: la corregimos.",
        ],
      },
    ],
    teamTitle: "Quién está detrás",
    teamBody:
      "AI Dev Radar lo mantiene un equipo pequeño de desarrollo y edición. La parte técnica construye los colectores, el scoring y los tests; la parte editorial decide qué merece publicarse y qué se queda fuera.",
    contactTitle: "Contacto editorial",
    contactBody:
      "Para correcciones, prensa o propuestas de tests, usa el formulario de contacto del sitio. No publicamos una dirección de correo abierta para evitar spam.",
    testCta: "Ver cómo probamos modelos y skills",
    methodologyCta: "Leer la metodología de scoring",
  },
  en: {
    eyebrow: "Editorial team",
    title: "Who we are and how we work",
    intro:
      "AI Dev Radar is an independent publication about AI tools, models and news for developers. We don't publish unsourced rumours or generic lists: every piece has to be verifiable and, when it applies, reproducible.",
    sections: [
      {
        title: "What we publish",
        body: [
          "AI ecosystem news with an identifiable primary source: official announcements, documentation, repositories and technical posts from the teams themselves.",
          "Model, skill, MCP and tool pages with measured data: price, context, adoption and changes over time.",
          "Comparative tests using the same prompt and the same skill across models, with the code and results published.",
        ],
      },
      {
        title: "How we verify",
        body: [
          "Every story is checked against its primary source. If only a secondary mention exists, it is marked as a signal rather than confirmed news.",
          "Price and context data is read from the provider's source and stored with a date. Changes stay in the history; we don't rewrite the past.",
          "When a figure cannot be checked, the item stays out of the index until there is enough evidence.",
        ],
      },
      {
        title: "Independence and funding",
        body: [
          "The site is funded by clearly labelled affiliate links and, in the future, identified sponsorships. No provider pays for a better score.",
          "Outbound links to providers may be affiliate links. That does not change the analysis or the radar order.",
        ],
      },
      {
        title: "Corrections",
        body: [
          "If you spot an error, tell us with the URL and the source that contradicts it. We correct the text and record the date of the change.",
          "Relevant corrections are noted at the end of the piece. We don't delete a story to hide a mistake: we fix it.",
        ],
      },
    ],
    teamTitle: "Who is behind it",
    teamBody:
      "AI Dev Radar is maintained by a small development and editorial team. The technical side builds the collectors, scoring and tests; the editorial side decides what deserves publishing and what stays out.",
    contactTitle: "Editorial contact",
    contactBody:
      "For corrections, press or test proposals, use the contact form on the site. We don't publish an open email address to avoid spam.",
    testCta: "See how we test models and skills",
    methodologyCta: "Read the scoring methodology",
  },
} as const;

export default async function AboutPage() {
  const locale = await getRequestLocale();
  const copy = COPY[locale];
  const site = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: copy.title,
    description: PAGE_COPY.about[locale].description,
    url: `${site}${withLocalePath("/about", locale)}`,
    inLanguage: locale === "en" ? "en" : "es",
    publisher: {
      "@type": "Organization",
      name: "AI Dev Radar",
      url: site,
      logo: { "@type": "ImageObject", url: `${site}/icon.png` },
    },
  };

  return (
    <main className="mx-auto max-w-3xl px-5 py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <p className="font-mono text-mono-sm uppercase text-primary">{copy.eyebrow}</p>
      <h1 className="mt-3 font-display text-headline-lg text-on-surface">{copy.title}</h1>
      <p className="mt-6 text-lg leading-relaxed text-on-surface-variant">{copy.intro}</p>

      <div className="mt-10 space-y-8">
        {copy.sections.map((section) => (
          <section key={section.title}>
            <h2 className="font-sans text-title-lg text-on-surface">{section.title}</h2>
            <div className="mt-3 space-y-3 text-on-surface-variant leading-relaxed">
              {section.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="mt-10 rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
        <h2 className="font-sans text-title-lg text-on-surface">{copy.teamTitle}</h2>
        <p className="mt-3 text-on-surface-variant leading-relaxed">{copy.teamBody}</p>
      </section>

      <section className="mt-6 rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
        <h2 className="font-sans text-title-lg text-on-surface">{copy.contactTitle}</h2>
        <p className="mt-3 text-on-surface-variant leading-relaxed">{copy.contactBody}</p>
      </section>

      <nav className="mt-10 flex flex-wrap gap-3 text-sm">
        <a
          href={withLocalePath("/how-we-test", locale)}
          className="rounded bg-primary px-4 py-2 font-sans text-label-lg text-on-primary hover:bg-on-primary-container"
        >
          {copy.testCta}
        </a>
        <a
          href={withLocalePath("/methodology", locale)}
          className="rounded border border-outline-variant px-4 py-2 font-sans text-label-lg text-on-surface-variant hover:text-on-surface"
        >
          {copy.methodologyCta}
        </a>
      </nav>
    </main>
  );
}
