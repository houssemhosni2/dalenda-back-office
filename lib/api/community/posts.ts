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

export type PostType = "image" | "video" | "text";
export type PostStatus = "approved" | "pending" | "rejected";

/** Subset of the full PostResponse schema — keeping only the fields the
 *  moderation UI actually displays. Extend as needs grow. */
export interface CommunityPost extends CommunityResourceBase {
  user_id: number;
  community_id: number | null;
  type: PostType;
  status: PostStatus;
  caption: string | null;
  text: string | null;
  /** Some payloads carry author/community metadata inline — these are
   *  optional because plain feed responses sometimes don't. */
  author?: {
    uuid?: string;
    display_name?: string;
    username?: string;
    avatar_url?: string | null;
  } | null;
  community?: {
    id?: string;
    uuid?: string;
    name?: string;
  } | null;
  /** Counters returned by some endpoints — optional for safety. */
  comment_count?: number;
  vote_count?: number;
  report_count?: number;
}

export interface ListPostsQuery {
  tag?: string;
  community_id?: string;
  following?: boolean;
  cursor?: string | number;
  limit?: number;
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

/** Public feed — admin can use it as the moderation candidate list, then
 *  filter client-side by status. The service doesn't expose a status-filter
 *  here, so we fetch and filter. */
export async function listPosts(query: ListPostsQuery = {}): Promise<CommunityPaginated<CommunityPost>> {
  const qs = buildCommunityQuery({ ...query, limit: query.limit ?? 50 });
  const res = await communityFetch(`${COMMUNITY_API_BASE}/posts${qs}`);
  const raw = await handleCommunity<unknown>(res);
  return normalizePaginated<CommunityPost>(raw);
}

/** Single post (used by the drawer / quick-look). */
export async function getPost(postId: string): Promise<CommunityPost> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/posts/${postId}`);
  return handleCommunity<CommunityPost>(res);
}

/** Approve a pending post — flips status to "approved" server-side. */
export async function approvePost(postId: string): Promise<CommunityPost> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/posts/${postId}/approve`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return handleCommunity<CommunityPost>(res);
}

/** Reject a pending post. Optionally pass a reason that the backend stores
 *  in the audit trail / notifies the author with. */
export async function rejectPost(postId: string, reason?: string): Promise<CommunityPost> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/posts/${postId}/reject`, {
    method: "POST",
    body: JSON.stringify(reason && reason.trim() ? { reason: reason.trim() } : {}),
  });
  return handleCommunity<CommunityPost>(res);
}

/** Hide an already-approved post (admin-only, soft hide). */
export async function hidePost(postId: string): Promise<{ message?: string }> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/posts/${postId}/hide`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return handleCommunity<{ message?: string }>(res);
}

/** Hard-delete a post (irreversible). */
export async function deletePost(postId: string): Promise<{ message?: string }> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/posts/${postId}`, {
    method: "DELETE",
  });
  return handleCommunity<{ message?: string }>(res);
}

// ─── UI helpers ──────────────────────────────────────────────────────────────

export function postStatusLabel(s: PostStatus): string {
  return { approved: "Approuvé", pending: "En attente", rejected: "Rejeté" }[s];
}

export function postTypeLabel(t: PostType): string {
  return { image: "Image", video: "Vidéo", text: "Texte" }[t];
}
