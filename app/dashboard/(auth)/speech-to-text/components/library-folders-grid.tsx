"use client";

import { motion } from "motion/react";
import {
 ChevronRightIcon,
 Edit2Icon,
 FolderIcon,
 LayersIcon,
 MicIcon,
 MoreVerticalIcon,
 PlusIcon,
 SparklesIcon,
 Trash2Icon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
 DropdownMenu,
 DropdownMenuContent,
 DropdownMenuItem,
 DropdownMenuSeparator,
 DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface LibraryFolder {
 id: string;
 name: string;
 description: string;
 color: string;
 icon: string;
 // Formation folders surface matières/chapitres metadata. Non-formation
 // folders are simple buckets and only show their recording count.
 isFormation: boolean;
 // Display label of the summary template applied to this folder, if any.
 templateName?: string;
}

interface FolderRecording {
 folderId?: string;
 subject?: string;
 courseSubjectLabel?: string;
 date: string;
}

interface LibraryFoldersGridProps {
 folders: LibraryFolder[];
 recordings: FolderRecording[];
 onSelectFolder: (folderId: string) => void;
 onCreateFolder: () => void;
 onEditFolder: (folderId: string) => void;
 onDeleteFolder: (folderId: string) => void;
 onApplyTemplate: (folderId: string) => void;
}

export function LibraryFoldersGrid({
 folders,
 recordings,
 onSelectFolder,
 onCreateFolder,
 onEditFolder,
 onDeleteFolder,
 onApplyTemplate,
}: LibraryFoldersGridProps) {
 return (
 <div className="space-y-4">
 {/* Header */}
 <div className="flex items-center justify-between gap-3 flex-wrap">
 <div>
 <h2 className="text-xl font-bold tracking-tight">Mes dossiers</h2>
 <p className="text-sm text-muted-foreground mt-0.5">
 Choisis un dossier pour voir ses enregistrements, ses matières et ses chapitres.
 </p>
 </div>
 <Button onClick={onCreateFolder} className="gap-1.5 bg-violet-500 hover:bg-violet-600 text-white">
 <PlusIcon className="h-4 w-4" /> Nouveau dossier
 </Button>
 </div>

 {/* Grid */}
 {folders.length === 0 ? (
 <Card className="border-dashed">
 <CardContent className="p-10 flex flex-col items-center text-center gap-3">
 <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
 <FolderIcon className="h-7 w-7 text-muted-foreground" />
 </div>
 <div>
 <p className="text-sm font-semibold">Aucun dossier pour le moment</p>
 <p className="text-xs text-muted-foreground mt-0.5">
 Crée ton premier dossier pour commencer à enregistrer dedans.
 </p>
 </div>
 <Button onClick={onCreateFolder} className="gap-1.5 bg-violet-500 hover:bg-violet-600 text-white">
 <PlusIcon className="h-4 w-4" /> Créer un dossier
 </Button>
 </CardContent>
 </Card>
 ) : (
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
 {folders.map((folder, idx) => {
 const folderRecordings = recordings.filter((r) => r.folderId === folder.id);
 const recordingsCount = folderRecordings.length;
 const matieres = new Set(
 folderRecordings
 .map((r) => r.courseSubjectLabel?.trim())
 .filter((s): s is string => !!s),
 );
 const chaptersCount = new Set(
 folderRecordings.map((r) => r.subject?.trim() || r.folderId || ""),
 ).size;
 // The date strings are user-friendly relative labels ("Il y a 2 jours"),
 // so the freshest entry is whichever recording sits first in the list —
 // history is already inserted newest-first by the page.
 const lastDate = folderRecordings[0]?.date;

 return (
 <motion.div
 key={folder.id}
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.25, delay: idx * 0.04 }}
 className="h-full"
 >
 <Card
 onClick={() => onSelectFolder(folder.id)}
 className="group cursor-pointer border-border/60 hover:border-violet-500/40 hover:shadow-md transition-all h-full"
 >
 <CardContent className="p-4 flex flex-col gap-3 h-full">
 <div className="flex items-start justify-between gap-2">
 <div className="flex items-center gap-2.5 min-w-0">
 <div
 className={`flex h-10 w-10 items-center justify-center rounded-xl ${folder.color} text-white text-lg shadow-sm flex-shrink-0`}
 >
 <span className="leading-none">{folder.icon}</span>
 </div>
 <div className="min-w-0">
 <p className="font-semibold text-sm truncate" title={folder.name}>
 {folder.name}
 </p>
 {lastDate && (
 <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
 Dernière activité · {lastDate}
 </p>
 )}
 </div>
 </div>
 <DropdownMenu>
 <DropdownMenuTrigger asChild>
 <Button
 variant="ghost"
 size="icon"
 className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
 onClick={(e) => e.stopPropagation()}
 aria-label="Options du dossier"
 >
 <MoreVerticalIcon className="h-3.5 w-3.5" />
 </Button>
 </DropdownMenuTrigger>
 <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
 <DropdownMenuItem onClick={() => onApplyTemplate(folder.id)} className="gap-2 text-xs">
 <SparklesIcon className="h-3.5 w-3.5 text-violet-500" /> Appliquer un template
 </DropdownMenuItem>
 <DropdownMenuItem onClick={() => onEditFolder(folder.id)} className="gap-2 text-xs">
 <Edit2Icon className="h-3.5 w-3.5" /> Renommer
 </DropdownMenuItem>
 <DropdownMenuSeparator />
 <DropdownMenuItem
 onClick={() => onDeleteFolder(folder.id)}
 className="gap-2 text-xs text-rose-600 focus:text-rose-600"
 >
 <Trash2Icon className="h-3.5 w-3.5" /> Supprimer
 </DropdownMenuItem>
 </DropdownMenuContent>
 </DropdownMenu>
 </div>

 {/* Description slot — rendered even when empty so every card keeps
 the same vertical footprint regardless of metadata. */}
 <p className="text-xs text-muted-foreground line-clamp-2 min-h-[2.25rem]">
 {folder.description || <span className="italic text-muted-foreground/60">Aucune description</span>}
 </p>

 <div className="flex items-center gap-2 flex-wrap text-[11px]">
 <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300 px-2 py-0.5 font-medium">
 <MicIcon className="h-3 w-3" />
 {recordingsCount} enregistr.
 </span>
 {folder.isFormation && (
 <>
 <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300 px-2 py-0.5 font-medium">
 <LayersIcon className="h-3 w-3" />
 {chaptersCount} chapitre{chaptersCount > 1 ? "s" : ""}
 </span>
 {matieres.size > 0 && (
 <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 font-medium">
 {matieres.size} matière{matieres.size > 1 ? "s" : ""}
 </span>
 )}
 </>
 )}
 {folder.templateName && (
 <span
 className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300 px-2 py-0.5 font-medium max-w-full"
 title={`Template appliqué : ${folder.templateName}`}
 >
 <SparklesIcon className="h-3 w-3" />
 <span className="truncate">{folder.templateName}</span>
 </span>
 )}
 </div>

 <div className="mt-auto flex items-center justify-end text-[11px] text-muted-foreground group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors">
 Ouvrir le dossier <ChevronRightIcon className="h-3.5 w-3.5 ml-0.5" />
 </div>
 </CardContent>
 </Card>
 </motion.div>
 );
 })}

 {/* New folder card — same footprint as a regular folder card */}
 <motion.button
 type="button"
 onClick={onCreateFolder}
 whileHover={{ y: -2 }}
 whileTap={{ scale: 0.99 }}
 className="group rounded-xl border-2 border-dashed border-border/60 hover:border-violet-500/50 bg-muted/20 hover:bg-violet-500/5 p-4 flex flex-col items-center justify-center gap-2 text-center min-h-[160px] transition-colors"
 >
 <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-300 group-hover:bg-violet-500 group-hover:text-white transition-colors">
 <PlusIcon className="h-5 w-5" />
 </div>
 <div>
 <p className="text-sm font-semibold">Nouveau dossier</p>
 <p className="text-[11px] text-muted-foreground mt-0.5">
 Crée un dossier pour y ranger tes enregistrements
 </p>
 </div>
 </motion.button>
 </div>
 )}
 </div>
 );
}
