import { redirect } from "next/navigation";
import { getOptionalOperator } from "@/lib/ops/require-operator";

/** Demo route: redirects operators to ops; others to login. */
export default async function ProtectedPage() {
  const op = await getOptionalOperator();
  if (op) redirect("/ops/tools");
  redirect("/auth/login?next=/ops/tools");
}
