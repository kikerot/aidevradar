import type { Metadata } from "next";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { PAGE_COPY, pageMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site";
import { withLocalePath } from "@/lib/i18n/routing";

export const revalidate = false;

const REPO_URL = "https://github.com/kikerot/aidevradar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({ locale, path: "/how-we-test", ...PAGE_COPY.howWeTest[locale] });
}

const COPY = {
  es: {
    eyebrow: "Método de pruebas",
    title: "Cómo probamos modelos y skills",
    intro:
      "La idea es simple: el mismo skill y el mismo prompt en todos los modelos, con el código y los resultados publicados. Si no se puede reproducir, no cuenta como test.",
    steps: [
      {
        title: "1. Un skill, un prompt, varios modelos",
        body:
          "Cada test parte de un skill público y una instrucción fija. Se ejecuta en los modelos frontier de OpenAI, Anthropic, Google y xAI con los mismos parámetros. Nada de prompts distintos para favorecer a un proveedor.",
      },
      {
        title: "2. Ejecuciones repetidas",
        body:
          "Cada combinación se ejecuta varias veces para separar una respuesta afortunada de una capacidad real. Guardamos el resultado de cada ejecución, no solo la mejor.",
      },
      {
        title: "3. Rúbrica explícita",
        body:
          "Los tests se puntúan con una rúbrica publicada: correctitud, manejo de errores, calidad del código y coste de tokens. La rúbrica se versiona junto al test.",
      },
      {
        title: "4. Artefactos públicos",
        body:
          "El prompt, el skill, la configuración, las salidas y el script de evaluación viven en el repositorio. Cualquiera puede repetir la prueba o discutir el resultado con datos.",
      },
    ],
    caveatsTitle: "Lo que un test no dice",
    caveats: [
      "Un test mide una tarea concreta, no la calidad general de un modelo.",
      "Los resultados cambian con la versión del modelo, el proveedor y la temperatura.",
      "El coste por token no refleja el coste total: cuenta también reintentos, latencia y revisión humana.",
      "Si un proveedor cambia el modelo sin avisar, la fecha del test deja de ser comparable.",
    ],
    repoTitle: "Repositorio",
    repoBody:
      "Los tests, prompts y resultados están en el repositorio público. Las issues y los pull requests con reproducciones son bienvenidos.",
    repoCta: "Ver el repositorio en GitHub",
    modelsCta: "Explorar modelos frontier",
    methodologyCta: "Leer la metodología de scoring",
  },
  en: {
    eyebrow: "Test method",
    title: "How we test models and skills",
    intro:
      "The idea is simple: the same skill and the same prompt across every model, with the code and results published. If it can't be reproduced, it doesn't count as a test.",
    steps: [
      {
        title: "1. One skill, one prompt, several models",
        body:
          "Every test starts from a public skill and a fixed instruction. It runs on the frontier models from OpenAI, Anthropic, Google and xAI with the same parameters. No different prompts to favour a provider.",
      },
      {
        title: "2. Repeated runs",
        body:
          "Each combination runs several times to separate a lucky answer from a real capability. We keep the result of every run, not just the best one.",
      },
      {
        title: "3. Explicit rubric",
        body:
          "Tests are scored with a published rubric: correctness, error handling, code quality and token cost. The rubric is versioned alongside the test.",
      },
      {
        title: "4. Public artefacts",
        body:
          "The prompt, skill, configuration, outputs and evaluation script live in the repository. Anyone can rerun the test or challenge the result with data.",
      },
    ],
    caveatsTitle: "What a test does not tell you",
    caveats: [
      "A test measures one specific task, not a model's overall quality.",
      "Results change with the model version, the provider and the temperature.",
      "Cost per token is not total cost: retries, latency and human review also count.",
      "If a provider silently changes the model, the test date stops being comparable.",
    ],
    repoTitle: "Repository",
    repoBody:
      "Tests, prompts and results live in the public repository. Issues and pull requests with reproductions are welcome.",
    repoCta: "View the repository on GitHub",
    modelsCta: "Explore frontier models",
    methodologyCta: "Read the scoring methodology",
  },
} as const;

export default async function HowWeTestPage() {
  const locale = await getRequestLocale();
  const copy = COPY[locale];
  const site = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: copy.title,
    description: PAGE_COPY.howWeTest[locale].description,
    inLanguage: locale === "en" ? "en" : "es",
    url: `${site}${withLocalePath("/how-we-test", locale)}`,
    author: { "@type": "Organization", name: "AI Dev Radar", url: site },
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

      <div className="mt-10 space-y-6">
        {copy.steps.map((step) => (
          <section key={step.title} className="rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
            <h2 className="font-sans text-title-lg text-on-surface">{step.title}</h2>
            <p className="mt-3 text-on-surface-variant leading-relaxed">{step.body}</p>
          </section>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="font-sans text-title-lg text-on-surface">{copy.caveatsTitle}</h2>
        <ul className="mt-4 space-y-2 text-on-surface-variant">
          {copy.caveats.map((caveat) => (
            <li key={caveat} className="flex gap-2">
              <span className="text-primary">–</span>
              <span>{caveat}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 rounded border border-outline-variant bg-surface-container-low p-gutter-lg">
        <h2 className="font-sans text-title-lg text-on-surface">{copy.repoTitle}</h2>
        <p className="mt-3 text-on-surface-variant leading-relaxed">{copy.repoBody}</p>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block rounded bg-primary px-4 py-2 font-sans text-label-lg text-on-primary hover:bg-on-primary-container"
        >
          {copy.repoCta}
        </a>
      </section>

      <nav className="mt-10 flex flex-wrap gap-3 text-sm">
        <a
          href={withLocalePath("/models", locale)}
          className="rounded border border-outline-variant px-4 py-2 font-sans text-label-lg text-on-surface-variant hover:text-on-surface"
        >
          {copy.modelsCta}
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
