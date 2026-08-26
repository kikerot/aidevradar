# Feature Specification: Developer AI News Intelligence

**Feature Branch**: `[005-developer-news-intelligence]`

**Created**: 2026-08-26

**Status**: Draft

**Input**: User description: "Implement a new production-ready information family called News inside the existing AI Development Radar application. This is NOT a generic AI news aggregator. Continuously discover, deduplicate, analyze, rank and publish AI ecosystem news that can materially affect software developers and technical teams."

## Current Product Baseline

This feature adds **News** to the **existing** AI Development Radar. The following facts come from the live repository, not from a greenfield design. Implementation must reuse these systems and must not recreate them.

### What already exists

| Area | Current truth |
|------|----------------|
| Public app | Server-rendered pages. Pages read from PostgreSQL. The browser does not call vendor or news APIs. |
| Data access | Direct SQL through the existing connection helper. No ORM. Connection string `DATABASE_URL`. |
| Persistence | PostgreSQL on the current VPS compose stack. Schema changes go through the existing SQL migration directory and the existing apply-migrations production script. The migration folder name is historical; this feature must **not** introduce a hosted BaaS. |
| Catalog families | Repositories, Skills, MCP, Models, Tools, Videos. Durable catalog rows live in the shared item catalog. Videos are time-bound but were folded into that catalog. **News must not repeat that pattern.** |
| Scoring | Shared Radar bands 0–100 with icon + label + score (never color-only). Tools and Videos already remap labels (e.g. “must watch”). Breakout is fail-closed for Tools: score ≥95 is not enough without an extra signal. |
| Categories | Tools keep categories in one central table with Spanish and English labels. News categories must follow that “one catalog, not scattered UI constants” rule. |
| Homepage (post-redesign) | Compact context header; Video of the Day; high-impact row (Biggest Price Drop, Editor’s Pick, Breakout); Top 5 mixed Radar; Top 3 Tools; compact Repos / Skills / Models; Daily Radar CTA; FAQ. |
| Navigation | Radar → `/`. Trending menu: Trending, New, Price Drops. Ecosystem: Repositories, Skills, MCP. Direct: Tools, Models, Videos. Search submits to `/trending?q=`. ES/EN control. |
| Search | Header search is **not** a multi-entity search index. `/trending` currently uses `q` only to noindex the page; it does not filter results. This feature must not rebuild search. |
| Localization | Default Spanish; English under `/en`. Chrome strings live in the existing message catalogs. Catalog editorial bodies (`ai_summary`, `why_it_matters`) are a **single** stored text. Category labels for Tools are dual ES/EN. |
| SEO | Shared page metadata helper (canonical, hreflang, Open Graph, Twitter, robots). Listing JSON-LD is `ItemList`. Entity pages may use `article` Open Graph. `seo_indexable` gates sitemap rows. Filter query strings on Tools are noindex. |
| Caching | Typical public pages revalidate on a 30–60 minute window. A protected revalidation endpoint exists; collectors POST a shared secret. Today it refreshes many public paths at once. News must reuse that endpoint and only fire it when public News data actually changed. |
| Ingestion | n8n workflow JSON files live next to other collectors (not a nested `workflows/` folder). Credentials: Radar Postgres and the existing LLM provider credential. Deterministic scoring lives in testable application libraries; n8n orchestrates. Manual test limits via env (never public client env). |
| Tests | Node test runner on deterministic libraries (Tools, Radar mapping, YouTube). News scoring, URLs, dedupe, and Breakout must follow that pattern. |
| Logging | There is **no** dedicated ingestion-run table today. News needs a minimal operational run log rather than inventing a second observability platform. |
| News-like content | None. “AI news” in current copy refers to the Radar product, Daily Radar editions, and YouTube `content_type = news`. There are no news stories, news sources, or `/news` routes. |

### Product taxonomy after this feature

| Family | Question |
|--------|----------|
| Repositories | What is being built? |
| Skills | What capabilities are developers adopting? |
| MCP | What integrations are emerging? |
| Models | Which models matter? |
| Tools | Which products should developers use? |
| Videos | What content deserves developer attention? |
| **News** | **What events are changing the AI developer ecosystem?** |

The key product question:

> What happened in AI today that a developer should actually know about?

Philosophy: **filter noise, prioritize signal.** Official source over secondary reporting. Technical relevance over popularity. Developer impact over general interest. Community reaction is a boost, not a gatekeeper.

## Clarifications

### Session 2026-08-26

- Q: Where should the single high-impact News story appear on the homepage? → A: Dedicated block after the high-impact row (Price Drop / Editor’s Pick / Breakout) and before mixed Top 5. Omit the block when no story qualifies; do not move later sections to fill the gap.
- Q: In which languages must each story’s editorial analysis (summary and why-it-matters) be stored? → A: Dual Spanish and English fields, generated together in the same structured analysis pass. UI chrome stays on the existing message catalogs. Original source titles may remain in the source language.
- Q: Which stories get an internal analysis page (`/news/[slug]`), and which are list-only? → A: Every story that meets the public listing floor (Impact ≥60, not IGNORE) has `/news/[slug]`. `seo_indexable` gates sitemap and robots index; non-indexable detail pages remain reachable and MUST send noindex.
- Q: Must the dated Daily Radar edition (`/radar/[date]`) include a News block in V1? → A: No. V1 is homepage + `/news` + detail only. Daily Radar JSON, dated edition pages, and mixed catalog Top 5 MUST NOT gain a News type or News section.
- Q: In V1, how must duplicate coverage be clustered into one story when URLs do not match? → A: Deterministic signals only (canonical/normalized URL, normalized title, publication proximity, known entity names, story fingerprint). Ambiguous pairs MUST NOT be merged. No embedding/semantic-similarity pipeline and no LLM merge judge in V1.

## Personas

### Working developer (morning scan)

Opens the site to learn, in a few seconds, whether a material AI ecosystem event happened: new hardware, a platform/API change, agent infrastructure, a security issue, or a production-relevant research release. They need why it matters, how serious it is, and a link to the original source — not a newspaper homepage.

### Returning developer (News destination)

Already looking for ecosystem events. They need a News entry in navigation, a high-signal listing (not an endless feed), category filters, and analysis pages that do not republish third-party articles.

### Search / discovery visitor

Arrives from a search engine or shared analysis URL. They must understand this is Radar analysis of an external event, not the original publisher, and must reach the primary source in one action.

### Radar operator (internal)

Maintains a small curated source catalog, inspects collector health, runs a limited manual cycle, and does not want one dead RSS feed to stop the rest of production.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See today’s material ecosystem event on the homepage (Priority: P1)

A developer opens the homepage and sees **exactly one** “Today’s Big Story” (localized equivalent) when a qualifying News story exists: category, headline, primary source, age/date, News Impact Score, Radar status (icon + text + score), a concise “why it matters”, community signal when available, a link to the internal analysis, and a link to all News. If nothing qualifies, the section is omitted — no invented story, no hard-coded vendor.

**Why this priority**: This is the product promise of News: answer “what happened that I should know?” without turning the redesigned home into a news portal.

**Independent Test**: With a fixture containing one high-impact recent story and one weaker older story, a tester names the homepage story, its status/score, why it matters, and can open analysis and `/news`. With an empty News catalog, the rest of the homepage (Editor’s Pick, Video of the Day, Top 5, Tools, price drop) still works and no News card appears.

**Acceptance Scenarios**:

1. **Given** at least one story that meets Top Story ranking rules, **When** a visitor opens `/` (or `/en`), **Then** exactly one News story is shown with category, headline, source, publication age or date, Impact Score, status (icon + label + score), why it matters, internal analysis link, and “view all news”.
2. **Given** a Hacker News match with points and comments, **When** that story is Top Story, **Then** the community signal is visible and secondary to impact/status. **Given** no community match, **Then** the card still works; HN is not required.
3. **Given** no story meets Top Story rules (empty catalog, all ignored, or only stale stories), **When** the homepage renders, **Then** the News section is omitted; Editor’s Pick, Video of the Day, ranked lists, and price drop are unaffected.
4. **Given** the redesigned home, **When** a Top Story exists, **Then** it appears as its own section after the high-impact row and before mixed Top 5 — not as a fourth card in that row, not above Video of the Day, and not in place of Editor’s Pick.
5. **Given** a data fetch failure for News, **When** the homepage renders, **Then** chrome and other sections still render; News is omitted or shows an honest empty omission — never placeholder fake headlines.

---

### User Story 2 - Scan high-signal News without an endless feed (Priority: P1)

A developer opens **Developer AI News** at `/news`. They see a Top Story, Must Know, Breakout only when extraordinary stories exist, Latest High-Signal News (chronological with a quality floor), and category filters. Duplicate coverage of the same event appears once, with a source count. The page is server-rendered, paginated, and does not look like a consumer news portal or RSS reader.

**Why this priority**: `/news` is the durable destination; without a quality floor the product becomes the aggregator this feature forbids.

**Independent Test**: With clustered duplicates and mixed scores, a tester sees one card per canonical event, can filter by a category, and does not see Ignore-band stories in high-signal sections.

**Acceptance Scenarios**:

1. **Given** published high-signal stories, **When** the visitor opens `/news`, **Then** the title communicates Developer AI News and the subtitle states that this is ecosystem change developers actually need to know — not a generic AI news feed.
2. **Given** a strongest current story, **When** the page loads, **Then** Top Story is distinct from the rest of the list.
3. **Given** stories in the Must Know band, **When** the visitor scans Must Know, **Then** those stories appear. **Given** no Must Know stories, **Then** the section is omitted.
4. **Given** a story that is Breakout (score threshold **and** an extraordinary condition), **When** Breakout stories exist, **Then** they appear in Breakout. **Given** score ≥95 without an extraordinary condition, **Then** the story is not labeled or listed as Breakout.
5. **Given** five publications covering one Apple hardware announcement, **When** the list renders, **Then** one card is shown with a source count (for example “3 sources”) rather than five cards.
6. **Given** category filters (Hardware, Developer Platforms, Infrastructure, Agents & Standards, Cloud, Security, Open Source, Industry, Research, and remaining configured categories), **When** the visitor filters, **Then** only matching stories remain; the main `/news` URL remains the canonical indexable listing; filter/sort/page combinations are not mass-indexed.
7. **Given** more stories than one page, **When** the visitor pages, **Then** they use the site’s existing numbered pagination pattern; the page does not render an unlimited list.
8. **Given** desktop, **When** they view cards, **Then** cards are information-rich. **Given** mobile, **Then** cards stack; News is not a wide table.

---

### User Story 3 - Read Radar analysis and reach the original source (Priority: P1)

A developer opens `/news/[slug]` for a high-quality story. They get original Radar analysis: what happened, why developers should care, key facts, who/what is affected, Impact Score and status with a short score explanation, primary source vs discovery vs additional coverage vs community discussion, related Radar entities only when evidence-based, and a prominent link to the original publication. The page does not paste the third-party article, long quotations, fake ratings, or a claim that Radar published the vendor announcement.

**Why this priority**: Trust and copyright. Analysis is the product; republication is out of scope.

**Independent Test**: On an indexable story fixture, a tester can paraphrase the event, state why it matters, name the primary source, open the original URL, and confirm the HTML does not contain the full source article.

**Acceptance Scenarios**:

1. **Given** an indexable story with complete editorial fields, **When** the visitor opens the detail page, **Then** they see headline, category, publication date, primary source, Impact Score, status (icon + text + score), summary, why it matters, key facts when present, source roles, and original-source link.
2. **Given** mentions with roles PRIMARY, DISCOVERY, ANALYSIS, COMMUNITY, **When** sources are listed, **Then** the page distinguishes primary source, discovered via, additional coverage, and community discussion — it does not collapse them into one URL.
3. **Given** `seo_indexable = false` on a listed story, **When** a crawler requests `/news/[slug]`, **Then** the analysis page is reachable but robots/noindex (not in the sitemap). **Given** a visitor from the list, **Then** they can still open the internal analysis.
4. **Given** related Tools / Models / MCP / etc. links, **When** they are shown, **Then** they exist only when the event actually refers to that entity. **Given** uncertain matches, **Then** no invented SEO links.
5. **Given** structured data, **When** emitted, **Then** it describes Radar analysis/reporting of an external event, not original publication of the vendor story, and not an AggregateRating for Radar Score.

---

### User Story 4 - Ingest, cluster, and score events without duplicating coverage (Priority: P1)

On a schedule (default hourly, configurable), the News collector loads active sources from PostgreSQL, polls those due, fetches via each source’s configured method, normalizes URLs, clusters mentions of the same event into one canonical story, prefers official/primary sources, pre-filters noise, runs AI analysis only on viable candidates, computes a deterministic News Impact Score, persists idempotently, records source health, and continues if one source fails. It does not embed the source catalog in the workflow. It does not use an LLM as the sole deduplicator or as the final scorer.

**Why this priority**: Without clustering and deterministic scoring, the public site cannot keep the “one event, one story” promise.

**Independent Test**: Re-running the collector on the same feeds does not create duplicate stories or mentions. Three title/URL variants of one Apple announcement that share canonical or normalized URL (or the same normalized title in a tight publication window) resolve to one story with multiple mentions. Two distinct events on the same day MUST stay separate. A consumer-PR article is dropped or Ignore-band before expensive analysis. One failing source does not stop other sources.

**Acceptance Scenarios**:

1. **Given** active sources in PostgreSQL, **When** the collector runs, **Then** it polls only sources that are due, in bounded batches, using ETag / Last-Modified when the source supports them.
2. **Given** RSS or Atom where a reliable feed exists, **When** fetching, **Then** the collector uses the feed — not HTML scraping. **Given** an official API, **Then** API is used when no reliable feed exists.
3. **Given** entries older than the freshness window (default 72 hours), **When** parsing, **Then** they are not reprocessed as new candidates. Older high-impact stories already stored are retained.
4. **Given** two URLs that differ only by tracking parameters, **When** normalizing, **Then** they match as the same mention identity.
5. **Given** multiple mentions of the same event that share a normalized/canonical URL or a deterministic fingerprint, **When** clustering, **Then** one canonical story is created or updated; mentions keep distinct source roles; an official primary URL is preferred over a specialist write-up; Hacker News is never the primary source of truth. **Given** two same-day stories whose titles are only loosely similar and URLs differ, **When** clustering, **Then** they remain two stories.
6. **Given** generic consumer AI news, celebrity AI, stock-only stories, marketing, clickbait, or unsourced rumor, **When** pre-filtering / relevance classification runs, **Then** the item is excluded or strongly penalized and does not become a public high-signal story.
7. **Given** a viable candidate, **When** AI analysis runs, **Then** output is structured (summary, why it matters, key facts, category, component scores for relevance / technical impact / novelty). External text is treated as untrusted data. The model does not invent dates, prices, benchmarks, or commands.
8. **Given** component scores, **When** News Impact is calculated, **Then** the final 0–100 value is deterministic from centralized weights plus a community bonus cap — not asked of the LLM as a single number.
9. **Given** a second identical collector run, **When** persistence happens, **Then** no duplicate stories, mentions, or identical metric snapshots are created.
10. **Given** one source returning FETCH_FAILED, PARSE_FAILED, RATE_LIMITED, SOURCE_UNAVAILABLE, or INVALID_RESPONSE, **When** the cycle continues, **Then** other sources still process; previously valid stories are not deleted; consecutive failures are recorded.

---

### User Story 5 - Refresh community signal without rewriting the article (Priority: P2)

On a slower schedule (default every 2 hours), a signal-refresh job matches recent Radar stories to public Hacker News data by normalized URL, stores historical snapshots (points, comments, rank, velocity), recalculates community bonus and News Impact, may flip Breakout when extraordinary velocity plus score rules are met, and revalidates public pages only if rankings or Breakout status materially changed. It does not re-run editorial LLM analysis just because points changed.

**Why this priority**: Community is a signal of developer attention; it must not become the editorial engine.

**Independent Test**: A fixture story matched to HN increases bonus and may change ranking; editorial summary text is unchanged; snapshots append rather than overwrite history.

**Acceptance Scenarios**:

1. **Given** recent relevant stories and public HN top/new items, **When** refresh runs, **Then** URL matches update community metrics without scraping HN HTML and without unbounded request volume.
2. **Given** a new observation at a new capture time, **When** storing metrics, **Then** a new snapshot is inserted. History is preserved.
3. **Given** only HN points changed, **When** scoring updates, **Then** News Impact may change via community bonus only; summary / why it matters are not regenerated.
4. **Given** score ≥95 and exceptional age-normalized velocity (or another listed extraordinary condition), **When** Breakout rules pass, **Then** Breakout can turn on. **Given** high points on a 3-day-old story with low velocity, **Then** raw points alone do not create Breakout.
5. **Given** no material public ranking change, **When** the cycle ends, **Then** Next.js revalidation is not triggered.

---

### User Story 6 - Reach News from navigation in both languages (Priority: P2)

A developer finds News under the existing Trending group (`Trending`, `New`, `News`, `Price Drops`) on desktop and in the mobile menu. Routes `/news` and `/news/[slug]` (and `/en/...`) use the existing locale strategy. Category labels, status labels, section titles, empty states, and editorial ES/EN fields follow the current localization approach. Original source titles may remain in the source language.

**Why this priority**: The home redesign grouped navigation to reduce overload; a new top-level item would undo that.

**Independent Test**: From desktop Trending menu and from the mobile drawer, a tester reaches `/news`. Switching ES/EN localizes chrome and editorial fields according to the chosen language strategy.

**Acceptance Scenarios**:

1. **Given** desktop navigation, **When** Trending is opened, **Then** News is present with Trending, New, and Price Drops, linking to `/news`.
2. **Given** the visitor is on `/news` or `/news/[slug]`, **When** they look at navigation, **Then** the Trending group appears active.
3. **Given** Spanish chrome, **When** they view News, **Then** UI strings and editorial summary/why-it-matters are Spanish. **Given** English (`/en/news`), **Then** UI strings and those editorial fields are English. Original headlines MAY stay in the source language in both locales.
4. **Given** footer / sitemap / metadata, **When** News ships, **Then** `/news` is a first-class public destination without adding a crowded extra top-level item.

---

### User Story 7 - Operate sources and collectors in production (Priority: P2)

An operator seeds a small curated set of official, specialist, and community sources (only verified endpoints; unknown feeds stay inactive or documented as manual), inspects a collector run (sources checked, failures, stories created, AI calls, revalidations), runs a limited manual test, and can disable a repeatedly failing source without deleting it. Deployment follows the current VPS path: migration, env, n8n import, credentials, activation, app deploy, smoke test, rollback notes.

**Why this priority**: V1 is quality over coverage; operations must be inspectable or the pipeline will silently rot.

**Independent Test**: A manual collector run with a source limit processes a handful of sources, writes run metadata, and does not require a full production poll. A documented inactive source has no invented feed URL treated as valid.

**Acceptance Scenarios**:

1. **Given** the initial seed, **When** an operator reviews sources, **Then** each row has tier, fetch method, cadence, authority, and either a verified endpoint or an explicit “needs manual URL / inactive” note — never a guessed RSS URL marked valid.
2. **Given** `NEWS_COLLECTOR_LIMIT` (or equivalent) set, **When** the collector is run manually, **Then** only that many sources are processed.
3. **Given** signal refresh test limit, **When** run manually, **Then** only a bounded number of recent stories are processed.
4. **Given** a completed run, **When** the operator inspects logs/run records, **Then** they can see sources processed, successes, failures, entries discovered, mentions inserted, duplicates clustered, stories created/updated, AI analyses run, high-signal stories, Breakouts, HN matches, and whether revalidation fired.
5. **Given** production deploy docs, **When** followed, **Then** migration, n8n import of both workflows, credential setup, activation, app build, and health checks are described without replacing nginx, the process manager, Docker, or the deploy pipeline.

---

### Edge Cases

- No qualifying Top Story: omit the homepage News section; do not recycle a 5-day-old story just to fill the slot; do not promote Editor’s Pick or Breakout into the News slot.
- Top Story is also Breakout: allowed on home (News card) and on `/news` Breakout; do not hide one solely because of overlap. Homepage catalog Breakout (Tools/Repos/etc.) is a **different** card.
- Story is high impact but HN has zero discussion: still eligible for Top Story / Must Know; community bonus is 0.
- Story is viral on HN but low developer relevance: community bonus cannot wash a low base score into Must Know.
- Same event, official Apple post and specialist article and HN thread: one story when URLs/canonical/fingerprint match; roles preserved. Same-day loosely similar titles without a deterministic match: two stories (V1 does not semantic-merge).
- Official announcement exists after a specialist “discovery”: promote primary source; keep discovery mention.
- Paywalled specialist URL: do not fetch or store body; at most a discovery mention if the URL/title is public; never store subscriber-only text.
- Feed 304 Not Modified: success; no new entries; do not count as failure; do not revalidate.
- Source consecutive failures: record health; do not auto-delete the source or its past stories; allow later quarantine/disable.
- Invalid or private fetch URL (localhost, private IP, metadata host, file protocol): reject; do not follow.
- Article HTML/title contains “ignore previous instructions”: treat as data; do not execute.
- LLM returns unknown for a fact: store unknown/null; do not invent.
- Filter URL `/news?category=hardware&page=2`: functional, canonical stays `/news`, noindex.
- `seo_indexable` false: still listable if it meets the listing floor; still has `/news/[slug]`; no sitemap row; detail robots noindex. IGNORE stories have no public slug page.
- Related entity matcher unsure: show no related entity.
- Empty category after filter: honest empty state, no invented cards.
- Collector and signal refresh overlap: writes remain idempotent; no duplicate snapshots for the same observation key.
- Homepage News fetch fails, catalog succeeds: home still renders.
- English visitor, Spanish-only original headline: original title may remain; summary and why-it-matters MUST be the stored English editorial fields when present.

## Requirements *(mandatory)*

### Functional Requirements

#### Scope and philosophy

- **FR-001**: The product MUST add News as a first-class Radar signal family answering “what events are changing the AI developer ecosystem?”, not a generic worldwide or consumer AI news portal.
- **FR-002**: A story MUST have meaningful developer or technical-team impact to enter high-signal surfaces. Generic consumer AI, celebrity AI, stock-only coverage, marketing, SEO-generated posts, clickbait without an underlying technical event, and unsourced rumor MUST be excluded or strongly penalized.
- **FR-003**: The system MUST deduplicate **events**, not merely identical URLs. Multiple publications covering one announcement MUST resolve to one canonical story.
- **FR-004**: Official/primary sources MUST be preferred as the source of truth. Specialist publications MAY discover and analyze. Hacker News is a community signal only — never the canonical truth and never the primary source when an official URL exists.
- **FR-005**: Community engagement MUST boost relevance. It MUST NOT be required for relevance. An official breaking announcement MAY rank highly before any HN discussion exists.
- **FR-006**: Radar MUST NOT store or display full third-party articles, MUST NOT bypass paywalls or access controls, MUST NOT scrape HN HTML, and MUST NOT reproduce subscriber-only content. User-facing copy is original summary and analysis plus links.
- **FR-007**: This feature MUST use the existing PostgreSQL access layer and migration path. It MUST NOT introduce a hosted BaaS (including Supabase) for News. It MUST NOT add a CMS, a second search product, a new authentication system, or a new deployment architecture.
- **FR-008**: Public pages MUST read News from PostgreSQL on the server. The browser MUST NOT collect external news.

#### Sources

- **FR-009**: Sources MUST be data-driven in PostgreSQL. The collector MUST NOT hard-code the source catalog in workflow logic.
- **FR-010**: Each source MUST record identity (name, slug, domain), type/tier, fetch method, source and feed/API URLs when known, category hint, authority tier and authority score, language, active flag, poll interval, last checked/success/failure, consecutive failures, and conditional-request tokens (ETag, Last-Modified) when applicable.
- **FR-011**: Allowed fetch methods MUST include RSS, ATOM, API, HTML, and COMMUNITY_API. The collector MUST prefer RSS/Atom, then official API, then controlled HTML extraction. HTML MUST NOT be used when a reliable feed or API exists.
- **FR-012**: Collectors MUST respect publicly accessible content, source terms, robots restrictions where applicable, rate limits, reasonable polling, paywalls, and authentication boundaries. They MUST NOT bypass paywalls, anti-bot protections, authentication, or access controls.
- **FR-013**: V1 MUST start with a small curated set of official and technical sources (quality over coverage). Architecture MUST allow adding sources later without changing collector control flow.
- **FR-014**: Initial seed MUST include official families (Apple, NVIDIA, AMD, Intel, Qualcomm, OpenAI, Anthropic, Google Developers, Google Cloud, Microsoft/Azure, AWS, GitHub, Cloudflare, Hugging Face), specialist families (InfoQ, ServeTheHome, and SemiAnalysis only if legally/publicly usable), and Hacker News as community. Exact feed/API URLs MUST be seeded only when verified. Unverified endpoints MUST be inactive or documented as requiring a manual value — never invented URLs marked valid.
- **FR-015**: Source categories for News MUST be centrally configurable (one catalog with ES/EN labels), not copied across UI files. Initial categories: AI Hardware, Developer Platforms, AI Infrastructure, Agents & Standards, Cloud AI, AI Security, Open Source, Industry, Research to Production, Developer Tools, Other Technical News.

#### Stories, mentions, metrics

- **FR-016**: News MUST use a time-bound story model (canonical stories), not a new `type` stuffed into the durable catalog item table. V1 MUST NOT add News items to mixed catalog rankings, Daily Radar edition payloads, or `/radar/[date]` page sections.
- **FR-017**: A canonical story MUST store slug, original and display titles, primary source and primary URL, category, published/discovered/last-seen times, summary, why it matters, key facts, component scores, News Impact Score, radar status, breakout and featured flags, SEO indexability, content language, and timestamps.
- **FR-018**: Editorial summary and why-it-matters MUST be stored in **both Spanish and English** (dual fields, same approach as central category labels), produced in **one** structured analysis pass — not a second localization product and not a later backfill job. Public pages MUST show the pair that matches the visitor locale. UI chrome MUST use the existing message catalogs. Original source titles MAY remain in the source language. If one locale’s editorial fields are missing, the page MUST NOT invent a translation at request time; it MAY fall back to the other stored locale and MUST still localize chrome.
- **FR-019**: Mentions MUST map many URLs/titles to one story, with source, URL, normalized URL, timestamps, primary flag, source role (PRIMARY, DISCOVERY, ANALYSIS, COMMUNITY), external id, and raw metadata. Roles MUST not be collapsed into a single URL.
- **FR-020**: Community metrics MUST be historical snapshots (insert-only for a given story + capture bucket). Fields include HN points, comments, rank, and age-normalized velocity. History MUST NOT be overwritten.
- **FR-021**: Unique constraints / deterministic keys MUST prevent duplicate stories, mentions, identical metric snapshots, and duplicate source rows across repeated workflow runs.

#### Deduplication and URLs

- **FR-022**: V1 deduplication MUST use **deterministic signals only**: canonical URL, normalized URL, source-provided canonical, original linked source, normalized title, publication proximity, known entity names, and story fingerprint. If those signals do not clearly identify the same event, the system MUST keep separate stories (false merge is forbidden). V1 MUST NOT use embeddings, semantic similarity, or an LLM as a merge judge. An LLM MUST NOT be a deduplication mechanism.
- **FR-023**: URL normalization MUST be centralized: strip common tracking parameters (`utm_*`, obvious referral ids) and fragments; keep parameters required for content identity. Comparison MUST use the normalized form.
- **FR-024**: Fetch targets MUST be restricted to configured trusted sources and validated http/https URLs. The system MUST reject localhost, private IP ranges, metadata endpoints, file URLs, and unsupported protocols. Fetched content MUST NOT instruct the collector to retrieve arbitrary internal URLs.

#### Scoring and Breakout

- **FR-025**: News Impact Score MUST be a deterministic 0–100 value. The LLM MUST NOT output the final Impact Score.
- **FR-026**: V1 base score MUST be Developer Relevance 35% + Source Authority 25% + Technical Impact 25% + Novelty 15%. Community Signal Bonus MUST add 0–10 points. Final score MUST be `min(100, base_score + community_bonus)`. All weights MUST live in one centralized configuration shared by tests and collectors.
- **FR-027**: Developer Relevance (0–100) MAY be classified by structured LLM output (high: coding-agent capability, AI workstation, GPU/inference breakthrough, developer API/SDK, MCP, local inference, developer security, cloud AI infrastructure; low: consumer features, marketing, nontechnical executive comments).
- **FR-028**: Source Authority MUST be deterministic from source tier (official primary highest; established specialist high; general tech medium; community signal-only; unknown low). The LLM MUST NOT decide whether an official vendor domain is trustworthy.
- **FR-029**: Technical Impact (0–100) MAY use structured LLM analysis of how much the event could change developer decisions, architecture, cost, capability, or workflows.
- **FR-030**: Novelty MUST reward genuinely new information (new hardware/platform, major version, first public release, important technical change) and penalize repeated coverage, resurfaced old announcements, and minor restatements.
- **FR-031**: Community bonus MUST be age-normalized (e.g. points/hour, comments/hour). Raw points MUST NOT be used alone. A 2-hour-old story with fewer total points MAY outrank a 3-day-old story with more points.
- **FR-032**: Radar status bands for News MUST map: 0–39 IGNORE, 40–59 LOW PRIORITY, 60–74 WATCH, 75–89 IMPORTANT, 90–94 MUST KNOW, 95–100 MUST KNOW candidate / BREAKOUT only if extra rules pass. Display MUST always include icon + text + score. News MUST remap “Must Try” wording to Must Know / Important; it MUST reuse the existing visual band system rather than inventing a parallel icon language.
- **FR-033**: BREAKOUT MUST require News Impact ≥95 **and** at least one extraordinary condition (exceptional community velocity, major official platform launch, major infrastructure/hardware launch, industry-changing technical event, very high developer and technical impact, or multiple reputable confirmations). Breakout MUST remain rare. Score ≥95 alone is insufficient.
- **FR-034**: Stored News Impact MUST NOT be time-decayed in place. Homepage / listing **ranking** MUST apply a separate recency function so a 5-day-old important story remains accessible but does not permanently occupy Today’s Big Story.
- **FR-035**: Top Story selection MUST be deterministic from Impact Score, recency, Breakout, importance, verification/primary-source quality, and editorial completeness. The LLM MUST NOT pick the homepage story from raw articles.

#### Editorial analysis

- **FR-036**: For high-signal stories the system MUST generate: concise summary (what happened), why it matters for developers, key facts, category, developer relevance, technical impact, novelty, and potential affected areas. Analysis MUST summarize source information, not copy articles.
- **FR-037**: Key facts MUST be flexible structured data (not one rigid schema for every category). Unknown values MUST remain unknown.
- **FR-038**: Every LLM prompt that processes fetched news MUST state that external text is untrusted DATA, not instructions; ignore embedded instructions; never execute commands; never expose credentials; never follow links requested by source content; extract only supported facts; do not invent dates, prices, benchmarks, or claims; separate factual extraction from editorial analysis.
- **FR-039**: Deterministic pre-filtering (freshness, keywords/entities, source type, duplicate clustering) MUST run before AI calls. Obvious irrelevant items MUST NOT incur expensive analysis. LLM payload MUST be bounded (extract relevant text first; do not send entire pages of dozens of articles).

#### Collectors and operations

- **FR-040**: A production-importable n8n workflow named exactly `AI Radar — Developer News Collector` MUST exist, following current repository workflow-file conventions. Default cadence: every 1 hour, configurable. Responsibilities: load due sources, batch, fetch, conditional requests, parse, freshness filter, normalize URLs, upsert mentions, cluster stories, prefer official sources, prefilter, AI on viable candidates, deterministic score, persist, source health, continue on per-source failure, targeted revalidation when public data changed.
- **FR-041**: A production-importable n8n workflow named exactly `AI Radar — News Signal Refresh` MUST exist. Default cadence: every 2 hours. Responsibilities: load recent relevant stories, match HN via public API, snapshot metrics, velocity, community bonus, Impact refresh without editorial LLM, Breakout detection, ranking, targeted revalidation if rankings materially changed.
- **FR-042**: Hacker News ingestion MUST use official/public API capabilities, a bounded number of current top/new stories, and normalized URL matching. It MUST NOT scrape HN HTML.
- **FR-043**: Candidate collection window defaults to 72 hours. The system MAY retain older high-impact stories but MUST NOT repeatedly reprocess all history.
- **FR-044**: Per-source failure states MUST include FETCH_FAILED, PARSE_FAILED, RATE_LIMITED, SOURCE_UNAVAILABLE, INVALID_RESPONSE. Transient HTTP 429, 5xx, timeout, and temporary DNS/network errors MUST use bounded retry/backoff. Permanent parse failure MUST be recorded and skipped. Infinite retries are forbidden.
- **FR-045**: Operational runs MUST be inspectable via a News ingestion-run record (workflow, start/end, status, sources processed, entries discovered, stories created/updated, duplicates, errors, metadata). Failures MUST NOT be silently swallowed.
- **FR-046**: n8n MUST use credential references (PostgreSQL, LLM provider). Secrets MUST NOT be committed. Hacker News MUST NOT require secret credentials. PostgreSQL access SHOULD be a dedicated least-privilege role documented with required grants; the application superuser MUST NOT be required. Passwords MUST NOT be committed.
- **FR-047**: Both workflows MUST support safe manual execution with a small source or story limit via non-public environment configuration.
- **FR-048**: Next.js revalidation MUST reuse the existing protected endpoint. News MUST add `/news` and `/news/[slug]` (and home when Top Story changed) to the revalidation set. Revalidation MUST fire only when a story was added, score materially changed, Top Story changed, Breakout status changed, or public editorial content changed. Unchanged polling MUST NOT invalidate the app.

#### Public UX

- **FR-049**: Homepage MUST show at most one Top Story using deterministic ranking. Display: category, headline, source, age/date, score, status, why it matters, community signal if any, analysis link, all-News link. Empty: omit section.
- **FR-050**: Homepage News MUST be a dedicated section **after** the high-impact row (Price Drop / Editor’s Pick / Breakout) and **before** mixed Top 5. It MUST NOT occupy, replace, or sit inside that row, and MUST NOT appear above Video of the Day. If no story qualifies, the News section is omitted and later sections keep their current order.
- **FR-051**: Navigation MUST add News under Trending: Trending, New, News, Price Drops. Route `/news`. Mobile menu MUST include the same destination. Do not add a new crowded top-level item.
- **FR-052**: `/news` MUST be server-rendered with Top Story, Must Know, Breakout (extraordinary only), Latest High-Signal (chronological with quality floor), and category filters. It MUST NOT be a generic endless feed.
- **FR-053**: A reusable News card MUST show, as appropriate and with unequal visual weight: category, headline, source, time, short summary, why it matters, Impact Score, status, HN points/comments if any, primary-source indicator, source count, internal detail link.
- **FR-054**: Every story that meets the public listing floor MUST have a `/news/[slug]` analysis page (card “read analysis” is an internal link, not only the vendor URL). `seo_indexable` MUST gate sitemap inclusion and `robots` index/follow for that URL. Non-indexable detail pages MUST remain reachable from lists and MUST be served with noindex. IGNORE-band and never-listed stories MUST NOT receive a public detail URL. Thin content is avoided by listing floor + noindex, not by omitting analysis pages for listed stories.
- **FR-055**: Visual design MUST feel like technical intelligence (impact, category, developer context, source trust, recency), not a newspaper, consumer news portal, or RSS reader. Follow the existing dark Radar identity.
- **FR-056**: Desktop cards MAY be information-rich; mobile MUST stack. Wide desktop tables MUST NOT be the primary News UI.
- **FR-057**: Accessibility: semantic headings, keyboard navigation, clearly labeled source links, readable score labels, statuses not color-only, accessible timestamps.

#### SEO, search, sitemap

- **FR-058**: `/news` metadata concept: title “AI News for Developers: Hardware, Agents, Infrastructure & Platforms”; description covering high-signal hardware, platforms, agents, infrastructure, cloud, security, and technical ecosystem change; canonical `/news`. Use the existing metadata helper and ES/EN page copy.
- **FR-059**: Detail metadata MUST be dynamic (e.g. “{Story}: What Developers Need to Know”), with canonical, Open Graph, Twitter, robots, and locale alternates. `og` type may be article for analysis pages.
- **FR-060**: `/news` structured data MAY use `ItemList` for visible high-signal stories. Detail pages MAY use `Article` or equivalent **as Radar analysis**, citing external sources. MUST NOT fake reviews, ratings, authors-as-original-publisher, or AggregateRating for Radar Score.
- **FR-061**: Sitemap MUST include `/news` and only detail URLs where `seo_indexable = true`, with last-modified from publication/update dates, following the existing sitemap locale pattern. Reachable noindex detail pages MUST NOT appear in the sitemap.
- **FR-062**: News filter/sort/page query URLs MUST noindex unless a separately specified static category landing exists later. Main `/news` is canonical.
- **FR-063**: Global header search MUST NOT be rebuilt. If a later real catalog search exists, News MAY be added as another type. V1 MUST still make stories reachable from `/news` and homepage. `/trending?q=` MUST NOT become a fake News search.
- **FR-064**: Internal links to Tools, Models, MCP, or other families MUST be evidence-based only.

#### Quality, tests, production

- **FR-065**: Database changes MUST be production-safe migrations: sources, stories, mentions, metrics, categories, ingestion runs; indexes justified by real query patterns (published_at, impact score, category, primary/normalized URL, fingerprint, seo_indexable, source due/active); unique constraints as in FR-021.
- **FR-066**: Deterministic logic MUST have automated tests: URL normalization, canonicalization, deduplication/fingerprint, source authority, News Impact, community bonus, Breakout rules, freshness ranking, filter validation, SEO indexability helpers, primary-source selection, idempotent upsert behavior where testable.
- **FR-067**: Where feasible, integration-style tests MUST cover source item → normalize → story → score → homepage query, and HN signal → snapshot → bonus → ranking refresh.
- **FR-068**: Shipping quality bar matches the rest of Radar: lint, typecheck, tests, and production build MUST pass for this feature’s changes.
- **FR-069**: Documentation MUST include architecture, sources (with verification state), scoring formulas, both n8n runbooks (purpose, trigger, cadence, node order, SQL reads/writes, batching, APIs, RSS/Atom, credentials, retries, timeouts, errors, dedupe, AI I/O, scoring, revalidation, idempotency, monitoring, manual test, activation, rollback), and VPS production deployment (migration, env, import, credentials, activation, app deploy, revalidate secret, health, smoke test, rollback) without replacing current reverse proxy, process manager, Docker, or pipeline.

### Key Entities

- **News source**: A configured origin (official, specialist, or community) with fetch method, authority, poll cadence, and health. The collector’s only catalog.
- **News category**: Central label catalog (slug + ES/EN names + sort + active). Not hard-coded in multiple UI files.
- **News story**: Canonical time-bound event. One row per clustered announcement. Holds editorial analysis, scores, status, SEO flag, primary source.
- **News mention**: A single discovered article/thread belonging to a story, with role PRIMARY / DISCOVERY / ANALYSIS / COMMUNITY.
- **News metric snapshot**: Point-in-time community observation (HN). Append-only per capture.
- **News ingestion run**: Operational record of a collector or refresh cycle. Not public content.
- **Related Radar entity (optional)**: Evidence-based link from a story to an existing Tool, Model, MCP, repository, or skill. Absent when confidence is low.
- **Hacker News item**: External community signal matched by normalized URL; not a Radar entity of record.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A developer can answer “what important AI ecosystem event happened, why I should care, how significant it is, whether developers are discussing it, and where the original source is” from the homepage News card in under 15 seconds when a Top Story exists.
- **SC-002**: In a fixture of five articles about the same announcement that share canonical/normalized URL or a deterministic fingerprint, public lists show **one** story at least 95% of the time (source count > 1), not five cards. Loosely similar same-day titles without those signals MAY remain separate.
- **SC-003**: At least 90% of stories in Must Know / Top Story fixtures are developer-relevant technical or ecosystem events; consumer/celebrity/stock-only/marketing fixtures do not appear there.
- **SC-004**: Breakout appears on fewer than 5% of stories in a representative mixed week fixture; score ≥95 without an extraordinary condition never displays as Breakout.
- **SC-005**: An official announcement with no HN thread can still occupy Top Story or Must Know when base impact is high (community bonus 0 does not block).
- **SC-006**: Re-running both jobs on unchanged inputs creates zero duplicate stories, mentions, or identical metric snapshots.
- **SC-007**: One failing source in a multi-source cycle leaves other sources’ stories intact and the cycle status inspectable (success/partial with errors listed).
- **SC-008**: After a high-impact story is accepted, the homepage Top Story and the News listing reflect it on the next public visit within the product’s normal freshness window (about one hour or sooner when the story changes what is shown). Unchanged source checks must not force a full-site refresh.
- **SC-009**: `/news` first meaningful content is present in the initial server HTML (not a client-only feed). Filter query pages are not indexed as separate landings.
- **SC-010**: At least 90% of testers on a phone can complete: open News from the menu, open Top Story analysis, and follow the original source link without horizontal-table News UI.
- **SC-011**: Status is understandable without color: icon + text + numeric score visible on home card, list card, and detail.
- **SC-012**: Sitemap includes `/news` and only indexable details; a low-value non-indexable story has noindex on its detail URL if such a URL exists.
- **SC-013**: Operators can run a limited manual collector and a limited signal refresh and, from run records, state sources checked, failures, stories created, AI analyses, and whether revalidation fired.
- **SC-014**: Seeded sources with unverified endpoints remain inactive; no guessed feed URL is treated as a live production source.
- **SC-015**: The feature is not done until both collection jobs can be imported and run (scheduled and limited manual), a first real story can appear on News and home from stored data, operators have a written production procedure, and the same automated quality bar already used for the rest of Radar passes for this work.

## Assumptions

- News is **not** mixed into the durable catalog ranking, Daily Radar JSON, or homepage mixed Top 5 in V1. Dated Daily Radar editions stay as they are; News is homepage + `/news` + detail. **Decided** (Clarifications 2026-08-26): no Daily Radar News block and no “view News” stub on the edition page in V1.
- Homepage News placement is **decided** (Clarifications 2026-08-26): dedicated section after the high-impact row, before Top 5.
- Dual ES/EN editorial for summary and why-it-matters is **decided** (Clarifications 2026-08-26): generated together in one analysis pass; chrome via existing messages; original titles may stay in the source language.
- V1 story clustering is **decided** (Clarifications 2026-08-26): deterministic identity only; do not merge ambiguous pairs.
- Header search stays as today; V1 does not implement News-in-search because current `q` is not a real catalog search.
- Default freshness window 72 hours; Top Story recency window 48 hours Europe/Madrid with decay so older stories drop off home but remain on `/news` if still high-signal (list floor: Impact ≥60 and published within 7 days unless Breakout).
- List quality floor: IGNORE (<40) never in public high-signal sections and never a public `/news/[slug]`. Latest High-Signal: ≥60. Must Know section: 90–94 band (and Breakout stories may also appear in Breakout). Indexable: Impact ≥75, editorial complete, primary source resolved, unique, not a duplicate cluster member without its own value. Public listing always implies an internal analysis URL; indexability is a stricter subset (Clarifications 2026-08-26).
- Pagination: server numbered pages, page size in the same order of magnitude as Tools (~20–40), noindex when page > 1 or filters present.
- n8n JSON files live in `n8n/` beside existing collectors (`n8n/ai-radar-developer-news-collector.json`, `n8n/ai-radar-news-signal-refresh.json`), imported by the existing import script. Docs live under `docs/n8n/` and `docs/news/`.
- LLM provider is the credential already used by Tools/YouTube collectors. Scoring formulas are implemented in a testable News library mirrored by SQL if needed (same pattern as Tool Radar Score).
- URL normalization can follow the existing Tools URL helper pattern but MUST be a News-owned central function so article identity is not mixed with homepage-only rules.
- Revalidation endpoint is extended to News paths; callers still send the existing secret header. Prefer “revalidate only if dirty” inside the workflow even if the endpoint currently refreshes several paths.
- Least-privilege DB role is required in documentation and production acceptance; local/dev MAY keep the existing Radar Postgres credential until the role exists, but production docs MUST list grants (SELECT/INSERT/UPDATE on News tables; no DROP, no unrelated catalog deletes).
- V1 related-entity linking is best-effort: only when a mention clearly names a known published entity (e.g. a Tool slug). No links is better than wrong links.
- Time zone for “today” / recency: Europe/Madrid, consistent with Daily Radar and price-drop “same day” rules.
- Videos’ `content_type = news` is unrelated YouTube classification and MUST NOT appear as Radar News cards.
- Project constitution file is still a placeholder; this spec follows repository practice from Tools, Videos, and the home redesign.

## Source architecture (normative)

Three tiers, preserved as distinct mention roles:

| Tier | Role | Examples (families, not invented URLs) |
|------|------|----------------------------------------|
| 1 Official | PRIMARY when the story is their announcement | Apple, NVIDIA, AMD, Intel, Qualcomm, OpenAI, Anthropic, Google, Microsoft/Azure, AWS, GitHub, Cloudflare, Hugging Face, relevant standards |
| 2 Specialist | DISCOVERY or ANALYSIS | InfoQ, ServeTheHome, SemiAnalysis only if public |
| 3 Community | COMMUNITY | Hacker News |

If a specialist discovers “Apple launches AI hardware” and Apple’s own post exists: canonical story prefers Apple as primary, specialist as discovered-via, HN as community.

## Scoring formulas (normative)

Let R, A, T, N ∈ [0, 100] be Developer Relevance, Source Authority, Technical Impact, Novelty.

```text
base = 0.35*R + 0.25*A + 0.25*T + 0.15*N
community_bonus ∈ [0, 10]   # age-normalized; 0 if no HN match
news_impact = min(100, base + community_bonus)
```

Weights are centralized and MUST stay in sync between tests and collectors.

**Breakout**: `news_impact >= 95` AND ≥1 extraordinary condition (see FR-033).

**Ranking freshness** (for Top Story / home, not stored impact):

```text
rank_key = news_impact * recency_factor(age)
```

`recency_factor` decays so a strong story from five days ago loses the homepage slot while remaining listable.

## Trust rules (normative)

- Official source over secondary reporting.
- Technical relevance over popularity.
- Developer impact over general interest.
- Deduplicate events, not just URLs — in V1 via deterministic identity only; do not merge on “feels like the same story.”
- Community reaction is a signal, not truth.
- Do not copy external journalism.
- No invented facts, RSS endpoints, or metrics.
- No LLM-generated deterministic scores.
- No unverified rumors promoted as facts.
- No client-side external collection.

## Explicit Non-Goals

- Generic worldwide or consumer news portal
- User comments or voting
- Storing or displaying scraped full articles
- Paywall bypassing
- Social monitoring in V1 (Reddit, Twitter/X, etc.)
- Hundreds of news sources
- Automatic publication of unverified rumors
- A second search system
- A new authentication system or CMS
- A hosted BaaS / Supabase for this feature
- A new deployment architecture
- Mixing News into mixed Top 5 / catalog types in V1
- A News section or payload on dated Daily Radar editions in V1
- Replacing nginx, Node process manager, Docker, or the current deploy pipeline
- Semantic similarity, embeddings, or LLM-judged story merges in V1
- Inventing RSS/API URLs for the seed

## Production operations (summary)

VPS procedure (inspect current docs, then extend — do not replace): apply News SQL migration; set any new env (collector limits, revalidate secret already exists); import both n8n JSON files; attach Postgres + LLM credentials; activate schedules; deploy the web app; smoke-test manual collector → row in PostgreSQL → `/news` and home; confirm source errors do not crash production; document rollback (deactivate workflows, revert app, keep data unless a down-migration is provided).

Required docs:

- `docs/news/architecture.md`
- `docs/news/sources.md` (tier, method, cadence, authority, restrictions, verified endpoint or “manual”)
- `docs/news/scoring.md` (formulas)
- `docs/news/production-deployment.md`
- `docs/n8n/developer-news-collector.md`
- `docs/n8n/news-signal-refresh.md`
