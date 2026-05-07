"use client";

import { usePermissions } from "@/hooks/use-permissions";

interface CanProps {
  resource: string;
  action: string;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Conditionally renders children based on the user's permissions. The current
 * `usePermissions` stub always grants access (admins see everything in the
 * back-office), so this is effectively a passthrough — but it keeps the API
 * surface compatible with Achref's modules so we can plug a real RBAC layer
 * later without touching every call site.
 */
export function Can({ resource, action, fallback = null, children }: CanProps) {
  const { hasPermission } = usePermissions();
  if (!hasPermission(resource, action)) return <>{fallback}</>;
  return <>{children}</>;
}
