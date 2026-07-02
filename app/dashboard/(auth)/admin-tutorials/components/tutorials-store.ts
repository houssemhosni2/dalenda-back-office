"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  adminTutorialsService,
  type CategoryItem,
  type GlobalStatsResponse,
} from "@/lib/services/admin-tutorials-service";
import { adaptTutorial, tutorialToCreateInput, tutorialToUpdateInput } from "./adapt-tutorial";
import type { Tutorial } from "./tutorials-data";

/**
 * Tutorial catalog backed by the tutorials microservice (proxy at /api/tutorials).
 *
 * Mutations are async under the hood but return void from the store's
 * perspective so the existing fire-and-forget call-sites in the page keep
 * working. Each mutation refetches the canonical catalog from the backend
 * on success, and surfaces errors via sonner toast.
 *
 * The featured invariant (at most one featured) is enforced server-side
 * by POST /tutorials/{uuid}/feature — the client just calls the toggle.
 */

// ─── Slug helper (cosmetic only — backend uses UUID for keys) ───────────────

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
}

// ─── Store ──────────────────────────────────────────────────────────────────

export interface TutorialsStore {
  tutorials: Tutorial[];
  /** True after the first successful fetch from the backend. */
  hydrated: boolean;
  /** Categories with backend-computed counts (for filter chips). */
  categories: CategoryItem[];
  /** Aggregate platform stats (admin-only, polled on hydrate). */
  stats: GlobalStatsResponse | null;
  addTutorial: (t: Tutorial) => void;
  updateTutorial: (id: string, patch: Partial<Tutorial>) => void;
  /** Hard-delete a tutorial (irreversible). Use archiveTutorial for soft-delete. */
  deleteTutorial: (id: string) => void;
  /** Move a published tutorial into the archive (reversible). */
  archiveTutorial: (id: string) => void;
  /** Bring an archived tutorial back to published. */
  republishTutorial: (id: string) => void;
  /** Toggle the featured flag — backend handles single-featured invariant. */
  toggleFeatured: (id: string) => void;
  /** Persist a new position via POST /tutorials/{uuid}/reorder. */
  reorderTutorial: (id: string, position: number) => void;
  /** Refetch the catalog from the backend — exposed for explicit reloads. */
  refresh: () => Promise<void>;
  /** Returns the catalog as pretty-printed JSON for download/copy. */
  exportCatalog: () => string;
}

export function useTutorialsStore(): TutorialsStore {
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [stats, setStats] = useState<GlobalStatsResponse | null>(null);

  const refresh = useCallback(async () => {
    try {
      // Fetch everything we want for the admin dashboard in parallel — keeps
      // initial paint snappy. `categories` and `stats` failures are silent
      // (they're nice-to-haves; the page still works without them).
      const [published, deleted, cats, platformStats] = await Promise.all([
        adminTutorialsService.listTutorials({ size: 100 }),
        adminTutorialsService.listDeleted({ size: 100 }).catch(() => [] as never[]),
        adminTutorialsService.listCategories().catch(() => [] as CategoryItem[]),
        adminTutorialsService.getPlatformStats().catch(() => null),
      ]);
      const all = [
        ...published.items.map(dto => adaptTutorial(dto, "published")),
        ...(Array.isArray(deleted) ? deleted.map(dto => adaptTutorial(dto, "deleted")) : []),
      ];
      // Sort published tutorials by backend `position` so drag-drop reorder
      // edits are reflected on next refresh without extra client-side sorting.
      all.sort((a, b) => {
        const ap = a.position ?? Number.MAX_SAFE_INTEGER;
        const bp = b.position ?? Number.MAX_SAFE_INTEGER;
        return ap - bp;
      });
      setTutorials(all);
      setCategories(cats);
      setStats(platformStats);
      setHydrated(true);
    } catch (err) {
      toast.error("Chargement impossible", {
        description: err instanceof Error ? err.message : "Le service tutoriels est injoignable.",
      });
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addTutorial = useCallback((t: Tutorial) => {
    (async () => {
      try {
        const created = await adminTutorialsService.createTutorial(tutorialToCreateInput(t));
        // The backend handles the single-featured invariant when `featured`
        // is set on create, so no extra toggle call is needed here.
        await refresh();
        // Surface the assigned uuid back through the state so the just-created
        // tutorial can be acted on (edit/archive) without another fetch.
        if (created.id) {
          setTutorials(prev =>
            prev.some(p => p.id === created.id)
              ? prev
              : [...prev, adaptTutorial(created, "published")],
          );
        }
      } catch (err) {
        toast.error("Création impossible", {
          description: err instanceof Error ? err.message : "Erreur inconnue",
        });
      }
    })();
  }, [refresh]);

  const updateTutorial = useCallback((id: string, patch: Partial<Tutorial>) => {
    (async () => {
      const current = tutorials.find(t => t.id === id);
      if (!current) {
        toast.error("Tutoriel introuvable", { description: `id "${id}" absent du catalogue local.` });
        return;
      }
      try {
        const merged: Tutorial = { ...current, ...patch };
        await adminTutorialsService.updateTutorial(id, tutorialToUpdateInput(merged));
        // The PUT payload carries `featured` so we don't need a separate
        // toggle call — backend will handle the single-featured invariant.
        await refresh();
      } catch (err) {
        toast.error("Mise à jour impossible", {
          description: err instanceof Error ? err.message : "Erreur inconnue",
        });
      }
    })();
  }, [tutorials, refresh]);

  const deleteTutorial = useCallback((id: string) => {
    (async () => {
      try {
        await adminTutorialsService.hardDeleteTutorial(id);
        await refresh();
      } catch (err) {
        toast.error("Suppression impossible", {
          description: err instanceof Error ? err.message : "Erreur inconnue",
        });
      }
    })();
  }, [refresh]);

  const archiveTutorial = useCallback((id: string) => {
    (async () => {
      // Optimistic: flip the local status immediately, reconcile after refetch.
      setTutorials(prev => prev.map(t =>
        t.id === id
          ? { ...t, status: "archived" as const, archivedAt: new Date().toISOString(), isFeatured: undefined }
          : t,
      ));
      try {
        await adminTutorialsService.archiveTutorial(id);
        await refresh();
      } catch (err) {
        toast.error("Archivage impossible", {
          description: err instanceof Error ? err.message : "Erreur inconnue",
        });
        await refresh();
      }
    })();
  }, [refresh]);

  const republishTutorial = useCallback((id: string) => {
    (async () => {
      setTutorials(prev => prev.map(t =>
        t.id === id
          ? { ...t, status: "published" as const, archivedAt: undefined }
          : t,
      ));
      try {
        await adminTutorialsService.restoreTutorial(id);
        await refresh();
      } catch (err) {
        toast.error("Republication impossible", {
          description: err instanceof Error ? err.message : "Erreur inconnue",
        });
        await refresh();
      }
    })();
  }, [refresh]);

  const toggleFeatured = useCallback((id: string) => {
    (async () => {
      try {
        await adminTutorialsService.toggleFeatured(id);
        await refresh();
      } catch (err) {
        toast.error("Mise en avant impossible", {
          description: err instanceof Error ? err.message : "Erreur inconnue",
        });
      }
    })();
  }, [refresh]);

  const reorderTutorial = useCallback((id: string, position: number) => {
    // Optimistic local reorder — set the new position immediately, re-sort,
    // then reconcile on refresh. Avoids the visible flicker that would
    // otherwise occur while the backend round-trips.
    setTutorials(prev => {
      const cloned = prev.map(t => (t.id === id ? { ...t, position } : t));
      cloned.sort((a, b) => {
        const ap = a.position ?? Number.MAX_SAFE_INTEGER;
        const bp = b.position ?? Number.MAX_SAFE_INTEGER;
        return ap - bp;
      });
      return cloned;
    });
    (async () => {
      try {
        await adminTutorialsService.reorderTutorial(id, position);
        await refresh();
      } catch (err) {
        toast.error("Réordonnancement impossible", {
          description: err instanceof Error ? err.message : "Erreur inconnue",
        });
        await refresh();
      }
    })();
  }, [refresh]);

  const exportCatalog = useCallback(() => {
    return JSON.stringify(tutorials, null, 2);
  }, [tutorials]);

  return {
    tutorials,
    hydrated,
    categories,
    stats,
    addTutorial,
    updateTutorial,
    deleteTutorial,
    archiveTutorial,
    republishTutorial,
    toggleFeatured,
    reorderTutorial,
    refresh,
    exportCatalog,
  };
}
