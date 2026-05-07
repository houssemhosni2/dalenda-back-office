import {
  COMMUNITY_API_BASE,
  type CommunityPaginated,
  type CommunityResourceBase,
  buildCommunityQuery,
  communityFetch,
  handleCommunity,
  normalizePaginated,
} from "./client";

// ─── Enums (kept as string literal unions for ergonomic switch handling) ─────

export type ReportTargetType = "post" | "user";

export type ReportReason =
  | "hate_speech"
  | "abusive_behavior"
  | "spam"
  | "harassment"
  | "misinformation"
  | "inappropriate"
  | "other";

export type ReportSeverity = "critical" | "high" | "medium" | "low";

export type ReportStatus = "pending" | "in_progress" | "resolved" | "rejected";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CommunityReport extends CommunityResourceBase {
  reporter_id: string;
  target_id: string;
  target_type: ReportTargetType;
  reason: ReportReason;
  severity: ReportSeverity;
  status: ReportStatus;
  description: string | null;
  resolved_by: string | null;
  resolution: string | null;
  /** Aggregate count of similar reports targeting the same item. */
  report_count: number;
}

export interface ReportSeverityCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
  total: number;
}

export interface ReportsOverview {
  pending: number;
  in_progress: number;
  resolved: number;
  rejected: number;
  severity: ReportSeverityCounts;
}

export interface ListReportsQuery {
  status?: ReportStatus;
  severity?: ReportSeverity;
  target_type?: ReportTargetType;
  cursor?: string | number;
  limit?: number;
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

export async function getReportsOverview(): Promise<ReportsOverview> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/reports/overview`);
  return handleCommunity<ReportsOverview>(res);
}

export async function listReports(query: ListReportsQuery = {}): Promise<CommunityPaginated<CommunityReport>> {
  const qs = buildCommunityQuery({ ...query, limit: query.limit ?? 50 });
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/reports${qs}`);
  const raw = await handleCommunity<unknown>(res);
  return normalizePaginated<CommunityReport>(raw);
}

export async function getReport(reportId: string): Promise<CommunityReport> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/reports/${reportId}`);
  return handleCommunity<CommunityReport>(res);
}

/** Move a pending report to in_progress (admin started looking at it). */
export async function setReportInProgress(reportId: string): Promise<CommunityReport> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/reports/${reportId}/in-progress`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return handleCommunity<CommunityReport>(res);
}

/** Resolve a report. Optionally include a free-form resolution note. */
export async function resolveReport(reportId: string, resolution?: string): Promise<CommunityReport> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/reports/${reportId}/resolve`, {
    method: "POST",
    body: JSON.stringify(resolution ? { resolution } : {}),
  });
  return handleCommunity<CommunityReport>(res);
}

/** Reject a report (false positive / not actionable). Optional reason gets
 *  stored alongside the resolution for the audit trail. */
export async function rejectReport(reportId: string, reason?: string): Promise<CommunityReport> {
  const res = await communityFetch(`${COMMUNITY_API_BASE}/admin/reports/${reportId}/reject`, {
    method: "POST",
    body: JSON.stringify(reason && reason.trim() ? { reason: reason.trim() } : {}),
  });
  return handleCommunity<CommunityReport>(res);
}

// ─── UI helpers ──────────────────────────────────────────────────────────────

/** Human-readable French label for a reason — keeps UI consistent. */
export function reasonLabel(r: ReportReason): string {
  switch (r) {
    case "hate_speech":      return "Discours haineux";
    case "abusive_behavior": return "Comportement abusif";
    case "spam":             return "Spam";
    case "harassment":       return "Harcèlement";
    case "misinformation":   return "Désinformation";
    case "inappropriate":    return "Contenu inapproprié";
    case "other":            return "Autre";
  }
}

export function severityLabel(s: ReportSeverity): string {
  return { critical: "Critique", high: "Élevée", medium: "Moyenne", low: "Faible" }[s];
}

export function statusLabel(s: ReportStatus): string {
  return { pending: "En attente", in_progress: "En cours", resolved: "Résolu", rejected: "Rejeté" }[s];
}
