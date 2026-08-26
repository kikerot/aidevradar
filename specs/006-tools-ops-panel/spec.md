# Feature Specification: Tools Ops Panel

**Feature Branch**: `[006-tools-ops-panel]`

**Created**: 2026-08-26

**Status**: Draft

**Input**: User description: "Planifiquemos como podemos realizar el scrape perfecto o tener un pequeño panel de control para introducir las url de las herramientas que poseen los precios asi tembien poder ampliar la seleccion y pode categorizar las herramientas por uso"

## Clarifications

### Session 2026-08-26

- Q: Who is allowed to open the Tools ops panel and change catalog data? → A: Only allowlisted operator accounts (not every signed-in user).
- Q: Can an operator publish a tool to the public directory before pricing has been successfully verified from the official URL? → A: Yes — publish anytime; public page shows unverified/unknown pricing until verification succeeds (no invented numbers).
- Q: After an operator saves or corrects a pricing URL, when should monitoring try that URL? → A: Next scheduled run, plus optional per-tool “check now” from the panel.
- Q: If the operator tries to create a new tool that matches an existing one (same name or official domain), what should the panel do? → A: Hard-block create; open/edit the existing tool instead.
- Q: If the operator pastes a third-party aggregator page (not the vendor’s official pricing URL) as the pricing source, what should the panel do? → A: Allow save with a warning; never verify prices from that aggregator text.

## Personas

### Radar operator (primary)
A trusted maintainer on an **allowlisted operator account** who expands the Tools catalog, pastes official pricing URLs, assigns use categories, and checks that monitoring can verify prices without inventing facts. Signed-in visitors who are not on the allowlist are not operators.

### Developer visitor (beneficiary)
A working developer who browses the public Tools directory and filters by use. They never see the ops panel; they benefit when more tools have correct categories and verified pricing sources.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Add or update an official pricing URL (Priority: P1)

An operator opens a small control panel, finds or creates a tool, and enters the official URL where prices live (pricing page or equivalent Tier 1 page). They save; the tool is queued for the next monitoring pass, and the operator may optionally trigger a per-tool “check now”. Public pages still show only verified (or previously verified) commercial facts — never prices typed by hand into the panel.

**Why this priority**: Accurate pricing sources are the bottleneck for scrape quality. Curating the right URL is the practical path to a “perfect” scrape without rewriting the whole collection system.

**Independent Test**: An operator can attach a known-good official pricing URL to a tool and later confirm that monitoring uses that URL (or that the tool appears in the monitored set with that source). No public price appears until verification succeeds.

**Acceptance Scenarios**:

1. **Given** a published or draft tool without a pricing source, **When** the operator pastes a valid official pricing URL and saves, **Then** the system stores that URL as the tool’s pricing source and marks it active for monitoring.
2. **Given** a tool that already has a pricing URL, **When** the operator replaces it with a new official URL and saves, **Then** the new URL becomes the active pricing source and the previous one is no longer the active monitor target (history of the change remains operator-visible).
3. **Given** the operator enters a blank, non-URL, or clearly invalid value, **When** they attempt to save, **Then** the panel rejects the save with a clear error and does not clear an existing good source.
4. **Given** a pricing URL was just saved, **When** a visitor opens the public tool page before verification finishes, **Then** they do not see invented prices; they see prior verified facts or an explicit unverified/unknown pricing state.
5. **Given** a pricing URL was just saved or corrected, **When** the operator chooses “check now”, **Then** monitoring attempts that tool’s pricing source without waiting for the next scheduled catalog run.

---

### User Story 2 - Expand the Tools selection from the panel (Priority: P1)

An operator adds a new developer-focused tool to the catalog from the panel: name, short description, official site, and at least one pricing (or official) URL. They can publish it when ready or leave it as a candidate pending review. This is how the selection grows beyond the initial seed without waiting only on discovery automation.

**Why this priority**: Expanding coverage is an explicit goal of the request; discovery alone is too slow and noisy for curated growth.

**Independent Test**: An operator can create a new tool with identity fields and a pricing URL, see it listed in the panel, and control whether it is public yet.

**Acceptance Scenarios**:

1. **Given** the operator enters a new tool with name, slug (or auto-derived slug), short description, and official pricing URL, **When** they save as candidate, **Then** the tool exists in the catalog as not yet public (or not indexable) until explicitly published.
2. **Given** a candidate with a pricing URL, **When** the operator publishes it before verification finishes, **Then** it appears in the public Tools directory and pricing is shown as unverified/unknown (or prior verified facts only) — never with invented numbers.
3. **Given** a new tool whose name or official domain matches an existing canonical tool, **When** the operator tries to create it, **Then** the panel hard-blocks create and directs them to edit the existing tool (no second public identity).
4. **Given** the operator is expanding the set, **When** they list tools in the panel, **Then** they can see which ones lack a pricing source, which are candidates, and which are published.

---

### User Story 3 - Categorize tools by use (Priority: P1)

An operator assigns each tool a primary use category (and optional secondary categories) that describe how developers use it — for example coding agent, AI IDE, automation, research, observability, self-hosted stack. Visitors can filter the public directory by those use categories and see the primary category on cards/rows.

**Why this priority**: Categorization by use is an explicit product goal and is how developers slice the catalog when deciding what to try.

**Independent Test**: An operator assigns “automation” to a tool; a visitor filtering the public directory by that use category sees the tool and not tools in unrelated uses.

**Acceptance Scenarios**:

1. **Given** a defined use taxonomy, **When** the operator opens a tool in the panel, **Then** they can set one primary use category and zero or more secondary categories from that taxonomy.
2. **Given** a tool with a primary use category, **When** a visitor filters the public Tools directory by that category, **Then** the tool appears in the results.
3. **Given** a tool with no primary category, **When** a visitor browses the directory, **Then** the tool may still appear in unfiltered views but is excluded from a specific use-category filter until categorized.
4. **Given** the operator needs a use that is missing from the taxonomy, **When** they add a new use category (name + public label), **Then** it becomes available for assignment and for public filters without breaking existing categories.

---

### User Story 4 - Improve scrape outcomes via curated sources (Priority: P2)

An operator reviews tools whose monitoring failed or returned stale/unavailable pricing, fixes the pricing URL or official domain from the panel, and confirms the next monitor run can fetch the corrected source. “Perfect scrape” is treated as **operator-curated Tier 1 URLs + existing verification rules**, not as a visitor-facing scraper UI.

**Why this priority**: Scraping quality depends on correct sources; the panel is the control surface. Deep rewrite of extraction models is out of scope for this feature.

**Independent Test**: For a tool marked source-unavailable due to a wrong URL, an operator corrects the URL in the panel and a subsequent successful monitor run restores verification without clearing prior verified plans on failure.

**Acceptance Scenarios**:

1. **Given** a tool whose last pricing check failed or is source-unavailable, **When** the operator opens it in the panel, **Then** they see the last error/status and the current pricing URL so they can fix it.
2. **Given** the operator corrects the URL, **When** they use “check now” or the next scheduled run succeeds, **Then** verification freshness updates per existing Tools rules and public prices still never invent numbers absent from the official page.
3. **Given** one tool’s source still fails, **When** monitoring runs for the catalog, **Then** other tools continue to be checked (one bad URL does not stop the set).

---

### User Story 5 - Keep the panel small and operator-only (Priority: P2)

The ops surface stays a **small control panel**: list, search, edit identity/sources/categories, publish/unpublish. It is not a public CMS, marketplace admin, or analytics product. Only **allowlisted** authenticated operator accounts can open it.

**Why this priority**: Scope control — a tiny panel ships value; a full CMS delays coverage and categorization.

**Independent Test**: An unauthenticated visitor cannot open the panel; an operator can complete add-URL, categorize, and publish without unrelated admin modules.

**Acceptance Scenarios**:

1. **Given** an unauthenticated visitor, **When** they request the ops panel URL, **Then** they are denied or sent to sign-in and never see catalog mutation controls.
2. **Given** a signed-in account that is **not** on the operator allowlist, **When** they request the ops panel or attempt a mutation, **Then** access is denied and no catalog change occurs.
3. **Given** an allowlisted authenticated operator, **When** they use the panel, **Then** they can complete Stories 1–3 without leaving the panel for database/console work for those tasks.
4. **Given** the public site, **When** a developer browses Tools, **Then** no ops controls, draft tools meant to stay private, or operator error logs appear in the public UI.

---

### Edge Cases

- What happens when the pricing URL redirects to a login wall or blocks bots? The panel keeps the URL; monitoring records failure/unavailable; prior verified plans remain; the operator can swap the URL.
- What if the operator pastes a third-party aggregator (Tier 2) as the pricing URL? The panel allows the save with a clear Tier-2 warning; verification rules still forbid treating aggregator text as a verified price.
- What if two operators edit the same tool? Last successful save wins; the panel shows updated values on reload (no elaborate multi-user locking in V1).
- What if a category is removed while tools still use it? Removal is blocked or tools must be reassigned first; public filters must not point at orphan categories.
- What if slug collision or matching name/official domain occurs on create? Save is hard-blocked with a clear message and a path to edit the existing tool; no second public identity.
- How are empty catalogs handled in the panel? Empty state explains how to add the first tool; public directory empty states remain as today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The product MUST provide a small operator-only control panel to manage Tools catalog entries relevant to pricing sources, publication, and use categories.
- **FR-002**: Operators MUST be able to create a new tool with at least name, short description, and one official pricing (or Tier 1 official) URL.
- **FR-003**: Operators MUST be able to edit an existing tool’s official pricing URL and other official identity URLs needed for monitoring (site, docs, changelog when present).
- **FR-004**: Operators MUST be able to mark a tool published or unpublished (or candidate vs published) without deleting historical verified pricing data. Publish MUST NOT require a successful pricing verification first; public surfaces MUST still show verification/freshness honestly (unverified/unknown when not yet verified).
- **FR-005**: Operators MUST be able to assign one primary use category and optional secondary use categories from a maintained taxonomy.
- **FR-006**: Operators MUST be able to add or rename use categories in the taxonomy so the public directory can grow new “by use” slices.
- **FR-007**: The public Tools directory MUST allow visitors to filter by use category assigned via the panel.
- **FR-008**: Public tool cards/rows MUST show the primary use category when one is assigned.
- **FR-009**: The panel MUST NOT accept hand-entered numeric prices or free limits as public facts; commercial facts continue to enter only through official-source verification.
- **FR-010**: Saving a pricing URL MUST make that URL the active monitoring target for the tool’s next scheduled verification cycle.
- **FR-022**: Operators MUST be able to trigger an optional per-tool “check now” that attempts the active pricing source without waiting for the next scheduled catalog run.
- **FR-023**: If the operator saves a pricing URL that is a known or suspected third-party aggregator (Tier 2), the panel MUST allow the save with an explicit warning, and verification MUST NOT treat content from that source as verified commercial facts.
- **FR-011**: The panel MUST show operator-visible monitoring status for the pricing source (for example OK, unchanged, failed, source-unavailable, never checked) when known.
- **FR-012**: Invalid URLs MUST be rejected on save without destroying a previously valid active source.
- **FR-013**: Creating a tool that duplicates an existing canonical identity (matching name or official domain) MUST be hard-blocked, with a clear path to edit the existing tool. V1 MUST NOT create a second public identity for the same product.
- **FR-014**: Unauthenticated users MUST NOT access the panel or perform mutations. Signed-in users who are not on the operator allowlist MUST NOT access the panel or perform mutations either.
- **FR-015**: Allowlisted operators MUST be able to search/list tools by name and by “missing pricing source” and “needs category”.
- **FR-016**: One failed tool source MUST NOT block monitoring of other tools.
- **FR-017**: This feature MUST NOT replace or weaken existing Tools verification, freshness, and “no invented numbers” rules from the Tools intelligence product.
- **FR-018**: Draft/candidate tools MUST NOT become mass-indexable public SEO pages until published under existing indexability rules.
- **FR-019**: The panel scope MUST stay limited to catalog identity, sources, categories, and publish state — not user management, billing, or public analytics dashboards.
- **FR-020**: Changes made in the panel MUST be reflected on the public Tools surfaces after the normal publication/verification path completes (no silent private-only catalog that never surfaces).
- **FR-021**: Operators MUST be able to publish a tool that still lacks a successful pricing verification; the public tool page MUST NOT display invented commercial facts while verification is pending or failed.

### Key Entities

- **Tool (catalog item)**: Developer-facing product already known to Tools intelligence; gains operator-editable identity, publish state, and category assignment from the panel.
- **Tool source (pricing URL)**: Official URL monitored for prices; curated and corrected in the panel.
- **Use category**: Taxonomy entry describing how developers use the tool; drives public filters and badges.
- **Operator session**: Authenticated maintainer whose account is on the operator allowlist; only they may open the panel and mutate catalog ops fields.
- **Operator allowlist**: Configured set of account identifiers (typically emails) that grant ops-panel authorization.
- **Monitoring status snapshot**: Last known check outcome for a pricing source, shown to operators for repair.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An operator can attach or correct a pricing URL for an existing tool in under 2 minutes from opening the panel.
- **SC-002**: An operator can add a new candidate tool (identity + pricing URL + primary use category) in under 5 minutes.
- **SC-003**: After categorization, a visitor can filter the public Tools directory by that use category and see the tool within one page load of the filtered view.
- **SC-004**: 100% of prices shown publicly after panel-driven source changes still display verification/freshness state; 0% are typed prices from the panel.
- **SC-005**: After a corrected URL, a previously source-unavailable tool can return to a successful check via “check now” or the next scheduled run, without wiping prior verified plans on intermediate failure.
- **SC-006**: Unauthenticated access and non-allowlisted signed-in access to the panel both result in no successful catalog mutation (spot-check: create/edit denied).
- **SC-007**: Operators can list all published tools missing a pricing source in one panel view and clear that backlog without using the database console.
- **SC-008**: Expanding the catalog by at least 5 new curated tools via the panel does not require changing public visitor UX patterns beyond new rows/categories appearing.
- **SC-009**: Removing or renaming a use category never leaves public filters pointing at broken empty taxonomy entries without an operator resolution path.
- **SC-010**: The feature is not considered done while public Tools accuracy rules (official source only, no invented limits) regress because of panel shortcuts.

## Assumptions

- “Perfect scrape” in this feature means **better curated official pricing URLs and repairable failures**, not a greenfield rewrite of extraction, LLM prompts, or scheduling. Existing Tools Monitor / Discovery keep doing verification.
- The panel is **internal operator tooling**, not a public submission form for vendors or visitors.
- Authentication reuses the project’s existing sign-in capability; **authorization** for the panel is an operator allowlist (emails or equivalent account identifiers). V1 does not invent a separate multi-tenant admin product or grant panel access to every registered account.
- Use categories extend the existing Tools category idea (developer use slices such as coding agent, AI IDE, automation, research, etc.); exact label set can be seeded and grown in the panel.
- V1 allows one primary category plus optional secondaries; public default filter is by primary category.
- Publishing a tool still respects Tools intelligence rules: candidates can exist without being indexable SEO shells. **Publish is allowed before pricing verification**; the public page must not invent prices while status is unverified/unknown.
- Spanish/English public chrome continues; panel copy may be Spanish-first for the operator if that matches current ops practice, without blocking EN public labels for categories.
- No visitor analytics, cookie, or monetization work is part of this feature.
- Deep changes to n8n workflow graphs are out of scope unless required so newly saved URLs are picked up by the already-scheduled monitor and so optional per-tool “check now” can request the same verification path.

## Out of Scope

- Public “submit your tool” marketplace or community edits.
- Manual entry of prices, plan matrices, or free-limit numbers in the panel as published facts.
- Full CMS (media library, rich SEO editor, A/B tests, role matrix beyond operator vs not).
- Rewriting the pricing extractor / “perfect scraper” algorithms as a separate product.
- Auto-publishing every discovery candidate without operator action.
- New public landing sites per category beyond enabling filter-by-use on the existing directory (curated landings remain a later concern from Tools intelligence).

## Dependencies

- Existing Tools intelligence catalog, sources, verification, directory filters, and scheduled monitoring.
- Existing sign-in plus an operator allowlist for ops-panel authorization (not every registered account).
- Existing bilingual public Tools UX for showing category and directory filters.
