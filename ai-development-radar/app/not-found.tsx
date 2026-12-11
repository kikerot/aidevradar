import { LocaleLink } from "@/components/radar/locale-link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-20">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-on-surface">Página no encontrada</h1>
      <p className="mt-3 max-w-xl text-on-surface-variant">Esa ruta no existe en AI Dev Radar.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <LocaleLink
          href="/"
          className="inline-flex rounded-full border border-outline-variant px-4 py-2 text-sm text-on-surface hover:border-signal/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
        >
          Inicio
        </LocaleLink>
        <LocaleLink
          href="/radar"
          className="inline-flex rounded-full border border-outline-variant px-4 py-2 text-sm text-on-surface hover:border-signal/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
        >
          Radar
        </LocaleLink>
      </div>
    </main>
  );
}
