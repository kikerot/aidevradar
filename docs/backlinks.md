# Plan de backlinks — AI Dev Radar (`aidevradar.com`)

> Objetivo: que Google asocie `aidevradar.com` (y no el dominio de Vercel) como el sitio real, y acelerar la indexación de las ~1.000 fichas del sitemap.

## Estado actual (revisado 2026-12-11)

- ✅ Canonical en todas las páginas = `https://aidevradar.com`
- ✅ Sitemap con solo URLs de `aidevradar.com` (1.066 URLs)
- ✅ `www.aidevradar.com` → 308 → `aidevradar.com`
- ✅ `*.vercel.app` protegido (302 al login de Vercel): Google ya no puede indexarlo
- ✅ GitHub `kikerot/aidevradar`: `homepageUrl = https://aidevradar.com` + description + 8 topics
- ❌ Sin perfiles sociales (X, LinkedIn) que enlacen al sitio
- ❌ Sin presencia en directorios de IA / herramientas

## Estrategia

Un dominio nuevo indexa lento porque Google no tiene señales de autoridad. Los backlinks son la palanca principal. Prioridad: **perfiles de autoridad + directorios del nicho (AI tools) + contenido**.

---

## Tier 1 — Perfiles de autoridad (dofollow, hacer primero)

| # | Dónde | Qué hacer | Link resultante |
|---|---|---|---|
| 1 | **GitHub** | ✅ Hecho (description, homepage, topics) | `github.com/kikerot/aidevradar` → `aidevradar.com` |
| 2 | **LinkedIn** | Crear página de empresa "AI Dev Radar" + enlazar web. Poner el link también en tu perfil personal | `linkedin.com/company/aidevradar` |
| 3 | **X / Twitter** | Crear cuenta `@aidevradar`, bio con link + pin a un post | `x.com/aidevradar` |
| 4 | **Product Hunt** | Lanzar el producto (es un "AI tool" legítimo) | `producthunt.com/posts/...` |
| 5 | **Indie Hackers** | Crear perfil de proyecto | `indiehackers.com/product/...` |
| 6 | **Dev.to** | Crear perfil con link en bio + 2-3 artículos | `dev.to/aidevradar` |
| 7 | **Hashnode** | Crear blog con subdominio propio + link | `aidevradar.hashnode.dev` |
| 8 | **Hacker News** | Post "Show HN: AI Dev Radar — daily AI news ranked by signal" | `news.ycombinator.com/item?id=...` |

---

## Tier 2 — Directorios de IA y herramientas (el nicho exacto)

Busca el botón **"Submit" / "Add your tool" / "Enviar"** en cada uno (las rutas cambian). Usa el copy de abajo.

| Directorio | Nota |
|---|---|
| theresanaiforthat.com | El directorio de AI más grande |
| futurepedia.io | Muy popular, enlace dofollow |
| topai.tools | Acepta rápido |
| toolify.ai | Buen DA |
| aitools.fyi | Curado |
| aidive.org | Directorio de AI dev tools |
| insidr.ai | |
| gptforwork.com | |
| supa.ai | |
| saashub.com | Comparador con fichas |
| alternativeto.net | Añadir como alternativa a "AI news" |
| producthunt.com | Además del launch, categoría AI |
| g2.com / capterra.com | Fichas de producto (más lentas pero DA alto) |

---

## Tier 3 — "Awesome lists" en GitHub (PR de 1 línea)

El repositorio ya es público. Enviar PRs que lo añadan a listas curadas:

- `awesome-ai-agents`
- `awesome-mcp-servers` / `awesome-mcp`
- `awesome-llm`
- `awesome-ai-tools`
- Listas tipo "AI news" / "AI development resources"

Cada PR = un backlink desde un repo con autoridad + tráfico de developers (tu audiencia exacta).

---

## Tier 4 — Comunidades (tráfico + señales)

- **Reddit**: `r/artificial`, `r/LLMDevs`, `r/webdev`, `r/SideProject` (compartir el radar, no spam)
- **Discord/Slack** de AI builders
- **X**: publicar el "radar del día" con link (ya haces contenido LinkedIn: reutilízalo)

---

## Copy listo para enviar (copiar y pegar)

**Nombre:** AI Dev Radar

**Tagline (ES):** Novedades de IA para desarrolladores, sin hype.

**Tagline (EN):** Daily AI news for developers, without the hype.

**Descripción (ES):**
Radar diario de novedades de IA para desarrolladores: repos de GitHub, skills de agentes, servidores MCP, modelos LLM, AI tools y vídeos, ordenados por señal y valor real (no por hype). Cada ítem enlaza a su fuente, se puntúa con un Radar Score y, cuando aplica, se prueba con código reproducible.

**Descripción (EN):**
Daily AI news radar for developers: GitHub repos, agent skills, MCP servers, LLM models, AI tools and videos, ranked by signal and real developer value — not hype. Every item links to its source, is scored with a Radar Score and, when relevant, tested with reproducible code.

**URL:** https://aidevradar.com

**Email:** radar@aidevradar.com

**Categorías:** AI, Developer Tools, LLM, News & Information

**Pricing:** Free

**Logo:** `ai-development-radar/public/brand/logo.png`

---

## Qué hacer en Search Console (para migrar del dominio de Vercel al tuyo)

1. En GSC, verifica la propiedad **de tipo Dominio**: `sc-domain:aidevradar.com` (no la de prefijo URL).
2. Menú **Sitemaps** → añade `https://aidevradar.com/sitemap.xml`.
3. Herramienta de **inspección de URL** sobre `https://aidevradar.com/` → "Solicitar indexación".
4. Si tenías una propiedad del `.vercel.app`, puedes dejarla: al estar protegido, Google irá soltando esas URLs solas.

---

## Métricas a vigilar (en 4-8 semanas)

- Backlinks ganados (referring domains).
- Páginas indexadas en GSC (propiedad dominio).
- Impresiones de la home y `/trending`.
