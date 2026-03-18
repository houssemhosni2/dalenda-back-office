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
  HardDrive,
  Star,
} from "lucide-react";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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

const SOURCE_COLORS: Record<string, string> = {
  "Cloud Jaido": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  "Google Drive": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  "OneDrive":    "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400",
};

const AVAILABLE_SOURCES = [
  { id: "Cloud Jaido",  icon: <Cloud className="size-4 text-blue-500" /> },
  { id: "Google Drive",  icon: <HardDrive className="size-4 text-green-500" /> },
  { id: "OneDrive",      icon: <Cloud className="size-4 text-sky-500" /> },
];

const FILE_NAMES: [string, string][] = [
  ["project-proposal.docx", "document"], ["company-logo.png", "image"], ["presentation.pptx", "document"],
  ["budget.xlsx", "document"], ["product-video.mp4", "video"], ["rapport-annuel.pdf", "document"],
  ["photo-equipe.jpg", "image"], ["contrat-client.pdf", "document"], ["demo-produit.mp4", "video"],
  ["facture-mars.xlsx", "document"], ["banner-site.png", "image"], ["notes-reunion.docx", "document"],
  ["guide-utilisateur.pdf", "document"], ["mockup-v3.png", "image"], ["interview-ceo.mp4", "video"],
  ["analyse-marche.docx", "document"], ["logo-variante.svg", "image"], ["planning-q2.xlsx", "document"],
  ["wireframe-app.png", "image"], ["podcast-ep1.mp3", "audio"], ["backup-db.zip", "archive"],
  ["cahier-charges.pdf", "document"], ["photo-produit-1.jpg", "image"], ["tutoriel-onboarding.mp4", "video"],
  ["devis-client.xlsx", "document"], ["infographie-stats.png", "image"], ["compte-rendu.docx", "document"],
  ["video-formation.mp4", "video"], ["charte-graphique.pdf", "document"], ["screenshot-app.png", "image"],
  ["musique-attente.mp3", "audio"], ["archive-2024.zip", "archive"], ["facture-janvier.pdf", "document"],
  ["photo-bureau.jpg", "image"], ["demo-feature.mp4", "video"], ["rapport-rh.docx", "document"],
  ["icone-menu.svg", "image"], ["budget-previsionnel.xlsx", "document"], ["photo-event.jpg", "image"],
  ["podcast-ep2.mp3", "audio"], ["export-donnees.zip", "archive"], ["notice-technique.pdf", "document"],
  ["maquette-home.png", "image"], ["webinaire-recap.mp4", "video"], ["plan-action.docx", "document"],
  ["avatar-default.png", "image"], ["bilan-annuel.xlsx", "document"], ["photo-team-2.jpg", "image"],
  ["spot-pub.mp4", "video"], ["contrat-fournisseur.pdf", "document"], ["illustration-hero.png", "image"],
  ["jingle-intro.mp3", "audio"], ["logs-serveur.zip", "archive"], ["politique-confidentialite.pdf", "document"],
  ["photo-produit-2.jpg", "image"], ["timelapse-bureau.mp4", "video"], ["organigramme.docx", "document"],
  ["texture-bg.png", "image"], ["synthese-reunion.pdf", "document"], ["photo-conference.jpg", "image"],
  ["reel-instagram.mp4", "video"], ["grille-tarifaire.xlsx", "document"], ["badge-certif.png", "image"],
  ["ambiance-lounge.mp3", "audio"], ["migration-data.zip", "archive"], ["manuel-employe.pdf", "document"],
  ["photo-vitrine.jpg", "image"], ["tuto-excel.mp4", "video"], ["brief-creatif.docx", "document"],
  ["pattern-brand.svg", "image"], ["previsions-ventes.xlsx", "document"], ["photo-atelier.jpg", "image"],
  ["podcast-ep3.mp3", "audio"], ["sauvegarde-site.zip", "archive"], ["reglement-interieur.pdf", "document"],
  ["capture-ecran-2.png", "image"], ["keynote-lancement.mp4", "video"], ["suivi-projet.docx", "document"],
  ["fond-presentation.jpg", "image"], ["stats-mensuelles.xlsx", "document"], ["photo-hackathon.jpg", "image"],
  ["story-produit.mp4", "video"], ["convention-stage.pdf", "document"], ["miniature-yt.png", "image"],
  ["sonnerie-notif.mp3", "audio"], ["export-crm.zip", "archive"], ["fiche-poste.pdf", "document"],
  ["photo-afterwork.jpg", "image"], ["demo-client.mp4", "video"], ["lettre-motivation.docx", "document"],
  ["logo-monochrome.svg", "image"], ["roadmap-2025.xlsx", "document"], ["photo-seminaire.jpg", "image"],
  ["podcast-ep4.mp3", "audio"], ["backup-emails.zip", "archive"], ["proces-verbal.pdf", "document"],
  ["banniere-linkedin.png", "image"], ["retour-experience.mp4", "video"], ["cr-comite.docx", "document"],
  ["photo-inauguration.jpg", "image"], ["tableau-bord.xlsx", "document"], ["photo-teambuilding.jpg", "image"],
  ["clip-promo.mp4", "video"], ["attestation-formation.pdf", "document"], ["visuel-campagne.png", "image"],
  ["musique-event.mp3", "audio"], ["archive-logs.zip", "archive"], ["note-service.pdf", "document"],
  ["photo-showroom.jpg", "image"], ["recap-webinar.mp4", "video"], ["benchmark-concurrence.docx", "document"],
  ["favicon-new.svg", "image"], ["forecast-q3.xlsx", "document"], ["photo-workshop.jpg", "image"],
  ["podcast-ep5.mp3", "audio"], ["dump-database.zip", "archive"], ["avenant-contrat.pdf", "document"],
  ["photo-stand-salon.jpg", "image"], ["interview-employe.mp4", "video"], ["proposition-commerciale.docx", "document"],
  ["splash-screen.png", "image"], ["suivi-kpi.xlsx", "document"], ["photo-coworking.jpg", "image"],
  ["tuto-api.mp4", "video"], ["cgu-maj.pdf", "document"], ["og-image.png", "image"],
  ["jingle-outro.mp3", "audio"], ["export-analytics.zip", "archive"], ["faq-produit.pdf", "document"],
  ["photo-reception.jpg", "image"], ["screencast-demo.mp4", "video"], ["audit-securite.docx", "document"],
  ["qr-code-promo.png", "image"], ["inventaire.xlsx", "document"], ["photo-meetup.jpg", "image"],
  ["ambiance-focus.mp3", "audio"], ["rapport-maintenance.pdf", "document"], ["photo-gala.jpg", "image"],
  ["teaser-lancement.mp4", "video"], ["checklist-deploy.xlsx", "document"], ["photo-formation.jpg", "image"],
  ["podcast-bonus.mp3", "audio"], ["specs-techniques.pdf", "document"],
];

const SOURCES = ["Cloud Jaido", "Google Drive", "OneDrive"];
const SIZES: Record<string, [number, number]> = {
  document: [200_000, 8_000_000], image: [500_000, 6_000_000], video: [50_000_000, 300_000_000],
  audio: [1_000_000, 15_000_000], archive: [5_000_000, 50_000_000],
};

const STATIC_FILES = FILE_NAMES.map(([name, type], i) => {
  const [min, max] = SIZES[type] ?? [100_000, 5_000_000];
  const seed = ((i * 2654435761) >>> 0) % 1000;
  return {
    id: i + 1,
    name,
    type,
    size: min + Math.round((seed / 1000) * (max - min)),
    uploadDate: new Date(2025, 3, 15 - (i % 90)),
    source: SOURCES[i % 3],
  };
});

interface FileEntry { id: number; name: string; type: string; size: number; uploadDate: Date; source: string; }

interface TableRecentFilesProps { extra?: FileEntry[]; folders?: FileEntry[]; fileBlobs?: Map<number, File>; onFileDeleted?: (file: FileEntry) => void; onEntriesChange?: (entries: FileEntry[]) => void; sourceFilter?: string | null; typeFilter?: string | null; onClearFilter?: () => void; favoriteIds: Set<number>; onToggleFavorite: (id: number) => void; favoritesOnly?: boolean; }

export function TableRecentFiles({ extra = [], fileBlobs, onFileDeleted, onEntriesChange, sourceFilter = null, typeFilter = null, onClearFilter, favoriteIds, onToggleFavorite, favoritesOnly = false }: TableRecentFilesProps) {
  const { t } = useTranslation();
  // Single unified list — extra entries merged in when they change
  const [entries, setEntries]             = useState<FileEntry[]>([...STATIC_FILES]);
  const seenIds                           = useRef(new Set(STATIC_FILES.map((f) => f.id)));

  useEffect(() => {
    const newOnes = extra.filter((e) => !seenIds.current.has(e.id));
    if (newOnes.length === 0) return;
    newOnes.forEach((e) => seenIds.current.add(e.id));
    setEntries((prev) => [...newOnes, ...prev]);
  }, [extra]);

  useEffect(() => {
    onEntriesChange?.(entries);
  }, [entries, onEntriesChange]);

  const [fileMoves, setFileMoves]             = useState<Record<number, number>>({});
  const [currentFolderId, setCurrentFolderId] = useState<number | null>(null);
  const [editingId, setEditingId]             = useState<number | null>(null);
  const [editName, setEditName]               = useState("");
  const [sharingFile, setSharingFile]         = useState<FileEntry | null>(null);
  const [shareEmail, setShareEmail]           = useState("");
  const [detailFile, setDetailFile]           = useState<FileEntry | null>(null);
  const [sortKey, setSortKey]                 = useState<"name" | "source" | "size" | "date" | null>(null);
  const [sortDir, setSortDir]                 = useState<"asc" | "desc">("asc");
  const [showAll, setShowAll]                 = useState(false);
  const MAX_VISIBLE = 6;

  const toggleSort = (key: "name" | "source" | "size" | "date") => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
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

  const commitEdit = () => {
    if (!editName.trim() || editingId === null) { cancelEdit(); return; }
    setEntries((prev) => prev.map((f) => f.id === editingId ? { ...f, name: editName.trim() } : f));
    toast.success(t("fm.renamed_success"));
    setEditingId(null);
  };

  const cancelEdit = () => setEditingId(null);

  const deleteEntry = (id: number) => {
    const file = entries.find((f) => f.id === id);
    setEntries((prev) => prev.filter((f) => f.id !== id));
    // If deleting a folder, un-move files that were inside it
    setFileMoves((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => { if (next[+k] === id) delete next[+k]; });
      return next;
    });
    if (currentFolderId === id) setCurrentFolderId(null);
    if (file) onFileDeleted?.(file);
  };

  const moveFile = (fileId: number, folder: FileEntry) => {
    setFileMoves((prev) => ({ ...prev, [fileId]: folder.id }));
    const file = entries.find((f) => f.id === fileId);
    toast.success(t("fm.file_moved", { file: file?.name, folder: folder.name }));
  };

  const copyToSource = (fileId: number, newSource: string) => {
    setEntries((prev) => prev.map((f) => {
      if (f.id !== fileId) return f;
      const existing = f.source.split(", ");
      if (existing.includes(newSource)) return f;
      return { ...f, source: [...existing, newSource].join(", ") };
    }));
    const file = entries.find((f) => f.id === fileId);
    toast.success(t("fm.file_copied", { file: file?.name, source: newSource }));
  };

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

  const unsorted = currentFolderId === null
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
          {currentFolderId !== null && (
            <Button variant="ghost" size="icon" onClick={() => setCurrentFolderId(null)}>
              <ArrowLeft className="size-4" />
            </Button>
          )}
          <CardTitle>
            {currentFolderId === null ? t("fm.recent_files") : currentFolder?.name ?? t("fm.folder")}
          </CardTitle>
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
            {displayed.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8 col-span-full">
                  {t("fm.empty_folder")}
                </TableCell>
              </TableRow>
            )}
            {visibleRows.map((file) => {
              const isFolder  = file.type === "folder";
              const isEditing = editingId === file.id;
              const size      = isFolder ? getFolderSize(file.id) : file.size;

              return (
                <TableRow key={file.id}>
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
                        onClick={() => setCurrentFolderId(file.id)}
                        className="text-muted-foreground hover:text-primary flex items-center space-x-2 hover:underline"
                      >
                        {getFileIcon(file.type)}
                        <span>{file.name}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDetailFile(file)}
                        className="text-muted-foreground hover:text-primary flex items-center space-x-2 hover:underline"
                      >
                        {getFileIcon(file.type)}
                        <span className="truncate max-w-[120px] sm:max-w-none">{file.name}</span>
                      </button>
                    )}
                  </TableCell>

                  {/* ── Source chips ── */}
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {file.source.split(", ").map((src) => (
                        <span key={src} className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${SOURCE_COLORS[src] ?? "bg-muted text-muted-foreground"}`}>
                          {src}
                        </span>
                      ))}
                    </div>
                  </TableCell>

                  {/* ── Size ── */}
                  <TableCell className="hidden sm:table-cell text-muted-foreground">{formatFileSize(size)}</TableCell>

                  {/* ── Date ── */}
                  <TableCell className="hidden md:table-cell">{format(file.uploadDate, "MMM d, yyyy")}</TableCell>

                  {/* ── Actions ── */}
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-0.5">
                    {!isFolder && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={() => onToggleFavorite(file.id)}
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
                        <DropdownMenuItem onClick={() => startEdit(file)}>
                          <Pencil className="size-4" />
                          <span>{t("fm.rename")}</span>
                        </DropdownMenuItem>

                        {/* Copy to source */}
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>
                            <RefreshCw className="size-4" />
                            <span>{t("fm.copy_to")}</span>
                          </DropdownMenuSubTrigger>
                          <DropdownMenuSubContent>
                            {AVAILABLE_SOURCES.filter((s) => !file.source.split(", ").includes(s.id)).map((src) => (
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
                            <DropdownMenuItem onClick={() => setCurrentFolderId(file.id)}>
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
                            <DropdownMenuItem onClick={() => {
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
                              } else {
                                toast.info(t("fm.file_demo", { file: file.name }));
                              }
                            }}>
                              <Download />
                              <span>{t("fm.download")}</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSharingFile(file); setShareEmail(""); }}>
                              <Share2 />
                              <span>{t("fm.share")}</span>
                            </DropdownMenuItem>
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
                                        <span>{folder.name}</span>
                                      </DropdownMenuItem>
                                    ))}
                                  </DropdownMenuSubContent>
                                </DropdownMenuSub>
                              </>
                            )}
                          </>
                        )}

                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => deleteEntry(file.id)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 />
                          <span>{t("fm.delete")}</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {hasMore && !showAll && (
          <div className="flex justify-center py-1 border-t">
            <Button variant="ghost" size="sm" onClick={() => setShowAll(true)}>
              {t("fm.view_more")} ({t("fm.remaining", { count: displayed.length - MAX_VISIBLE })})
            </Button>
          </div>
        )}
        {showAll && hasMore && (
          <div className="flex justify-center py-1 border-t">
            <Button variant="ghost" size="sm" onClick={() => setShowAll(false)}>
              {t("fm.view_less")}
            </Button>
          </div>
        )}
      </CardContent>

      {/* ── Share dialog ── */}
      <Dialog open={!!sharingFile} onOpenChange={(v) => { if (!v) setSharingFile(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("fm.share_title", { name: sharingFile?.name })}</DialogTitle>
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
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={`https://jaido.app/share/${sharingFile?.id}`}
                  className="text-muted-foreground text-sm"
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    const url = `https://jaido.app/share/${sharingFile?.id}`;
                    const fallback = () => {
                      const el = document.createElement("textarea");
                      el.value = url;
                      el.style.cssText = "position:fixed;opacity:0";
                      document.body.appendChild(el);
                      el.select();
                      document.execCommand("copy");
                      document.body.removeChild(el);
                      toast.success(t("fm.link_copied"));
                    };
                    try {
                      navigator.clipboard.writeText(url).then(() => toast.success(t("fm.link_copied"))).catch(fallback);
                    } catch {
                      fallback();
                    }
                  }}
                >
                  {t("fm.copy")}
                </Button>
              </div>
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
              <span className="truncate">{detailFile?.name}</span>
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
                  <span className="font-medium">{format(detailFile.uploadDate, "MMM d, yyyy")}</span>
                </div>
                <div className="flex justify-between items-start text-sm">
                  <span className="text-muted-foreground">{t("fm.source")}</span>
                  <div className="flex flex-wrap gap-1 justify-end">
                    {detailFile.source.split(", ").map((src) => (
                      <Badge key={src} variant="secondary" className={SOURCE_COLORS[src] ?? ""}>
                        {src}
                      </Badge>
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
                  } else {
                    toast.info(t("fm.file_demo", { file: detailFile.name }));
                  }
                }}
              >
                <Download className="size-4" />
                {t("fm.download")}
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
