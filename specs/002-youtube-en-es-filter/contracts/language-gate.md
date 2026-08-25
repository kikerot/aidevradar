# Contract: YouTube language gate (shared)

**Feature**: `002-youtube-en-es-filter`  
**Consumers**: n8n Flatten Videos; unit tests; optional app-side validation.

## Allowed set

```text
ALLOWED = { "en", "es" }
```

## normalizeContentLanguageTag(raw) → string | null

- Input: YouTube `defaultAudioLanguage` or `defaultLanguage` (or already-normalized code).
- Trim, lowercase.
- If empty → `null`.
- Split on `-` / `_`; take first segment (primary subtag).
- If primary length ≠ 2–3 letters → `null`.
- Return primary (e.g. `en-US` → `en`).

## isAllowedContentLanguage(code) → boolean

- `true` iff `code` is exactly `en` or `es`.

## resolveVideoLanguage(input) → { language: "en"|"es"|null, allowed: boolean, reason: string }

**input**:

| Field | Required |
|-------|----------|
| defaultAudioLanguage | no |
| defaultLanguage | no |
| title | no |
| description | no |

**Algorithm** (must match research.md):

1. `tag = normalize(defaultAudioLanguage) ?? normalize(defaultLanguage)`.
2. If `tag` in ALLOWED → `{ language: tag, allowed: true, reason: "api" }`.
3. If `tag` not null and not in ALLOWED → `{ language: tag, allowed: false, reason: "api_other" }`.
4. If no tag: apply script / marker heuristics (non-Latin → reject; strong `pt`/other → reject; Spanish markers → `es` allow; else Latin → `en` allow; else reject `unknown`).

## Rejection reasons (machine)

`api_other` | `script` | `markers` | `unknown`

## Persistence mapping

When `allowed === true`, upsert sets `radar_items.language = language`.  
When `allowed === false`, item MUST NOT enter Gemini review batch.
