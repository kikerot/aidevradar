# Feature Specification: Redesign AI Development Radar Home

**Feature Branch**: `[004-home-redesign]`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "Redesign the existing AI Development Radar homepage to make it substantially easier to scan, reduce navigation overload, and prioritize the few signals that deserve a developer's attention today. This is a redesign of the EXISTING application. Do not rebuild the product, replace the data architecture, or create duplicate Radar systems."

## Current Product Baseline

This feature redesigns the **existing** public homepage and **primary site navigation**. The following facts come from the live application, not from prior specs.

### What the homepage does today

A developer landing on the home sees, in this order: a large marketing-style heading; an optional Breakout spotlight; a mixed ranking of about ten items; three videos; six “new today” count tiles; up to five Tools cards; repository, skill, and model tables of about eight rows each; up to five model token-price drops; a list of Daily Radar editorial recommendations; and a FAQ.

The page already loads its rankings, videos, tools, counts, price drops, and Daily Radar edition on the server and refreshes about once per hour. Search engines receive page metadata, structured list markup, and FAQ markup. There is exactly one page-level heading.

### What navigation does today

Desktop navigation exposes ten independent destinations: Radar, Trending, New, Repositories, Skills, MCP, Models, Tools, Videos, Price Drops. There is **no active-route indicator**. Below typical tablet width, those links disappear and **there is no drawer or menu** — only the logo and language control remain. Search appears only on large desktop widths and submits to Trending.

Language remains a compact ES / EN control. The product chrome is **dark-only**.

### Existing signals this redesign must consume (not reinvent)

| Signal | Current source of truth | Current home treatment |
|--------|-------------------------|------------------------|
| Mixed Radar ranking | Public catalog ordered by Radar Score (indexable items; videos excluded from this mixed list) | Table of ~10 rows |
| Breakout | Existing Breakout rule (Radar Score 95–100 plus current Breakout checks) | Optional large card if one appears in the mixed ranking |
| Editorial recommendation | Daily Radar “try this week” list | List near the bottom, equal-weight cards, not a single dominant pick |
| Featured videos | Existing home video ranking (breakout, best explanation, trending, recent) | Three cards; thumbnail + outbound YouTube link; no embedded player |
| Tools | Featured tool signals, falling back to highest Radar Score among published tools | Up to five cards |
| Repositories / Skills / Models | Catalog filtered by type, ordered by Radar Score | Tables of ~8 rows; no MCP block on home |
| Price drops | Today’s **model token-price** drops only | Up to five cards; empty copy if none |
| Tool plan price drops | Verified tool price-decrease events and Daily Radar tool price-drop items (previous and current numeric prices when known) | **Not** used on the current homepage |
| Daily Radar edition | Latest published daily edition (date, summary, editorial list) | Editorial list only; no prominent “open today’s edition” action |
| Radar status system | Ignore 0–39, Low priority 40–59, Watch 60–74, Try 75–89, Must try 90–94, Breakout 95–100; icon + score + label | Reused in tables and Breakout |

### Design direction

A visual reference exists for information hierarchy and tone (developer-console density in the spirit of Linear, GitHub, and Vercel). It is **direction, not a pixel contract**. Named products in that reference are examples only. The live ranking of a given day must drive every spotlight. Adapt to the existing dark identity (ink background, signal/beam accents, Geist typography, existing Radar icons and badges).

## Clarifications

### Session 2026-08-25

- Q: When today’s Daily Radar has an editorial recommendation list, and when that list is empty, which item should appear as Editor’s Pick? → A: First item in the existing Daily Radar editorial list. If the list is empty, omit Editor’s Pick. No ranking fallback and no new data field.
- Q: Which three elements should sit in that one full-width block? → A: Full-width row: Biggest Price Drop, Editor’s Pick, Breakout. Video of the Day stays a separate featured block. Missing cards are omitted; remaining cards share the row.
- Q: Which verified price drops may appear as Biggest Price Drop on the homepage? → A: Model token-price drops and tool plan price decreases; pick the largest verified percentage.
- Q: How recent must a verified price drop be to qualify as Biggest Price Drop on the homepage? → A: Same calendar day as the latest Daily Radar edition, for both models and tools.
- Q: Should the homepage keep the existing FAQ block after this redesign? → A: Keep a compact FAQ below the intelligence blocks and Daily Radar CTA, for existing Q&A and SEO.

## Personas

### Working developer (morning scan)

Opens the site to answer “what deserves my attention today?” in a few seconds, then either watches one video, opens one recommended item, or leaves to a category page.

### Returning developer (known destinations)

Already knows they want Tools, Models, Videos, or a category such as Repositories. They need those destinations without hunting through a crowded bar.

### Search / discovery visitor

Arrives from search or a shared link. They must still understand that this is a developer-focused intelligence product, not a news blog, and they must be able to reach the full Daily Radar and category pages.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Understand what matters today in one short scan (Priority: P1)

A developer opens the homepage and, without scrolling through dozens of equal cards, sees today’s compact context, the Video of the Day as its own featured visual, and a full-width row of up to three high-impact cards (Biggest Price Drop, Editor’s Pick, Breakout) when those signals exist. They immediately know what the editor recommends, what is worth watching, and whether anything exceptional happened.

**Why this priority**: This is the product promise of the redesign: filter noise rather than accumulate it.

**Independent Test**: With a realistic daily edition and catalog, a tester can name the Editor’s Pick, the featured video, and whether a Breakout and a verified price drop are present, after a 5–10 second scan of the first screen (desktop) or the first stacked blocks (mobile).

**Acceptance Scenarios**:

1. **Given** a published Daily Radar edition with at least one editorial recommendation, **When** a visitor opens the homepage, **Then** a compact context header shows the edition date and a short intelligence-product statement (not a large marketing hero), and Editor’s Pick appears in the full-width high-impact row as the visually strongest of those cards.
2. **Given** at least one high-signal public video from the existing home video ranking, **When** the visitor views the first screen on desktop, **Then** Video of the Day is a separate featured block (compact context + video, not a third card in the high-impact row); **Given** a narrow viewport, **Then** context and video stack, then the high-impact cards stack.
3. **Given** no editorial recommendation in the latest Daily Radar edition, **When** the homepage renders, **Then** Editor’s Pick is omitted from the high-impact row (no empty “pick” card, no ranking fallback, no hard-coded product); remaining Price Drop and/or Breakout cards share the row.
4. **Given** no high-signal video, **When** the homepage renders, **Then** Video of the Day is omitted; the high-impact row still works; the visitor can still reach the Videos section from navigation.
5. **Given** the first screen, **When** the visitor looks for calls to action, **Then** they can open the Editor’s Pick analysis, watch the video on YouTube, view all videos, and reach today’s full Daily Radar — without a “How it works” marketing page that does not exist in the product.

---

### User Story 2 - Reach every destination without a crowded bar (Priority: P1)

A developer uses primary navigation that fits a common laptop width. Radar is the home. Trending groups Trending, New, and Price Drops. Ecosystem groups Repositories, Skills, and MCP. Tools, Models, and Videos remain direct. Search and ES/EN remain available. On tablet and phone, a real menu replaces a squeezed horizontal list.

**Why this priority**: The current ten-link bar is the stated overload; grouping is the agreed information architecture.

**Independent Test**: On a laptop-width desktop, a tester sees approximately six top-level items plus search and language, can open both dropdowns with pointer and keyboard, and can reach every former top-level destination. On a phone, they can open a menu/drawer and reach the same destinations.

**Acceptance Scenarios**:

1. **Given** a desktop viewport wide enough for the compact bar, **When** the visitor views the header, **Then** top-level items are Radar, Trending (menu), Ecosystem (menu), Tools, Models, Videos — not ten sibling category links.
2. **Given** the Trending menu, **When** it is opened, **Then** it contains Trending, New, and Price Drops, each linking to the existing pages for those destinations.
3. **Given** the Ecosystem menu, **When** it is opened, **Then** it contains Repositories, Skills, and MCP, each linking to the existing pages for those destinations.
4. **Given** the current route is `/`, **When** the visitor looks at navigation, **Then** Radar is the active item. **Given** the visitor is on Trending, New, or Price Drops, **Then** the Trending group appears active. **Given** Repositories, Skills, or MCP, **Then** the Ecosystem group appears active. Direct items highlight on their own routes.
5. **Given** a tablet or phone viewport, **When** the visitor needs navigation, **Then** they use a menu or drawer that contains the same information architecture; the product does not hide all category links and leave only the logo.
6. **Given** desktop, **When** the visitor uses a keyboard, **Then** they can open, move through, and close dropdowns, see focus, and activate a destination without a pointer.
7. **Given** search, **When** the visitor uses it, **Then** global search remains in the header (highly visible on desktop, available inside the mobile menu), still submits to the existing Trending search behavior, and does not become visually louder than primary navigation.
8. **Given** ES/EN, **When** the visitor switches language, **Then** the control remains compact and secondary to navigation.

---

### User Story 3 - Scan ranked intelligence without a second analytics dashboard (Priority: P1)

After the spotlights, the developer sees only the five strongest mixed Radar items, the three most recommended Tools, and compact top-five lists for Repositories, Skills, and Models. Every block links to its full section. MCP is reachable from Ecosystem and may still appear inside mixed Radar, Editor’s Pick, Breakout, or Daily Radar — not as a required home Top 5.

**Why this priority**: Compact ranked lists are how the homepage stops competing with category pages.

**Independent Test**: A tester counts at most five mixed Radar rows, three Tools, five repositories, five skills, and five models, and can jump to each full section from that block.

**Acceptance Scenarios**:

1. **Given** catalog items with Radar Scores, **When** the visitor opens “Top 5 by Radar Score”, **Then** they see exactly the five strongest mixed catalog items (existing mixed ranking: tools, repositories, skills, MCP, models; videos stay in the featured-video slot rather than duplicating that ranking). Columns stay compact: rank, item, type, Radar (icon + score + status), and status/change — not a wide secondary-metrics table.
2. **Given** published tools, **When** the visitor opens Top AI Tools, **Then** they see exactly three tools as compact ranked rows/cards (not a directory table), including rank, name, category when known, Radar Score and recommendation, and pricing state when known.
3. **Given** repositories, skills, and models, **When** the visitor reaches the secondary grid, **Then** each list shows at most five rows with only high-value existing metrics (repositories: stars and growth when known; skills: installs and growth when known; models: provider and a useful price field when known) plus Radar Score, and a “View all” link.
4. **Given** a desktop width that can hold three columns, **When** the visitor views that grid, **Then** Repositories, Skills, and Models sit as a compact three-column block. **Given** narrower viewports, **Then** the lists stack; mobile does not rely on a wide horizontally scrolling table as the primary way to read them.
5. **Given** MCP servers in the product, **When** the visitor is on the homepage, **Then** there is no dedicated MCP Top 5 block; MCP remains reachable from Ecosystem → MCP and may still appear in mixed Top 5, Editor’s Pick, Breakout, or Daily Radar.

---

### User Story 4 - Trust exceptional signals only when they are real (Priority: P1)

The developer sees a Breakout card only when a genuine Breakout exists, and a Biggest Price Drop card only when a verified previous-to-current price drop exists for a tool plan or a model. Missing signals are omitted from the full-width high-impact row; remaining cards share that row. No fabricated card fills a slot.

**Why this priority**: Trust is the product; fake fills would contradict the intelligence positioning.

**Independent Test**: In a fixture with no Breakout and no same-day verified drop, those cards are absent. In a fixture with one same-day verified tool plan drop and one same-day model token drop, only the larger verified percentage drop is shown, with previous and current prices.

**Acceptance Scenarios**:

1. **Given** at least one catalog item that meets the **existing** Breakout definition, **When** the homepage renders, **Then** exactly one Breakout spotlight appears (name, type, Radar Score, BREAKOUT status, short why, link to analysis), visually secondary to Editor’s Pick and Video of the Day but more emphatic than ranked lists.
2. **Given** no item meets the existing Breakout definition, **When** the homepage renders, **Then** no Breakout card is shown and none is invented.
3. **Given** one or more **verified same-day** price drops (complete previous and current numeric prices) among model token prices and tool plan price-decrease events, **When** the homepage renders, **Then** exactly one Biggest Price Drop card shows the item, previous price, current price, percentage drop, affected plan or price dimension when known, effective date when known, and a details link.
4. **Given** a price movement without both previous and current numeric prices, **When** the homepage chooses a spotlight, **Then** that movement is not used to invent a drop.
5. **Given** no verified same-day drop (including when older verified drops exist), **When** the homepage renders, **Then** the Biggest Price Drop card is omitted, not padded with a weaker or older change.

---

### User Story 5 - Keep intelligence, language, and search quality while the surface changes (Priority: P2)

A search engine or returning visitor still receives a semantically valid homepage: one meaningful `h1`, section headings, existing metadata intent, structured data for the visible rankings and FAQ, and Spanish/English chrome. Primary content is present without a client-only loading gate. YouTube is not embedded on first load.

**Why this priority**: The homepage is public and SEO-relevant; a prettier page that drops meaning would fail the feature.

**Independent Test**: View source / outline of the homepage still has one `h1`, section headings for each major block that is present, crawlable copy that states this is a developer intelligence product, and no YouTube iframe on initial HTML. Switching ES/EN still localizes chrome.

**Acceptance Scenarios**:

1. **Given** the homepage, **When** a crawler reads the document outline, **Then** there is exactly one meaningful `h1`, and visible sections use semantic headings.
2. **Given** ranked items on the page, **When** structured data is emitted, **Then** it still describes the visible intelligence lists without inventing entities.
3. **Given** the existing FAQ answers that explain the product, **When** the homepage is redesigned, **Then** a compact FAQ remains after the intelligence blocks (not competing with spotlights) so existing semantic Q&A is not discarded.
4. **Given** Spanish or English chrome, **When** the visitor uses the language control, **Then** navigation groups, section titles, empty states, and actions are localized.
5. **Given** Video of the Day, **When** the page first loads, **Then** the official thumbnail is shown with useful alternative text derived from the video title; the visitor leaves to YouTube to play; no player is embedded on initial load.

---

### Edge Cases

- Latest Daily Radar edition is missing or has an empty editorial list: omit Editor’s Pick; do not promote a ranked item as if it were editorial.
- Home video ranking returns nothing that meets public video quality rules: omit Video of the Day; keep Videos in navigation.
- Breakout exists but is also in Top 5: both may show; do not hide the ranked row.
- Several Breakouts exist: show exactly one (the strongest by existing Breakout / Radar Score ordering already used to pick today’s Breakout).
- Several verified drops exist: show exactly one (largest verified percentage drop among **same-day** model token drops and tool plan drops). Model token prices and tool subscription prices are not converted into a fake common currency; percentage of a complete previous→current pair is the comparison. Drops from earlier days are ineligible for this card.
- A category list has fewer than the maximum (for example two tools): show what exists; do not duplicate rows to fill the quota.
- A category has items but none are meaningful for a **spotlight** (no Breakout, no verified drop, no Editor’s Pick): omit those cards; if the high-impact row would have zero cards, omit the row; still show ranked lists if catalog data exists.
- Editor’s Pick is a video that is also Video of the Day: both may appear (pick in the high-impact row, video in the featured visual); do not hide one solely because of the overlap.
- Catalog / data fetch fails: the page still renders chrome, honest empty states, and navigation; it does not crash or show placeholder fake entities.
- Item lacks a slug or analysis URL: still display the name; do not create a dead card that pretends to link.
- Mixed Top 5 would include a video if catalog rules changed: this redesign does **not** change catalog membership; videos remain represented by Video of the Day, not by altering ranking rules.
- Dropdown open while resizing from desktop to mobile: the mobile menu must still be operable; no inaccessible leftover overlay.
- Search on mobile: available from the menu; must not require a desktop-only field.
- Language control must not be trapped behind the mobile menu in a way that prevents switching locale.

## Requirements *(mandatory)*

### Functional Requirements

#### Scope and philosophy

- **FR-001**: The product MUST redesign the existing homepage and primary navigation only. Category pages, Daily Radar internals, scoring formulas, data sources, workflows, and global search behavior remain as they are unless a current home-consumption bug blocks display.
- **FR-002**: The homepage MUST answer “what deserves my attention today?” as a curated executive layer. Detailed exploration MUST remain on the existing destinations: Trending, New, Price Drops, Repositories, Skills, MCP, Models, Tools, Videos, and Daily Radar by date.
- **FR-003**: The homepage MUST filter information rather than accumulate it. Large visual cards are reserved for Editor’s Pick, Video of the Day, Breakout, and Biggest Price Drop. All other home blocks MUST use compact tables, ranked rows, or small data cards.
- **FR-004**: The homepage MUST NOT hard-code production entity names. Every spotlight and row MUST come from the live ranking or editorial data of that day.
- **FR-005**: The visual language MUST stay a serious, technical, dark, developer-first intelligence surface. Accents communicate status, not decoration. The page MUST NOT resemble a generic SaaS dashboard, news portal, blog home, crypto dashboard, or marketing landing page.

#### Navigation information architecture

- **FR-006**: Desktop primary navigation MUST present: Radar (home), Trending (dropdown), Ecosystem (dropdown), Tools, Models, Videos, plus search and the ES/EN control.
- **FR-007**: The Trending dropdown MUST contain Trending, New, and Price Drops, linking to the existing routes for those pages.
- **FR-008**: The Ecosystem dropdown MUST contain Repositories, Skills, and MCP, linking to the existing routes for those pages.
- **FR-009**: Radar as a top-level item MUST take the visitor to the homepage. The existing Daily Radar archive and dated editions remain reachable (homepage CTA and footer / existing Radar routes). Navigation MUST NOT delete those destinations.
- **FR-010**: Desktop navigation MUST fit common laptop widths by grouping, not by shrinking type to an unreadable size.
- **FR-011**: The current route MUST be visible (Radar on home; group active on grouped routes; direct item active on its route).
- **FR-012**: Tablet and mobile MUST use a menu or drawer that exposes the same architecture. The product MUST NOT rely on hiding all primary links below a breakpoint.
- **FR-013**: Dropdowns and the mobile menu MUST be keyboard operable, have visible focus, and expose appropriate menu semantics so assistive technology can distinguish a simple link from a menu.
- **FR-014**: Global search MUST remain in the header, visually secondary to navigation, with a developer-oriented placeholder, and MUST keep the existing submit destination and behavior.
- **FR-015**: The ES/EN control MUST remain available and compact so it does not compete with primary navigation.

#### Homepage hierarchy

- **FR-016**: Content order MUST follow this hierarchy, adapting the grid to the viewport: (1) compact today’s context plus Video of the Day as a separate featured visual, (2) one full-width high-impact row of up to three cards in this order when present — Biggest Price Drop, Editor’s Pick, Breakout — (3) Top 5 by Radar Score, (4) Top 3 AI Tools, (5) Top Repositories / Top Skills / Top Models, (6) full Daily Radar call to action, (7) a compact FAQ that does not compete with spotlights. The FAQ MUST reuse the existing homepage Q&A intent (localized), remain below intelligence content, and keep structured Q&A for search.
- **FR-017**: Today’s context MUST be small: date of the current intelligence (latest Daily Radar date when available), product identity, and a short line that this is the signals that matter for developers today. It MUST NOT be a large generic marketing hero with oversized type or dual promotional buttons.
- **FR-018**: Visual priority MUST match tiers: Tier 1 Video of the Day (separate featured visual) and the high-impact row, with Editor’s Pick the strongest card inside that row; Tier 2 Top 5 Radar; Tier 3 Top 3 Tools; Tier 4 repository / skill / model lists. Biggest Price Drop and Breakout MUST NOT outsize Editor’s Pick. Ranked lists MUST stay visually quieter than the high-impact row.
- **FR-044**: The high-impact row MUST be a single full-width block. Desktop shows the present cards in one row sharing the content width (one, two, or three cards). It MUST NOT invent placeholder cards. If no Price Drop, Editor’s Pick, or Breakout exists, the entire row is omitted. On tablet/mobile the present cards MUST stack; they MUST NOT depend on horizontal scrolling. Video of the Day MUST NOT occupy a slot in this row.

#### Hard content limits

- **FR-019**: The homepage MUST show at most: 1 Editor’s Pick, 1 Video of the Day, 0 or 1 Breakout, 0 or 1 Biggest Price Drop, 5 mixed Radar Score items, 3 AI Tools, 5 repositories, 5 skills, 5 models.
- **FR-020**: MCP MUST NOT require a dedicated Top 5 homepage block.

#### Editor’s Pick

- **FR-021**: Editor’s Pick MUST be the visually strongest card in the high-impact row (extra emphasis, hierarchy, or surface versus Price Drop and Breakout), not an equal-weight item in a long list and not a two-column pair with the video.
- **FR-022**: Editor’s Pick MUST be the first item of the existing Daily Radar editorial recommendation list (the “try this week / editor selection” payload already published with the latest daily edition). The product MUST NOT add a separate primary-pick field for this feature.
- **FR-023**: Editor’s Pick MAY be a Tool, Repository, Skill, MCP, Model, or Video. It MUST show type, name, short explanation, why the editor selected it (editorial reason when present, otherwise the item’s existing “why it matters” / summary — never invented copy), Radar Score when known, recommendation status using the existing icon + label system, one relevant primary metric when known, and a link to detailed analysis when a destination exists.
- **FR-024**: If the latest edition is missing or its editorial list is empty, the homepage MUST omit Editor’s Pick. It MUST NOT fall back to the highest Radar Score item, MUST NOT show a placeholder pick card, and MUST NOT invent copy or a hard-coded entity.

#### Video of the Day

- **FR-025**: Video of the Day MUST show exactly one video selected as the first result of the existing public home video ranking (breakout preferred, then best explanation, then trending, then recent — the ranking already used on home, limited to one).
- **FR-026**: The video block MUST include: official thumbnail, play affordance, title, channel, publication date/time, duration when known, Radar / YouTube impact status when known, short why-it-matters when known, direct YouTube link, and a “View all videos” link to the existing Videos page.
- **FR-027**: The page MUST NOT embed a YouTube iframe on initial load.

#### Breakout and Biggest Price Drop

- **FR-028**: Breakout spotlight MUST use the existing Breakout definition and visual state. This feature MUST NOT change Breakout thresholds or scoring.
- **FR-029**: At most one Breakout spotlight MUST appear, and only when a genuine Breakout exists in the current catalog.
- **FR-030**: Biggest Price Drop MUST consider both (a) model token-price drops that include previous and current numeric prices and (b) tool plan price-decrease events that include previous and current numeric prices. Eligible drops MUST fall on the **same calendar day as the latest Daily Radar edition** (the product’s intelligence day, not the visitor’s local clock). If no Daily Radar edition exists, use the same product calendar day already used for model price drops. It MUST show the single largest **verified** percentage drop from that combined same-day set. The spotlight MUST show previous price, current price, percentage, affected plan or price dimension when known, effective date when known, and a details link. Model token prices and tool subscription prices MUST NOT be converted into a fake common currency. Older verified drops MUST NOT fill the card.
- **FR-031**: Biggest Price Drop MUST NOT be visually larger than Editor’s Pick.
- **FR-032**: Incomplete price history MUST NOT be used to fabricate a drop.

#### Ranked sections and links

- **FR-033**: Top 5 by Radar Score MUST reuse the existing mixed catalog ordering by Radar Score and the existing Radar icon / score / semantic status system. Status MUST never be color-only.
- **FR-034**: Top AI Tools MUST show the three most recommended published tools using existing tool recommendation ordering (featured/breakout/must-try signals already used for home tools, then Radar Score fallback), as compact ranked rows, including pricing state when known.
- **FR-035**: Top Repositories, Top Skills, and Top Models MUST each show at most five items using existing type-specific catalog orderings and only metrics the catalog already provides.
- **FR-036**: Every summary section that is present MUST provide a working deeper link (View all Videos, View full Radar / today’s edition, View all Tools, View all Repositories, View all Skills, View all Models). Dead cards are not allowed.
- **FR-037**: The full-Radar call to action MUST send the visitor to the latest Daily Radar edition when one exists, otherwise to the existing Radar archive.

#### Empty states, reuse, accessibility, SEO, performance

- **FR-038**: Missing high-impact cards MUST be omitted so remaining cards share the row. Video of the Day MUST be omitted when no high-signal video exists. The layout MUST remain coherent. The product MUST NOT show empty placeholder spotlight cards.
- **FR-039**: The redesign MUST reuse the existing Radar Score, recommendation/status, trend, table, badge, video thumbnail, and price-change presentation patterns rather than inventing a second visual system for home only.
- **FR-040**: The homepage MUST remain a server-rendered public page: primary information MUST be present without a client-only data fetch as a precondition to first meaningful content. Existing refresh cadence for home intelligence MUST be preserved.
- **FR-041**: Existing homepage SEO intent MUST be preserved: indexable developer-intelligence positioning, one `h1`, semantic section headings, and structured data consistent with visible content. Semantic quality MUST NOT be reduced to make the layout cleaner.
- **FR-042**: Video thumbnails MUST have useful alternative text. Ranked tables/lists MUST remain understandable without relying on color or on a single undifferentiated blob of text.
- **FR-043**: Footer MAY keep a complete destination map so grouped header navigation does not orphan New, Price Drops, MCP, Rising, or legal pages. This feature does not require a footer visual redesign.

### Key Entities

- **Homepage executive layer**: The curated subset of today’s intelligence shown on `/`. Not a new catalog; a presentation of existing entities with strict caps.
- **High-impact spotlight row**: One full-width homepage block with up to three cards — Biggest Price Drop, Editor’s Pick, Breakout — present cards only. Not a new data source.
- **Editor’s Pick**: The single editorial recommendation taken from the latest Daily Radar editorial list. Distinct from “highest Radar Score.”
- **Video of the Day**: The single public video chosen from the existing home video ranking. Separate from the high-impact row.
- **Radar Breakout**: An entity that already qualifies under the current Breakout rule (exceptional Radar Score / Breakout checks). Optional on home.
- **Biggest Price Drop**: The single verified previous→current price decrease with the largest percentage among eligible **same-day** model token drops and tool plan drops. Optional on home.
- **Mixed Radar ranking item**: A catalog entity (tool, repository, skill, MCP, model) ordered by Radar Score for the Top 5 table.
- **Navigation group**: A labeled menu (Trending, Ecosystem) that contains existing destinations without creating new pages.
- **Radar status**: Existing six-band recommendation (Ignore through Breakout) always shown as icon + score + label.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a common laptop-width desktop, a visitor can identify the Editor’s Pick and the Video of the Day within 10 seconds without opening another page.
- **SC-002**: Top-level header destinations (excluding search and language) are reduced from 10 independent links to 6 items, two of which are grouped menus, and every former destination remains reachable in at most two activations (open group → choose item, or open mobile menu → choose item).
- **SC-003**: 100% of homepage spotlights that appear are backed by live editorial, catalog, video, or verified price data; zero homepage modules display hard-coded production entity names.
- **SC-004**: In a content fixture with no Breakout and no verified price drop, those two cards are absent from the high-impact row; in a fixture with both, each appears at most once; the row never shows empty placeholder cards.
- **SC-005**: Visible ranked counts never exceed the caps: 5 mixed Radar rows, 3 tools, 5 repositories, 5 skills, 5 models, 1 video, 1 Editor’s Pick.
- **SC-006**: On a phone-sized viewport, a visitor can open navigation and reach Tools, MCP, and Price Drops without using the footer, and can read ranked sections without depending on a wide horizontal table as the only reading mode.
- **SC-007**: Keyboard-only users can open and close both desktop dropdowns and the mobile menu, and can activate each grouped destination.
- **SC-008**: After the redesign, the homepage still exposes exactly one meaningful `h1`, remaining section headings, and crawlable copy that states the product is a developer-focused AI intelligence radar — not a blog or generic dashboard.
- **SC-009**: First meaningful homepage content does not require the visitor to wait on a client-only intelligence fetch; Video of the Day does not inject a third-party player before the visitor chooses to leave for YouTube.
- **SC-010**: Existing Daily Radar, category pages, scoring, and search submit behavior remain usable and compatible: a visitor can still open today’s full edition, Trending search, and each category from the new home/nav.

## Assumptions

- The latest Daily Radar “try this week / editor selection” list is the editorial system of record. Editor’s Pick is always that list’s first item. There is no separate primary-pick field. An empty or missing list means the Editor’s Pick card is omitted from the high-impact row.
- Desktop first screen: compact today’s context plus Video of the Day as a separate featured visual, then the full-width high-impact row (Biggest Price Drop, Editor’s Pick, Breakout). Video is never a fourth equal card in that row.
- Mixed Top 5 continues to exclude videos, matching the current mixed catalog. Video attention is the Video of the Day slot.
- Top 3 Tools continue to prefer the existing featured-tool signals (breakout, must-try, recent material change), then highest Radar Score among published tools — not a new scoring model.
- Biggest Price Drop is the largest verified **percentage** drop across **same-day** model token-price decreases and tool plan price decreases (same calendar day as the latest Daily Radar edition). It does not invent a normalized dollar impact across $/month vs $/million tokens. Incomplete pairs (missing previous or current price) are ineligible. Older drops do not fill the card.
- Breakout selection stays the current rule; home only changes whether and how one Breakout is presented.
- Radar in the header means the homepage. “View full Radar” means the latest dated Daily Radar edition. `/radar` archive remains.
- FAQ stays, compacted and below intelligence content and the Daily Radar CTA, because it already carries product explanation and structured Q&A. It is not a spotlight and MUST NOT match Editor’s Pick / video / high-impact-row visual weight.
- The six “new today” count tiles leave the homepage; New remains available under Trending.
- Footer keeps a full link map; this feature does not redesign legal, auth, or category pages.
- Dark-only chrome remains; no light-mode project is in scope.
- Search continues to submit to Trending with the existing query parameter; this feature does not rebuild search quality.
- Visual reference is directional. Existing brand tokens, Radar level icons, and badge components win over mockup colors when they conflict.
- Spanish labels for groups: “Tendencias” and “Ecosistema” (EN: “Trending”, “Ecosystem”).
- Constitution file in the repo is still a placeholder; this spec follows the feature request and the live product.

## Non-Goals

- Redesigning Tools, Models, Videos, Repositories, Skills, MCP, Price Drops, or Daily Radar **pages** beyond links from home/nav.
- Redesigning the database, adding sources, adding a CMS, or adding scoring systems.
- Changing Radar Score, repository trend score, tool score, YouTube impact score, model scoring, or Breakout thresholds.
- Changing n8n workflows.
- Rebuilding global search.
- Embedding YouTube on load, decorative animation, glassmorphism, neon, or a marketing “How it works” page that does not exist.
- Adding a required MCP Top 5 on home.
- Filling empty editorial or price-drop slots with invented or weak items.
- Creating duplicate Radar systems or a second design system used only on home.

## Data Dependencies

Home must **read** (not redefine):

- Latest Daily Radar edition: date, editorial recommendation list, enough identity to link the dated edition.
- Mixed indexable catalog by Radar Score (existing exclusion of videos from that mix).
- Type-filtered catalog lists for repositories, skills, and models.
- Published tools with featured-signal ordering and pricing labels already used on home/tools.
- Public home video ranking and official thumbnails.
- Existing Breakout classification on catalog items.
- Verified **same-day** model token-price decreases and verified **same-day** tool plan price decreases with previous/current numeric prices.
- Existing localization strings (extend with group labels and new section copy; do not fork a second language system).
- Existing SEO metadata helpers and structured-data patterns for lists and FAQ.

Home must **not** write new intelligence, recompute scores, or persist a new editorial store as part of this feature.

## Responsive Behavior

- **Desktop**: Compact today’s context plus Video of the Day as a separate featured visual; then one full-width high-impact row (Biggest Price Drop, Editor’s Pick, Breakout — present cards share the row); Top 5 as a compact table; Tools as three ranked rows; repositories/skills/models as a three-column grid; dropdown navigation.
- **Tablet**: Context and video stack or tighten; high-impact cards reflow toward two columns then one; ranked lists may become stacked ranked rows; grouped navigation remains usable (dropdowns or the same drawer used on mobile if the bar no longer fits).
- **Mobile**: Stack context, video, then each high-impact card; convert compact tables into readable ranked cards/rows; menu/drawer for IA; search inside that chrome; no massive horizontal scrolling as the default reading mode.

## Accessibility Requirements

- Menus: keyboard open/close, focus trap or consistent tab order, Escape closes, visible focus, semantics that convey “menu with items” rather than a row of always-visible links that are merely hidden with CSS on desktop.
- Radar status: icon + numeric score + text label everywhere a recommendation is shown.
- Video thumbnail: alternative text from the video title; play control name includes the title.
- Tables/lists: headers or rank/name structure that makes sense when linearized.
- Language group remains labeled.
- Mobile menu: open/closed state announced; background content inert while open.

## Recommended composition (presentation, not a new product)

The homepage body MUST be composed of distinct section presentations (context + Video of the Day, full-width high-impact row of Price Drop / Editor’s Pick / Breakout, compact Top 5, compact Top Tools, compact category rankings, Daily Radar CTA, compact FAQ) rather than a single undifferentiated page of mixed tables. Reuse existing Radar Score, badges, ranked-row, and video-thumbnail presentations. Do not introduce a parallel design system.
