import { newsOpenGraphImage } from "@/lib/og/news-image";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "AI Dev Radar news";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return newsOpenGraphImage(slug);
}
