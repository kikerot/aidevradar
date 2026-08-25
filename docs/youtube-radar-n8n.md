# YouTube Impact Radar — workflow n8n

Collector: `n8n/ai-radar-youtube-collector.json`  
Nombre: **AI Radar — YouTube Collector**

La API de YouTube **nunca** se llama desde el navegador ni desde Next.js. Solo n8n (recolección) escribe en Supabase. Las páginas leen `youtube_video_radar`.

## Variable de entorno

```
YOUTUBE_API_KEY=
```

Va en el `.env` de la raíz (el `docker-compose` de n8n lo carga). **No** uses `NEXT_PUBLIC_YOUTUBE_API_KEY`.

También hace falta `GEMINI_API_KEY` para el clasificador de relevancia (mismo patrón que el Daily Builder).

## Schedule

Cada **3 horas** (`Europe/Madrid`). Durante las primeras 48h desde `published_at` el vídeo entra en el ranking y recibe snapshots; después deja de ser candidato de search (ventana 48h) y no hace falta monitorizarlo con la misma intensidad.

## Pipeline

1. Search (`search.list`) con `YOUTUBE_RADAR_QUERIES` agrupadas (5 requests, no una por frase).
2. `publishedAfter` = ahora − 48h. `order=date`. **No** se usa `mostPopular`.
3. Deduplicar IDs.
4. `videos.list` en lotes de 50 (`snippet,contentDetails,statistics`).
5. Excluir Shorts: `duration_seconds < 90` o `#shorts` en el título. Columna `video_format` lista para un ranking futuro.
6. `channels.list` en lote (hasta 50) para subscribers / views / videoCount.
7. Baseline de canal: caché `youtube_channel_baselines` (7 días). Si no hay mediana propia, fallback `viewCount / videoCount` (`channel_average`). `refresh_youtube_channel_baselines()` calcula mediana de vídeos ya guardados (`catalog_median`).
8. Upsert `radar_items` (`source=youtube`, `external_id=video_id`, `type=video`).
9. Snapshot en `radar_video_snapshots` (`item_id` + `snapshot_hour`). También una fila diaria en `radar_metrics` (no rompe el unique de los otros collectors).
10. Calcular Impact / Radar en el Code node (misma fórmula que `lib/youtube/scores.ts`).
11. Gemini 2.5 Flash solo para el **top 15** sin `developer_relevance_score`.
12. PATCH análisis. `continueOnFail` en YouTube/Gemini: si falla, el Daily Builder sigue con las otras fuentes.

## Filtro de idioma (en/es)

Tras calidad (shorts/clickbait), **Flatten Videos** aplica el gate de contenido:

1. Preferir `snippet.defaultAudioLanguage` / `defaultLanguage` (BCP-47 → primary).
2. Solo `en` / `es` pasan a score + Gemini; el resto se descarta (sin upsert nuevo).
3. Contadores en la salida de Flatten: `acceptedLanguage`, `rejectedLanguage`, `rejectedQuality` (+ `rejectedLanguageSamples`).
4. Upsert escribe `radar_items.language`. Listados públicos: `language IN ('en','es')`.

Tras editar el JSON montado en el VPS: **reiniciar n8n** si el bind mount sigue el inode antiguo, luego `n8n import:workflow` + activar la versión publicada.

```powershell
node scripts/patch-youtube-language.mjs
# en VPS: scp workflow, docker compose restart n8n, import + activate, run collector
```

## Scores

## Quota (orden de magnitud, default 10 000 u/día)

| Llamada | Coste | Por corrida |
| --- | --- | --- |
| `search.list` × 5 | 100 u | 500 |
| `videos.list` (1–2 lotes) | 1 u | ~2 |
| `channels.list` (1 lote) | 1 u | 1 |
| **Total** | | **~500–550** |

8 corridas/día ≈ 4 400 u. Cabe en la quota gratuita si no se duplican búsquedas ni se pide un baseline por vídeo.

## Daily Builder

`Get Top Videos` lee `youtube_video_radar`. El editor elige **máximo 3** vídeos (1 breakout, 1 best explanation, 1 extra). No rellena huecos de baja calidad. `try_this_week` puede incluir `type: "video"`. `radar_daily.videos` jsonb.

## Algoritmo (resumen)

Ver `ai-development-radar/lib/youtube/constants.ts` y `scores.ts`.

YouTube Impact = views/hour 30% + growth/acceleration 20% + engagement 15% + channel relative 15% + recency 10% + developer relevance 10%.

Radar (vídeos) = Impact × 0.60 + Relevance × 0.40.

BREAKOUT: Radar ≥ 95 **y** al menos una señal excepcional (vph, aceleración, ×canal, engagement).

BEST EXPLANATION: relevancia ≥ 90, impact ≤ 88, radar ≥ 70, no breakout.
