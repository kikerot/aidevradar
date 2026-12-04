import { cn } from "@/lib/utils";

/**
 * Radar / crosshair mark from the supplied identity.
 * Strokes use currentColor so the mark follows the active theme.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("shrink-0 text-on-surface", className)}
    >
      <circle cx="32" cy="32" r="26" />
      <circle cx="32" cy="32" r="21" strokeWidth="1.2" strokeDasharray="0.4 4" />
      <path d="M34.78 16.24 A16 16 0 0 1 47.75 29.22" />
      <path d="M47.75 34.78 A16 16 0 0 1 34.78 47.75" />
      <path d="M29.22 47.75 A16 16 0 0 1 16.25 34.78" />
      <path d="M16.25 29.22 A16 16 0 0 1 29.22 16.24" />
      <circle cx="32" cy="32" r="9" />
      <path d="M32 15v12" />
      <path d="M32 37v12" />
      <path d="M15 32h12" />
      <path d="M37 32h12" />
      <path d="M32 32 50 14" />
      <circle cx="50" cy="14" r="4.4" fill="currentColor" stroke="none" className="text-primary" />
    </svg>
  );
}
