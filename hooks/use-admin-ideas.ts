"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { adminIdeasService } from "@/lib/services/admin-ideas-service";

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

export function useAdminIdeasList(params?: Parameters<typeof adminIdeasService.listAdminIdeas>[0]) {
  return useAsync(
    () => adminIdeasService.listAdminIdeas(params),
    [JSON.stringify(params ?? {})],
  );
}

export function useAdminIdeasOverview() {
  return useAsync(() => adminIdeasService.getOverview(), []);
}

export function useAdminTopVoted() {
  return useAsync(() => adminIdeasService.getTopVoted(), []);
}

export function useAdminStatusDistribution() {
  return useAsync(() => adminIdeasService.getStatusDistribution(), []);
}

export function useAdminCategoryDistribution() {
  return useAsync(() => adminIdeasService.getCategoryDistribution(), []);
}

export function useAdminRecentIdeas() {
  return useAsync(() => adminIdeasService.getRecent(), []);
}

export function useAdminModerationSummary() {
  return useAsync(() => adminIdeasService.getModerationSummary(), []);
}

export function useAdminFlaggedIdeas() {
  return useAsync(() => adminIdeasService.getFlagged(), []);
}

export function useAdminCategories() {
  return useAsync(() => adminIdeasService.listCategories(), []);
}

export function useAdminTags() {
  return useAsync(() => adminIdeasService.listTags(), []);
}
