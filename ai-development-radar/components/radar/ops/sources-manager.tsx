"use client";

import { useState, useTransition } from "react";
import {
  createYoutubeChannel,
  createYoutubeQuery,
  deleteYoutubeChannel,
  deleteYoutubeQuery,
  toggleNewsSource,
  toggleYoutubeChannel,
  toggleYoutubeQuery,
} from "@/lib/ops/source-mutations";
import type {
  OpsNewsSource,
  OpsYoutubeChannel,
  OpsYoutubeQuery,
} from "@/lib/ops/source-queries";

type Tab = "channels" | "queries" | "news";

const inputClass =
  "w-full rounded-md border border-white/10 bg-zinc-950/60 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-signal/60";

export function SourcesManager({
  channels,
  queries,
  news,
}: {
  channels: OpsYoutubeChannel[];
  queries: OpsYoutubeQuery[];
  news: OpsNewsSource[];
}) {
  const [tab, setTab] = useState<Tab>("channels");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [channelId, setChannelId] = useState("");
  const [channelName, setChannelName] = useState("");
  const [channelHandle, setChannelHandle] = useState("");
  const [channelLanguage, setChannelLanguage] = useState("es");
  const [channelPriority, setChannelPriority] = useState("100");

  const [query, setQuery] = useState("");
  const [queryLanguage, setQueryLanguage] = useState("es");
  const [queryPriority, setQueryPriority] = useState("100");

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
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error");
      }
    });
  };

  const addChannel = (e: React.FormEvent) => {
    e.preventDefault();
    run(
      () =>
        createYoutubeChannel({
          channel_id: channelId,
          name: channelName,
          handle: channelHandle,
          language: channelLanguage,
          priority: Number(channelPriority),
        }),
      "Canal añadido. El colector lo usará en la próxima ejecución.",
    );
    setChannelId("");
    setChannelName("");
    setChannelHandle("");
  };

  const addQuery = (e: React.FormEvent) => {
    e.preventDefault();
    run(
      () =>
        createYoutubeQuery({
          query,
          language: queryLanguage,
          priority: Number(queryPriority),
        }),
      "Búsqueda añadida.",
    );
    setQuery("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["channels", `Canales (${channels.length})`],
            ["queries", `Búsquedas (${queries.length})`],
            ["news", `Noticias (${news.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-md border px-3 py-1.5 text-sm transition ${
              tab === key
                ? "border-signal/50 text-signal"
                : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-zinc-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {message ? <p className="text-sm text-signal">{message}</p> : null}
      {error ? <p className="text-sm text-red-400">{error}</p> : null}

      {tab === "channels" ? (
        <div className="space-y-6">
          <form onSubmit={addChannel} className="grid gap-3 rounded-lg border border-white/10 p-4 sm:grid-cols-2">
            <div>
              <label className="text-xs text-zinc-400">Channel ID</label>
              <input
                className={inputClass}
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                placeholder="UC..."
                required
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Nombre</label>
              <input
                className={inputClass}
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder="midudev"
                required
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Handle (opcional)</label>
              <input
                className={inputClass}
                value={channelHandle}
                onChange={(e) => setChannelHandle(e.target.value)}
                placeholder="midudev"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-zinc-400">Idioma</label>
                <input
                  className={inputClass}
                  value={channelLanguage}
                  onChange={(e) => setChannelLanguage(e.target.value)}
                  placeholder="es"
                />
              </div>
              <div>
                <label className="text-xs text-zinc-400">Prioridad</label>
                <input
                  className={inputClass}
                  value={channelPriority}
                  onChange={(e) => setChannelPriority(e.target.value)}
                  placeholder="100"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={pending}
                className="rounded-md bg-signal px-4 py-2 text-sm font-medium text-zinc-950 disabled:opacity-60"
              >
                Añadir canal
              </button>
            </div>
          </form>

          <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
            {channels.length === 0 ? (
              <li className="px-4 py-6 text-sm text-zinc-500">No hay canales.</li>
            ) : (
              channels.map((c) => (
                <li key={c.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-zinc-100">{c.name}</p>
                    <p className="text-xs text-zinc-500">
                      {c.channel_id}
                      {c.handle ? ` · @${c.handle}` : ""} · prioridad {c.priority}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => run(() => toggleYoutubeChannel({ id: c.id, active: !c.active }), "Canal actualizado.")}
                      className={`rounded border px-2 py-1 text-xs ${
                        c.active
                          ? "border-emerald-500/40 text-emerald-300"
                          : "border-white/10 text-zinc-500"
                      }`}
                    >
                      {c.active ? "Activo" : "Inactivo"}
                    </button>
                    <button
                      type="button"
                      onClick={() => run(() => deleteYoutubeChannel({ id: c.id }), "Canal eliminado.")}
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
      ) : null}

      {tab === "queries" ? (
        <div className="space-y-6">
          <form onSubmit={addQuery} className="grid gap-3 rounded-lg border border-white/10 p-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="text-xs text-zinc-400">Búsqueda de YouTube</label>
              <input
                className={inputClass}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="tutorial Claude Code"
                required
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Idioma</label>
              <input
                className={inputClass}
                value={queryLanguage}
                onChange={(e) => setQueryLanguage(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Prioridad</label>
              <input
                className={inputClass}
                value={queryPriority}
                onChange={(e) => setQueryPriority(e.target.value)}
              />
            </div>
            <div className="sm:col-span-4">
              <button
                type="submit"
                disabled={pending}
                className="rounded-md bg-signal px-4 py-2 text-sm font-medium text-zinc-950 disabled:opacity-60"
              >
                Añadir búsqueda
              </button>
            </div>
          </form>

          <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
            {queries.length === 0 ? (
              <li className="px-4 py-6 text-sm text-zinc-500">No hay búsquedas.</li>
            ) : (
              queries.map((q) => (
                <li key={q.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-mono text-sm text-zinc-200">{q.query}</p>
                    <p className="text-xs text-zinc-500">
                      {q.language} · prioridad {q.priority}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => run(() => toggleYoutubeQuery({ id: q.id, active: !q.active }), "Búsqueda actualizada.")}
                      className={`rounded border px-2 py-1 text-xs ${
                        q.active
                          ? "border-emerald-500/40 text-emerald-300"
                          : "border-white/10 text-zinc-500"
                      }`}
                    >
                      {q.active ? "Activa" : "Inactiva"}
                    </button>
                    <button
                      type="button"
                      onClick={() => run(() => deleteYoutubeQuery({ id: q.id }), "Búsqueda eliminada.")}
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
      ) : null}

      {tab === "news" ? (
        <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
          {news.length === 0 ? (
            <li className="px-4 py-6 text-sm text-zinc-500">No hay fuentes de noticias.</li>
          ) : (
            news.map((n) => (
              <li key={n.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-zinc-100">{n.name}</p>
                  <p className="text-xs text-zinc-500">
                    {n.domain || n.slug}
                    {n.last_status ? ` · ${n.last_status}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => run(() => toggleNewsSource({ id: n.id, active: !n.active }), "Fuente actualizada.")}
                    className={`rounded border px-2 py-1 text-xs ${
                      n.active
                        ? "border-emerald-500/40 text-emerald-300"
                        : "border-white/10 text-zinc-500"
                    }`}
                  >
                    {n.active ? "Activa" : "Inactiva"}
                  </button>
                  {n.feed_url || n.source_url ? (
                    <a
                      href={n.feed_url || n.source_url || "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-zinc-400 hover:text-signal"
                    >
                      Abrir
                    </a>
                  ) : null}
                </div>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
