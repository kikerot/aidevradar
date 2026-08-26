"use server";

import { redirect } from "next/navigation";
import { getSql, withDbTimeout } from "@/lib/db";
import { assertPasswordPolicy, hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  clearSessionCookie,
  createSession,
  readSessionCookie,
  revokeSessionByToken,
  setSessionCookie,
} from "@/lib/auth/session";
import { createPasswordReset, consumePasswordReset } from "@/lib/auth/reset";
import { isMailConfigured, sendMail } from "@/lib/auth/mail";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { requireOwner } from "@/lib/ops/require-operator";

export type AuthActionResult =
  | { ok: true }
  | { ok: false; error: string };

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const GENERIC_LOGIN_ERROR = "Email o contraseña incorrectos";

export async function signIn(input: {
  email: string;
  password: string;
  rememberMe?: boolean;
  next?: string;
}): Promise<AuthActionResult> {
  const email = normalizeEmail(input.email);
  const limited = checkRateLimit(`signin:${email}`);
  if (!limited.ok) return limited;

  const sql = getSql();
  const rows = await withDbTimeout(
    () => sql<{ id: string; password_hash: string; active: boolean; role: string }[]>`
      select id::text, password_hash, active, role
      from public.ops_users
      where email = ${email}
      limit 1
    `,
    [] as { id: string; password_hash: string; active: boolean; role: string }[],
  );
  const user = rows[0];
  if (!user || !user.active || (user.role !== "owner" && user.role !== "operator")) {
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }
  const valid = await verifyPassword(input.password, user.password_hash);
  if (!valid) return { ok: false, error: GENERIC_LOGIN_ERROR };

  const rememberMe = Boolean(input.rememberMe);
  const { rawToken, expiresAt } = await createSession(user.id, rememberMe);
  await setSessionCookie(rawToken, expiresAt);

  const next =
    input.next && input.next.startsWith("/") && !input.next.startsWith("//")
      ? input.next
      : "/ops/tools";
  redirect(next);
}

export async function signOut(): Promise<void> {
  const token = await readSessionCookie();
  if (token) await revokeSessionByToken(token);
  await clearSessionCookie();
  redirect("/auth/login");
}

export async function requestPasswordReset(input: {
  email: string;
}): Promise<AuthActionResult> {
  const email = normalizeEmail(input.email);
  const limited = checkRateLimit(`reset:${email}`);
  if (!limited.ok) return limited;

  if (!isMailConfigured()) {
    return { ok: false, error: "Correo no configurado; no se puede enviar el reset" };
  }

  const sql = getSql();
  const rows = await withDbTimeout(
    () => sql<{ id: string; active: boolean }[]>`
      select id::text, active from public.ops_users where email = ${email} limit 1
    `,
    [] as { id: string; active: boolean }[],
  );
  const user = rows[0];
  // Generic success path when user missing/inactive — but only after mail check
  if (user?.active) {
    const { rawToken } = await createPasswordReset(user.id);
    const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
    const link = `${base}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;
    const sent = await sendMail({
      to: email,
      subject: "Restablecer contraseña — AI Dev Radar Ops",
      text: `Usa este enlace (válido 1 hora) para restablecer tu contraseña:\n\n${link}\n`,
      html: `<p>Usa este enlace (válido 1 hora) para restablecer tu contraseña:</p><p><a href="${link}">${link}</a></p>`,
    });
    if (!sent.ok) return sent;
  }

  return { ok: true };
}

export async function completePasswordReset(input: {
  token: string;
  password: string;
}): Promise<AuthActionResult> {
  const policy = assertPasswordPolicy(input.password);
  if (policy) return { ok: false, error: policy };
  if (!input.token.trim()) return { ok: false, error: "Enlace inválido o caducado" };

  const result = await consumePasswordReset(input.token.trim(), input.password);
  if (!result.ok) return result;
  return { ok: true };
}

export async function createOperator(input: {
  email: string;
  password: string;
}): Promise<AuthActionResult & { email?: string }> {
  await requireOwner();
  const email = normalizeEmail(input.email);
  const policy = assertPasswordPolicy(input.password);
  if (policy) return { ok: false, error: policy };
  if (!email || !email.includes("@")) return { ok: false, error: "Email inválido" };

  const passwordHash = await hashPassword(input.password);
  const sql = getSql();
  try {
    await sql`
      insert into public.ops_users (email, password_hash, role, active)
      values (${email}, ${passwordHash}, 'operator', true)
    `;
    return { ok: true, email };
  } catch {
    return { ok: false, error: "No se pudo crear (¿email duplicado?)" };
  }
}
