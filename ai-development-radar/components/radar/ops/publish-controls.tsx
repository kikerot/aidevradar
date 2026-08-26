"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setPublishStatus } from "@/lib/ops/tools-mutations";

export function PublishControls({
  toolId,
  status,
}: {
  toolId: string;
  status: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const published = status === "published";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs uppercase tracking-wide text-zinc-500">Estado: {status || "—"}</span>
      <button
        type="button"
        disabled={pending}
        className="rounded-md border border-white/15 px-3 py-1.5 text-sm text-zinc-200 hover:border-signal/40 disabled:opacity-50"
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await setPublishStatus({
              tool_id: toolId,
              publish_status: published ? "candidate" : "published",
            });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.refresh();
          });
        }}
      >
        {published ? "Despublicar" : "Publicar"}
      </button>
      {error ? <span className="text-sm text-red-300">{error}</span> : null}
    </div>
  );
}
