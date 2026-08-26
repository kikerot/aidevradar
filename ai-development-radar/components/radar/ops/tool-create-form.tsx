"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createTool } from "@/lib/ops/tools-mutations";

type Cat = { slug: string; label_es: string; active: boolean };

export function ToolCreateForm({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [dupLink, setDupLink] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  return (
    <form
      className="mx-auto max-w-xl space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setError(null);
        setDupLink(null);
        setWarnings([]);
        startTransition(async () => {
          const result = await createTool({
            name: String(fd.get("name") || ""),
            slug: String(fd.get("slug") || "") || undefined,
            short_description: String(fd.get("short_description") || ""),
            homepage_url: String(fd.get("homepage_url") || "") || undefined,
            pricing_url: String(fd.get("pricing_url") || ""),
            primary_category: String(fd.get("primary_category") || "") || undefined,
          });
          if (!result.ok) {
            setError(result.error);
            if (result.existing_id) setDupLink(`/ops/tools/${result.existing_id}`);
            return;
          }
          setWarnings(result.warnings);
          router.push(`/ops/tools/${result.tool_id}`);
          router.refresh();
        });
      }}
    >
      <Field name="name" label="Nombre" required />
      <Field name="slug" label="Slug (opcional)" />
      <Field name="short_description" label="Descripción corta" required />
      <Field name="homepage_url" label="Homepage oficial" type="url" />
      <Field name="pricing_url" label="URL de precios" type="url" required />
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Categoría primaria
        </label>
        <select
          name="primary_category"
          className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-950 px-3 py-2 text-sm"
        >
          <option value="">—</option>
          {categories
            .filter((c) => c.active)
            .map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label_es}
              </option>
            ))}
        </select>
      </div>
      {error ? (
        <p className="text-sm text-red-300">
          {error}
          {dupLink ? (
            <>
              {" "}
              <Link href={dupLink} className="underline hover:text-signal">
                Abrir existente
              </Link>
            </>
          ) : null}
        </p>
      ) : null}
      {warnings.map((w) => (
        <p key={w} className="text-sm text-amber-200">
          {w}
        </p>
      ))}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-signal px-4 py-2 text-sm font-medium text-zinc-950 disabled:opacity-50"
      >
        {pending ? "Creando…" : "Crear candidata"}
      </button>
    </form>
  );
}

function Field({
  name,
  label,
  required,
  type = "text",
}: {
  name: string;
  label: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <div>
      <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{label}</label>
      <input
        name={name}
        type={type}
        required={required}
        className="mt-1.5 w-full rounded-md border border-white/15 bg-zinc-950 px-3 py-2 text-sm"
      />
    </div>
  );
}
