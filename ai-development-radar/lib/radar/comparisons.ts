export type Comparison = {
  slug: string;
  left: string;
  right: string;
  titleEs: string;
  titleEn: string;
  introEs: string;
  introEn: string;
  verdictEs: string;
  verdictEn: string;
  pickLeftEs: string[];
  pickLeftEn: string[];
  pickRightEs: string[];
  pickRightEn: string[];
};

/**
 * Curated head-to-head pages. We only publish comparisons where both models
 * are in the frontier set, so every page can link to two complete model pages.
 */
export const COMPARISONS: Comparison[] = [
  {
    slug: "gpt-6-2-astra-vs-claude-opus-5-5",
    left: "openai-gpt-6-2-astra-20261117",
    right: "anthropic-claude-opus-5-5-20260921",
    titleEs: "GPT-6.2 Astra vs Claude Opus 5.5",
    titleEn: "GPT-6.2 Astra vs Claude Opus 5.5",
    introEs:
      "Los dos modelos generalistas más usados para coding agéntico. Astra juega la carta del contexto y el tool calling; Opus 5.5, la de seguir instrucciones largas sin perder el hilo.",
    introEn:
      "The two most used general-purpose models for agentic coding. Astra bets on context and tool calling; Opus 5.5 bets on following long instructions without losing the thread.",
    verdictEs:
      "Para agentes que encadenan muchas herramientas y leen repos grandes, Astra suele ser la apuesta por defecto. Para cambios multi-paso donde la instrucción es larga y el margen de error bajo, Opus 5.5 es más predecible. La decisión real se toma midiendo tu propio prompt, no el benchmark de otro.",
    verdictEn:
      "For agents that chain many tools and read large repos, Astra is usually the default bet. For multi-step changes where the instruction is long and the margin for error is small, Opus 5.5 is more predictable. The real decision comes from measuring your own prompt, not someone else's benchmark.",
    pickLeftEs: ["Tool calling intensivo", "Contexto muy largo", "Coding agent generalista"],
    pickLeftEn: ["Tool-heavy workloads", "Very long context", "General-purpose coding agent"],
    pickRightEs: ["Refactors multi-paso", "Instrucciones largas", "Revisión de código"],
    pickRightEn: ["Multi-step refactors", "Long instructions", "Code review"],
  },
  {
    slug: "gpt-6-2-astra-vs-gemini-4-neon",
    left: "openai-gpt-6-2-astra-20261117",
    right: "google-gemini-4-neon-20261118",
    titleEs: "GPT-6.2 Astra vs Gemini 4 Neon",
    titleEn: "GPT-6.2 Astra vs Gemini 4 Neon",
    introEs:
      "Astra es texto y código con tool calling maduro. Neon añade multimodal real y contexto de un millón de tokens dentro del ecosistema Google.",
    introEn:
      "Astra is text and code with mature tool calling. Neon adds real multimodality and a one-million-token context inside the Google ecosystem.",
    verdictEs:
      "Si tu input es solo texto y código, Astra suele dar menos sorpresas. Si necesitas leer vídeo, PDFs escaneados o imágenes dentro del mismo pipeline, Neon evita montar un segundo modelo. El coste y la latencia del multimodal son el factor que decide.",
    verdictEn:
      "If your input is only text and code, Astra is usually less surprising. If you need to read video, scanned PDFs or images inside the same pipeline, Neon saves you from adding a second model. Multimodal cost and latency are the deciding factor.",
    pickLeftEs: ["Código y texto", "Tool calling", "Integración OpenAI"],
    pickLeftEn: ["Code and text", "Tool calling", "OpenAI integration"],
    pickRightEs: ["Multimodal", "Documentos y vídeo", "Ecosistema Google"],
    pickRightEn: ["Multimodal", "Documents and video", "Google ecosystem"],
  },
  {
    slug: "claude-opus-5-5-vs-gemini-4-neon",
    left: "anthropic-claude-opus-5-5-20260921",
    right: "google-gemini-4-neon-20261118",
    titleEs: "Claude Opus 5.5 vs Gemini 4 Neon",
    titleEn: "Claude Opus 5.5 vs Gemini 4 Neon",
    introEs:
      "Opus 5.5 es el modelo de trabajo sostenido de Anthropic. Neon es la apuesta multimodal de Google para contexto masivo.",
    introEn:
      "Opus 5.5 is Anthropic's sustained-work model. Neon is Google's multimodal bet for massive context.",
    verdictEs:
      "Para editar una base de código durante horas, Opus 5.5 mantiene mejor el plan. Para extraer información de material no textual, Neon es más directo. No compiten exactamente por la misma tarea, y ahí está la decisión.",
    verdictEn:
      "For editing a codebase over hours, Opus 5.5 holds the plan better. For extracting information from non-text material, Neon is more direct. They don't compete for exactly the same task, and that is the decision.",
    pickLeftEs: ["Sesiones largas de coding", "Instrucciones complejas", "Revisión"],
    pickLeftEn: ["Long coding sessions", "Complex instructions", "Review"],
    pickRightEs: ["Vídeo e imágenes", "Contexto 1M", "Extracción documental"],
    pickRightEn: ["Video and images", "1M context", "Document extraction"],
  },
  {
    slug: "gpt-6-2-sol-vs-gemini-4-hydrogen",
    left: "openai-gpt-6-2-sol-20261117",
    right: "google-gemini-4-hydrogen-20261112",
    titleEs: "GPT-6.2 Sol vs Gemini 4 Hydrogen",
    titleEn: "GPT-6.2 Sol vs Gemini 4 Hydrogen",
    introEs:
      "Dos modelos eficientes para volumen. Sol prioriza calidad dentro de la familia GPT-6.2; Hydrogen prioriza latencia y coste dentro de Gemini 4.",
    introEn:
      "Two efficient models for volume. Sol prioritises quality within the GPT-6.2 family; Hydrogen prioritises latency and cost within Gemini 4.",
    verdictEs:
      "Si tu producto necesita respuestas cortas y millones de llamadas, Hydrogen suele ganar en coste. Si la calidad del output se nota en la experiencia, Sol justifica la diferencia. Mide latencia p95 y coste por tarea, no precio por token.",
    verdictEn:
      "If your product needs short answers and millions of calls, Hydrogen usually wins on cost. If output quality shows in the experience, Sol justifies the difference. Measure p95 latency and cost per task, not price per token.",
    pickLeftEs: ["Calidad en volumen", "Producto", "Tool calls simples"],
    pickLeftEn: ["Quality at volume", "Product", "Simple tool calls"],
    pickRightEs: ["Coste mínimo", "Latencia baja", "Alto volumen"],
    pickRightEn: ["Minimum cost", "Low latency", "High volume"],
  },
  {
    slug: "gpt-6-2-astra-pro-vs-claude-opus-5-5",
    left: "openai-gpt-6-2-astra-pro-20261117",
    right: "anthropic-claude-opus-5-5-20260921",
    titleEs: "GPT-6.2 Astra Pro vs Claude Opus 5.5",
    titleEn: "GPT-6.2 Astra Pro vs Claude Opus 5.5",
    introEs:
      "La versión de razonamiento profundo de Astra frente al modelo de trabajo agéntico de Anthropic. Ambos están pensados para tareas donde acertar a la primera importa.",
    introEn:
      "Astra's deep-reasoning variant versus Anthropic's agentic work model. Both target tasks where getting it right the first time matters.",
    verdictEs:
      "Astra Pro tiende a ser más fuerte en problemas de investigación y análisis de repos completos. Opus 5.5 es más consistente en cambios de código incrementales y en seguir un plan largo. Si el coste por hora de ingeniero es alto, prueba ambos con tu caso real.",
    verdictEn:
      "Astra Pro tends to be stronger on research problems and whole-repo analysis. Opus 5.5 is more consistent on incremental code changes and following a long plan. If engineer time is expensive, test both on your real case.",
    pickLeftEs: ["Investigación", "Análisis de repos", "Razonamiento profundo"],
    pickLeftEn: ["Research", "Repo analysis", "Deep reasoning"],
    pickRightEs: ["Cambios incrementales", "Planes largos", "Coding agéntico"],
    pickRightEn: ["Incremental changes", "Long plans", "Agentic coding"],
  },
  {
    slug: "deepseek-v4-pro-vs-gpt-6-2-sol",
    left: "deepseek-deepseek-v4-pro-20260813",
    right: "openai-gpt-6-2-sol-20261117",
    titleEs: "DeepSeek V4 Pro vs GPT-6.2 Sol",
    titleEn: "DeepSeek V4 Pro vs GPT-6.2 Sol",
    introEs:
      "El modelo de razonamiento de bajo coste frente al eficiente de OpenAI. La comparación real es coste por tarea, no precio por millón de tokens.",
    introEn:
      "The low-cost reasoning model versus OpenAI's efficient option. The real comparison is cost per task, not price per million tokens.",
    verdictEs:
      "DeepSeek gana cuando el volumen es alto y la tarea está bien acotada. Sol gana cuando necesitas tool calling fiable y menos reintentos. Haz la cuenta con reintentos incluidos: un modelo barato que falla dos veces sale caro.",
    verdictEn:
      "DeepSeek wins when volume is high and the task is well scoped. Sol wins when you need reliable tool calling and fewer retries. Do the maths with retries included: a cheap model that fails twice is expensive.",
    pickLeftEs: ["Agentes de bajo coste", "Código", "Razonamiento acotado"],
    pickLeftEn: ["Low-cost agents", "Code", "Scoped reasoning"],
    pickRightEs: ["Fiabilidad", "Producto", "Tool calling"],
    pickRightEn: ["Reliability", "Product", "Tool calling"],
  },
  {
    slug: "grok-4-7-vs-gpt-6-2-astra",
    left: "x-ai-grok-4-7-20260916",
    right: "openai-gpt-6-2-astra-20261117",
    titleEs: "Grok 4.7 vs GPT-6.2 Astra",
    titleEn: "Grok 4.7 vs GPT-6.2 Astra",
    introEs:
      "Grok 4.7 compite por relación calidad/precio y por su comportamiento en tareas de actualidad. Astra es la referencia generalista de OpenAI.",
    introEn:
      "Grok 4.7 competes on quality-to-price and on current-events tasks. Astra is OpenAI's general-purpose reference.",
    verdictEs:
      "Para código puro y tool calling, Astra sigue siendo la opción más predecible. Grok tiene sentido cuando el coste manda o cuando necesitas razonar sobre información reciente. Verifica siempre la fecha de corte de conocimiento del modelo que uses.",
    verdictEn:
      "For pure code and tool calling, Astra remains the more predictable option. Grok makes sense when cost matters or when you need to reason over recent information. Always check the knowledge cutoff of the model you use.",
    pickLeftEs: ["Coste", "Actualidad", "Razonamiento"],
    pickLeftEn: ["Cost", "Current events", "Reasoning"],
    pickRightEs: ["Coding", "Tool calling", "Ecosistema OpenAI"],
    pickRightEn: ["Coding", "Tool calling", "OpenAI ecosystem"],
  },
  {
    slug: "deepseek-v4-1-flash-vs-gemini-4-hydrogen",
    left: "deepseek-deepseek-v4-1-flash-20261017",
    right: "google-gemini-4-hydrogen-20261112",
    titleEs: "DeepSeek V4.1 Flash vs Gemini 4 Hydrogen",
    titleEn: "DeepSeek V4.1 Flash vs Gemini 4 Hydrogen",
    introEs:
      "Dos opciones de volumen para llamadas cortas. Flash prioriza precio; Hydrogen, latencia y estabilidad dentro de Google Cloud.",
    introEn:
      "Two volume options for short calls. Flash prioritises price; Hydrogen prioritises latency and stability inside Google Cloud.",
    verdictEs:
      "Si ya estás en Google Cloud y necesitas latencia predecible, Hydrogen simplifica la operación. Si el coste es la restricción principal y puedes tolerar más variación, Flash es difícil de batir. Prueba ambos con el mismo prompt y mide el coste total.",
    verdictEn:
      "If you are already on Google Cloud and need predictable latency, Hydrogen simplifies operations. If cost is the main constraint and you can tolerate more variance, Flash is hard to beat. Test both with the same prompt and measure total cost.",
    pickLeftEs: ["Coste", "Llamadas cortas", "Volumen"],
    pickLeftEn: ["Cost", "Short calls", "Volume"],
    pickRightEs: ["Latencia", "Google Cloud", "Estabilidad"],
    pickRightEn: ["Latency", "Google Cloud", "Stability"],
  },
  {
    slug: "kimi-k3-1-pro-vs-gemini-4-neon",
    left: "moonshotai-kimi-k3-1-pro-20261023",
    right: "google-gemini-4-neon-20261118",
    titleEs: "Kimi K3.1 Pro vs Gemini 4 Neon",
    titleEn: "Kimi K3.1 Pro vs Gemini 4 Neon",
    introEs:
      "Dos multimodales de contexto largo fuera del eje OpenAI/Anthropic. Kimi es la alternativa de Moonshot; Neon, la de Google.",
    introEn:
      "Two long-context multimodal models outside the OpenAI/Anthropic axis. Kimi is Moonshot's alternative; Neon is Google's.",
    verdictEs:
      "Neon tiene más integraciones y una latencia más predecible. Kimi puede ser más barato y sorprender en algún idioma o dominio. Para producción, la integración y el soporte pesan tanto como la calidad bruta.",
    verdictEn:
      "Neon has more integrations and more predictable latency. Kimi can be cheaper and surprise you in some language or domain. In production, integration and support weigh as much as raw quality.",
    pickLeftEs: ["Alternativa de coste", "Multimodal", "Contexto largo"],
    pickLeftEn: ["Cost alternative", "Multimodal", "Long context"],
    pickRightEs: ["Integraciones", "Latencia", "Ecosistema Google"],
    pickRightEn: ["Integrations", "Latency", "Google ecosystem"],
  },
  {
    slug: "meta-muse-wonder-vs-claude-opus-5-5",
    left: "meta-muse-wonder-20261012",
    right: "anthropic-claude-opus-5-5-20260921",
    titleEs: "Meta Muse Wonder vs Claude Opus 5.5",
    titleEn: "Meta Muse Wonder vs Claude Opus 5.5",
    introEs:
      "Muse Wonder es la apuesta agéntica de Meta; Opus 5.5, la referencia de Anthropic para trabajo sostenido. Ambos compiten por el mismo tipo de agente.",
    introEn:
      "Muse Wonder is Meta's agentic bet; Opus 5.5 is Anthropic's reference for sustained work. Both compete for the same kind of agent.",
    verdictEs:
      "Opus 5.5 tiene más recorrido probado en coding agéntico. Muse Wonder es interesante si quieres salir del ecosistema habitual o si el precio de Meta encaja mejor. La única forma seria de decidir es ejecutar el mismo skill en ambos.",
    verdictEn:
      "Opus 5.5 has a longer track record in agentic coding. Muse Wonder is interesting if you want to leave the usual ecosystem or if Meta's pricing fits better. The only serious way to decide is to run the same skill on both.",
    pickLeftEs: ["Alternativa de proveedor", "Planificación", "Tool use"],
    pickLeftEn: ["Provider alternative", "Planning", "Tool use"],
    pickRightEs: ["Coding agéntico", "Instrucciones largas", "Track record"],
    pickRightEn: ["Agentic coding", "Long instructions", "Track record"],
  },
];

export function getComparison(slug: string) {
  return COMPARISONS.find((comparison) => comparison.slug === slug) ?? null;
}

export function findComparison(left: string, right: string) {
  return (
    COMPARISONS.find(
      (comparison) =>
        (comparison.left === left && comparison.right === right) ||
        (comparison.left === right && comparison.right === left),
    ) ?? null
  );
}
