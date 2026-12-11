export function SectionHeader({
  kicker,
  title,
  description,
  as = "h1",
}: {
  kicker: string;
  title: string;
  description?: string;
  as?: "h1" | "h2";
}) {
  const Heading = as;
  return (
    <div className="mb-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">{kicker}</p>
      <Heading className="mt-1 text-xl font-semibold tracking-tight text-on-surface">{title}</Heading>
      {description ? <p className="mt-1 max-w-2xl text-sm text-on-surface-variant">{description}</p> : null}
    </div>
  );
}
