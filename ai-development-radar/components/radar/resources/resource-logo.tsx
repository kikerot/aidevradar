"use client";

import { useState } from "react";

/** Logo del recurso con fallback a la inicial. Sirve archivos locales de /public. */
export function ResourceLogo({
  name,
  logoUrl,
  className = "size-8",
}: {
  name: string;
  logoUrl: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const fallback = (
    <span
      className={`flex shrink-0 items-center justify-center rounded border border-outline-variant bg-surface-container-high font-mono text-mono-md text-on-surface-variant ${className}`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );

  if (!logoUrl || failed) return fallback;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logoUrl}
      alt={name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded object-contain p-0.5 ${className}`}
    />
  );
}
