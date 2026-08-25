import {
  VERIFICATION_WINDOWS_DAYS,
  type VerificationStatus,
} from "@/lib/tools/constants";

const DAY_MS = 86_400_000;

export function daysSince(
  verifiedAt: Date | string,
  now: Date = new Date(),
): number {
  const from = verifiedAt instanceof Date ? verifiedAt : new Date(verifiedAt);
  return (now.getTime() - from.getTime()) / DAY_MS;
}

export function verificationStatus(input: {
  verifiedAt?: Date | string | null;
  lastCheckFailed?: boolean | null;
  now?: Date;
}): VerificationStatus {
  if (input.lastCheckFailed) return "SOURCE_UNAVAILABLE";
  if (input.verifiedAt == null || input.verifiedAt === "") return "UNVERIFIED";

  const elapsed = daysSince(input.verifiedAt, input.now ?? new Date());
  if (!Number.isFinite(elapsed) || elapsed < 0) return "UNVERIFIED";
  if (elapsed <= VERIFICATION_WINDOWS_DAYS.verifiedMax) return "VERIFIED";
  if (elapsed <= VERIFICATION_WINDOWS_DAYS.recentlyVerifiedMax) {
    return "RECENTLY_VERIFIED";
  }
  return "STALE";
}
