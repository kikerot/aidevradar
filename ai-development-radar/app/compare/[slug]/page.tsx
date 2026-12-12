import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getItemBySlug } from "@/lib/radar/server";
import { getComparison, COMPARISONS, type Comparison } from "@/lib/radar/comparisons";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { pageMetadata } from "@/lib/seo";
import { formatContext, formatUsd, getSiteUrl, itemPath } from "@/lib/site";
import { withLocalePath } from "@/lib/i18n/routing";
import { estimateTokenCost, safeSourceUrl } from "@/lib/radar/comparison-cost";
import type { RadarCatalogItem } from "@/lib/radar/types";

export const dynamic = "force-dynamic";
export const dynamicParams = true;
export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return COMPARISONS.map((comparison) => ({ slug: comparison.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getRequestLocale();
  const comparison = getComparison(slug);
  if (!comparison) {
    return pageMetadata({ locale, path: `/compare/${slug}`, title: "Comparison", description: "", index: false });
  }
  return pageMetadata({
    locale,
    path: `/compare/${comparison.slug}`,
    title: locale === "en" ? comparison.titleEn : comparison.titleEs,
    description: locale === "en" ? comparison.introEn : comparison.introEs,
    ogType: "article",
  });
}

function score(value: number | null | undefined) {
  return value == null ? "—" : String(Math.round(Number(value)));
}

function Row({ label, left, right }: { label: string; left: string; right: string }) {
  return (
    <tr className="border-b border-white/5">
      <th scope="row" className="py-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
        {label}
      </th>
      <td className="py-3 pr-4 font-mono text-sm text-on-surface">{left}</td>
      <td className="py-3 font-mono text-sm text-on-surface">{right}</td>
    </tr>
  );
}

function ModelColumn({
  item,
  locale,
}: {
  item: RadarCatalogItem;
  locale: "es" | "en";
}) {
  return (
    <a
      href={withLocalePath(itemPath("llm", item.slug!), locale)}
      className="rounded border border-outline-variant bg-surface-container-low p-gutter-md transition hover:border-signal/40"
    >
      <p className="text-sm font-semibold text-on-surface">{item.name.replace(" (batch)", "")}</p>
      <p className="mt-1 text-xs uppercase tracking-wider text-on-surface-variant">{item.provider}</p>
      <p className="mt-2 text-sm text-on-surface-variant">
        {locale === "en" ? "Radar score" : "Radar Score"}: {score(item.radar_score)}
      </p>
    </a>
  );
}

function PickList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{title}</p>
      <ul className="mt-2 space-y-1.5 text-sm text-on-surface-variant">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="text-primary">+</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function ComparePage({ params }: Props) {
  const { slug } = await params;
  const locale = await getRequestLocale();
  const comparison: Comparison | null = getComparison(slug);
  if (!comparison) notFound();

  const [left, right] = await Promise.all([
    getItemBySlug("llm", comparison.left),
    getItemBySlug("llm", comparison.right),
  ]);
  if (!left || !right) notFound();

  const es = locale !== "en";
  const title = es ? comparison.titleEs : comparison.titleEn;
  const intro = es ? comparison.introEs : comparison.introEn;
  const verdict = es ? comparison.verdictEs : comparison.verdictEn;
  const site = getSiteUrl();
  const url = `${site}${withLocalePath(`/compare/${comparison.slug}`, locale)}`;
  const related = COMPARISONS.filter((other) => other.slug !== slug && [other.left, other.right].some((model) => model === comparison.left || model === comparison.right));
  const sources = [left, right].flatMap((model) => {
    const source = safeSourceUrl(model.url);
    return source ? [{ name: model.name.replace(" (batch)", ""), url: source }] : [];
  });
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: title,
    description: intro,
    inLanguage: es ? "es" : "en",
    url,
    mainEntityOfPage: url,
    author: { "@type": "Organization", name: "AI Dev Radar", url: site },
    publisher: {
      "@type": "Organization",
      name: "AI Dev Radar",
      url: site,
      logo: { "@type": "ImageObject", url: `${site}/icon.png` },
    },
    citation: sources.map((source) => source.url),
    about: [
      { "@type": "SoftwareApplication", name: left.name.replace(" (batch)", ""), applicationCategory: "DeveloperApplication" },
      { "@type": "SoftwareApplication", name: right.name.replace(" (batch)", ""), applicationCategory: "DeveloperApplication" },
    ],
  };
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "AI Dev Radar", item: site },
      { "@type": "ListItem", position: 2, name: es ? "Comparativas" : "Comparisons", item: `${site}${withLocalePath("/compare", locale)}` },
      { "@type": "ListItem", position: 3, name: title, item: url },
    ],
  };

  return (
    <main className="mx-auto max-w-4xl px-5 py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c") }} />

      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
        {es ? "Comparativa" : "Comparison"}
      </p>
      <h1 className="mt-3 font-display text-headline-lg text-on-surface">{title}</h1>
      <p className="mt-5 text-lg leading-relaxed text-on-surface-variant">{intro}</p>
      <p className="mt-3 text-sm text-on-surface-variant">{es ? "Orientación editorial, no un benchmark de rendimiento. Contrasta las capacidades y prueba ambos modelos con tus propias tareas." : "Editorial guidance, not a performance benchmark. Verify capabilities and test both models on your own tasks."}</p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <ModelColumn item={left} locale={locale} />
        <ModelColumn item={right} locale={locale} />
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-on-surface">{es ? "Datos frente a frente" : "Side by side"}</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/15">
                <th className="py-2 pr-4 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                  {es ? "Dato" : "Data"}
                </th>
                <th className="py-2 pr-4 text-sm font-semibold text-on-surface">{left.name.replace(" (batch)", "")}</th>
                <th className="py-2 text-sm font-semibold text-on-surface">{right.name.replace(" (batch)", "")}</th>
              </tr>
            </thead>
            <tbody>
              <Row label={es ? "Proveedor" : "Provider"} left={left.provider ?? "—"} right={right.provider ?? "—"} />
              <Row label={es ? "Entrada /M" : "Input /M"} left={formatUsd(left.price_input)} right={formatUsd(right.price_input)} />
              <Row label={es ? "Salida /M" : "Output /M"} left={formatUsd(left.price_output)} right={formatUsd(right.price_output)} />
              <Row label={es ? "Contexto" : "Context"} left={formatContext(left.context_length)} right={formatContext(right.context_length)} />
              <Row
                label={es ? "Razonamiento" : "Reasoning"}
                left={left.supports_reasoning ? "✓" : "–"}
                right={right.supports_reasoning ? "✓" : "–"}
              />
              <Row label={es ? "Tools" : "Tools"} left={left.supports_tools ? "✓" : "–"} right={right.supports_tools ? "✓" : "–"} />
              <Row
                label={es ? "Salida estructurada" : "Structured output"}
                left={left.supports_structured_outputs ? "✓" : "–"}
                right={right.supports_structured_outputs ? "✓" : "–"}
              />
              <Row label={es ? "Radar Score" : "Radar score"} left={score(left.radar_score)} right={score(right.radar_score)} />
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-on-surface">{es ? "Coste estimado por tarea" : "Estimated cost per task"}</h2>
        <p className="mt-3 text-sm text-on-surface-variant">{es ? "Ejemplo: 10.000 tokens de entrada y 2.000 de salida por tarea, en USD. No incluye caché, reintentos, herramientas ni descuentos." : "Example: 10,000 input and 2,000 output tokens per task, in USD. Excludes caching, retries, tools and discounts."}</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {[left, right].map((model) => <div key={model.id} className="rounded border border-outline-variant p-4">
            <dt className="text-sm text-on-surface-variant">{model.name.replace(" (batch)", "")}</dt>
            <dd className="mt-2 font-mono text-lg text-on-surface">{formatUsd(estimateTokenCost(model.price_input, model.price_output, 10000, 2000))}</dd>
          </div>)}
        </dl>
        <p className="mt-3 text-sm text-on-surface-variant">{es ? "Un precio desconocido se muestra como —, no como gratis. El coste real depende del uso y del proveedor." : "Unknown prices are shown as —, not as free. Actual cost depends on usage and provider."}</p>
      </section>

      <section className="mt-10 rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
        <h2 className="text-xl font-semibold text-on-surface">{es ? "Veredicto" : "Verdict"}</h2>
        <p className="mt-3 text-on-surface-variant leading-relaxed">{verdict}</p>
      </section>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <PickList
          title={`${es ? "Elige" : "Pick"} ${left.name.replace(" (batch)", "")} ${es ? "si" : "if"}`}
          items={es ? comparison.pickLeftEs : comparison.pickLeftEn}
        />
        <PickList
          title={`${es ? "Elige" : "Pick"} ${right.name.replace(" (batch)", "")} ${es ? "si" : "if"}`}
          items={es ? comparison.pickRightEs : comparison.pickRightEn}
        />
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-on-surface">{es ? "Fuentes y metodología" : "Sources and methodology"}</h2>
        <p className="mt-3 text-sm text-on-surface-variant">{es ? "Consulta las fichas de origen para confirmar precios y capacidades actuales; Radar Score no mide precisión ni velocidad." : "Check the original listings for current prices and capabilities; Radar Score does not measure accuracy or speed."}</p>
        <ul className="mt-3 space-y-2 text-sm">
          {sources.map((source) => <li key={source.url}><a href={source.url} className="text-primary underline">{source.name}</a></li>)}
          <li><a href={withLocalePath("/methodology", locale)} className="text-primary underline">{es ? "Metodología del Radar Score" : "Radar Score methodology"}</a></li>
        </ul>
      </section>
      {related.length > 0 && <section className="mt-10">
        <h2 className="text-xl font-semibold text-on-surface">{es ? "Comparativas relacionadas" : "Related comparisons"}</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {related.map((other) => <li key={other.slug}><a className="text-primary underline" href={withLocalePath(`/compare/${other.slug}`, locale)}>{es ? other.titleEs : other.titleEn}</a></li>)}
        </ul>
      </section>}
      <nav className="mt-10 flex flex-wrap gap-3 text-sm">
        <a
          href={withLocalePath(itemPath("llm", left.slug!), locale)}
          className="rounded border border-outline-variant px-4 py-2 font-sans text-label-lg text-on-surface-variant hover:text-on-surface"
        >
          {es ? "Ficha de" : "Page for"} {left.name.replace(" (batch)", "")}
        </a>
        <a
          href={withLocalePath(itemPath("llm", right.slug!), locale)}
          className="rounded border border-outline-variant px-4 py-2 font-sans text-label-lg text-on-surface-variant hover:text-on-surface"
        >
          {es ? "Ficha de" : "Page for"} {right.name.replace(" (batch)", "")}
        </a>
        <a
          href={withLocalePath("/how-we-test", locale)}
          className="rounded bg-primary px-4 py-2 font-sans text-label-lg text-on-primary hover:bg-on-primary-container"
        >
          {es ? "Cómo probamos" : "How we test"}
        </a>
      </nav>
    </main>
  );
}
