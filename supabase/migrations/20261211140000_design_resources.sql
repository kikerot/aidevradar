-- "Siempre a mano": recursos de diseño con IA vistos en redes sociales,
-- verificados a mano y etiquetados. Se muestran en la home y en /recursos.
-- Gestionables desde /ops/resources.

create table if not exists public.design_resources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  url text not null,
  tagline_es text,
  tagline_en text,
  description_es text,
  description_en text,
  pricing text not null default 'freemium',
  tags text[] not null default '{}',
  source_label text,
  source_url text,
  sort_order integer not null default 100,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint design_resources_pricing_check
    check (pricing in ('gratis', 'freemium', 'de_pago'))
);

comment on table public.design_resources is
  'Recursos de diseño con IA curados desde redes sociales. pricing: gratis | freemium | de_pago.';
comment on column public.design_resources.tags is
  'Etiquetas canónicas sin tilde: diseno, visual, prompt, tipos, herramienta.';
comment on column public.design_resources.pricing is
  'gratis | freemium | de_pago. Responde a "¿es de pago?" para el filtro.';

create index if not exists design_resources_active_order_idx
  on public.design_resources (active, sort_order, name);

alter table public.design_resources enable row level security;

revoke all on table public.design_resources from anon, authenticated;
grant select, insert, update, delete on table public.design_resources to service_role;

insert into public.design_resources
  (slug, name, url, tagline_es, tagline_en, description_es, description_en,
   pricing, tags, source_label, source_url, sort_order)
values
  (
    'recordmee',
    'Recordmee',
    'https://recordmee.com/',
    'Galería de inspiración de diseño web por sectores, con sección de agentes de IA.',
    'Sector-by-sector web design inspiration gallery, with an AI agents section.',
    'Galería de inspiración de diseño web organizada por industria (3D, Agency, AI Product, SaaS, Real Estate…) con una sección "AI Agents" e inspiración diaria. De pago: pago único (unos $20 en promo, $90 en precio normal).',
    'Web design inspiration gallery organized by industry (3D, Agency, AI Product, SaaS, Real Estate…) with an "AI Agents" section and daily inspiration. Paid: one-time purchase (about $20 on promo, $90 regular).',
    'de_pago',
    array['diseno', 'visual', 'herramienta'],
    'X · @brunosolenne',
    'https://x.com/brunosolenne/status/2130381591000014930',
    1
  ),
  (
    'motionsites',
    'MotionSites',
    'https://motionsites.ai/',
    'Biblioteca de diseños copy-paste y 900+ prompts para webs 3D y con scroll animado.',
    'Copy-paste design library and 900+ prompts for 3D and scroll-animated sites.',
    'Biblioteca de diseños copy-paste y más de 900 prompts para generar webs 3D y con animación al hacer scroll; los pegas en Claude y publicas. Freemium: registro gratis + plan "Unlimited" de pago.',
    'Copy-paste design library with 900+ prompts for 3D and scroll-animated sites; paste them into Claude and ship. Freemium: free sign-up + paid "Unlimited" plan.',
    'freemium',
    array['prompt', 'diseno', 'visual', 'herramienta'],
    'X · @brunosolenne',
    'https://x.com/brunosolenne/status/2130381591000014930',
    2
  ),
  (
    'motionsites-studio',
    'MotionSites Studio',
    'https://studio.motionsites.ai/',
    'Editor de webs en el navegador: montas y editas la web entera sin instalar nada.',
    'In-browser website editor: build and edit a whole site without installing anything.',
    'Editor que monta y edita la web entera desde el navegador ("Make your website look designed"), sin instalar nada. Freemium: plan de pago con descuento, con registro.',
    'Editor that builds and edits a whole website from the browser ("Make your website look designed"), no install needed. Freemium: discounted paid plan, with sign-up.',
    'freemium',
    array['herramienta', 'diseno'],
    'X · @brunosolenne',
    'https://x.com/brunosolenne/status/2130381591000014930',
    3
  ),
  (
    'recent-design',
    'Recent.design',
    'https://recent.design/',
    'Galería de inspiración de diseño: webs, vídeos de lanzamiento, OG images e iconos. Gratis.',
    'Design inspiration gallery: websites, launch videos, OG images and icons. Free.',
    'Galería gratuita de inspiración de diseño: webs, vídeos de lanzamiento, OG images, capturas de apps e iconos, más secciones de tools, skills y jobs. Gratis, sostenida por sponsors.',
    'Free design inspiration gallery: websites, launch videos, OG images, app screenshots and icons, plus tools, skills and jobs sections. Free, sponsor-supported.',
    'gratis',
    array['diseno', 'visual'],
    'X · @brunosolenne',
    'https://x.com/brunosolenne/status/2130381591000014930',
    4
  ),
  (
    'land-book',
    'Land-book',
    'https://land-book.com/',
    'Galería curada de landing pages ordenadas por industria, estilo y tipografía.',
    'Curated landing page gallery organized by industry, style and typography.',
    'Galería curada de inspiración de landing pages y websites, ordenada por industria, estilo, tipografía, color y plataforma, actualizada a diario. Freemium: Basic gratis + PRO $6/mes.',
    'Curated landing page and website inspiration gallery, organized by industry, style, typography, color and platform, updated daily. Freemium: free Basic + $6/mo PRO.',
    'freemium',
    array['diseno', 'visual'],
    'X · @brunosolenne',
    'https://x.com/brunosolenne/status/2130381591000014930',
    5
  ),
  (
    'font-in-logo',
    'Font in Logo',
    'https://www.fontinlogo.com/',
    'Identifica la tipografía de los logos de marcas famosas y genera tu texto en el navegador.',
    'Identifies the typeface behind famous brand logos and generates your text in-browser.',
    'Directorio que identifica la tipografía de los logos de marcas conocidas (Nike, Netflix, Star Wars…) con generador de texto/logo en el navegador. Freemium: gratis + plan Pro.',
    'Directory identifying the typeface behind well-known brand logos (Nike, Netflix, Star Wars…) with an in-browser text/logo generator. Freemium: free + Pro plan.',
    'freemium',
    array['tipos', 'diseno', 'herramienta'],
    'X · @brunosolenne',
    'https://x.com/brunosolenne/status/2130381591000014930',
    6
  )
on conflict (slug) do nothing;
