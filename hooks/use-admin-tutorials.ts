"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { adminTutorialsService } from "@/lib/services/admin-tutorials-service";

type Status = "idle" | "loading" | "success" | "error";

interface AsyncState<T> {
  data: T | null;
  status: Status;
  error: string | null;
  /** Manually refetch — handy after a write that may invalidate the cached view. */
  refetch: () => Promise<void>;
}

// Generic async wrapper: turns any service call into a hook returning
// `{ data, status, error, refetch }`. Cancels in-flight responses on unmount
// to avoid setState-after-unmount warnings.
function useAsync<T>(fn: () => Promise<T>, deps: React.DependencyList = []): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const cancelledRef = useRef(false);

  const run = useCallback(async () => {
    cancelledRef.current = false;
    setStatus("loading");
    setError(null);
    try {
      const result = await fn();
      if (cancelledRef.current) return;
      setData(result);
      setStatus("success");
    } catch (err: unknown) {
      if (cancelledRef.current) return;
      setError(err instanceof Error ? err.message : String(err));
      setStatus("error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
    return () => {
      cancelledRef.current = true;
    };
  }, [run]);

  return { data, status, error, refetch: run };
}

// ─── Read hooks ──────────────────────────────────────────────────────────────

export function useTutorialsList(params?: Parameters<typeof adminTutorialsService.listTutorials>[0]) {
  return useAsync(
    () => adminTutorialsService.listTutorials(params),
    [JSON.stringify(params ?? {})],
  );
}

export function useTutorial(uuid: string | null) {
  return useAsync(
    () => uuid ? adminTutorialsService.getTutorial(uuid) : Promise.resolve(null as never),
    [uuid],
  );
}

export function useFeaturedTutorials() {
  return useAsync(() => adminTutorialsService.listFeatured(), []);
}

export function useTutorialCategories() {
  return useAsync(() => adminTutorialsService.listCategories(), []);
}

export function useTutorialTour() {
  return useAsync(() => adminTutorialsService.getTour(), []);
}

export function useDeletedTutorials(params?: { page?: number; size?: number }) {
  return useAsync(
    () => adminTutorialsService.listDeleted(params),
    [JSON.stringify(params ?? {})],
  );
}

// ─── Completion / progress (per-user) ────────────────────────────────────────

export function useMyCompletions() {
  return useAsync(() => adminTutorialsService.listMyCompletions(), []);
}

export function useMyProgress() {
  return useAsync(() => adminTutorialsService.getMyProgress(), []);
}

export function useMyProgressByCategory() {
  return useAsync(() => adminTutorialsService.getMyProgressByCategory(), []);
}

// Admin-only platform-wide KPIs.
export function usePlatformStats() {
  return useAsync(() => adminTutorialsService.getPlatformStats(), []);
}
