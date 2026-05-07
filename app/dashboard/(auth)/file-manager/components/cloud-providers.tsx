"use client";

import { useEffect, useMemo, useState } from "react";
import { Cloud, HardDrive, BookText } from "lucide-react";
import { RiGoogleFill, RiNotionFill } from "@remixicon/react";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";

export interface CloudProvider {
  id: string;
  connectionId?: string;
  providerId: string;
  label: string;
  accountLabel: string;
  sourceName: string;
  icon: React.ReactNode;
  color: string;
  indicatorColor: string;
  totalBytes: number;
}


type ProviderTemplate = Omit<CloudProvider, "id" | "providerId" | "accountLabel">;

const PROVIDER_CATALOG: Record<string, ProviderTemplate> = {
  cloud_dalenda: {
    label: "Dalenda Cloud",
    sourceName: "Cloud Dalenda",
    icon: <Cloud className="size-6 text-blue-500" />,
    color: "text-blue-500",
    indicatorColor: "bg-blue-500",
    totalBytes: 6 * 1024 * 1024 * 1024,
  },
  google_drive: {
    label: "Google Drive",
    sourceName: "Google Drive",
    icon: <RiGoogleFill className="size-6 text-green-500" />,
    color: "text-green-500",
    indicatorColor: "bg-green-500",
    totalBytes: 15 * 1024 * 1024 * 1024,
  },
  onedrive: {
    label: "OneDrive / SharePoint",
    sourceName: "OneDrive",
    icon: <Cloud className="size-6 text-sky-500" />,
    color: "text-sky-500",
    indicatorColor: "bg-sky-500",
    totalBytes: 10 * 1024 * 1024 * 1024,
  },
  dropbox: {
    label: "Dropbox",
    sourceName: "Dropbox",
    icon: <Cloud className="size-6 text-indigo-500" />,
    color: "text-indigo-500",
    indicatorColor: "bg-indigo-500",
    totalBytes: 8 * 1024 * 1024 * 1024,
  },
  notion: {
    label: "Notion",
    sourceName: "Notion",
    icon: <RiNotionFill className="size-6 text-foreground" />,
    color: "text-foreground",
    indicatorColor: "bg-foreground",
    totalBytes: 5 * 1024 * 1024 * 1024,
  },
  confluence: {
    label: "Confluence",
    sourceName: "Confluence",
    icon: <BookText className="size-6 text-[#0052cc]" />,
    color: "text-[#0052cc]",
    indicatorColor: "bg-[#0052cc]",
    totalBytes: 5 * 1024 * 1024 * 1024,
  },
};

const FALLBACK_PROVIDER_IDS = [
  "cloud_dalenda",
  "google_drive",
  "onedrive",
  "dropbox",
  "notion",
  "confluence",
];
const ALLOWED_CLOUD_PROVIDER_IDS = new Set([
  "cloud_dalenda",
  "google_drive",
  "onedrive",
  "dropbox",
  "notion",
  "confluence",
]);

type ProviderCandidate = {
  providerId: string;
  connectionId?: string;
  accountLabel?: string;
  category?: string;
  type?: string;
  isStorage?: boolean;
};

function normalizeProviderId(raw: string): string {
  const id = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (id.includes("sharepoint")) return "onedrive";
  if (id === "google") return "google_drive";
  if (id === "gdrive") return "google_drive";
  if (id.includes("notion")) return "notion";
  if (id.includes("confluence")) return "confluence";
  return id;
}

function toProvider(providerId: string, accountLabel = "default", connectionId?: string): CloudProvider {
  const known = PROVIDER_CATALOG[providerId];
  const isDalenda = providerId === "cloud_dalenda";
  const sourceName = known
    ? (isDalenda ? known.sourceName : `${known.sourceName} · ${accountLabel}`)
    : providerId.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const stableId = connectionId || `${providerId}::${accountLabel}`;

  if (known) {
    return {
      id: stableId,
      connectionId,
      providerId,
      accountLabel,
      ...known,
      sourceName
    };
  }
  return {
    id: stableId,
    connectionId,
    providerId,
    accountLabel,
    label: providerId.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    sourceName,
    icon: <HardDrive className="size-6 text-gray-500" />,
    color: "text-gray-500",
    indicatorColor: "bg-gray-500",
    totalBytes: 5 * 1024 * 1024 * 1024,
  };
}

function extractProviders(payload: unknown): ProviderCandidate[] {
  if (Array.isArray(payload)) {
    return payload
      .map((item): ProviderCandidate | null => {
        if (typeof item === "string") return { providerId: item };
        if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>;
          const providerId =
            (typeof obj.provider === "string" && obj.provider) ||
            (typeof obj.id === "string" && obj.id) ||
            (typeof obj.name === "string" && obj.name) ||
            "";
          if (!providerId) return null;
          return {
            providerId,
            connectionId: typeof obj.id === "number" || typeof obj.id === "string" ? String(obj.id) : undefined,
            accountLabel: typeof obj.account_label === "string" ? obj.account_label : "default",
            category: typeof obj.category === "string" ? obj.category : undefined,
            type: typeof obj.type === "string" ? obj.type : undefined,
            isStorage: typeof obj.is_storage === "boolean" ? obj.is_storage : undefined,
          };
        }
        return null;
      })
      .filter((v): v is ProviderCandidate => Boolean(v?.providerId));
  }

  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.providers)) return extractProviders(obj.providers);
    if (Array.isArray(obj.data)) return extractProviders(obj.data);
    if (obj.data && typeof obj.data === "object") {
      const nested = obj.data as Record<string, unknown>;
      if (Array.isArray(nested.providers)) return extractProviders(nested.providers);
    }
  }

  return [];
}

function isStorageProvider(candidate: ProviderCandidate): boolean {
  const id = normalizeProviderId(candidate.providerId);
  const category = (candidate.category || "").toLowerCase();
  const type = (candidate.type || "").toLowerCase();

  if (candidate.isStorage === true) return true;
  if (category.includes("storage") || category.includes("cloud")) return true;
  if (type.includes("storage") || type.includes("cloud")) return true;
  if (ALLOWED_CLOUD_PROVIDER_IDS.has(id)) return true;

  return /(drive|dropbox|onedrive|sharepoint|box|storage|cloud|notion|confluence)/.test(id);
}

export function useCloudProviders() {
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const [providerCandidates, setProviderCandidates] = useState<ProviderCandidate[]>(
    FALLBACK_PROVIDER_IDS.map((providerId) => ({ providerId, accountLabel: "default" }))
  );
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const base = ("/api/rag").replace(/\/+$/, "");
    const url = `${base}/rag/cloud/providers?user_id=${userId}&tenant_id=${tenantId}`;

    fetch(url, { method: "GET", headers: { accept: "application/json" } })
      .then((res) => {
        if (res.status === 401) {
          window.location.href = "/dashboard/login";
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => {
        if (!mounted || !data) return;
        const candidates = extractProviders(data)
          .filter(isStorageProvider)
          .map((p) => ({
            ...p,
            providerId: normalizeProviderId(p.providerId),
            accountLabel: (p.accountLabel || "default").trim() || "default",
          }))
          .filter((p) => Boolean(p.providerId));

        if (candidates.length > 0) {
          const uniqueMap = new Map<string, ProviderCandidate>();
          for (const item of candidates) {
            const key = item.connectionId || `${item.providerId}::${item.accountLabel}`;
            uniqueMap.set(key, item);
          }

          if (!Array.from(uniqueMap.values()).some((p) => p.providerId === "cloud_dalenda")) {
            uniqueMap.set("cloud_dalenda::default", { providerId: "cloud_dalenda", accountLabel: "default" });
          }

          setProviderCandidates(Array.from(uniqueMap.values()));
        }
      })
      .catch(() => {
        // Keep fallback providers silently.
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const providers = useMemo(
    () => providerCandidates.map((p) => toProvider(p.providerId, p.accountLabel || "default", p.connectionId)),
    [providerCandidates]
  );
  return { providers, isLoading };
}

export interface CloudStatsProvider {
  provider: string;
  accountLabel: string;
  fileCount: number;
  totalSize: number;
  totalSizeDisplay: string;
}

export interface CloudStats {
  totalFiles: number;
  totalSize: number;
  totalSizeDisplay: string;
  favoritesCount: number;
  providers: CloudStatsProvider[];
  categories: Record<string, number>;
  categoriesFavorites: Record<string, number>;
  bySourceName: Record<string, number>;
  countsBySourceName: Record<string, number>;
}

const EMPTY_STATS: CloudStats = {
  totalFiles: 0,
  totalSize: 0,
  totalSizeDisplay: "0 B",
  favoritesCount: 0,
  providers: [],
  categories: {},
  categoriesFavorites: {},
  bySourceName: {},
  countsBySourceName: {},
};

export interface CloudStatsFilters {
  provider?: string | null;
  category?: string | null;
  favoritesOnly?: boolean;
}

export function useCloudStats(refreshKey: number = 0, filters: CloudStatsFilters = {}) {
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const [stats, setStats] = useState<CloudStats>(EMPTY_STATS);
  const [isLoading, setIsLoading] = useState(true);
  const { provider: providerFilter, category: categoryFilter, favoritesOnly } = filters;

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    const params = new URLSearchParams({ user_id: String(userId), tenant_id: String(tenantId) });
    if (providerFilter) params.set("provider", providerFilter);
    if (categoryFilter) params.set("category", categoryFilter);
    if (favoritesOnly) params.set("favorites_only", "true");
    const url = `/api/rag/rag/cloud/stats?${params.toString()}`;
    fetch(url, { method: "GET", headers: { accept: "application/json" } })
      .then((res) => {
        if (res.status === 401) {
          window.location.href = "/dashboard/login";
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((json) => {
        if (!mounted || !json?.data) return;
        const d = json.data;
        const providersList: CloudStatsProvider[] = Array.isArray(d.providers)
          ? d.providers.map((p: Record<string, unknown>) => ({
              provider: String(p.provider ?? ""),
              accountLabel: String(p.account_label ?? "default"),
              fileCount: Number(p.file_count ?? 0),
              totalSize: Number(p.total_size ?? 0),
              totalSizeDisplay: String(p.total_size_display ?? ""),
            }))
          : [];
        const bySourceName: Record<string, number> = {};
        const countsBySourceName: Record<string, number> = {};
        for (const p of providersList) {
          const providerId = normalizeProviderId(p.provider);
          const known = PROVIDER_CATALOG[providerId];
          const base = known?.sourceName || p.provider.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
          const sourceName = providerId === "cloud_dalenda" ? base : `${base} · ${p.accountLabel}`;
          bySourceName[sourceName] = (bySourceName[sourceName] ?? 0) + p.totalSize;
          countsBySourceName[sourceName] = (countsBySourceName[sourceName] ?? 0) + p.fileCount;
        }
        setStats({
          totalFiles: Number(d.total_files ?? 0),
          totalSize: Number(d.total_size ?? 0),
          totalSizeDisplay: String(d.total_size_display ?? ""),
          favoritesCount: Number(d.favorites_count ?? 0),
          providers: providersList,
          categories: (d.categories && typeof d.categories === "object") ? d.categories : {},
          categoriesFavorites: (d.categories_favorites && typeof d.categories_favorites === "object") ? d.categories_favorites : {},
          bySourceName,
          countsBySourceName,
        });
      })
      .catch(() => {
        // Keep previous stats silently.
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => { mounted = false; };
  }, [userId, tenantId, refreshKey, providerFilter, categoryFilter, favoritesOnly]);

  return { stats, isLoading };
}
