# Feature Specification: Explicit n8n Workflows for AI Tools

**Feature Branch**: `003-tools-n8n-workflows`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "Feature Extension: Explicit n8n Workflows for AI Tools — deliver importable AI Radar — Tools Monitor and AI Radar — Tools Discovery without rebuilding the Tools product."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Monitor diario de herramientas ya catalogadas (Priority: P1)

Como operador del radar, quiero un trabajo de automatización **solo de monitorización**, con el nombre exacto `AI Radar — Tools Monitor`, que cada día revise las fuentes oficiales de las herramientas ya guardadas y registre cambios reales de precio, límites gratis, planes, documentación o releases, para que el catálogo público se actualice sin que yo recorra páginas a mano ni vuelva a construir el sitio.

**Why this priority**: Sin un monitor operativo separado, el producto Tools ya existe en pantalla pero no cumple el bucle “fuentes oficiales → cambio significativo → evento → radar”. Es el valor de negocio que faltaba.

**Independent Test**: Importar y activar solo el Monitor (Discovery apagado). Con herramientas y fuentes ya persistidas, una ejecución carga esas entidades desde el almacén (ningún nombre comercial hardcodeado), consulta fuentes, y en una segunda pasada sobre la misma página no dispara análisis costoso si el contenido relevante no cambió.

**Acceptance Scenarios**:

1. **Given** herramientas tipo tool con monitorización habilitada y fuentes oficiales asociadas en el almacén, **When** arranca el Monitor, **Then** las entidades a procesar salen del almacén (homepage, pricing, docs, changelog/notas, GitHub u otras fuentes autorizadas) y no de una lista fija en el flujo.
2. **Given** una fuente cuyo contenido relevante no ha cambiado, **When** el Monitor calcula y compara el identificador de contenido, **Then** actualiza la marca de última comprobación, no envía el texto a un modelo de lenguaje, y no crea un evento trivial.
3. **Given** una fuente de precios temporalmente no disponible, **When** el fetch falla, **Then** el estado de esa fuente queda como no disponible, los precios verificados anteriores siguen activos, la frescura de verificación sigue envejeciendo, y el resto de herramientas del lote continúa.
4. **Given** un cambio de precio comparable (p. ej. 20 → 25 al mes), **When** el Monitor completa el pipeline de cambio, **Then** se actualizan planes y snapshots históricos inmutables, se crea un evento de aumento de precio con porcentaje determinista, y no se inventan importes.
5. **Given** un cambio de límite gratis solo textual (sin números comparables), **When** se clasifica el cambio, **Then** se conserva el texto de origen y no se fabrica un porcentaje.

---

### User Story 2 - Descubrimiento diario de candidatas nuevas (Priority: P2)

Como operador del radar, quiero un segundo trabajo **solo de descubrimiento**, con el nombre exacto `AI Radar — Tools Discovery`, independiente del Monitor, que encuentre herramientas de desarrollo aún no seguidas, las deduplique y las acepte con confianza alta o las deje en revisión, para ampliar el catálogo sin mezclar “buscar nuevas” con “vigilar las conocidas”.

**Why this priority**: Completa el segundo bucle operativo. Un solo flujo gigante impide probar, programar y fallar de forma aislada.

**Independent Test**: Importar y activar solo Discovery (Monitor apagado). Un lote limitado produce candidatas normalizadas; las que ya existen se descartan; las de baja confianza no se publican como precios verificados.

**Acceptance Scenarios**:

1. **Given** señales de descubrimiento permitidas por la arquitectura y la política de uso actuales, **When** corre Discovery, **Then** produce candidatas normalizadas sin tratar directorios de terceros como autoridad de precios.
2. **Given** la misma herramienta con nombres o URLs distintos (p. ej. Claude Code / Anthropic Claude Code / claude-code / repo oficial), **When** se aplica identidad canónica, **Then** no se crean dos herramientas públicas.
3. **Given** una candidata de baja confianza o sin fuente de precios autorizada, **When** termina el flujo, **Then** queda marcada para revisión y no se publican hechos de precio como verificados.
4. **Given** una candidata aceptada con confianza adecuada, **When** se persiste, **Then** existe una entidad tool y fuentes oficiales mínimas (homepage, pricing, docs, changelog, GitHub cuando estén disponibles), de modo que el Monitor posterior pueda vigilarla sin editar el flujo de monitorización.
5. **Given** dos ejecuciones seguidas de Discovery sobre las mismas señales, **When** termina la segunda, **Then** no hay herramientas públicas duplicadas.

---

### User Story 3 - Operación segura, observable y documentada (Priority: P3)

Como operador, quiero documentación de importación, credenciales, variables, reintentos, modo de prueba reducido y contadores de un ciclo, para activar ambos trabajos sin adivinar y para diagnosticar fallos de fetch, parseo o análisis.

**Why this priority**: Los JSON sin runbook no son operativos; el operador no puede cumplir el definition of done.

**Independent Test**: Siguiendo solo la documentación del repositorio, un operador importa ambos trabajos, configura credenciales nombradas (sin secretos en el JSON) y ejecuta un modo de prueba con pocas herramientas o pocas candidatas.

**Acceptance Scenarios**:

1. **Given** los artefactos del repositorio, **When** el operador importa los dos trabajos, **Then** los nombres visibles son exactamente `AI Radar — Tools Monitor` y `AI Radar — Tools Discovery`, y el JSON es importable.
2. **Given** el modo de prueba del Monitor, **When** se limita a un puñado de herramientas ya persistidas (~3), **Then** se puede demostrar carga, fetch, hash, actualización de comprobación y omisión si no hay cambio, sin procesar todo el catálogo.
3. **Given** un ciclo de cualquiera de los dos trabajos, **When** el operador mira la salida de ejecución, **Then** puede ver al menos recuentos de procesadas, fuentes comprobadas/cambiadas, eventos, descubiertas, rechazadas, en revisión y fallos de fetch/parseo/análisis.

---

### Edge Cases

- Un fallo de una fuente o una herramienta no aborta el lote.
- Reintentos acotados ante 429, 5xx o timeout; errores de parseo permanentes se registran y se sigue; no hay reintentos infinitos.
- Cambios triviales de maquetación HTML no generan evento.
- Changelog: solo novedades materiales para desarrolladores generan evento; no todo diff de texto.
- Contenido remoto es DATA no confiable: el análisis estructurado ignora instrucciones embebidas y no inventa precios ni cuotas.
- Si Discovery y Monitor coinciden el mismo día, una herramienta recién aceptada queda elegible para Monitor en la siguiente ejecución de Monitor (el mismo día si Monitor va después, si no al día siguiente).
- El Daily Radar y las páginas públicas de Tools ya existen: este trabajo solo debe seguir siendo compatible (eventos, cambios de precio, breakout); no reconstruir esas superficies.
- Tipos de evento de producto que el almacén aún no admita (p. ej. renombre de plan o cambios de trial) se cubren con una extensión mínima de vocabulario o se mapean de forma explícita; no se silencia el hecho.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: MUST existir dos automatizaciones operativas **separadas**, importables, con nombres exactos `AI Radar — Tools Monitor` y `AI Radar — Tools Discovery`. No MUST fusionarse en un único trabajo salvo imposibilidad técnica documentada (la arquitectura actual **permite** la separación).
- **FR-002**: Ambos MUST tener disparo programado por defecto **una vez al día**, con cadencia configurable, y disparo manual seguro.
- **FR-003**: El Monitor MUST leer del almacén persistente las entidades `type = tool` con monitorización habilitada y sus fuentes activas; MUST NOT hardcodear productos concretos.
- **FR-004**: Por cada fuente activa el Monitor MUST: obtener, validar respuesta, normalizar, calcular identificador de contenido estable, comparar con el anterior, conservar el hash previo, actualizar última comprobación, y poner última modificación **solo** si el contenido relevante cambió.
- **FR-005**: El Monitor MUST representar al menos los estados de fuente: sin cambio, cambiado, fetch fallido, parseo fallido, fuente no disponible.
- **FR-006**: Si no hay cambio relevante, el Monitor MUST detener el procesamiento de esa fuente y MUST NOT enviar el contenido a un modelo de lenguaje.
- **FR-007**: Un fallo temporal de fuente MUST NOT borrar ni anular con nulos los precios u otros hechos ya verificados; MUST continuar el lote.
- **FR-008**: Si una fuente cambia de forma relevante, el Monitor MUST: guardar instantánea de fuente, comparar con la anterior, extraer de forma estructurada, clasificar, validar, actualizar tablas normalizadas de planes, crear evento de herramienta, e invalidar caché pública **solo** si el cambio es significativo (no en cada check sin cambio).
- **FR-009**: La extracción estructurada MUST tratar el HTML/texto remoto como DATA no instrucciones; MUST ignorar órdenes embebidas; MUST extraer solo hechos soportados; MUST dejar desconocidos como vacío/nulo; MUST NO inventar precios ni cuotas numéricas.
- **FR-010**: El Monitor MUST poder clasificar al menos: aumento/bajada de precio; aumento/bajada de límite gratis; plan gratis nuevo o eliminado; plan de pago nuevo o eliminado; plan renombrado; trial añadido, eliminado o cambiado; feature/major release; cambio de licencia, open source, self-hosting, BYOK; renombre de producto; deprecación; y otros. MUST NOT crear evento por ruido de layout.
- **FR-011**: Los cambios de precio MUST escribirse en el modelo normalizado de planes e historial inmutable ya existente, no en JSON arbitrario de precios.
- **FR-012**: Los porcentajes MUST ser deterministas a partir de números comparables; si no hay números, se conserva texto y el porcentaje queda vacío.
- **FR-013**: Las fuentes de changelog/notas MUST detectar entradas nuevas y generar evento solo si el cambio es material para desarrolladores (agentes, MCP, modelos, ejecución local, APIs, seguridad, self-hosting, controles enterprise, etc.).
- **FR-014**: Si una herramienta tiene repositorio GitHub oficial, el Monitor MUST reutilizar la recogida/enriquecimiento GitHub ya existente; MUST NOT duplicar un collector GitHub paralelo.
- **FR-015**: Tras un cambio significativo, MUST recalcular solo derivadas relevantes (valor, precio, madurez, adopción/tendencia, hype, puntuación radar, recomendación) con la lógica determinista ya existente; MUST NOT pedir a un modelo que reinvente esas puntuaciones.
- **FR-016**: Discovery MUST usar solo fuentes permitidas por la arquitectura y las políticas de uso actuales. MUST NOT usar Product Hunt salvo que esté expresamente permitido; el estado actual del producto **no** lo usa. Un directorio de terceros MUST NOT ser autoridad de precio.
- **FR-017**: Discovery MUST normalizar candidatas, excluir las ya existentes, evaluar relevancia para desarrollo de software, resolver identidad canónica (dominio, GitHub, nombre, alias) **sin** usar coincidencia difusa de modelo como único criterio, identificar fuentes oficiales, y asignar confianza (p. ej. verificada / alta / necesita revisión / rechazada).
- **FR-018**: Alta confianza MUST poder crear/actualizar la entidad tool y sembrar fuentes oficiales. Baja confianza MUST quedar en revisión. Discovery MUST NEVER publicar precios inciertos como verificados.
- **FR-019**: Ambos trabajos MUST ser idempotentes: dos ejecuciones del Monitor MUST NOT duplicar snapshots ni eventos del mismo cambio detectado; dos de Discovery MUST NOT duplicar herramientas.
- **FR-020**: El procesamiento MUST ir por lotes / concurrencia limitada; MUST NOT abrir cientos de sitios a la vez.
- **FR-021**: MUST existir documentación de operador para cada trabajo (propósito, disparo, frecuencia, orden de pasos, lecturas/escrituras, credenciales, variables, ramificaciones, lotes, reintentos, errores, hash, análisis estructurado, clasificación, idempotencia, recuperación, prueba, importación/activación).
- **FR-022**: Los artefactos MUST seguir la convención de este repositorio: JSON importable junto al resto de collectors (no pseudocódigo). Credenciales nombradas o placeholders; MUST NOT commitear secretos ni usar variables públicas de frontend para claves de servidor.
- **FR-023**: MUST reutilizar el mecanismo de revalidación de páginas ya existente tras un cambio significativo; MUST NOT inventar un segundo canal ni vaciar todo el sitio en cada check sin cambio.
- **FR-024**: MUST NOT reconstruir el directorio `/tools`, fichas, SEO, esquema de precios, Tool Radar Score ni Daily Radar. Solo se permite un ajuste mínimo de compatibilidad, documentado, si el Daily Builder no consume los eventos nuevos.
- **FR-025**: MUST NOT crear tablas duplicadas. Una migración nueva solo si falta un campo, índice o restricción de unicidad imprescindible para estos trabajos, con compatibilidad hacia atrás.
- **FR-026**: El Monitor y Discovery MUST ofrecer modo de prueba con catálogo o candidatas **limitados**, sin exigir el inventario completo de producción.
- **FR-027**: El trabajo combinado previo de Tools (monitor y discovery en el mismo flujo) MUST dejar de ser la automatización activa de producción una vez existan los dos trabajos nombrados, para no ejecutar dos veces el mismo lote.

### Key Entities

- **Herramienta (tool)**: Entidad ya persistida o candidata a persistir; identidad canónica y estado de publicación/revisión.
- **Fuente oficial**: URL autorizada (sitio, precios, docs, changelog, GitHub, etc.) con hashes, marcas de comprobación y estado de fetch/parseo.
- **Comprobación de fuente**: Resultado de un ciclo (sin cambio, cambiado, error, no disponible).
- **Plan e historial de plan**: Hechos de precio/límites normalizados; el historial no se reescribe.
- **Evento de herramienta**: Cambio clasificado (precio, límite, release, etc.) listo para el radar diario.
- **Candidata de discovery**: Señal normalizada aún no aceptada como herramienta pública verificada.
- **Confianza**: Umbral que decide aceptación automática vs revisión vs rechazo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un operador puede activar la monitorización diaria **sin** activar el descubrimiento, y viceversa, y cada trabajo cumple su propósito de forma independiente.
- **SC-002**: En una repetición controlada sobre las mismas páginas sin cambio relevante, el **100%** de esas fuentes omite el análisis costoso (modelo de lenguaje) y no genera evento de ruido.
- **SC-003**: En una prueba de fuente de precios no disponible, el **0%** de los importes ya verificados de esa herramienta se sustituye por vacío a causa del fallo.
- **SC-004**: Dos ejecuciones seguidas de descubrimiento sobre las mismas señales producen **0** herramientas públicas duplicadas.
- **SC-005**: Una candidata aceptada queda elegible para monitorización **sin** editar el trabajo de Monitor (el operador no añade nombres a mano).
- **SC-006**: Siguiendo solo la documentación del repositorio, un operador completa importación, credenciales y una prueba reducida de ambos trabajos en **menos de 30 minutos**.
- **SC-007**: Tras un cambio de precio comparable en prueba, el visitante del radar puede ver el hecho actualizado en la experiencia Tools/Daily ya construida (sin rediseñar esas pantallas), en el ciclo de publicación habitual.

## Assumptions

- La feature Tools (catálogo, esquema, scoring, SEO, integración Daily, helpers de hash/extracción/eventos) **ya está implementada**. Esta spec no la reabre.
- Inspección del código actual: hay un único flujo combinado (`AI Radar — Tools Collector`) con discovery GitHub al final; **no** hay `n8n/workflows/`; los collectors viven como JSON planos en `n8n/`; la app no scrapea páginas oficiales; el collector combinado está inactivo hasta importar.
- El almacén de Tools es el Postgres/Supabase ya migrado (`radar_items` tipo tool, `tool_plans`, `tool_plan_snapshots`, `tool_sources`, revisiones, `tool_events`, alias, verificación). Los flujos MUST alinearse a **ese** esquema, no a un diseño anterior.
- “Monitorización habilitada” = fuentes `active` asociadas a herramientas que el operador quiere vigilar (por defecto las publicadas con fuentes activas).
- Identidad canónica y relevancia para desarrolladores reutilizan las reglas ya existentes en el código Tools.
- Product Hunt no forma parte de V1 (política actual).
- Credenciales de operador: las mismas familias que el resto de collectors (almacén Postgres, proveedor LLM ya usado, GitHub si aplica). Sin claves en el JSON.
- GitHub: estrellas, forks, releases, etc. vienen del collector GitHub / filas ya existentes, no de un segundo cliente GitHub dentro de Tools salvo hueco real.
- Daily Builder ya lee eventos/herramientas del día; este trabajo solo garantiza compatibilidad.
- Revalidación: endpoint secreto ya existente; solo tras cambios significativos.
- Tipos de evento extra (trial, plan renombrado) respecto al vocabulario persistido actual se cubren con extensión mínima de esquema o mapeo documentado.
- El script de importación en despliegue aún no lista el collector de Tools; habrá que incluir los dos nuevos trabajos ahí cuando se implemente.
- No hay subflujos n8n compartidos hoy; no se fragmentará el sistema a menos que reutilizar GitHub/LLM/revalidación lo justifique de verdad.
- Horarios por defecto razonables: una vez al día, Discovery antes que Monitor, después del collector GitHub si se enriquecen repos; el operador puede cambiar la cadencia.

## Out of Scope

- Rediseñar `/tools`, fichas, SEO, Tool Radar Score, esquema de precios o Daily Radar.
- Mover la orquestación a Next.js o sustituir el almacén.
- Otro programador/scheduler distinto del de los collectors actuales.
- Hardcodear datos comerciales de herramientas en los flujos.
- Hacer de un directorio de terceros la fuente de verdad de precios.
- Reconstruir el producto Tools “desde cero”.
