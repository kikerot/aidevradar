# Contract: Tier‑2 pricing URL heuristic

**Used by**: ops `setPricingSource` / `createTool`  
**Effect**: UI warning + `tool_sources.authoritative = false`

## Input

Absolute `https` URL (http rejected or upgraded per existing URL helpers).

## Classification

1. Parse host; strip `www.`
2. If host matches **denylist** (configured list of known aggregators / directories — product hunt, g2, alternatives-to style hosts, etc.) → Tier‑2
3. Else if host ≠ tool `official_domain` (when known) **and** path/host looks like a marketplace/review aggregator (heuristic keywords) → Tier‑2 (warning)
4. Else → Tier‑1 (`authoritative = true`)

Exact denylist lives in `lib/ops/tier2-hosts.ts` (or equivalent) and is unit-tested. Expanding the list is a code change, not a panel CMS.

## Operator messaging

When Tier‑2: allow save; show warning that prices will not be verified from this URL until an official vendor pricing URL replaces it.

## Monitor rule

`authoritative = false` pricing sources are fetchable for status/debug but **must not** produce verified plan facts for the public catalog.
