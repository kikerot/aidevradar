import {
  PRICING_LABELS,
  type PricingLabel,
} from "@/lib/tools/constants";

const LABEL_SET = new Set<string>(PRICING_LABELS);

export function isPricingLabel(value: string): value is PricingLabel {
  return LABEL_SET.has(value);
}

export function uniquePricingLabels(labels: readonly string[]): PricingLabel[] {
  const seen = new Set<PricingLabel>();
  const out: PricingLabel[] = [];
  for (const raw of labels) {
    const label = raw.trim().toUpperCase().replace(/[\s-]+/g, "_");
    if (!isPricingLabel(label) || seen.has(label)) continue;
    seen.add(label);
    out.push(label);
  }
  return out;
}

/** `radar_items.is_free` is never the Tools source of truth. */
export function pricingAuthority(item: {
  is_free?: boolean | null;
  pricing_labels?: readonly string[] | null;
}): PricingLabel[] {
  void item.is_free;
  return uniquePricingLabels(item.pricing_labels ?? []);
}

export function coercePlanPrice(input: {
  price?: number | null;
  isEnterprise?: boolean | null;
  isCustomPricing?: boolean | null;
}): number | null {
  if (input.isEnterprise || input.isCustomPricing) return null;
  if (input.price == null || Number.isNaN(Number(input.price))) return null;
  return Number(input.price);
}

export function allowsMultiplePricingLabels(labels: readonly PricingLabel[]): boolean {
  return uniquePricingLabels(labels).length === labels.length || labels.length > 1;
}
