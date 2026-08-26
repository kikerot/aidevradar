export function parseOpsOperatorEmails(raw: string | undefined | null): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length > 0 && part.includes("@"));
}

export function isOpsOperatorEmail(
  email: string | null | undefined,
  allowlistRaw: string | undefined | null = process.env.OPS_OPERATOR_EMAILS,
): boolean {
  if (!email) return false;
  const allow = parseOpsOperatorEmails(allowlistRaw);
  if (allow.length === 0) return false;
  return allow.includes(email.trim().toLowerCase());
}
