"use client";

import { useState, useTransition } from "react";
import {
  deleteResource,
  saveResource,
  toggleResource,
} from "@/lib/ops/resource-mutations";
import type { DesignResource } from "@/lib/radar/types";
import { resourcePricingLabel, resourceTagLabel } from "@/lib/radar/resource-labels";

const inputClass =
  "w-full rounded-md border border-white/10 bg-zinc-950/60 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-signal/60";

const EMPTY = {
  name: "",
  url: "",
  pricing: "freemium",
  tags: "",
  tagline_es: "",
  tagline_en: "",
  description_es: "",
  description_en: "",
  source_url: "",
  sort_order: "100",
};

export function ResourcesManager({ resources }: { resources: DesignResource[] }) {
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success: string) => {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      try {
        const result = await fn();
        if (!result.ok) {
          setError(result.error || "Operación fallida");
          return;
        }
        setMessage(success);
        if (editingId) resetForm();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error");
      }
    });
  };

  const resetForm = () => {
    setForm(EMPTY);
    setEditingId(null);
  };

  const loadForEdit = (r: DesignResource) => {
    setEditingId(r.id);
    setForm({
      name: r.name,
      url: r.url,
      pricing: r.pricing,
      tags: r.tags.join(", "),
      tagline_es: r.tagline_es ?? "",
      tagline_en: r.tagline_en ?? "",
      description_es: r.description_es ?? "",
      description_en: r.description_en ?? "",
      source_url: r.source_url ?? "",
      sort_order: String(r.sort_order ?? 100),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const sourceLabel = /x\.com|twitter\.com/i.test(form.source_url) ? "X" : "Redes sociales";
    run(
      () =>
        saveResource({
          id: editingId ?? undefined,
          name: form.name,
          url: form.url,
          pricing: form.pricing,
          tags: form.tags,
          tagline_es: form.tagline_es,
          tagline_en: form.tagline_en,
          description_es: form.description_es,
          description_en: form.description_en,
          source_label: sourceLabel,
          source_url: form.source_url,
          sort_order: Number(form.sort_order),
        }),
      editingId ? "Recurso actualizado." : "Recurso creado.",
    );
  };

  return (
    <div className="space-y-6">
      {message ? <p className="text-sm text-signal">{message}</p> : null}
      {error ? <p className="text-sm text-red-400">{error}</p> : null}

      <form onSubmit={submit} className="grid gap-3 rounded-lg border border-white/10 p-4 sm:grid-cols-2">
        <div>
          <label className="text-xs text-zinc-400">Nombre *</label>
          <input className={inputClass} value={form.name} onChange={set("name")} required />
        </div>
        <div>
          <label className="text-xs text-zinc-400">URL *</label>
          <input className={inputClass} value={form.url} onChange={set("url")} placeholder="https://…" required />
        </div>
        <div>
          <label className="text-xs text-zinc-400">Precio</label>
          <select className={inputClass} value={form.pricing} onChange={set("pricing")}>
            <option value="gratis">Gratis</option>
            <option value="freemium">Freemium</option>
            <option value="de_pago">De pago</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-zinc-400">Etiquetas (coma: diseno, visual, prompt, tipos, herramienta)</label>
          <input className={inputClass} value={form.tags} onChange={set("tags")} placeholder="diseno, prompt" />
        </div>
        <div>
          <label className="text-xs text-zinc-400">Tagline ES</label>
          <input className={inputClass} value={form.tagline_es} onChange={set("tagline_es")} />
        </div>
        <div>
          <label className="text-xs text-zinc-400">Tagline EN</label>
          <input className={inputClass} value={form.tagline_en} onChange={set("tagline_en")} />
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs text-zinc-400">Descripción ES</label>
          <textarea className={inputClass} rows={2} value={form.description_es} onChange={set("description_es")} />
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs text-zinc-400">Descripción EN</label>
          <textarea className={inputClass} rows={2} value={form.description_en} onChange={set("description_en")} />
        </div>
        <div>
          <label className="text-xs text-zinc-400">Fuente (URL del post)</label>
          <input className={inputClass} value={form.source_url} onChange={set("source_url")} placeholder="https://x.com/…" />
        </div>
        <div>
          <label className="text-xs text-zinc-400">Orden</label>
          <input className={inputClass} value={form.sort_order} onChange={set("sort_order")} type="number" />
        </div>
        <div className="flex items-center gap-2 sm:col-span-2">
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-signal px-4 py-2 text-sm font-medium text-zinc-950 disabled:opacity-60"
          >
            {editingId ? "Guardar cambios" : "Crear recurso"}
          </button>
          {editingId ? (
            <button type="button" onClick={resetForm} className="rounded-md border border-white/10 px-4 py-2 text-sm text-zinc-300">
              Cancelar
            </button>
          ) : null}
        </div>
      </form>

      <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
        {resources.length === 0 ? (
          <li className="px-4 py-6 text-sm text-zinc-500">No hay recursos.</li>
        ) : (
          resources.map((r) => (
            <li key={r.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-medium text-zinc-100">{r.name}</p>
                <p className="truncate text-xs text-zinc-500">
                  {r.url} · {resourcePricingLabel(r.pricing, "es")}
                  {r.tags.length ? ` · ${r.tags.map((t) => resourceTagLabel(t, "es")).join(", ")}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => run(() => toggleResource({ id: r.id, active: !r.active }), "Estado actualizado.")}
                  className={`rounded border px-2 py-1 text-xs ${
                    r.active ? "border-emerald-500/40 text-emerald-300" : "border-white/10 text-zinc-500"
                  }`}
                >
                  {r.active ? "Activo" : "Inactivo"}
                </button>
                <button
                  type="button"
                  onClick={() => loadForEdit(r)}
                  className="rounded border border-white/10 px-2 py-1 text-xs text-zinc-300"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => run(() => deleteResource({ id: r.id }), "Recurso eliminado.")}
                  className="rounded border border-red-500/30 px-2 py-1 text-xs text-red-400"
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
