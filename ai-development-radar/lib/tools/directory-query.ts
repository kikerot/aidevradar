export const DIRECTORY_SORTS = ["radar", "trending", "updated", "price", "newest"] as const;
export const DIRECTORY_PRICING = [
  "free",
  "free_with_limits",
  "free_trial",
  "paid",
  "open_source",
  "self_hosted",
  "byok",
] as const;
export const DIRECTORY_STATUSES = [
  "ignore",
  "low_priority",
  "watch",
  "try",
  "must_try",
  "breakout",
] as const;

export type DirectorySort = (typeof DIRECTORY_SORTS)[number];
export type DirectoryPricing = (typeof DIRECTORY_PRICING)[number];
export type DirectoryStatus = (typeof DIRECTORY_STATUSES)[number];

export const DIRECTORY_PAGE_SIZE = 40;

export type DirectoryQuery = {
  category: string | null;
  pricing: DirectoryPricing | null;
  status: DirectoryStatus | null;
  openSource: boolean;
  selfHosted: boolean;
  provider: string | null;
  q: string | null;
  sort: DirectorySort;
  page: number;
};

export const DEFAULT_DIRECTORY_QUERY: DirectoryQuery = {
  category: null,
  pricing: null,
  status: null,
  openSource: false,
  selfHosted: false,
  provider: null,
  q: null,
  sort: "radar",
  page: 1,
};

const SORT_SET = new Set<string>(DIRECTORY_SORTS);
const PRICING_SET = new Set<string>(DIRECTORY_PRICING);
const STATUS_SET = new Set<string>(DIRECTORY_STATUSES);

const PRICING_LABEL_BY_FILTER: Record<DirectoryPricing, string> = {
  free: "FREE",
  free_with_limits: "FREE_WITH_LIMITS",
  free_trial: "FREE_TRIAL",
  paid: "PAID_ONLY",
  open_source: "OPEN_SOURCE",
  self_hosted: "SELF_HOSTED_FREE",
  byok: "BYOK",
};

function readParam(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
  key: string,
): string | null {
  if (input instanceof URLSearchParams) {
    const value = input.get(key);
    return value && value.trim() ? value.trim() : null;
  }
  const raw = input[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value && value.trim() ? value.trim() : null;
}

function asSort(value: string | null): DirectorySort {
  if (value && SORT_SET.has(value)) return value as DirectorySort;
  return "radar";
}

function asPricing(value: string | null): DirectoryPricing | null {
  if (value && PRICING_SET.has(value)) return value as DirectoryPricing;
  return null;
}

function asStatus(value: string | null): DirectoryStatus | null {
  if (value && STATUS_SET.has(value)) return value as DirectoryStatus;
  return null;
}

function asPage(value: string | null): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) return 1;
  return n;
}

function asFlag(value: string | null): boolean {
  return value === "1" || value === "true";
}

export function parseDirectoryQuery(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): DirectoryQuery {
  const qRaw = readParam(input, "q");
  const providerRaw = readParam(input, "provider");
  const categoryRaw = readParam(input, "category");
  return {
    category: categoryRaw ? categoryRaw.slice(0, 80) : null,
    pricing: asPricing(readParam(input, "pricing")),
    status: asStatus(readParam(input, "status")),
    openSource: asFlag(readParam(input, "open_source")),
    selfHosted: asFlag(readParam(input, "self_hosted")),
    provider: providerRaw ? providerRaw.slice(0, 80) : null,
    q: qRaw ? qRaw.slice(0, 120) : null,
    sort: asSort(readParam(input, "sort")),
    page: asPage(readParam(input, "page")),
  };
}

/** Any non-default directory param (including sort/page) means noindex. */
export function directoryImpliesNoindex(query: DirectoryQuery): boolean {
  return (
    query.category != null ||
    query.pricing != null ||
    query.status != null ||
    query.openSource ||
    query.selfHosted ||
    query.provider != null ||
    query.q != null ||
    query.sort !== DEFAULT_DIRECTORY_QUERY.sort ||
    query.page !== DEFAULT_DIRECTORY_QUERY.page
  );
}

export function pricingLabelForFilter(pricing: DirectoryPricing | null): string | null {
  return pricing ? PRICING_LABEL_BY_FILTER[pricing] : null;
}

export function directorySearchParams(query: DirectoryQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.category) params.set("category", query.category);
  if (query.pricing) params.set("pricing", query.pricing);
  if (query.status) params.set("status", query.status);
  if (query.openSource) params.set("open_source", "1");
  if (query.selfHosted) params.set("self_hosted", "1");
  if (query.provider) params.set("provider", query.provider);
  if (query.q) params.set("q", query.q);
  if (query.sort !== "radar") params.set("sort", query.sort);
  if (query.page > 1) params.set("page", String(query.page));
  return params;
}

export function directoryHref(query: DirectoryQuery, patch: Partial<DirectoryQuery> = {}): string {
  const next = { ...query, ...patch };
  const params = directorySearchParams(next);
  const qs = params.toString();
  return qs ? `/tools?${qs}` : "/tools";
}

export function ilikePattern(raw: string | null): string | null {
  if (!raw) return null;
  const safe = raw.replace(/[%_\\]/g, "");
  return safe ? `%${safe}%` : null;
}
