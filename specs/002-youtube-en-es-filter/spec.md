# Feature Specification: YouTube EN/ES Language Filter

**Feature Branch**: `002-youtube-en-es-filter`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "en revision de video de youtube añadir nuevo filtro y solo revisar los videos en ingles y español, en/es"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Solo se revisan vídeos en inglés o español (Priority: P1)

Como operador del radar, quiero que la revisión de vídeos de YouTube procese únicamente contenido en inglés o español, para que el esfuerzo de revisión se centre en idiomas útiles para la audiencia del producto y no se gaste en vídeos en otros idiomas.

**Why this priority**: Es el núcleo de la petición; sin este filtro la revisión sigue incluyendo idiomas fuera de alcance.

**Independent Test**: Tras activar el filtro, un lote de candidatos que mezcle en/es y otros idiomas solo envía a revisión (o marca como elegibles para revisión) los de inglés y español.

**Acceptance Scenarios**:

1. **Given** un vídeo candidato claramente en inglés, **When** pasa por la revisión de YouTube, **Then** es elegible para revisión y puede recibir análisis/recomendación del radar.
2. **Given** un vídeo candidato claramente en español, **When** pasa por la revisión de YouTube, **Then** es elegible para revisión igual que uno en inglés.
3. **Given** un vídeo candidato claramente en otro idioma (p. ej. japonés, hindi, portugués), **When** llega al filtro de idioma, **Then** no se revisa (no consume revisión) y no aparece como vídeo revisado/recomendado del radar por ese ciclo.

---

### User Story 2 - El visitante solo ve vídeos revisados en en/es (Priority: P2)

Como visitante del radar, quiero que las listas de vídeos (inicio, tendencias, recientes, etc.) reflejen contenido ya filtrado a inglés y español, para no encontrar recomendaciones en idiomas que el producto no pretende cubrir.

**Why this priority**: Cierra el valor de negocio hacia el usuario final; depende de que P1 excluya idiomas no permitidos antes o en la publicación de resultados.

**Independent Test**: En la experiencia pública de vídeos, tras un ciclo con el filtro activo, no aparecen ítems cuya lengua revisada/publicada sea distinta de inglés o español.

**Acceptance Scenarios**:

1. **Given** el filtro activo y un ciclo de revisión completado, **When** un visitante consulta las secciones de vídeos del radar, **Then** los vídeos mostrados están en inglés o español (o no tienen lengua publicada fuera de en/es).
2. **Given** vídeos antiguos en otros idiomas que ya estuvieran almacenados, **When** se aplican las reglas de publicación/listado, **Then** esos vídeos dejan de mostrarse en las listas públicas de revisión/recomendación (o quedan fuera del conjunto “revisado en/es”), sin bloquear el resto del radar.

---

### Edge Cases

- Vídeo bilingüe (título/descripción mezclan en y es, o en + otro idioma): se trata como elegible si el idioma principal o declarado es inglés o español.
- Idioma desconocido o no detectable con confianza: se excluye de la revisión (fail-closed), para no revisar idiomas no admitidos por error.
- Shorts u otros formatos ya rechazados por calidad: el filtro de idioma no los “rescata”; siguen fuera.
- Cambio de reglas sobre inventario histórico: los ítems no en/es dejan de ser elegibles para listas de vídeos revisados; no es obligatorio borrarlos del histórico interno.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El flujo de revisión de vídeos de YouTube MUST incluir un filtro de idioma con idiomas permitidos exactamente: inglés (`en`) y español (`es`).
- **FR-002**: El sistema MUST revisar (análisis / puntuación de relevancia orientada a desarrolladores) solo vídeos que pasen el filtro de idioma en/es.
- **FR-003**: El sistema MUST excluir de la revisión los vídeos detectados en cualquier otro idioma.
- **FR-004**: Cuando el idioma no pueda determinarse con confianza razonable, el sistema MUST excluir el vídeo de la revisión (comportamiento conservador).
- **FR-005**: Las superficies públicas del radar que muestran vídeos revisados/recomendados MUST no presentar vídeos cuya lengua efectiva quede fuera de en/es tras el filtro.
- **FR-006**: El filtro de idioma MUST aplicarse además de (no en lugar de) los filtros de calidad ya existentes (p. ej. duración mínima, exclusión de shorts/clickbait), de modo que un vídeo en/es de baja calidad siga pudiendo rechazarse por esas reglas.
- **FR-007**: El sistema MUST registrar de forma observable, al menos a nivel de operación/diagnóstico, cuántos candidatos se excluyen por idioma en un ciclo de revisión (para validar que el filtro actúa).

### Key Entities

- **Vídeo candidato**: Vídeo de YouTube considerado para el radar antes o durante la revisión; atributos relevantes incluyen título, descripción, canal e idioma detectado o declarado.
- **Idioma permitido**: Conjunto fijo `{ inglés (en), español (es) }` usado por el filtro de revisión.
- **Resultado de revisión**: Análisis/recomendación asociados solo a vídeos que superaron el filtro de idioma y el resto de reglas de elegibilidad.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En un ciclo de revisión de prueba con al menos 20 candidatos mixtos, el 100% de los vídeos enviados a revisión están clasificados como inglés o español.
- **SC-002**: El 100% de los vídeos mostrados en las listas públicas de vídeos del radar tras activar la regla están en inglés o español (verificable por muestreo manual o auditoría de lengua).
- **SC-003**: En el mismo ciclo de prueba, al menos el 90% de los candidatos claramente no en/es quedan excluidos de la revisión (no aparecen como “revisados” en ese ciclo).
- **SC-004**: Un operador puede confirmar en menos de 5 minutos, tras un ciclo, que el filtro excluyó candidatos por idioma (mediante el registro/contadores de exclusión).

## Assumptions

- “Revisión de vídeo de YouTube” se refiere al proceso que decide qué vídeos se analizan y se publican como contenido de vídeo del radar, no al selector de idioma de la interfaz del sitio (ES/EN de la UI).
- Portugués, francés, alemán, japonés y demás idiomas quedan fuera del alcance; no hay lista ampliable en esta versión.
- Contenido mayoritariamente en/es con términos técnicos en inglés se considera elegible.
- No se exige una experiencia de usuario para “elegir idiomas”; el filtro es una regla fija de producto (solo en/es).
- Los filtros de calidad y canales semilla existentes siguen vigentes; este cambio solo añade la restricción de idioma.
- Inventario histórico no en/es puede permanecer almacenado internamente, pero no debe seguir apareciendo en listados públicos de vídeos revisados una vez aplicada la regla.
