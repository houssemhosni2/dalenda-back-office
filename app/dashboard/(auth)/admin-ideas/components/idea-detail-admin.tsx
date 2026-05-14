"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Send,
  Heart,
  MessageSquare,
  Eye,
  Clock,
  User,
  Tag,
  Star,
  Flag,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Trash2,
  Shield,
  Sparkles,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import {
  statusConfig,
  statusFlow,
  categoryConfig,
  type IdeaStatus,
} from "./ideas-shared-data";
import { CommentsSection } from "./comments-section";
import { IdeaMediaCard } from "./idea-media-card";
import { ReportIdeaDialog } from "./report-idea-dialog";
import { adminIdeasService } from "@/lib/services/admin-ideas-service";
import { adaptIdea, type AdaptedIdea } from "./adapt-idea";

// Status mapping for PUT /ideas/{id} (English) — same as the wizard uses.
// The dedicated /admin/ideas/{id}/status endpoint is tolerant of French
// values, but we use updateIdea here for consistency.
const STATUS_TO_API: Record<IdeaStatus, string> = {
  nouvelle: "new",
  en_cours: "in_progress",
  planifiee: "planned",
  realisee: "done",
  rejetee: "rejected",
};

export function IdeaDetailAdmin({ ideaId, onBack }: { ideaId: string; onBack: () => void }) {
  const [idea, setIdea] = useState<AdaptedIdea | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  // Local editable state — kept in sync with `idea` on every fetch so the
  // admin can change a value, save it, and the refetch then re-syncs.
  const [adminNote, setAdminNote] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);

  // Convert the raw DTO into our flat view-model. Memoized via useCallback
  // because we also call it on every successful mutation refetch.
  const refetch = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const dto = await adminIdeasService.getIdea(ideaId);
      const adapted = adaptIdea(dto);
      setIdea(adapted);
      setAdminNote(adapted.adminNote ?? "");
      setAssignedTo(adapted.assignedTo ?? "");
      // `ai_summary` is only on IdeaDTO, not on the listing shape, so we
      // read it directly from the raw response rather than AdaptedIdea.
      setAiSummary(dto.ai_summary ?? null);
      setStatus("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus("error");
    }
  }, [ideaId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  // ── Handlers — all wired to real endpoints, with per-action pending state ─
  const handleStatusChange = async (newStatus: IdeaStatus) => {
    if (!idea) return;
    setPendingAction(`status:${newStatus}`);
    try {
      await adminIdeasService.updateIdea(idea.id, { status: STATUS_TO_API[newStatus] });
      toast.success(`Statut → ${statusConfig[newStatus].label}`);
      await refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec du changement de statut");
    } finally {
      setPendingAction(null);
    }
  };

  const handleSaveNote = async () => {
    if (!idea) return;
    setPendingAction("note");
    try {
      await adminIdeasService.addAdminNote(idea.id, adminNote.trim());
      toast.success("Note admin enregistrée");
      await refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de l'enregistrement");
    } finally {
      setPendingAction(null);
    }
  };

  const handleSaveAssign = async () => {
    if (!idea) return;
    setPendingAction("assign");
    try {
      await adminIdeasService.assignIdea(idea.id, assignedTo.trim() || null);
      toast.success(assignedTo.trim() ? "Idée assignée" : "Assignation retirée");
      await refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de l'assignation");
    } finally {
      setPendingAction(null);
    }
  };

  const handleToggleFeatured = async () => {
    if (!idea) return;
    setPendingAction("feature");
    try {
      await adminIdeasService.toggleFeatured(idea.id, !idea.featured);
      toast.success(idea.featured ? "Retirée de la une" : "Mise en avant");
      await refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la mise à jour");
    } finally {
      setPendingAction(null);
    }
  };

  const handleSummarize = async () => {
    if (!idea) return;
    setPendingAction("summarize");
    try {
      const updated = await adminIdeasService.summarizeIdea(idea.id);
      setAiSummary(updated.ai_summary ?? null);
      toast.success("Résumé IA généré");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la génération");
    } finally {
      setPendingAction(null);
    }
  };

  const handleDelete = async () => {
    if (!idea) return;
    if (!window.confirm(`Mettre l'idée "${idea.ideaCode ?? idea.title}" à la corbeille ?`)) return;
    setPendingAction("delete");
    try {
      await adminIdeasService.deleteIdea(idea.id);
      toast.success("Idée déplacée vers la corbeille");
      onBack();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la suppression");
      setPendingAction(null);
    }
  };

  // ── Loading / error / not-found views ──────────────────────────────────
  if (status === "loading" && !idea) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin mb-2" />
        <p className="text-sm">Chargement de l&apos;idée…</p>
      </div>
    );
  }

  if (status === "error" && !idea) {
    return (
      <div className="space-y-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" /> Retour
        </Button>
        <div className="rounded-md border border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20 p-3 text-sm text-amber-700 dark:text-amber-400">
          Idée introuvable côté API · {error}
        </div>
      </div>
    );
  }

  if (!idea) return null;

  const cat = categoryConfig[idea.category];
  const st = statusConfig[idea.status];
  const currentFlowIndex = statusFlow.indexOf(idea.status);
  void currentFlowIndex;

  return (
    <div className="space-y-4">
      {/* Header */}
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-start gap-4">
        <Button variant="ghost" size="icon" onClick={onBack} className="shrink-0 mt-1">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs font-mono text-muted-foreground">{idea.ideaCode ?? idea.id.slice(0, 8)}</span>
            {idea.featured && <Star className="h-4 w-4 text-amber-400 fill-amber-400" />}
            {idea.flagged && <Badge variant="outline" className="text-[9px] bg-red-500/10 text-red-500 border-red-500/20 gap-1"><Flag className="h-3 w-3" />Signalé</Badge>}
            <Badge variant="outline" className={`text-[9px] ${cat.bg} ${cat.color}`}>{cat.label}</Badge>
          </div>
          <h2 className="text-xl font-bold">{idea.title}</h2>
          <p className="text-sm text-muted-foreground mt-1">{idea.summary}</p>
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            {idea.tags.map((tag) => (
              <Badge key={tag} variant="outline" className="text-[10px]">{tag}</Badge>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Stats bar */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex items-center gap-6 rounded-xl border p-4">
        <div className="flex items-center gap-2">
          <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
          <span className="text-sm font-bold">{idea.votes}</span>
          <span className="text-xs text-muted-foreground">votes</span>
        </div>
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-blue-500" />
          <span className="text-sm font-bold">{idea.comments}</span>
          <span className="text-xs text-muted-foreground">commentaires</span>
        </div>
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-bold">{idea.views}</span>
          <span className="text-xs text-muted-foreground">vues</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Avatar className="h-6 w-6"><AvatarFallback className="text-[9px] bg-primary/10 text-primary">{idea.authorInitials}</AvatarFallback></Avatar>
          <span className="text-sm">{idea.author}</span>
          {idea.createdAt && <span className="text-xs text-muted-foreground">• {new Date(idea.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}</span>}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Media + Status workflow + Admin Note + Comments */}
        <div className="lg:col-span-8 space-y-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <IdeaMediaCard ideaId={ideaId} />
          </motion.div>

          {/* Status workflow */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">Pipeline de statut</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-1">
                  {statusFlow.map((s, i) => {
                    const cfg = statusConfig[s];
                    const isActive = s === idea.status;
                    const isPast = statusFlow.indexOf(idea.status) > i;
                    const isPending = pendingAction === `status:${s}`;
                    return (
                      <div key={s} className="flex items-center flex-1">
                        <button
                          onClick={() => handleStatusChange(s)}
                          disabled={pendingAction !== null}
                          className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-2.5 text-xs font-medium transition-all disabled:opacity-50 ${
                            isActive
                              ? `${cfg.bg} ${cfg.color} border-current shadow-sm`
                              : isPast
                              ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800"
                              : "border-muted text-muted-foreground hover:border-muted-foreground/30"
                          }`}
                        >
                          {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : isPast && !isActive ? <CheckCircle2 className="h-3.5 w-3.5" /> : <div className={`h-2.5 w-2.5 rounded-full ${isActive ? cfg.dot : "bg-muted-foreground/30"}`} />}
                          {cfg.label}
                        </button>
                        {i < statusFlow.length - 1 && <ChevronRight className="h-4 w-4 text-muted-foreground/40 shrink-0 mx-0.5" />}
                      </div>
                    );
                  })}
                  <div className="flex items-center">
                    <div className="w-px h-6 bg-muted mx-2" />
                    <button
                      onClick={() => handleStatusChange("rejetee")}
                      disabled={pendingAction !== null}
                      className={`flex items-center gap-1.5 rounded-lg border-2 px-3 py-2.5 text-xs font-medium transition-all disabled:opacity-50 ${
                        idea.status === "rejetee"
                          ? "bg-red-50 text-red-600 border-red-200 shadow-sm dark:bg-red-900/20 dark:border-red-800"
                          : "border-muted text-muted-foreground hover:border-red-300 hover:text-red-500"
                      }`}
                    >
                      {pendingAction === "status:rejetee" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
                      Rejetée
                    </button>
                  </div>
                </div>
                {st.next && idea.status !== "rejetee" && (
                  <div className="mt-3 flex justify-end">
                    <Button
                      size="sm"
                      className="gap-1.5"
                      onClick={() => st.next && handleStatusChange(st.next)}
                      disabled={pendingAction !== null}
                    >
                      Passer à : {statusConfig[st.next].label}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Admin Note (internal) */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="border-primary/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <Shield className="h-4 w-4 text-primary" />
                  Note admin <span className="font-normal text-muted-foreground/60 text-xs">(interne)</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Notes internes admin, contexte de décision, points d'attention…"
                  className="min-h-[100px] mb-3"
                  disabled={pendingAction !== null}
                />
                <div className="flex items-center justify-between">
                  <p className="text-[10px] text-muted-foreground">Cette note reste interne — non visible par l&apos;auteur.</p>
                  <Button
                    size="sm"
                    className="gap-1.5"
                    onClick={handleSaveNote}
                    disabled={pendingAction !== null || adminNote.trim() === (idea.adminNote ?? "").trim()}
                  >
                    {pendingAction === "note" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    Enregistrer
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Comments — wired to /ideas/{id}/comments endpoints */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <CommentsSection
              ideaId={ideaId}
              adminAuthorIds={idea.assignedTo ? [idea.assignedTo] : []}
            />
          </motion.div>
        </div>

        {/* Right sidebar */}
        <div className="lg:col-span-4 space-y-4">
          {/* Info */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm font-medium">Informations</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1"><User className="h-3 w-3" />Auteur</span>
                  <div className="flex items-center gap-1.5">
                    <Avatar className="h-5 w-5"><AvatarFallback className="text-[8px] bg-primary/10 text-primary">{idea.authorInitials}</AvatarFallback></Avatar>
                    <span className="text-sm font-medium">{idea.author}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1"><Tag className="h-3 w-3" />Catégorie</span>
                  <Badge variant="outline" className={`text-[10px] ${cat.bg} ${cat.color}`}>{cat.label}</Badge>
                </div>
                {idea.createdAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />Créé le</span>
                    <span className="text-xs">{new Date(idea.createdAt).toLocaleDateString("fr-FR")}</span>
                  </div>
                )}
                {idea.updatedAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />Mis à jour</span>
                    <span className="text-xs">{new Date(idea.updatedAt).toLocaleDateString("fr-FR")}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Actions admin */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm font-medium">Actions admin</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1.5 block">Assigner à (UUID utilisateur)</label>
                  <div className="flex gap-1.5">
                    <Input
                      value={assignedTo}
                      onChange={(e) => setAssignedTo(e.target.value)}
                      placeholder="Colle un UUID…"
                      className="h-8 text-xs font-mono"
                      disabled={pendingAction !== null}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleSaveAssign}
                      disabled={pendingAction !== null || assignedTo.trim() === (idea.assignedTo ?? "").trim()}
                    >
                      {pendingAction === "assign" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "OK"}
                    </Button>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">Laisse vide pour retirer.</p>
                </div>

                <div className="pt-2 space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className={`w-full gap-1.5 ${idea.featured ? "text-amber-500" : ""}`}
                    onClick={handleToggleFeatured}
                    disabled={pendingAction !== null}
                  >
                    {pendingAction === "feature" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Star className={`h-3.5 w-3.5 ${idea.featured ? "fill-amber-400 text-amber-400" : ""}`} />}
                    {idea.featured ? "Retirer de la une" : "Mettre en avant"}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5"
                    onClick={() => setReportOpen(true)}
                    disabled={pendingAction !== null}
                  >
                    <Flag className="h-3.5 w-3.5 text-amber-500" />
                    Signaler
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5 text-destructive"
                    onClick={handleDelete}
                    disabled={pendingAction !== null}
                  >
                    {pendingAction === "delete" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    Mettre à la corbeille
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Analyse IA — wired to POST /ideas/{id}/summarize. The summary
              persists server-side so it survives reloads. */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="border-violet-500/20 bg-violet-500/5">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium text-violet-600">
                  <Sparkles className="h-4 w-4" />
                  Analyse IA
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {aiSummary ? (
                  <p className="text-xs text-foreground/80 whitespace-pre-wrap leading-relaxed">{aiSummary}</p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Aucun résumé pour l&apos;instant. Clique pour en générer un.
                  </p>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full gap-1.5 border-violet-300/50 text-violet-600 hover:bg-violet-500/10"
                  onClick={handleSummarize}
                  disabled={pendingAction !== null}
                >
                  {pendingAction === "summarize" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  {aiSummary ? "Régénérer" : "Générer un résumé IA"}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>

      <ReportIdeaDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        idea={idea}
        onReported={() => { setReportOpen(false); refetch(); }}
      />
    </div>
  );
}
