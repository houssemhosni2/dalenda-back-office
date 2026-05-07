"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Upload, Cloud, Plus, PanelRightClose, PanelRightOpen, Columns2, Folder, FolderPlus, GripVertical, RefreshCw, Loader2, CheckCircle2, AlertCircle, Check, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ConnectAccountDialog } from "./connect-account-dialog";
import {
  NewFolderDialog,
  TableRecentFiles,
  SummaryCards,
  StorageStatusCard,
  FolderListCards,
} from "@/app/dashboard/(auth)/file-manager/components";
import { useCloudProviders, useCloudStats } from "./cloud-providers";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface FileEntry { id: number; name: string; type: string; size: number; uploadDate: Date; source: string; sourceFileId?: string; backendFileId?: number; provider?: string; accountLabel?: string; }
type RemoteFolderCtx = { provider: string; accountLabel: string; folderId: string; name: string };

export function FileManagerView() {
  const { t } = useTranslation();
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const { providers, isLoading: isProvidersLoading } = useCloudProviders();
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);
  const [syncingProviders, setSyncingProviders] = useState<Set<string>>(new Set());
  const [syncStatus, setSyncStatus] = useState<Record<string, "synced" | "error">>({});
  const [downloadProgress, setDownloadProgress] = useState<Record<number, number>>({});
  const [folderPath, setFolderPath] = useState<RemoteFolderCtx[]>([]);
  const remoteFolder: RemoteFolderCtx | null = folderPath.length > 0 ? folderPath[folderPath.length - 1] : null;
  const autoSyncRef = useRef(false);
  const paginationRef = useRef<{ page: number; pages: number }>({ page: 0, pages: 1 });
  const seenFileKeysRef = useRef<Set<string>>(new Set());
  const currentFilterRef = useRef<string | null>(null);
  const currentFolderCtxRef = useRef<RemoteFolderCtx | null>(null);
  const favoritesOnlyRef = useRef<boolean>(false);
  const categoryRef = useRef<string | null>(null);
  const sortByRef = useRef<"name" | "date" | "size" | null>("date");
  const sortOrderRef = useRef<"asc" | "desc">("desc");

  // Map sidebar typeKey to API category param. _other (Autres) → other.
  const typeKeyToCategory = (typeKey: string | null): string | null => {
    if (!typeKey) return null;
    if (typeKey === "_other") return "other";
    return typeKey;
  };

  const fileDedupKey = (f: FileEntry): string | null => {
    if (f.backendFileId != null) return `b:${f.backendFileId}`;
    if (f.sourceFileId) return `s:${f.provider ?? ""}::${f.sourceFileId}`;
    return null;
  };
  const [paginationVersion, setPaginationVersion] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(false);

  const typeFromFile = (filename: string, mime: string): string => {
    const m = mime.toLowerCase();
    if (m.startsWith("image/")) return "image";
    if (m.startsWith("video/")) return "video";
    if (m.startsWith("audio/")) return "audio";
    if (m.includes("zip") || m.includes("compressed") || m.includes("tar") || m.includes("rar")) return "archive";
    if (
      m.includes("pdf") ||
      m.includes("document") ||
      m.includes("spreadsheet") ||
      m.includes("presentation") ||
      m.includes("text") ||
      m.includes("msword") ||
      m.includes("ms-excel") ||
      m.includes("ms-powerpoint") ||
      m.includes("officedocument")
    ) return "document";
    const ext = filename.includes(".") ? filename.split(".").pop()!.toLowerCase() : "";
    if (["jpg", "jpeg", "png", "gif", "svg", "webp", "bmp"].includes(ext)) return "image";
    if (["mp4", "mov", "avi", "mkv", "webm"].includes(ext)) return "video";
    if (["mp3", "wav", "flac", "ogg", "m4a"].includes(ext)) return "audio";
    if (["zip", "rar", "tar", "gz", "7z"].includes(ext)) return "archive";
    if (["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "md", "csv"].includes(ext)) return "document";
    return "other";
  };

  const LIVE_LIMIT = 50;

  // Build a user-facing source label for a file based on its provider + account_label,
  // matching how connected providers are labelled in the UI.
  const sourceForFile = (providerId: string, accountLabel: string): string => {
    const exact = providers.find((p) => p.providerId === providerId && p.accountLabel === accountLabel);
    if (exact) return exact.sourceName;
    const sameProvider = providers.find((p) => p.providerId === providerId);
    if (sameProvider) {
      return providerId === "cloud_dalenda" ? sameProvider.sourceName : `${sameProvider.label} · ${accountLabel}`;
    }
    const labelled = providerId.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    return providerId === "cloud_dalenda" ? labelled : `${labelled} · ${accountLabel}`;
  };

  const fetchLivePage = async (
    providerFilter: string | null,
    page: number,
    folderCtx: RemoteFolderCtx | null = null,
    favoritesOnlyFlag: boolean = false,
    categoryFilter: string | null = null,
    sortBy: "name" | "date" | "size" | null = sortByRef.current,
    sortOrder: "asc" | "desc" = sortOrderRef.current,
  ): Promise<{ files: FileEntry[]; pages: number; favoriteIds: Set<number>; rawCount: number }> => {
    // Page 1 → live endpoint (fresh, no pagination metadata).
    // Page 2+ → cached endpoint with proper pagination (returns total / page / pages).
    const params = new URLSearchParams({ limit: String(LIVE_LIMIT) });
    if (providerFilter) params.set("provider", providerFilter);
    if (folderCtx) {
      params.set("folder_id", folderCtx.folderId);
      params.set("account_label", folderCtx.accountLabel);
    }
    const hasCustomSort = sortBy !== null;
    let url: string;
    // Folder content always uses /cloud/files/live so we get the current contents of the
    // folder. Outside a folder: live for the unfiltered first page, cached otherwise
    // (favorites / category / sort / pagination are server-side on /cloud/files only).
    if (folderCtx || (page === 1 && !favoritesOnlyFlag && !categoryFilter && !hasCustomSort)) {
      url = `/api/rag/rag/cloud/files/live?${params.toString()}`;
    } else {
      params.set("page", String(page));
      params.set("favorites_only", favoritesOnlyFlag ? "true" : "false");
      if (categoryFilter) params.set("category", categoryFilter);
      params.set("sort_by", sortBy ?? "date");
      params.set("sort_order", sortOrder);
      url = `/api/rag/rag/cloud/files?${params.toString()}`;
    }
    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });
    const json = await res.json();
    const data = json?.data ?? {};
    const files: Array<Record<string, any>> = data.files ?? [];
    const favorited = new Set<number>();
    const entries: FileEntry[] = files.map((f) => {
      const localId = nextIdRef.current++;
      if (f.is_favorite) favorited.add(localId);
      const filename = String(f.filename ?? "(sans nom)");
      const fileProvider = String(f.provider ?? providerFilter ?? "");
      const fileAccount = String(f.account_label ?? "default");
      return {
        id: localId,
        name: filename,
        type: typeFromFile(filename, String(f.mime_type ?? "")),
        size: Number(f.size ?? 0),
        uploadDate: f.last_synced_at ? new Date(f.last_synced_at) : f.modified_at ? new Date(f.modified_at) : new Date(),
        source: sourceForFile(fileProvider, fileAccount),
        sourceFileId: f.source_file_id != null ? String(f.source_file_id) : undefined,
        backendFileId: f.id != null ? Number(f.id) : undefined,
        provider: fileProvider,
        accountLabel: fileAccount,
      };
    });
    // Pagination: cached endpoint reports `pages`; live endpoint doesn't, so use a heuristic
    // (full page → assume one more page exists so the user can click "View more").
    const reportedPages = Number(data.pages);
    const pages = Number.isFinite(reportedPages) && reportedPages > 0
      ? reportedPages
      : (files.length >= LIVE_LIMIT ? page + 1 : page);
    return { files: entries, pages, favoriteIds: favorited, rawCount: files.length };
  };

  // Fetch folders for one provider (or all connected providers when filter is null),
  // mapped to FileEntry rows with type="folder" so they render alongside files.
  // When folderCtx is given, fetches subfolders of that folder via parent_folder_id.
  const fetchFoldersAsEntries = async (
    providerFilter: string | null,
    folderCtx: RemoteFolderCtx | null = null,
  ): Promise<FileEntry[]> => {
    const targets = folderCtx
      ? providers.filter(
          (p) =>
            p.providerId === folderCtx.provider &&
            (p.accountLabel || "default") === folderCtx.accountLabel,
        )
      : providerFilter
      ? providers.filter((p) => p.providerId === providerFilter)
      : providers;
    if (targets.length === 0) return [];

    const perProvider = await Promise.all(
      targets.map(async (p) => {
        try {
          const params = new URLSearchParams({
            provider: p.providerId,
            account_label: p.accountLabel || "default",
          });
          if (folderCtx) {
            params.set("parent_folder_id", folderCtx.folderId);
            params.set("sort_by", "name");
            params.set("sort_order", "asc");
            params.set("page", "1");
            params.set("limit", String(LIVE_LIMIT));
          }
          const res = await fetch(`/api/rag/rag/cloud/folders?${params.toString()}`, {
            method: "GET",
            headers: { Accept: "application/json" },
          });
          if (!res.ok) return { provider: p, folders: [] as Array<Record<string, any>>, ok: false };
          const json = await res.json();
          const folders: Array<Record<string, any>> = json?.data?.folders ?? [];
          return { provider: p, folders, ok: true };
        } catch {
          return { provider: p, folders: [] as Array<Record<string, any>>, ok: false };
        }
      })
    );

    // Populate folderCache (root-level upload dialog picker) only for root fetches —
    // subfolder listings shouldn't pollute the top-level picker. Skip providers whose
    // fetch errored out so a transient failure can't poison the cache with an empty
    // list and suppress the real refetch from the upload dialog.
    const cacheUpdate: Record<string, { id: string; name: string }[]> = {};
    const entries: FileEntry[] = [];
    for (const { provider: p, folders, ok } of perProvider) {
      const accountLabel = p.accountLabel || "default";
      if (!folderCtx && ok) {
        cacheUpdate[folderKey(p.providerId, accountLabel)] = folders.map((f) => ({
          id: String(f.id),
          name: String(f.name ?? ""),
        }));
      }
      for (const f of folders) {
        entries.push({
          id: nextIdRef.current++,
          name: String(f.name ?? ""),
          type: "folder",
          size: 0,
          uploadDate: f.modified_at ? new Date(f.modified_at) : new Date(),
          source: sourceForFile(p.providerId, accountLabel),
          sourceFileId: f.id != null ? String(f.id) : undefined,
          provider: p.providerId,
          accountLabel,
        });
      }
    }
    if (Object.keys(cacheUpdate).length > 0) {
      setFolderCache((prev) => ({ ...prev, ...cacheUpdate }));
    }
    return entries;
  };

  // Fetch page 1 with the given filter, replacing the file list.
  const loadFiles = async (
    providerFilter: string | null,
    opts: { syncKey?: string; providerLabel?: string; path?: RemoteFolderCtx[]; favoritesOnly?: boolean; category?: string | null; sortBy?: "name" | "date" | "size" | null; sortOrder?: "asc" | "desc" } = {},
  ) => {
    const path = opts.path ?? [];
    const folderCtx = path.length > 0 ? path[path.length - 1] : null;
    const favoritesOnlyFlag = opts.favoritesOnly ?? favoritesOnlyRef.current;
    const categoryFilter = opts.category !== undefined ? opts.category : categoryRef.current;
    const sortBy = opts.sortBy !== undefined ? opts.sortBy : sortByRef.current;
    const sortOrder = opts.sortOrder ?? sortOrderRef.current;
    favoritesOnlyRef.current = favoritesOnlyFlag;
    categoryRef.current = categoryFilter;
    sortByRef.current = sortBy;
    sortOrderRef.current = sortOrder;
    currentFilterRef.current = providerFilter;
    currentFolderCtxRef.current = folderCtx;
    setFolderPath(path);
    seenFileKeysRef.current = new Set();
    paginationRef.current = { page: 0, pages: 1 };
    setImportedFiles([]);
    setFavoriteIds(new Set());
    setIsInitialLoading(true);
    if (opts.syncKey) {
      setSyncingProviders((prev) => new Set(prev).add(opts.syncKey!));
      setSyncStatus((prev) => { const next = { ...prev }; delete next[opts.syncKey!]; return next; });
    }
    try {
      const [filesResult, folderEntries] = await Promise.all([
        fetchLivePage(providerFilter, 1, folderCtx, favoritesOnlyFlag, categoryFilter, sortBy, sortOrder),
        fetchFoldersAsEntries(providerFilter, folderCtx),
      ]);
      const { files, pages, favoriteIds: newFavorites } = filesResult;
      const seen = new Set<string>();
      files.forEach((f) => { const k = fileDedupKey(f); if (k) seen.add(k); });
      seenFileKeysRef.current = seen;
      paginationRef.current = { page: 1, pages };
      setPaginationVersion((v) => v + 1);
      setImportedFiles([...folderEntries, ...files]);
      if (newFavorites.size > 0) setFavoriteIds(newFavorites);
      setStatsRefreshKey((v) => v + 1);
      if (opts.syncKey) setSyncStatus((prev) => ({ ...prev, [opts.syncKey!]: "synced" }));
      if (opts.providerLabel) {
        toast.success(t("fm.sync_success", { provider: opts.providerLabel, defaultValue: `${opts.providerLabel}: ${files.length} fichier(s)` }));
      }
    } catch (err: unknown) {
      const code = Number((err as { code?: number })?.code);
      if (opts.syncKey) setSyncStatus((prev) => ({ ...prev, [opts.syncKey!]: "error" }));
      if (code === 401) { window.location.href = "/dashboard/login"; return; }
      if (code === 403) toast.error(t("api_errors.access_denied"));
      else if (code === 429) toast.error(t("api_errors.rate_limited"));
      else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
      else toast.error(t("fm.sync_error", { provider: opts.providerLabel ?? "", defaultValue: "Échec du chargement des fichiers" }));
    } finally {
      setIsInitialLoading(false);
      if (opts.syncKey) {
        const k = opts.syncKey;
        setSyncingProviders((prev) => { const next = new Set(prev); next.delete(k); return next; });
      }
    }
  };

  // Per-provider sync from the popover: trigger backend sync, switch active filter to
  // that provider and reload.
  const handleSyncProvider = async (provider: typeof providers[0]) => {
    setSourceFilter(provider.sourceName);
    const key = provider.id;
    setSyncingProviders((prev) => new Set(prev).add(key));
    setSyncStatus((prev) => { const next = { ...prev }; delete next[key]; return next; });
    try {
      const res = await fetch("/api/rag/rag/cloud/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          provider: provider.providerId,
          path: "",
          limit: LIVE_LIMIT,
          account_label: provider.accountLabel || "default",
        }),
      });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });
    } catch (err: unknown) {
      const code = Number((err as { code?: number })?.code);
      setSyncStatus((prev) => ({ ...prev, [key]: "error" }));
      setSyncingProviders((prev) => { const next = new Set(prev); next.delete(key); return next; });
      if (code === 401) { window.location.href = "/dashboard/login"; return; }
      if (code === 403) toast.error(t("api_errors.access_denied"));
      else if (code === 429) toast.error(t("api_errors.rate_limited"));
      else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
      else toast.error(t("fm.sync_error", { provider: provider.label, defaultValue: `Échec de la synchronisation de ${provider.label}` }));
      return;
    }
    // loadFiles manages the rest of the syncingProviders/syncStatus lifecycle for this key.
    void loadFiles(provider.providerId, { syncKey: key, providerLabel: provider.label });
  };

  const handleLoadMore = async () => {
    if (isLoadingMore || isInitialLoading) return;
    const info = paginationRef.current;
    if (info.page >= info.pages) return;
    const filter = currentFilterRef.current;
    const nextPage = info.page + 1;

    setIsLoadingMore(true);
    try {
      const { files, pages, favoriteIds: newFavorites } = await fetchLivePage(filter, nextPage, currentFolderCtxRef.current, favoritesOnlyRef.current, categoryRef.current, sortByRef.current, sortOrderRef.current);
      const seen = seenFileKeysRef.current;
      const fresh = files.filter((f) => { const k = fileDedupKey(f); return !k || !seen.has(k); });
      fresh.forEach((f) => { const k = fileDedupKey(f); if (k) seen.add(k); });

      // Trust the API's "is this a full page?" signal for stop condition (pages comes from
      // fetchLivePage: full page → page+1; partial/empty → page). Page always increments;
      // dedup just keeps the table clean if the response includes already-seen items.
      paginationRef.current = { page: nextPage, pages };

      if (fresh.length > 0) {
        setImportedFiles((prev) => [...fresh, ...prev]);
      }
      const freshFavorites = new Set<number>();
      newFavorites.forEach((id) => { if (fresh.some((f) => f.id === id)) freshFavorites.add(id); });
      if (freshFavorites.size > 0) {
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          freshFavorites.forEach((id) => next.add(id));
          return next;
        });
      }
      setPaginationVersion((v) => v + 1);
    } catch (err: unknown) {
      const code = Number((err as { code?: number })?.code);
      if (code === 401) { window.location.href = "/dashboard/login"; return; }
      toast.error(t("fm.load_more_error", { defaultValue: "Échec du chargement des fichiers supplémentaires" }));
    } finally {
      setIsLoadingMore(false);
    }
  };

  // Refetch with the new sort_by / sort_order whenever the table header is clicked.
  const handleSortChange = (sortBy: "name" | "date" | "size" | null, sortOrder: "asc" | "desc") => {
    if (sortByRef.current === sortBy && sortOrderRef.current === sortOrder) return;
    void loadFiles(currentFilterRef.current, {
      path: folderPath,
      sortBy,
      sortOrder,
    });
  };

  const hasMoreRemote = paginationRef.current.page > 0 && paginationRef.current.page < paginationRef.current.pages;
  // Keep paginationVersion as a reactivity trigger for hasMoreRemote recomputation
  void paginationVersion;

  const uploadSourcesList = useMemo(
    () =>
      providers.map((p) => ({
        id: p.sourceName,
        name: p.providerId === "cloud_dalenda" ? p.label : `${p.label} · ${p.accountLabel}`,
        icon: p.icon
      })),
    [providers]
  );
  const defaultProviderSource = useMemo(
    () => providers.find((p) => p.providerId === "cloud_dalenda")?.sourceName ?? providers[0]?.sourceName ?? "",
    [providers]
  );
  const [importedFiles, setImportedFiles] = useState<FileEntry[]>([]);
  const [tableEntries, setTableEntries]   = useState<FileEntry[]>([]);
  const [sourceFilter, setSourceFilter]   = useState<string | null>(null);
  const [typeFilter, setTypeFilter]       = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds]     = useState<Set<number>>(new Set());
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  // Stats counts must reflect the active filters so the right sidebar (categories) and
  // the provider chips (SummaryCards) stay in sync with each other.
  const statsProviderId = useMemo(
    () => (sourceFilter ? providers.find((p) => p.sourceName === sourceFilter)?.providerId ?? null : null),
    [sourceFilter, providers],
  );
  const statsCategory = useMemo(() => typeKeyToCategory(typeFilter), [typeFilter]);
  const { stats } = useCloudStats(statsRefreshKey, {
    provider: statsProviderId,
    category: statsCategory,
    favoritesOnly,
  });
  const [sidebarOpen, setSidebarOpen]     = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [accountsOpen, setAccountsOpen]   = useState(false);
  const [splitMode, setSplitMode]         = useState(false);
  const [splitSource, setSplitSource]     = useState("");
  const [_currentFolderId, setCurrentFolderId] = useState<number | null>(null);
  const [targetFolderId, setTargetFolderId]   = useState<number | null>(null);
  const [splitDragOver, setSplitDragOver]     = useState(false);

  // Initial load: no provider filter → fetch all files.
  useEffect(() => {
    if (autoSyncRef.current) return;
    if (isProvidersLoading) return;
    autoSyncRef.current = true;
    void loadFiles(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isProvidersLoading]);

  // When the user picks (or clears) a source filter, refetch with that provider filter.
  useEffect(() => {
    if (!autoSyncRef.current) return;
    const targetProviderId = sourceFilter
      ? providers.find((p) => p.sourceName === sourceFilter)?.providerId ?? null
      : null;
    if (targetProviderId === currentFilterRef.current) return;
    void loadFiles(targetProviderId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceFilter, providers]);

  // When the favorites-only toggle changes, refetch with ?favorites_only=true|false.
  useEffect(() => {
    if (!autoSyncRef.current) return;
    if (favoritesOnlyRef.current === favoritesOnly) return;
    void loadFiles(currentFilterRef.current, {
      path: folderPath,
      favoritesOnly,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favoritesOnly]);

  // When a sidebar type/category is picked, refetch with ?category=document|image|video|other.
  useEffect(() => {
    if (!autoSyncRef.current) return;
    const nextCategory = typeKeyToCategory(typeFilter);
    if (categoryRef.current === nextCategory) return;
    void loadFiles(currentFilterRef.current, {
      path: folderPath,
      category: nextCategory,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeFilter]);

  const [folderCache, setFolderCache]         = useState<Record<string, { id: string; name: string }[]>>({});
  const [foldersLoading, setFoldersLoading]   = useState<Record<string, boolean>>({});
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [folderCreateOpen, setFolderCreateOpen] = useState(false);
  const [newFolderName, setNewFolderName]     = useState("");
  const [creatingFolder, setCreatingFolder]   = useState(false);

  const folderKey = (providerId: string, accountLabel: string) => `${providerId}::${accountLabel || "default"}`;

  const fetchFolders = async (providerId: string, accountLabel: string) => {
    const key = folderKey(providerId, accountLabel);
    // Use `key in folderCache` rather than truthiness so an already-fetched empty
    // list ([]) is treated as a cache hit and doesn't trigger a duplicate refetch.
    if (key in folderCache || foldersLoading[key]) return;
    setFoldersLoading((p) => ({ ...p, [key]: true }));
    try {
      const params = new URLSearchParams({ provider: providerId, account_label: accountLabel || "default" });
      const res = await fetch(`/api/rag/rag/cloud/folders?${params.toString()}`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });
      const json = await res.json();
      const folders = (json?.data?.folders ?? []).map((f: Record<string, unknown>) => ({
        id: String(f.id),
        name: String(f.name ?? ""),
      }));
      setFolderCache((p) => ({ ...p, [key]: folders }));
    } catch (err: unknown) {
      const code = Number((err as { code?: number })?.code);
      if (code === 401) { window.location.href = "/dashboard/login"; return; }
      toast.error(t("fm.folders_load_error", { defaultValue: "Échec du chargement des dossiers" }));
    } finally {
      setFoldersLoading((p) => { const next = { ...p }; delete next[key]; return next; });
    }
  };

  const createFolderRemote = async (providerId: string, accountLabel: string, name: string, parentFolderId: string | null = null) => {
    setCreatingFolder(true);
    try {
      const res = await fetch(`/api/rag/rag/cloud/folders/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          provider: providerId,
          account_label: accountLabel || "default",
          folder_name: name,
          parent_folder_id: parentFolderId,
        }),
      });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });
      const json = await res.json();
      const created = { id: String(json?.data?.id ?? ""), name: String(json?.data?.name ?? name) };
      const key = folderKey(providerId, accountLabel);
      setFolderCache((p) => ({ ...p, [key]: [created, ...(p[key] ?? [])] }));
      return created;
    } catch (err: unknown) {
      const code = Number((err as { code?: number })?.code);
      if (code === 401) { window.location.href = "/dashboard/login"; return null; }
      toast.error(t("fm.folder_create_error", { defaultValue: "Échec de la création du dossier" }));
      return null;
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleDownloadRemote = async (file: FileEntry) => {
    if (!file.sourceFileId || !file.provider) {
      toast.info(t("fm.file_demo", { file: file.name }));
      return;
    }
    const params = new URLSearchParams({
      user_id: String(userId),
      tenant_id: String(tenantId),
      provider: file.provider,
      file_id: file.sourceFileId,
      account_label: file.accountLabel || "default",
    });

    setDownloadProgress((prev) => ({ ...prev, [file.id]: 0 }));

    try {
      const res = await fetch(`/api/rag/rag/cloud/files/download?${params.toString()}`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });

      const total = Number(res.headers.get("Content-Length")) || 0;
      const reader = res.body?.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.length;
            if (total > 0) {
              const pct = Math.min(99, Math.round((received / total) * 100));
              setDownloadProgress((prev) => ({ ...prev, [file.id]: pct }));
            } else {
              setDownloadProgress((prev) => {
                const current = prev[file.id] ?? 0;
                return { ...prev, [file.id]: Math.min(95, current + 10) };
              });
            }
          }
        }
      }

      const raw = new Blob(chunks as BlobPart[]);
      const text = await raw.text();
      const json = text ? JSON.parse(text) : {};
      // Backend returns either `content` (text) or `content_base64` (binary). When the file
      // is binary, `content` is typically a placeholder like "[Binary file: name, N bytes]" —
      // we must use `content_base64` in that case.
      const contentBase64: string = String(json?.data?.content_base64 ?? "");
      const rawContent: string = String(json?.data?.content ?? "");
      const isBinaryFlag: boolean = Boolean(json?.data?.is_binary);
      let content: string = (isBinaryFlag || contentBase64) ? contentBase64 : rawContent;
      const apiName: string = json?.data?.name || file.name;
      const apiMime: string = String(json?.data?.mime_type ?? "");

      // Fix mojibake: backend sends UTF-8 bytes decoded as Latin-1 ("Ã©" instead of "é").
      // Re-encode the string through Latin-1 then decode as UTF-8.
      const fixMojibake = (s: string): string => {
        try {
          const bytes = new Uint8Array(s.length);
          for (let i = 0; i < s.length; i++) {
            const c = s.charCodeAt(i);
            if (c > 0xff) return s;
            bytes[i] = c;
          }
          return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          return s;
        }
      };
      if (content.charCodeAt(0) === 0xfeff) content = content.slice(1);

      const extForMime = (mime: string): { ext: string; type: string; binary: boolean; textFallbackType?: string } => {
        const m = mime.toLowerCase();
        if (m === "application/vnd.google-apps.document") return { ext: "txt", type: "text/plain;charset=utf-8", binary: false };
        if (m === "application/vnd.google-apps.spreadsheet") return { ext: "csv", type: "text/csv;charset=utf-8", binary: false };
        if (m === "application/vnd.google-apps.presentation") return { ext: "txt", type: "text/plain;charset=utf-8", binary: false };
        if (m === "application/pdf") return { ext: "pdf", type: "application/pdf", binary: true };
        if (m === "text/html") return { ext: "html", type: "text/html;charset=utf-8", binary: false };
        if (m === "text/csv") return { ext: "csv", type: "text/csv;charset=utf-8", binary: false };
        if (m === "application/json") return { ext: "json", type: "application/json;charset=utf-8", binary: false };
        if (m === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return { ext: "docx", type: m, binary: true };
        if (m === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") return { ext: "xlsx", type: m, binary: true };
        if (m === "application/vnd.openxmlformats-officedocument.presentationml.presentation") return { ext: "pptx", type: m, binary: true };
        if (m === "application/zip") return { ext: "zip", type: "application/zip", binary: true };
        if (m === "image/svg+xml") return { ext: "svg", type: "image/svg+xml", binary: true, textFallbackType: "image/svg+xml;charset=utf-8" };
        if (m.startsWith("image/")) {
          const sub = m.split("/")[1] || "bin";
          const ext = ({ jpeg: "jpg", "x-icon": "ico", "vnd.microsoft.icon": "ico", tiff: "tif" } as Record<string, string>)[sub] || sub;
          return { ext, type: m, binary: true };
        }
        if (m.startsWith("text/")) return { ext: "txt", type: `${m};charset=utf-8`, binary: false };
        return { ext: "txt", type: "text/plain;charset=utf-8", binary: false };
      };

      const tryBase64 = (s: string): Uint8Array | null => {
        let cleaned = s;
        const dataMatch = /^data:[^,]*?(?:;base64)?,/i.exec(cleaned);
        if (dataMatch) cleaned = cleaned.slice(dataMatch[0].length);
        cleaned = cleaned.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
        if (cleaned.length < 16) return null;
        const pad = cleaned.length % 4;
        if (pad === 2) cleaned += "==";
        else if (pad === 3) cleaned += "=";
        else if (pad === 1) return null;
        if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) return null;
        try {
          const binary = atob(cleaned);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          return bytes;
        } catch {
          return null;
        }
      };

      const meta = extForMime(apiMime);
      let blob: Blob;
      let filename: string;
      const hasExt = /\.[A-Za-z0-9]{1,6}$/.test(apiName);

      if (meta.binary) {
        const looksLikeXml = !!meta.textFallbackType && /^\s*<\??[a-zA-Z!]/.test(content);
        if (looksLikeXml && meta.textFallbackType) {
          content = fixMojibake(content);
          blob = new Blob([content], { type: meta.textFallbackType });
          filename = hasExt ? apiName : `${apiName}.${meta.ext}`;
        } else {
          const bytes = tryBase64(content);
          if (bytes) {
            blob = new Blob([bytes as unknown as BlobPart], { type: meta.type });
            filename = hasExt ? apiName : `${apiName}.${meta.ext}`;
          } else if (meta.textFallbackType) {
            // Mime accepts a text representation (e.g. SVG): keep the original extension.
            content = fixMojibake(content);
            blob = new Blob([content], { type: meta.textFallbackType });
            filename = hasExt ? apiName : `${apiName}.${meta.ext}`;
          } else {
            // Backend sent plain text for a binary mime — save as .txt so it opens somewhere.
            content = fixMojibake(content);
            blob = new Blob([content], { type: "text/plain;charset=utf-8" });
            const base = apiName.replace(/\.[A-Za-z0-9]{1,6}$/, "");
            filename = `${base}.txt`;
            toast.warning(t("fm.file_saved_as_text", { defaultValue: "Fichier binaire indisponible — sauvegardé en .txt" }));
          }
        }
      } else {
        content = fixMojibake(content);
        blob = new Blob([content], { type: meta.type });
        filename = hasExt ? apiName : `${apiName}.${meta.ext}`;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setDownloadProgress((prev) => ({ ...prev, [file.id]: 100 }));
      setTimeout(() => {
        setDownloadProgress((prev) => {
          const { [file.id]: _, ...rest } = prev;
          return rest;
        });
      }, 600);

      if (json?.data?.truncated) {
        toast.warning(t("fm.file_truncated", { file: filename, defaultValue: `${filename} téléchargé (contenu tronqué)` }));
      } else {
        toast.success(t("fm.file_downloaded", { file: filename }));
      }
    } catch (err: unknown) {
      const code = Number((err as { code?: number })?.code);
      setDownloadProgress((prev) => {
        const { [file.id]: _, ...rest } = prev;
        return rest;
      });
      if (code === 401) {
        window.location.href = "/dashboard/login";
        return;
      }
      if (code === 403) toast.error(t("api_errors.access_denied"));
      else if (code === 429) toast.error(t("api_errors.rate_limited"));
      else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
      else toast.error(t("fm.download_error", { file: file.name, defaultValue: `Échec du téléchargement de ${file.name}` }));
    }
  };

  const handleDeleteFolderRemote = async (folder: FileEntry): Promise<boolean> => {
    // Locally-created folder (from NewFolderDialog) — no remote call needed.
    if (!folder.sourceFileId || !folder.provider) return true;
    try {
      const res = await fetch(`/api/rag/rag/cloud/folders/delete`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          provider: folder.provider,
          account_label: folder.accountLabel || "default",
          folder_id: folder.sourceFileId,
        }),
      });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });
      // Drop the cached folder so reopening the upload picker doesn't list a ghost.
      const key = folderKey(folder.provider, folder.accountLabel || "default");
      setFolderCache((prev) => {
        const existing = prev[key];
        if (!existing) return prev;
        return { ...prev, [key]: existing.filter((f) => f.id !== folder.sourceFileId) };
      });
      setStatsRefreshKey((v) => v + 1);
      toast.success(t("fm.folder_deleted_remote", { name: folder.name, defaultValue: `Dossier "${folder.name}" supprimé` }));
      return true;
    } catch (err: unknown) {
      const code = Number((err as { code?: number })?.code);
      if (code === 401) { window.location.href = "/dashboard/login"; return false; }
      if (code === 403) toast.error(t("api_errors.access_denied"));
      else if (code === 404) toast.error(t("fm.folder_not_found", { defaultValue: "Dossier introuvable" }));
      else if (code === 409) toast.error(t("fm.folder_not_empty", { defaultValue: "Le dossier n'est pas vide" }));
      else if (code === 429) toast.error(t("api_errors.rate_limited"));
      else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
      else toast.error(t("fm.folder_delete_error", { name: folder.name, defaultValue: `Échec de la suppression de "${folder.name}"` }));
      return false;
    }
  };

  const handleRenameRemote = async (file: FileEntry, newName: string): Promise<boolean> => {
    if (!file.sourceFileId || !file.provider) return true;
    try {
      const res = await fetch(`/api/rag/rag/cloud/files/rename`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          user_id: userId,
          tenant_id: tenantId,
          provider: file.provider,
          account_label: file.accountLabel || "default",
          file_id: file.sourceFileId,
          new_name: newName,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return true;
    } catch {
      return false;
    }
  };

  const handleShareRemote = async (file: FileEntry): Promise<string | null> => {
    // Only remote (cloud-provider) files have a share URL — locally-uploaded files have none.
    if (!file.sourceFileId || !file.provider) return null;
    const params = new URLSearchParams({
      provider: file.provider,
      file_id: file.sourceFileId,
      account_label: file.accountLabel || "default",
    });
    try {
      const res = await fetch(`/api/rag/rag/cloud/files/share?${params.toString()}`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });
      const json = await res.json();
      const shareUrl: string | undefined = json?.data?.share_url;
      if (!shareUrl) throw new Error("No share_url");
      return shareUrl;
    } catch (err: unknown) {
      const code = Number((err as { code?: number })?.code);
      if (code === 401) { window.location.href = "/dashboard/login"; return null; }
      if (code === 403) toast.error(t("api_errors.access_denied"));
      else if (code === 404) toast.error(t("fm.file_not_found", { defaultValue: "Fichier introuvable" }));
      else if (code === 429) toast.error(t("api_errors.rate_limited"));
      else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
      else toast.error(t("fm.share_error", { defaultValue: "Échec de la récupération du lien de partage" }));
      return null;
    }
  };

  const handleMoveRemote = async (file: FileEntry, folder: FileEntry): Promise<boolean> => {
    // Locally-uploaded file or folder without source IDs — no remote call possible.
    if (!file.sourceFileId || !file.provider || !folder.sourceFileId) return true;
    // The /files/move endpoint can't move across providers or accounts.
    if (file.provider !== folder.provider || (file.accountLabel || "default") !== (folder.accountLabel || "default")) {
      toast.error(t("fm.move_cross_provider", { defaultValue: "Impossible de déplacer entre fournisseurs" }));
      return false;
    }
    try {
      const res = await fetch(`/api/rag/rag/cloud/files/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          provider: file.provider,
          account_label: file.accountLabel || "default",
          file_id: file.sourceFileId,
          folder_id: folder.sourceFileId,
        }),
      });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });
      setStatsRefreshKey((v) => v + 1);
      return true;
    } catch (err: unknown) {
      const code = Number((err as { code?: number })?.code);
      if (code === 401) { window.location.href = "/dashboard/login"; return false; }
      if (code === 403) toast.error(t("api_errors.access_denied"));
      else if (code === 404) toast.error(t("fm.file_not_found", { defaultValue: "Fichier introuvable" }));
      else if (code === 429) toast.error(t("api_errors.rate_limited"));
      else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
      else toast.error(t("fm.move_error", { defaultValue: "Échec du déplacement du fichier" }));
      return false;
    }
  };

  const toggleFavorite = (file: FileEntry) => {
    const id = file.id;
    const wasFavorite = favoriteIds.has(id);
    const willBeFavorite = !wasFavorite;

    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (willBeFavorite) next.add(id);
      else next.delete(id);
      return next;
    });

    if (file.backendFileId == null) return;

    const params = new URLSearchParams({ favorite: String(willBeFavorite) });
    fetch(`/api/rag/rag/cloud/files/${file.backendFileId}/favorite?${params.toString()}`, {
      method: "POST",
      headers: { Accept: "application/json" },
    })
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(() => {
        setStatsRefreshKey((v) => v + 1);
      })
      .catch(() => {
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          if (wasFavorite) next.add(id);
          else next.delete(id);
          return next;
        });
        toast.error(t("fm.favorite_error", { defaultValue: "Échec de la mise à jour des favoris" }));
      });
  };

  // ── Upload state ──
  const [pendingFiles, setPendingFiles]    = useState<{ name: string; type: string; size: number; file: File }[] | null>(null);
  const [uploadSources, setUploadSources]  = useState<Set<string>>(new Set());
  const fileInputRef                       = useRef<HTMLInputElement>(null);
  const copyToSourceRef                    = useRef<((fileId: number, source: string) => void) | null>(null);
  const nextIdRef                          = useRef(Date.now());
  const directRemoteUploadRef              = useRef<RemoteFolderCtx | null>(null);

  useEffect(() => {
    if (!defaultProviderSource) return;
    if (uploadSources.size === 0) {
      setUploadSources(new Set([defaultProviderSource]));
    }
    if (!splitSource) {
      setSplitSource(defaultProviderSource);
    }
  }, [defaultProviderSource, uploadSources, splitSource]);

  const guessType = (name: string) => {
    const ext = name.split(".").pop()?.toLowerCase() ?? "";
    if (["png","jpg","jpeg","gif","webp","svg"].includes(ext)) return "image";
    if (["mp4","mov","avi","mkv"].includes(ext))               return "video";
    if (["mp3","wav","ogg","flac"].includes(ext))              return "audio";
    if (["zip","tar","gz","rar","7z"].includes(ext))           return "archive";
    if (["doc","docx","pdf","ppt","pptx","xls","xlsx","txt"].includes(ext)) return "document";
    return "file";
  };

  const toggleUploadSource = (id: string) => {
    setUploadSources((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { if (next.size > 1) next.delete(id); }
      else next.add(id);
      return next;
    });
  };

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0) return;
    const directTarget = directRemoteUploadRef.current;
    directRemoteUploadRef.current = null;
    if (directTarget) {
      void uploadDirectlyToRemoteFolder(picked, directTarget);
      e.target.value = "";
      return;
    }
    setPendingFiles(picked.map((f) => ({ name: f.name, type: guessType(f.name), size: f.size, file: f })));
    const defaultSource = defaultProviderSource;
    setUploadSources(defaultSource ? new Set([defaultSource]) : new Set());
    setSelectedFolderId(null);
    setFolderCreateOpen(false);
    setNewFolderName("");
    e.target.value = "";
  };

  // Direct upload bypass: used when the user is browsing a remote folder and clicks
  // "Add files" — uploads go straight to that folder/provider without the destination dialog.
  const uploadDirectlyToRemoteFolder = async (files: File[], target: RemoteFolderCtx) => {
    const totalUploads = files.length;
    const toastId = toast.loading(
      t("fm.uploading", { count: totalUploads, defaultValue: `Téléversement de ${totalUploads} fichier(s)...` }),
    );
    let successCount = 0;
    let failCount = 0;
    for (const f of files) {
      const fd = new FormData();
      fd.append("file", f, f.name);
      fd.append("provider", target.provider);
      fd.append("account_label", target.accountLabel);
      fd.append("folder_id", target.folderId);
      fd.append("filename", f.name);
      try {
        const res = await fetch("/api/rag/rag/cloud/files/upload-binary", {
          method: "POST",
          body: fd,
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });
        successCount++;
      } catch (err: unknown) {
        const code = Number((err as { code?: number })?.code);
        if (code === 401) {
          toast.dismiss(toastId);
          window.location.href = "/dashboard/login";
          return;
        }
        failCount++;
      }
    }
    toast.dismiss(toastId);
    if (successCount > 0) {
      toast.success(t("fm.files_uploaded", { count: successCount, defaultValue: `${successCount} fichier(s) téléversé(s)` }));
    }
    if (failCount > 0) {
      toast.error(t("fm.files_upload_failed", { count: failCount, defaultValue: `${failCount} téléversement(s) échoué(s)` }));
    }
    void loadFiles(target.provider, { path: folderPath.length > 0 ? folderPath : [target] });
    setStatsRefreshKey((v) => v + 1);
  };

  const handleUploadToRemoteFolder = (folder: RemoteFolderCtx) => {
    directRemoteUploadRef.current = folder;
    fileInputRef.current?.click();
  };

  // Single-provider selection drives the folder picker.
  const singleUploadProvider = useMemo(() => {
    if (uploadSources.size !== 1) return null;
    return providers.find((p) => uploadSources.has(p.sourceName)) ?? null;
  }, [providers, uploadSources]);

  // Reset the folder picker whenever the chosen provider changes.
  useEffect(() => {
    setSelectedFolderId(null);
    setFolderCreateOpen(false);
    setNewFolderName("");
  }, [singleUploadProvider?.id]);

  // Fetch folder list when the dialog has a single non-dalenda provider selected.
  useEffect(() => {
    if (!pendingFiles) return;
    if (!singleUploadProvider) return;
    if (singleUploadProvider.providerId === "cloud_dalenda") return;
    fetchFolders(singleUploadProvider.providerId, singleUploadProvider.accountLabel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFiles, singleUploadProvider?.id]);

  const confirmUpload = async () => {
    if (!pendingFiles || uploadSources.size === 0) return;
    const targetProviders = providers.filter((p) => uploadSources.has(p.sourceName));
    if (targetProviders.length === 0) { setPendingFiles(null); return; }

    const filesToUpload = pendingFiles;
    const folderIdForUpload = targetProviders.length === 1 ? selectedFolderId : null;
    setPendingFiles(null);

    const totalUploads = filesToUpload.length * targetProviders.length;
    const toastId = toast.loading(
      t("fm.uploading", { count: totalUploads, defaultValue: `Téléversement de ${totalUploads} fichier(s)...` })
    );

    let successCount = 0;
    let failCount = 0;

    for (const f of filesToUpload) {
      for (const provider of targetProviders) {
        const fd = new FormData();
        fd.append("file", f.file, f.name);
        fd.append("provider", provider.providerId);
        fd.append("account_label", provider.accountLabel || "default");
        fd.append("folder_id", folderIdForUpload ?? "");
        fd.append("filename", f.name);

        try {
          const res = await fetch("/api/rag/rag/cloud/files/upload-binary", {
            method: "POST",
            body: fd,
            headers: { Accept: "application/json" },
          });
          if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });
          successCount++;
        } catch (err: unknown) {
          const code = Number((err as { code?: number })?.code);
          if (code === 401) {
            toast.dismiss(toastId);
            window.location.href = "/dashboard/login";
            return;
          }
          failCount++;
        }
      }
    }

    toast.dismiss(toastId);
    if (successCount > 0) {
      toast.success(
        t("fm.files_uploaded", { count: successCount, defaultValue: `${successCount} fichier(s) téléversé(s)` })
      );
    }
    if (failCount > 0) {
      toast.error(
        t("fm.files_upload_failed", { count: failCount, defaultValue: `${failCount} téléversement(s) échoué(s)` })
      );
    }

    void loadFiles(currentFilterRef.current);
    setStatsRefreshKey((v) => v + 1);
    requestAnimationFrame(() => setTargetFolderId(null));
  };

  // ── Folder / delete handlers ──
  const handleFoldersCreated = (entries: { id: string; name: string; provider: string; accountLabel: string; sourceName: string }[]) => {
    if (entries.length === 0) return;
    const now = new Date();
    const newRows: FileEntry[] = entries.map((e) => ({
      id: nextIdRef.current++,
      name: e.name,
      type: "folder",
      size: 0,
      uploadDate: now,
      source: e.sourceName,
      sourceFileId: e.id || undefined,
      provider: e.provider,
      accountLabel: e.accountLabel,
    }));
    setImportedFiles((prev) => [...newRows, ...prev]);
    // Update folder cache so the upload dialog's folder picker sees the new folder
    // without a round-trip.
    setFolderCache((prev) => {
      const next = { ...prev };
      for (const e of entries) {
        if (!e.id) continue;
        const key = folderKey(e.provider, e.accountLabel);
        const existing = next[key] ?? [];
        if (existing.some((f) => f.id === e.id)) continue;
        next[key] = [{ id: e.id, name: e.name }, ...existing];
      }
      return next;
    });
  };

  const handleFileDeleted = (file: FileEntry) => {
    setImportedFiles((prev) => prev.filter((f) => f.id !== file.id));
  };

  // Upload to current folder
  const handleUploadToFolder = (folderId: number) => {
    setTargetFolderId(folderId);
    fileInputRef.current?.click();
  };

  // Split view: drop a file onto the right panel to add that source
  const handleSplitDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setSplitDragOver(false);
    try {
      const data = JSON.parse(e.dataTransfer.getData("application/json"));
      if (data?.id && data?.name && copyToSourceRef.current) {
        copyToSourceRef.current(data.id, splitSource);
      }
    } catch { /* ignore invalid drag data */ }
  };

  // Enter a remote folder: fetch its contents via
  // /cloud/files/live?provider=X&folder_id=Y&account_label=Z
  // Pushes the folder onto the breadcrumb stack so "back" can climb one level at a time.
  const handleOpenRemoteFolder = (folder: FileEntry) => {
    if (!folder.sourceFileId || !folder.provider) return;
    const ctx: RemoteFolderCtx = {
      provider: folder.provider,
      accountLabel: folder.accountLabel || "default",
      folderId: folder.sourceFileId,
      name: folder.name,
    };
    void loadFiles(folder.provider, { path: [...folderPath, ctx] });
  };

  // Pop the stack by one level. At depth 1 → back to recent files; deeper → back to parent.
  const handleExitRemoteFolder = () => {
    if (folderPath.length === 0) return;
    const newPath = folderPath.slice(0, -1);
    if (newPath.length === 0) {
      const filter = sourceFilter
        ? providers.find((p) => p.sourceName === sourceFilter)?.providerId ?? null
        : null;
      void loadFiles(filter, { path: [] });
    } else {
      const parent = newPath[newPath.length - 1];
      void loadFiles(parent.provider, { path: newPath });
    }
  };

  // ── Dynamic sidebar data (from real table entries) ──
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const f of tableEntries) {
      if (f.type !== "folder") {
        counts[f.type] = (counts[f.type] ?? 0) + 1;
      }
    }
    return counts;
  }, [tableEntries]);

  const localUsedBytes = useMemo(() => {
    return tableEntries.reduce((sum, f) => sum + f.size, 0);
  }, [tableEntries]);

  const localSourceUsedBytes = useMemo(() => {
    const bySource: Record<string, number> = {};
    for (const f of tableEntries) {
      for (const src of f.source.split(", ")) {
        bySource[src] = (bySource[src] ?? 0) + f.size;
      }
    }
    return bySource;
  }, [tableEntries]);

  const totalUsedBytes = stats.totalSize > 0 ? stats.totalSize : localUsedBytes;
  const sourceUsedBytes = useMemo(() => {
    const merged: Record<string, number> = { ...localSourceUsedBytes };
    for (const [k, v] of Object.entries(stats.bySourceName)) {
      merged[k] = v;
    }
    return merged;
  }, [localSourceUsedBytes, stats.bySourceName]);

  const TOTAL_STORAGE = 3 * 1024 * 1024 * 1024; // 3 GB

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm text-muted-foreground">
            {t("fm.subtitle", { defaultValue: "Browse, sync and organize files across your connected cloud providers." })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">
                <RefreshCw className="size-4" />
                <span className="hidden sm:inline">{t("fm.sync", { defaultValue: "Synchroniser" })}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 p-0">
              <div className="px-4 py-3 border-b">
                <p className="text-sm font-semibold">{t("fm.sync_providers", { defaultValue: "Synchroniser les fournisseurs" })}</p>
              </div>
              <div className="py-1">
                {isProvidersLoading ? (
                  <div className="flex items-center justify-center py-6">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  </div>
                ) : providers.length === 0 ? (
                  <p className="px-4 py-4 text-sm text-muted-foreground text-center">{t("fm.no_providers", { defaultValue: "Aucun fournisseur connecté" })}</p>
                ) : (
                  providers.map((provider) => {
                    const isSyncing = syncingProviders.has(provider.id);
                    const status = syncStatus[provider.id];
                    return (
                      <div
                        key={provider.id}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/50 transition-colors"
                      >
                        <span className="shrink-0">{provider.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{provider.label}</p>
                          {provider.providerId !== "cloud_dalenda" && (
                            <p className="text-xs text-muted-foreground truncate">{provider.accountLabel}</p>
                          )}
                        </div>
                        {status === "synced" && !isSyncing && (
                          <CheckCircle2 className="size-4 text-green-500 shrink-0" />
                        )}
                        {status === "error" && !isSyncing && (
                          <AlertCircle className="size-4 text-destructive shrink-0" />
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0"
                          disabled={isSyncing}
                          onClick={() => handleSyncProvider(provider)}
                        >
                          {isSyncing ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <RefreshCw className="size-4" />
                          )}
                        </Button>
                      </div>
                    );
                  })
                )}
              </div>
            </PopoverContent>
          </Popover>
          <Button variant="outline" onClick={() => setAccountsOpen(true)}>
            <Plus className="size-4" />
            <span className="hidden sm:inline">{t("fm.accounts", { defaultValue: "Comptes" })}</span>
          </Button>
          <NewFolderDialog onFolderCreated={handleFoldersCreated} />
          <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFilePicked} />
          <Button onClick={() => fileInputRef.current?.click()}>
            <Upload className="size-4" />
            <span className="hidden sm:inline">{t("fm.upload")}</span>
          </Button>
          {/* Split view toggle */}
          <Button
            variant={splitMode ? "default" : "outline"}
            size="icon"
            className="hidden md:inline-flex"
            onClick={() => setSplitMode((v) => !v)}
            title={t("fm.split_view")}
            aria-label={t("fm.split_view")}
            aria-pressed={splitMode}
          >
            <Columns2 className="size-4" />
          </Button>
          {/* Desktop toggle */}
          <Button
            variant="outline"
            size="icon"
            className="hidden lg:inline-flex"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? t("fm.hide_panel") : t("fm.show_panel")}
            aria-label={sidebarOpen ? t("fm.hide_panel") : t("fm.show_panel")}
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? <PanelRightClose className="size-4" /> : <PanelRightOpen className="size-4" />}
          </Button>
          {/* Mobile toggle */}
          <Button
            variant="outline"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileSheetOpen(true)}
            title={t("fm.show_panel")}
            aria-label={t("fm.show_panel")}
          >
            <PanelRightOpen className="size-4" />
          </Button>
        </div>
      </div>
      <SummaryCards selectedSource={sourceFilter} onSourceSelect={setSourceFilter} sourceUsedBytes={sourceUsedBytes} totalUsedBytes={totalUsedBytes} tableEntries={tableEntries} totalFilesCount={stats.totalFiles} sourceFileCounts={stats.countsBySourceName} />

      <div className="flex gap-4">
        {/* Main table area */}
        <div className={`min-w-0 transition-all duration-500 ease-in-out ${sidebarOpen ? "lg:flex-1" : "w-full"} ${splitMode ? "md:w-1/2 md:flex-none" : "w-full"}`}>
          <TableRecentFiles
            key={`${sourceFilter ?? "__all__"}::${remoteFolder?.folderId ?? "__root__"}`}
            extra={importedFiles}
            onFileDeleted={handleFileDeleted}
            onEntriesChange={setTableEntries}
            sourceFilter={sourceFilter}
            typeFilter={typeFilter}
            onClearFilter={() => { setSourceFilter(null); setTypeFilter(null); setFavoritesOnly(false); }}
            favoriteIds={favoriteIds}
            onToggleFavorite={toggleFavorite}
            favoritesOnly={favoritesOnly}
            onUploadToFolder={handleUploadToFolder}
            onCurrentFolderChange={setCurrentFolderId}
            autoMoveToFolder={targetFolderId}
            copyToSourceRef={copyToSourceRef}
            isLoading={isProvidersLoading || isInitialLoading}
            onDownloadRemote={handleDownloadRemote}
            onRenameRemote={handleRenameRemote}
            onDeleteFolderRemote={handleDeleteFolderRemote}
            onMoveRemote={handleMoveRemote}
            onShareRemote={handleShareRemote}
            downloadProgress={downloadProgress}
            onLoadMore={handleLoadMore}
            hasMoreRemote={hasMoreRemote}
            isLoadingMore={isLoadingMore}
            remoteFolder={remoteFolder}
            onOpenRemoteFolder={handleOpenRemoteFolder}
            onExitRemoteFolder={handleExitRemoteFolder}
            onUploadToRemoteFolder={handleUploadToRemoteFolder}
            onSortChange={handleSortChange}
          />
        </div>

        {/* Split view: right panel (drop zone) */}
          <div
            className={`relative hidden md:flex flex-col rounded-xl border overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] origin-left ${splitMode ? "md:w-1/2 opacity-100 translate-x-0" : "w-0 opacity-0 translate-x-8 border-transparent p-0"} ${splitDragOver ? "border-primary bg-primary/5 shadow-lg shadow-primary/10" : splitMode ? "border-border bg-card" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setSplitDragOver(true); }}
            onDragLeave={() => setSplitDragOver(false)}
            onDrop={handleSplitDrop}
          >
            {/* Source selector */}
            <div className={`flex items-center gap-2 border-b p-3 transition-all duration-300 delay-200 ${splitMode ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"}`}>
              <Folder className="size-4 text-muted-foreground" />
              <span className="text-sm font-semibold">{t("fm.destination")}</span>
              <div className="ml-auto flex flex-wrap gap-1" role="tablist" aria-label={t("fm.destination")}>
                {uploadSourcesList.map((src) => {
                  const isActive = splitSource === src.id;
                  return (
                    <button
                      key={src.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSplitSource(src.id)}
                      className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-background ${
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-muted text-foreground/70 hover:bg-accent hover:text-foreground"
                      }`}
                    >
                      {src.icon}
                      <span className="hidden lg:inline max-w-[10rem] truncate">{src.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* File list for selected source */}
            <div className={`flex-1 overflow-y-auto p-3 transition-all duration-300 delay-300 ${splitMode ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
              {(() => {
                const sourceFiles = tableEntries.filter((f) => f.source.split(", ").includes(splitSource));
                if (sourceFiles.length === 0) return (
                  <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground animate-in fade-in-0 duration-500">
                    <GripVertical className="size-8 opacity-30 animate-bounce" />
                    <p className="text-sm text-center">{t("fm.drag_files_here")} <strong>{splitSource}</strong></p>
                  </div>
                );
                return (
                  <div className="space-y-1">
                    {sourceFiles.map((file, i) => (
                      <div
                        key={file.id}
                        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-muted transition-all duration-200 hover:translate-x-1 animate-in fade-in-0 slide-in-from-right-2"
                        style={{ animationDelay: `${i * 50}ms`, animationFillMode: "both" }}
                      >
                        <span className="shrink-0">{file.type === "folder"
                          ? <Folder className="size-4 text-yellow-500" />
                          : <Cloud className="size-4 text-muted-foreground" />}
                        </span>
                        <span className="flex-1 truncate">{file.name}</span>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {file.size > 0 ? (file.size < 1024 * 1024 ? `${(file.size / 1024).toFixed(0)} KB` : `${(file.size / (1024 * 1024)).toFixed(1)} MB`) : "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Drop zone indicator */}
            <div className={`pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl border-2 border-dashed transition-all duration-300 ${splitDragOver ? "opacity-100 bg-primary/10 border-primary scale-100" : "opacity-0 border-transparent scale-95"}`}>
              <div className={`flex flex-col items-center gap-2 transition-all duration-300 ${splitDragOver ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}>
                <Upload className="size-8 text-primary animate-bounce" />
                <p className="text-primary font-semibold">{t("fm.drop_to_copy")} {splitSource}</p>
              </div>
            </div>
          </div>

        {/* Desktop: Collapsible right sidebar */}
        <aside
          aria-label={t("fm.folders")}
          className={`hidden lg:block shrink-0 transition-[width,opacity] duration-300 ease-in-out ${
            sidebarOpen ? "w-64 opacity-100" : "w-0 opacity-0 overflow-hidden"
          }`}
        >
          <div className="border-border min-w-64 rounded-xl border bg-card p-2.5 space-y-4 shadow-sm">
            <section className="space-y-2">
              <h3 className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("fm.folders")}
              </h3>
              <FolderListCards
                typeCounts={typeCounts}
                selectedType={typeFilter}
                onTypeSelect={(key) => { setTypeFilter(key); setFavoritesOnly(false); }}
                favoriteIds={favoriteIds}
                tableEntries={tableEntries}
                favoritesOnly={favoritesOnly}
                onFavoritesOnlyChange={(v: boolean) => { setFavoritesOnly(v); if (v && !typeFilter) setTypeFilter(null); }}
                categoryCounts={stats.categories}
                categoryFavoritesCounts={stats.categoriesFavorites}
                favoritesCountFromApi={stats.favoritesCount}
              />
            </section>
            <section className="border-border border-t pt-3 space-y-2">
              <h3 className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("fm.storage")}
              </h3>
              <StorageStatusCard usedBytes={totalUsedBytes} totalBytes={TOTAL_STORAGE} sourceUsedBytes={sourceUsedBytes} />
            </section>
          </div>
        </aside>
      </div>

      {/* Mobile: Sheet sidebar */}
      <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
        <SheetContent side="right" className="w-[300px] p-4">
          <SheetHeader className="pb-2">
            <SheetTitle>{t("fm.folders")}</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 mt-2">
            <FolderListCards
              typeCounts={typeCounts}
              selectedType={typeFilter}
              onTypeSelect={(key) => { setTypeFilter(key); setFavoritesOnly(false); setMobileSheetOpen(false); }}
              favoriteIds={favoriteIds}
              tableEntries={tableEntries}
              favoritesOnly={favoritesOnly}
              onFavoritesOnlyChange={(v: boolean) => { setFavoritesOnly(v); if (v && !typeFilter) setTypeFilter(null); }}
              categoryCounts={stats.categories}
              categoryFavoritesCounts={stats.categoriesFavorites}
              favoritesCountFromApi={stats.favoritesCount}
            />
            <div className="border-border border-t pt-3 space-y-2">
              <h3 className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("fm.storage")}
              </h3>
              <StorageStatusCard usedBytes={totalUsedBytes} totalBytes={TOTAL_STORAGE} sourceUsedBytes={sourceUsedBytes} />
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* ── Upload source picker dialog ── */}
      <Dialog open={!!pendingFiles} onOpenChange={(v) => { if (!v) setPendingFiles(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {t("fm.import")} {pendingFiles?.length ?? 0} {(pendingFiles?.length ?? 0) > 1 ? t("fm.folders") : t("fm.folder")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div className="space-y-2">
              <Label>{t("fm.destination")}</Label>
              <div className="grid grid-cols-2 gap-2">
                {uploadSourcesList.map((src) => (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => toggleUploadSource(src.id)}
                    disabled={isProvidersLoading}
                    className={`flex items-center gap-2 rounded-lg border p-3 text-sm transition-colors ${
                      uploadSources.has(src.id)
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border hover:bg-muted"
                    }`}
                  >
                    {src.icon}
                    <span>{src.name}</span>
                  </button>
                ))}
              </div>
              {isProvidersLoading && (
                <p className="text-xs text-muted-foreground">{t("fm.loading", { defaultValue: "Loading providers..." })}</p>
              )}
            </div>

            {singleUploadProvider && singleUploadProvider.providerId !== "cloud_dalenda" && (() => {
              const fk = folderKey(singleUploadProvider.providerId, singleUploadProvider.accountLabel);
              const folders = folderCache[fk] ?? [];
              const loading = !!foldersLoading[fk];
              return (
                <div className="space-y-2">
                  <Label>{t("fm.destination_folder", { defaultValue: "Dossier de destination" })}</Label>
                  {loading ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>{t("fm.loading", { defaultValue: "Chargement..." })}</span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => setSelectedFolderId(null)}
                        className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                          selectedFolderId === null ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-accent"
                        }`}
                      >
                        <Folder className="size-3" />
                        <span>{t("fm.root", { defaultValue: "Racine" })}</span>
                      </button>
                      {folders.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setSelectedFolderId(f.id)}
                          className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                            selectedFolderId === f.id ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-accent"
                          }`}
                        >
                          <Folder className="size-3" />
                          <span className="max-w-[10rem] truncate">{f.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {!folderCreateOpen ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs gap-1"
                      onClick={() => { setFolderCreateOpen(true); setNewFolderName(""); }}
                    >
                      <FolderPlus className="size-3.5" />
                      <span>{t("fm.new_folder", { defaultValue: "Nouveau dossier" })}</span>
                    </Button>
                  ) : (
                    <form
                      className="flex items-center gap-1"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const name = newFolderName.trim();
                        if (!name || creatingFolder) return;
                        const created = await createFolderRemote(singleUploadProvider.providerId, singleUploadProvider.accountLabel, name);
                        if (created && created.id) {
                          setSelectedFolderId(created.id);
                          setFolderCreateOpen(false);
                          setNewFolderName("");
                          toast.success(t("fm.folder_created_remote", { name: created.name, defaultValue: `Dossier "${created.name}" créé` }));
                        }
                      }}
                    >
                      <Input
                        autoFocus
                        value={newFolderName}
                        onChange={(e) => setNewFolderName(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Escape") { setFolderCreateOpen(false); setNewFolderName(""); } }}
                        placeholder={t("fm.folder_name", { defaultValue: "Nom du dossier" })}
                        className="h-7 text-sm"
                        disabled={creatingFolder}
                      />
                      <Button type="submit" size="icon" variant="ghost" className="size-7" disabled={!newFolderName.trim() || creatingFolder}>
                        {creatingFolder ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5 text-green-600" />}
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        disabled={creatingFolder}
                        onClick={() => { setFolderCreateOpen(false); setNewFolderName(""); }}
                      >
                        <X className="size-3.5 text-destructive" />
                      </Button>
                    </form>
                  )}
                </div>
              );
            })()}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setPendingFiles(null)}>{t("fm.cancel")}</Button>
            <Button onClick={confirmUpload} disabled={isProvidersLoading || uploadSources.size === 0}>{t("fm.import")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConnectAccountDialog
        open={accountsOpen}
        onOpenChange={setAccountsOpen}
        onConnected={() => setStatsRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
