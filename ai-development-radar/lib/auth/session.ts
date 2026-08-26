import "server-only";
import { cookies } from "next/headers";
import { getSql, withDbTimeout } from "@/lib/db";
import {
  generateRawToken,
  hashToken,
  sessionExpiry,
} from "@/lib/auth/tokens";

export const OPS_SESSION_COOKIE = "radar_ops_session";

export type OpsRole = "owner" | "operator";

export type OpsUser = {
  id: string;
  email: string;
  role: OpsRole;
  active: boolean;
};

export {
  SESSION_TTL_SHORT_MS,
  SESSION_TTL_REMEMBER_MS,
  hashToken,
  generateRawToken,
  sessionExpiry,
} from "@/lib/auth/tokens";

export async function createSession(
  userId: string,
  rememberMe: boolean,
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateRawToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = sessionExpiry(rememberMe);
  const sql = getSql();
  await sql`
    insert into public.ops_sessions (user_id, token_hash, expires_at, remember_me)
    values (${userId}::uuid, ${tokenHash}, ${expiresAt}, ${rememberMe})
  `;
  return { rawToken, expiresAt };
}

export async function findUserBySessionToken(rawToken: string): Promise<OpsUser | null> {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const sql = getSql();
  const rows = await withDbTimeout(
    () => sql<OpsUser[]>`
      select u.id::text, u.email, u.role, u.active
      from public.ops_sessions s
      join public.ops_users u on u.id = s.user_id
      where s.token_hash = ${tokenHash}
        and s.expires_at > now()
        and u.active = true
        and u.role in ('owner', 'operator')
      limit 1
    `,
    [] as OpsUser[],
  );
  const user = rows[0] ?? null;
  if (user) {
    await withDbTimeout(async () => {
      await sql`
        update public.ops_sessions
        set last_seen_at = now()
        where token_hash = ${tokenHash}
      `;
      return true;
    }, false);
  }
  return user;
}

export async function revokeSessionByToken(rawToken: string): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  const sql = getSql();
  await withDbTimeout(async () => {
    await sql`delete from public.ops_sessions where token_hash = ${tokenHash}`;
    return true;
  }, false);
}

export async function revokeAllSessionsForUser(userId: string): Promise<void> {
  const sql = getSql();
  await withDbTimeout(async () => {
    await sql`delete from public.ops_sessions where user_id = ${userId}::uuid`;
    return true;
  }, false);
}

export async function setSessionCookie(rawToken: string, expiresAt: Date): Promise<void> {
  const jar = await cookies();
  jar.set(OPS_SESSION_COOKIE, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(OPS_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function readSessionCookie(): Promise<string | undefined> {
  const jar = await cookies();
  return jar.get(OPS_SESSION_COOKIE)?.value;
}
