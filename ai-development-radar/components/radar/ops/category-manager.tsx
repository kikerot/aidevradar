"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCategory } from "@/lib/ops/tools-mutations";

export function CategoryManager() {
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [labelEn, setLabelEn] = useState("");
  const [labelEs, setLabelEs] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-2 rounded-lg border border-dashed border-white/15 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setMessage(null);
        startTransition(async () => {
          const result = await createCategory({
            slug,
            label_en: labelEn,
            label_es: labelEs,
          });
          setMessage(result.ok ? "Categoría creada." : result.error);
          if (result.ok) {
            setSlug("");
            setLabelEn("");
            setLabelEs("");
            router.refresh();
          }
        });
      }}
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Nueva categoría de uso
      </p>
      <input
        className="w-full rounded-md border border-white/15 bg-zinc-950 px-3 py-2 text-sm"
        placeholder="slug (opcional)"
        value={slug}
        onChange={(e) => setSlug(e.target.value)}
      />
      <input
        required
        className="w-full rounded-md border border-white/15 bg-zinc-950 px-3 py-2 text-sm"
        placeholder="Label ES"
        value={labelEs}
        onChange={(e) => setLabelEs(e.target.value)}
      />
      <input
        required
        className="w-full rounded-md border border-white/15 bg-zinc-950 px-3 py-2 text-sm"
        placeholder="Label EN"
        value={labelEn}
        onChange={(e) => setLabelEn(e.target.value)}
      />
      {message ? <p className="text-sm text-zinc-300">{message}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border border-white/15 px-3 py-1.5 text-sm disabled:opacity-50"
      >
        Añadir categoría
      </button>
    </form>
  );
}
