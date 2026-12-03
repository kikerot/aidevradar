import type { Metadata } from "next";
import { COMPARISONS } from "@/lib/radar/comparisons";
import { getRequestLocale } from "@/lib/i18n/locale-server";
import { pageMetadata } from "@/lib/seo";
import { withLocalePath } from "@/lib/i18n/routing";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata({
    locale,
    path: "/compare",
    title: locale === "en" ? "Model comparisons for developers" : "Comparativas de modelos para developers",
    description:
      locale === "en"
        ? "Head-to-head comparisons of frontier AI models: price, context, capabilities and when to pick each one."
        : "Comparativas cara a cara de modelos frontier: precio, contexto, capacidades y cuándo elegir cada uno.",
  });
}

export default async function CompareIndexPage() {
  const locale = await getRequestLocale();
  const es = locale !== "en";

  return (
    <main className="mx-auto max-w-4xl px-5 py-14">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">
        {es ? "Comparativas" : "Comparisons"}
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-50">
        {es ? "Modelos frontier, cara a cara" : "Frontier models, side by side"}
      </h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-300">
        {es
          ? "Comparativas con datos verificados y un veredicto editorial. No son benchmarks universales: son una guía para decidir qué probar en tu propio caso."
          : "Comparisons with verified data and an editorial verdict. They are not universal benchmarks: they are a guide to decide what to test in your own case."}
      </p>

      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {COMPARISONS.map((comparison) => (
          <li key={comparison.slug}>
            <a
              href={withLocalePath(`/compare/${comparison.slug}`, locale)}
              className="block h-full rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-signal/40"
            >
              <h2 className="font-semibold text-zinc-50">
                {es ? comparison.titleEs : comparison.titleEn}
              </h2>
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-400">
                {es ? comparison.introEs : comparison.introEn}
              </p>
            </a>
          </li>
        ))}
      </ul>

      <nav className="mt-10 flex flex-wrap gap-3 text-sm">
        <a
          href={withLocalePath("/models", locale)}
          className="rounded-full border border-white/15 px-4 py-2 text-zinc-200 hover:bg-white/5"
        >
          {es ? "Todos los modelos" : "All models"}
        </a>
        <a
          href={withLocalePath("/how-we-test", locale)}
          className="rounded-full border border-signal/30 px-4 py-2 text-signal hover:bg-signal/10"
        >
          {es ? "Cómo probamos" : "How we test"}
        </a>
      </nav>
    </main>
  );
}
