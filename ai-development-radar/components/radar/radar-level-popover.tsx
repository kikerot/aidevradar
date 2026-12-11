"use client";

import { useRef, useState } from "react";
import { RadarLevelIcon } from "@/components/radar/radar-level-icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { RadarLevel } from "@/lib/radar/types";
import { cn } from "@/lib/utils";

export function RadarLevelPopover({
  level,
  label,
  size = "sm",
  className,
}: {
  level: RadarLevel;
  label: string;
  size?: "xs" | "sm";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function openNow() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  }

  function closeSoon() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), 120);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex rounded-md p-0.5 outline-none hover:bg-surface-container focus-visible:ring-2 focus-visible:ring-signal/60",
            className,
          )}
          aria-label={label}
          onMouseEnter={openNow}
          onMouseLeave={closeSoon}
        >
          <RadarLevelIcon priority={level} size={size} alt="" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="center"
        className="w-auto border-outline-variant bg-surface-container-low px-2.5 py-1.5"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onMouseEnter={openNow}
        onMouseLeave={closeSoon}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface">{label}</p>
      </PopoverContent>
    </Popover>
  );
}
