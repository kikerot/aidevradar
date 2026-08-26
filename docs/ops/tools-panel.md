# Tools Ops Panel

Internal operator UI at `/ops/tools` (noindex). Not linked from public header/footer.

## Env (Next `web`)

| Variable | Purpose |
|----------|---------|
| `OPS_OPERATOR_EMAILS` | Comma-separated allowlist (e.g. `you@aidevradar.com`) |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sign-in |
| `DATABASE_URL` | Catalog writes |
| `N8N_TOOLS_MONITOR_WEBHOOK_URL` | Full Monitor webhook URL for **Check now** |
| `N8N_OPS_WEBHOOK_SECRET` or `REVALIDATE_SECRET` | Header `x-radar-secret` (same value as in n8n env) |

Empty or missing allowlist → nobody is an operator (fail closed).

## Operator runbook

1. Put your email in `OPS_OPERATOR_EMAILS` and restart the Next app.
2. Sign in via `/auth/login` with that account.
3. Open `/ops/tools` — filters: sin pricing URL / sin categoría / candidatas / publicadas.
4. **Create** (`/ops/tools/new`): name, short description, homepage, pricing URL, optional category → saves as `candidate`. Duplicate name/domain hard-blocks with link to existing tool.
5. **Edit** pricing URL: vendor page preferred; aggregator (Tier‑2) saves with warning and `authoritative=false` (Monitor will not verify prices from it).
6. **Categories**: set primary (+ optional secondaries); manage taxonomy on the same edit page. Delete blocked while tools still reference a slug.
7. **Publish** when ready — no pricing verification prerequisite. Public `/tools` and `/tools?category=<slug>` only show published tools.
8. **Check now**: POSTs `{ tool_id }` with `x-radar-secret`; wait for Monitor run, then refresh the edit page for source status / errors.
9. After publish, path revalidation runs for `/tools`, `/`, sitemap.

## n8n (prod)

1. Re-import or sync `n8n/ai-radar-tools-monitor.json` (keeps schedule + adds `Ops check-now webhook`).
2. Set n8n env `N8N_OPS_WEBHOOK_SECRET` (or reuse `REVALIDATE_SECRET`) to match Next.
3. Copy the production webhook URL into `N8N_TOOLS_MONITOR_WEBHOOK_URL` on the web host.
4. Confirm Inspect Source still skips commercial writes when `authoritative = false`.

## Security

- Do not link `/ops` from public header/footer.
- Never put prices/limits in the panel forms.
- Never expose webhook URL or secrets as `NEXT_PUBLIC_*`.
