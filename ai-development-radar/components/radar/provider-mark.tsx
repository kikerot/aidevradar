"use client";

import { useMemo, useState } from "react";

const PROVIDER_SLUGS: Record<string, string> = {
  openai: "openai",
  anthropic: "anthropic",
  google: "google",
  deepseek: "deepseek",
  meta: "meta",
  mistral: "mistralai",
  mistralai: "mistralai",
  xai: "x",
  alibaba: "alibabacloud",
  baidu: "baidu",
  tencent: "tencentqq",
  moonshotai: "moonshotai",
  moonshot: "moonshotai",
  zhipuai: "zhipu",
  zhipu: "zhipu",
  nvidia: "nvidia",
  cohere: "cohere",
  perplexity: "perplexity",
  amazon: "amazon",
  microsoft: "microsoft",
  minimax: "minimax",
};

const FALLBACK_COLORS = [
  "bg-signal/15 text-signal",
  "bg-beam/15 text-beam-glow",
  "bg-emerald-500/15 text-success",
  "bg-amber-500/15 text-primary",
  "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
];

function normalize(provider: string | null | undefined): string {
  return String(provider || "")
    .replace(/^~/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
}

export function ProviderMark({
  provider,
  name,
}: {
  provider: string | null | undefined;
  name: string;
}) {
  const [failed, setFailed] = useState(false);
  const key = normalize(provider || name.split(":")[0]);
  const slug = PROVIDER_SLUGS[key] ?? key;
  const color = useMemo(() => {
    let hash = 0;
    for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
  }, [key]);
  const initial = (provider || name || "?").replace(/^~/, "").trim().charAt(0).toUpperCase() || "?";

  if (slug && !failed) {
    return (
      <img
        src={`https://cdn.simpleicons.org/${encodeURIComponent(slug)}`}
        alt=""
        title={provider || name}
        width={16}
        height={16}
        loading="lazy"
        className="h-4 w-4 shrink-0 opacity-80"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span
      title={provider || name}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${color}`}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
