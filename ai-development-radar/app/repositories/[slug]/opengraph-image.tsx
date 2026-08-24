import { entityOpenGraphImage } from "@/lib/og/entity-image";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "AI Dev Radar repository";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return entityOpenGraphImage("repo", slug);
}
