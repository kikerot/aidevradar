import type { Locale } from "@/lib/i18n";

const CATEGORY_LABELS_EN: Record<string, string> = {
  "Diseño y UI": "Design & UI",
  Frontend: "Frontend",
  "Testing y QA": "Testing & QA",
  SEO: "SEO",
  "Anti-slop": "Anti-slop",
  "Vídeo y media": "Video & media",
  "Datos y bases de datos": "Data & databases",
  "Cloud e infraestructura": "Cloud & infrastructure",
  Seguridad: "Security",
  "IA y modelos": "AI & models",
  "Agentes y automatización": "Agents & automation",
  "Desarrollo y arquitectura": "Development & architecture",
  "Documentación y escritura": "Docs & writing",
  "Marketing y contenido": "Marketing & content",
  Mobile: "Mobile",
  Productividad: "Productivity",
  "Escritura y contenido": "Writing & content",
  "Skills para agentes": "Agent skills",
};

export function skillCategoryLabel(category: string | null | undefined, locale: Locale) {
  if (!category) return null;
  if (locale === "es") return category;
  return CATEGORY_LABELS_EN[category] ?? category;
}
