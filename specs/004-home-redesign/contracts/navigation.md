# Contract: Primary navigation

Applies to `SiteHeader` on all public pages (layout). Footer is **not** required to change; it may keep a flat destination map.

## Information architecture

```text
Radar                 → /
Trending (menu)
  Trending            → /trending
  New                 → /new
  Price Drops         → /price-drops
Ecosystem (menu)
  Repositories        → /repositories
  Skills              → /skills
  MCP                 → /mcp
Tools                 → /tools
Models                → /models
Videos                → /videos
Search                → GET /trending?q=
Language              → ES | EN (existing)
```

Locale prefixes (`/en/...`) via existing `LocaleLink` / `withLocalePath`. Labels via i18n (`nav.*` + new group keys).

## Desktop (`md` and up)

- Horizontal compact bar; grouping instead of shrinking type.
- Trending and Ecosystem: **menus**, not always-visible nested links.
- Keyboard: Tab to trigger, Enter/Space open, Arrow between items, Escape close, visible focus.
- Semantics: menu button + menu items (Radix Dropdown Menu already in the app).
- Search visible in this breakpoint (not only `lg`).
- Language control compact, last in the cluster.

## Mobile / tablet when the bar does not fit (`<md`)

- A single control opens a drawer or `<dialog>` listing the same IA (group headings + links).
- Search and language **inside** that surface.
- Open/closed announced (`aria-expanded` / dialog).
- Escape closes; background inert while open.
- Must reach Tools, MCP, and Price Drops **without** the footer.

## Active route

Strip locale prefix, then:

| Current path | Active |
|--------------|--------|
| `/` | Radar |
| `/trending`, `/new`, `/price-drops` | Trending group |
| `/repositories`, `/skills`, `/mcp` and their `[slug]` | Ecosystem group |
| `/tools`, `/tools/[slug]` | Tools |
| `/models`, `/models/[slug]` | Models |
| `/videos` | Videos |
| `/radar`, `/radar/[date]` | none of the six (Radar is **home** only) — do not mark Radar active on the archive |

## Non-goals

- Do not add a How-it-works item.
- Do not rebuild search ranking.
- Do not hide language behind an extra unlabeled icon-only control.
