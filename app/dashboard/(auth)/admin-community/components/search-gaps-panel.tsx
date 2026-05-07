"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  SearchXIcon,
  TrashIcon,
  Loader2Icon,
  RefreshCwIcon,
  AlertCircleIcon,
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
import {
  listSearchGaps,
  dismissSearchGap,
  clearAllSearchGaps,
  type FailedSearch,
  type SearchSource,
} from "@/lib/api/community/search-gaps";

const PAGE_SIZE = 20;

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

/**
 * "Insights" panel that surfaces searches users ran but which returned 0
 * results — useful to spot content gaps (topics nobody is covering yet,
 * communities that don't exist but should, etc.).
 */
export function SearchGapsPanel() {
  const [gaps, setGaps] = useState<FailedSearch[]>([]);
  const [nextCursor, setNextCursor] = useState<string | number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterSource, setFilterSource] = useState<SearchSource | "all">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [clearAllConfirm, setClearAllConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    listSearchGaps({
      source: filterSource !== "all" ? filterSource : undefined,
      limit: PAGE_SIZE,
    })
      .then(page => {
        if (cancelled) return;
        setGaps(Array.isArray(page?.items) ? page.items : []);
        setNextCursor(page?.next_cursor ?? null);
        setHasMore(Boolean(page?.has_more));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Erreur de chargement");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [reloadKey, filterSource]);

  const loadMore = async () => {
    if (loadingMore || !hasMore || nextCursor === null) return;
    setLoadingMore(true);
    try {
      const page = await listSearchGaps({
        source: filterSource !== "all" ? filterSource : undefined,
        limit: PAGE_SIZE,
        cursor: nextCursor,
      });
      setGaps(prev => {
        const seen = new Set(prev.map(g => g.uuid));
        return [...prev, ...(page.items ?? []).filter(g => !seen.has(g.uuid))];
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

  const handleDismiss = async (g: FailedSearch) => {
    setBusyId(g.uuid);
    try {
      await dismissSearchGap(g.uuid);
      setGaps(prev => prev.filter(x => x.uuid !== g.uuid));
      toast.success("Recherche écartée");
    } catch (err) {
      toast.error("Échec", { description: err instanceof Error ? err.message : "Erreur inconnue" });
    } finally {
      setBusyId(null);
    }
  };

  const handleClearAll = async () => {
    setClearing(true);
    try {
      await clearAllSearchGaps();
      setGaps([]);
      setNextCursor(null);
      setHasMore(false);
      toast.success("Toutes les recherches ont été effacées");
      setClearAllConfirm(false);
    } catch (err) {
      toast.error("Échec", { description: err instanceof Error ? err.message : "Erreur inconnue" });
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <SearchXIcon className="h-4 w-4 text-rose-500" />
        <h3 className="text-sm font-semibold">Recherches sans résultat</h3>
        <Badge variant="secondary" className="text-[10px]">{gaps.length}</Badge>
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

      <p className="text-xs text-muted-foreground">
        Utilisateurs qui ont cherché ces termes sans rien trouver — opportunité de créer du contenu ou des communautés.
      </p>

      {/* Filter row */}
      <div className="flex items-center gap-2">
        <Select value={filterSource} onValueChange={(v) => setFilterSource(v as SearchSource | "all")}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Source" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les sources</SelectItem>
            <SelectItem value="posts">Posts</SelectItem>
            <SelectItem value="communities">Communautés</SelectItem>
          </SelectContent>
        </Select>
        {gaps.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setClearAllConfirm(true)}
            className="ml-auto text-xs gap-1.5 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            Tout effacer
          </Button>
        )}
      </div>

      {/* Loading / error */}
      {loading && gaps.length === 0 ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
        </div>
      ) : error && gaps.length === 0 ? (
        <Card className="border-rose-500/30">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <AlertCircleIcon className="h-8 w-8 text-rose-500" />
            <p className="text-xs font-medium">Impossible de charger les insights</p>
            <p className="text-[11px] text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : gaps.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
            <SearchXIcon className="h-8 w-8 text-emerald-500/40" />
            <p className="text-xs text-muted-foreground">Aucune recherche sans résultat — la couverture du contenu est bonne.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {gaps.map((g, i) => {
            const isBusy = busyId === g.uuid;
            return (
              <motion.div
                key={g.uuid}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.3) }}
              >
                <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="flex items-center gap-3 p-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 dark:bg-rose-950/40">
                      <SearchXIcon className="h-4 w-4 text-rose-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">{g.query}</code>
                        <Badge variant="outline" className="text-[9px] capitalize">{g.source}</Badge>
                        {g.hit_count > 1 && (
                          <Badge className="text-[9px] gap-1 bg-rose-500/10 text-rose-600 border-rose-500/30">
                            {g.hit_count}× recherchée
                          </Badge>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        Dernière recherche {timeAgo(g.last_searched_at)}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      onClick={() => handleDismiss(g)}
                      disabled={isBusy}
                      title="Écarter cette recherche"
                    >
                      {isBusy ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <TrashIcon className="h-3.5 w-3.5" />}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}

          {hasMore && (
            <div className="flex justify-center pt-1">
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
        </div>
      )}

      {/* Clear-all confirmation */}
      <ConfirmModal
        open={clearAllConfirm}
        tone="rose"
        title="Effacer toutes les recherches sans résultat ?"
        body={
          <>
            Toutes les <strong>{gaps.length}</strong> entrées seront supprimées. Cette action n&apos;est pas réversible.
            <br />
            <span className="text-[11px] text-muted-foreground">Préfère écarter une à une si tu veux garder l&apos;historique.</span>
          </>
        }
        confirmLabel="Tout effacer"
        confirming={clearing}
        onConfirm={handleClearAll}
        onClose={() => setClearAllConfirm(false)}
      />
    </div>
  );
}
