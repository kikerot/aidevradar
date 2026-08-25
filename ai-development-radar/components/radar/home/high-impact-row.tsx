"use client";

import type { ReactNode } from "react";
import { BreakoutFeature } from "@/components/radar/breakout-feature";
import { BiggestPriceDropCard } from "@/components/radar/home/biggest-price-drop-card";
import { EditorsPickCard } from "@/components/radar/home/editors-pick-card";
import type { BiggestPriceDrop, EditorPick, RadarCatalogItem } from "@/lib/radar/types";

export function HighImpactRow({
  priceDrop,
  editorPick,
  breakout,
}: {
  priceDrop: BiggestPriceDrop | null;
  editorPick: EditorPick | null;
  breakout: RadarCatalogItem | null;
}) {
  const cards: Array<{ key: string; node: ReactNode }> = [];
  if (priceDrop) cards.push({ key: "drop", node: <BiggestPriceDropCard drop={priceDrop} /> });
  if (editorPick) cards.push({ key: "pick", node: <EditorsPickCard pick={editorPick} /> });
  if (breakout) cards.push({ key: "breakout", node: <BreakoutFeature item={breakout} variant="card" /> });
  if (!cards.length) return null;

  return (
    <section className="mt-10">
      <div className="flex flex-col gap-4 md:flex-row">
        {cards.map((card) => (
          <div key={card.key} className="min-w-0 flex-1">
            {card.node}
          </div>
        ))}
      </div>
    </section>
  );
}
