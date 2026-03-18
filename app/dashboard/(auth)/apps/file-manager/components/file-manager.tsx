"use client";

import { useState } from "react";
import {
  Upload, FolderPlus, Plus, Share2, Download, Trash2,
  FileText, Image, Video, File, ChevronRight, FileSpreadsheet,
  Star, FileArchive
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ── Types ──────────────────────────────────────────────────────────────────────

interface StorageProvider {
  id: string;
  name: string;
  icon: React.ReactNode;
  accentColor: string;
  fileCount: number;
  usedGB: number;
  totalGB: number;
  barColor: string;
}

type FileCategory = "documents" | "images" | "videos" | "autres";

interface FileItem {
  id: string;
  name: string;
  modified: string;
  size: string;
  source: "Local" | "Cloud Jaido" | "Google Drive" | "OneDrive";
  shared?: boolean;
  icon: "doc" | "csv" | "sheet";
  category: FileCategory;
  favorite?: boolean;
}

// ── Mock Data ──────────────────────────────────────────────────────────────────

const PROVIDERS: StorageProvider[] = [
  {
    id: "cloud-jaido",
    name: "Cloud Jaido",
    accentColor: "border-t-indigo-500",
    fileCount: 4820,
    usedGB: 14.6,
    totalGB: 50,
    barColor: "bg-indigo-500",
    icon: (
      <div className="flex size-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-500">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9z" opacity=".3"/>
          <path d="M12 8v8M8 12l4-4 4 4"/>
        </svg>
      </div>
    ),
  },
  {
    id: "google-drive",
    name: "Google Drive",
    accentColor: "border-t-blue-400",
    fileCount: 2340,
    usedGB: 9.2,
    totalGB: 15,
    barColor: "bg-blue-400",
    icon: (
      <div className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="2" y1="12" x2="22" y2="12"/>
          <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
        </svg>
      </div>
    ),
  },
  {
    id: "onedrive",
    name: "OneDrive",
    accentColor: "border-t-sky-400",
    fileCount: 1043,
    usedGB: 3.8,
    totalGB: 5,
    barColor: "bg-sky-400",
    icon: (
      <div className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-500">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M6.5 19a4.5 4.5 0 01-1-8.9A6 6 0 0117.5 12a4 4 0 01-1 7.9"/>
        </svg>
      </div>
    ),
  },
];

const FILES: FileItem[] = [
  { id: "1", name: "Procédure qualité.docx",   modified: "15/02",       size: "1.1 MB", source: "Local",        shared: true, icon: "doc",   category: "documents", favorite: true },
  { id: "2", name: "Export clients.csv",        modified: "10/02",       size: "340 KB", source: "Local",        icon: "csv",   category: "documents" },
  { id: "3", name: "Nouveau feuille de calcul", modified: "24 Fév 2026", size: "0 KB",   source: "Cloud Jaido",  icon: "sheet", category: "documents" },
  { id: "4", name: "Rapport annuel 2025.pdf",   modified: "01/03",       size: "4.2 MB", source: "Google Drive", icon: "doc",   category: "documents", favorite: true },
  { id: "5", name: "Photos réunion.zip",        modified: "22/02",       size: "38 MB",  source: "Cloud Jaido",  icon: "sheet", category: "images" },
  { id: "6", name: "Contrat prestataire.pdf",   modified: "05/03",       size: "820 KB", source: "OneDrive",     icon: "doc",   category: "documents", favorite: true },
];

function FileIcon({ type }: { type: FileItem["icon"] }) {
  if (type === "csv")
    return (
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-green-50">
        <FileText className="size-4 text-green-600" />
      </div>
    );
  if (type === "sheet")
    return (
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-emerald-50">
        <FileSpreadsheet className="size-4 text-emerald-600" />
      </div>
    );
  return (
    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-blue-50">
      <FileText className="size-4 text-blue-600" />
    </div>
  );
}

const SOURCE_STYLE: Record<FileItem["source"], string> = {
  "Local":        "bg-gray-100 text-gray-600",
  "Cloud Jaido":  "bg-indigo-50 text-indigo-600 font-medium",
  "Google Drive": "bg-blue-50 text-blue-600 font-medium",
  "OneDrive":     "bg-sky-50 text-sky-600 font-medium",
};

type FilterKey = "all" | "favorites" | FileCategory;

const SIDEBAR_FILTERS: { key: FilterKey; label: string; icon: typeof Star; iconColor: string; activeColor: string }[] = [
  { key: "favorites",  label: "Favoris",   icon: Star,        iconColor: "text-yellow-500", activeColor: "bg-yellow-50 border-yellow-200" },
  { key: "documents",  label: "Documents", icon: FileText,    iconColor: "text-blue-500",   activeColor: "bg-blue-50 border-blue-200" },
  { key: "images",     label: "Images",    icon: Image,       iconColor: "text-green-500",  activeColor: "bg-green-50 border-green-200" },
  { key: "videos",     label: "Vidéos",    icon: Video,       iconColor: "text-red-500",    activeColor: "bg-red-50 border-red-200" },
  { key: "autres",     label: "Autres",    icon: FileArchive, iconColor: "text-gray-500",   activeColor: "bg-gray-50 border-gray-300" },
];

const TOTAL_FILES = PROVIDERS.reduce((s, p) => s + p.fileCount, 0);
const TOTAL_GB    = PROVIDERS.reduce((s, p) => s + p.usedGB, 0);
 
// ── Component ──────────────────────────────────────────────────────────────────

export function FileManager() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const [files, setFiles] = useState(FILES);

  const filteredFiles = activeFilter === "all"
    ? files
    : activeFilter === "favorites"
      ? files.filter((f) => f.favorite)
      : files.filter((f) => f.category === activeFilter);

  const toggleFavorite = (id: string) => {
    setFiles((prev) => prev.map((f) => f.id === id ? { ...f, favorite: !f.favorite } : f));
  };

  return (
    <div className="flex h-[calc(100vh-var(--header-height)-3rem)] flex-col gap-4 overflow-hidden">

      {/* ── Breadcrumb + Actions ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <nav className="flex items-center gap-1.5 text-sm">
          <span className="font-semibold text-foreground">Mon espace</span>
          <ChevronRight className="size-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">Fichiers</span>
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5 text-sm">
            <Upload className="size-3.5" /> Importer
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5 text-sm">
            <FolderPlus className="size-3.5" /> Dossier
          </Button>
          <Button size="sm" className="gap-1.5 text-sm bg-indigo-600 hover:bg-indigo-700">
            <Plus className="size-3.5" /> Ajouter
          </Button>
        </div>
      </div>

      {/* ── Storage Cards ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {PROVIDERS.map((p) => {
          const pct  = Math.round((p.usedGB / p.totalGB) * 100);
          const free = +(p.totalGB - p.usedGB).toFixed(1);
          return (
            <div
              key={p.id}
              className={cn("rounded-xl border border-t-4 bg-card px-5 py-4 space-y-3 shadow-sm", p.accentColor)}
            >
              <div className="flex items-center gap-3">
                {p.icon}
                <div>
                  <p className="font-bold text-sm">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.fileCount.toLocaleString("fr-FR")} fichiers
                  </p>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Espace utilisé</span>
                  <span className="font-semibold">{p.usedGB} / {p.totalGB} GB</span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div className={cn("h-full rounded-full", p.barColor)} style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-green-600 font-medium">● {free} GB libres</span>
                  <span className="text-muted-foreground">{100 - pct}% disponible</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Main Area ────────────────────────────────────────────────────── */}
      <div className="flex min-h-0 flex-1 gap-4">

        {/* File Table */}
        <div className="flex min-h-0 flex-1 flex-col rounded-xl border bg-card shadow-sm overflow-hidden">
          {/* Column headers */}
          <div className="grid grid-cols-[1fr_110px_90px_130px_130px] border-b px-5 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            <span>Nom</span>
            <span className="text-center">Modifié</span>
            <span className="text-right">Taille</span>
            <span className="text-center">Source</span>
            <span className="text-center">Actions</span>
          </div>

          {/* Rows */}
          <div className="flex-1 overflow-y-auto divide-y">
            {filteredFiles.map((file) => (
              <div
                key={file.id}
                className="grid grid-cols-[1fr_110px_90px_130px_130px] items-center px-5 py-3 hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileIcon type={file.icon} />
                  <span className="truncate text-sm font-medium">{file.name}</span>
                  {file.shared && (
                    <Share2 className="size-3 shrink-0 text-muted-foreground" />
                  )}
                </div>
                <span className="text-center text-xs text-muted-foreground">{file.modified}</span>
                <span className="text-right text-xs text-muted-foreground">{file.size}</span>
                <div className="flex justify-center">
                  <span className={cn("rounded-full px-3 py-0.5 text-xs", SOURCE_STYLE[file.source])}>
                    {file.source}
                  </span>
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  <button
                    onClick={() => toggleFavorite(file.id)}
                    className="rounded p-1 hover:bg-muted transition-colors"
                    title={file.favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                  >
                    <Star className={cn("size-3.5", file.favorite ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground hover:text-yellow-400")} />
                  </button>
                  <button className="rounded p-1 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                    <Share2 className="size-3.5" />
                  </button>
                  <button className="rounded p-1 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                    <Download className="size-3.5" />
                  </button>
                  <button className="rounded p-1 hover:bg-muted text-muted-foreground hover:text-red-500 transition-colors">
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Sidebar */}
        {sidebarOpen ? (
          <div className="w-56 shrink-0 rounded-xl border bg-card shadow-sm flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 pt-3 pb-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Filtrer par
              </p>
              <button
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <ChevronRight className="size-3" /> Réduire
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-4 pt-2 space-y-1.5">
              {/* "Tous" filter */}
              <button
                onClick={() => setActiveFilter("all")}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                  activeFilter === "all"
                    ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                    : "border-transparent hover:bg-muted"
                )}
              >
                <File className="size-4 text-indigo-500" />
                <span>Tous les fichiers</span>
                <span className="ml-auto text-xs text-muted-foreground">{files.length}</span>
              </button>

              {/* Category filters */}
              {SIDEBAR_FILTERS.map((filter) => {
                const Icon = filter.icon;
                const count = filter.key === "favorites"
                  ? files.filter((f) => f.favorite).length
                  : files.filter((f) => f.category === filter.key).length;
                return (
                  <button
                    key={filter.key}
                    onClick={() => setActiveFilter(filter.key)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                      activeFilter === filter.key
                        ? filter.activeColor
                        : "border-transparent hover:bg-muted"
                    )}
                  >
                    <Icon className={cn("size-4", filter.iconColor, filter.key === "favorites" && activeFilter === "favorites" && "fill-yellow-400")} />
                    <span>{filter.label}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Total */}
            <div className="border-t px-4 py-4 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Total</p>
              <p className="text-3xl font-black">{TOTAL_FILES.toLocaleString("fr-FR")}</p>
              <p className="text-xs text-muted-foreground">
                fichiers · {TOTAL_GB.toFixed(1)} GB utilisés
              </p>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setSidebarOpen(true)}
            className="flex items-center gap-1 self-start rounded-lg border bg-card px-3 py-2 text-xs text-muted-foreground hover:text-foreground shadow-sm transition-colors"
          >
            <ChevronRight className="size-3.5 rotate-180" /> Filtres
          </button>
        )}

      </div>
    </div>
  );
}
