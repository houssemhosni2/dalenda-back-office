"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2Icon } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocalePath } from "@/hooks/use-locale";

/**
 * Client-side route guard. Wrap any subtree that should only render for
 * authenticated users — if the current session is missing / expired, the
 * user is redirected to /admin-login with their original destination
 * preserved as a `redirect` query param, so they bounce back after logging
 * in. While auth state is still hydrating from storage, a small spinner is
 * shown instead of the gated UI to avoid flashes of 403s on API calls.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const localePath = useLocalePath();

  useEffect(() => {
    if (isLoading || isAuthenticated) return;
    const qs = searchParams?.toString();
    const target = pathname + (qs ? `?${qs}` : "");
    router.replace(`${localePath("/dashboard/admin-login")}?redirect=${encodeURIComponent(target)}`);
  }, [isLoading, isAuthenticated, pathname, searchParams, router, localePath]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2Icon className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Chargement…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return <>{children}</>;
}
