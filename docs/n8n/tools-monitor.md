# AI Radar — Tools Monitor

Workflow: `n8n/ai-radar-tools-monitor.json`  
Nombre visible: **AI Radar — Tools Monitor** (`active: false` hasta importar y probar).

Vigila fuentes oficiales de herramientas **ya persistidas**. No descubre candidatas nuevas (eso es Discovery). No reconstruye `/tools`.

La lógica comprobable vive en `ai-development-radar/lib/tools/` (`hash`, `extract`, `events`, `pipeline`, `score`). Tras cambiar esas reglas, resincroniza Code nodes con:

```powershell
node scripts/patch-tools-monitor.mjs
```

`npm test` en `ai-development-radar` es la prueba del clasificador y del hash.

## Propósito

Cada ciclo carga `radar_items.type = 'tool'` con `tool_sources.active`, hace GET de la URL, compara hash de contenido/región, y solo entonces extrae precios (Groq) si la región de pricing/changelog cambió. Homepage, docs, GitHub y status **nunca** van a Groq.

## Disparo y cadencia

| Disparo | Detalle |
|---------|---------|
| Manual | `When clicking Test workflow` |
| Schedule | `08:30` Europe/Madrid (`triggerAtHour` 8, `triggerAtMinute` 30), editable |
| Test | `TOOLS_MONITOR_LIMIT` en env de n8n (p. ej. `3`). Unset = todas las fuentes. **Nunca** `NEXT_PUBLIC_*`. |

No actives este trabajo a la vez que **AI Radar — Tools Collector**.

## Orden de nodos

```text
Manual | Schedule
  → Load tool sources
  → Limit + reset counters
  → Loop Sources (batch 4)
       → Fetch Official Source (HTTP GET, neverError, timeout 20s, ≤3 reintentos)
       → Inspect Source (hash / decideSourceExtraction)
       → If shouldRunLlm
            true  → Groq JSON (DATA wrapper) → Sanitize + classify → Persist verified facts → Wait 25s → loop
            false → Touch source (no LLM) → Wait 2s → loop
  → Refresh tool SEO (`SELECT public.refresh_tool_seo()`)
  → Summarize cycle
  → If meaningful writes (events o snapshots)
       true → POST /api/revalidate
```

## SQL

**Lee**: `radar_items` (`type = 'tool'`), `tool_sources` (`active`), `tool_plans`. Stars de GitHub vía JOIN a `type = 'repo'` (`linked_repo_id` / `github_url`), no un segundo cliente GitHub.

**Escribe**: `tool_sources` (hashes, `last_checked_at`, `status`), `tool_source_revisions`, UPSERT `tool_plans`, INSERT `tool_plan_snapshots` (idempotente por hash), INSERT `tool_events`, UPDATE scores/`is_breakout` fail-closed. Nunca `DELETE` de snapshots. Nunca `price = NULL` porque el HTTP falló.

Antes de insertar `PLAN_RENAMED` / `FREE_TRIAL_*` / `TRIAL_CHANGED`, aplica `supabase/migrations/20260825163000_tool_event_types_trial_rename.sql`.

## Credenciales

| Credencial n8n | Uso |
|----------------|-----|
| **Radar Postgres** | Todo el SQL |
| **Groq account** | Extract estructurado (`GROQ_API_KEY`). Modelo `openai/gpt-oss-120b`. |

HTTP a páginas de vendor: sin credencial extra. Revalidate: header `x-radar-secret` = `$env.REVALIDATE_SECRET`. Base `$env.RADAR_WEB_URL`.

No pongas API keys en el JSON.

## Variables de entorno (n8n)

| Variable | Uso |
|----------|-----|
| `TOOLS_MONITOR_LIMIT` | Opcional. Primeras N fuentes del SELECT. |
| `RADAR_WEB_URL` | Host del Next (`http://web:3000` en Docker). |
| `REVALIDATE_SECRET` | Mismo secreto que `POST /api/revalidate`. |

## Hash y LLM

- `homepage` / `docs` / `github` / `status`: `shouldRunLlm = false`; solo `last_checked_at` (+ hash si el fetch ok).
- `pricing` / `changelog` / `release_notes`: Groq solo si `decideSourceExtraction.shouldRunLlm`.
- Excepción: fuente `pricing` sin filas en `tool_plans` → `empty_plans_force` (re-extrae aunque el hash no cambie).
- HTML remoto es **DATA**. System prompt: extrae hechos literales; si el número no está en DATA, `null`.
- El Code node **Inspect Source** hashea con SHA-256 en JS puro: n8n 2 bloquea `require('crypto')` y no expone `crypto.subtle`.

## Reintentos y errores

- HTTP: `continueOnFail`, `neverError`, timeout 20s, `retryOnFail` máx. 3.
- Fetch 4xx/5xx/vacío: `status = source_unavailable`; `keepExistingPlans`; el lote sigue.
- Groq vacío o JSON inválido: conserva planes; `parse_status = failed`; cuenta `llmFailures`.

## Idempotencia

- Segunda pasada con el mismo HTML: `skipped_unchanged`, Groq 0.
- Snapshot: `ON CONFLICT (tool_id, plan_slug, content_hash) DO NOTHING`.
- Eventos solo en la rama de cambio relevante (no en hash igual).

## Prueba (~3 herramientas)

1. Aplicar migraciones Tools + `20260825163000_tool_event_types_trial_rename.sql`.
2. Importar este JSON; dejar **inactivo**. Asignar Radar Postgres y Groq.
3. `TOOLS_MONITOR_LIMIT=3` en n8n. Ejecutar a mano.
4. Confirmar fuentes desde SQL (ningún nombre comercial hardcodeado).
5. Segunda ejecución inmediata: sin Groq en pricing sin cambio; `Summarize cycle` muestra contadores.
6. Simular 503 en una fuente de pricing de **dev**: `tool_plans.price` no pasa a NULL.

## Importación / activación

1. n8n → Import from file → `n8n/ai-radar-tools-monitor.json`.
2. El nombre debe ser exactamente **AI Radar — Tools Monitor**.
3. Mapear credenciales **Radar Postgres** y **Groq account**.
4. Probar a mano → activar el schedule cuando el smoke sea verde.
5. En deploy: `deploy/import-workflows.sh` ya incluye este archivo (no el collector combinado).

## Contadores (`Summarize cycle`)

`toolsProcessed`, `sourcesChecked`, `sourcesChanged`, `sourcesUnchanged`, `fetchFailures`, `parseFailures`, `llmFailures`, `eventsGenerated`, `snapshotsInserted`. Discovery queda en 0.
