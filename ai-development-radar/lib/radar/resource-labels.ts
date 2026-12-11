import type { DesignResourcePricing } from "@/lib/radar/types";

export type Locale = "es" | "en";

/** Etiquetas canónicas (sin tilde) → texto por idioma. */
export const RESOURCE_TAG_LABELS: Record<string, { es: string; en: string }> = {
  diseno: { es: "Diseño", en: "Design" },
  visual: { es: "Visual", en: "Visual" },
  prompt: { es: "Prompt", en: "Prompt" },
  tipos: { es: "Tipos", en: "Type" },
  herramienta: { es: "Herramienta", en: "Tool" },
};

export const RESOURCE_TAG_ORDER = ["diseno", "visual", "prompt", "tipos", "herramienta"] as const;

export const RESOURCE_PRICING_LABELS: Record<DesignResourcePricing, { es: string; en: string }> = {
  gratis: { es: "Gratis", en: "Free" },
  freemium: { es: "Freemium", en: "Freemium" },
  de_pago: { es: "De pago", en: "Paid" },
};

export function resourceTagLabel(tag: string, locale: Locale = "es"): string {
  return RESOURCE_TAG_LABELS[tag]?.[locale] ?? tag;
}

export function resourcePricingLabel(pricing: DesignResourcePricing, locale: Locale = "es"): string {
  return RESOURCE_PRICING_LABELS[pricing]?.[locale] ?? pricing;
}

/** Clases del badge de precio: gratis = verde, freemium = naranja, de_pago = rojo. */
export function resourcePricingBadgeClass(pricing: DesignResourcePricing): string {
  switch (pricing) {
    case "gratis":
      return "border-success/40 text-success";
    case "freemium":
      return "border-warning/40 text-warning";
    case "de_pago":
      return "border-error/40 text-error";
    default:
      return "border-outline text-on-surface-variant";
  }
}
