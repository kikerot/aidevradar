import Link from "next/link";
import { getAllDesignResources } from "@/lib/radar/server";
import { ResourcesManager } from "@/components/radar/ops/resources-manager";

function toClientData<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, nested) => (typeof nested === "bigint" ? Number(nested) : nested)),
  ) as T;
}

export default async function OpsResourcesPage() {
  const resources = await getAllDesignResources();

  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-500">
        <Link href="/recursos" className="text-zinc-300 hover:text-signal">
          Ver sección pública &ldquo;Siempre a mano&rdquo;
        </Link>
      </p>
      <ResourcesManager resources={toClientData(resources)} />
    </div>
  );
}
