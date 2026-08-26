"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setCategories } from "@/lib/ops/tools-mutations";

type Cat = { slug: string; label_es: string; label_en: string; active: boolean };

export function CategoryPicker({
  toolId,
  categories,
  primary,
  secondary,
}: {
  toolId: string;
  categories: Cat[];
  primary: string | null;
  secondary: string[] | null;
}) {
  const router = useRouter();
  const [primaryCat, setPrimaryCat] = useState(primary ?? "");
  const [secondaries, setSecondaries] = useState<string[]>(secondary ?? []);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const active = categories.filter((c) => c.active);

  return (
    <form
      className="space-y-3 rounded-lg border border-white/10 bg-white/[0.02] p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setMessage(null);
        startTransition(async () => {
          const result = await setCategories({
            tool_id: toolId,
            primary_category: primaryCat || null,
            secondary_categories: secondaries,
          });
          setMessage(result.ok ? "Categorías guardadas." : result.error);
          if (result.ok) router.refresh();
        });
      }}
    >
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Categoría primaria (uso)
        </label>
        <select
          value={primaryCat}
          onChange={(e) => setPrimaryCat(e.target.value)}
          className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-950 px-3 py-2 text-sm"
        >
          <option value="">— sin categoría —</option>
          {active.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label_es} / {c.label_en}
            </option>
          ))}
        </select>
      </div>
      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Secundarias
        </legend>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {active.map((c) => {
            const checked = secondaries.includes(c.slug);
            return (
              <label key={c.slug} className="flex items-center gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    setSecondaries((prev) =>
                      checked ? prev.filter((s) => s !== c.slug) : [...prev, c.slug],
                    );
                  }}
                />
                {c.label_es}
              </label>
            );
          })}
        </div>
      </fieldset>
      {message ? <p className="text-sm text-zinc-300">{message}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border border-white/15 px-3 py-1.5 text-sm hover:border-signal/40 disabled:opacity-50"
      >
        Guardar categorías
      </button>
    </form>
  );
}
