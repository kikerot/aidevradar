# AI Radar — Tools Discovery

Workflow: `n8n/ai-radar-tools-discovery.json`  
Nombre visible: **AI Radar — Tools Discovery** (`active: false` hasta importar y probar).

Encuentra candidatas nuevas a partir de repos **ya** en el radar. No vigila precios (eso es Monitor). V1 no usa Product Hunt ni Groq.

## Propósito

Insertar herramientas `candidate` + `needs_review` con alias y fuentes oficiales **solo si la URL ya está en la fila del repo**. Nunca publica `tool_plans` ni precios verificados.

## Disparo y cadencia

| Disparo | Detalle |
|---------|---------|
| Manual | `When clicking Test workflow` |
| Schedule | `08:00` Europe/Madrid (después de GitHub 07:00, **antes** del Monitor 08:30) |
| Test | `TOOLS_DISCOVERY_LIMIT` (default **5** si unset). Nunca `NEXT_PUBLIC_*`. |

No actives Discovery a la vez que **AI Radar — Tools Collector**.

## Orden de nodos

```text
Manual | Schedule
  → Load GitHub signals (repos type=repo, github.com, filtro texto, sin duplicar tools/aliases)
  → Canonicalize + filter (nameAliasKey / githubRepoKey, LIMIT)
  → Persist candidates (INSERT tool + aliases + sources; sin tool_plans)
  → Summarize cycle
```

## Señales (V1)

- `radar_items.type = 'repo'` con URL GitHub.
- Relevancia: descripción/nombre con cli, agent, copilot, IDE, MCP, LLM, etc.
- Excluye Product Hunt.
- Dedup: `github_url` / `url#aidevradar-tool` / `tool_aliases` github+name.

## Confianza y revisión

| Estado | Regla V1 |
|--------|----------|
| `needs_review` + `candidate` | Camino GitHub por defecto (`seo_indexable = false`) |
| Rechazada | Falla el filtro de relevancia (no se inserta; suma `candidatesRejected`) |
| Precios | **Nunca** verificados aquí, aunque exista `pricing_url` en el repo |

Homepage/pricing/docs/changelog se siembran en `tool_sources` **solo** si esas URLs ya vienen en la fila (`website_url`, `official_domain`, `pricing_url`, `docs_url`, `changelog_url`). No se inventan.

El Monitor las vigilará en el siguiente ciclo si esas fuentes están `active`.

## SQL que escribe

| Tabla | Operación |
|-------|-----------|
| `radar_items` | INSERT `type=tool`, `source=github-discovery`, URL con sufijo `#aidevradar-tool`, `linked_repo_id` |
| `tool_aliases` | github / name / url / domain `ON CONFLICT DO NOTHING` |
| `tool_sources` | github (+ homepage/pricing/docs/changelog si hay URL conocida) |

**Prohibido**: `tool_plans`, snapshots, `publish_status = published` desde este flujo.

## Credenciales

| Credencial n8n | Uso |
|----------------|-----|
| **Radar Postgres** | Todo el SQL |

Sin Groq en V1.

## Idempotencia

Dos ejecuciones sobre las mismas señales: `WHERE NOT EXISTS` + conflicto de alias/url → 0 filas nuevas.

## Prueba

1. Importar el JSON; `active: false`; credencial Radar Postgres.
2. `TOOLS_DISCOVERY_LIMIT=3`. Ejecutar a mano.
3. Confirmar `publish_status = candidate`, `needs_review = true`, **cero** `tool_plans` nuevos de este camino.
4. Segunda ejecución: sin duplicados públicos.

## Importación / activación

1. n8n → Import from file → `n8n/ai-radar-tools-discovery.json`.
2. El nombre debe ser exactamente **AI Radar — Tools Discovery**.
3. Probar → activar schedule.
4. `deploy/import-workflows.sh` importa este archivo; **no** importa el collector combinado como job de producción.

## Contadores (`Summarize cycle`)

`candidatesDiscovered`, `candidatesRejected`, `candidatesNeedsReview`. El resto de claves de Monitor van a 0.
