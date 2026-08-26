import { NEWS_PAGE_SIZE } from "@/lib/news/constants";

export type NewsDirectoryQuery = {
  category: string | null;
  page: number;
  pageSize: number;
  noindex: boolean;
};

export const DEFAULT_NEWS_DIRECTORY_QUERY: NewsDirectoryQuery = {
  category: null,
  page: 1,
  pageSize: NEWS_PAGE_SIZE,
  noindex: false,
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

function asPage(value: string | null): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) return 1;
  return n;
}

export function parseNewsDirectoryQuery(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
  activeCategorySlugs: readonly string[] = [],
): NewsDirectoryQuery {
  const categoryRaw = readParam(input, "category");
  const allowed = new Set(activeCategorySlugs);
  const category =
    categoryRaw && (allowed.size === 0 || allowed.has(categoryRaw))
      ? categoryRaw.slice(0, 80)
      : null;
  // If slug list provided and raw not in set, ignore
  const resolvedCategory =
    categoryRaw && allowed.size > 0 && !allowed.has(categoryRaw) ? null : category;
  const page = asPage(readParam(input, "page"));
  const noindex = newsDirectoryImpliesNoindex({
    category: resolvedCategory,
    page,
  });
  return {
    category: resolvedCategory,
    page,
    pageSize: NEWS_PAGE_SIZE,
    noindex,
  };
}

export function newsDirectoryImpliesNoindex(query: {
  category: string | null;
  page: number;
}): boolean {
  return query.category != null || query.page > 1;
}

export function newsDirectoryHref(
  query: NewsDirectoryQuery,
  patch: Partial<NewsDirectoryQuery> = {},
): string {
  const next = { ...query, ...patch };
  const params = new URLSearchParams();
  if (next.category) params.set("category", next.category);
  if (next.page > 1) params.set("page", String(next.page));
  const qs = params.toString();
  return qs ? `/news?${qs}` : "/news";
}
