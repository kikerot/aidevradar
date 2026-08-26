/**
 * One-shot: create the first ops owner if none exists.
 *
 *   cd ai-development-radar
 *   npx tsx --env-file=../.env scripts/bootstrap-ops-owner.ts
 */
import postgres from "postgres";
import { assertPasswordPolicy, hashPassword } from "../lib/auth/password";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("Missing DATABASE_URL");
    process.exit(1);
  }
  const email = (process.env.OPS_BOOTSTRAP_OWNER_EMAIL || "").trim().toLowerCase();
  const password = process.env.OPS_BOOTSTRAP_OWNER_PASSWORD || "";
  if (!email || !password) {
    console.error("Set OPS_BOOTSTRAP_OWNER_EMAIL and OPS_BOOTSTRAP_OWNER_PASSWORD");
    process.exit(1);
  }
  const policy = assertPasswordPolicy(password);
  if (policy) {
    console.error(policy);
    process.exit(1);
  }

  const sql = postgres(url, { max: 1, prepare: false });
  try {
    const owners = await sql<{ n: number }[]>`
      select count(*)::int as n from public.ops_users where role = 'owner'
    `;
    if ((owners[0]?.n ?? 0) > 0) {
      console.error("An owner already exists; refusing to bootstrap");
      process.exit(1);
    }

    const passwordHash = await hashPassword(password);
    await sql`
      insert into public.ops_users (email, password_hash, role, active)
      values (${email}, ${passwordHash}, 'owner', true)
    `;
    console.log(`Owner created: ${email}`);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
