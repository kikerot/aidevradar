-- "Siempre a mano": SEO descriptions, logo local y el nuevo recurso Refero Styles.
-- Añade seo_description (es/en) y logo_url (ruta local en /public) a design_resources.

alter table public.design_resources
  add column if not exists seo_description_es text,
  add column if not exists seo_description_en text,
  add column if not exists logo_url text;

comment on column public.design_resources.seo_description_es is
  'Descripción SEO concisa (~155 caracteres) para JSON-LD y metadatos.';
comment on column public.design_resources.logo_url is
  'Ruta local del logo en /public (p. ej. /resources/logo/recordmee.svg). Se sirve localmente, nunca en caliente.';

-- --- Backfill: SEO + logo para los 6 existentes -------------------------------
update public.design_resources set
  seo_description_es = 'Galería de inspiración de diseño web por sectores (3D, SaaS, AI Product) con sección de agentes de IA. Pago único.',
  seo_description_en = 'Sector-by-sector web design inspiration gallery (3D, SaaS, AI Product) with an AI agents section. One-time purchase.',
  logo_url = '/resources/logo/recordmee.svg',
  updated_at = now()
where slug = 'recordmee';

update public.design_resources set
  seo_description_es = '900+ prompts y diseños copy-paste para crear webs 3D y con animación al hacer scroll con Claude. Plan gratis y Unlimited.',
  seo_description_en = '900+ prompts and copy-paste designs for 3D and scroll-animated sites with Claude. Free and Unlimited plans.',
  logo_url = '/resources/logo/motionsites.png',
  updated_at = now()
where slug = 'motionsites';

update public.design_resources set
  seo_description_es = 'Editor de webs en el navegador: monta y edita sitios completos sin instalar nada. Freemium.',
  seo_description_en = 'In-browser website editor to build and edit full sites with no install. Freemium.',
  logo_url = '/resources/logo/motionsites-studio.png',
  updated_at = now()
where slug = 'motionsites-studio';

update public.design_resources set
  seo_description_es = 'Galería gratuita de inspiración de diseño: webs, vídeos de lanzamiento, OG images e iconos, curada a diario.',
  seo_description_en = 'Free design inspiration gallery: websites, launch videos, OG images and icons, curated daily.',
  logo_url = '/resources/logo/recent-design.svg',
  updated_at = now()
where slug = 'recent-design';

update public.design_resources set
  seo_description_es = 'Galería curada de landing pages ordenadas por industria, estilo y tipografía. Plan gratis y PRO $6/mes.',
  seo_description_en = 'Curated landing page gallery by industry, style and typography. Free plan and $6/mo PRO.',
  logo_url = '/resources/logo/land-book.svg',
  updated_at = now()
where slug = 'land-book';

update public.design_resources set
  seo_description_es = 'Identifica la tipografía de los logos de marcas famosas y genera tu texto/logo en el navegador.',
  seo_description_en = 'Identify the typeface behind famous brand logos and generate your own text/logo in-browser.',
  logo_url = '/resources/logo/font-in-logo.svg',
  updated_at = now()
where slug = 'font-in-logo';

-- --- Nuevo recurso: Refero Styles -------------------------------------------
insert into public.design_resources
  (slug, name, url, tagline_es, tagline_en, description_es, description_en,
   seo_description_es, seo_description_en, pricing, tags, source_label, source_url,
   logo_url, sort_order)
values (
  'refero-styles',
  'Refero Styles',
  'https://styles.refero.design/',
  '2.000+ sistemas de diseño legibles por IA (DESIGN.md) para Cursor, Claude Code y Codex.',
  '2,000+ AI-readable design systems (DESIGN.md) for Cursor, Claude Code and Codex.',
  'Biblioteca de 2.000+ sistemas de diseño legibles por IA de webs de producto líderes. Abre cualquier estilo para ver colores, tipografía, espaciado y componentes, y descarga un DESIGN.md listo para usar en Cursor, Claude Code, Codex, v0 o Lovable. Gratis (beta), con nuevos estilos cada semana.',
  'Library of 2,000+ AI-readable design systems from leading product websites. Open any style for colors, typography, spacing and components, and grab a DESIGN.md ready to use in Cursor, Claude Code, Codex, v0 or Lovable. Free (beta), new styles added weekly.',
  '2.000+ sistemas de diseño legibles por IA en DESIGN.md: colores, tipografía y componentes para Cursor, Claude Code y Codex.',
  '2,000+ AI-readable design systems as DESIGN.md: colors, typography and components for Cursor, Claude Code and Codex.',
  'gratis',
  array['diseno', 'prompt', 'herramienta'],
  null,
  null,
  '/resources/logo/refero-styles.svg',
  7
)
on conflict (slug) do update set
  name = excluded.name,
  url = excluded.url,
  tagline_es = excluded.tagline_es,
  tagline_en = excluded.tagline_en,
  description_es = excluded.description_es,
  description_en = excluded.description_en,
  seo_description_es = excluded.seo_description_es,
  seo_description_en = excluded.seo_description_en,
  pricing = excluded.pricing,
  tags = excluded.tags,
  logo_url = excluded.logo_url,
  sort_order = excluded.sort_order,
  updated_at = now();
