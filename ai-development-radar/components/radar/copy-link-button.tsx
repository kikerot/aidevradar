"use client";

import { useState } from "react";

export function CopyLinkButton({ url, label, copiedLabel }: { url: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="rounded-full border border-outline-variant px-3 py-1 text-xs text-on-surface-variant transition hover:border-signal/40 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/70"
    >
      {copied ? copiedLabel : label}
    </button>
  );
}
