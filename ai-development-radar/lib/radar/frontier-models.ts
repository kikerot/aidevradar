export type FrontierModelNote = {
  rank: number;
  pitch: string;
  bestFor: string[];
  compare: string[];
};

/**
 * Curated editorial notes for the model pages we want indexed.
 * These are the only LLM detail pages that should compete in search:
 * broad model catalogs are thin, frontier pages are not.
 */
export const FRONTIER_MODELS: Record<string, FrontierModelNote> = {
  "openai-gpt-6-2-astra-pro-20261117": {
    rank: 1,
    pitch:
      "GPT-6.2 Astra Pro es la variante de razonamiento profundo de Astra. Apunta a tareas largas donde el coste del token importa menos que acertar a la primera: refactors grandes, análisis de repos completos y problemas de investigación.",
    bestFor: ["Refactors multiarchivo", "Análisis de repos grandes", "Razonamiento profundo"],
    compare: ["anthropic-claude-opus-5-5-20260921", "google-gemini-4-neon-20261118"],
  },
  "openai-gpt-6-2-astra-20261117": {
    rank: 2,
    pitch:
      "GPT-6.2 Astra es el buque insignia generalista de OpenAI. La opción por defecto cuando necesitas buen código, tool calling fiable y contexto muy largo sin entrar en la variante Pro.",
    bestFor: ["Coding agent", "Tool calling", "Contexto largo"],
    compare: ["anthropic-claude-opus-5-5-20260921", "google-gemini-4-neon-20261118"],
  },
  "openai-gpt-6-2-sol-pro-20261117": {
    rank: 3,
    pitch:
      "GPT-6.2 Sol Pro sube el modo de razonamiento de Sol. Es la versión para tareas que necesitan más profundidad que el Sol normal, pero con un precio por token mucho menor que Astra.",
    bestFor: ["Razonamiento con presupuesto", "Automatizaciones largas"],
    compare: ["openai-gpt-6-2-sol-20261117", "deepseek-deepseek-v4-pro-20260813"],
  },
  "openai-gpt-6-2-sol-20261117": {
    rank: 4,
    pitch:
      "GPT-6.2 Sol es el modelo eficiente de la familia GPT-6.2. Buen equilibrio entre calidad, latencia y coste para producto y agentes de alto volumen.",
    bestFor: ["Producto", "Alto volumen", "Coste controlado"],
    compare: ["google-gemini-4-hydrogen-20261112", "deepseek-deepseek-v4-1-flash-20261017"],
  },
  "anthropic-claude-opus-5-5-20260921": {
    rank: 5,
    pitch:
      "Claude Opus 5.5 es el modelo frontier de Anthropic para trabajo agéntico sostenido. Destaca en cambios multi-paso sobre bases de código grandes y en seguir instrucciones largas sin perder el hilo.",
    bestFor: ["Agentes de coding", "Instrucciones largas", "Cambios multi-paso"],
    compare: ["openai-gpt-6-2-astra-20261117", "google-gemini-4-neon-20261118"],
  },
  "anthropic-claude-opus-5-20260723": {
    rank: 6,
    pitch:
      "Claude Opus 5 sigue siendo una referencia para razonamiento y código. Opus 5.5 lo mejora, pero esta versión sigue teniendo sentido si tu stack ya está calibrado con ella.",
    bestFor: ["Código existente", "Razonamiento", "Compatibilidad"],
    compare: ["anthropic-claude-opus-5-5-20260921", "anthropic-claude-fable-5-2-20261109"],
  },
  "anthropic-claude-fable-5-2-20261109": {
    rank: 7,
    pitch:
      "Claude Fable 5.2 es la línea editorial de Anthropic: escritura, análisis y razonamiento abierto. Encaja cuando el output se lee, no solo cuando se ejecuta.",
    bestFor: ["Escritura técnica", "Análisis", "Contenido largo"],
    compare: ["anthropic-claude-opus-5-5-20260921", "openai-gpt-6-2-astra-20261117"],
  },
  "anthropic-claude-fable-5-1-20260831": {
    rank: 8,
    pitch:
      "Claude Fable 5.1 es la generación anterior de Fable. Útil para comparar mejoras de estilo y razonamiento frente a 5.2 con el mismo prompt.",
    bestFor: ["Comparativas", "Escritura", "Análisis"],
    compare: ["anthropic-claude-fable-5-2-20261109", "openai-gpt-6-2-astra-20261117"],
  },
  "google-gemini-4-neon-20261118": {
    rank: 9,
    pitch:
      "Gemini 4 Neon es el modelo multimodal de Google para contexto enorme y razonamiento sobre documentos, vídeo y código. La opción a mirar cuando el input no es solo texto.",
    bestFor: ["Multimodal", "Contexto 1M", "Documentos y vídeo"],
    compare: ["openai-gpt-6-2-astra-20261117", "anthropic-claude-opus-5-5-20260921"],
  },
  "google-gemini-4-hydrogen-20261112": {
    rank: 10,
    pitch:
      "Gemini 4 Hydrogen es la variante eficiente de Gemini 4. Más barata que Neon, pensada para volumen y tareas donde la latencia manda.",
    bestFor: ["Alto volumen", "Latencia baja", "Coste"],
    compare: ["google-gemini-4-neon-20261118", "openai-gpt-6-2-sol-20261117"],
  },
  "google-gemini-4-carbon-20261110": {
    rank: 11,
    pitch:
      "Gemini 4 Carbon se posiciona para razonamiento técnico y flujos agénticos dentro del ecosistema Google. Buena alternativa si ya usas Vertex o AI Studio.",
    bestFor: ["Agentes", "Razonamiento técnico", "Ecosistema Google"],
    compare: ["google-gemini-4-neon-20261118", "anthropic-claude-opus-5-5-20260921"],
  },
  "google-gemini-4-argon-20261013": {
    rank: 12,
    pitch:
      "Gemini 4 Argon es la variante de contexto largo y trabajo documental. Encaja en pipelines que necesitan leer mucho antes de responder.",
    bestFor: ["Documentos largos", "Contexto masivo", "Extracción"],
    compare: ["google-gemini-4-neon-20261118", "google-gemini-4-carbon-20261110"],
  },
  "x-ai-grok-4-7-20260916": {
    rank: 13,
    pitch:
      "Grok 4.7 es el modelo frontier de xAI. Interesante por relación calidad/precio y por su comportamiento en tareas de razonamiento y actualidad.",
    bestFor: ["Razonamiento", "Actualidad", "Coste"],
    compare: ["openai-gpt-6-2-astra-20261117", "deepseek-deepseek-v4-pro-20260813"],
  },
  "x-ai-grok-4-6-20260810": {
    rank: 14,
    pitch:
      "Grok 4.6 es la generación anterior. Sigue siendo útil para comparar la evolución de xAI y para cargas donde 4.7 no aporta ventaja.",
    bestFor: ["Comparativas", "Razonamiento", "Coste"],
    compare: ["x-ai-grok-4-7-20260916", "openai-gpt-6-2-sol-20261117"],
  },
  "deepseek-deepseek-v4-pro-20260813": {
    rank: 15,
    pitch:
      "DeepSeek V4 Pro es la opción de razonamiento y código con mejor coste del mercado. Ideal para agentes que hacen muchas llamadas y no pueden pagar precios frontier.",
    bestFor: ["Agentes de bajo coste", "Código", "Razonamiento"],
    compare: ["deepseek-deepseek-v4-1-flash-20261017", "openai-gpt-6-2-sol-20261117"],
  },
  "deepseek-deepseek-v4-pro-20260423": {
    rank: 16,
    pitch:
      "DeepSeek V4 Pro 0423 es una instantánea anterior del mismo modelo. Útil para reproducir resultados y comparar cambios de comportamiento entre versiones.",
    bestFor: ["Reproducibilidad", "Comparativas"],
    compare: ["deepseek-deepseek-v4-pro-20260813", "deepseek-deepseek-v4-1-flash-20261017"],
  },
  "deepseek-deepseek-v4-1-flash-20261017": {
    rank: 17,
    pitch:
      "DeepSeek V4.1 Flash es el modelo eficiente para volumen. Si tu producto hace miles de llamadas cortas, esta es una de las primeras opciones a medir.",
    bestFor: ["Alto volumen", "Llamadas cortas", "Coste"],
    compare: ["deepseek-deepseek-v4-pro-20260813", "google-gemini-4-hydrogen-20261112"],
  },
  "deepseek-deepseek-v4-1-flash-20260910": {
    rank: 18,
    pitch:
      "DeepSeek V4.1 Flash 0910 es la instantánea inicial de V4.1 Flash. La versión 1017 es la que conviene usar por defecto; esta queda para comparativas.",
    bestFor: ["Comparativas", "Reproducibilidad"],
    compare: ["deepseek-deepseek-v4-1-flash-20261017", "deepseek-deepseek-v4-pro-20260813"],
  },
  "meta-muse-wonder-20261012": {
    rank: 19,
    pitch:
      "Meta Muse Wonder es el modelo agéntico de Meta para tareas que requieren planificación y varias herramientas. Alternativa a considerar fuera del ecosistema OpenAI/Anthropic.",
    bestFor: ["Agentes", "Planificación", "Tool use"],
    compare: ["anthropic-claude-opus-5-5-20260921", "openai-gpt-6-2-astra-20261117"],
  },
  "meta-muse-ember-20261109": {
    rank: 20,
    pitch:
      "Meta Muse Ember es el modelo pequeño y eficiente de la familia Muse. Pensado para subtareas repetitivas dentro de agentes: routing, extracción y tool calls.",
    bestFor: ["Router de agentes", "Extracción", "Subtareas"],
    compare: ["deepseek-deepseek-v4-1-flash-20261017", "meta-muse-wonder-20261012"],
  },
  "moonshotai-kimi-k3-1-pro-20261023": {
    rank: 21,
    pitch:
      "Kimi K3.1 Pro es el frontier multimodal de Moonshot. Buen candidato para contexto largo y cargas mixtas texto/imagen fuera de los proveedores habituales.",
    bestFor: ["Multimodal", "Contexto largo", "Alternativas"],
    compare: ["google-gemini-4-neon-20261118", "deepseek-deepseek-v4-pro-20260813"],
  },
};

export function getFrontierModel(slug: string | null | undefined): FrontierModelNote | null {
  if (!slug) return null;
  return FRONTIER_MODELS[slug] ?? null;
}
