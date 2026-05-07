import {
  COMMUNITY_API_BASE,
  buildCommunityQuery,
  communityFetch,
  handleCommunity,
} from "./client";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TrendingTopic {
  /** Server returns the tag id as a string (uuid). */
  id: string;
  name: string;
  post_count: number;
  category: string | null;
  is_pinned: boolean;
  is_promoted: boolean;
  views: number;
  /** Engagement is a percentage / score — server-defined. */
  engagement: number;
  /** Growth pct vs previous period. */
  growth: number;
}

export interface TrendsOverview {
  active_topics: number;
  total_views: number;
  avg_engagement: number;
  promoted_count: number;
  topics: TrendingTopic[];
}

export interface TopicUpdatePayload {
  category?: string | null;
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

export async function getTrendsOverview(): Promise<TrendsOverview> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/trends/overview`);
  return handleCommunity<TrendsOverview>(res);
}

export async function listTrendingTopics(limit = 50): Promise<TrendingTopic[]> {
  const qs = buildCommunityQuery({ limit });
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/trends/topics${qs}`);
  const data = await handleCommunity<unknown>(res);
  if (Array.isArray(data)) return data as TrendingTopic[];
  if (data && typeof data === "object" && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: TrendingTopic[] }).items;
  }
  if (data && typeof data === "object" && Array.isArray((data as { topics?: unknown }).topics)) {
    return (data as { topics: TrendingTopic[] }).topics;
  }
  return [];
}

export async function updateTopic(tagId: string, patch: TopicUpdatePayload): Promise<TrendingTopic> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/trends/topics/${tagId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return handleCommunity<TrendingTopic>(res);
}

export async function pinTopic(tagId: string): Promise<TrendingTopic> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/trends/topics/${tagId}/pin`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return handleCommunity<TrendingTopic>(res);
}

export async function unpinTopic(tagId: string): Promise<{ message?: string }> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/trends/topics/${tagId}/pin`, {
    method: "DELETE",
  });
  return handleCommunity<{ message?: string }>(res);
}

export async function promoteTopic(tagId: string): Promise<TrendingTopic> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/trends/topics/${tagId}/promote`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return handleCommunity<TrendingTopic>(res);
}

export async function unpromoteTopic(tagId: string): Promise<{ message?: string }> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/trends/topics/${tagId}/promote`, {
    method: "DELETE",
  });
  return handleCommunity<{ message?: string }>(res);
}
