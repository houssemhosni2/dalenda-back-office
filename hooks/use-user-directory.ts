"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  type ApiUser,
  listUsers,
  listDeletedUsers,
  deriveDisplayName,
  deriveInitials,
  deriveAvatarColor,
} from "@/lib/api/users";
import { ADMIN_LIST_PAGE_SIZE } from "@/lib/constants";

/**
 * In-memory user directory shared by every consumer of `useUserDirectory()`.
 * Audit logs, role pages, notifications, etc. all reference users by id —
 * this turns those numeric ids into human names + initials + avatar color
 * without each component having to know about pagination or fetching.
 *
 * Why a module-level cache instead of React Query:
 *   - We don't have RQ in the project.
 *   - The user list is small (admin orgs: <500 users) and changes rarely.
 *   - One fetch on first mount, then every consumer reads from the same Map.
 *
 * Cache invalidation:
 *   - Manual via `invalidateUserDirectory()` after creating/deleting a user.
 *   - Automatic on full page reload (cache is module-level memory).
 */

let cache: Map<number, ApiUser> | null = null;
let inFlight: Promise<Map<number, ApiUser>> | null = null;
const subscribers = new Set<(directory: Map<number, ApiUser>) => void>();

async function fetchAllUsers(): Promise<Map<number, ApiUser>> {
  if (cache) return cache;
  if (inFlight) return inFlight;

  inFlight = (async () => {
    try {
      // Both active and soft-deleted — audit logs reference users that
      // may have been deleted since they acted.
      const [active, deleted] = await Promise.all([
        listUsers({ limit: ADMIN_LIST_PAGE_SIZE, page: 1 }).catch(
          () => ({ items: [] as ApiUser[], total: 0, page: 1, limit: 0 }),
        ),
        listDeletedUsers({ limit: ADMIN_LIST_PAGE_SIZE, page: 1 }).catch(
          () => ({ items: [] as ApiUser[], total: 0, page: 1, limit: 0 }),
        ),
      ]);
      const map = new Map<number, ApiUser>();
      for (const u of [...active.items, ...deleted.items]) map.set(u.id, u);
      cache = map;
      // Notify any already-mounted consumers (in case the fetch finished
      // after they subscribed).
      subscribers.forEach(cb => cb(map));
      return map;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

/** Drop the cache so the next consumer triggers a fresh fetch. Call this
 *  after creating/updating/deleting a user to keep displayed names fresh. */
export function invalidateUserDirectory() {
  cache = null;
}

export interface UserDirectory {
  isLoading: boolean;
  /** Every known user as a flat array — handy for autocomplete / pickers
   *  that need to iterate. Sorted alphabetically by display-derived name
   *  so list rendering stays stable across renders. */
  users: ApiUser[];
  /** Full ApiUser if known, null otherwise. */
  getUser: (id: number) => ApiUser | null;
  /** Display name with "(supprimé)" suffix for soft-deleted users.
   *  Falls back to "User #id" when the id isn't in the directory. */
  getDisplayName: (id: number) => string;
  /** 2-letter initials for an avatar badge. "?" fallback. */
  getInitials: (id: number) => string;
  /** Tailwind bg color class for the avatar — same user always same color. */
  getAvatarColor: (id: number) => string;
  /** True when the user has been soft-deleted. */
  isDeleted: (id: number) => boolean;
  /** Email if known. */
  getEmail: (id: number) => string | null;
}

export function useUserDirectory(): UserDirectory {
  const [directory, setDirectory] = useState<Map<number, ApiUser>>(cache ?? new Map());
  const [isLoading, setIsLoading] = useState(!cache);

  useEffect(() => {
    if (cache) {
      // Cache already populated by a previous consumer — nothing to do.
      setDirectory(cache);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    let cancelled = false;
    fetchAllUsers()
      .then(map => {
        if (cancelled) return;
        setDirectory(map);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    // Subscribe so a parallel consumer that started fetching first can
    // notify us when it's done.
    const onUpdate = (map: Map<number, ApiUser>) => {
      if (!cancelled) setDirectory(map);
    };
    subscribers.add(onUpdate);
    return () => {
      cancelled = true;
      subscribers.delete(onUpdate);
    };
  }, []);

  const getUser = useCallback((id: number) => directory.get(id) ?? null, [directory]);

  const getDisplayName = useCallback((id: number) => {
    const u = directory.get(id);
    if (!u) return `User #${id}`;
    const base = deriveDisplayName(u);
    return u.deleted_at ? `${base} (supprimé)` : base;
  }, [directory]);

  const getInitials = useCallback((id: number) => {
    const u = directory.get(id);
    return u ? deriveInitials(u) : "?";
  }, [directory]);

  const getAvatarColor = useCallback((id: number) => {
    const u = directory.get(id);
    if (!u) return "bg-slate-500";
    if (u.deleted_at) return "bg-slate-400";
    return deriveAvatarColor(u);
  }, [directory]);

  const isDeleted = useCallback((id: number) => Boolean(directory.get(id)?.deleted_at), [directory]);
  const getEmail = useCallback((id: number) => directory.get(id)?.email ?? null, [directory]);

  // Stable sorted snapshot for list iteration (pickers, autocompletes).
  const users = useMemo(() => {
    const arr = Array.from(directory.values());
    arr.sort((a, b) => deriveDisplayName(a).localeCompare(deriveDisplayName(b)));
    return arr;
  }, [directory]);

  return useMemo(() => ({
    isLoading,
    users,
    getUser,
    getDisplayName,
    getInitials,
    getAvatarColor,
    isDeleted,
    getEmail,
  }), [isLoading, users, getUser, getDisplayName, getInitials, getAvatarColor, isDeleted, getEmail]);
}
