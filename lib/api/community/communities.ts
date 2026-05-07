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

export type CommunityVisibility = "public" | "private";

export interface Community extends CommunityResourceBase {
  name: string;
  description: string | null;
  cover: string | null;
  visibility: CommunityVisibility;
  /** Some payloads include aggregate counters — optional defensively. */
  member_count?: number;
  post_count?: number;
}

export interface CommunityCreatePayload {
  name: string;
  /** Pass `null` to clear — the backend rejects with 500 if the field is
   *  omitted entirely, so we always send it explicitly. */
  description?: string | null;
  cover?: string | null;
  visibility?: CommunityVisibility;
}

export interface CommunityUpdatePayload {
  description?: string | null;
  cover?: string | null;
  visibility?: CommunityVisibility;
}

export interface ListCommunitiesQuery {
  search?: string;
  cursor?: string | number;
  limit?: number;
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

export async function listCommunities(query: ListCommunitiesQuery = {}): Promise<CommunityPaginated<Community>> {
  const qs = buildCommunityQuery({ ...query, limit: query.limit ?? 50 });
  const res = await communityFetch(`${COMMUNITY_API_BASE}/communities${qs}`);
  const raw = await handleCommunity<unknown>(res);
  return normalizePaginated<Community>(raw);
}

export async function getCommunity(communityId: string): Promise<Community> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/communities/${communityId}`);
  return handleCommunity<Community>(res);
}

export async function createCommunity(payload: CommunityCreatePayload): Promise<Community> {
  // The community service crashes with HTTP 500 in two cases:
  //   1. Optional fields omitted from the body (Pydantic requires the keys).
  //   2. `cover` sent as `null` (DB column appears to be NOT NULL despite
  //      the OpenAPI claiming Optional).
  // We send all four fields with empty strings as safe defaults — matches
  // what the working Swagger curl example uses.
  const body = {
    name: payload.name,
    description: payload.description ?? "",
    cover: payload.cover ?? "",
    visibility: payload.visibility ?? "public",
  };
  const res = await communityFetch(`${COMMUNITY_API_BASE}/communities`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  return handleCommunity<Community>(res);
}

export async function updateCommunity(communityId: string, patch: CommunityUpdatePayload): Promise<Community> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/communities/${communityId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return handleCommunity<Community>(res);
}

export async function deleteCommunity(communityId: string): Promise<{ message?: string }> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/communities/${communityId}`, {
    method: "DELETE",
  });
  return handleCommunity<{ message?: string }>(res);
}
