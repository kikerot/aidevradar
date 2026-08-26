# News sources

Sources are data-driven in `news_sources`. The collector must not hard-code the catalog.

## Verification before `active = true`

1. GET `feed_url` or `source_url` (http/https only)
2. Status 200, parseable feed/API body
3. Host matches `domain`
4. Public, no auth/paywall-as-body
5. Record exact URL, `fetch_method`, date verified

Unverified rows: `active = false`, `feed_url` null, `notes` = needs manual URL. **Never invent RSS URLs marked valid.**

## Seed (V1)

| slug | status |
|------|--------|
| `hacker-news` | **Active** `COMMUNITY_API` — Firebase `topstories.json` / `newstories.json` / `item/{id}.json` |
| `cloudflare` | **Active** RSS — `https://blog.cloudflare.com/rss/` (verified 2026-08-26 GET 200) |
| `github-blog` | **Active** RSS — `https://github.blog/feed/` (verified 2026-08-26 GET 200) |
| `nvidia-developer` | **Active** RSS — `https://developer.nvidia.com/blog/feed` (verified 2026-08-26 GET 200) |
| `openai` | **Active** RSS — `https://openai.com/blog/rss.xml` (verified 2026-08-26 GET 200) |
| Other official / specialist | Inactive until verified (Apple, AMD, Intel, Qualcomm, Anthropic, Google, Microsoft/Azure, AWS, Hugging Face, InfoQ, ServeTheHome, SemiAnalysis if public) |

HN is community signal only — never primary source of truth when an official URL exists.

Activation SQL: `supabase/migrations/20260826140000_activate_verified_news_feeds.sql`.
