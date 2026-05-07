import {
  COMMUNITY_API_BASE,
  type CommunityPaginated,
  type CommunityResourceBase,
  type CommunityStatCard,
  buildCommunityQuery,
  communityFetch,
  handleCommunity,
  normalizePaginated,
} from "./client";

// ─── Dashboard payload ────────────────────────────────────────────────────────

export interface CommunityOverviewStats {
  posts_today: CommunityStatCard;
  active_users_week: CommunityStatCard;
  /** Plain integer — no card here since the backend doesn't provide
   *  previous_value / change_pct for the queue depth. */
  pending_reports: number;
  engagement_rate: CommunityStatCard;
  total_users: number;
  total_posts: number;
  total_communities: number;
}

export interface CommunityDailyActivity {
  /** ISO date — "2026-04-30". */
  date: string;
  /** Short day label — "Lun", "Mar", … (server-localized). */
  day: string;
  posts: number;
  comments: number;
  reposts: number;
}

export interface CommunityEngagementDistribution {
  votes: number;
  comments: number;
  reposts: number;
  votes_pct: number;
  comments_pct: number;
  reposts_pct: number;
  total: number;
}

export interface CommunityTopCommunity {
  /** UUID of the community. */
  id: string;
  name: string;
  cover: string | null;
  visibility: string;
  member_count: number;
}

export interface CommunityGrowthDay {
  /** ISO date — "2026-04-30". */
  date: string;
  new_members: number;
  new_communities: number;
}

/** Single payload that powers the entire "Vue d'ensemble" tab. */
export interface CommunityDashboard {
  overview: CommunityOverviewStats;
  weekly_activity: CommunityDailyActivity[];
  engagement: CommunityEngagementDistribution;
  top_communities: CommunityTopCommunity[];
  community_growth: CommunityGrowthDay[];
}

// ─── Activity feed entries ────────────────────────────────────────────────────

export type CommunityActivityType =
  | "post_created"
  | "post_approved"
  | "post_rejected"
  | "comment_added"
  | "repost_created"
  | "user_followed"
  | "community_joined"
  | "community_left"
  | "community_created"
  | "post_voted"
  | "post_saved"
  | "user_registered";

export interface CommunityActivity extends CommunityResourceBase {
  user_id: string;
  type: CommunityActivityType;
  target_id: string | null;
  target_type: string | null;
  metadata_parsed: Record<string, unknown> | null;
  /** Server-rendered human description, e.g. "Sofia a publié un post". */
  description: string;
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

/** Single shot that powers the whole overview tab — KPIs + 4 charts.
 *  Server-side aggregation, so it's cheaper than 5 round-trips. The Jaido
 *  envelope is unwrapped by `handleCommunity`, so we get the inner payload
 *  directly. We still validate the shape so an unexpected response surfaces
 *  cleanly in the UI instead of crashing on `.overview` access. */
export async function getCommunityDashboard(): Promise<CommunityDashboard> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/dashboard`);
  const data = await handleCommunity<unknown>(res);

  if (!isDashboardShape(data)) {
    console.error("[community] /admin/dashboard returned unexpected shape:", data);
    throw new Error(
      "Le backend a renvoyé un format inattendu pour /admin/dashboard. Voir la console.",
    );
  }
  return data;
}

function isDashboardShape(x: unknown): x is CommunityDashboard {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.overview === "object" && o.overview !== null &&
    Array.isArray(o.weekly_activity) &&
    typeof o.engagement === "object" && o.engagement !== null &&
    Array.isArray(o.top_communities) &&
    Array.isArray(o.community_growth)
  );
}

/** Paginated activity feed for the "En direct" panel. Cursor-based — pass
 *  the previous response's `next_cursor` to fetch older entries. The live
 *  backend uses string-based cursors (UUID-flavored ids), so we accept both
 *  string and number for forward compat with the OpenAPI integer type. */
export async function getCommunityActivity(
  params: { cursor?: string | number; limit?: number } = {},
): Promise<CommunityPaginated<CommunityActivity>> {
  const { limit = 20, cursor } = params;
  const qs = buildCommunityQuery({ limit, cursor });
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/activity${qs}`);
  const raw = await handleCommunity<unknown>(res);
  return normalizePaginated<CommunityActivity>(raw);
}

// ─── Granular stats endpoints ────────────────────────────────────────────────
// `getCommunityDashboard()` already returns everything below in a single call,
// so these wrappers are mostly useful for *partial refreshes* (e.g. just the
// engagement pie chart) without re-hitting the heavier dashboard aggregate.
// All five are 1:1 with the OpenAPI surface for completeness.

export async function getStatsOverview(): Promise<CommunityOverviewStats> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/stats/overview`);
  return handleCommunity<CommunityOverviewStats>(res);
}

export async function getWeeklyActivity(): Promise<CommunityDailyActivity[]> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/stats/weekly-activity`);
  const data = await handleCommunity<unknown>(res);
  if (Array.isArray(data)) return data as CommunityDailyActivity[];
  if (data && typeof data === "object" && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: CommunityDailyActivity[] }).items;
  }
  return [];
}

export async function getEngagementStats(): Promise<CommunityEngagementDistribution> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/stats/engagement`);
  return handleCommunity<CommunityEngagementDistribution>(res);
}

export async function getTopCommunities(limit = 10): Promise<CommunityTopCommunity[]> {
  const qs = buildCommunityQuery({ limit });
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/stats/top-communities${qs}`);
  const data = await handleCommunity<unknown>(res);
  if (Array.isArray(data)) return data as CommunityTopCommunity[];
  if (data && typeof data === "object" && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: CommunityTopCommunity[] }).items;
  }
  return [];
}

export async function getCommunityGrowth(): Promise<CommunityGrowthDay[]> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/stats/community-growth`);
  const data = await handleCommunity<unknown>(res);
  if (Array.isArray(data)) return data as CommunityGrowthDay[];
  if (data && typeof data === "object" && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: CommunityGrowthDay[] }).items;
  }
  return [];
}
