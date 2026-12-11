"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export type TrendPoint = {
  date: string;
  value: number;
};

function formatShortDate(date: string, locale: "es" | "en") {
  const parsed = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString(locale === "en" ? "en-GB" : "es-ES", {
    day: "2-digit",
    month: "short",
  });
}

export function MetricTrendChart({
  points,
  label,
  locale,
  formatValue,
  className,
}: {
  points: TrendPoint[];
  label: string;
  locale: "es" | "en";
  formatValue: (value: number) => string;
  className?: string;
}) {
  const gradientId = useId().replace(/:/g, "");

  if (points.length < 2) {
    return (
      <p className={cn("font-mono text-sm text-on-surface-variant", className)}>
        {points[0] ? formatValue(points[0].value) : "—"}
      </p>
    );
  }

  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || Math.max(1, max * 0.05);
  const paddedMin = Math.max(0, min - span * 0.15);
  const paddedMax = max + span * 0.15;
  const range = paddedMax - paddedMin || 1;

  const width = 420;
  const height = 150;
  const padX = 10;
  const padTop = 14;
  const padBottom = 28;
  const plotWidth = width - padX * 2;
  const plotHeight = height - padTop - padBottom;

  const coords = points.map((point, index) => {
    const x = padX + (index / (points.length - 1)) * plotWidth;
    const y = padTop + (1 - (point.value - paddedMin) / range) * plotHeight;
    return { ...point, x, y };
  });

  const line = coords
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padBottom).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padBottom).toFixed(1)} Z`;

  const first = points[0].value;
  const last = points[points.length - 1].value;
  const delta = first > 0 ? ((last - first) / first) * 100 : null;

  return (
    <figure className={cn("m-0", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-on-surface-variant">
            {label}
          </p>
          <p className="mt-1 font-mono text-mono-lg text-on-surface tabular-nums">
            {formatValue(last)}
          </p>
        </div>
        {delta != null ? (
          <p
            className={cn(
              "font-mono text-mono-sm tabular-nums",
              delta >= 0 ? "text-success" : "text-primary",
            )}
          >
            {delta >= 0 ? "+" : ""}
            {delta.toFixed(1)}%
          </p>
        ) : null}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-3 h-auto w-full overflow-visible"
        role="img"
        aria-label={`${label}: ${points.map((point) => `${formatShortDate(point.date, locale)} ${formatValue(point.value)}`).join(", ")}`}
      >
        <title>{label}</title>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((ratio) => {
          const y = padTop + ratio * plotHeight;
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="var(--outline-variant)"
              strokeWidth="1"
              strokeDasharray={ratio === 0 ? undefined : "3 4"}
            />
          );
        })}

        <path d={area} fill={`url(#${gradientId})`} />
        <path
          d={line}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {coords.map((point, index) => (
          <circle
            key={point.date}
            cx={point.x}
            cy={point.y}
            r={index === coords.length - 1 ? 4 : 2.5}
            fill="var(--primary)"
            stroke="var(--surface)"
            strokeWidth={index === coords.length - 1 ? 2 : 0}
          />
        ))}

        <text
          x={padX}
          y={height - 8}
          className="fill-[var(--on-surface-variant)] font-mono text-[10px]"
        >
          {formatShortDate(points[0].date, locale)}
        </text>
        <text
          x={width - padX}
          y={height - 8}
          textAnchor="end"
          className="fill-[var(--on-surface-variant)] font-mono text-[10px]"
        >
          {formatShortDate(points[points.length - 1].date, locale)}
        </text>
      </svg>
    </figure>
  );
}
