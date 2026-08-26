const DENY = [
  /\bcelebrity\b/i,
  /\bstock price\b/i,
  /\bshares (surge|plunge|soar)\b/i,
  /\bhollywood\b/i,
  /\bclickbait\b/i,
];

const ALLOW = [
  /\bapis?\b/i,
  /\bsdks?\b/i,
  /\bgpus?\b/i,
  /\binference\b/i,
  /\bmodels?\b/i,
  /\bagents?\b/i,
  /\bmcp\b/i,
  /\bdevelopers?\b/i,
  /\bopen.?source\b/i,
  /\bcloud\b/i,
  /\binfrastructure\b/i,
  /\bhardware\b/i,
  /\bchips?\b/i,
  /\bllms?\b/i,
  /\bgpt\b/i,
  /\bcuda\b/i,
  /\bcodex\b/i,
  /\bworkers?\b/i,
];

export function mentionUniqueKey(sourceId: string, normalizedUrl: string): string {
  return `${sourceId}::${normalizedUrl}`;
}

export function passesNewsPrefilter(input: {
  title: string;
  description?: string | null;
  ageHours?: number | null;
  freshnessHours?: number;
}): boolean {
  const maxAge = input.freshnessHours ?? 72;
  if (input.ageHours != null && input.ageHours > maxAge) return false;
  const text = `${input.title}\n${input.description ?? ""}`;
  if (DENY.some((re) => re.test(text))) return false;
  if (!ALLOW.some((re) => re.test(text))) return false;
  return true;
}
