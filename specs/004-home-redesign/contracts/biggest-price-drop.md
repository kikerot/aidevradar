# Contract: Biggest Price Drop selection

Pure merge used by the homepage high-impact row. Does **not** change OpenRouter or tool-monitor pipelines.

## Intelligence day

`radarDate` = `radar_daily.radar_date` of `getLatestDaily()`.  
If no edition exists, `radarDate` = existing Madrid `YYYY-MM-DD` used by `getPriceDrops` (`Europe/Madrid`).

## Model candidates

From `llm_price_changes` where `metric_date = radarDate` and:

- (`input_price_change_percentage < 0` **and** `previous_input_price` + `price_input_per_million` finite) **or**
- (`output_price_change_percentage < 0` **and** `previous_output_price` + `price_output_per_million` finite)

For each row pick the **more negative** of the eligible input/output percentages. Attach that dimension’s previous/current prices. Join `radar_items` for `slug` / `name`. Kind = `model`. Href = `/models/{slug}` when slug exists.

## Tool candidates

From `tool_events` joined to `radar_items` (and catalog publish rules: `type = tool`, public `slug`, `publish_status = published`) where:

- `event_type = 'PRICE_DECREASE'`
- `verified is true`
- `percentage_change < 0`
- `Number(previous_value)` and `Number(new_value)` finite
- `(timezone('Europe/Madrid', coalesce(effective_at, detected_at)))::date = radarDate`

Kind = `tool`. Href = `/tools/{slug}`. Dimension = event `title` (plan phrase). Percentage = stored `percentage_change`.

## Winner

Among all candidates, choose the minimum percentage (e.g. `-25` beats `-10`).  
If none, return `null` (omit card).  
Do **not** convert units. Do **not** use incomplete pairs. Do **not** use unverified tool events. Do **not** use older days to fill.

## Display

Show previous (struck), current, absolute percentage with down affordance, name, dimension, date, details link. Must not be visually larger than Editor’s Pick in the same row.
