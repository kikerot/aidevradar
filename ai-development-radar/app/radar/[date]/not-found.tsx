import { LocaleLink } from "@/components/radar/locale-link";

export default function DailyRadarNotFound() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-20">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-400">Radar</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-50">Este radar no existe</h1>
      <p className="mt-3 max-w-xl text-zinc-400">
        No hay una edición publicada para esa fecha. El archivo solo incluye días con Daily Radar en Supabase.
      </p>
      <LocaleLink
        href="/radar"
        className="mt-8 inline-flex rounded-full border border-white/10 px-4 py-2 text-sm text-zinc-200 hover:border-amber-400/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
      >
        Ver todos los Radars
      </LocaleLink>
    </main>
  );
}
