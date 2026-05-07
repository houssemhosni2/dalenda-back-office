import {
  COMMUNITY_API_BASE,
  type CommunityResourceBase,
  buildCommunityQuery,
  communityFetch,
  handleCommunity,
} from "./client";

// ─── Enums ────────────────────────────────────────────────────────────────────

export type BannedWordCategory = "spam" | "hate" | "scam" | "misinformation" | "other";
export type BannedWordAction = "block" | "flag" | "replace";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BannedWord extends CommunityResourceBase {
  word: string;
  category: BannedWordCategory;
  action: BannedWordAction;
  detections: number;
  is_active: boolean;
}

export interface BannedWordCreatePayload {
  word: string;
  category: BannedWordCategory;
  /** Defaults to "block" server-side if omitted. */
  action?: BannedWordAction;
}

export interface BannedWordUpdatePayload {
  category?: BannedWordCategory;
  action?: BannedWordAction;
  is_active?: boolean;
}

export interface BannedWordsStats {
  banned_words_count: number;
  total_detections: number;
  hashtag_violations: number;
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

export async function listBannedWords(search?: string): Promise<BannedWord[]> {
  const qs = buildCommunityQuery({ search });
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/filters/banned-words${qs}`);
  const data = await handleCommunity<unknown>(res);
  // Tolerate { items: [...] } and bare array shapes — backend isn't documented.
  if (Array.isArray(data)) return data as BannedWord[];
  if (data && typeof data === "object" && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: BannedWord[] }).items;
  }
  return [];
}

export async function createBannedWord(payload: BannedWordCreatePayload): Promise<BannedWord> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/filters/banned-words`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return handleCommunity<BannedWord>(res);
}

export async function updateBannedWord(wordId: string, patch: BannedWordUpdatePayload): Promise<BannedWord> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/filters/banned-words/${wordId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return handleCommunity<BannedWord>(res);
}

export async function deleteBannedWord(wordId: string): Promise<{ message?: string }> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/filters/banned-words/${wordId}`, {
    method: "DELETE",
  });
  return handleCommunity<{ message?: string }>(res);
}

export async function getBannedWordsStats(): Promise<BannedWordsStats> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/filters/stats`);
  return handleCommunity<BannedWordsStats>(res);
}

// ─── UI helpers ──────────────────────────────────────────────────────────────

export function categoryLabel(c: BannedWordCategory): string {
  return {
    spam: "Spam",
    hate: "Haine",
    scam: "Arnaque",
    misinformation: "Désinformation",
    other: "Autre",
  }[c];
}

export function actionLabel(a: BannedWordAction): string {
  return { block: "Bloquer", flag: "Signaler", replace: "Remplacer" }[a];
}
