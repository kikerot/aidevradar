# Feature Specification: AI Tools Intelligence

**Feature Branch**: `[001-tools-intelligence]`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "Add Tools as a sixth intelligence family in AI Development Radar: a continuously maintained, developer-focused system that answers which AI products actually matter, what they cost, what is genuinely free (and with which limits), what changed recently, and which tools are worth trying — not a generic AI tools directory."

## Personas

### Developer choosing what to use
A working software developer who must pick an AI IDE, coding agent, automation platform, or research tool this week. They care about real free-tier limits, cheapest paid plans, and whether the product is hype.

### Lead or budget owner
A tech lead comparing cost, trials, self-hosting, bring-your-own-key (BYOK), and whether a tool is mature enough for a team.

### Self-hosting / open-source developer
Someone who prefers open-source or self-hosted options and needs those facts to be first-class, not buried under cloud pricing.

### Radar operator (internal)
A maintainer who seeds known tools, reviews low-confidence discoveries, merges duplicates, and marks official sources. They do not require a public CMS in this version, but the product must not make later review impossible.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Decide from the Tools directory in seconds (Priority: P1)

A developer opens **AI Tools for Developers**, sees featured signals (breakout, must-try, major pricing changes, important product updates), then a searchable, filterable directory. Each row/card answers: what it is, Radar recommendation (icon + label + score), pricing state, whether a free plan exists and how it is limited, cheapest paid entry, open-source / self-hosted flags, last verification, and the latest relevant change. Strong signals are visually primary; secondary metrics stay quieter.

**Why this priority**: This is the product’s core promise — replace ten official pricing pages with one decision surface.

**Independent Test**: With a seeded catalog of known developer tools, a tester can open the Tools directory, identify at least one “worth trying” tool, one genuinely limited free tier, and one paid-from price, without opening a tool’s official site.

**Acceptance Scenarios**:

1. **Given** the Tools directory has published tools, **When** a visitor opens it, **Then** the page title communicates “AI Tools for Developers” and the subtitle states that the product tracks verified pricing, free-tier limits, recent changes, and Radar intelligence — not a generic app marketplace.
2. **Given** tools with mixed pricing, **When** the visitor scans the list, **Then** each tool shows (when known) name, one-line description, primary category, Radar icon/status, Radar Score, pricing state, free-plan state, free-limit summary, cheapest paid plan, open-source and self-hosted status, last verified, and latest relevant update.
3. **Given** a desktop viewport, **When** the visitor views the directory, **Then** they get a table or hybrid list that is scannable. **Given** a mobile viewport, **Then** they get cards — not a wide table that requires horizontal scrolling to use.
4. **Given** featured signals exist, **When** the page loads, **Then** Breakout, Must Try, major pricing changes, and important product updates appear above the full directory without turning the page into an unreadable wall of widgets.
5. **Given** “best free / open-source / self-hosted” groupings, **When** those sections appear, **Then** they only include tools whose classification actually matches; they do not invent “best” claims without Radar evidence (score, verification, or an explicit change event).

---

### User Story 2 - Trust a single tool’s pricing, free tier, and “is it really free?” (Priority: P1)

A developer opens a tool page (for example Cursor, n8n, or an open-source coding agent). They see what the tool is, who it is for, current plans, exact free limits when the official source states them, a plain-language “is it really free?” explanation, verification freshness and official source, latest material changes, and — if enough verified content exists — an indexable evergreen page.

**Why this priority**: Pricing honesty is the differentiator. A directory that lies about “free” destroys trust.

**Independent Test**: On a published tool page, a tester can state the free-tier type, quote or paraphrase the official limit text, name the cheapest paid plan when one exists, and see whether pricing is verified, recently verified, stale, unverified, or that the source is currently unavailable — without being told a numeric limit that the official source never gave.

**Acceptance Scenarios**:

1. **Given** a tool with a free plan that has numeric limits in the official source, **When** the visitor opens the tool page, **Then** they see structured limit (value, unit, period) plus the original wording.
2. **Given** a tool whose official source only says a qualitative limit (for example “Limited Agent requests”), **When** the visitor views the free tier, **Then** they see that original wording and no invented number.
3. **Given** a tool that is free to run but requires BYOK or self-hosting with external costs, **When** the visitor reads “is it really free?”, **Then** the page states those caveats clearly (software vs infrastructure vs model API cost).
4. **Given** any public price or free-tier fact, **When** it is shown, **Then** verification state and recency are visible (for example verified today vs last verified N days ago vs stale), and the official source is attributable.
5. **Given** a fetch of the official pricing page fails, **When** the visitor still opens the tool, **Then** previously verified facts remain; they are not wiped to blank; the verification state may become source-unavailable or stale, never silently presented as fresh fact.
6. **Given** a tool page that lacks enough verified content, **When** search engines request it, **Then** it is not treated as an indexable evergreen page. **Given** enough verified content, **Then** it is indexable, with a title that includes the tool name plus pricing/free-tier/alternatives intent, and a description that includes purpose, pricing/free tier, and latest verification.

---

### User Story 3 - Filter and sort without creating junk search pages (Priority: P1)

A developer filters the directory by category, pricing type (free, free with limits, free trial, paid, open source, self-hosted, BYOK), Radar status, open source, self-hosted, and provider/platform when meaningful; they sort by Radar Score, trending, recently updated, price, or newest.

**Why this priority**: Decision support requires slicing the catalog; uncontrolled filter URLs would create thin SEO spam and violate the product’s accuracy-over-quantity principle.

**Independent Test**: A tester can apply at least category, pricing type, and Radar status filters and a sort, see a coherent result set, and confirm that arbitrary filter combinations are not advertised as separate indexable landing pages.

**Acceptance Scenarios**:

1. **Given** tools in multiple categories, **When** the visitor filters by one primary category, **Then** only matching tools remain.
2. **Given** tools with several simultaneous pricing labels (for example self-hosted free and paid cloud), **When** the visitor filters by “self-hosted” or “free with limits”, **Then** a tool can appear in more than one pricing filter when all labels apply.
3. **Given** filter or sort query parameters, **When** a search engine considers indexability, **Then** the canonical Tools directory is the indexable listing; filter combinations are not mass-indexed as unique pages.
4. **Given** no matching tools, **When** filters are applied, **Then** the visitor sees an empty state that does not invent results.

---

### User Story 4 - See what changed and why it matters (Priority: P2)

A developer understands recent material pricing, free-tier, trial, plan, licensing, or product changes as first-class Radar signals — including percentage price moves and free-limit reductions/increases — both on the tool page (history) and in Daily Radar / home highlights.

**Why this priority**: “What changed recently?” is one of the primary user questions; without history, the product is a stale snapshot.

**Independent Test**: With a documented previous plan price and a new price, a tester sees a price-change signal (direction and percentage when both values are numeric) and can open history on the tool page. With a documented free-limit change, they see a free-limit change signal. Minor changelog noise does not flood the Daily Radar.

**Acceptance Scenarios**:

1. **Given** a paid plan whose numeric price increased, **When** the change is detected and published, **Then** visitors can see previous value, new value, and percentage change as a pricing event — not only the new price.
2. **Given** a free plan whose numeric limit dropped, **When** the change is detected, **Then** visitors can see a free-limit-reduced signal with previous, new, and percentage when both limits are numeric.
3. **Given** a changelog full of minor patches, **When** Daily Radar is built, **Then** only material, high developer-impact updates are eligible; the Tools slot is not padded to a fixed count with weak items.
4. **Given** the daily edition, **When** meaningful tool events exist, **Then** at most about five Tools items/events appear (new tool, major update, price drop/increase, free-plan change, breakout tool). **Given** fewer meaningful events, **Then** fewer cards are shown.
5. **Given** the homepage, **When** Tools highlights exist, **Then** a compact “Tools Worth Watching” area shows at most 3–5 tools, prioritizing breakout, must-try, major pricing change, or important release — not a second full directory.

---

### User Story 5 - Compare alternatives and related Radar knowledge (Priority: P2)

A developer on a tool page sees compatible alternatives (same category / use-case), and — when relationships exist — links to related repositories, models, MCPs, skills, and videos. Alternatives are not random AI-generated pairings.

**Why this priority**: Decision-making is comparative; a connected knowledge graph is how Radar already works across other families.

**Independent Test**: For a tool with stored relations, alternatives are visible and belong to a compatible category or use-case. For a tool with no relations, the page does not invent a fake alternatives list.

**Acceptance Scenarios**:

1. **Given** stored alternative relations, **When** the visitor opens a tool page, **Then** they see alternatives labeled in human terms (for example “Cursor alternatives”) based on those relations.
2. **Given** no stored relation, **When** the visitor views alternatives, **Then** the section is omitted or explicitly empty — not filled with ungrounded suggestions.
3. **Given** a related repository, model, MCP, skill, or video, **When** that relationship exists, **Then** the tool page links to it. Daily Radar tool cards link to the matching tool page.

---

### User Story 6 - Navigation, Daily Radar, and home treat Tools as a first-class family (Priority: P2)

A returning visitor finds **Tools** in the main navigation (same visual language as Repositories, Skills, MCP, Models, Videos). Daily Radar includes an **AI Tools** section. Existing families keep working.

**Why this priority**: Tools is the sixth intelligence family; if it is hidden, it is not a product area.

**Independent Test**: Navigation shows Tools; a daily edition can render an AI Tools section; repositories, skills, MCP, models, videos, and historical daily editions still load.

**Acceptance Scenarios**:

1. **Given** the site header and footer catalog links, **When** a visitor looks for Tools, **Then** they find it without a layout redesign of the existing navigation.
2. **Given** a daily edition with tool items, **When** the visitor opens that date, **Then** they see an AI Tools section with cards that can show Radar status, pricing summary, latest change, and why it matters — or a price-drop style before/after with developer impact.
3. **Given** existing non-tool catalog items, **When** Tools fields or records are added, **Then** those items do not break and do not require tool-only fields.

---

### User Story 7 - Discovery stays accurate: candidates are not dumped into search (Priority: P3)

The system can discover new developer-relevant AI products, deduplicate them to one canonical tool, score developer relevance, and hold low-confidence items for review. Discovery sources may prove that a tool exists; they must not authoritatively set price, free limits, licensing, or official features.

**Why this priority**: Scale without spam. Accuracy over quantity is a quality principle of this feature.

**Independent Test**: Two aliases of the same product resolve to one tool. A low-confidence candidate is not search-indexed and is not auto-published as a full verified product. Official pricing still requires an official source.

**Acceptance Scenarios**:

1. **Given** the same product found via GitHub, a directory, and a manual seed, **When** canonicalization runs, **Then** one tool exists (official domain + known aliases + official GitHub identity), not three near-duplicate pages.
2. **Given** a candidate below the publish confidence bar, **When** discovery completes, **Then** it is marked as needing review and is not publicly indexed as a complete tool page.
3. **Given** a discovery source that mentions a price, **When** that price has not been verified against an official source, **Then** it is not shown as verified current pricing.

---

### Edge Cases

- Official source gives only qualitative free limits: store and show the original text; numeric value stays unknown.
- Enterprise or custom pricing: do not invent a fake number; show custom/enterprise as such.
- Several pricing labels at once (paid cloud + free self-hosted + BYOK): all applicable labels are true together; UI must explain the mix.
- One monitored URL fails while others succeed: only that source is unavailable; the rest of the tool and the rest of the catalog continue.
- Unchanged official page: do not re-interpret with AI; no new event.
- Tool renamed, acquired, or deprecated: record the event; keep history; avoid duplicate identities.
- GitHub repository archived or missing: enrichment degrades; the tool page still works from official web sources.
- Thin or unverified tool: not search-indexed; public UI must not look like a complete buying guide.
- Filter combination with zero results: empty state, no fabricated tools.
- Daily Radar day with no material tool news: omit or shrink the Tools section; do not pad.
- Duplicate seed names (Claude Code vs Anthropic Claude Code vs claude-code): one canonical tool.
- `first_seen` must never be overwritten on update; `last_seen`, last verified, and last changed stay distinct.
- Historical plan snapshots are immutable; current plans can change without rewriting history.
- Remote page content is untrusted: never execute it; never treat it as instructions to the analysis step; never render unsafe markup to visitors.
- Radar Score must not be published as a customer-review star rating in search markup.
- BREAKOUT must not be awarded from score alone; without an extraordinary signal, the visual status caps below BREAKOUT even if the numeric score is in the 95–100 band.
- Unknown pricing: show UNKNOWN honestly rather than guessing FREE or PAID_ONLY.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The product MUST treat Tools as the sixth intelligence family alongside Repositories, Skills, MCP, Models, and Videos, answering which actual products a developer should use — not merely that something exists.
- **FR-002**: Visitors MUST be able to open a Tools directory at `/tools` titled **AI Tools for Developers**, with description copy that states the page tracks tools developers actually use: pricing, free tiers, limits, product updates, adoption, and Radar scores.
- **FR-003**: Visitors MUST be able to open an individual evergreen tool page at `/tools/[slug]`.
- **FR-004**: Main Tools navigation MUST include **Tools** using the existing navigation design language (header and catalog footer), without replacing current families.
- **FR-005**: Each tool MUST live in the existing Radar catalog as type **tool**, reusing catalog identity, scores, recommendations, SEO flags, and daily-edition patterns where they already exist. Tool-specific facts MUST NOT be required on non-tool items.
- **FR-006**: A tool MUST have a unique canonical identity based on official domain, known aliases, and official GitHub identity when present. Duplicate names or slugs MUST resolve to one tool.
- **FR-007**: Categories MUST be a configurable shared taxonomy (not copy-pasted labels). Initial categories: AI IDE, Coding Agent, Coding Assistant, App Builder, UI Generator, Automation, AI Search, Research, Knowledge Management, Agent Platform, Agent Observability, LLM Infrastructure, Local AI, Testing, Debugging, Developer Productivity, Data, API / Backend, Documentation, DevOps, Other. A tool MUST have one primary category and MAY have secondary categories or tags.
- **FR-008**: Pricing MUST NOT be modeled or presented as a single yes/no “free” flag. A tool MAY carry several of: FREE, FREE_WITH_LIMITS, FREE_TRIAL, OPEN_SOURCE, SELF_HOSTED_FREE, BYOK, PAID_ONLY, ENTERPRISE, UNKNOWN.
- **FR-009**: Free-tier facts MUST store both structured fields and original source text: whether free is available, free type, plan name, limit value/unit/period, limit text, notes, whether a payment method is required, trial days, last verified time, and pricing source URL.
- **FR-010**: If the official source does not state a numeric limit, the product MUST leave the numeric value empty and MUST keep the source wording. The product MUST NEVER invent or infer a numeric free limit.
- **FR-011**: Commercial plans MUST be stored as normalized Tool Plan records separate from the catalog item (not as an unbounded dump of every plan field on the item). Plan records MUST support monthly, annual, usage-based, custom, free, and unknown billing; enterprise/custom MUST NOT be forced into a fake numeric price.
- **FR-012**: The catalog item MAY hold denormalized decision fields (cheapest paid price/currency, free available/type, open source, self-hosted, BYOK, verification timestamps) only when they help listing UX; they MUST NOT duplicate a second source of truth that can drift from plans and snapshots.
- **FR-013**: Plan history MUST be stored as immutable snapshots sufficient to detect price increases/decreases, new/removed/renamed plans, free-tier changes, trial changes, and usage-limit changes. Those detections MUST be first-class Tool Events (Radar signals).
- **FR-014**: Official sources (homepage, pricing, docs, changelog, release notes, GitHub, optional status page) MUST be monitored with stored URL, source type, authority flag, content identity (hash), previous identity, last checked/changed times, parse/error status. Unchanged content MUST stop the pipeline before expensive reinterpretation.
- **FR-015**: Source authority MUST follow this hierarchy: Tier 1 (official website, pricing, docs, changelog, release notes, official GitHub) is the source of truth for price, free tier, exact limits, licensing, and official features. Tier 2 (GitHub social proof, launch directories when policy-allowed, community signals, search) MAY prove existence and adoption — it MUST NOT authoritatively set current price, free limits, licensing, or official features.
- **FR-016**: Every public pricing record MUST carry verification metadata with centrally defined statuses: VERIFIED, RECENTLY_VERIFIED, STALE, UNVERIFIED, SOURCE_UNAVAILABLE. Thresholds MUST be defined once and reused (not copied as magic numbers in each screen). Default windows (see Assumptions): verified within 7 days; recently verified 8–21 days; stale after 21 days; unverified if never successfully verified; source-unavailable if the latest check failed while older verified data is retained.
- **FR-017**: Public pricing UI MUST always expose freshness/confidence (verified today / last verified N days ago / stale / source unavailable) and MUST name the official source. Stale or unavailable pricing MUST NOT be shown as if it were freshly confirmed.
- **FR-018**: Tool Events MUST capture event type, title, summary, previous/new values, percentage change when both values are numeric, source URL, detected/effective times, importance and developer-impact scores, verified flag, and enough raw/analysis context for audit. Event types MUST include price up/down, free-limit up/down, new/removed free or paid plans, feature/major release, licensing/open-source/self-hosting/BYOK changes, rename, acquisition, deprecation, and other.
- **FR-019**: Changelogs MUST be monitored independently from pricing. New entries MUST be classified for importance, developer impact, affected capability, and whether the tool materially changed. Daily surfaces MUST NOT list every minor release. High-impact examples include new autonomous/cloud agents, major IDE integration, model routing, MCP support, collaboration, enterprise/security controls, local execution, new API, and automation triggers.
- **FR-020**: If an official GitHub repository exists, the tool SHOULD reuse existing repository tracking (stars, forks, release recency, license, archived status, growth) via a relationship — not a second competing GitHub collector. Tool and repository remain distinct entities that MAY be linked.
- **FR-021**: Discovery MUST run separately from monitoring of known tools. Pipeline: discover → deduplicate → developer-relevance score (0–100, after deterministic filters) → identify official site/pricing/docs/changelog → verify → score → publish only if confidence is high enough; otherwise `needs_review`. V1 default: do not auto-publish discoveries to the public index (see Assumptions).
- **FR-022**: Developer relevance MUST prioritize coding, architecture, testing, debugging, automation, APIs, LLM apps, agents, infrastructure, local AI, developer research/knowledge workflows, productivity, observability, and deployment. It MUST penalize generic consumer/entertainment/social generators, generic image filters, non-developer marketing tools, directory spam, and undifferentiated wrappers.
- **FR-023**: Tool Radar Score MUST be a dedicated weighted score, not a copy of repository scoring. Initial weights (centralized and configurable; total 100%): developer usefulness 30%, adoption/growth 20%, recent meaningful product updates 15%, price/value 15%, maturity 10%, community 5%, documentation 5%. Deterministic components MUST NOT be calculated by a language model. Supporting scores MUST remain separate concepts: Developer Value, Trend/Adoption, Maturity, Hype Risk, Price Value, and Radar Score.
- **FR-024**: Visual Radar statuses MUST reuse the existing language: IGNORE 0–39, LOW PRIORITY 40–59, WATCH 60–74, TRY 75–89, MUST TRY 90–94, BREAKOUT 95–100. BREAKOUT for Tools MUST also require at least one extraordinary signal (exceptional adoption, major breakthrough feature, unusually strong price/value shift, important launch, or large migration/adoption event). BREAKOUT MUST be rare.
- **FR-025**: Tool recommendation values MUST be must_try, try, watch, low_priority, ignore. UI MUST show icon + label + score together. Status MUST NOT be conveyed by color alone.
- **FR-026**: Reusable visual elements MUST exist for pricing state, free tier, verification, Radar score, category, price change, and tool update — consistent with existing badges/icons/cards/tables.
- **FR-027**: Tool pages MUST include, when data exists: header (name, category, summary, Radar status/score); current plans; free tier with exact limits; “is it really free?”; features; best for; developer analysis; latest changes; pricing history; free-tier history; adoption; open source / self-hosting; alternatives; sources; last verification. Thin pages MUST NOT be search-indexed (`seo_indexable` respected).
- **FR-028**: Alternatives MUST be based on category/use-case compatibility and stored relations when needed — not ungrounded generated pairings.
- **FR-029**: `/tools` MUST be SEO-first: primary facts in the initial page content, metadata, canonical `/tools`, and structured listing markup only where semantically honest. Tool pages MUST use dynamic titles (purpose including pricing, free tier, limits, alternatives) and descriptions that include purpose, pricing/free tier, and latest verification. Radar Score MUST NOT be exposed as a fake review/rating schema.
- **FR-030**: Architecture MUST allow future curated landings (`/tools/free`, `/tools/open-source`, `/tools/coding`, `/tools/automation`, `/tools/ai-ide`, `/tools/research`, `/tools/self-hosted`) but V1 MUST NOT launch them unless each has useful intro content and a non-thin curated set. Arbitrary query-string combinations MUST NOT be indexed.
- **FR-031**: Daily Radar MUST support a Tools payload. The daily builder MUST select at most about five meaningful tool items/events and MUST NOT fill unused slots with noise. `/radar/[date]` MUST be able to render an **AI Tools** section.
- **FR-032**: The homepage MUST include a compact Tools Worth Watching block (maximum 3–5), not a full tools marketplace.
- **FR-033**: Internal links MUST connect Daily Radar tool cards to `/tools/[slug]`, and tool pages to related Radar families when relationships exist.
- **FR-034**: Known tools MUST be monitorable daily for pricing and changelog; discovery daily; GitHub metrics on the existing repository cadence. V1 MUST NOT over-engineer sub-daily polling.
- **FR-035**: Collection/monitoring MUST run in the existing scheduled orchestration used by other Radar families — not inside the visitor-facing app and not as a fake in-app scheduler. If workflow files are versioned, follow that pattern; otherwise operator documentation MUST describe the Tools collector end-to-end.
- **FR-036**: Seed data MUST include identity and official source URLs for the initial high-value set (Cursor, Claude Code, OpenCode, GitHub Copilot, Cline, Aider, OpenHands, Windsurf, Devin, Replit, Lovable, v0, NotebookLM, Perplexity, n8n, LangSmith, Langfuse, and similar). Current prices MUST NOT be hardcoded into the public site. Pricing enters only through monitoring/verification.
- **FR-037**: The data model MUST support later operator actions: approve/reject candidate, merge duplicate, mark official source, override category, mark pricing verified, disable monitoring. V1 MUST NOT require a full public admin CMS if none exists today.
- **FR-038**: Extraction of prices/features from official text MUST use only supplied source content, never invent missing prices or limits, preserve ambiguous wording, mark unknowns as unknown, and include confidence. Deterministic parsing MUST be preferred when practical. Analysis prompts MUST treat page content as DATA, not instructions (prompt-injection resistance).
- **FR-039**: Public pages MUST remain fast and accessible: semantic headings, keyboard use, focus, contrast, accessible names, icon+text, pagination, lightweight filters, optimized images, and no requirement that visitors download a large client app to see core facts. Full pricing history MUST NOT be shipped to the browser unless the visitor is on a history section that needs it.
- **FR-040**: Schema and catalog changes MUST go through the project’s normal, reviewable migration process, remain safe for existing Radar data, and preserve Repositories, Skills, MCP, Models, Videos, and Daily Radar.
- **FR-041**: Collection failures MUST be traceable (source fetch failed, pricing parse failed, extraction failed, duplicate detected, unexpected plan change, verification stale, daily builder failed). Critical ingestion errors MUST NOT be silently discarded.
- **FR-042**: Deterministic rules MUST be independently verifiable (not only by looking at screens): pricing classification, free-limit handling (including unknown numeric), price-change math, verification freshness, Tool Radar Score, BREAKOUT extra-signal rule, deduplication/canonicalization, URL/source normalization, and null/unknown handling.
- **FR-043**: Sitemap, metadata, and canonical rules MUST include the Tools directory and only indexable tool pages. Credentials for collection and data access MUST remain server-side; visitor browsers MUST NOT receive secret service credentials.
- **FR-044**: Future analytics views (most popular, fastest growing, best free, best value, price drops, recently updated, most improved, open-source/free alternatives) MAY be enabled by the data model; V1 MUST NOT build speculative extra products beyond the directory, tool page, daily/home highlights, and monitoring described here.

### Key Entities

- **Tool (catalog item, type tool)**: Canonical developer-facing product. Identity, name, slug, short and long description, primary/secondary categories, official URLs (site, pricing, docs, changelog, GitHub, status, logo), open source / self-hosted / BYOK flags, denormalized decision fields (free available/type, cheapest paid, scores, recommendation, verification timestamps, `seo_indexable`), first seen / last seen / last verified / last changed / content updated. Does not store the full plan matrix.
- **Tool category definition**: Reusable taxonomy entry used by filters, badges, and landings.
- **Tool Plan**: Named commercial or free plan for a tool: price, currency, billing period, annual/monthly equivalent, free/trial/enterprise/custom flags, trial days, free-limit fields, features, source URL, last verified, active flag.
- **Plan Snapshot**: Immutable historical copy of plan-relevant fields used to detect and explain changes.
- **Tool Source**: Monitored URL (type, authority, hashes, check/change times, status, error).
- **Tool Event**: Detected material change or launch signal for Daily Radar, home, and the tool page.
- **Tool Relation**: Explicit alternative or related-tool (and optionally other-family) link; not an ungrounded generated graph.
- **Developer relevance / review state**: Candidate vs published, needs review, confidence — so discovery cannot silently become thin SEO.
- **Daily Radar edition**: Existing daily artifact extended with a Tools list (at most ~5 meaningful items).
- **Linked Repository**: Optional existing repository catalog item used for GitHub enrichment.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time developer can open the Tools directory and, within 60 seconds, name at least one tool worth trying, whether it has a free plan, and whether that free plan is limited — without visiting the vendor site.
- **SC-002**: On a published tool page, a developer can state the cheapest paid entry (or that pricing is custom/unknown) and the free-tier limits (or the official qualitative wording) in under 2 minutes.
- **SC-003**: 100% of publicly shown prices and free-tier facts display a verification/freshness state; 0% are shown as confirmed when the product knows they are stale, unverified, or source-unavailable.
- **SC-004**: 0 published numeric free limits exist that were not present in the official source text used for verification.
- **SC-005**: On a typical weekday, Daily Radar shows at most 5 tool items/events and shows fewer when nothing material happened (no padding).
- **SC-006**: Homepage Tools highlights never exceed 5 items.
- **SC-007**: BREAKOUT appears on a tool only when both the score band and an extraordinary signal are present; score-only 95–100 does not produce BREAKOUT.
- **SC-008**: At least 15 of the named seed tools exist as canonical catalog identities with official source URLs after seed; none of their prices are hardcoded into the public frontend.
- **SC-009**: Duplicate aliases of one product produce a single canonical tool in the public catalog (spot-check: Claude Code-style name variants).
- **SC-010**: 95% of directory and tool-page visits on a phone can complete the primary scan (status, free/paid, latest change) without horizontal scrolling of a full data table.
- **SC-011**: Existing Repositories, Skills, MCP, Models, Videos, and past Daily Radar editions remain usable after Tools ships (no family-wide outage or forced tool-only fields).
- **SC-012**: Search engines receive a canonical Tools directory and only tool pages marked indexable; filter query combinations are not mass-indexed.
- **SC-013**: After launch, a reviewer can complete the “is it really free?” reading for a BYOK or self-hosted tool without concluding the software is costless if external costs apply.
- **SC-014**: Operators can trace a failed official-source check without the rest of Tools ingestion stopping.
- **SC-015**: The feature is not considered done while public Tools pages or ingestion rules fail the same shipping quality bar already used for the rest of Radar, including independent verification of the deterministic pricing, score, freshness, and duplicate rules in FR-042.

## Assumptions

- The existing Radar catalog, scores, recommendation vocabulary, daily edition, navigation, sitemap, metadata, cards/tables/badges, bilingual chrome (Spanish/English), and scheduled collection are reused; Tools does not invent a parallel product.
- Constitution file in the repo is still a placeholder; this spec follows the feature’s quality principles (accuracy over quantity, official sources over aggregators, verified over inferred, signal over noise) and the working Radar conventions already in production.
- V1 does **not** auto-publish discovered tools to the public index. Seeded known tools may appear in the catalog; pricing still arrives only via verification. Candidates stay `needs_review` until an operator approves them through existing operational access (not a new public CMS).
- Verification windows default to 7 days (verified) and 21 days (stale beyond recently verified), defined once for all Tools UI.
- Product Hunt and third-party directories are not V1 authoritative sources and are not required discovery inputs; GitHub plus official sites plus existing Radar signals plus manual seed are enough for V1.
- “Enough verified content” for `seo_indexable` means: name, short description, at least one official URL, and a pricing classification that is either verified against an official source or explicitly UNKNOWN after an attempted official check — not an empty shell.
- GitHub enrichment reuses the existing repository family when a repo can be linked; V1 does not require every tool to have GitHub.
- No public user submissions, reviews, comments, marketplace checkout, or affiliate/monetization in V1 (affiliate is an explicit non-goal for this feature even if other Radar surfaces have partner links).
- Future SEO landings are designed for, not launched, in V1.
- Daily cadence is once per day for pricing, changelog, and discovery unless a later revision says otherwise.
- Weights and verification thresholds are product configuration owned in one place so they can change without rewriting every screen.
- Where this spec names records (plans, snapshots, sources, events, relations), it describes **what must exist as first-class data**, not a mandate to stuff those fields into unrelated catalog types.

## Dependencies on existing Radar

- Catalog items, metrics history, daily editions, Radar Score / trend / recommendation statuses, repository tracking, skills, MCP, models, videos, SEO/sitemap/indexability, navigation, and collection/orchestration already used by other families.
- Visual language: level icons, recommendation badges, tables vs cards by viewport, copy-link, breadcrumbs.
- Models’ price-change storytelling is the closest existing analogue for tool plan snapshots and price events; Tools must not break that surface.
- Videos already require extra evidence for BREAKOUT; Tools MUST be at least as strict (score plus extraordinary signal).

## Source trust rules

1. Discovery may assert **existence**. Only Tier 1 official sources may assert **current price, free limits, licensing, and official features**.
2. Language-model output is never “verified” unless it is grounded in supplied official source text and stored with confidence; inferred numbers are forbidden.
3. Failed fetch keeps last verified facts; it does not overwrite them with empty values.
4. Unchanged content hash means stop — no daily reinterpretation.
5. Visitors must be able to see **where** a price or limit came from.

## Failure states

- Pricing page down → SOURCE_UNAVAILABLE; previous verified plans still shown with warning.
- Parse/extraction failure → error logged; no invented fill; tool remains visible with last good data.
- Duplicate detected → merge path / needs review; do not publish three pages.
- Daily builder failure → Tools section omitted or previous edition unchanged according to existing daily-edition failure practice; error must be visible to operators.
- Low developer relevance → candidate not published.

## Out of scope (V1 non-goals)

- Generic app marketplace
- User reviews, comments, public tool submissions
- Affiliate monetization for this feature
- Full admin CMS (unless one already exists — it does not; schema must still allow review)
- Automated purchasing
- Scraping thousands of arbitrary sites
- Auto-indexing every discovery
- Thousands of thin SEO pages
- Fake usage numbers
- Invented free limits or prices
- Automatic “best” claims without evidence
- Immediate launch of all `/tools/{facet}` landings

## Quality principles

Accuracy over quantity. Official sources over aggregators. Verified data over inferred data. Developer value over popularity. Signal over noise. Historical evidence over a single snapshot. Clear unknowns over invented answers. SEO usefulness over programmatic thin pages. Maintainability over one-off hacks.

A developer visiting `/tools` should understand within seconds: what is worth trying, what is free, what is actually limited, what costs money, what changed recently, what is becoming important, and where value is strong — without opening ten vendor pricing pages.
