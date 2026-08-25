import { aliasKey, type ToolAliasKind } from "@/lib/tools/canonicalize";

export type ToolIdentityRow = {
  id: string;
  firstSeen: string;
};

/**
 * Alias unique conflict: keep the earliest first_seen identity.
 * Incoming catalog rows are never a second public tool.
 */
export function resolveAliasConflict(input: {
  existing: ToolIdentityRow;
  incomingFirstSeen?: string | null;
  incomingId?: string | null;
}): {
  action: "use_existing" | "merge";
  keepId: string;
  absorbId: string | null;
  firstSeen: string;
} {
  const incomingSeen = input.incomingFirstSeen ?? input.existing.firstSeen;
  const keepExisting =
    Date.parse(input.existing.firstSeen) <= Date.parse(incomingSeen);
  if (!input.incomingId || input.incomingId === input.existing.id) {
    return {
      action: "use_existing",
      keepId: input.existing.id,
      absorbId: null,
      firstSeen: keepExisting ? input.existing.firstSeen : incomingSeen,
    };
  }
  return {
    action: "merge",
    keepId: keepExisting ? input.existing.id : input.incomingId,
    absorbId: keepExisting ? input.incomingId : input.existing.id,
    firstSeen: keepExisting ? input.existing.firstSeen : incomingSeen,
  };
}

export function normalizedAlias(kind: ToolAliasKind, value: string): string {
  return aliasKey(kind, value);
}
