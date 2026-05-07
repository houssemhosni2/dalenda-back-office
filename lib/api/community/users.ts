import {
  COMMUNITY_API_BASE,
  communityFetch,
  handleCommunity,
} from "./client";

// ─── Community-level user moderation ─────────────────────────────────────────
// These actions are SEPARATE from the AAA-level user ban (`lib/api/users.ts`).
// The AAA ban suspends the entire account; the community ban only removes
// posting rights inside the social product. Use this module from the
// admin-community page so the two surfaces stay independent.

export interface CommunityBanResult {
  message?: string;
}

/** Ban a user from posting / commenting in the community product. */
export async function banCommunityUser(userId: string): Promise<CommunityBanResult> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/users/${userId}/ban`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return handleCommunity<CommunityBanResult>(res);
}

/** Lift a community-level ban. The user can then post again. */
export async function unbanCommunityUser(userId: string): Promise<CommunityBanResult> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/users/${userId}/unban`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return handleCommunity<CommunityBanResult>(res);
}
