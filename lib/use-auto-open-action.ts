"use client";

import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";

/**
 * Opens a module's "create" modal automatically when the URL has `?action=new`.
 *
 * Reads from window.location directly (always synchronous in the browser),
 * then strips the query param so a reload won't re-open the modal.
 *
 * @example
 *   useAutoOpenAction(() => setShowForm("add"));
 */
export function useAutoOpenAction(open: () => void) {
  const router = useRouter();
  const pathname = usePathname();
  const firedRef = useRef(false);
  const openRef = useRef(open);

  // Keep latest callback in a ref so useEffect can call the current one.
  useEffect(() => { openRef.current = open; });

  useEffect(() => {
    if (firedRef.current) return;
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("action") !== "new") return;
    firedRef.current = true;

    // Defer to next tick so the modal component is fully mounted before we trigger it.
    const id = window.setTimeout(() => {
      openRef.current();
      params.delete("action");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }, 0);

    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
