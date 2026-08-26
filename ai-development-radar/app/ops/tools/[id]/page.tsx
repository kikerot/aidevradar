import Link from "next/link";
import { notFound } from "next/navigation";
import { getOpsToolById, listToolCategories } from "@/lib/ops/tools-queries";
import { PricingSourceForm } from "@/components/radar/ops/pricing-source-form";
import { PublishControls } from "@/components/radar/ops/publish-controls";
import { CategoryPicker } from "@/components/radar/ops/category-picker";
import { CategoryManager } from "@/components/radar/ops/category-manager";
import { SourceStatus } from "@/components/radar/ops/source-status";
import { CheckNowButton } from "@/components/radar/ops/check-now-button";

export default async function OpsToolEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [tool, categories] = await Promise.all([getOpsToolById(id), listToolCategories()]);
  if (!tool) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/ops/tools" className="text-sm text-zinc-500 hover:text-signal">
            ← Lista
          </Link>
          <h2 className="mt-2 text-xl font-semibold">{tool.name}</h2>
          <p className="text-sm text-zinc-500">{tool.slug}</p>
        </div>
        <PublishControls toolId={tool.id} status={tool.publish_status} />
      </div>

      {tool.short_description ? (
        <p className="text-sm text-zinc-400">{tool.short_description}</p>
      ) : null}

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-zinc-200">Fuente de precios</h3>
        <PricingSourceForm
          toolId={tool.id}
          initialUrl={tool.pricing_url}
          authoritative={tool.authoritative}
        />
        <SourceStatus
          status={tool.source_status}
          error={tool.source_error}
          lastChecked={tool.last_checked_at}
          authoritative={tool.authoritative}
          httpStatus={tool.http_status}
        />
        <CheckNowButton toolId={tool.id} />
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-zinc-200">Categorías de uso</h3>
        <CategoryPicker
          toolId={tool.id}
          categories={categories}
          primary={tool.category}
          secondary={tool.categories}
        />
        <CategoryManager />
      </section>
    </div>
  );
}
