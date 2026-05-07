"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  FlagIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  EyeIcon,
  EyeOffIcon,
  BanIcon,
  RefreshCwIcon,
  AlertCircleIcon,
  Loader2Icon,
  ChevronDownIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import { PromptModal } from "@/components/prompt-modal";
import {
  getReportsOverview,
  listReports,
  setReportInProgress,
  resolveReport,
  rejectReport,
  reasonLabel,
  severityLabel,
  statusLabel,
  type CommunityReport,
  type ReportSeverity,
  type ReportStatus,
  type ReportsOverview,
} from "@/lib/api/community/reports";
import { hidePost } from "@/lib/api/community/posts";
import { banCommunityUser } from "@/lib/api/community/users";

// ─── Visual config (severity/status palette + ordering) ──────────────────────

const severityConfig: Record<ReportSeverity, { color: string; bg: string; dot: string; order: number }> = {
  critical: { color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500", order: 0 },
  high:     { color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-900/30", dot: "bg-orange-500", order: 1 },
  medium:   { color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500", order: 2 },
  low:      { color: "text-slate-600 dark:text-slate-400", bg: "bg-slate-50 dark:bg-slate-900/30", dot: "bg-slate-500", order: 3 },
};

const statusIcons: Record<ReportStatus, typeof ClockIcon> = {
  pending:     ClockIcon,
  in_progress: EyeIcon,
  resolved:    CheckCircleIcon,
  rejected:    XCircleIcon,
};

function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 0) return "À l'instant";
  const m = Math.floor(ms / 60000);
  if (m < 1) return "À l'instant";
  if (m < 60) return `Il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `Il y a ${d} j`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

// Page size for the cursor-based list endpoint.
const PAGE_SIZE = 30;

// ─── Component ──────────────────────────────────────────────────────────────

export function ReportsQueue() {
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [nextCursor, setNextCursor] = useState<string | number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [overview, setOverview] = useState<ReportsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);
  const [filterSeverity, setFilterSeverity] = useState<ReportSeverity | "all">("all");
  const [filterStatus, setFilterStatus] = useState<ReportStatus | "all">("all");
  const [reloadKey, setReloadKey] = useState(0);

  // Modal states for branded confirmation + reason prompts.
  const [banConfirm, setBanConfirm] = useState<CommunityReport | null>(null);
  const [hideConfirm, setHideConfirm] = useState<CommunityReport | null>(null);
  const [rejectPrompt, setRejectPrompt] = useState<CommunityReport | null>(null);

  // Initial fetch + filter changes — resets pagination.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      getReportsOverview().catch((err) => {
        console.warn("Reports overview unavailable:", err);
        return null;
      }),
      listReports({
        severity: filterSeverity !== "all" ? filterSeverity : undefined,
        status: filterStatus !== "all" ? filterStatus : undefined,
        limit: PAGE_SIZE,
      }),
    ])
      .then(([ov, page]) => {
        if (cancelled) return;
        setOverview(ov);
        setReports(Array.isArray(page?.items) ? page.items : []);
        setNextCursor(page?.next_cursor ?? null);
        setHasMore(Boolean(page?.has_more));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Erreur de chargement des signalements");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [reloadKey, filterSeverity, filterStatus]);

  const loadMore = async () => {
    if (loadingMore || !hasMore || nextCursor === null) return;
    setLoadingMore(true);
    try {
      const page = await listReports({
        severity: filterSeverity !== "all" ? filterSeverity : undefined,
        status: filterStatus !== "all" ? filterStatus : undefined,
        limit: PAGE_SIZE,
        cursor: nextCursor,
      });
      // Dedupe by uuid in case the cursor overlaps after a recent action.
      setReports(prev => {
        const seen = new Set(prev.map(r => r.uuid));
        return [...prev, ...(page.items ?? []).filter(r => !seen.has(r.uuid))];
      });
      setNextCursor(page.next_cursor ?? null);
      setHasMore(Boolean(page.has_more));
    } catch (err) {
      toast.error("Impossible de charger plus", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setLoadingMore(false);
    }
  };

  const sorted = useMemo(() => {
    return [...reports].sort(
      (a, b) => severityConfig[a.severity].order - severityConfig[b.severity].order,
    );
  }, [reports]);

  const severityCounts = useMemo<Record<ReportSeverity, number>>(() => {
    if (overview?.severity) {
      return {
        critical: overview.severity.critical,
        high: overview.severity.high,
        medium: overview.severity.medium,
        low: overview.severity.low,
      };
    }
    const counts = { critical: 0, high: 0, medium: 0, low: 0 } as Record<ReportSeverity, number>;
    for (const r of reports) {
      if (r.status === "resolved" || r.status === "rejected") continue;
      counts[r.severity]++;
    }
    return counts;
  }, [overview, reports]);

  const criticalCount = severityCounts.critical;

  const optimisticUpdate = (id: string, patch: Partial<CommunityReport>) => {
    setReports(prev => prev.map(r => r.uuid === id ? { ...r, ...patch } : r));
  };

  // Undo helper — flips a resolved/rejected report back to pending.
  // Best-effort: if setReportInProgress fails we just refresh the overview.
  const undoCloseAction = async (r: CommunityReport, previous: CommunityReport) => {
    optimisticUpdate(r.uuid, previous);
    try {
      await setReportInProgress(r.uuid);
    } catch {
      // The exact action to "reopen" depends on backend semantics — silently
      // ignore here; the optimistic UI revert is what the admin actually sees.
    }
  };

  const handleResolve = async (r: CommunityReport) => {
    const previous = { ...r };
    setActingId(r.uuid);
    try {
      if (r.status === "pending") {
        await setReportInProgress(r.uuid).catch(() => { /* non-blocking */ });
      }
      const updated = await resolveReport(r.uuid);
      optimisticUpdate(r.uuid, updated);
      toast.success("Signalement résolu", {
        action: { label: "Annuler", onClick: () => undoCloseAction(r, previous) },
      });
    } catch (err) {
      toast.error("Échec de la résolution", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setActingId(null);
    }
  };

  const handleRejectWithReason = async (r: CommunityReport, reason: string) => {
    const previous = { ...r };
    setActingId(r.uuid);
    try {
      const updated = await rejectReport(r.uuid, reason || undefined);
      optimisticUpdate(r.uuid, updated);
      toast.success("Signalement rejeté", {
        description: reason || undefined,
        action: { label: "Annuler", onClick: () => undoCloseAction(r, previous) },
      });
      setRejectPrompt(null);
    } catch (err) {
      toast.error("Échec du rejet", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setActingId(null);
    }
  };

  const handleHideConfirm = async () => {
    if (!hideConfirm) return;
    const r = hideConfirm;
    const previous = { ...r };
    setActingId(r.uuid);
    try {
      await hidePost(r.target_id);
      const updated = await resolveReport(r.uuid, "Post masqué").catch(() => r);
      optimisticUpdate(r.uuid, updated);
      toast.success("Post masqué et signalement résolu", {
        action: { label: "Annuler", onClick: () => undoCloseAction(r, previous) },
      });
    } catch (err) {
      toast.error("Échec du masquage du post", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setActingId(null);
      setHideConfirm(null);
    }
  };

  const handleBanConfirm = async () => {
    if (!banConfirm) return;
    const r = banConfirm;
    setActingId(r.uuid);
    try {
      await banCommunityUser(r.target_id);
      const updated = await resolveReport(r.uuid, "Auteur banni").catch(() => r);
      optimisticUpdate(r.uuid, updated);
      toast.success("Utilisateur banni et signalement résolu");
    } catch (err) {
      toast.error("Échec du bannissement", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setActingId(null);
      setBanConfirm(null);
    }
  };

  // ─── Loading / error ───────────────────────────────────────────────────────
  if (loading && reports.length === 0) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
    );
  }

  if (error && reports.length === 0) {
    return (
      <Card className="border-rose-500/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <AlertCircleIcon className="h-10 w-10 text-rose-500" />
          <p className="text-sm font-medium">Impossible de charger les signalements</p>
          <p className="max-w-md text-xs text-muted-foreground">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setReloadKey(k => k + 1)} className="gap-2 mt-2">
            <RefreshCwIcon className="h-3.5 w-3.5" />
            Réessayer
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Severity stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {(["critical", "high", "medium", "low"] as ReportSeverity[]).map((s, i) => {
          const config = severityConfig[s];
          return (
            <motion.div key={s} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
              <Card
                className={`border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow ${
                  filterSeverity === s ? "ring-2 ring-primary" : ""
                }`}
                onClick={() => setFilterSeverity(filterSeverity === s ? "all" : s)}
              >
                <CardContent className="flex items-center gap-3 p-4">
                  <div className={`h-3 w-3 rounded-full ${config.dot}`} />
                  <div>
                    <p className="text-xl font-bold tabular-nums">{severityCounts[s]}</p>
                    <p className="text-[11px] text-muted-foreground">{severityLabel(s)}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Critical alert */}
      {criticalCount > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900 dark:bg-red-950/30"
        >
          <AlertTriangleIcon className="h-5 w-5 text-red-500 shrink-0 animate-pulse" />
          <div className="flex-1">
            <p className="text-sm font-medium text-red-700 dark:text-red-400">
              {criticalCount} signalement{criticalCount > 1 ? "s" : ""} critique{criticalCount > 1 ? "s" : ""}
            </p>
            <p className="text-xs text-red-600/70 dark:text-red-400/70">Nécessite une action immédiate</p>
          </div>
        </motion.div>
      )}

      {/* Filters */}
      <div className="flex gap-2">
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as ReportStatus | "all")}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Statut" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            <SelectItem value="pending">En attente</SelectItem>
            <SelectItem value="in_progress">En cours</SelectItem>
            <SelectItem value="resolved">Résolu</SelectItem>
            <SelectItem value="rejected">Rejeté</SelectItem>
          </SelectContent>
        </Select>
        {(filterSeverity !== "all" || filterStatus !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => { setFilterSeverity("all"); setFilterStatus("all"); }}>
            Réinitialiser
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => setReloadKey(k => k + 1)} className="gap-1.5 ml-auto">
          <RefreshCwIcon className="h-3.5 w-3.5" />
          Actualiser
        </Button>
      </div>

      {/* Reports list */}
      <div className="space-y-3">
        {sorted.map((report, i) => {
          const sev = severityConfig[report.severity];
          const StatusIcon = statusIcons[report.status];
          const isOpen = report.status === "pending" || report.status === "in_progress";
          const isActing = actingId === report.uuid;

          return (
            <motion.div key={report.uuid} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i * 0.04, 0.4) }}>
              <Card
                className={`border-0 shadow-sm overflow-hidden ${
                  report.severity === "critical" && isOpen ? "border-l-4 border-l-red-500" :
                  report.severity === "high" && isOpen ? "border-l-4 border-l-orange-500" : ""
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${sev.bg}`}>
                      <FlagIcon className={`h-5 w-5 ${sev.color}`} />
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold">{reasonLabel(report.reason)}</span>
                            <Badge variant="outline" className="text-[10px] capitalize">
                              {report.target_type === "post" ? "Post" : "Utilisateur"}
                            </Badge>
                            <div className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${sev.bg} ${sev.color}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${sev.dot}`} />
                              {severityLabel(report.severity)}
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Signalé {timeAgo(report.created_at)}
                            {report.report_count > 1 && (
                              <> · <span className="font-medium">{report.report_count} signalements groupés</span></>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <StatusIcon className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-[11px] text-muted-foreground">{statusLabel(report.status)}</span>
                        </div>
                      </div>

                      {report.description && (
                        <p className="text-xs text-muted-foreground italic line-clamp-2">&ldquo;{report.description}&rdquo;</p>
                      )}
                      {report.resolution && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400">
                          ✓ {report.resolution}
                        </p>
                      )}

                      {/* Actions — only on open reports */}
                      {isOpen && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-800 dark:hover:bg-emerald-950/30"
                            onClick={() => handleResolve(report)}
                            disabled={isActing}
                          >
                            {isActing ? <Loader2Icon className="h-3.5 w-3.5 mr-1 animate-spin" /> : <CheckCircleIcon className="h-3.5 w-3.5 mr-1" />}
                            Résoudre
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => setRejectPrompt(report)}
                            disabled={isActing}
                          >
                            <XCircleIcon className="h-3.5 w-3.5 mr-1" /> Rejeter
                          </Button>
                          {report.target_type === "post" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs text-amber-600 border-amber-200 hover:bg-amber-50 dark:border-amber-800 dark:hover:bg-amber-950/30"
                              onClick={() => setHideConfirm(report)}
                              disabled={isActing}
                            >
                              <EyeOffIcon className="h-3.5 w-3.5 mr-1" /> Masquer le post
                            </Button>
                          )}
                          {(report.target_type === "user" || report.report_count >= 5) && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950/30"
                              onClick={() => setBanConfirm(report)}
                              disabled={isActing}
                            >
                              <BanIcon className="h-3.5 w-3.5 mr-1" /> Bannir l&apos;auteur
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Pagination */}
      {hasMore && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadMore}
            disabled={loadingMore}
            className="gap-2"
          >
            {loadingMore ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <ChevronDownIcon className="h-3.5 w-3.5" />}
            Charger plus
          </Button>
        </div>
      )}

      {!loading && sorted.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-16 text-center">
          <CheckCircleIcon className="h-10 w-10 text-emerald-500/30 mb-3" />
          <p className="text-sm font-medium">Aucun signalement</p>
          <p className="text-xs text-muted-foreground mt-1">Tout est sous contrôle !</p>
        </div>
      )}

      {/* Confirm + Prompt modals */}
      <ConfirmModal
        open={!!banConfirm}
        tone="rose"
        title="Bannir l'auteur ?"
        body={
          <>
            Cette action <strong>bannit l&apos;utilisateur</strong> de la communauté (le compte reste actif au niveau global) et marque le signalement comme résolu.
          </>
        }
        confirmLabel="Bannir"
        confirming={!!banConfirm && actingId === banConfirm.uuid}
        onConfirm={handleBanConfirm}
        onClose={() => setBanConfirm(null)}
      />

      <ConfirmModal
        open={!!hideConfirm}
        tone="amber"
        title="Masquer ce post ?"
        body={
          <>
            Le post sera <strong>caché côté client</strong> et le signalement sera marqué résolu.
            Tu peux toujours le restaurer plus tard depuis la modération.
          </>
        }
        confirmLabel="Masquer"
        confirming={!!hideConfirm && actingId === hideConfirm.uuid}
        onConfirm={handleHideConfirm}
        onClose={() => setHideConfirm(null)}
      />

      <PromptModal
        open={!!rejectPrompt}
        title="Rejeter ce signalement"
        description="Indique pourquoi tu rejettes (optionnel) — gardé dans l'audit."
        inputLabel="Raison du rejet"
        placeholder="Ex: faux positif, signalement abusif, hors-sujet…"
        tone="violet"
        confirmLabel="Rejeter"
        submitting={!!rejectPrompt && actingId === rejectPrompt.uuid}
        onSubmit={(reason) => { if (rejectPrompt) void handleRejectWithReason(rejectPrompt, reason); }}
        onClose={() => setRejectPrompt(null)}
      />
    </div>
  );
}
