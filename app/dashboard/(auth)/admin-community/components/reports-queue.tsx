"use client";

import { useState, useMemo } from "react";
import { motion } from "motion/react";
import {
  FlagIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  EyeIcon,
  TrashIcon,
  EyeOffIcon,
  BanIcon,
  MessageSquareIcon,
  UserIcon,
  ArrowUpIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Types ──────────────────────────────────────────────────────────────────

type ReportPriority = "critical" | "high" | "medium" | "low";
type ReportStatus = "pending" | "reviewing" | "resolved" | "dismissed";

interface Report {
  id: string;
  type: "post" | "comment" | "user" | "community";
  targetId: string;
  targetPreview: string;
  reportedBy: string;
  reason: string;
  details: string;
  priority: ReportPriority;
  status: ReportStatus;
  date: string;
  targetAuthor: string;
  totalReports: number;
}

// ─── Mock Data ──────────────────────────────────────────────────────────────

const initialReports: Report[] = [
  { id: "r-1", type: "post", targetId: "post-6", targetPreview: "Contenu offensant et irrespectueux envers les membres...", reportedBy: "sofia_dev", reason: "Discours haineux", details: "L'utilisateur profère des insultes racistes et sexistes.", priority: "critical", status: "pending", date: "Il y a 15 min", targetAuthor: "toxic99", totalReports: 12 },
  { id: "r-2", type: "post", targetId: "post-4", targetPreview: "FREE MONEY! Click this link to get free crypto...", reportedBy: "crunchtech", reason: "Spam / Arnaque", details: "Clairement un lien de phishing. Plusieurs utilisateurs signalent.", priority: "high", status: "pending", date: "Il y a 30 min", targetAuthor: "dev_master", totalReports: 8 },
  { id: "r-3", type: "post", targetId: "post-8", targetPreview: "Vente de comptes premium à prix réduit...", reportedBy: "hugo_p", reason: "Activité suspecte", details: "Vente illégale de comptes, probablement piratés.", priority: "high", status: "reviewing", date: "Il y a 1h", targetAuthor: "mysterious", totalReports: 5 },
  { id: "r-4", type: "comment", targetId: "comment-42", targetPreview: "Commentaire avec des propos intimidants envers un nouveau membre...", reportedBy: "nadia_b", reason: "Harcèlement", details: "L'utilisateur intimide un nouveau membre et décourage sa participation.", priority: "medium", status: "pending", date: "Il y a 2h", targetAuthor: "toxic99", totalReports: 3 },
  { id: "r-5", type: "post", targetId: "post-1", targetPreview: "Lorem ipsum dolor sit amet, consectetur...", reportedBy: "lisa_k", reason: "Contenu trompeur", details: "Le post contient de fausses informations techniques.", priority: "low", status: "pending", date: "Il y a 3h", targetAuthor: "crunchtech", totalReports: 2 },
  { id: "r-6", type: "user", targetId: "u-toxic", targetPreview: "Profil utilisateur @toxic99", reportedBy: "mattias_r", reason: "Comportement abusif", details: "Cet utilisateur harcèle systématiquement d'autres membres dans plusieurs communautés.", priority: "critical", status: "reviewing", date: "Il y a 4h", targetAuthor: "toxic99", totalReports: 15 },
  { id: "r-7", type: "post", targetId: "post-99", targetPreview: "Image potentiellement inappropriée dans Photography Club...", reportedBy: "sofia_dev", reason: "Contenu inapproprié", details: "Image qui ne respecte pas les règles de la communauté.", priority: "medium", status: "resolved", date: "Hier", targetAuthor: "random_user", totalReports: 4 },
];

const priorityConfig: Record<ReportPriority, { label: string; color: string; bg: string; dot: string; order: number }> = {
  critical: { label: "Critique", color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500", order: 0 },
  high: { label: "Haute", color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-900/30", dot: "bg-orange-500", order: 1 },
  medium: { label: "Moyenne", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500", order: 2 },
  low: { label: "Basse", color: "text-slate-600 dark:text-slate-400", bg: "bg-slate-50 dark:bg-slate-900/30", dot: "bg-slate-500", order: 3 },
};

const statusLabels: Record<ReportStatus, { label: string; icon: typeof ClockIcon }> = {
  pending: { label: "En attente", icon: ClockIcon },
  reviewing: { label: "En cours", icon: EyeIcon },
  resolved: { label: "Résolu", icon: CheckCircleIcon },
  dismissed: { label: "Rejeté", icon: XCircleIcon },
};

const typeLabels = {
  post: "Post",
  comment: "Commentaire",
  user: "Utilisateur",
  community: "Communauté",
};

// ─── Component ──────────────────────────────────────────────────────────────

export function ReportsQueue() {
  const [reports, setReports] = useState(initialReports);
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const filtered = useMemo(() => {
    let list = reports;
    if (filterPriority !== "all") list = list.filter((r) => r.priority === filterPriority);
    if (filterStatus !== "all") list = list.filter((r) => r.status === filterStatus);
    // Sort by priority (critical first), then by date
    return [...list].sort((a, b) => priorityConfig[a.priority].order - priorityConfig[b.priority].order);
  }, [reports, filterPriority, filterStatus]);

  const handleAction = (id: string, action: "resolve" | "dismiss" | "ban_user") => {
    if (action === "ban_user") {
      toast.success("Utilisateur banni et signalement résolu");
    } else {
      toast.success(action === "resolve" ? "Signalement résolu" : "Signalement rejeté");
    }
    setReports((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: (action === "dismiss" ? "dismissed" : "resolved") as ReportStatus } : r
      )
    );
  };

  const pendingCount = reports.filter((r) => r.status === "pending").length;
  const criticalCount = reports.filter((r) => r.priority === "critical" && r.status !== "resolved" && r.status !== "dismissed").length;

  return (
    <div className="space-y-4">
      {/* Priority stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {(["critical", "high", "medium", "low"] as ReportPriority[]).map((p, i) => {
          const config = priorityConfig[p];
          const count = reports.filter((r) => r.priority === p && r.status !== "resolved" && r.status !== "dismissed").length;
          return (
            <motion.div key={p} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
              <Card className={`border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow ${filterPriority === p ? "ring-2 ring-primary" : ""}`} onClick={() => setFilterPriority(filterPriority === p ? "all" : p)}>
                <CardContent className="flex items-center gap-3 p-4">
                  <div className={`h-3 w-3 rounded-full ${config.dot}`} />
                  <div>
                    <p className="text-xl font-bold">{count}</p>
                    <p className="text-[11px] text-muted-foreground">{config.label}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Critical alert */}
      {criticalCount > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900 dark:bg-red-950/30">
          <AlertTriangleIcon className="h-5 w-5 text-red-500 shrink-0 animate-pulse" />
          <div className="flex-1">
            <p className="text-sm font-medium text-red-700 dark:text-red-400">{criticalCount} signalement{criticalCount > 1 ? "s" : ""} critique{criticalCount > 1 ? "s" : ""}</p>
            <p className="text-xs text-red-600/70 dark:text-red-400/70">Nécessite une action immédiate</p>
          </div>
        </motion.div>
      )}

      {/* Filters */}
      <div className="flex gap-2">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Statut" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            <SelectItem value="pending">En attente</SelectItem>
            <SelectItem value="reviewing">En cours</SelectItem>
            <SelectItem value="resolved">Résolu</SelectItem>
            <SelectItem value="dismissed">Rejeté</SelectItem>
          </SelectContent>
        </Select>
        {(filterPriority !== "all" || filterStatus !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => { setFilterPriority("all"); setFilterStatus("all"); }}>
            Réinitialiser
          </Button>
        )}
      </div>

      {/* Reports list */}
      <div className="space-y-3">
        {filtered.map((report, i) => {
          const priority = priorityConfig[report.priority];
          const statusInfo = statusLabels[report.status];
          const StatusIcon = statusInfo.icon;
          return (
            <motion.div key={report.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className={`border-0 shadow-sm overflow-hidden ${report.priority === "critical" && report.status === "pending" ? "border-l-4 border-l-red-500" : report.priority === "high" && report.status === "pending" ? "border-l-4 border-l-orange-500" : ""}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    {/* Priority indicator */}
                    <div className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${priority.bg}`}>
                      <FlagIcon className={`h-5 w-5 ${priority.color}`} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold">{report.reason}</span>
                            <Badge variant="outline" className="text-[10px]">{typeLabels[report.type]}</Badge>
                            <div className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${priority.bg} ${priority.color}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${priority.dot}`} />
                              {priority.label}
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Signalé par <span className="font-medium">@{report.reportedBy}</span> · {report.date} · contre <span className="font-medium">@{report.targetAuthor}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <StatusIcon className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-[11px] text-muted-foreground">{statusInfo.label}</span>
                        </div>
                      </div>

                      <p className="text-sm text-muted-foreground line-clamp-1">&ldquo;{report.targetPreview}&rdquo;</p>
                      <p className="text-xs">{report.details}</p>

                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px] gap-1">
                          <FlagIcon className="h-2.5 w-2.5" />{report.totalReports} signalement{report.totalReports > 1 ? "s" : ""} total
                        </Badge>
                      </div>

                      {/* Actions */}
                      {(report.status === "pending" || report.status === "reviewing") && (
                        <div className="flex items-center gap-2 pt-1">
                          <Button size="sm" variant="outline" className="h-7 text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50" onClick={() => handleAction(report.id, "resolve")}>
                            <CheckCircleIcon className="h-3.5 w-3.5 mr-1" /> Résoudre
                          </Button>
                          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleAction(report.id, "dismiss")}>
                            <XCircleIcon className="h-3.5 w-3.5 mr-1" /> Rejeter
                          </Button>
                          {report.type === "user" || report.totalReports >= 5 ? (
                            <Button size="sm" variant="outline" className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleAction(report.id, "ban_user")}>
                              <BanIcon className="h-3.5 w-3.5 mr-1" /> Bannir l&apos;auteur
                            </Button>
                          ) : null}
                          {report.type === "post" && (
                            <Button size="sm" variant="outline" className="h-7 text-xs text-amber-600 border-amber-200 hover:bg-amber-50" onClick={() => handleAction(report.id, "resolve")}>
                              <EyeOffIcon className="h-3.5 w-3.5 mr-1" /> Masquer le post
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

      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-16 text-center">
          <CheckCircleIcon className="h-10 w-10 text-emerald-500/30 mb-3" />
          <p className="text-sm font-medium">Aucun signalement</p>
          <p className="text-xs text-muted-foreground mt-1">Tout est sous contrôle !</p>
        </div>
      )}
    </div>
  );
}
