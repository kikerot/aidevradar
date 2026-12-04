"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Pause, Play } from "lucide-react";
import { useI18n } from "@/components/radar/language-provider";

const COLS = 34;
const ROWS = 14;

const FALLBACK = Array.from({ length: ROWS }, (_, r) =>
  Array.from({ length: COLS }, (_, c) => ((r * 7 + c * 13) % 2 === 0 ? "1" : "0")).join(""),
).join("\n");

type Mask = { name: string; grid: boolean[][]; dist: number[][] };

function buildMasks(): Mask[] {
  const brands = [
    {
      name: "OpenAI",
      draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        ctx.translate(w / 2, h / 2);
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.1;
        const r = Math.min(w, h) * 0.27;
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          ctx.save();
          ctx.rotate(a);
          ctx.beginPath();
          ctx.arc(0, -r * 0.72, r * 0.56, 0.25, Math.PI * 1.55);
          ctx.stroke();
          ctx.restore();
        }
      },
    },
    {
      name: "Anthropic",
      draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        ctx.fillStyle = "#fff";
        ctx.save();
        ctx.translate(w * 0.16, h * 0.14);
        ctx.scale((w * 0.68) / 24, (h * 0.72) / 24);
        ctx.beginPath();
        ctx.moveTo(13.8, 3);
        ctx.lineTo(17.2, 3);
        ctx.lineTo(22.5, 21);
        ctx.lineTo(19.1, 21);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(8.5, 3);
        ctx.lineTo(11.8, 3);
        ctx.lineTo(6.2, 21);
        ctx.lineTo(2.8, 21);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(10.2, 3);
        ctx.lineTo(15.6, 21);
        ctx.lineTo(12.3, 21);
        ctx.lineTo(7.1, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      },
    },
    {
      name: "Google",
      draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        ctx.strokeStyle = "#fff";
        ctx.fillStyle = "#fff";
        const cx = w / 2;
        const cy = h / 2;
        const r = Math.min(w, h) * 0.34;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, r, -0.45, Math.PI * 1.78, true);
        ctx.stroke();
        ctx.fillRect(cx - 0.5, cy - 1.5, r + 1.5, 2.8);
      },
    },
    {
      name: "Mistral AI",
      draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        ctx.fillStyle = "#fff";
        const pw = w * 0.13;
        const ph = h * 0.16;
        const ox = w * 0.18;
        const oy = h * 0.16;
        const blocks = [
          [0, 0],
          [4, 0],
          [0, 1],
          [1, 1],
          [3, 1],
          [4, 1],
          [0, 2],
          [1, 2],
          [2, 2],
          [3, 2],
          [4, 2],
          [0, 3],
          [2, 3],
          [4, 3],
          [0, 4],
          [4, 4],
        ];
        blocks.forEach(([bx, by]) => ctx.fillRect(ox + bx * pw, oy + by * ph, pw * 0.92, ph * 0.92));
      },
    },
    {
      name: "DeepSeek",
      draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        ctx.fillStyle = "#fff";
        ctx.save();
        ctx.translate(w * 0.14, h * 0.14);
        ctx.scale((w * 0.72) / 24, (h * 0.72) / 24);
        ctx.beginPath();
        ctx.moveTo(4, 15);
        ctx.quadraticCurveTo(4, 7, 13, 6);
        ctx.quadraticCurveTo(18, 5, 21, 9);
        ctx.quadraticCurveTo(18, 12, 19, 16);
        ctx.quadraticCurveTo(14, 19, 7, 18);
        ctx.lineTo(2, 20);
        ctx.lineTo(4, 15);
        ctx.closePath();
        ctx.fill();
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.arc(14.5, 11.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    },
  ];

  return brands.map((brand) => {
    const c = document.createElement("canvas");
    c.width = COLS;
    c.height = ROWS;
    const ctx = c.getContext("2d");
    if (!ctx) return { name: brand.name, grid: [], dist: [] };
    brand.draw(ctx, COLS, ROWS);
    const data = ctx.getImageData(0, 0, COLS, ROWS).data;
    const grid = Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLS }, (_, col) => data[(r * COLS + col) * 4 + 3] > 90),
    );
    const dist = Array.from({ length: ROWS }, () => Array(COLS).fill(99));
    for (let r = 0; r < ROWS; r++) {
      for (let col = 0; col < COLS; col++) {
        if (!grid[r][col]) {
          dist[r][col] = 0;
          continue;
        }
        const neighbors = [
          [r - 1, col],
          [r + 1, col],
          [r, col - 1],
          [r, col + 1],
        ];
        if (neighbors.some(([nr, nc]) => nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || !grid[nr][nc])) {
          dist[r][col] = 1;
        }
      }
    }
    for (let pass = 0; pass < 6; pass++) {
      for (let r = 1; r < ROWS - 1; r++) {
        for (let col = 1; col < COLS - 1; col++) {
          if (grid[r][col] && dist[r][col] > 1) {
            dist[r][col] = Math.min(
              dist[r][col],
              1 + Math.min(dist[r - 1][col], dist[r + 1][col], dist[r][col - 1], dist[r][col + 1]),
            );
          }
        }
      }
    }
    return { name: brand.name, grid, dist };
  });
}

export function BinarySilhouette() {
  const { locale } = useI18n();
  const { resolvedTheme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [brand, setBrand] = useState("OpenAI");
  const [phase, setPhase] = useState(locale === "en" ? "Formation" : "Formación");

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const masks = buildMasks();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const dark = resolvedTheme !== "light";
    const litColor = dark ? "rgba(241, 238, 230, 0.72)" : "rgba(28, 27, 25, 0.78)";
    const dimColor = dark ? "rgba(172, 171, 169, 0.07)" : "rgba(28, 27, 25, 0.10)";
    if (reduced) {
      pausedRef.current = true;
      setPaused(true);
    }
    let brandIdx = 0;
    let elapsed = 2600;
    let lastTs = performance.now();
    let frame = 0;
    let lastPhase = "";
    let lastBrand = "";

    const phaseLabel = (ms: number) => {
      if (ms < 2000) return locale === "en" ? "Formation" : "Formación";
      if (ms < 5000) return locale === "en" ? "Recognizable" : "Marca reconocible";
      if (ms < 7000) return locale === "en" ? "Dissolution" : "Disolución";
      return locale === "en" ? "Rest" : "Reposo";
    };

    const render = (ms: number) => {
      const mask = masks[brandIdx];
      if (!mask?.grid.length) return;
      if (mask.name !== lastBrand) {
        lastBrand = mask.name;
        setBrand(mask.name);
      }
      const p = phaseLabel(ms);
      if (p !== lastPhase) {
        lastPhase = p;
        setPhase(p);
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = "500 11px 'Geist Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const cw = canvas.width / COLS;
      const ch = canvas.height / ROWS;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const digit = (r * 7 + c * 13) % 2 === 0 ? "1" : "0";
          const active = mask.grid[r][c];
          let lit = false;
          if (active) {
            const group = (r * 3 + c * 5) % 6;
            if (ms < 2000) lit = group <= (ms / 2000) * 6;
            else if (ms < 5000) lit = true;
            else if (ms < 7000) lit = mask.dist[r][c] > ((ms - 5000) / 2000) * 4.5;
          }
          ctx.fillStyle = lit ? litColor : dimColor;
          ctx.fillText(digit, c * cw + cw / 2, r * ch + ch / 2);
        }
      }
    };

    const tick = (ts: number) => {
      const dt = ts - lastTs;
      lastTs = ts;
      if (!pausedRef.current) {
        elapsed += dt;
        if (elapsed >= 8000) {
          elapsed = 0;
          brandIdx = (brandIdx + 1) % masks.length;
        }
        render(elapsed);
      }
      frame = requestAnimationFrame(tick);
    };

    render(2600);
    if (!reduced) frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [locale, resolvedTheme]);

  return (
    <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded border border-outline-variant bg-surface-container-low p-gutter-md">
      <pre
        className="pointer-events-none absolute inset-0 overflow-hidden p-2 font-mono text-[9px] leading-[12px] text-on-surface-variant/[0.06]"
        aria-hidden
      >
        {FALLBACK}
      </pre>
      <div className="z-10 flex items-center justify-between gap-2">
        <span className="font-mono text-mono-sm text-on-surface-variant">
          {locale === "en" ? "Binary silhouette" : "Silueta binaria"} · {brand}
        </span>
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          className="inline-flex items-center gap-1.5 rounded px-2 py-1 font-sans text-label-md text-primary transition-colors duration-state-change hover:text-on-primary-container"
        >
          {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
          {paused ? (locale === "en" ? "Resume" : "Reanudar") : locale === "en" ? "Pause" : "Pausar animación"}
        </button>
      </div>
      <div className="pointer-events-none relative flex flex-1 select-none items-center justify-center overflow-hidden py-2" aria-hidden>
        <canvas ref={canvasRef} width={380} height={170} className="h-[170px] w-full max-w-[380px]" />
      </div>
      <div className="z-10 flex items-center justify-between font-mono text-mono-sm text-on-surface-variant">
        <span>{locale === "en" ? "8s cycle · fixed 0/1 matrix" : "Ciclo 8s · Matriz fija 0/1"}</span>
        <span className="tabular-nums">{phase}</span>
      </div>
    </div>
  );
}
