# Contract: News source seed and verification

Do **not** treat this file as a live URL catalog. Implementation writes `docs/news/sources.md` with verification state.

## Verification procedure (required before `active = true`)

1. Operator or implementer GET the candidate `feed_url` or `source_url` (http/https only).
2. Status 200, content-type feed/xml/json/atom/rss, body parseable.
3. Host matches intended `domain`.
4. Public, no auth, no paywall interstitial as the only body.
5. Record exact URL, `fetch_method`, date verified.

If any step fails: `active = false`, `feed_url` null or stored as note, `notes` = reason.

## Verified in planning (2026-08-26)

| slug | method | URL | active |
|------|--------|-----|--------|
| `hacker-news` | `COMMUNITY_API` | `https://hacker-news.firebaseio.com/v0/topstories.json` (+ `newstories.json`, `item/{id}.json`) | yes |

## Families to insert inactive until verified

Official: apple-newsroom, apple-developer, nvidia-developer, amd-rocm, intel-ai, qualcomm-developer, openai, anthropic, google-developers, google-cloud, microsoft-developer, azure, aws, github-blog, cloudflare, huggingface.

Specialist: infoq, servethehome, semianalysis (public only).

Community: hacker-news (verified).

## n8n

Workflow JSON must not embed this list. Postgres seed migration inserts rows.
