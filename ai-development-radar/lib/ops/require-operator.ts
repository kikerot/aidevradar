import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isOpsOperatorEmail } from "@/lib/ops/allowlist";

export type OperatorSession = {
  email: string;
  userId: string;
};

export class OpsAuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function emailFromClaims(claims: Record<string, unknown> | null | undefined): string | null {
  if (!claims) return null;
  const email = claims.email;
  return typeof email === "string" ? email : null;
}

export async function requireOperator(): Promise<OperatorSession> {
  let supabase;
  try {
    supabase = await createClient();
  } catch {
    throw new OpsAuthError("Auth unavailable", 503);
  }

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    redirect("/auth/login?next=/ops/tools");
  }

  const claims = data.claims as Record<string, unknown>;
  const email = emailFromClaims(claims);
  const userId = typeof claims.sub === "string" ? claims.sub : "";

  if (!email || !isOpsOperatorEmail(email)) {
    throw new OpsAuthError("Forbidden", 403);
  }

  return { email, userId };
}

/** Layout-friendly: redirect instead of throw for non-operators. */
export async function requireOperatorOrRedirect(): Promise<OperatorSession> {
  try {
    return await requireOperator();
  } catch (err) {
    if (err instanceof OpsAuthError && err.status === 403) {
      redirect("/auth/login?error=ops_forbidden");
    }
    throw err;
  }
}
