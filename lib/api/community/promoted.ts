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

export type PromotedType = "post" | "community" | "topic";

export interface PromotedContent extends CommunityResourceBase {
  content_id: string;
  content_type: PromotedType;
  promoted_by: string;
  title: string;
  description: string | null;
  reach: number;
  start_date: string;
  end_date: string;
}

export interface PromotedContentCreatePayload {
  content_id: string;
  content_type: PromotedType;
  title: string;
  description?: string;
  /** ISO datetime — promotion window. */
  start_date: string;
  end_date: string;
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

/** Currently-active promotions (between start_date and end_date).
 *  Optionally filter by type. The endpoint sometimes returns a bare array,
 *  sometimes the paginated wrapper — `normalizePaginated` handles both. */
export async function listActivePromoted(contentType?: PromotedType): Promise<PromotedContent[]> {
  const qs = buildCommunityQuery({ content_type: contentType });
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/promoted${qs}`);
  const raw = await handleCommunity<unknown>(res);
  return normalizePaginated<PromotedContent>(raw).items;
}

/** All promotions, including expired — paginated. */
export async function listAllPromoted(
  params: { cursor?: string | number; limit?: number } = {},
): Promise<CommunityPaginated<PromotedContent>> {
  const qs = buildCommunityQuery({ limit: params.limit ?? 20, cursor: params.cursor });
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/promoted/all${qs}`);
  const raw = await handleCommunity<unknown>(res);
  return normalizePaginated<PromotedContent>(raw);
}

export async function createPromoted(payload: PromotedContentCreatePayload): Promise<PromotedContent> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/promoted`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return handleCommunity<PromotedContent>(res);
}

export async function deletePromoted(promoId: string): Promise<{ message?: string }> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/promoted/${promoId}`, {
    method: "DELETE",
  });
  return handleCommunity<{ message?: string }>(res);
}
