import { Sparkles } from "lucide-react";
import { EmptyRadarSection } from "@/components/radar/empty-radar-section";

export function RadarDailySummary({
  kicker,
  title,
  summary,
  empty,
}: {
  kicker: string;
  title: string;
  summary: string | null;
  empty: string;
}) {
  const paragraphs = (summary ?? "")
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    <section className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-6 md:px-8">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-400">
        <Sparkles className="size-3.5" aria-hidden="true" />
        {kicker}
      </div>
      <h2 className="mt-2 text-lg font-semibold text-zinc-50">{title}</h2>
      {paragraphs.length ? (
        <div className="mt-4 max-w-3xl space-y-4 text-base leading-relaxed text-zinc-300">
          {paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      ) : (
        <div className="mt-3">
          <EmptyRadarSection message={empty} />
        </div>
      )}
    </section>
  );
}
