import "server-only";
import { redirect } from "next/navigation";
import {
  findUserBySessionToken,
  readSessionCookie,
  type OpsUser,
} from "@/lib/auth/session";

export type OperatorSession = {
  email: string;
  userId: string;
  role: "owner" | "operator";
};

export class OpsAuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function currentUser(): Promise<OpsUser | null> {
  const token = await readSessionCookie();
  if (!token) return null;
  return findUserBySessionToken(token);
}

export async function requireOperator(): Promise<OperatorSession> {
  const user = await currentUser();
  if (!user) {
    redirect("/auth/login?next=/ops/tools");
  }
  return { email: user.email, userId: user.id, role: user.role };
}

export async function requireOwner(): Promise<OperatorSession> {
  const op = await requireOperator();
  if (op.role !== "owner") {
    throw new OpsAuthError("Forbidden", 403);
  }
  return op;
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

export async function requireOwnerOrRedirect(): Promise<OperatorSession> {
  try {
    return await requireOwner();
  } catch (err) {
    if (err instanceof OpsAuthError && err.status === 403) {
      redirect("/ops/tools?error=owner_only");
    }
    throw err;
  }
}

export async function getOptionalOperator(): Promise<OperatorSession | null> {
  const user = await currentUser();
  if (!user) return null;
  return { email: user.email, userId: user.id, role: user.role };
}
