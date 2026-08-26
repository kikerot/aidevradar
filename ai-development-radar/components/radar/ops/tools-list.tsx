"use client";

import Link from "next/link";
import type { OpsToolListItem } from "@/lib/ops/tools-queries";

export function ToolsList({
  items,
  filter,
}: {
  items: OpsToolListItem[];
  filter: string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {(
          [
            ["all", "Todas"],
            ["missing_source", "Sin pricing URL"],
            ["needs_category", "Sin categoría"],
            ["candidate", "Candidatas"],
            ["published", "Publicadas"],
          ] as const
        ).map(([key, label]) => (
          <Link
            key={key}
            href={key === "all" ? "/ops/tools" : `/ops/tools?filter=${key}`}
            className={`rounded-md border px-2.5 py-1 transition ${
              filter === key
                ? "border-signal/50 text-signal"
                : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-zinc-200"
            }`}
          >
            {label}
          </Link>
        ))}
        <Link
          href="/ops/tools/new"
          className="ml-auto rounded-md bg-signal px-3 py-1.5 text-sm font-medium text-zinc-950 hover:bg-signal/90"
        >
          Nueva tool
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-zinc-500">No hay tools en este filtro.</p>
      ) : (
        <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={`/ops/tools/${item.id}`}
                className="flex flex-col gap-1 px-4 py-3 transition hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-zinc-100">{item.name}</p>
                  <p className="text-xs text-zinc-500">{item.slug}</p>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] uppercase tracking-wide text-zinc-400">
                  <span className="rounded border border-white/10 px-1.5 py-0.5">
                    {item.publish_status || "—"}
                  </span>
                  {item.missing_pricing_source ? (
                    <span className="rounded border border-amber-500/40 px-1.5 py-0.5 text-amber-300">
                      sin URL
                    </span>
                  ) : null}
                  {item.needs_category ? (
                    <span className="rounded border border-amber-500/40 px-1.5 py-0.5 text-amber-300">
                      sin cat.
                    </span>
                  ) : (
                    <span className="rounded border border-white/10 px-1.5 py-0.5">
                      {item.category}
                    </span>
                  )}
                  {item.source_status ? (
                    <span className="rounded border border-white/10 px-1.5 py-0.5">
                      {item.source_status}
                    </span>
                  ) : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
