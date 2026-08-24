# Graph Report - radar-ai  (2026-08-24)

## Corpus Check
- 180 files · ~618,407 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 972 nodes · 1920 edges · 86 communities (66 shown, 20 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- 20260823180813_create_radar_tables.sql
- create-new-feature.ps1
- common.ps1
- Tasks: [FEATURE NAME]
- Execution Steps
- What You Must Do When Invoked
- speckit-analyze/SKILL.md
- compilerOptions
- Feature Specification: [FEATURE NAME]
- speckit-plan/SKILL.md
- speckit-specify/SKILL.md
- speckit-tasks/SKILL.md
- Core Principles
- Core Principles
- graphify reference: extra exports and benchmark
- Implementation Plan: [FEATURE]
- speckit-checklist/SKILL.md
- speckit-clarify/SKILL.md
- speckit-implement/SKILL.md
- graphify reference: query, path, explain
- speckit-constitution/SKILL.md
- speckit-taskstoissues/SKILL.md
- [CHECKLIST TYPE] Checklist: [FEATURE NAME]
- graphify reference: add a URL and watch a folder
- graphify reference: commit hook and native CLAUDE.md integration
- graphify reference: incremental update and cluster-only
- public.radar_growth
- public.radar_trending
- public.radar_trending
- graphify reference: GitHub clone and cross-repo merge
- graphify reference: transcribe video and audio
- extraction-spec.md
- public.radar_items
- public.radar_items
- ai-radar-skills-api/package.json
- route.ts
- public.skill_growth
- next.config.ts
- next-env.d.ts
- public.mcp_growth
- 20260824081500_radar_items_llms.sql
- public.radar_scores
- site.ts
- forgot-password-form.tsx
- radar/index.ts
- devDependencies
- dependencies
- compilerOptions
- fetch-data-steps.tsx
- components.json
- i18n/index.ts
- public.radar_catalog
- public.refresh_radar_seo
- README.md
- hero.tsx
- eslint.config.mjs
- public.llm_price_changes
- postcss.config.mjs
- cn
- radar/utils.ts
- ai-development-radar/next.config.ts
- next-themes
- compose-signal.ts
- scripts
- supabase/proxy.ts
- lucide-react
- radar-header.tsx
- react-dom
- @supabase/ssr
- tailwind-merge
- clsx
- next
- eslint-config-next

## God Nodes (most connected - your core abstractions)
1. `cn()` - 62 edges
2. `useI18n()` - 29 edges
3. `getSiteUrl()` - 28 edges
4. `createPublicClient()` - 22 edges
5. `radarLevelFrom()` - 20 edges
6. `getCatalog()` - 17 edges
7. `compilerOptions` - 17 edges
8. `formatCompact()` - 16 edges
9. `compilerOptions` - 16 edges
10. `getItemBySlug()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `McpPage()` --calls--> `getCatalog()`  [EXTRACTED]
  ai-development-radar/app/mcp/page.tsx → ai-development-radar/lib/radar/queries.ts
- `ModelsPage()` --calls--> `getCatalog()`  [EXTRACTED]
  ai-development-radar/app/models/page.tsx → ai-development-radar/lib/radar/queries.ts
- `RepositoriesPage()` --calls--> `getCatalog()`  [EXTRACTED]
  ai-development-radar/app/repositories/page.tsx → ai-development-radar/lib/radar/queries.ts
- `RisingPage()` --calls--> `getCatalog()`  [EXTRACTED]
  ai-development-radar/app/rising/page.tsx → ai-development-radar/lib/radar/queries.ts
- `SkillsPage()` --calls--> `getCatalog()`  [EXTRACTED]
  ai-development-radar/app/skills/page.tsx → ai-development-radar/lib/radar/queries.ts

## Import Cycles
- None detected.

## Communities (86 total, 20 thin omitted)

### Community 0 - "20260823180813_create_radar_tables.sql"
Cohesion: 0.32
Nodes (6): public, public.touch_radar_item_last_seen, public.radar_items, public.radar_metrics, public.radar_metrics_daily_delta, radar_items_touch_last_seen

### Community 2 - "common.ps1"
Cohesion: 0.23
Nodes (13): Find-SpecifyRoot(), Format-SpecKitCommand(), Get-CurrentBranch(), Get-FeaturePathsEnv(), Get-InvokeSeparator(), Get-NormalizedPriority(), Get-Python3Command(), Get-RepoRoot() (+5 more)

### Community 3 - "Tasks: [FEATURE NAME]"
Cohesion: 0.07
Nodes (26): Dependencies & Execution Order, Format: `[ID] [P?] [Story] Description`, Implementation for User Story 1, Implementation for User Story 2, Implementation for User Story 3, Implementation Strategy, Incremental Delivery, MVP First (User Story 1 Only) (+18 more)

### Community 4 - "Execution Steps"
Cohesion: 0.12
Nodes (15): 1. Initialize Convergence Context, 2. Load Artifacts (Progressive Disclosure), 3. Build the Intent Inventory, 4. Assess the Codebase and Classify Findings, 5. Assign Severity, 6. Present the In-Session Findings Summary, 7. Append Convergence Tasks (or report converged), 8. Provide Next Actions (Handoff) (+7 more)

### Community 5 - "What You Must Do When Invoked"
Cohesion: 0.07
Nodes (26): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+18 more)

### Community 6 - "speckit-analyze/SKILL.md"
Cohesion: 0.08
Nodes (25): 1. Initialize Analysis Context, 2. Load Artifacts (Progressive Disclosure), 3. Build Semantic Models, 4. Detection Passes (Token-Efficient Analysis), 5. Severity Assignment, 6. Produce Compact Analysis Report, 7. Provide Next Actions, 8. Offer Remediation (+17 more)

### Community 12 - "compilerOptions"
Cohesion: 0.07
Nodes (26): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+18 more)

### Community 13 - "Feature Specification: [FEATURE NAME]"
Cohesion: 0.15
Nodes (12): Assumptions, Edge Cases, Feature Specification: [FEATURE NAME], Functional Requirements, Key Entities *(include if feature involves data)*, Measurable Outcomes, Requirements *(mandatory)*, Success Criteria *(mandatory)* (+4 more)

### Community 15 - "speckit-plan/SKILL.md"
Cohesion: 0.18
Nodes (10): Completion Report, Done When, Key rules, Mandatory Post-Execution Hooks, Outline, Phase 0: Outline & Research, Phase 1: Design & Contracts, Phases (+2 more)

### Community 16 - "speckit-specify/SKILL.md"
Cohesion: 0.18
Nodes (10): Completion Report, Done When, For AI Generation, Mandatory Post-Execution Hooks, Outline, Pre-Execution Checks, Quick Guidelines, Section Requirements (+2 more)

### Community 17 - "speckit-tasks/SKILL.md"
Cohesion: 0.18
Nodes (10): Checklist Format (REQUIRED), Completion Report, Done When, Mandatory Post-Execution Hooks, Outline, Phase Structure, Pre-Execution Checks, Task Generation Rules (+2 more)

### Community 18 - "Core Principles"
Cohesion: 0.18
Nodes (10): Core Principles, Governance, [PRINCIPLE_1_NAME], [PRINCIPLE_2_NAME], [PRINCIPLE_3_NAME], [PRINCIPLE_4_NAME], [PRINCIPLE_5_NAME], [PROJECT_NAME] Constitution (+2 more)

### Community 19 - "Core Principles"
Cohesion: 0.18
Nodes (10): Core Principles, Governance, [PRINCIPLE_1_NAME], [PRINCIPLE_2_NAME], [PRINCIPLE_3_NAME], [PRINCIPLE_4_NAME], [PRINCIPLE_5_NAME], [PROJECT_NAME] Constitution (+2 more)

### Community 20 - "graphify reference: extra exports and benchmark"
Cohesion: 0.22
Nodes (8): graphify reference: extra exports and benchmark, Step 6b - Wiki (only if --wiki flag), Step 7 - Neo4j export (only if --neo4j or --neo4j-push flag), Step 7a - FalkorDB export (only if --falkordb or --falkordb-push flag), Step 7b - SVG export (only if --svg flag), Step 7c - GraphML export (only if --graphml flag), Step 7d - MCP server (only if --mcp flag), Step 8 - Token reduction benchmark (only if total_words > 5000)

### Community 21 - "Implementation Plan: [FEATURE]"
Cohesion: 0.22
Nodes (8): Complexity Tracking, Constitution Check, Documentation (this feature), Implementation Plan: [FEATURE], Project Structure, Source Code (repository root), Summary, Technical Context

### Community 22 - "speckit-checklist/SKILL.md"
Cohesion: 0.25
Nodes (7): Anti-Examples: What NOT To Do, Checklist Purpose: "Unit Tests for English", Example Checklist Types & Sample Items, Execution Steps, Post-Execution Checks, Pre-Execution Checks, User Input

### Community 23 - "speckit-clarify/SKILL.md"
Cohesion: 0.29
Nodes (6): Completion Report, Done When, Mandatory Post-Execution Hooks, Outline, Pre-Execution Checks, User Input

### Community 24 - "speckit-implement/SKILL.md"
Cohesion: 0.29
Nodes (6): Completion Report, Done When, Mandatory Post-Execution Hooks, Outline, Pre-Execution Checks, User Input

### Community 25 - "graphify reference: query, path, explain"
Cohesion: 0.33
Nodes (5): For /graphify explain, For /graphify path, graphify reference: query, path, explain, Step 0 — Constrained query expansion (REQUIRED before traversal), Step 1 — Traversal

### Community 26 - "speckit-constitution/SKILL.md"
Cohesion: 0.33
Nodes (5): Outline, Post-Execution Checks, Pre-Execution Checks, Scope Guard, User Input

### Community 27 - "speckit-taskstoissues/SKILL.md"
Cohesion: 0.40
Nodes (4): Outline, Post-Execution Checks, Pre-Execution Checks, User Input

### Community 28 - "[CHECKLIST TYPE] Checklist: [FEATURE NAME]"
Cohesion: 0.40
Nodes (4): [Category 1], [Category 2], [CHECKLIST TYPE] Checklist: [FEATURE NAME], Notes

### Community 29 - "graphify reference: add a URL and watch a folder"
Cohesion: 0.50
Nodes (3): For /graphify add, For --watch, graphify reference: add a URL and watch a folder

### Community 30 - "graphify reference: commit hook and native CLAUDE.md integration"
Cohesion: 0.50
Nodes (3): For git commit hook, For native CLAUDE.md integration, graphify reference: commit hook and native CLAUDE.md integration

### Community 31 - "graphify reference: incremental update and cluster-only"
Cohesion: 0.50
Nodes (3): For --cluster-only, For --update (incremental re-extraction), graphify reference: incremental update and cluster-only

### Community 32 - "public.radar_growth"
Cohesion: 0.50
Nodes (3): public.radar_growth, public.radar_items, public.radar_metrics

### Community 33 - "public.radar_trending"
Cohesion: 0.50
Nodes (3): public.radar_trending, public.radar_growth, public.radar_items

### Community 34 - "public.radar_trending"
Cohesion: 0.50
Nodes (3): public.radar_trending, public.radar_growth, public.radar_items

### Community 42 - "ai-radar-skills-api/package.json"
Cohesion: 0.09
Nodes (22): dependencies, next, react, react-dom, @vercel/oidc, devDependencies, @types/node, @types/react (+14 more)

### Community 43 - "route.ts"
Cohesion: 0.40
Nodes (5): ALLOWED_VIEWS, authorize(), dynamic, GET(), runtime

### Community 44 - "public.skill_growth"
Cohesion: 0.50
Nodes (3): public.skill_growth, public.radar_items, public.radar_metrics

### Community 48 - "public.mcp_growth"
Cohesion: 0.60
Nodes (4): public.mcp_growth, public.mcp_trending, public.radar_items, public.radar_metrics

### Community 49 - "20260824081500_radar_items_llms.sql"
Cohesion: 0.52
Nodes (6): public.llm_new_free_today, public.llm_new_today, public.llm_price_changes, public.llm_trending, public.radar_items, public.radar_metrics

### Community 50 - "public.radar_scores"
Cohesion: 0.29
Nodes (9): public.mcp_trending, public.radar_daily, public.radar_scores, public.radar_trending, public.skill_growth, public.llm_trending, public.radar_growth, public.radar_items (+1 more)

### Community 51 - "site.ts"
Cohesion: 0.07
Nodes (57): McpPage(), metadata, revalidate, metadata, ModelsPage(), revalidate, metadata, revalidate (+49 more)

### Community 52 - "forgot-password-form.tsx"
Cohesion: 0.10
Nodes (24): AuthButton(), DeployButton(), EnvVarWarning(), ForgotPasswordForm(), LoginForm(), LogoutButton(), SignUpForm(), ThemeSwitcher() (+16 more)

### Community 53 - "radar/index.ts"
Cohesion: 0.06
Nodes (64): generateMetadata(), generateStaticParams(), Props, revalidate, generateMetadata(), generateStaticParams(), Props, revalidate (+56 more)

### Community 54 - "devDependencies"
Cohesion: 0.10
Nodes (21): devDependencies, autoprefixer, eslint, @eslint/eslintrc, postcss, tailwindcss, tailwindcss-animate, @types/node (+13 more)

### Community 55 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, class-variance-authority, @radix-ui/react-checkbox, @radix-ui/react-dropdown-menu, @radix-ui/react-label, @radix-ui/react-popover, @radix-ui/react-slot, react (+9 more)

### Community 56 - "compilerOptions"
Cohesion: 0.07
Nodes (28): compilerOptions, allowJs, esModuleInterop, forceConsistentCasingInFileNames, incremental, isolatedModules, jsx, lib (+20 more)

### Community 57 - "fetch-data-steps.tsx"
Cohesion: 0.12
Nodes (13): GET(), UserDetails(), CheckIcon(), CodeBlock(), CopyIcon(), client, create, FetchDataSteps() (+5 more)

### Community 58 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 59 - "i18n/index.ts"
Cohesion: 0.14
Nodes (21): geistSans, metadata, site, I18nContext, I18nContextValue, LanguageProvider(), LanguageSwitcher(), NAV (+13 more)

### Community 60 - "public.radar_catalog"
Cohesion: 0.28
Nodes (7): public.radar_trending, public.skill_growth, public.radar_catalog, public.refresh_radar_seo(), public.llm_trending, public.radar_items, public.radar_scores

### Community 61 - "public.refresh_radar_seo"
Cohesion: 0.50
Nodes (3): public.refresh_radar_seo(), public.radar_items, public.radar_scores

### Community 62 - "README.md"
Cohesion: 0.29
Nodes (6): Clone and run locally, Demo, Deploy to Vercel, Features, Feedback and issues, More Supabase examples

### Community 64 - "eslint.config.mjs"
Cohesion: 0.40
Nodes (4): compat, __dirname, eslintConfig, __filename

### Community 65 - "public.llm_price_changes"
Cohesion: 0.60
Nodes (4): public.llm_price_changes, public.llm_trending, public.radar_items, public.radar_metrics

### Community 67 - "cn"
Cohesion: 0.06
Nodes (65): scoreText(), EmptyRadarSection(), ItemLink(), McpRadarCard(), Metric(), ModelRadarCard(), PriceChangeCard(), PricePair() (+57 more)

### Community 68 - "radar/utils.ts"
Cohesion: 0.23
Nodes (32): asBoolean(), asNumber(), asRecordArray(), asString(), baseFromRow(), buildEdition(), catalogById(), catalogByName() (+24 more)

### Community 75 - "compose-signal.ts"
Cohesion: 0.33
Nodes (15): composeDailySignal(), delta(), displayName(), listJoin(), mcpLine(), modelLine(), priceLine(), repoLine() (+7 more)

### Community 76 - "scripts"
Cohesion: 0.29
Nodes (6): private, scripts, build, dev, lint, start

### Community 77 - "supabase/proxy.ts"
Cohesion: 0.32
Nodes (6): IMPORTANT: If you remove getClaims() and you use server-side rendering, IMPORTANT: You *must* return the supabaseResponse object as it is., updateSession(), hasEnvVars, config, proxy()

## Knowledge Gaps
- **362 isolated node(s):** `geistSans`, `site`, `metadata`, `revalidate`, `Props` (+357 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `cn` to `fetch-data-steps.tsx`, `site.ts`, `forgot-password-form.tsx`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Why does `useI18n()` connect `site.ts` to `i18n/index.ts`, `cn`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Why does `Button` connect `forgot-password-form.tsx` to `fetch-data-steps.tsx`, `cn`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **What connects `geistSans`, `site`, `metadata` to the rest of the system?**
  _362 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Tasks: [FEATURE NAME]` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._
- **Should `Execution Steps` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Should `What You Must Do When Invoked` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._