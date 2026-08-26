import Link from "next/link";
import { listOpsTools, type OpsListFilter } from "@/lib/ops/tools-queries";
import { ToolsList } from "@/components/radar/ops/tools-list";

const FILTERS = new Set(["all", "missing_source", "needs_category", "candidate", "published"]);

export default async function OpsToolsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const params = await searchParams;
  const raw = params.filter || "all";
  const filter = (FILTERS.has(raw) ? raw : "all") as OpsListFilter;
  const items = await listOpsTools(filter);

  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-500">
        <Link href="/tools" className="text-zinc-300 hover:text-signal">
          Ver directorio público
        </Link>
      </p>
      <ToolsList items={items} filter={filter} />
    </div>
  );
}
