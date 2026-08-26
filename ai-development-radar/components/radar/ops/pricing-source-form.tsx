"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setPricingSource } from "@/lib/ops/tools-mutations";

export function PricingSourceForm({
  toolId,
  initialUrl,
  authoritative,
}: {
  toolId: string;
  initialUrl: string | null;
  authoritative: boolean | null;
}) {
  const router = useRouter();
  const [url, setUrl] = useState(initialUrl ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-3 rounded-lg border border-white/10 bg-white/[0.02] p-4"
      onSubmit={(event) => {
        event.preventDefault();
        setMessage(null);
        startTransition(async () => {
          const result = await setPricingSource({ tool_id: toolId, url });
          if (!result.ok) {
            setMessage(result.error);
            return;
          }
          setMessage(result.warning ?? "Guardado.");
          router.refresh();
        });
      }}
    >
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          URL de precios (oficial)
        </label>
        <input
          type="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://vendor.com/pricing"
          className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-signal/50"
        />
      </div>
      <p className="text-xs text-zinc-500">
        Autoridad actual:{" "}
        {authoritative == null ? "—" : authoritative ? "Tier 1" : "Tier 2 (no verifica precios)"}
      </p>
      {message ? <p className="text-sm text-amber-200/90">{message}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-signal px-3 py-1.5 text-sm font-medium text-zinc-950 disabled:opacity-50"
      >
        {pending ? "Guardando…" : "Guardar URL"}
      </button>
    </form>
  );
}
