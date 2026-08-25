# Contract: n8n YouTube collector — language filter

**Workflow**: `n8n/ai-radar-youtube-collector.json`  
**Node**: `Flatten Videos` (extends existing quality rejects)

## Pipeline position

```text
YouTube Videos (snippet,contentDetails,statistics)
  → Flatten Videos
       quality reject (existing)
       language reject (NEW)     ← no output item for Gemini path
       accept                    ← continue score / Gemini / upsert
  → … Gemini only on accepted …
```

## Per-item fields to read

From each `videos.list` item:

- `snippet.defaultAudioLanguage`
- `snippet.defaultLanguage`
- `snippet.title`
- `snippet.description`

Call shared rules equivalent to [language-gate.md](./language-gate.md).

## Counters (FR-007)

Each Flatten run MUST expose (execution log and/or one summary JSON item):

| Field | Meaning |
|-------|---------|
| `acceptedLanguage` | Items allowed as en/es |
| `rejectedLanguage` | Items blocked by language gate |
| `rejectedQuality` | Items blocked by existing quality rules |

Optional: `rejectedLanguageSamples` (up to 5 `{ videoId, title, reason }`).

## Writes

- Accepted: existing upsert path; set `language` to resolved `en` or `es`.
- Language-rejected: do not send to Gemini; default **skip upsert** for new ids (historical cleanup via SQL/public filter).

## Non-goals

- Do not change search query languages in this contract.
- Do not add UI language picker for content languages.
