"use client";

import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Upload, Cloud, HardDrive, PanelRightClose, PanelRightOpen } from "lucide-react";
import { toast } from "sonner";
import {
  ImportDialog,
  NewFolderDialog,
  TableRecentFiles,
  SummaryCards,
  StorageStatusCard,
  FolderListCards,
} from "@/app/dashboard/(auth)/file-manager/components";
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface FileEntry { id: number; name: string; type: string; size: number; uploadDate: Date; source: string; }

const UPLOAD_SOURCES = [
  { id: "Cloud Jaido",  name: "Cloud Jaido",  icon: <Cloud className="size-4 text-blue-500" /> },
  { id: "Google Drive", name: "Google Drive",  icon: <HardDrive className="size-4 text-green-500" /> },
  { id: "OneDrive",     name: "OneDrive",      icon: <Cloud className="size-4 text-sky-500" /> },
  { id: "Local",        name: "Local",         icon: <HardDrive className="size-4 text-gray-500" /> },
];

export function FileManagerView() {
  const { t } = useTranslation();
  const [importedFiles, setImportedFiles] = useState<FileEntry[]>([]);
  const [tableEntries, setTableEntries]   = useState<FileEntry[]>([]);
  const [sourceFilter, setSourceFilter]   = useState<string | null>(null);
  const [typeFilter, setTypeFilter]       = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds]     = useState<Set<number>>(new Set());
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sidebarOpen, setSidebarOpen]     = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const toggleFavorite = (id: number) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ── Upload state ──
  const [pendingFiles, setPendingFiles]    = useState<{ name: string; type: string; size: number; file: File }[] | null>(null);
  const [uploadSources, setUploadSources]  = useState<Set<string>>(new Set(["Local"]));
  const fileInputRef                       = useRef<HTMLInputElement>(null);
  const fileBlobsRef                       = useRef<Map<number, File>>(new Map());
  const nextIdRef                          = useRef(Date.now());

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
    setPendingFiles(picked.map((f) => ({ name: f.name, type: guessType(f.name), size: f.size, file: f })));
    setUploadSources(new Set(["Local"]));
    e.target.value = "";
  };

  const confirmUpload = () => {
    if (!pendingFiles || uploadSources.size === 0) return;
    const source = [...uploadSources].join(", ");
    const newEntries: FileEntry[] = pendingFiles.map((f) => {
      const id = nextIdRef.current++;
      fileBlobsRef.current.set(id, f.file);
      return { id, name: f.name, type: f.type, size: f.size, uploadDate: new Date(), source };
    });
    setImportedFiles((prev) => [...newEntries, ...prev]);
    toast.success(t("fm.files_imported", { count: newEntries.length, source }));
    setPendingFiles(null);
  };

  // ── Folder / delete handlers ──
  const handleFoldersCreated = (entries: { name: string; source: string }[]) => {
    if (entries.length === 0) return;
    setImportedFiles((prev) => [{
      id: nextIdRef.current++,
      name: entries[0].name,
      type: "folder",
      size: 0,
      uploadDate: new Date(),
      source: entries.map((e) => e.source).join(", "),
    }, ...prev]);
  };

  const handleFileDeleted = (file: FileEntry) => {
    setImportedFiles((prev) => prev.filter((f) => f.id !== file.id));
  };

  const handleFilesImported = (files: { name: string; type: string; size: number; source: string }[]) => {
    const newEntries: FileEntry[] = files.map((f) => ({
      id: nextIdRef.current++,
      name: f.name,
      type: f.type,
      size: f.size,
      uploadDate: new Date(),
      source: f.source,
    }));
    setImportedFiles((prev) => [...newEntries, ...prev]);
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

  const totalUsedBytes = useMemo(() => {
    return tableEntries.reduce((sum, f) => sum + f.size, 0);
  }, [tableEntries]);

  const sourceUsedBytes = useMemo(() => {
    const bySource: Record<string, number> = {};
    for (const f of tableEntries) {
      for (const src of f.source.split(", ")) {
        bySource[src] = (bySource[src] ?? 0) + f.size;
      }
    }
    return bySource;
  }, [tableEntries]);

  const TOTAL_STORAGE = 3 * 1024 * 1024 * 1024; // 3 GB

  return (
    <div className="space-y-4">
      <div className="flex flex-row items-center justify-between">
        <h1 className="text-lg font-bold tracking-tight sm:text-xl lg:text-2xl">{t("fm.title")}</h1>
        <div className="flex items-center gap-2">
          <ImportDialog onFilesImported={handleFilesImported} />
          <NewFolderDialog onFolderCreated={handleFoldersCreated} />
          <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFilePicked} />
          <Button onClick={() => fileInputRef.current?.click()}>
            <Upload className="size-4" />
            <span className="hidden sm:inline">{t("fm.upload")}</span>
          </Button>
          {/* Desktop toggle */}
          <Button
            variant="outline"
            size="icon"
            className="hidden lg:inline-flex"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? t("fm.hide_panel") : t("fm.show_panel")}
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
          >
            <PanelRightOpen className="size-4" />
          </Button>
        </div>
      </div>
      <SummaryCards selectedSource={sourceFilter} onSourceSelect={setSourceFilter} sourceUsedBytes={sourceUsedBytes} totalUsedBytes={totalUsedBytes} tableEntries={tableEntries} />

      <div className="flex gap-4">
        {/* Main table area */}
        <div className={`min-w-0 transition-all duration-300 ${sidebarOpen ? "lg:flex-1" : "w-full"} w-full`}>
          <TableRecentFiles
            extra={importedFiles}
            fileBlobs={fileBlobsRef.current}
            onFileDeleted={handleFileDeleted}
            onEntriesChange={setTableEntries}
            sourceFilter={sourceFilter}
            typeFilter={typeFilter}
            onClearFilter={() => { setSourceFilter(null); setTypeFilter(null); setFavoritesOnly(false); }}
            favoriteIds={favoriteIds}
            onToggleFavorite={toggleFavorite}
            favoritesOnly={favoritesOnly}
          />
        </div>

        {/* Desktop: Collapsible right sidebar */}
        <div
          className={`hidden lg:block shrink-0 transition-[width,opacity] duration-300 ease-in-out ${
            sidebarOpen ? "w-64 opacity-100" : "w-0 opacity-0 overflow-hidden"
          }`}
        >
          <div className="border-border min-w-64 rounded-xl border bg-card p-3 space-y-3">
            <h3 className="text-sm font-semibold px-3">{t("fm.folders")}</h3>
            <FolderListCards
              typeCounts={typeCounts}
              selectedType={typeFilter}
              onTypeSelect={(key) => { setTypeFilter(key); setFavoritesOnly(false); }}
              favoriteIds={favoriteIds}
              tableEntries={tableEntries}
              favoritesOnly={favoritesOnly}
              onFavoritesOnlyChange={(v: boolean) => { setFavoritesOnly(v); if (v && !typeFilter) setTypeFilter(null); }}
            />
            <div className="border-border border-t pt-3">
              <h3 className="text-sm font-semibold px-3 mb-2">{t("fm.storage")}</h3>
              <StorageStatusCard usedBytes={totalUsedBytes} totalBytes={TOTAL_STORAGE} sourceUsedBytes={sourceUsedBytes} />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: Sheet sidebar */}
      <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
        <SheetContent side="right" className="w-[280px] p-4">
          <SheetHeader>
            <SheetTitle>{t("fm.folders")}</SheetTitle>
          </SheetHeader>
          <div className="space-y-3 mt-4">
            <FolderListCards
              typeCounts={typeCounts}
              selectedType={typeFilter}
              onTypeSelect={(key) => { setTypeFilter(key); setFavoritesOnly(false); setMobileSheetOpen(false); }}
              favoriteIds={favoriteIds}
              tableEntries={tableEntries}
              favoritesOnly={favoritesOnly}
              onFavoritesOnlyChange={(v: boolean) => { setFavoritesOnly(v); if (v && !typeFilter) setTypeFilter(null); }}
            />
            <div className="border-border border-t pt-3">
              <h3 className="text-sm font-semibold px-3 mb-2">{t("fm.storage")}</h3>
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
          <div className="space-y-2 py-1">
            <Label>{t("fm.destination")}</Label>
            <div className="grid grid-cols-2 gap-2">
              {UPLOAD_SOURCES.map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => toggleUploadSource(src.id)}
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
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setPendingFiles(null)}>{t("fm.cancel")}</Button>
            <Button onClick={confirmUpload}>{t("fm.import")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
