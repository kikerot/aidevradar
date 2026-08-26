export function SourceStatus({
  status,
  error,
  lastChecked,
  authoritative,
  httpStatus,
}: {
  status: string | null;
  error: string | null;
  lastChecked: string | null;
  authoritative: boolean | null;
  httpStatus: number | null;
}) {
  return (
    <dl className="grid gap-2 rounded-lg border border-white/10 bg-white/[0.02] p-4 text-sm sm:grid-cols-2">
      <div>
        <dt className="text-xs uppercase tracking-wider text-zinc-500">Status</dt>
        <dd className="text-zinc-200">{status || "never checked"}</dd>
      </div>
      <div>
        <dt className="text-xs uppercase tracking-wider text-zinc-500">Authoritative</dt>
        <dd className="text-zinc-200">
          {authoritative == null ? "—" : authoritative ? "yes (Tier 1)" : "no (Tier 2)"}
        </dd>
      </div>
      <div>
        <dt className="text-xs uppercase tracking-wider text-zinc-500">Last checked</dt>
        <dd className="font-mono text-xs text-zinc-300">{lastChecked || "—"}</dd>
      </div>
      <div>
        <dt className="text-xs uppercase tracking-wider text-zinc-500">HTTP</dt>
        <dd className="text-zinc-200">{httpStatus ?? "—"}</dd>
      </div>
      {error ? (
        <div className="sm:col-span-2">
          <dt className="text-xs uppercase tracking-wider text-zinc-500">Error</dt>
          <dd className="text-amber-200/90">{error}</dd>
        </div>
      ) : null}
    </dl>
  );
}
