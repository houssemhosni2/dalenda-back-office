"use client";

import { useCallback } from "react";

export interface Permission {
  resource: string;
  action: string;
}

export function usePermissions() {
  const hasPermission = useCallback((_resource: string, _action: string) => true, []);
  const hasAnyPermission = useCallback((_checks: { resource: string; action: string }[]) => true, []);
  const hasAllPermissions = useCallback((_checks: { resource: string; action: string }[]) => true, []);
  const getResourcePermissions = useCallback((_resource: string): Permission[] => [], []);
  const can = useCallback(
    (_resource: string) => ({ create: true, read: true, update: true, delete: true, export: true }),
    []
  );
  const refresh = useCallback(() => {}, []);

  return {
    permissions: [] as Permission[],
    loading: false,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    getResourcePermissions,
    can,
    refresh,
  };
}

export function clearPermissionsCache() {}
