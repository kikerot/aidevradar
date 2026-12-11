"use client";

import { useEffect, useState } from "react";
import { ThumbsUp } from "lucide-react";
import { useI18n } from "@/components/radar/language-provider";

const STORAGE_KEY = "aidevradar-resource-votes";

function readVotedSlugs(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function ResourceVoteButton({
  slug,
  initialVotes,
  className = "",
}: {
  slug: string;
  initialVotes: number;
  className?: string;
}) {
  const { t } = useI18n();
  const [voted, setVoted] = useState(false);
  const [votes, setVotes] = useState(initialVotes);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setVoted(readVotedSlugs().includes(slug));
  }, [slug]);

  async function vote() {
    if (voted || pending) return;
    setPending(true);
    try {
      const res = await fetch("/api/resources/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const data = (await res.json()) as { ok?: boolean; alreadyVoted?: boolean; votes?: number };
      if (typeof data.votes === "number") setVotes(data.votes);
      if (data.ok || data.alreadyVoted) {
        setVoted(true);
        try {
          const slugs = readVotedSlugs();
          if (!slugs.includes(slug)) {
            slugs.push(slug);
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs));
          }
        } catch {
          // localStorage no disponible; se relee en el próximo mount
        }
      }
    } catch {
      // error de red: no marcamos como votado
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={vote}
      disabled={voted || pending}
      aria-pressed={voted}
      title={t("handy.vote")}
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-mono-sm transition-colors disabled:cursor-default ${
        voted
          ? "border-primary/40 text-primary"
          : "border-outline-variant text-on-surface-variant hover:border-primary/40 hover:text-primary"
      } ${className}`}
    >
      <ThumbsUp className={`size-3.5 ${voted ? "fill-current" : ""}`} aria-hidden />
      <span className="tabular-nums">{votes}</span>
      <span className="sr-only">{voted ? t("handy.voted") : t("handy.vote")}</span>
    </button>
  );
}
