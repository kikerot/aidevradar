import "server-only";
import { getSql, withDbTimeout } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { revokeAllSessionsForUser } from "@/lib/auth/session";
import {
  generateRawToken,
  hashResetToken,
  isResetExpired,
  resetExpiry,
} from "@/lib/auth/tokens";

export {
  hashResetToken,
  generateRawToken as generateResetRawToken,
  resetExpiry,
  isResetExpired,
} from "@/lib/auth/tokens";

export async function createPasswordReset(userId: string): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateRawToken();
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = resetExpiry();
  const sql = getSql();
  await sql`
    insert into public.ops_password_resets (user_id, token_hash, expires_at)
    values (${userId}::uuid, ${tokenHash}, ${expiresAt})
  `;
  return { rawToken, expiresAt };
}

export async function consumePasswordReset(
  rawToken: string,
  newPassword: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const tokenHash = hashResetToken(rawToken);
  const sql = getSql();
  const rows = await withDbTimeout(
    () => sql<{ id: string; user_id: string; expires_at: Date; used_at: Date | null }[]>`
      select id::text, user_id::text, expires_at, used_at
      from public.ops_password_resets
      where token_hash = ${tokenHash}
      limit 1
    `,
    [] as { id: string; user_id: string; expires_at: Date; used_at: Date | null }[],
  );
  const row = rows[0];
  if (!row || row.used_at || isResetExpired(new Date(row.expires_at))) {
    return { ok: false, error: "Enlace inválido o caducado" };
  }

  const passwordHash = await hashPassword(newPassword);
  const wrote = await withDbTimeout(async () => {
    await sql.begin(async (tx) => {
      await tx`
        update public.ops_password_resets
        set used_at = now()
        where id = ${row.id}::uuid and used_at is null
      `;
      await tx`
        update public.ops_users
        set password_hash = ${passwordHash},
            password_changed_at = now(),
            updated_at = now()
        where id = ${row.user_id}::uuid
      `;
      await tx`
        update public.ops_password_resets
        set used_at = coalesce(used_at, now())
        where user_id = ${row.user_id}::uuid and used_at is null
      `;
    });
    return true;
  }, false);

  if (!wrote) return { ok: false, error: "No se pudo actualizar la contraseña" };
  await revokeAllSessionsForUser(row.user_id);
  return { ok: true };
}
