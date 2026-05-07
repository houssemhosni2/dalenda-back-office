"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  TrendingUpIcon,
  PinIcon,
  EyeIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  HashIcon,
  FlameIcon,
  SparklesIcon,
  ZapIcon,
  EyeOffIcon,
  AlertCircleIcon,
  RefreshCwIcon,
  Loader2Icon,
  TrashIcon,
  PlusIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  getTrendsOverview,
  pinTopic,
  unpinTopic,
  promoteTopic,
  unpromoteTopic,
  type TrendingTopic,
  type TrendsOverview,
} from "@/lib/api/community/trends";
import {
  listActivePromoted,
  deletePromoted,
  type PromotedContent,
} from "@/lib/api/community/promoted";
import { ConfirmModal } from "@/components/confirm-modal";
import { PromotedFormModal } from "./promoted-form-modal";
import { SearchGapsPanel } from "./search-gaps-panel";

// ─── Component ──────────────────────────────────────────────────────────────

export function TrendingManager() {
  const [overview, setOverview] = useState<TrendsOverview | null>(null);
  const [topics, setTopics] = useState<TrendingTopic[]>([]);
  const [promoted, setPromoted] = useState<PromotedContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyTopicId, setBusyTopicId] = useState<string | null>(null);
  const [busyPromoId, setBusyPromoId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [showCreatePromo, setShowCreatePromo] = useState(false);
  const [deletePromoConfirm, setDeletePromoConfirm] = useState<PromotedContent | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      getTrendsOverview(),
      listActivePromoted().catch((err) => {
        console.warn("Active promoted unavailable:", err);
        return [] as PromotedContent[];
      }),
    ])
      .then(([ov, pr]) => {
        if (cancelled) return;
        setOverview(ov);
        setTopics(Array.isArray(ov?.topics) ? ov.topics : []);
        setPromoted(Array.isArray(pr) ? pr : []);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Erreur de chargement des tendances");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [reloadKey]);

  const updateTopicLocal = (id: string, patch: Partial<TrendingTopic>) => {
    setTopics(prev => prev.map(t => t.id === id ? { ...t, ...patch } : t));
  };

  const handleTogglePin = async (t: TrendingTopic) => {
    setBusyTopicId(t.id);
    const next = !t.is_pinned;
    updateTopicLocal(t.id, { is_pinned: next });
    try {
      if (next) await pinTopic(t.id); else await unpinTopic(t.id);
      toast.success(next ? "Topic épinglé" : "Épingle retirée");
    } catch (err) {
      // Roll back.
      updateTopicLocal(t.id, { is_pinned: t.is_pinned });
      toast.error("Échec de l'épinglage", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setBusyTopicId(null);
    }
  };

  const handleTogglePromote = async (t: TrendingTopic) => {
    setBusyTopicId(t.id);
    const next = !t.is_promoted;
    updateTopicLocal(t.id, { is_promoted: next });
    try {
      if (next) await promoteTopic(t.id); else await unpromoteTopic(t.id);
      toast.success(next ? "Topic promu" : "Promotion arrêtée");
    } catch (err) {
      updateTopicLocal(t.id, { is_promoted: t.is_promoted });
      toast.error("Échec de la promotion", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setBusyTopicId(null);
    }
  };

  const handleDeletePromotedConfirm = async () => {
    if (!deletePromoConfirm) return;
    const p = deletePromoConfirm;
    setBusyPromoId(p.uuid);
    try {
      await deletePromoted(p.uuid);
      setPromoted(prev => prev.filter(x => x.uuid !== p.uuid));
      toast.success("Promotion supprimée");
    } catch (err) {
      toast.error("Échec de la suppression", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setBusyPromoId(null);
      setDeletePromoConfirm(null);
    }
  };

  const handlePromotedCreated = (created: PromotedContent) => {
    setPromoted(prev => [created, ...prev]);
    setShowCreatePromo(false);
    toast.success("Promotion créée", { description: created.title });
  };

  // ─── Loading / error ───────────────────────────────────────────────────────
  if (loading && topics.length === 0) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (error && topics.length === 0) {
    return (
      <Card className="border-rose-500/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <AlertCircleIcon className="h-10 w-10 text-rose-500" />
          <p className="text-sm font-medium">Impossible de charger les tendances</p>
          <p className="max-w-md text-xs text-muted-foreground">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setReloadKey(k => k + 1)} className="gap-2 mt-2">
            <RefreshCwIcon className="h-3.5 w-3.5" />
            Réessayer
          </Button>
        </CardContent>
      </Card>
    );
  }

  const totalViews = overview?.total_views ?? 0;
  const avgEngagement = overview?.avg_engagement ?? 0;

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Topics actifs", value: (overview?.active_topics ?? topics.length).toString(), icon: HashIcon, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/40" },
          { label: "Vues totales", value: totalViews >= 1000 ? `${(totalViews / 1000).toFixed(1)}K` : totalViews.toString(), icon: EyeIcon, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-950/40" },
          { label: "Engagement moyen", value: `${avgEngagement.toFixed(1)}%`, icon: TrendingUpIcon, color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-950/40" },
          { label: "Promus", value: (overview?.promoted_count ?? promoted.length).toString(), icon: SparklesIcon, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/40" },
        ].map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Card className="border-0 shadow-sm">
              <CardContent className="flex items-center gap-3 p-4">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${kpi.bg}`}>
                  <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                </div>
                <div>
                  <p className="text-xl font-bold tabular-nums">{kpi.value}</p>
                  <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Trending Topics Table */}
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center gap-2">
            <FlameIcon className="h-4 w-4 text-orange-500" />
            <h3 className="text-sm font-semibold">Topics en tendance</h3>
            <Badge variant="secondary" className="text-[10px]">{topics.length} actifs</Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setReloadKey(k => k + 1)}
              className="ml-auto gap-1.5"
            >
              <RefreshCwIcon className="h-3.5 w-3.5" />
              Actualiser
            </Button>
          </div>

          <Card className="border-0 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground w-8">#</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Topic</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Posts</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Vues</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Engagement</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Croissance</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {topics.map((topic, i) => {
                    const isBusy = busyTopicId === topic.id;
                    return (
                      <motion.tr
                        key={topic.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.03 }}
                        className="hover:bg-muted/20 transition-colors"
                      >
                        <td className="px-4 py-3 text-sm font-bold text-muted-foreground">{i + 1}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium">#{topic.name}</span>
                            {topic.is_pinned && (
                              <Badge variant="outline" className="text-[9px] gap-0.5 border-blue-200 text-blue-600 bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:bg-blue-950/30">
                                <PinIcon className="h-2.5 w-2.5" />Épinglé
                              </Badge>
                            )}
                            {topic.is_promoted && (
                              <Badge variant="outline" className="text-[9px] gap-0.5 border-amber-200 text-amber-600 bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:bg-amber-950/30">
                                <SparklesIcon className="h-2.5 w-2.5" />Promu
                              </Badge>
                            )}
                            {topic.category && <Badge variant="outline" className="text-[9px]">{topic.category}</Badge>}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center text-sm tabular-nums">{topic.post_count}</td>
                        <td className="px-4 py-3 text-center text-sm tabular-nums">
                          {topic.views >= 1000 ? `${(topic.views / 1000).toFixed(1)}K` : topic.views}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                              <div className="h-full rounded-full bg-violet-500" style={{ width: `${Math.min(topic.engagement * 7, 100)}%` }} />
                            </div>
                            <span className="text-xs tabular-nums">{topic.engagement.toFixed(1)}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${topic.growth >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                            {topic.growth >= 0 ? <ArrowUpIcon className="h-3 w-3" /> : <ArrowDownIcon className="h-3 w-3" />}
                            {Math.abs(topic.growth).toFixed(0)}%
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className={`h-7 w-7 ${topic.is_pinned ? "text-blue-500" : "text-muted-foreground"}`}
                              onClick={() => handleTogglePin(topic)}
                              disabled={isBusy}
                              title={topic.is_pinned ? "Retirer l'épingle" : "Épingler"}
                            >
                              {isBusy ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <PinIcon className="h-3.5 w-3.5" />}
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className={`h-7 w-7 ${topic.is_promoted ? "text-amber-500" : "text-muted-foreground"}`}
                              onClick={() => handleTogglePromote(topic)}
                              disabled={isBusy}
                              title={topic.is_promoted ? "Arrêter la promo" : "Promouvoir"}
                            >
                              <SparklesIcon className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                  {topics.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-xs text-muted-foreground">
                        Aucun topic en tendance pour le moment.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Promoted Content Sidebar */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2">
            <SparklesIcon className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-semibold">Contenu promu</h3>
            <Badge variant="secondary" className="text-[10px]">{promoted.length}</Badge>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowCreatePromo(true)}
              className="ml-auto h-7 text-xs gap-1.5"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              Nouvelle
            </Button>
          </div>

          <div className="space-y-3">
            {promoted.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
                  <EyeOffIcon className="h-6 w-6 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">Aucun contenu promu actif</p>
                </CardContent>
              </Card>
            ) : promoted.map((item, i) => {
              const isBusy = busyPromoId === item.uuid;
              return (
                <motion.div key={item.uuid} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08 }}>
                  <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline" className="text-[9px] capitalize">{item.content_type}</Badge>
                            <span className="relative flex h-2 w-2">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                            </span>
                          </div>
                          <p className="text-sm font-medium mt-1 truncate">{item.title}</p>
                          {item.description && <p className="text-[11px] text-muted-foreground line-clamp-2">{item.description}</p>}
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-red-500 hover:text-red-600 shrink-0"
                          onClick={() => setDeletePromoConfirm(item)}
                          disabled={isBusy}
                          title="Supprimer la promotion"
                        >
                          {isBusy ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <TrashIcon className="h-3.5 w-3.5" />}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1 tabular-nums">
                          <EyeIcon className="h-3 w-3" />
                          {item.reach.toLocaleString("fr-FR")} portée
                        </span>
                        <span className="text-[10px]">
                          {new Date(item.start_date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}
                          {" → "}
                          {new Date(item.end_date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Quick tips */}
          <Card className="border-0 shadow-sm bg-gradient-to-br from-violet-50 to-blue-50 dark:from-violet-950/30 dark:to-blue-950/30">
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-2">
                <ZapIcon className="h-4 w-4 text-violet-500" />
                <p className="text-sm font-semibold">Conseils</p>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                <li className="flex items-start gap-1.5">
                  <PinIcon className="h-3 w-3 mt-0.5 text-blue-500 shrink-0" />
                  <span><strong>Épingler</strong> place le topic en tête du feed côté client</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <SparklesIcon className="h-3 w-3 mt-0.5 text-amber-500 shrink-0" />
                  <span><strong>Promouvoir</strong> augmente sa visibilité dans les suggestions</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Insights — recherches sans résultat */}
      <div className="border-t pt-6">
        <SearchGapsPanel />
      </div>

      {/* Create promoted form */}
      <PromotedFormModal
        open={showCreatePromo}
        onClose={() => setShowCreatePromo(false)}
        onCreated={handlePromotedCreated}
      />

      {/* Delete promoted confirmation */}
      <ConfirmModal
        open={!!deletePromoConfirm}
        tone="rose"
        title="Supprimer la promotion ?"
        body={
          <>
            La promotion <strong>&quot;{deletePromoConfirm?.title ?? ""}&quot;</strong> sera retirée immédiatement de la sidebar côté client.
            <br />
            <span className="text-[11px] text-muted-foreground">Cette action est irréversible — il faudra en recréer une si besoin.</span>
          </>
        }
        confirmLabel="Supprimer"
        confirming={!!deletePromoConfirm && busyPromoId === deletePromoConfirm.uuid}
        onConfirm={handleDeletePromotedConfirm}
        onClose={() => setDeletePromoConfirm(null)}
      />
    </div>
  );
}
