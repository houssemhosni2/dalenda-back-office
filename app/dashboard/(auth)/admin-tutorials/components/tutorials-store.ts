"use client";

import { useCallback, useEffect, useState } from "react";
import { TUTORIALS as SEED, type Tutorial } from "./tutorials-data";

/**
 * In-browser tutorial catalog backed by localStorage.
 *
 * Why not call an API: the back-office doesn't have a tutorials endpoint yet
 * (decided 2026-04-30). When it ships, swap loadCatalog/saveCatalog for fetch
 * calls — the consumer hook signature stays identical.
 *
 * Featured invariant: at most ONE tutorial may have isFeatured=true. The
 * mutators below enforce this so a careless edit doesn't break the hero card.
 */

const STORAGE_KEY = "jaido.admin.tutorials.catalog.v1";

function loadCatalog(): Tutorial[] {
  if (typeof window === "undefined") return SEED;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SEED;
    return parsed as Tutorial[];
  } catch {
    return SEED;
  }
}

function saveCatalog(tutorials: Tutorial[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tutorials));
  } catch {
    // localStorage quota — ignore, in-memory state still works for the session.
  }
}

/** Force at most one isFeatured=true across the whole list. */
function enforceSingleFeatured(list: Tutorial[], featuredSlug?: string): Tutorial[] {
  return list.map(t => {
    if (featuredSlug && t.slug !== featuredSlug && t.isFeatured) {
      return { ...t, isFeatured: false };
    }
    return t;
  });
}

/** Slugify a title — used for auto-generating slugs on create. */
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

/** Build a slug that doesn't collide with anything in the current list. */
export function uniqueSlug(base: string, list: Tutorial[]): string {
  const seed = slugify(base) || "tutoriel";
  if (!list.some(t => t.slug === seed)) return seed;
  let i = 2;
  while (list.some(t => t.slug === `${seed}-${i}`)) i++;
  return `${seed}-${i}`;
}

export interface TutorialsStore {
  tutorials: Tutorial[];
  /** True after the first client-side hydration from localStorage. */
  hydrated: boolean;
  addTutorial: (t: Tutorial) => void;
  updateTutorial: (slug: string, patch: Partial<Tutorial>) => void;
  deleteTutorial: (slug: string) => void;
  /** Wipe localStorage and reload from the SEED catalog. */
  resetToDefaults: () => void;
  /** Returns the catalog as pretty-printed JSON for download/copy. */
  exportCatalog: () => string;
  /** Replace the catalog with parsed JSON. Returns true on success. */
  importCatalog: (raw: string) => boolean;
}

export function useTutorialsStore(): TutorialsStore {
  // Use SEED for the very first render to avoid SSR/CSR mismatch on first
  // paint — useEffect below replaces it with the real localStorage state.
  const [tutorials, setTutorials] = useState<Tutorial[]>(SEED);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setTutorials(loadCatalog());
    setHydrated(true);
  }, []);

  const persist = useCallback((next: Tutorial[]) => {
    setTutorials(next);
    saveCatalog(next);
  }, []);

  const addTutorial = useCallback((t: Tutorial) => {
    setTutorials(prev => {
      const next = enforceSingleFeatured([...prev, t], t.isFeatured ? t.slug : undefined);
      saveCatalog(next);
      return next;
    });
  }, []);

  const updateTutorial = useCallback((slug: string, patch: Partial<Tutorial>) => {
    setTutorials(prev => {
      const updated = prev.map(t => (t.slug === slug ? { ...t, ...patch } : t));
      // If the patch promotes a tutorial to featured, demote the others.
      const featuredSlug = patch.isFeatured === true ? slug : undefined;
      const next = enforceSingleFeatured(updated, featuredSlug);
      saveCatalog(next);
      return next;
    });
  }, []);

  const deleteTutorial = useCallback((slug: string) => {
    setTutorials(prev => {
      const next = prev.filter(t => t.slug !== slug);
      saveCatalog(next);
      return next;
    });
  }, []);

  const resetToDefaults = useCallback(() => {
    persist(SEED);
  }, [persist]);

  const exportCatalog = useCallback(() => {
    return JSON.stringify(tutorials, null, 2);
  }, [tutorials]);

  const importCatalog = useCallback((raw: string): boolean => {
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return false;
      // Light shape check — bail if the first item doesn't have the basics.
      if (parsed.length > 0) {
        const sample = parsed[0];
        if (
          typeof sample?.slug !== "string" ||
          typeof sample?.title !== "string" ||
          typeof sample?.category !== "string"
        ) {
          return false;
        }
      }
      persist(parsed as Tutorial[]);
      return true;
    } catch {
      return false;
    }
  }, [persist]);

  return {
    tutorials,
    hydrated,
    addTutorial,
    updateTutorial,
    deleteTutorial,
    resetToDefaults,
    exportCatalog,
    importCatalog,
  };
}
