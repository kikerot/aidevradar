import Link from "next/link";
import { requireOwnerOrRedirect } from "@/lib/ops/require-operator";
import { UsersManager } from "@/components/radar/ops/users-manager";

export default async function OpsUsersPage() {
  await requireOwnerOrRedirect();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/ops/tools" className="text-sm text-zinc-500 hover:text-signal">
          ← Tools
        </Link>
        <h2 className="mt-2 text-xl font-semibold">Operadores</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Solo el owner puede crear cuentas. El primer owner se crea con el script de bootstrap.
        </p>
      </div>
      <UsersManager />
    </div>
  );
}
