# Quickstart: Tools Ops Panel

Validate the operator panel end-to-end without inventing prices.

## Prerequisites

- Postgres with Tools schema + seed (`tool_categories`, sample tools)
- Next app with `DATABASE_URL`
- Supabase Auth configured (`NEXT_PUBLIC_SUPABASE_URL`, publishable key) and at least one user
- `OPS_OPERATOR_EMAILS` includes that user’s email
- Tools Monitor imported; webhook URL set as `N8N_TOOLS_MONITOR_WEBHOOK_URL` + shared secret
- Optional: `TOOLS_MONITOR_LIMIT` unset for full check-now

## 1. Deny non-operators

1. Sign in as a user **not** on the allowlist (or signed out).
2. Open `/ops/tools`.
3. **Expect**: redirect/403; no successful create.

## 2. Create + categorize

1. Sign in as allowlisted operator.
2. Create a tool with name, short description, official homepage, pricing URL (vendor page), primary use category.
3. **Expect**: row in panel as `candidate`; public `/tools` does **not** list it yet (or not as published).

## 3. Publish without verified price

1. Publish the tool before Monitor runs.
2. Open public tool page.
3. **Expect**: tool visible; pricing shown as unverified/unknown (or empty verified plans) — **no** typed prices from the panel.

## 4. Pricing URL + check now

1. Set/correct pricing URL to a real official page.
2. Click **check now**.
3. Wait for Monitor execution; refresh panel source status.
4. **Expect**: `tool_sources` status updates; on success, plans/verification appear per existing Monitor rules; revalidate may refresh `/tools`.

## 5. Duplicate hard-block

1. Try to create another tool with the same name or same official domain.
2. **Expect**: create fails; UI points to the existing tool.

## 6. Tier‑2 warning

1. Save a known aggregator URL as pricing source.
2. **Expect**: warning; `authoritative = false`; after check-now, public page still must not show aggregator text as verified price.

## 7. Category filter (public)

1. Assign primary category; publish.
2. Open `/tools?category=<slug>`.
3. **Expect**: tool appears in filtered directory.

## Automated checks

```bash
cd ai-development-radar
npm test   # include new lib/ops/*.test.ts
npm run typecheck
```

## References

- [ops-panel.md](./contracts/ops-panel.md)
- [n8n-tools-monitor-check-now.md](./contracts/n8n-tools-monitor-check-now.md)
- [data-model.md](./data-model.md)
- [spec.md](./spec.md)
