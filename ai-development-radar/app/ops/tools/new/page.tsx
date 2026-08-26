import Link from "next/link";
import { listToolCategories } from "@/lib/ops/tools-queries";
import { ToolCreateForm } from "@/components/radar/ops/tool-create-form";

export default async function OpsToolNewPage() {
  const categories = await listToolCategories();
  return (
    <div className="space-y-4">
      <Link href="/ops/tools" className="text-sm text-zinc-500 hover:text-signal">
        ← Lista
      </Link>
      <h2 className="text-xl font-semibold">Nueva tool (candidata)</h2>
      <ToolCreateForm categories={categories} />
    </div>
  );
}
