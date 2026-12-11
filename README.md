# AI Development Radar

**Producción:** https://aidevradar.com  
**Repositorio:** https://github.com/kikerot/aidevradar  
**Diseño:** sistema editorial exportado desde Google Stitch, con modo claro y oscuro.

AI Development Radar es un boletín técnico diario y un archivo consultable sobre el ecosistema de IA para developers. No es un agregador genérico: cada noticia, modelo, repositorio, skill, servidor MCP o herramienta se enlaza con su fuente, se puntúa y, cuando aplica, se prueba con prompts y código reproducibles.

## Dónde está cada cosa

| Pieza | Dónde vive |
|---|---|
| Web pública | Vercel, proyecto `ensilvestre-6788s-projects/ai-development-radar`, región `cdg1` |
| Dominio | `aidevradar.com` (apex, canonical). `www.aidevradar.com` redirige 308 al apex. El dominio `.vercel.app` está protegido para no indexarse |
| Base de datos de producción | Supabase Postgres, proyecto `aitfyczmsncskujcdveh`, región `eu-west-3` |
| Base de datos local | Postgres de Docker en `127.0.0.1:55432` (`n8n/docker-compose.yml`) |
| Colectores y workflows | n8n local en `http://127.0.0.1:5678` |
| Código de la web | `ai-development-radar/` dentro de este repositorio |
| Migraciones SQL | `supabase/migrations/` |
| Workflows n8n | `n8n/*.json` |
| Design system | `docs/stitch-design-system.md` |
| Logo SVG | `ai-development-radar/public/brand/logo*.svg` |

## Estado actual

- Portada editorial con noticia principal, silueta binaria animada, vídeo del día, señales y ranking.
- Archivo consultable para modelos, repositorios, skills, MCP, herramientas y vídeos.
- Fichas de detalle para entidades y noticias.
- Modo oscuro y modo claro con persistencia en `localStorage`.
- Panel de administración en `/ops/sources` para gestionar fuentes y canales de YouTube.
- Sitemap, RSS, `llms.txt`, JSON-LD, hreflang y metadatos SEO.
- Edición diaria generada por el Daily Builder y publicada en `/radar/[fecha]`.

## Stack completo

### Diseño y frontend

| Tecnología | Uso |
|---|---|
| Next.js 16 (App Router) | Web, rutas, server components, route handlers, ISR y revalidación |
| React 19 | Componentes de interfaz y estado cliente |
| TypeScript | Tipado de datos y componentes |
| Tailwind CSS 3 | Sistema de utilidades y tokens visuales |
| `next/font` | Bitter (titulares), Geist (texto/UI) y Geist Mono (datos) |
| `next-themes` | Modo claro/oscuro persistente |
| Radix UI | Dropdowns, popovers y controles accesibles |
| Lucide | Iconografía |
| `next/og` + `sharp` | Open Graph dinámico e iconos |
| Google Stitch | Punto de partida del rediseño editorial |

### Datos y backend

| Tecnología | Uso |
|---|---|
| Supabase Postgres | Base de datos de producción |
| SQL + migraciones | Esquema, vistas, RLS, funciones y datos derivados |
| `postgres` (postgres.js) | Cliente SQL desde Next.js |
| Supabase Pooler | Conexión desde Vercel (transaction pooler, puerto `6543`) |
| RLS + `security_invoker` | Aislamiento de la API pública |
| Node test runner + `tsx` | Tests de lógica, scoring, auth, SEO y colectores |
| `bcryptjs` | Auth local del panel `/ops` |
| `nodemailer` | Recuperación de acceso del panel |
| Vercel OIDC | Proxy seguro para Skills.sh |

### Colectores y automatización

| Tecnología | Uso |
|---|---|
| n8n | Orquestación de colectores y Daily Builder |
| Docker Compose | n8n + Postgres local |
| GitHub API | Repositorios, estrellas, releases y actividad |
| Skills.sh | Catálogo e instalaciones de skills |
| MCP Registry | Servidores Model Context Protocol |
| OpenRouter | Catálogo de modelos, precios y contexto |
| YouTube Data API | Canales, vídeos, métricas y duración |
| Hacker News API | Señal comunitaria y métricas |
| RSS/Atom oficial | Noticias de fuentes primarias |
| Groq | Análisis y resúmenes editoriales en los workflows |
| Vercel Revalidate API | Invalidación de la web tras publicar una edición |

### SEO y distribución

- Metadatos por página y por idioma (`es`/`en`).
- `hreflang` y canonical.
- JSON-LD: `Organization`, `WebSite`, `NewsArticle`, `TechArticle`, `BreadcrumbList` y `ItemList`.
- `sitemap.xml` con páginas curadas.
- `rss.xml` con noticias indexables.
- `llms.txt` para descubrimiento por agentes.
- `robots.txt` con reglas para crawlers de IA.
- Open Graph dinámico para home, entidades y noticias.

## Arquitectura

```text
GitHub API ─┐
Skills.sh ──┤
MCP Registry├─→ n8n collectors ─→ Postgres ─→ Daily Builder ─→ radar_daily
OpenRouter ─┤                         │                              │
YouTube ────┤                         │                              ▼
RSS/News ───┤                         │                    /api/revalidate
HN API ─────┘                         │                              │
                                      ▼                              ▼
                              Next.js (Vercel) ─────────────→ aidevradar.com
```

Flujo diario:

1. Los colectores leen fuentes oficiales y APIs.
2. Normalizan los datos y actualizan `radar_items`, `radar_metrics`, `news_*`, `youtube_*` y `tool_*`.
3. El scoring calcula Radar Score, señal, hype y niveles de confianza.
4. El Daily Builder elige la selección editorial, genera el resumen y escribe `radar_daily`.
5. Llama a `/api/revalidate` para refrescar la web.
6. Next.js sirve la edición, el archivo y las fichas.

## Mapa del repositorio

```text
.
├─ ai-development-radar/          # Web Next.js
│  ├─ app/                        # Rutas App Router
│  ├─ components/radar/           # UI del radar y del sistema editorial
│  ├─ lib/                        # Datos, scoring, SEO, auth, i18n y utilidades
│  ├─ public/brand/               # Logo SVG, favicon y variantes claro/oscuro
│  └─ scripts/                    # Utilidades y collector de noticias
├─ ai-radar-skills-api/           # API auxiliar de skills
├─ n8n/                           # Workflows y Docker Compose
├─ supabase/migrations/           # Esquema, RLS, vistas y funciones
├─ db/init/                       # Inicialización del Postgres local
├─ deploy/                        # Scripts de VPS, migraciones y workflows
├─ docs/                          # Design system, ops y notas de infraestructura
└─ scripts/                       # Automatización y parches de n8n
```

## Puesta en marcha local

### Requisitos

- Node.js 20+
- Docker Desktop
- Git

### 1. Web

```powershell
cd ai-development-radar
npm install
copy .env.example .env.local
npm run dev
```

Abre `http://localhost:3000`.

Para usar otro puerto:

```powershell
npm run dev -- -p 3001
```

### 2. Postgres + n8n local

```powershell
.\n8n\start.ps1
```

Esto levanta:

- Postgres local en `127.0.0.1:55432`
- n8n en `http://127.0.0.1:5678`
- Credenciales y workflows del radar

El `DATABASE_URL` local de ejemplo apunta a:

```text
postgres://radar:radar_dev_password@127.0.0.1:55432/radar
```

### 3. Variables de entorno

Nunca se suben valores reales al repositorio. Los nombres principales son:

```text
DATABASE_URL
NEXT_PUBLIC_SITE_URL
NEXT_PUBLIC_OPENROUTER_REF
NEXT_PUBLIC_PLAUSIBLE_DOMAIN
REVALIDATE_SECRET
RADAR_PROXY_SECRET
SKILLS_PROXY_URL
GITHUB_TOKEN
GROQ_API_KEY
OPENROUTER_API_KEY
YOUTUBE_API_KEY
OPS_SESSION_SECRET
OPS_BOOTSTRAP_OWNER_EMAIL
OPS_BOOTSTRAP_OWNER_PASSWORD
MAIL_FROM
RESEND_API_KEY
SMTP_HOST
SMTP_PORT
SMTP_USER
SMTP_PASS
```

En producción, Vercel usa el transaction pooler de Supabase en el puerto `6543`. En local se usa el Postgres de Docker en `55432` o el session pooler de Supabase en `5432`.

### 4. Base de datos

Las migraciones viven en `supabase/migrations/`. Para aplicar el esquema en local o en un proyecto Supabase:

```powershell
supabase db push
```

o ejecutando las migraciones en orden con `psql`.

Puntos importantes del esquema:

- `radar_items` y `radar_metrics` guardan catálogo e histórico.
- `radar_daily` guarda cada edición diaria.
- `radar_catalog` es la vista pública usada por la web.
- `news_stories`, `news_mentions`, `news_sources` y `news_metrics` cubren noticias.
- `youtube_channel_baselines` y `radar_video_snapshots` cubren vídeo.
- `tool_*` cubre herramientas, precios, planes y eventos.
- RLS activo en tablas públicas y vistas con `security_invoker=true`.

### 5. Revisión de skills

El colector diario de n8n (`ai-radar-skills-collector`, 07:05 Europe/Madrid) trae los skills en tendencia desde skills.sh, elimina duplicados, actualiza `radar_items` y guarda las instalaciones del día en `radar_metrics`.

El contenido editorial se completa con:

```powershell
cd ai-development-radar
npm run skills:refresh
```

`skills:refresh` ejecuta cuatro pasos idempotentes:

1. `skills:enrich:missing`: lee la página pública de cada skill, extrae el `SKILL.md` y pide a Groq (`openai/gpt-oss-120b`) un resumen, un "por qué importa" y tres casos de uso.
2. `skills:translate:missing`: traduce resumen, rationale y casos de uso al español (`openai/gpt-oss-20b`).
3. `skills:clean`: normaliza el texto en ambos idiomas y convierte los casos de uso en arrays JSON.
4. `skills:classify`: asigna una categoría estable (Diseño y UI, Testing, Cloud, Vídeo, Anti-slop, etc.).

La web sirve el contenido en español o inglés según el selector de idioma: `ai_summary_es`, `why_it_matters_es` y `main_use_cases_es` para `es`, y los campos base para `en`.

La clasificación también detecta los agentes compatibles documentados (`claude`, `gemini`, `grok`, `opencode`, `codex`, `cursor`) y los guarda en `radar_items.skill_systems`.

### 6. Revisión de herramientas

La ficha editorial y los precios de Tools se generan con:

```powershell
cd ai-development-radar
npm run tools:analyze            # solo pendientes
npm run tools:analyze -- --force # recalcular todo
npm run tools:analyze -- --slug=claude-code --debug
```

El script `scripts/analyze-tools.mjs` lee la home, la página de precios y la documentación oficial de cada herramienta (solo acepta la fuente si el dominio o el título siguen siendo de la marca), pide a Gemini (`gemini-2.5-flash`) un resumen bilingüe, "por qué importa", casos de uso, categoría, veredicto y señales de utilidad, y extrae los planes con precios literales. Después guarda `tool_plans`, actualiza `radar_items` y deja que la vista `radar_scores` calcule el Radar Score con los pesos de Tools (utilidad 30, adopción 20, actualizaciones 15, precio/valor 15, madurez 10, comunidad 5, documentación 5).

Los logos y la imagen de cabecera se extraen de la web oficial con:

```powershell
npm run tools:visuals           # solo herramientas sin logo o cabecera
npm run tools:visuals -- --force
```

`scripts/enrich-tool-visuals.mjs` busca `og:image`, `apple-touch-icon` y favicons, descarga los originales y los normaliza con `sharp` en `public/tools/hero/<slug>.webp` y `public/tools/logo/<slug>.webp`. Nunca se enlazan imágenes de terceros en caliente: la web sirve siempre los archivos locales. Para cada cabecera se calcula además `hero_color` muestreando los bordes de la imagen: la ficha usa ese color para completar el ancho de pantalla y centrar la imagen sin recortarla. Si no hay imagen de cabecera se usa un degradado editorial con el logo de marca.

Las herramientas de código abierto sin precio público se marcan como `OPEN_SOURCE`, `BYOK` o `SELF_HOSTED_FREE`, y las de precio a medida como `ENTERPRISE`.

### 7. Tests

```powershell
cd ai-development-radar
npm run typecheck
npm test
npm run lint
```

## Producción

### Vercel

- Proyecto: `ensilvestre-6788s-projects/ai-development-radar`
- Región de funciones: `cdg1`
- Dominio: `https://aidevradar.com`
- Build: `next build`
- Variables: `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `REVALIDATE_SECRET`, `RADAR_PROXY_SECRET`, `GROQ_API_KEY`

### Supabase

- Proyecto: `aitfyczmsncskujcdveh`
- Región: `eu-west-3`
- Uso: Postgres para la web, colectores y métricas.
- La web no usa Supabase Auth; el panel `/ops` tiene auth local con sesiones en Postgres.

### n8n

- Local: `http://127.0.0.1:5678`
- Workflows: GitHub, Skills, MCP, LLM, YouTube, Tools, News, News Signal Refresh y Daily Builder.
- El Daily Builder publica la edición y llama a `/api/revalidate`.
- Los schedules no están activos 24/7 en local. Para producción continua, n8n debe vivir en un VPS o en un servicio siempre encendido.

## Panel de administración

Rutas:

- `/ops/tools`: gestión de herramientas.
- `/ops/sources`: fuentes de noticias, canales y búsquedas de YouTube.

El acceso usa credenciales propias y cookies `httpOnly`. No hay login público de Supabase.

## Decisiones de producto

- Cada edición diaria se guarda completa en `radar_daily` (fecha, portada y arrays de repos, skills, MCP, modelos, vídeos, tools y precios). `/hemeroteca` permite elegir una fecha y recuperar esa portada con enlaces a su contenido; `/radar` mantiene la vista en lista.
- Solo se indexan páginas con contenido propio y evidencia: noticias verificadas, modelos frontier y fichas con análisis.
- Las comparativas y los tests se publican con el mismo prompt y el mismo skill en distintos modelos.
- El Impact Score de noticias no se muestra públicamente; el estado se comunica con una etiqueta.
- El diseño prioriza jerarquía editorial, datos en mono y hairlines frente a tarjetas y efectos.

## Limitaciones conocidas

- `www.aidevradar.com` sigue con certificado pendiente; el apex funciona.
- Vercel Hobby no es comercial; para monetizar hace falta Pro u otro hosting.
- n8n local no está disponible 24/7.
- News Signal Refresh falla en el nodo `HN newstories`; el colector de noticias sí funciona.
- La home reduce consultas y cachea 30 s para evitar saturar el pooler de Supabase.

## Créditos

- Diseño editorial: exportación de Google Stitch, adaptada a Next.js y Tailwind.
- Tipografías: Bitter, Geist y Geist Mono (Google Fonts).
- Datos: GitHub, Skills.sh, MCP Registry, OpenRouter, YouTube, Hacker News y fuentes oficiales.
