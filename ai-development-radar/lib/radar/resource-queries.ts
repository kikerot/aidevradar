import { cache } from "react";
import "server-only";
import { getSql, withDbTimeout } from "@/lib/db";
import type { DesignResource } from "@/lib/radar/types";

/** Recursos activos ordenados a mano, para la home y la página pública /recursos.
 *  Casts timestamps to text so rows serialize cleanly across the RSC boundary. */
export const getActiveDesignResources = cache(async (): Promise<DesignResource[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select
        id, slug, name, url, tagline_es, tagline_en, description_es, description_en,
        seo_description_es, seo_description_en,
        pricing, tags, source_label, source_url, logo_url, votes, sort_order, active,
        created_at::text as created_at, updated_at::text as updated_at
      from public.design_resources
      where active = true
      order by sort_order asc, name asc
    `) as DesignResource[];
  }, [] as DesignResource[]);
});

/** Todos los recursos, incluidos inactivos. Solo para el panel /ops. */
export const getAllDesignResources = cache(async (): Promise<DesignResource[]> => {
  return withDbTimeout(async () => {
    const sql = getSql();
    return (await sql`
      select
        id, slug, name, url, tagline_es, tagline_en, description_es, description_en,
        seo_description_es, seo_description_en,
        pricing, tags, source_label, source_url, logo_url, votes, sort_order, active,
        created_at::text as created_at, updated_at::text as updated_at
      from public.design_resources
      order by sort_order asc, name asc
    `) as DesignResource[];
  }, [] as DesignResource[]);
});
