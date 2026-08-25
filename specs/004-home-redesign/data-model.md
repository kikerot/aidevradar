# Data model: Home executive layer

**Feature**: `004-home-redesign`  
This feature **does not add tables**. It composes read-only views of existing entities for `/`.

## Existing stores (read)

| Store | Role on home |
|-------|----------------|
| `radar_daily` | Latest row: `radar_date`, `try_this_week`, title; CTA target `/radar/{radar_date}` |
| `radar_catalog` | Mixed Top 5, type Top 5s, Breakout candidates (`radar_score`, `radar_priority`, metrics, slugs) |
| `radar_items` | Tool logos / publish_status (already joined in tool queries); drop card name/slug |
| `llm_price_changes` | Same-day model token drops |
| `tool_events` | Same-day verified `PRICE_DECREASE` |
| `youtube_video_radar` (via `getHomeVideos`) | Video of the Day |

## Executive DTO (application-level)

Not persisted. Built per request/ISR by `getHomeExecutive()`.

```text
HomeExecutive
  radarDate: string | null          # YYYY-MM-DD, Madrid intelligence day
  dailyHref: string                 # /radar/{date} or /radar
  editorPick: EditorPick | null
  video: RadarVideo | null          # existing type, length 0–1
  priceDrop: BiggestPriceDrop | null
  breakout: RadarCatalogItem | null
  topRadar: RadarCatalogItem[≤5]
  topTools: RadarCatalogItem[≤3]
  topRepos: RadarCatalogItem[≤5]
  topSkills: RadarCatalogItem[≤5]
  topModels: RadarCatalogItem[≤5]
```

### EditorPick

Hydrated `RadarRecommendation` (first `parseRecommendations` item) plus resolved `itemPath(type, slug)` when slug exists.

**Validation**:
- Omit if `try_this_week` missing, empty, or parse yields no first item
- Must not invent `reason` — use `reason` / existing why/summary only
- Type may be tool | repo | skill | mcp | llm | video

### BiggestPriceDrop

```text
kind: "model" | "tool"
id: string
name: string
slug: string | null
href: string | null              # /models/{slug} or /tools/{slug}
previous: number
current: number
percentage: number               # negative
dimension: string                # e.g. input tokens, output tokens, plan title
effectiveDate: string            # YYYY-MM-DD
```

**Validation** (all required or the candidate is dropped):
- `previous` and `current` finite numbers
- `percentage < 0`
- Same calendar day as `radarDate` (see [contracts/biggest-price-drop.md](./contracts/biggest-price-drop.md))
- Tools: `verified === true` and `event_type === PRICE_DECREASE`
- Winner = minimum `percentage` (most negative) among eligible; ties: prefer tool then model, then name sort — deterministic, documented in tests

### Breakout

Existing `RadarCatalogItem` passing `isBreakout`. At most one. Optional.

## Relationships

```text
radar_daily.try_this_week[0] --(lookup)--> radar_catalog / radar_items
llm_price_changes.item_id --> radar_items (model slug)
tool_events.tool_id --> radar_items (tool slug, published tools only on public home)
breakout / top* --> radar_catalog
video --> youtube_video_radar (existing mapper)
```

## State transitions

None. Home never writes. Empty executive fields → omit corresponding UI modules.

## Identity

- Catalog items: `id` UUID; public links by `type` + `slug`
- Videos: `video_id`
- Price drop card: `kind` + source id (`item_id` or `tool_events.id`) so React keys stay stable without fake entities

## Volume

Hard caps as spec FR-019. Queries use `limit` accordingly. Breakout candidate query capped (~20) only to pick one.
