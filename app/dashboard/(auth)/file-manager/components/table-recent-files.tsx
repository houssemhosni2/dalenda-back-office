"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  MoreHorizontal,
  File,
  FileText,
  Film,
  Music,
  Archive,
  Trash2,
  Download,
  Share2,
  ImageIcon,
  Folder,
  FolderOpen,
  ArrowLeft,
  Pencil,
  Check,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Cloud,
  Star,
  Plus,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";
import { usePreferences } from "@/hooks/use-preferences";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Can } from "@/components/permission-gate";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCloudProviders } from "./cloud-providers";

function truncateName(name: string, max = 50): string {
  return name.length > max ? name.slice(0, max - 3) + "..." : name;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "—";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function getFileIcon(type: string, open = false) {
  switch (type) {
    case "image":    return <ImageIcon className="size-4" />;
    case "video":    return <Film className="size-4" />;
    case "audio":    return <Music className="size-4" />;
    case "archive":  return <Archive className="size-4" />;
    case "document": return <FileText className="size-4" />;
    case "folder":   return open
      ? <FolderOpen className="size-4 text-yellow-500" />
      : <Folder className="size-4 text-yellow-500" />;
    default:         return <File className="size-4" />;
  }
}

function parseSourceChip(source: string): { provider: string; accountLabel: string | null } {
  const [provider, accountLabel] = source.split(" · ").map((s) => s.trim());
  return { provider: provider || source, accountLabel: accountLabel || null };
}

const SOURCE_COLORS: Record<string, string> = {
  "Cloud Dalenda": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  "Google Drive": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  "OneDrive":    "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400",
  "Dropbox":     "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
};

interface FileEntry { id: number; name: string; type: string; size: number; uploadDate: Date; source: string; sourceFileId?: string; backendFileId?: number; provider?: string; accountLabel?: string; }
type RemoteFolderCtx = { provider: string; accountLabel: string; folderId: string; name: string };

interface TableRecentFilesProps { extra?: FileEntry[]; folders?: FileEntry[]; fileBlobs?: Map<number, File>; onFileDeleted?: (file: FileEntry) => void; onEntriesChange?: (entries: FileEntry[]) => void; sourceFilter?: string | null; typeFilter?: string | null; onClearFilter?: () => void; favoriteIds: Set<number>; onToggleFavorite: (file: FileEntry) => void; favoritesOnly?: boolean; onUploadToFolder?: (folderId: number) => void; onCurrentFolderChange?: (folderId: number | null) => void; autoMoveToFolder?: number | null; copyToSourceRef?: React.RefObject<((fileId: number, source: string) => void) | null>; isLoading?: boolean; onDownloadRemote?: (file: FileEntry) => Promise<void> | void; onRenameRemote?: (file: FileEntry, newName: string) => Promise<boolean>; onDeleteFolderRemote?: (folder: FileEntry) => Promise<boolean>; onMoveRemote?: (file: FileEntry, folder: FileEntry) => Promise<boolean>; onShareRemote?: (file: FileEntry) => Promise<string | null>; downloadProgress?: Record<number, number>; onLoadMore?: () => void | Promise<void>; hasMoreRemote?: boolean; isLoadingMore?: boolean; remoteFolder?: RemoteFolderCtx | null; onOpenRemoteFolder?: (folder: FileEntry) => void; onExitRemoteFolder?: () => void; onUploadToRemoteFolder?: (folder: RemoteFolderCtx) => void; onSortChange?: (sortBy: "name" | "date" | "size" | null, sortOrder: "asc" | "desc") => void; }

export function TableRecentFiles({ extra = [], fileBlobs, onFileDeleted, onEntriesChange, sourceFilter = null, typeFilter = null, onClearFilter, favoriteIds, onToggleFavorite, favoritesOnly = false, onUploadToFolder, onCurrentFolderChange, autoMoveToFolder = null, copyToSourceRef, isLoading = false, onDownloadRemote, onRenameRemote, onDeleteFolderRemote, onMoveRemote, onShareRemote, downloadProgress = {}, onLoadMore, hasMoreRemote = false, isLoadingMore = false, remoteFolder = null, onOpenRemoteFolder, onExitRemoteFolder, onUploadToRemoteFolder, onSortChange }: TableRecentFilesProps) {
  const { t } = useTranslation();
  const { dateFnsDatePattern } = usePreferences();
  const { providers, isLoading: isProvidersLoading } = useCloudProviders();
  const availableSources = useMemo(
    () => providers.map((p) => ({ id: p.sourceName, icon: p.icon })),
    [providers]
  );
  const [entries, setEntries]             = useState<FileEntry[]>([]);
  const seenIds                           = useRef(new Set<number>());
  const autoMoveRef                       = useRef(autoMoveToFolder);
  autoMoveRef.current = autoMoveToFolder;

  useEffect(() => {
    const newOnes = extra.filter((e) => !seenIds.current.has(e.id));
    if (newOnes.length === 0) return;
    newOnes.forEach((e) => seenIds.current.add(e.id));
    setEntries((prev) => [...newOnes, ...prev]);
    // Auto-move new files into the target folder
    const moveTarget = autoMoveRef.current;
    if (moveTarget !== null) {
      setFileMoves((prev) => {
        const next = { ...prev };
        newOnes.forEach((e) => { if (e.type !== "folder") next[e.id] = moveTarget; });
        return next;
      });
    }
  }, [extra]);

  useEffect(() => {
    onEntriesChange?.(entries);
  }, [entries, onEntriesChange]);

  const [fileMoves, setFileMoves]             = useState<Record<number, number>>({});
  const [currentFolderId, setCurrentFolderIdRaw] = useState<number | null>(null);
  const setCurrentFolderId = (id: number | null) => {
    setCurrentFolderIdRaw(id);
    onCurrentFolderChange?.(id);
  };
  const [editingId, setEditingId]             = useState<number | null>(null);
  const [editName, setEditName]               = useState("");
  const [sharingFile, setSharingFile]         = useState<FileEntry | null>(null);
  const [shareEmail, setShareEmail]           = useState("");
  const [shareUrl, setShareUrl]               = useState<string | null>(null);
  const [isLoadingShare, setIsLoadingShare]   = useState(false);

  // Fetch the real share URL from the cloud provider when the share dialog opens
  // for a remote file. Locally-uploaded files keep the dalenda fallback URL.
  useEffect(() => {
    if (!sharingFile) { setShareUrl(null); setIsLoadingShare(false); return; }
    if (!sharingFile.sourceFileId || !sharingFile.provider || !onShareRemote) {
      setShareUrl(null);
      return;
    }
    let cancelled = false;
    setIsLoadingShare(true);
    setShareUrl(null);
    void onShareRemote(sharingFile).then((url) => {
      if (cancelled) return;
      setShareUrl(url);
      setIsLoadingShare(false);
    });
    return () => { cancelled = true; };
  }, [sharingFile, onShareRemote]);
  const [detailFile, setDetailFile]           = useState<FileEntry | null>(null);
  const [sortKey, setSortKey]                 = useState<"name" | "source" | "size" | "date" | null>(null);
  const [sortDir, setSortDir]                 = useState<"asc" | "desc">("asc");
  const [showAll, setShowAll]                 = useState(false);
  const [dragOverFolderId, setDragOverFolderId] = useState<number | null>(null);
  const MAX_VISIBLE = 20;

  const toggleSort = (key: "name" | "source" | "size" | "date") => {
    let nextKey: typeof sortKey;
    let nextDir: typeof sortDir;
    if (sortKey === key) {
      nextKey = key;
      nextDir = sortDir === "desc" ? "asc" : "desc";
    } else {
      nextKey = key;
      nextDir = "desc";
    }
    setSortKey(nextKey);
    setSortDir(nextDir);
    // The /cloud/files endpoint supports name/date/size only — "source" stays local-only.
    if (key !== "source") onSortChange?.(nextKey === "source" ? null : nextKey, nextDir);
  };

  const SortIcon = ({ col }: { col: typeof sortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="size-3 opacity-40" />;
    return sortDir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />;
  };
  // ── helpers ────────────────────────────────────────────────────────────────
  const startEdit = (file: FileEntry) => {
    setEditingId(file.id);
    setEditName(file.name);
  };

  const commitEdit = async () => {
    if (!editName.trim() || editingId === null) { cancelEdit(); return; }
    const newName = editName.trim();
    const id = editingId;
    const file = entries.find((f) => f.id === id);
    if (!file) { cancelEdit(); return; }
    const oldName = file.name;

    setEntries((prev) => prev.map((f) => f.id === id ? { ...f, name: newName } : f));
    setEditingId(null);

    if (onRenameRemote && file.sourceFileId) {
      const ok = await onRenameRemote(file, newName);
      if (!ok) {
        setEntries((prev) => prev.map((f) => f.id === id ? { ...f, name: oldName } : f));
        toast.error(t("fm.rename_error", { defaultValue: "Échec du renommage" }));
        return;
      }
    }
    toast.success(t("fm.renamed_success"));
  };

  const cancelEdit = () => setEditingId(null);

  const deleteEntry = async (id: number) => {
    const file = entries.find((f) => f.id === id);
    if (!file) return;

    // Remote folders: call the backend first; bail out on failure so the row stays.
    if (file.type === "folder" && onDeleteFolderRemote) {
      const ok = await onDeleteFolderRemote(file);
      if (!ok) return;
    }

    setEntries((prev) => prev.filter((f) => f.id !== id));
    // If deleting a folder, un-move files that were inside it
    setFileMoves((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => { if (next[+k] === id) delete next[+k]; });
      return next;
    });
    if (currentFolderId === id) setCurrentFolderId(null);
    onFileDeleted?.(file);
  };

  const moveFile = async (fileId: number, folder: FileEntry) => {
    const file = entries.find((f) => f.id === fileId);
    if (!file) return;
    if (onMoveRemote) {
      const ok = await onMoveRemote(file, folder);
      if (!ok) return;
    }
    setFileMoves((prev) => ({ ...prev, [fileId]: folder.id }));
    toast.success(t("fm.file_moved", { file: file.name, folder: folder.name }));
  };

  const copyToSource = (fileId: number, newSource: string) => {
    const file = entries.find((f) => f.id === fileId);
    if (file && file.source.split(", ").includes(newSource)) {
      toast.info(t("fm.already_in_source", { file: file.name, source: newSource }));
      return;
    }
    setEntries((prev) => prev.map((f) => {
      if (f.id !== fileId) return f;
      return { ...f, source: [...f.source.split(", "), newSource].join(", ") };
    }));
    toast.success(t("fm.file_copied", { file: file?.name, source: newSource }));
  };
  if (copyToSourceRef) copyToSourceRef.current = copyToSource;

  // ── derived ────────────────────────────────────────────────────────────────
  const folderRows = entries.filter((f) => f.type === "folder");
  const fileRows   = entries.filter((f) => f.type !== "folder");

  const getFolderSize = (folderId: number) =>
    fileRows.filter((f) => fileMoves[f.id] === folderId).reduce((sum, f) => sum + f.size, 0);

  const KNOWN_TYPES = ["document", "image", "video"];
  const matchesFilters = (f: FileEntry) => {
    if (sourceFilter && !f.source.split(", ").includes(sourceFilter)) return false;
    if (favoritesOnly && !favoriteIds.has(f.id)) return false;
    if (typeFilter && f.type !== "folder") {
      if (typeFilter === "_other") {
        if (KNOWN_TYPES.includes(f.type)) return false;
      } else if (f.type !== typeFilter) {
        return false;
      }
    }
    return true;
  };

  const unsorted = remoteFolder
    ? entries.filter(matchesFilters)
    : currentFolderId === null
    ? [...folderRows.filter(matchesFilters), ...fileRows.filter((f) => !fileMoves[f.id] && matchesFilters(f))]
    : fileRows.filter((f) => fileMoves[f.id] === currentFolderId && matchesFilters(f));

  const displayed = useMemo(() => {
    if (!sortKey) return unsorted;
    const sorted = [...unsorted];
    const dir = sortDir === "asc" ? 1 : -1;
    sorted.sort((a, b) => {
      const sizeA = a.type === "folder" ? getFolderSize(a.id) : a.size;
      const sizeB = b.type === "folder" ? getFolderSize(b.id) : b.size;
      switch (sortKey) {
        case "name":   return dir * a.name.localeCompare(b.name);
        case "source": return dir * a.source.localeCompare(b.source);
        case "size":   return dir * (sizeA - sizeB);
        case "date":   return dir * (a.uploadDate.getTime() - b.uploadDate.getTime());
        default:       return 0;
      }
    });
    return sorted;
  }, [unsorted, sortKey, sortDir]);

  const currentFolder = folderRows.find((f) => f.id === currentFolderId);
  const visibleRows = showAll ? displayed : displayed.slice(0, MAX_VISIBLE);
  const hasMore = displayed.length > MAX_VISIBLE;

  return (
    <Card>
      <CardHeader className="relative">
        <div className="flex items-center gap-2">
          {(currentFolderId !== null || remoteFolder) && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                if (remoteFolder && onExitRemoteFolder) onExitRemoteFolder();
                else setCurrentFolderId(null);
              }}
            >
              <ArrowLeft className="size-4" />
            </Button>
          )}
          <CardTitle>
            {remoteFolder
              ? truncateName(remoteFolder.name)
              : currentFolderId === null
              ? t("fm.recent_files")
              : currentFolder?.name ? truncateName(currentFolder.name) : t("fm.folder")}
          </CardTitle>
          {currentFolderId !== null && onUploadToFolder && (
            <Button size="sm" variant="outline" className="ml-auto gap-1.5" onClick={() => onUploadToFolder(currentFolderId)}>
              <Plus className="size-3.5" />
              <span className="hidden sm:inline">{t("fm.add_files")}</span>
            </Button>
          )}
          {remoteFolder && onUploadToRemoteFolder && (() => {
            const folderProvider = providers.find(
              (p) =>
                p.providerId === remoteFolder.provider &&
                (p.accountLabel || "default") === remoteFolder.accountLabel,
            );
            return (
              <Button
                size="sm"
                variant="outline"
                className="ml-auto gap-1.5"
                onClick={() => onUploadToRemoteFolder(remoteFolder)}
                title={folderProvider ? `${folderProvider.label} · ${folderProvider.accountLabel}` : undefined}
              >
                {folderProvider?.icon ?? <Plus className="size-3.5" />}
                <span className="hidden sm:inline">
                  {t("fm.add_files")}
                  {folderProvider ? ` · ${folderProvider.label}` : ""}
                </span>
              </Button>
            );
          })()}
        </div>
        {(sourceFilter || typeFilter || favoritesOnly) && (
          <CardAction className="relative -mt-2.5">
            <div className="absolute end-0 top-0">
              <Button variant="outline" onClick={onClearFilter}>
                {t("fm.view_all")}
              </Button>
            </div>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="lg:w-[300px]">
                <button type="button" onClick={() => toggleSort("name")} className="flex items-center gap-1 hover:text-foreground">
                  {t("fm.name")} <SortIcon col="name" />
                </button>
              </TableHead>
              <TableHead className="hidden sm:table-cell">
                <button type="button" onClick={() => toggleSort("source")} className="flex items-center gap-1 hover:text-foreground">
                  {t("fm.source")} <SortIcon col="source" />
                </button>
              </TableHead>
              <TableHead className="hidden sm:table-cell">
                <button type="button" onClick={() => toggleSort("size")} className="flex items-center gap-1 hover:text-foreground">
                  {t("fm.size")} <SortIcon col="size" />
                </button>
              </TableHead>
              <TableHead className="hidden md:table-cell">
                <button type="button" onClick={() => toggleSort("date")} className="flex items-center gap-1 hover:text-foreground">
                  {t("fm.upload_date")} <SortIcon col="date" />
                </button>
              </TableHead>
              <TableHead className="text-right">{t("fm.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-10 col-span-full">
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="size-4 animate-spin" />
                    <span>{t("fm.loading", { defaultValue: "Chargement des fichiers..." })}</span>
                  </div>
                </TableCell>
              </TableRow>
            )}
            {!isLoading && displayed.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8 col-span-full">
                  {t("fm.empty_folder")}
                </TableCell>
              </TableRow>
            )}
            {!isLoading && visibleRows.map((file) => {
              const isFolder  = file.type === "folder";
              const isEditing = editingId === file.id;
              const size      = isFolder ? getFolderSize(file.id) : file.size;

              return (
                <TableRow
                  key={file.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("application/json", JSON.stringify({ id: file.id, name: file.name, type: file.type, size: file.size, source: file.source }));
                    e.dataTransfer.effectAllowed = "copyMove";
                  }}
                  onDragOver={isFolder ? (e) => { e.preventDefault(); setDragOverFolderId(file.id); } : undefined}
                  onDragLeave={isFolder ? () => setDragOverFolderId(null) : undefined}
                  onDrop={isFolder ? (e) => {
                    e.preventDefault();
                    setDragOverFolderId(null);
                    try {
                      const data = JSON.parse(e.dataTransfer.getData("application/json"));
                      if (data?.id && data.id !== file.id) {
                        moveFile(data.id, file);
                      }
                    } catch { /* ignore */ }
                  } : undefined}
                  className={`cursor-grab active:cursor-grabbing ${isFolder && dragOverFolderId === file.id ? "bg-primary/10 ring-1 ring-primary" : ""}`}
                >
                  {/* ── Name ── */}
                  <TableCell className="font-medium">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => { e.preventDefault(); commitEdit(); }}
                        className="flex items-center gap-1"
                      >
                        <Input
                          autoFocus
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => e.key === "Escape" && cancelEdit()}
                          className="h-7 text-sm"
                        />
                        <Button type="submit" variant="ghost" size="icon" className="size-7">
                          <Check className="size-3.5 text-green-600" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="size-7" onClick={cancelEdit}>
                          <X className="size-3.5 text-destructive" />
                        </Button>
                      </form>
                    ) : isFolder ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (file.sourceFileId && file.provider && onOpenRemoteFolder) {
                            onOpenRemoteFolder(file);
                          } else {
                            setCurrentFolderId(file.id);
                          }
                        }}
                        className="text-muted-foreground hover:text-primary flex items-center space-x-2 hover:underline"
                      >
                        {getFileIcon(file.type)}
                        <span>{truncateName(file.name)}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDetailFile(file)}
                        className="text-muted-foreground hover:text-primary flex items-center space-x-2 hover:underline"
                      >
                        {getFileIcon(file.type)}
                        <span className="truncate max-w-[120px] sm:max-w-none">{truncateName(file.name)}</span>
                      </button>
                    )}
                  </TableCell>

                  {/* ── Source chips ── */}
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {file.source.split(", ").map((src) => (
                        (() => {
                          const parsed = parseSourceChip(src);
                          return (
                            <span key={src} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${SOURCE_COLORS[parsed.provider] ?? "bg-muted text-muted-foreground"}`}>
                              <span>{parsed.provider}</span>
                              {parsed.accountLabel && (
                                <span className="rounded bg-black/10 px-1 py-[1px] text-[10px] leading-none">
                                  {parsed.accountLabel}
                                </span>
                              )}
                            </span>
                          );
                        })()
                      ))}
                    </div>
                  </TableCell>

                  {/* ── Size ── */}
                  <TableCell className="hidden sm:table-cell text-muted-foreground">{formatFileSize(size)}</TableCell>

                  {/* ── Date ── */}
                  <TableCell className="hidden md:table-cell">{format(file.uploadDate, dateFnsDatePattern)}</TableCell>

                  {/* ── Actions ── */}
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-0.5">
                    {!isFolder && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={() => onToggleFavorite(file)}
                        title={favoriteIds.has(file.id) ? t("fm.remove_favorite") : t("fm.add_favorite")}
                      >
                        <Star className={`size-4 ${favoriteIds.has(file.id) ? "fill-orange-400 text-orange-400" : "text-muted-foreground"}`} />
                      </Button>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <span className="sr-only">{t("fm.open_menu")}</span>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {/* Rename */}
                        <Can resource="file-manager" action="update">
                          <DropdownMenuItem onClick={() => startEdit(file)}>
                            <Pencil className="size-4" />
                            <span>{t("fm.rename")}</span>
                          </DropdownMenuItem>
                        </Can>

                        {/* Copy to source */}
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>
                            <RefreshCw className="size-4" />
                            <span>{t("fm.copy_to")}</span>
                          </DropdownMenuSubTrigger>
                          <DropdownMenuSubContent>
                            {isProvidersLoading && (
                              <DropdownMenuItem disabled>
                                <span>{t("fm.loading", { defaultValue: "Loading providers..." })}</span>
                              </DropdownMenuItem>
                            )}
                            {!isProvidersLoading && availableSources.filter((s) => !file.source.split(", ").includes(s.id)).map((src) => (
                              <DropdownMenuItem
                                key={src.id}
                                onClick={() => copyToSource(file.id, src.id)}
                              >
                                {src.icon}
                                <span>{src.id}</span>
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>

                        {isFolder ? (
                          <>
                            <DropdownMenuItem onClick={() => {
                              if (file.sourceFileId && file.provider && onOpenRemoteFolder) {
                                onOpenRemoteFolder(file);
                              } else {
                                setCurrentFolderId(file.id);
                              }
                            }}>
                              <FolderOpen className="size-4" />
                              <span>{t("fm.open")}</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSharingFile(file); setShareEmail(""); }}>
                              <Share2 className="size-4" />
                              <span>{t("fm.share")}</span>
                            </DropdownMenuItem>
                          </>
                        ) : (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              disabled={downloadProgress[file.id] !== undefined}
                              onSelect={(e) => {
                                if (downloadProgress[file.id] !== undefined) { e.preventDefault(); return; }
                                const realFile = fileBlobs?.get(file.id);
                                if (realFile) {
                                  const url = URL.createObjectURL(realFile);
                                  const a = document.createElement("a");
                                  a.href = url;
                                  a.download = file.name;
                                  document.body.appendChild(a);
                                  a.click();
                                  document.body.removeChild(a);
                                  URL.revokeObjectURL(url);
                                  toast.success(t("fm.file_downloaded", { file: file.name }));
                                } else if (onDownloadRemote) {
                                  e.preventDefault();
                                  void onDownloadRemote(file);
                                } else {
                                  toast.info(t("fm.file_demo", { file: file.name }));
                                }
                              }}
                            >
                              {downloadProgress[file.id] !== undefined ? (
                                <>
                                  <Loader2 className="size-4 animate-spin" />
                                  <span>{t("fm.downloading", { defaultValue: "Téléchargement" })} {downloadProgress[file.id]}%</span>
                                </>
                              ) : (
                                <>
                                  <Download />
                                  <span>{t("fm.download")}</span>
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSharingFile(file); setShareEmail(""); }}>
                              <Share2 />
                              <span>{t("fm.share")}</span>
                            </DropdownMenuItem>
                            <Can resource="file-manager" action="update">
                              {folderRows.length > 0 && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuSub>
                                    <DropdownMenuSubTrigger>
                                      <Folder className="size-4" />
                                      <span>{t("fm.move_to")}</span>
                                    </DropdownMenuSubTrigger>
                                    <DropdownMenuSubContent>
                                      {folderRows.map((folder) => (
                                        <DropdownMenuItem
                                          key={folder.id}
                                          onClick={() => moveFile(file.id, folder)}
                                        >
                                          <Folder className="size-4 text-yellow-500" />
                                          <span>{truncateName(folder.name)}</span>
                                        </DropdownMenuItem>
                                      ))}
                                    </DropdownMenuSubContent>
                                  </DropdownMenuSub>
                                </>
                              )}
                            </Can>
                          </>
                        )}

                        <Can resource="file-manager" action="delete">
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => deleteEntry(file.id)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 />
                            <span>{t("fm.delete")}</span>
                          </DropdownMenuItem>
                        </Can>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {(hasMore || hasMoreRemote) && (
          <div className="flex justify-center gap-2 py-1 border-t">
            {showAll && hasMore && (
              <Button variant="ghost" size="sm" onClick={() => setShowAll(false)}>
                {t("fm.view_less")}
              </Button>
            )}
            {!showAll && hasMore && !hasMoreRemote && (
              <Button variant="ghost" size="sm" onClick={() => setShowAll(true)}>
                {t("fm.view_more")} ({t("fm.remaining", { count: displayed.length - MAX_VISIBLE })})
              </Button>
            )}
            {hasMoreRemote && onLoadMore && (
              <Button
                variant="ghost"
                size="sm"
                disabled={isLoadingMore}
                onClick={() => { setShowAll(true); void onLoadMore(); }}
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>{t("fm.loading_more", { defaultValue: "Chargement..." })}</span>
                  </>
                ) : (
                  <span>{t("fm.view_more", { defaultValue: "Voir plus" })}</span>
                )}
              </Button>
            )}
          </div>
        )}
      </CardContent>

      {/* ── Share dialog ── */}
      <Dialog open={!!sharingFile} onOpenChange={(v) => { if (!v) setSharingFile(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("fm.share_title", { name: sharingFile ? truncateName(sharingFile.name) : "" })}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            {/* Email invite */}
            <div className="space-y-2">
              <Label htmlFor="share-email">{t("fm.invite_email")}</Label>
              <div className="flex gap-2">
                <Input
                  id="share-email"
                  type="email"
                  placeholder={t("fm.email_placeholder")}
                  value={shareEmail}
                  onChange={(e) => setShareEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && shareEmail.trim()) {
                      toast.success(t("fm.invite_sent", { email: shareEmail.trim() }));
                      setShareEmail("");
                    }
                  }}
                />
                <Button
                  onClick={() => {
                    if (!shareEmail.trim()) return;
                    toast.success(t("fm.invite_sent", { email: shareEmail.trim() }));
                    setShareEmail("");
                  }}
                >
                  {t("fm.send")}
                </Button>
              </div>
            </div>

            {/* Share link */}
            <div className="space-y-2">
              <Label>{t("fm.share_link")}</Label>
              {(() => {
                const isRemoteFile = !!(sharingFile?.sourceFileId && sharingFile?.provider);
                const fallbackUrl = `https://dalenda.app/share/${sharingFile?.id}`;
                const linkValue = isRemoteFile
                  ? (isLoadingShare
                      ? t("fm.loading_share_link", { defaultValue: "Génération du lien..." })
                      : (shareUrl ?? t("fm.share_link_unavailable", { defaultValue: "Lien indisponible" })))
                  : fallbackUrl;
                const copyableUrl = isRemoteFile ? shareUrl : fallbackUrl;
                const canCopy = !!copyableUrl && !isLoadingShare;
                return (
                  <div className="flex gap-2">
                    <Input
                      readOnly
                      value={linkValue}
                      className="text-muted-foreground text-sm"
                    />
                    <Button
                      variant="outline"
                      disabled={!canCopy}
                      onClick={() => {
                        if (!copyableUrl) return;
                        const fallback = () => {
                          const el = document.createElement("textarea");
                          el.value = copyableUrl;
                          el.style.cssText = "position:fixed;opacity:0";
                          document.body.appendChild(el);
                          el.select();
                          document.execCommand("copy");
                          document.body.removeChild(el);
                          toast.success(t("fm.link_copied"));
                        };
                        try {
                          navigator.clipboard.writeText(copyableUrl).then(() => toast.success(t("fm.link_copied"))).catch(fallback);
                        } catch {
                          fallback();
                        }
                      }}
                    >
                      {isLoadingShare ? <Loader2 className="size-4 animate-spin" /> : t("fm.copy")}
                    </Button>
                  </div>
                );
              })()}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSharingFile(null)}>{t("fm.close")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── File detail dialog ── */}
      <Dialog open={!!detailFile} onOpenChange={(v) => { if (!v) setDetailFile(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {detailFile && getFileIcon(detailFile.type)}
              <span className="truncate">{detailFile ? truncateName(detailFile.name) : ""}</span>
            </DialogTitle>
          </DialogHeader>
          {detailFile && (() => {
            const size = detailFile.type === "folder" ? getFolderSize(detailFile.id) : detailFile.size;
            return (
              <div className="space-y-3 py-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t("fm.type")}</span>
                  <span className="font-medium capitalize">{detailFile.type}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t("fm.size")}</span>
                  <span className="font-medium">{formatFileSize(size)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t("fm.upload_date")}</span>
                  <span className="font-medium">{format(detailFile.uploadDate, dateFnsDatePattern)}</span>
                </div>
                <div className="flex justify-between items-start text-sm">
                  <span className="text-muted-foreground">{t("fm.source")}</span>
                  <div className="flex flex-wrap gap-1 justify-end">
                    {detailFile.source.split(", ").map((src) => (
                      (() => {
                        const parsed = parseSourceChip(src);
                        return (
                          <Badge key={src} variant="secondary" className={SOURCE_COLORS[parsed.provider] ?? ""}>
                            {parsed.provider}{parsed.accountLabel ? ` · ${parsed.accountLabel}` : ""}
                          </Badge>
                        );
                      })()
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}
          <DialogFooter className="gap-2 sm:gap-0">
            {detailFile && detailFile.type !== "folder" && (
              <Button
                variant="outline"
                disabled={downloadProgress[detailFile.id] !== undefined}
                onClick={() => {
                  const realFile = fileBlobs?.get(detailFile.id);
                  if (realFile) {
                    const url = URL.createObjectURL(realFile);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = detailFile.name;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    toast.success(t("fm.file_downloaded", { file: detailFile.name }));
                  } else if (onDownloadRemote) {
                    void onDownloadRemote(detailFile);
                  } else {
                    toast.info(t("fm.file_demo", { file: detailFile.name }));
                  }
                }}
              >
                {downloadProgress[detailFile.id] !== undefined ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {t("fm.downloading", { defaultValue: "Téléchargement" })} {downloadProgress[detailFile.id]}%
                  </>
                ) : (
                  <>
                    <Download className="size-4" />
                    {t("fm.download")}
                  </>
                )}
              </Button>
            )}
            <Button variant="outline" onClick={() => { setSharingFile(detailFile); setShareEmail(""); setDetailFile(null); }}>
              <Share2 className="size-4" />
              {t("fm.share")}
            </Button>
            <Button onClick={() => setDetailFile(null)}>{t("fm.close")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}


