import {
  COMMUNITY_API_BASE,
  type CommunityPaginated,
  type CommunityResourceBase,
  buildCommunityQuery,
  communityFetch,
  handleCommunity,
  normalizePaginated,
} from "./client";

// ─── Types ────────────────────────────────────────────────────────────────────

export type SearchSource = "posts" | "communities";

/** A search query that returned 0 results — useful to detect content gaps
 *  (topics users are looking for but the platform doesn't cover yet). */
export interface FailedSearch extends CommunityResourceBase {
  query: string;
  source: SearchSource;
  user_id: string;
  hit_count: number;
  last_searched_at: string;
}

export interface ListSearchGapsQuery {
  source?: SearchSource;
  cursor?: string | number;
  limit?: number;
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

export async function listSearchGaps(
  query: ListSearchGapsQuery = {},
): Promise<CommunityPaginated<FailedSearch>> {
  const qs = buildCommunityQuery({ ...query, limit: query.limit ?? 30 });
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/search/gaps${qs}`);
  const raw = await handleCommunity<unknown>(res);
  return normalizePaginated<FailedSearch>(raw);
}

/** Dismiss a single search gap entry (admin reviewed it). */
export async function dismissSearchGap(searchId: string): Promise<{ message?: string }> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/search/gaps/${searchId}`, {
    method: "DELETE",
  });
  return handleCommunity<{ message?: string }>(res);
}

/** Wipe all search gaps. Useful as a "mark all reviewed" bulk action. */
export async function clearAllSearchGaps(): Promise<{ message?: string }> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/search/gaps`, {
    method: "DELETE",
  });
  return handleCommunity<{ message?: string }>(res);
}
