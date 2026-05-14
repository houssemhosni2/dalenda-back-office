"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Loader2, RotateCcw, Trash2, Trash, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { adminIdeasService } from "@/lib/services/admin-ideas-service";
import { adaptIdea, type AdaptedIdea } from "./adapt-idea";
import { statusConfig, categoryConfig } from "./ideas-shared-data";

export function DeletedIdeasTab() {
  const [ideas, setIdeas] = useState<AdaptedIdea[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const fetchDeleted = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const res = await adminIdeasService.listDeletedIdeas({ page: 1, size: 50 });
      setIdeas((res.items ?? []).map(adaptIdea));
      setTotal(res.total ?? res.items?.length ?? 0);
      setStatus("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    fetchDeleted();
  }, [fetchDeleted]);

  const handleRestore = async (idea: AdaptedIdea) => {
    const label = idea.ideaCode ?? idea.title;
    if (!window.confirm(`Restaurer l'idée "${label}" ?`)) return;
    setPendingId(idea.id);
    try {
      await adminIdeasService.restoreIdea(idea.id);
      toast.success("Idée restaurée");
      await fetchDeleted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la restauration");
    } finally {
      setPendingId(null);
    }
  };

  const handleHardDelete = async (idea: AdaptedIdea) => {
    const label = idea.ideaCode ?? idea.title;
    if (!window.confirm(`Supprimer DÉFINITIVEMENT l'idée "${label}" ?\n\nCette action est irréversible.`)) return;
    setPendingId(idea.id);
    try {
      await adminIdeasService.hardDeleteIdea(idea.id);
      toast.success("Idée supprimée définitivement");
      await fetchDeleted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la suppression définitive");
    } finally {
      setPendingId(null);
    }
  };

  const pill = useMemo(() => {
    if (status === "loading") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-muted bg-muted/30 px-2.5 py-1 text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" />
          Chargement…
        </span>
      );
    }
    if (status === "error") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 dark:text-amber-300" title={error ?? undefined}>
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Erreur API · {error}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-600 dark:text-emerald-300">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        {total} idée{total > 1 ? "s" : ""} dans la corbeille
      </span>
    );
  }, [status, error, total]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-[11px]">{pill}</div>

      <Card>
        <CardContent className="p-0">
          {status === "loading" && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/70 mb-2" />
              <p className="text-sm text-muted-foreground">Chargement de la corbeille…</p>
            </div>
          )}
          {status === "success" && ideas.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Trash className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">La corbeille est vide</p>
              <p className="text-xs text-muted-foreground mt-1">Les idées supprimées apparaîtront ici.</p>
            </div>
          )}
          {ideas.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="px-4 py-3 text-left font-medium">Idée</th>
                    <th className="px-4 py-3 text-left font-medium">Auteur</th>
                    <th className="px-4 py-3 text-left font-medium">Catégorie</th>
                    <th className="px-4 py-3 text-left font-medium">Statut</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {ideas.map((idea, index) => {
                    const cat = categoryConfig[idea.category];
                    const st = statusConfig[idea.status];
                    return (
                      <motion.tr
                        key={idea.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.02 * index }}
                        className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Lightbulb className="h-3.5 w-3.5 text-muted-foreground/40 shrink-0" />
                            <div>
                              <span className="text-[10px] font-mono text-muted-foreground">{idea.ideaCode ?? idea.id.slice(0, 8)}</span>
                              <p className="text-sm font-medium truncate max-w-[280px]">{idea.title}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-[9px] bg-primary/10 text-primary">{idea.authorInitials}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm">{idea.author}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={`text-[9px] ${cat.bg} ${cat.color}`}>{cat.label}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={`text-[9px] ${st.bg} ${st.color}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${st.dot} mr-1`} />
                            {st.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 gap-1.5 text-xs"
                              onClick={() => handleRestore(idea)}
                              disabled={pendingId === idea.id}
                              title="Restaurer"
                            >
                              {pendingId === idea.id
                                ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                : <RotateCcw className="h-3.5 w-3.5 text-emerald-600" />}
                              Restaurer
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 gap-1.5 text-xs"
                              onClick={() => handleHardDelete(idea)}
                              disabled={pendingId === idea.id}
                              title="Supprimer définitivement"
                            >
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              Définitif
                            </Button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
