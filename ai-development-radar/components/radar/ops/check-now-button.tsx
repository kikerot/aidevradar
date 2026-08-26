"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { checkToolNow } from "@/lib/ops/tools-mutations";

export function CheckNowButton({ toolId }: { toolId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={pending}
        className="rounded-md border border-signal/40 px-3 py-1.5 text-sm text-signal hover:bg-signal/10 disabled:opacity-50"
        onClick={() => {
          setMessage(null);
          startTransition(async () => {
            const result = await checkToolNow({ tool_id: toolId });
            setMessage(result.ok ? "Check encolado en Monitor." : result.error);
            if (result.ok) {
              setTimeout(() => router.refresh(), 2500);
            }
          });
        }}
      >
        {pending ? "Enviando…" : "Check now"}
      </button>
      {message ? <p className="text-xs text-zinc-400">{message}</p> : null}
    </div>
  );
}
