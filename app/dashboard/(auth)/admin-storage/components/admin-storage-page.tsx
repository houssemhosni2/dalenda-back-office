"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  HardDriveIcon,
  SearchIcon,
  XIcon,
  Trash2Icon,
  DownloadIcon,
  AlertTriangleIcon,
  TrendingUpIcon,
  FileIcon,
  FileTextIcon,
  FileImageIcon,
  FileVideoIcon,
  FileArchiveIcon,
  FileMusicIcon,
  FolderIcon,
  UsersIcon,
  BarChart3Icon,
  ShieldCheckIcon,
  RefreshCwIcon,
  EyeIcon,
  InfoIcon,
  ClockIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ZapIcon,
  CheckIcon,
  SparklesIcon,
  FilterIcon,
  CrownIcon,
  CircleCheckIcon,
  DatabaseIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

type FileType = "image" | "video" | "document" | "archive" | "audio" | "other";

interface StorageFile {
  id: string;
  name: string;
  type: FileType;
  size: string;
  sizeBytes: number;
  owner: string;
  ownerInitials: string;
  ownerColor: string;
  workspace: string;
  uploadedAt: string;
  lastAccessed: string;
  isOrphan: boolean;
  isLarge: boolean;
  isDuplicate: boolean;
}

interface UserStorage {
  id: string;
  name: string;
  email: string;
  initials: string;
  color: string;
  plan: string;
  planColor: string;
  used: number; // Mo
  quota: number; // Mo
  files: number;
  verified: boolean;
  lastUpload: string;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const fileTypeConfig: Record<FileType, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  image: { label: "Image", icon: FileImageIcon, color: "text-pink-500", bg: "bg-pink-50 dark:bg-pink-900/20" },
  video: { label: "Vidéo", icon: FileVideoIcon, color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-900/20" },
  document: { label: "Document", icon: FileTextIcon, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-900/20" },
  archive: { label: "Archive", icon: FileArchiveIcon, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-900/20" },
  audio: { label: "Audio", icon: FileMusicIcon, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
  other: { label: "Autre", icon: FileIcon, color: "text-slate-500", bg: "bg-slate-50 dark:bg-slate-800" },
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const initialFiles: StorageFile[] = [
  { id: "F001", name: "rapport-q4-2025.pdf", type: "document", size: "2.3 Mo", sizeBytes: 2300000, owner: "Toby Belhome", ownerInitials: "TB", ownerColor: "bg-violet-500", workspace: "Espace principal", uploadedAt: "Aujourd'hui, 14h32", lastAccessed: "Aujourd'hui", isOrphan: false, isLarge: false, isDuplicate: false },
  { id: "F002", name: "hero-banner-v3.png", type: "image", size: "4.8 Mo", sizeBytes: 4800000, owner: "Sofia Martin", ownerInitials: "SM", ownerColor: "bg-rose-500", workspace: "Marketing", uploadedAt: "Hier, 10h15", lastAccessed: "Hier", isOrphan: false, isLarge: false, isDuplicate: false },
  { id: "F003", name: "product-demo.mp4", type: "video", size: "156 Mo", sizeBytes: 156000000, owner: "Mattias Renard", ownerInitials: "MR", ownerColor: "bg-indigo-500", workspace: "Espace principal", uploadedAt: "Il y a 3 jours", lastAccessed: "Hier", isOrphan: false, isLarge: true, isDuplicate: false },
  { id: "F004", name: "backup-db-20260315.zip", type: "archive", size: "2.4 Go", sizeBytes: 2400000000, owner: "Toby Belhome", ownerInitials: "TB", ownerColor: "bg-violet-500", workspace: "Système", uploadedAt: "15/03/2026", lastAccessed: "15/03/2026", isOrphan: false, isLarge: true, isDuplicate: false },
  { id: "F005", name: "meeting-notes.docx", type: "document", size: "340 Ko", sizeBytes: 340000, owner: "Karim Benzaoui", ownerInitials: "KB", ownerColor: "bg-emerald-500", workspace: "Espace principal", uploadedAt: "Il y a 5 jours", lastAccessed: "Il y a 2 jours", isOrphan: false, isLarge: false, isDuplicate: false },
  { id: "F006", name: "logo-jaido.svg", type: "image", size: "12 Ko", sizeBytes: 12000, owner: "Sofia Martin", ownerInitials: "SM", ownerColor: "bg-rose-500", workspace: "Marketing", uploadedAt: "Il y a 2 sem.", lastAccessed: "Hier", isOrphan: false, isLarge: false, isDuplicate: true },
  { id: "F007", name: "logo-jaido (1).svg", type: "image", size: "12 Ko", sizeBytes: 12000, owner: "Sofia Martin", ownerInitials: "SM", ownerColor: "bg-rose-500", workspace: "Marketing", uploadedAt: "Il y a 1 sem.", lastAccessed: "Il y a 3 jours", isOrphan: false, isLarge: false, isDuplicate: true },
  { id: "F008", name: "onboarding-video.mp4", type: "video", size: "89 Mo", sizeBytes: 89000000, owner: "Nadia Boukhris", ownerInitials: "NB", ownerColor: "bg-teal-500", workspace: "Formation", uploadedAt: "Il y a 1 mois", lastAccessed: "Il y a 1 mois", isOrphan: true, isLarge: true, isDuplicate: false },
  { id: "F009", name: "podcast-ep12.mp3", type: "audio", size: "45 Mo", sizeBytes: 45000000, owner: "Karim Benzaoui", ownerInitials: "KB", ownerColor: "bg-emerald-500", workspace: "Espace principal", uploadedAt: "Il y a 2 sem.", lastAccessed: "Il y a 1 sem.", isOrphan: false, isLarge: false, isDuplicate: false },
  { id: "F010", name: "temp_export_2024.csv", type: "document", size: "18 Mo", sizeBytes: 18000000, owner: "Mattias Renard", ownerInitials: "MR", ownerColor: "bg-indigo-500", workspace: "Analytics", uploadedAt: "Il y a 3 mois", lastAccessed: "Il y a 3 mois", isOrphan: true, isLarge: false, isDuplicate: false },
  { id: "F011", name: "design-system-v2.fig", type: "other", size: "34 Mo", sizeBytes: 34000000, owner: "Sofia Martin", ownerInitials: "SM", ownerColor: "bg-rose-500", workspace: "Marketing", uploadedAt: "Il y a 1 sem.", lastAccessed: "Aujourd'hui", isOrphan: false, isLarge: false, isDuplicate: false },
  { id: "F012", name: "training-data.json", type: "document", size: "67 Mo", sizeBytes: 67000000, owner: "Toby Belhome", ownerInitials: "TB", ownerColor: "bg-violet-500", workspace: "AI", uploadedAt: "Il y a 2 sem.", lastAccessed: "Hier", isOrphan: false, isLarge: true, isDuplicate: false },
];

const userStorageData: UserStorage[] = [
  { id: "USR-001", name: "Toby Belhome", email: "hello@tobybelhome.com", initials: "TB", color: "bg-violet-500", plan: "Enterprise", planColor: "text-amber-600", used: 4300, quota: 102400, files: 47, verified: true, lastUpload: "Aujourd'hui" },
  { id: "USR-002", name: "Sofia Martin", email: "sofia.martin@gmail.com", initials: "SM", color: "bg-rose-500", plan: "Pro", planColor: "text-violet-600", used: 2870, quota: 25600, files: 89, verified: true, lastUpload: "Hier" },
  { id: "USR-003", name: "Karim Benzaoui", email: "karim.benz@outlook.com", initials: "KB", color: "bg-emerald-500", plan: "Pro", planColor: "text-violet-600", used: 1230, quota: 25600, files: 34, verified: false, lastUpload: "Il y a 2 jours" },
  { id: "USR-006", name: "Mattias Renard", email: "mattias.r@proton.me", initials: "MR", color: "bg-indigo-500", plan: "Enterprise", planColor: "text-amber-600", used: 8900, quota: 102400, files: 123, verified: true, lastUpload: "Il y a 3 jours" },
  { id: "USR-005", name: "Nadia Boukhris", email: "nadia.b@gmail.com", initials: "NB", color: "bg-teal-500", plan: "Pro", planColor: "text-violet-600", used: 3150, quota: 25600, files: 56, verified: true, lastUpload: "Il y a 1 mois" },
  { id: "USR-004", name: "Lisa Kowalski", email: "lisa.k@hotmail.com", initials: "LK", color: "bg-pink-500", plan: "Starter", planColor: "text-blue-600", used: 480, quota: 5120, files: 12, verified: false, lastUpload: "Il y a 5 jours" },
  { id: "USR-008", name: "Amira Salah", email: "amira.s@yahoo.com", initials: "AS", color: "bg-amber-500", plan: "Starter", planColor: "text-blue-600", used: 50, quota: 5120, files: 2, verified: false, lastUpload: "Il y a 45 jours" },
  { id: "USR-007", name: "Hugo Petit", email: "hugo.petit@free.fr", initials: "HP", color: "bg-cyan-500", plan: "Free", planColor: "text-slate-600", used: 95, quota: 512, files: 3, verified: false, lastUpload: "Il y a 30 jours" },
];

// ─── Tabs ─────────────────────────────────────────────────────────────────────

const tabs = [
  { id: "overview", label: "Vue d'ensemble", icon: BarChart3Icon },
  { id: "files", label: "Fichiers", icon: FileIcon, badge: "12" },
  { id: "users", label: "Par utilisateur", icon: UsersIcon },
  { id: "cleanup", label: "Nettoyage", icon: RefreshCwIcon },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatSize(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} Go`;
  return `${mb} Mo`;
}

function usagePercent(used: number, quota: number): number {
  return Math.round((used / quota) * 100);
}

function usageColor(pct: number): string {
  if (pct >= 90) return "bg-red-500";
  if (pct >= 70) return "bg-amber-500";
  return "bg-green-500";
}

function usageTextColor(pct: number): string {
  if (pct >= 90) return "text-red-500";
  if (pct >= 70) return "text-amber-500";
  return "text-green-500";
}

// ─── KPI Cards ────────────────────────────────────────────────────────────────

function KpiCards({ files, users }: { files: StorageFile[]; users: UserStorage[] }) {
  const totalUsed = users.reduce((s, u) => s + u.used, 0);
  const totalQuota = users.reduce((s, u) => s + u.quota, 0);
  const totalFiles = files.length;
  const orphans = files.filter(f => f.isOrphan).length;
  const duplicates = files.filter(f => f.isDuplicate).length;
  const pct = usagePercent(totalUsed, totalQuota);

  const kpis = [
    { label: "STOCKAGE UTILISÉ", value: formatSize(totalUsed), sub: `sur ${formatSize(totalQuota)} total (${pct}%)`, icon: HardDriveIcon, iconColor: "text-blue-500", iconBg: "bg-blue-50 dark:bg-blue-900/20" },
    { label: "FICHIERS TOTAUX", value: totalFiles, sub: `${users.reduce((s, u) => s + u.files, 0)} fichiers globaux`, icon: FileIcon, iconColor: "text-violet-500", iconBg: "bg-violet-50 dark:bg-violet-900/20" },
    { label: "FICHIERS ORPHELINS", value: orphans, sub: orphans > 0 ? "À nettoyer" : "Tout est propre", icon: AlertTriangleIcon, iconColor: orphans > 0 ? "text-amber-500" : "text-green-500", iconBg: orphans > 0 ? "bg-amber-50 dark:bg-amber-900/20" : "bg-green-50 dark:bg-green-900/20" },
    { label: "DOUBLONS DÉTECTÉS", value: duplicates, sub: duplicates > 0 ? `~${(duplicates * 12 / 1000).toFixed(1)} Mo récupérables` : "Aucun doublon", icon: SparklesIcon, iconColor: duplicates > 0 ? "text-orange-500" : "text-green-500", iconBg: duplicates > 0 ? "bg-orange-50 dark:bg-orange-900/20" : "bg-green-50 dark:bg-green-900/20" },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi, i) => (
        <motion.div key={kpi.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
          <Card className="border-border/50">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-muted-foreground">{kpi.label}</p>
                  <p className="mt-1 text-3xl font-bold tracking-tight">{kpi.value}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${kpi.iconBg}`}>
                  <kpi.icon className={`h-5 w-5 ${kpi.iconColor}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab({ files, users }: { files: StorageFile[]; users: UserStorage[] }) {
  const typeBreakdown = Object.entries(fileTypeConfig).map(([key, cfg]) => {
    const typeFiles = files.filter(f => f.type === key);
    const totalBytes = typeFiles.reduce((s, f) => s + f.sizeBytes, 0);
    return { key, ...cfg, count: typeFiles.length, totalBytes, sizeFmt: totalBytes > 1e9 ? `${(totalBytes / 1e9).toFixed(1)} Go` : `${(totalBytes / 1e6).toFixed(0)} Mo` };
  }).filter(t => t.count > 0).sort((a, b) => b.totalBytes - a.totalBytes);

  const totalBytes = files.reduce((s, f) => s + f.sizeBytes, 0);

  return (
    <div className="space-y-6">
      {/* Global storage bar */}
      <Card className="border-border/50">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Répartition du stockage par type</h3>
            <span className="text-xs text-muted-foreground">{totalBytes > 1e9 ? `${(totalBytes / 1e9).toFixed(1)} Go` : `${(totalBytes / 1e6).toFixed(0)} Mo`} total</span>
          </div>
          {/* Stacked bar */}
          <div className="h-6 w-full rounded-full overflow-hidden flex bg-muted">
            {typeBreakdown.map(t => {
              const pct = (t.totalBytes / totalBytes) * 100;
              if (pct < 1) return null;
              return (
                <div key={t.key} className={`h-full ${t.bg} border-r border-background/50 relative group cursor-pointer transition-all hover:opacity-80`} style={{ width: `${pct}%` }} title={`${t.label}: ${t.sizeFmt} (${pct.toFixed(0)}%)`}>
                  {pct > 8 && <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold">{pct.toFixed(0)}%</span>}
                </div>
              );
            })}
          </div>
          {/* Legend */}
          <div className="flex flex-wrap gap-4 mt-3">
            {typeBreakdown.map(t => {
              const Icon = t.icon;
              return (
                <div key={t.key} className="flex items-center gap-1.5">
                  <Icon className={`h-3.5 w-3.5 ${t.color}`} />
                  <span className="text-xs">{t.label}</span>
                  <span className="text-[10px] text-muted-foreground">({t.count}) {t.sizeFmt}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Top users by storage */}
        <div className="lg:col-span-7">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold mb-4">Top utilisateurs par stockage</h3>
              <div className="space-y-3">
                {users.sort((a, b) => b.used - a.used).slice(0, 6).map((user, i) => {
                  const pct = usagePercent(user.used, user.quota);
                  return (
                    <motion.div key={user.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-4">#{i + 1}</span>
                      <div className={`h-8 w-8 rounded-full ${user.color} flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0`}>{user.initials}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium truncate">{user.name}</span>
                          <span className={`text-xs font-bold ${usageTextColor(pct)}`}>{formatSize(user.used)} / {formatSize(user.quota)}</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-muted mt-1 overflow-hidden">
                          <div className={`h-full rounded-full transition-all ${usageColor(pct)}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <span className={`text-xs font-bold w-10 text-right ${usageTextColor(pct)}`}>{pct}%</span>
                    </motion.div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick insights */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="border-border/50">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold mb-3">Alertes stockage</h3>
              <div className="space-y-2">
                {users.filter(u => usagePercent(u.used, u.quota) > 70).sort((a, b) => usagePercent(b.used, b.quota) - usagePercent(a.used, a.quota)).map(u => {
                  const pct = usagePercent(u.used, u.quota);
                  return (
                    <div key={u.id} className={`flex items-center gap-2 rounded-lg p-2.5 ${pct >= 90 ? "bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50" : "bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/50"}`}>
                      <AlertTriangleIcon className={`h-3.5 w-3.5 flex-shrink-0 ${pct >= 90 ? "text-red-500" : "text-amber-500"}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{u.name}</p>
                        <p className={`text-[10px] ${pct >= 90 ? "text-red-500" : "text-amber-500"}`}>{pct}% utilisé — {formatSize(u.quota - u.used)} restant</p>
                      </div>
                    </div>
                  );
                })}
                {users.filter(u => usagePercent(u.used, u.quota) > 70).length === 0 && (
                  <div className="flex items-center gap-2 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-900/50 p-3">
                    <CircleCheckIcon className="h-4 w-4 text-green-500" />
                    <p className="text-xs text-green-600 dark:text-green-400">Aucune alerte — tous les quotas sont OK</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold mb-3">Fichiers les plus volumineux</h3>
              <div className="space-y-2">
                {files.sort((a, b) => b.sizeBytes - a.sizeBytes).slice(0, 5).map((f, i) => {
                  const cfg = fileTypeConfig[f.type];
                  const Icon = cfg.icon;
                  return (
                    <div key={f.id} className="flex items-center gap-2">
                      <Icon className={`h-3.5 w-3.5 ${cfg.color} flex-shrink-0`} />
                      <span className="text-xs truncate flex-1">{f.name}</span>
                      <span className="text-xs font-bold text-muted-foreground">{f.size}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─── Files Tab ────────────────────────────────────────────────────────────────

function FilesTab({ files, onDelete }: { files: StorageFile[]; onDelete: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterFlag, setFilterFlag] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "size" | "date">("date");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    let list = [...files];
    if (search) { const q = search.toLowerCase(); list = list.filter(f => f.name.toLowerCase().includes(q) || f.owner.toLowerCase().includes(q)); }
    if (filterType !== "all") list = list.filter(f => f.type === filterType);
    if (filterFlag === "orphan") list = list.filter(f => f.isOrphan);
    if (filterFlag === "large") list = list.filter(f => f.isLarge);
    if (filterFlag === "duplicate") list = list.filter(f => f.isDuplicate);
    if (sortBy === "size") list.sort((a, b) => b.sizeBytes - a.sizeBytes);
    else if (sortBy === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [files, search, filterType, filterFlag, sortBy]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher fichier ou propriétaire..." className="pl-9" />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les types</SelectItem>
            {Object.entries(fileTypeConfig).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterFlag} onValueChange={setFilterFlag}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous</SelectItem>
            <SelectItem value="orphan">Orphelins</SelectItem>
            <SelectItem value="large">Volumineux</SelectItem>
            <SelectItem value="duplicate">Doublons</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={v => setSortBy(v as typeof sortBy)}>
          <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="date">Plus récent</SelectItem>
            <SelectItem value="size">Plus lourd</SelectItem>
            <SelectItem value="name">Nom A-Z</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">{filtered.length} fichier(s)</span>
      </div>

      {/* Bulk actions */}
      <AnimatePresence>
        {selectedIds.size > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
              <span className="text-sm font-medium">{selectedIds.size} sélectionné(s)</span>
              <Button size="sm" variant="outline" className="gap-1 h-7 text-xs text-red-500" onClick={() => { selectedIds.forEach(id => onDelete(id)); setSelectedIds(new Set()); }}>
                <Trash2Icon className="h-3 w-3" /> Supprimer
              </Button>
              <Button size="sm" variant="ghost" className="ml-auto h-7 text-xs" onClick={() => setSelectedIds(new Set())}>Désélectionner</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* File list */}
      <Card className="border-border/50 overflow-hidden">
        <div className="divide-y">
          {filtered.map((file, i) => {
            const cfg = fileTypeConfig[file.type];
            const Icon = cfg.icon;
            const isSelected = selectedIds.has(file.id);
            return (
              <motion.div
                key={file.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }}
                className={`flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors ${isSelected ? "bg-primary/5" : ""}`}
              >
                <input type="checkbox" className="rounded" checked={isSelected} onChange={() => setSelectedIds(prev => { const next = new Set(prev); next.has(file.id) ? next.delete(file.id) : next.add(file.id); return next; })} />
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg flex-shrink-0 ${cfg.bg}`}>
                  <Icon className={`h-4 w-4 ${cfg.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate">{file.name}</p>
                    {file.isOrphan && <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-[9px] h-4">Orphelin</Badge>}
                    {file.isLarge && <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-[9px] h-4">Volumineux</Badge>}
                    {file.isDuplicate && <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 text-[9px] h-4">Doublon</Badge>}
                  </div>
                  <p className="text-[10px] text-muted-foreground">{file.workspace} • {file.uploadedAt}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className={`h-6 w-6 rounded-full ${file.ownerColor} flex items-center justify-center text-[8px] font-bold text-white`} title={file.owner}>{file.ownerInitials}</div>
                  <span className="text-xs font-medium w-16 text-right">{file.size}</span>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 opacity-0 group-hover:opacity-100" onClick={() => onDelete(file.id)}><Trash2Icon className="h-3 w-3" /></Button>
                </div>
              </motion.div>
            );
          })}
        </div>
        {filtered.length === 0 && (
          <div className="py-16 text-center">
            <FileIcon className="mx-auto h-10 w-10 text-muted-foreground/30" />
            <p className="mt-2 text-sm text-muted-foreground">Aucun fichier trouvé</p>
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── Users Storage Tab ────────────────────────────────────────────────────────

function UsersStorageTab({ users }: { users: UserStorage[] }) {
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    if (!search) return users;
    const q = search.toLowerCase();
    return users.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, search]);

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un utilisateur..." className="pl-9" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.sort((a, b) => b.used - a.used).map((user, i) => {
          const pct = usagePercent(user.used, user.quota);
          return (
            <motion.div key={user.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className={`border-border/50 transition-all hover:shadow-md ${pct >= 90 ? "border-l-4 border-l-red-500" : pct >= 70 ? "border-l-4 border-l-amber-500" : ""}`}>
                <CardContent className="p-5">
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="relative">
                      <div className={`h-10 w-10 rounded-full ${user.color} flex items-center justify-center text-xs font-bold text-white`}>{user.initials}</div>
                      {user.verified && <div className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-background flex items-center justify-center"><ShieldCheckIcon className="h-3 w-3 text-blue-500" /></div>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{user.name}</p>
                      <p className={`text-[10px] font-medium ${user.planColor}`}>{user.plan}</p>
                    </div>
                  </div>

                  {/* Usage */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground">Stockage</span>
                      <span className={`text-xs font-bold ${usageTextColor(pct)}`}>{pct}%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ delay: i * 0.05 + 0.2, duration: 0.6 }}
                        className={`h-full rounded-full ${usageColor(pct)}`}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[10px] text-muted-foreground">{formatSize(user.used)} utilisé</span>
                      <span className="text-[10px] text-muted-foreground">{formatSize(user.quota)} quota</span>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t">
                    <div className="text-center">
                      <p className="text-sm font-bold">{user.files}</p>
                      <p className="text-[10px] text-muted-foreground">Fichiers</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold">{formatSize(user.quota - user.used)}</p>
                      <p className="text-[10px] text-muted-foreground">Restant</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold">{user.lastUpload}</p>
                      <p className="text-[10px] text-muted-foreground">Dernier upload</p>
                    </div>
                  </div>

                  {/* Warning */}
                  {pct >= 80 && (
                    <div className={`mt-3 flex items-center gap-1.5 rounded-lg p-2 text-[10px] ${pct >= 90 ? "bg-red-50 dark:bg-red-900/20 text-red-600" : "bg-amber-50 dark:bg-amber-900/20 text-amber-600"}`}>
                      <AlertTriangleIcon className="h-3 w-3 flex-shrink-0" />
                      {pct >= 90 ? "Quota presque atteint — suggestion upgrade" : "Quota en approche — surveiller"}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Cleanup Tab ──────────────────────────────────────────────────────────────

function CleanupTab({ files, onDelete, onCleanOrphans, onCleanDuplicates }: { files: StorageFile[]; onDelete: (id: string) => void; onCleanOrphans: () => void; onCleanDuplicates: () => void }) {
  const orphans = files.filter(f => f.isOrphan);
  const duplicates = files.filter(f => f.isDuplicate);
  const largeFiles = files.filter(f => f.isLarge);
  const orphanSize = orphans.reduce((s, f) => s + f.sizeBytes, 0);
  const dupSize = duplicates.reduce((s, f) => s + f.sizeBytes, 0);
  const totalSavings = orphanSize + dupSize;

  return (
    <div className="space-y-6">
      {/* Savings summary */}
      <Card className="border-border/50 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/10 dark:to-emerald-900/10">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 dark:bg-green-900/30">
              <SparklesIcon className="h-7 w-7 text-green-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Espace récupérable</h3>
              <p className="text-3xl font-bold text-green-600">{totalSavings > 1e9 ? `${(totalSavings / 1e9).toFixed(1)} Go` : `${(totalSavings / 1e6).toFixed(0)} Mo`}</p>
              <p className="text-xs text-muted-foreground mt-1">{orphans.length} orphelins + {duplicates.length} doublons détectés</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Orphan files */}
        <Card className="border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <AlertTriangleIcon className="h-4 w-4 text-amber-500" />
                  Fichiers orphelins
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">Fichiers non liés à aucun workspace ou conversation active</p>
              </div>
              {orphans.length > 0 && (
                <Button size="sm" variant="outline" className="gap-1 h-7 text-xs text-red-500" onClick={onCleanOrphans}>
                  <Trash2Icon className="h-3 w-3" /> Tout nettoyer
                </Button>
              )}
            </div>
            <div className="space-y-2">
              {orphans.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg bg-green-50 dark:bg-green-900/20 p-3">
                  <CircleCheckIcon className="h-4 w-4 text-green-500" />
                  <p className="text-xs text-green-600">Aucun fichier orphelin</p>
                </div>
              ) : orphans.map(f => {
                const cfg = fileTypeConfig[f.type];
                const Icon = cfg.icon;
                return (
                  <div key={f.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <Icon className={`h-4 w-4 ${cfg.color}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{f.name}</p>
                      <p className="text-[10px] text-muted-foreground">Par {f.owner} • {f.uploadedAt}</p>
                    </div>
                    <span className="text-xs font-medium">{f.size}</span>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => onDelete(f.id)}><Trash2Icon className="h-3 w-3" /></Button>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Duplicate files */}
        <Card className="border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <SparklesIcon className="h-4 w-4 text-orange-500" />
                  Fichiers en doublon
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">Fichiers identiques uploadés plusieurs fois</p>
              </div>
              {duplicates.length > 0 && (
                <Button size="sm" variant="outline" className="gap-1 h-7 text-xs text-red-500" onClick={onCleanDuplicates}>
                  <Trash2Icon className="h-3 w-3" /> Dédupliquer
                </Button>
              )}
            </div>
            <div className="space-y-2">
              {duplicates.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg bg-green-50 dark:bg-green-900/20 p-3">
                  <CircleCheckIcon className="h-4 w-4 text-green-500" />
                  <p className="text-xs text-green-600">Aucun doublon détecté</p>
                </div>
              ) : duplicates.map(f => {
                const cfg = fileTypeConfig[f.type];
                const Icon = cfg.icon;
                return (
                  <div key={f.id} className="flex items-center gap-3 rounded-lg border border-orange-200 dark:border-orange-900/50 p-3">
                    <Icon className={`h-4 w-4 ${cfg.color}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{f.name}</p>
                      <p className="text-[10px] text-muted-foreground">Par {f.owner} • {f.uploadedAt}</p>
                    </div>
                    <span className="text-xs font-medium">{f.size}</span>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => onDelete(f.id)}><Trash2Icon className="h-3 w-3" /></Button>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Large files */}
      <Card className="border-border/50">
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold flex items-center gap-2 mb-4">
            <ArrowUpIcon className="h-4 w-4 text-red-500" />
            Fichiers volumineux ({">"}50 Mo)
          </h3>
          <div className="space-y-2">
            {largeFiles.sort((a, b) => b.sizeBytes - a.sizeBytes).map(f => {
              const cfg = fileTypeConfig[f.type];
              const Icon = cfg.icon;
              return (
                <div key={f.id} className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/30 transition-colors">
                  <Icon className={`h-4 w-4 ${cfg.color}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{f.name}</p>
                    <p className="text-[10px] text-muted-foreground">{f.owner} • {f.workspace} • {f.uploadedAt}</p>
                  </div>
                  <span className="text-sm font-bold text-red-500">{f.size}</span>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => onDelete(f.id)}><Trash2Icon className="h-3 w-3" /></Button>
                </div>
              );
            })}
            {largeFiles.length === 0 && <p className="text-xs text-muted-foreground">Aucun fichier volumineux</p>}
          </div>
        </CardContent>
      </Card>

      {/* Tips */}
      <Card className="border-border/50 bg-muted/30">
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold flex items-center gap-2 mb-3"><InfoIcon className="h-4 w-4 text-blue-500" /> Conseils nettoyage</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { tip: "Planifier un nettoyage automatique des fichiers orphelins chaque semaine", icon: ClockIcon },
              { tip: "Compresser les images > 5 Mo pour réduire l'espace de 60%", icon: FileImageIcon },
              { tip: "Archiver les fichiers non accédés depuis 3+ mois vers un stockage froid", icon: DatabaseIcon },
            ].map((t, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg border p-3">
                <t.icon className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground">{t.tip}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function AdminStoragePage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [files, setFiles] = useState(initialFiles);
  const [users] = useState(userStorageData);

  const handleDelete = useCallback((id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    toast.success("Fichier supprimé");
  }, []);

  const handleCleanOrphans = useCallback(() => {
    const count = files.filter(f => f.isOrphan).length;
    setFiles(prev => prev.filter(f => !f.isOrphan));
    toast.success(`${count} fichier(s) orphelin(s) supprimé(s)`);
  }, [files]);

  const handleCleanDuplicates = useCallback(() => {
    const seen = new Set<string>();
    setFiles(prev => prev.filter(f => {
      if (!f.isDuplicate) return true;
      const key = f.name.replace(/ \(\d+\)/, "");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }));
    toast.success("Doublons nettoyés — un exemplaire conservé par fichier");
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <HardDriveIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Fichiers & Stockage</h1>
            <p className="text-sm text-muted-foreground">Supervision du stockage, quotas utilisateurs et nettoyage intelligent</p>
          </div>
        </div>
        <Badge variant="outline" className="gap-1.5 px-3 py-1"><DatabaseIcon className="h-3 w-3" /> Admin</Badge>
      </div>

      <KpiCards files={files} users={users} />

      {/* Tabs */}
      <div className="border-b">
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${activeTab === tab.id ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {tab.badge && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-[10px] font-bold text-primary">{tab.badge}</span>}
              {activeTab === tab.id && <motion.div layoutId="storage-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-primary rounded-full" />}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          {activeTab === "overview" && <OverviewTab files={files} users={users} />}
          {activeTab === "files" && <FilesTab files={files} onDelete={handleDelete} />}
          {activeTab === "users" && <UsersStorageTab users={users} />}
          {activeTab === "cleanup" && <CleanupTab files={files} onDelete={handleDelete} onCleanOrphans={handleCleanOrphans} onCleanDuplicates={handleCleanDuplicates} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
