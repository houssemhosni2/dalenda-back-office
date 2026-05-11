"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
 BrainCircuitIcon,
 CheckIcon,
 ChevronRightIcon,
 CopyPlusIcon,
 GraduationCapIcon,
 MessageSquareIcon,
 PencilIcon,
 PlusIcon,
 ScaleIcon,
 SparklesIcon,
 StarIcon,
 StethoscopeIcon,
 TrendingUpIcon,
 TypeIcon,
 UploadCloudIcon,
 UsersIcon,
 XIcon,
 type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
 Select,
 SelectContent,
 SelectItem,
 SelectTrigger,
 SelectValue,
} from "@/components/ui/select";

// ─── Catalog ─────────────────────────────────────────────────────────────────

interface FolderTemplateItem {
 id: string;
 name: string;
 desc: string;
}
interface FolderTemplateCategory {
 id: string;
 name: string;
 icon: LucideIcon;
 color: string;
 bg: string;
 templates: FolderTemplateItem[];
}

// Initial seed — mirrors the transcription viewer's catalog so applying a
// template at the folder level can later flow through to per-recording
// summaries without remapping IDs.
const SEED_CATEGORIES: FolderTemplateCategory[] = [
 {
 id: "meeting", name: "Réunions", icon: UsersIcon, color: "text-blue-500", bg: "bg-blue-500/10",
 templates: [
 { id: "m1", name: "Résumé de réunion", desc: "Points abordés, décisions, actions à suivre" },
 { id: "m2", name: "Compte-rendu projet", desc: "Avancement, blocages, prochaines étapes" },
 { id: "m3", name: "Standup daily", desc: "Ce qui a été fait, ce qui est prévu, blocages" },
 { id: "m4", name: "Rétrospective", desc: "Ce qui a bien marché, à améliorer, actions" },
 ],
 },
 {
 id: "sales", name: "Ventes", icon: TrendingUpIcon, color: "text-emerald-500", bg: "bg-emerald-500/10",
 templates: [
 { id: "s1", name: "Analyse BANT", desc: "Budget, Autorité, Besoin, Timing du prospect" },
 { id: "s2", name: "Appel de découverte", desc: "Résumer les appels de prospection" },
 { id: "s3", name: "Réunion commerciale", desc: "Rapports de visites commerciales" },
 { id: "s4", name: "RDV client", desc: "Comptes rendus de vente structurés" },
 ],
 },
 {
 id: "medical", name: "Médical", icon: StethoscopeIcon, color: "text-red-500", bg: "bg-red-500/10",
 templates: [
 { id: "md1", name: "Note SOAP", desc: "Rédige une note clinique SOAP claire" },
 { id: "md2", name: "Consultation médicale", desc: "Dossiers de consultations structurés" },
 { id: "md3", name: "Note de psychothérapie", desc: "Notes de séance claires" },
 { id: "md4", name: "SOAP", desc: "Organise selon la méthode SOAP" },
 ],
 },
 {
 id: "education", name: "Cours & Formation", icon: GraduationCapIcon, color: "text-amber-500", bg: "bg-amber-500/10",
 templates: [
 { id: "e1", name: "Note de cours", desc: "Résume vos cours en notes structurées" },
 { id: "e2", name: "Résumé de formation", desc: "Résume la formation en tâches clés" },
 { id: "e3", name: "Note dictée", desc: "Transforme vos idées dictées en notes claires" },
 { id: "e4", name: "Quiz automatique", desc: "Génère des questions à partir du cours" },
 ],
 },
 {
 id: "interview", name: "Entretien", icon: MessageSquareIcon, color: "text-violet-500", bg: "bg-violet-500/10",
 templates: [
 { id: "i1", name: "Entretien de recherche", desc: "Synthèse structurée de vos entretiens" },
 { id: "i2", name: "Analyse d'entretien", desc: "Analyse d'entretien claire et utile" },
 { id: "i3", name: "Transcription Q&R", desc: "Transcrire les entretiens en Q&R complète" },
 { id: "i4", name: "Discussion de panel", desc: "Résume un panel pour un partage clair" },
 ],
 },
 {
 id: "legal", name: "Juridique", icon: ScaleIcon, color: "text-indigo-500", bg: "bg-indigo-500/10",
 templates: [
 { id: "l1", name: "Compte-rendu d'audience", desc: "Résumé structuré des audiences" },
 { id: "l2", name: "Note de consultation", desc: "Synthèse de consultation juridique" },
 { id: "l3", name: "Résumé de déposition", desc: "Points clés des dépositions" },
 { id: "l4", name: "Analyse de contrat", desc: "Points importants et clauses à retenir" },
 ],
 },
];

// localStorage persistence — folder catalog stays in sync across reloads.
const STORAGE_KEY = "jaido:stt:folder-templates:v1";

// Icon and color pools used when the user creates a new category — same set
// the transcription viewer pulls from so the visual style stays consistent.
const CAT_ICON_POOL: LucideIcon[] = [
 UsersIcon, TrendingUpIcon, StethoscopeIcon, GraduationCapIcon,
 MessageSquareIcon, ScaleIcon, StarIcon, SparklesIcon,
];
const CAT_COLOR_POOL = ["text-cyan-500", "text-rose-500", "text-lime-500", "text-orange-500", "text-sky-500", "text-fuchsia-500"];
const CAT_BG_POOL = ["bg-cyan-500/10", "bg-rose-500/10", "bg-lime-500/10", "bg-orange-500/10", "bg-sky-500/10", "bg-fuchsia-500/10"];

// Persisted form of the catalog (icon is non-serializable so we store an
// index into CAT_ICON_POOL for user-added categories and rely on the seed
// for built-ins).
interface PersistedCategory {
 id: string;
 name: string;
 iconKey: string;
 color: string;
 bg: string;
 templates: FolderTemplateItem[];
}

function serializeCategories(cats: FolderTemplateCategory[]): PersistedCategory[] {
 return cats.map((c) => ({
 id: c.id,
 name: c.name,
 iconKey: iconToKey(c.icon),
 color: c.color,
 bg: c.bg,
 templates: c.templates,
 }));
}
function deserializeCategories(raw: PersistedCategory[]): FolderTemplateCategory[] {
 return raw.map((c) => ({
 id: c.id,
 name: c.name,
 icon: keyToIcon(c.iconKey),
 color: c.color,
 bg: c.bg,
 templates: c.templates,
 }));
}

const ICON_REGISTRY: Record<string, LucideIcon> = {
 users: UsersIcon,
 trending: TrendingUpIcon,
 stethoscope: StethoscopeIcon,
 graduation: GraduationCapIcon,
 message: MessageSquareIcon,
 scale: ScaleIcon,
 star: StarIcon,
 sparkles: SparklesIcon,
};
function iconToKey(icon: LucideIcon): string {
 const entry = Object.entries(ICON_REGISTRY).find(([, value]) => value === icon);
 return entry?.[0] ?? "sparkles";
}
function keyToIcon(key: string): LucideIcon {
 return ICON_REGISTRY[key] ?? SparklesIcon;
}

// ─── Module-level state hook ─────────────────────────────────────────────────
// A single source of truth for the catalog across all picker dialog mounts.
// Persisted to localStorage so user edits survive reloads.

type Listener = () => void;
const listeners = new Set<Listener>();
let catalogState: FolderTemplateCategory[] = SEED_CATEGORIES;

function loadFromStorage(): FolderTemplateCategory[] | null {
 if (typeof window === "undefined") return null;
 try {
 const raw = window.localStorage.getItem(STORAGE_KEY);
 if (!raw) return null;
 const parsed = JSON.parse(raw) as PersistedCategory[];
 if (!Array.isArray(parsed)) return null;
 return deserializeCategories(parsed);
 } catch {
 return null;
 }
}
function saveToStorage(cats: FolderTemplateCategory[]) {
 if (typeof window === "undefined") return;
 try {
 window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeCategories(cats)));
 } catch {
 /* ignore quota errors */
 }
}

let loaded = false;
function setCatalog(next: FolderTemplateCategory[] | ((prev: FolderTemplateCategory[]) => FolderTemplateCategory[])) {
 catalogState = typeof next === "function" ? (next as (p: FolderTemplateCategory[]) => FolderTemplateCategory[])(catalogState) : next;
 saveToStorage(catalogState);
 listeners.forEach((l) => l());
}

function useTemplateCatalog(): [
 FolderTemplateCategory[],
 (next: FolderTemplateCategory[] | ((prev: FolderTemplateCategory[]) => FolderTemplateCategory[])) => void,
] {
 const [, force] = useState({});
 useEffect(() => {
 if (!loaded) {
 const fromStorage = loadFromStorage();
 if (fromStorage && fromStorage.length > 0) catalogState = fromStorage;
 loaded = true;
 }
 const l: Listener = () => force({});
 listeners.add(l);
 return () => { listeners.delete(l); };
 }, []);
 return [catalogState, setCatalog];
}

export function findFolderTemplate(id: string | undefined): FolderTemplateItem | null {
 if (!id) return null;
 for (const cat of catalogState) {
 const found = cat.templates.find((t) => t.id === id);
 if (found) return found;
 }
 return null;
}

// ─── Dialog ──────────────────────────────────────────────────────────────────

interface FolderTemplatePickerDialogProps {
 open: boolean;
 onOpenChange: (open: boolean) => void;
 currentTemplateId?: string;
 folderName?: string;
 onApply: (templateId: string) => void;
 onClear?: () => void;
}

export function FolderTemplatePickerDialog({
 open,
 onOpenChange,
 currentTemplateId,
 folderName,
 onApply,
 onClear,
}: FolderTemplatePickerDialogProps) {
 const [categories, setCategories] = useTemplateCatalog();
 const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
 const [showCreateTemplate, setShowCreateTemplate] = useState(false);
 const [showCreateCategory, setShowCreateCategory] = useState(false);
 const [editing, setEditing] = useState<{ catId: string; tplId: string; name: string; desc: string } | null>(null);

 // Reset drill-down when the dialog closes.
 useEffect(() => {
 if (!open) {
 setSelectedCategoryId(null);
 setShowCreateTemplate(false);
 setShowCreateCategory(false);
 setEditing(null);
 }
 }, [open]);

 const selectedCategory = useMemo(
 () => categories.find((c) => c.id === selectedCategoryId) ?? null,
 [categories, selectedCategoryId],
 );

 return (
 <>
 <AnimatePresence>
 {open && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
 onClick={() => onOpenChange(false)}
 >
 <motion.div
 initial={{ scale: 0.95, y: 10 }}
 animate={{ scale: 1, y: 0 }}
 exit={{ scale: 0.95, y: 10 }}
 onClick={(e) => e.stopPropagation()}
 className="w-full max-w-3xl max-h-[88vh] rounded-2xl border bg-background shadow-2xl overflow-hidden flex flex-col"
 >
 {/* Header */}
 <div className="flex items-center justify-between border-b px-5 py-4 bg-violet-500/5">
 <div className="flex items-center gap-2.5 min-w-0">
 <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-300 flex-shrink-0">
 <SparklesIcon className="h-4 w-4" />
 </div>
 <div className="min-w-0">
 <h2 className="text-sm font-bold truncate">
 Templates{folderName ? ` — ${folderName}` : ""}
 </h2>
 <p className="text-[11px] text-muted-foreground">
 Parcours les catégories ou crée le tien.
 </p>
 </div>
 </div>
 <div className="flex items-center gap-2">
 <Button size="sm" className="gap-1.5 text-xs" onClick={() => setShowCreateTemplate(true)}>
 <PlusIcon className="h-3.5 w-3.5" /> Créer un template
 </Button>
 <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
 <XIcon className="h-4 w-4" />
 </Button>
 </div>
 </div>

 {/* Breadcrumb when drilled into a category */}
 {selectedCategory && (
 <div className="border-b px-5 py-2.5">
 <button
 onClick={() => setSelectedCategoryId(null)}
 className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
 >
 <ChevronRightIcon className="h-3 w-3 rotate-180" />
 <span className="text-muted-foreground/60">Templates</span>
 <ChevronRightIcon className="h-3 w-3 text-muted-foreground/30" />
 <span className={`flex items-center gap-1 font-semibold ${selectedCategory.color}`}>
 <selectedCategory.icon className="h-3.5 w-3.5" />
 {selectedCategory.name}
 </span>
 </button>
 </div>
 )}

 {/* Body */}
 <div className="flex-1 overflow-y-auto px-5 py-4">
 {!selectedCategory ? (
 // Category grid
 <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
 {categories.map((cat, i) => (
 <motion.button
 key={cat.id}
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ delay: i * 0.04 }}
 onClick={() => setSelectedCategoryId(cat.id)}
 className="group flex flex-col items-center gap-2 rounded-2xl border border-border/50 bg-background p-5 text-center hover:shadow-md hover:border-primary/20 hover:-translate-y-0.5 transition-all"
 >
 <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${cat.bg} group-hover:scale-110 transition-transform`}>
 <cat.icon className={`h-6 w-6 ${cat.color}`} />
 </div>
 <h4 className="text-sm font-semibold">{cat.name}</h4>
 <p className="text-[10px] text-muted-foreground">
 {cat.templates.length} template{cat.templates.length > 1 ? "s" : ""}
 </p>
 </motion.button>
 ))}
 <motion.button
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ delay: categories.length * 0.04 }}
 onClick={() => setShowCreateCategory(true)}
 className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-border/50 p-5 text-center hover:border-primary/30 hover:bg-muted/30 transition-all"
 >
 <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted/50">
 <PlusIcon className="h-6 w-6 text-muted-foreground" />
 </div>
 <h4 className="text-sm font-medium text-muted-foreground">Ajouter catégorie</h4>
 </motion.button>
 </div>
 ) : (
 // Templates list inside the picked category
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 {selectedCategory.templates.length === 0 && (
 <div className="col-span-full rounded-xl border border-dashed border-border/50 p-6 text-center">
 <p className="text-xs text-muted-foreground">Aucun template dans cette catégorie.</p>
 <Button
 size="sm"
 variant="outline"
 className="mt-3 gap-1.5 text-xs"
 onClick={() => setShowCreateTemplate(true)}
 >
 <PlusIcon className="h-3.5 w-3.5" /> Créer un template
 </Button>
 </div>
 )}
 {selectedCategory.templates.map((tpl, i) => {
 const selected = tpl.id === currentTemplateId;
 const cat = selectedCategory;
 return (
 <motion.div
 key={tpl.id}
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ delay: i * 0.04 }}
 >
 <Card className={`border-border/50 group hover:shadow-md hover:-translate-y-0.5 transition-all h-full ${selected ? "ring-2 ring-violet-500 border-violet-500/30" : ""}`}>
 <CardContent className="p-4 flex flex-col h-full">
 <div className="flex items-start justify-between mb-3">
 <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${cat.bg} cursor-pointer flex-shrink-0`}
 onClick={() => {
 onApply(tpl.id);
 onOpenChange(false);
 }}
 >
 <cat.icon className={`h-4 w-4 ${cat.color}`} />
 </div>
 <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
 <button
 onClick={(e) => {
 e.stopPropagation();
 setEditing({ catId: cat.id, tplId: tpl.id, name: tpl.name, desc: tpl.desc });
 }}
 className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-violet-600 hover:bg-violet-500/10 transition-all"
 title="Modifier"
 >
 <PencilIcon className="h-3 w-3" />
 </button>
 <button
 onClick={(e) => {
 e.stopPropagation();
 setCategories((prev) =>
 prev.map((c) => (c.id === cat.id ? { ...c, templates: c.templates.filter((t) => t.id !== tpl.id) } : c)),
 );
 toast.success(`Template « ${tpl.name} » supprimé`);
 }}
 className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 transition-all"
 title="Supprimer"
 >
 <XIcon className="h-3 w-3" />
 </button>
 </div>
 </div>
 <div
 className="flex-1 cursor-pointer"
 onClick={() => {
 onApply(tpl.id);
 onOpenChange(false);
 }}
 >
 <h4 className="text-sm font-semibold mb-1">{tpl.name}</h4>
 <p className="text-[10px] text-muted-foreground">{tpl.desc}</p>
 </div>
 {selected && (
 <div className="mt-3 pt-2 border-t flex items-center justify-between">
 <span className="text-[10px] font-semibold text-violet-600 dark:text-violet-300 inline-flex items-center gap-1">
 <CheckIcon className="h-3 w-3" /> Appliqué
 </span>
 </div>
 )}
 </CardContent>
 </Card>
 </motion.div>
 );
 })}
 </div>
 )}
 </div>

 {/* Footer — remove-template action when one is applied */}
 {currentTemplateId && onClear && (
 <div className="border-t px-5 py-3 flex items-center justify-end">
 <Button
 variant="outline"
 size="sm"
 className="gap-1.5 text-xs text-rose-600 hover:bg-rose-500/10"
 onClick={() => {
 onClear();
 onOpenChange(false);
 }}
 >
 <XIcon className="h-3.5 w-3.5" /> Retirer le template du dossier
 </Button>
 </div>
 )}
 </motion.div>
 </motion.div>
 )}
 </AnimatePresence>

 {/* ── Create Template modal ─────────────────────────────────────────── */}
 <CreateTemplateModal
 open={showCreateTemplate}
 onOpenChange={setShowCreateTemplate}
 categories={categories}
 defaultCategoryId={selectedCategoryId ?? categories[0]?.id}
 onCreate={(catId, name, desc) => {
 const newTpl: FolderTemplateItem = {
 id: `t-${Date.now()}`,
 name: name.trim(),
 desc: desc.trim(),
 };
 setCategories((prev) =>
 prev.map((c) => (c.id === catId ? { ...c, templates: [newTpl, ...c.templates] } : c)),
 );
 toast.success(`Template « ${name} » créé`);
 setSelectedCategoryId(catId);
 }}
 />

 {/* ── Edit Template modal ───────────────────────────────────────────── */}
 <EditTemplateModal
 editing={editing}
 onClose={() => setEditing(null)}
 categories={categories}
 onSave={(catId, tplId, name, desc, newCatId) => {
 if (newCatId === catId) {
 setCategories((prev) =>
 prev.map((c) => (c.id === catId
 ? { ...c, templates: c.templates.map((t) => (t.id === tplId ? { ...t, name: name.trim(), desc: desc.trim() } : t)) }
 : c)),
 );
 } else {
 const moving = categories.find((c) => c.id === catId)?.templates.find((t) => t.id === tplId);
 if (moving) {
 setCategories((prev) =>
 prev.map((c) => {
 if (c.id === catId) return { ...c, templates: c.templates.filter((t) => t.id !== tplId) };
 if (c.id === newCatId) return { ...c, templates: [{ ...moving, name: name.trim(), desc: desc.trim() }, ...c.templates] };
 return c;
 }),
 );
 }
 }
 toast.success(`Template « ${name} » mis à jour`);
 }}
 />

 {/* ── Create Category modal ─────────────────────────────────────────── */}
 <CreateCategoryModal
 open={showCreateCategory}
 onOpenChange={setShowCreateCategory}
 onCreate={(name) => {
 const idx = categories.length % CAT_ICON_POOL.length;
 const newCat: FolderTemplateCategory = {
 id: `cat-${Date.now()}`,
 name: name.trim(),
 icon: CAT_ICON_POOL[idx],
 color: CAT_COLOR_POOL[idx % CAT_COLOR_POOL.length],
 bg: CAT_BG_POOL[idx % CAT_BG_POOL.length],
 templates: [],
 };
 setCategories((prev) => [...prev, newCat]);
 toast.success(`Catégorie « ${name} » créée`);
 }}
 />
 </>
 );
}

// ─── Sub-modals ──────────────────────────────────────────────────────────────

type CreateMethod = "scratch" | "import" | "duplicate" | "ai" | null;

function CreateTemplateModal({
 open,
 onOpenChange,
 categories,
 defaultCategoryId,
 onCreate,
}: {
 open: boolean;
 onOpenChange: (o: boolean) => void;
 categories: FolderTemplateCategory[];
 defaultCategoryId?: string;
 onCreate: (categoryId: string, name: string, desc: string) => void;
}) {
 // Step state — null means the user is still on the method-picker step.
 const [method, setMethod] = useState<CreateMethod>(null);
 // Form state — mirrors the transcription-viewer's template form so the two
 // experiences feel identical.
 const [name, setName] = useState("");
 const [desc, setDesc] = useState("");
 const [tags, setTags] = useState("");
 const [catId, setCatId] = useState<string>(defaultCategoryId ?? "");
 const [prompt, setPrompt] = useState("");
 const [sections, setSections] = useState("Points clés, Décisions, Actions à suivre");
 const [format, setFormat] = useState("bullets");
 const [length, setLength] = useState("medium");
 const [tone, setTone] = useState("formal");
 const [extract, setExtract] = useState({ tasks: true, dates: true, names: false, numbers: false, decisions: true });
 const [visibility, setVisibility] = useState("private");

 // Reset every time the modal opens so the user doesn't see stale state.
 useEffect(() => {
 if (open) {
 setMethod(null);
 setName("");
 setDesc("");
 setTags("");
 setCatId(defaultCategoryId ?? categories[0]?.id ?? "");
 setPrompt("");
 setSections("Points clés, Décisions, Actions à suivre");
 setFormat("bullets");
 setLength("medium");
 setTone("formal");
 setExtract({ tasks: true, dates: true, names: false, numbers: false, decisions: true });
 setVisibility("private");
 }
 }, [open, defaultCategoryId, categories]);

 if (!open) return null;

 const close = () => onOpenChange(false);

 return (
 <AnimatePresence>
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
 onClick={close}
 >
 <motion.div
 initial={{ scale: 0.95, y: 10 }}
 animate={{ scale: 1, y: 0 }}
 exit={{ scale: 0.95, y: 10 }}
 onClick={(e) => e.stopPropagation()}
 className="w-full max-w-2xl max-h-[88vh] rounded-2xl border bg-background shadow-2xl overflow-hidden flex flex-col"
 >
 {/* Header */}
 <div className="flex items-center justify-between border-b px-6 py-4">
 <div>
 <h2 className="font-semibold">Créer un template</h2>
 <p className="text-xs text-muted-foreground">
 {!method ? "Choisissez comment créer votre template" : "Configurez votre template"}
 </p>
 </div>
 <Button variant="ghost" size="icon" onClick={close}>
 <XIcon className="h-4 w-4" />
 </Button>
 </div>

 <div className="flex-1 overflow-y-auto">
 {/* Step 1 — method picker */}
 {!method && (
 <div className="p-6">
 <div className="grid grid-cols-2 gap-3">
 {([
 { id: "scratch", icon: TypeIcon, title: "From scratch", desc: "Créer manuellement avec le formulaire complet", color: "text-blue-500", bg: "bg-blue-500/10" },
 { id: "import", icon: UploadCloudIcon, title: "Importer (PDF/DOCX)", desc: "L'IA analyse le document et génère le template", color: "text-emerald-500", bg: "bg-emerald-500/10" },
 { id: "duplicate", icon: CopyPlusIcon, title: "Dupliquer un existant", desc: "Copier un template existant et le modifier", color: "text-violet-500", bg: "bg-violet-500/10" },
 { id: "ai", icon: BrainCircuitIcon, title: "Générer par l'IA", desc: "Décrivez ce que vous voulez, l'IA crée tout", color: "text-amber-500", bg: "bg-amber-500/10" },
 ] as { id: CreateMethod; icon: LucideIcon; title: string; desc: string; color: string; bg: string }[]).map((m) => (
 <motion.button
 key={m.id}
 whileHover={{ scale: 1.02 }}
 whileTap={{ scale: 0.98 }}
 onClick={() => setMethod(m.id)}
 className="flex flex-col items-center gap-3 rounded-2xl border border-border/50 p-6 text-center hover:shadow-md hover:border-primary/20 transition-all"
 >
 <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${m.bg}`}>
 {m.icon && <m.icon className={`h-6 w-6 ${m.color}`} />}
 </div>
 <h4 className="text-sm font-semibold">{m.title}</h4>
 <p className="text-[10px] text-muted-foreground">{m.desc}</p>
 </motion.button>
 ))}
 </div>
 </div>
 )}

 {/* Step 2 — AI generate */}
 {method === "ai" && (
 <div className="p-6 space-y-4">
 <button onClick={() => setMethod(null)} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5">
 <ChevronRightIcon className="h-3 w-3 rotate-180" /> Changer de méthode
 </button>
 <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
 <div className="flex items-center gap-2 mb-3">
 <BrainCircuitIcon className="h-4 w-4 text-amber-500" />
 <h4 className="text-sm font-semibold">Décrivez le template</h4>
 </div>
 <Textarea
 value={prompt}
 onChange={(e) => setPrompt(e.target.value)}
 placeholder="Ex : Un template pour résumer mes consultations médicales avec diagnostic, traitement et suivi."
 rows={4}
 className="text-sm"
 />
 <Button
 className="w-full mt-3 gap-1.5"
 onClick={() => {
 if (!prompt.trim()) { toast.error("Décrivez ce que vous voulez"); return; }
 // Seed the scratch form with AI-generated defaults, then drop the
 // user into the full editor to refine.
 setName("Template généré par l'IA");
 setDesc("Template généré automatiquement à partir de votre description");
 setSections("Diagnostic, Traitement prescrit, Suivi à prévoir, Notes du médecin");
 setTone("formal");
 setMethod("scratch");
 toast.success("Template généré — affine les détails ci-dessous");
 }}
 >
 <SparklesIcon className="h-3.5 w-3.5" /> Générer le template
 </Button>
 </div>
 </div>
 )}

 {/* Step 2 — Import */}
 {method === "import" && (
 <div className="p-6 space-y-4">
 <button onClick={() => setMethod(null)} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5">
 <ChevronRightIcon className="h-3 w-3 rotate-180" /> Changer de méthode
 </button>
 <div className="rounded-xl border-2 border-dashed border-border/50 p-8 text-center">
 <UploadCloudIcon className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
 <h4 className="font-semibold text-sm mb-1">Importer un document</h4>
 <p className="text-xs text-muted-foreground mb-4">Glisse-dépose un PDF ou DOCX — l'IA analyse et propose un template.</p>
 <Button
 variant="outline"
 onClick={() => {
 setName("Template importé");
 setDesc("Généré à partir d'un document importé");
 setSections("Section 1, Section 2, Section 3");
 setMethod("scratch");
 toast.success("Document analysé — affine les détails ci-dessous");
 }}
 >
 Choisir un fichier
 </Button>
 </div>
 </div>
 )}

 {/* Step 2 — Duplicate */}
 {method === "duplicate" && (
 <div className="p-6 space-y-4">
 <button onClick={() => setMethod(null)} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5">
 <ChevronRightIcon className="h-3 w-3 rotate-180" /> Changer de méthode
 </button>
 <p className="text-xs text-muted-foreground">Choisis le template à dupliquer</p>
 <div className="grid grid-cols-2 gap-2 max-h-[400px] overflow-y-auto">
 {categories.flatMap((cat) =>
 cat.templates.map((tpl) => (
 <button
 key={`${cat.id}-${tpl.id}`}
 onClick={() => {
 setName(`${tpl.name} (copie)`);
 setDesc(tpl.desc);
 setCatId(cat.id);
 setMethod("scratch");
 toast.success(`Template « ${tpl.name} » dupliqué`);
 }}
 className="flex items-start gap-2 rounded-xl border border-border/50 p-3 text-left hover:border-primary/30 hover:bg-muted/30 transition-all"
 >
 <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${cat.bg} flex-shrink-0`}>
 <cat.icon className={`h-3.5 w-3.5 ${cat.color}`} />
 </div>
 <div className="min-w-0">
 <p className="text-xs font-semibold truncate">{tpl.name}</p>
 <p className="text-[9px] text-muted-foreground line-clamp-2">{tpl.desc}</p>
 </div>
 </button>
 )),
 )}
 </div>
 </div>
 )}

 {/* Step 2 — From scratch (full form) */}
 {method === "scratch" && (
 <div className="p-6 space-y-5">
 <button onClick={() => setMethod(null)} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5">
 <ChevronRightIcon className="h-3 w-3 rotate-180" /> Changer de méthode
 </button>

 {/* SECTION 1 — Identité */}
 <div className="rounded-2xl border border-border/60 bg-muted/20 p-5 space-y-4">
 <div className="flex items-center gap-2">
 <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">1</div>
 <span className="text-sm font-semibold">Identité du template</span>
 </div>
 <div className="grid grid-cols-2 gap-4">
 <div className="col-span-2">
 <label className="text-xs font-medium text-muted-foreground">
 Nom du template <span className="text-rose-500">*</span>
 </label>
 <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex : Compte-rendu de réunion hebdo" className="mt-1.5 bg-background" />
 </div>
 <div>
 <label className="text-xs font-medium text-muted-foreground">Catégorie</label>
 <Select value={catId} onValueChange={setCatId}>
 <SelectTrigger className="mt-1.5 bg-background">
 <SelectValue />
 </SelectTrigger>
 <SelectContent>
 {categories.map((c) => (
 <SelectItem key={c.id} value={c.id}>
 <span className="flex items-center gap-2">
 {c.name}
 <span className="text-muted-foreground text-[10px]">({c.templates.length})</span>
 </span>
 </SelectItem>
 ))}
 </SelectContent>
 </Select>
 </div>
 <div>
 <label className="text-xs font-medium text-muted-foreground">Tags</label>
 <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="médical, SOAP, consultation" className="mt-1.5 bg-background text-xs" />
 </div>
 <div className="col-span-2">
 <label className="text-xs font-medium text-muted-foreground">Description courte</label>
 <Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Quand utiliser ce template ? Pour qui ?" className="mt-1.5 bg-background" />
 </div>
 </div>
 </div>

 {/* SECTION 2 — Instructions IA */}
 <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-5 space-y-4">
 <div className="flex items-center gap-2">
 <div className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-500/15 text-[10px] font-bold text-violet-600">2</div>
 <span className="text-sm font-semibold">Instructions pour l'IA</span>
 <span className="ml-auto text-[10px] text-muted-foreground bg-violet-500/10 px-2 py-0.5 rounded-full">Prompt</span>
 </div>
 <div>
 <Textarea
 value={prompt}
 onChange={(e) => setPrompt(e.target.value)}
 placeholder="Ex: Résume cette transcription en extrayant le diagnostic, le traitement prescrit, le suivi à prévoir et les notes importantes. Utilise un ton médical et formel."
 rows={3}
 className="bg-background text-xs font-mono resize-none"
 />
 <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1">
 <BrainCircuitIcon className="h-3 w-3 text-violet-400" />
 Ce prompt est envoyé à l'IA avec la transcription pour générer le résumé
 </p>
 </div>
 <div>
 <label className="text-xs font-medium text-muted-foreground">
 Sections de sortie <span className="text-muted-foreground/60 font-normal">(séparées par des virgules)</span>
 </label>
 <Input value={sections} onChange={(e) => setSections(e.target.value)} placeholder="Points clés, Décisions, Actions à suivre" className="mt-1.5 bg-background" />
 </div>
 </div>

 {/* SECTION 3 — Format & Style */}
 <div className="rounded-2xl border border-border/60 bg-muted/20 p-5 space-y-4">
 <div className="flex items-center gap-2">
 <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">3</div>
 <span className="text-sm font-semibold">Format & Style</span>
 </div>
 <div className="grid grid-cols-3 gap-3">
 {[
 { label: "Format", value: format, setter: setFormat, options: [{ v: "bullets", l: "Bullet points" }, { v: "paragraphs", l: "Paragraphes" }, { v: "table", l: "Tableau" }, { v: "qa", l: "Q&R" }] },
 { label: "Longueur", value: length, setter: setLength, options: [{ v: "short", l: "Courte" }, { v: "medium", l: "Moyenne" }, { v: "detailed", l: "Détaillée" }] },
 { label: "Ton", value: tone, setter: setTone, options: [{ v: "formal", l: "Formel" }, { v: "informal", l: "Informel" }, { v: "medical", l: "Médical" }, { v: "legal", l: "Juridique" }, { v: "technical", l: "Technique" }] },
 ].map((field) => (
 <div key={field.label}>
 <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">{field.label}</label>
 <Select value={field.value} onValueChange={field.setter}>
 <SelectTrigger className="mt-1.5 h-9 text-xs bg-background">
 <SelectValue />
 </SelectTrigger>
 <SelectContent>
 {field.options.map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
 </SelectContent>
 </Select>
 </div>
 ))}
 </div>
 </div>

 {/* SECTION 4 — Extraction & Accès */}
 <div className="rounded-2xl border border-border/60 bg-muted/20 p-5 space-y-4">
 <div className="flex items-center gap-2">
 <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">4</div>
 <span className="text-sm font-semibold">Extraction & Accès</span>
 </div>
 <div>
 <label className="text-xs font-medium text-muted-foreground mb-2 block">Extraction automatique</label>
 <div className="flex flex-wrap gap-2">
 {([
 { key: "tasks" as const, label: "Tâches", emoji: "✅" },
 { key: "dates" as const, label: "Dates", emoji: "📅" },
 { key: "names" as const, label: "Noms", emoji: "👤" },
 { key: "numbers" as const, label: "Chiffres", emoji: "🔢" },
 { key: "decisions" as const, label: "Décisions", emoji: "⚡" },
 ]).map((item) => (
 <button
 key={item.key}
 onClick={() => setExtract((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
 className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all ${
 extract[item.key]
 ? "bg-primary text-primary-foreground border-primary shadow-sm"
 : "border-border/60 text-muted-foreground hover:border-primary/30 hover:text-foreground bg-background"
 }`}
 >
 <span>{item.emoji}</span> {item.label}
 </button>
 ))}
 </div>
 </div>
 <div>
 <label className="text-xs font-medium text-muted-foreground mb-2 block">Visibilité</label>
 <div className="inline-flex rounded-lg border border-border/60 bg-background p-0.5 gap-0.5">
 {[
 { id: "private", label: "Privé" },
 { id: "team", label: "Équipe" },
 { id: "public", label: "Public" },
 ].map((v) => (
 <button
 key={v.id}
 onClick={() => setVisibility(v.id)}
 className={`rounded-md px-4 py-1.5 text-xs font-medium transition-all ${
 visibility === v.id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
 }`}
 >
 {v.label}
 </button>
 ))}
 </div>
 </div>
 </div>
 </div>
 )}
 </div>

 {/* Footer — only visible on the scratch step */}
 {method === "scratch" && (
 <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t bg-background/95 backdrop-blur-sm px-6 py-4">
 <p className="text-[10px] text-muted-foreground">
 {name.trim() ? (
 <span className="text-foreground font-medium">« {name} »</span>
 ) : (
 "Remplissez au minimum le nom"
 )}{" "}
 {catId && categories.find((c) => c.id === catId) && (
 <span>→ <span className="text-primary">{categories.find((c) => c.id === catId)?.name}</span></span>
 )}
 </p>
 <div className="flex gap-3">
 <Button variant="outline" onClick={close}>Annuler</Button>
 <Button
 disabled={!name.trim() || !catId}
 onClick={() => {
 // Use sections as fallback description if the short description
 // field is empty — keeps the card from rendering blank metadata.
 const finalDesc = desc.trim() || sections;
 onCreate(catId, name, finalDesc);
 close();
 }}
 className="gap-1.5 px-5 bg-violet-500 hover:bg-violet-600 text-white"
 >
 <CheckIcon className="h-4 w-4" /> Créer le template
 </Button>
 </div>
 </div>
 )}
 </motion.div>
 </motion.div>
 </AnimatePresence>
 );
}

function EditTemplateModal({
 editing,
 onClose,
 categories,
 onSave,
}: {
 editing: { catId: string; tplId: string; name: string; desc: string } | null;
 onClose: () => void;
 categories: FolderTemplateCategory[];
 onSave: (origCatId: string, tplId: string, name: string, desc: string, newCatId: string) => void;
}) {
 const [name, setName] = useState("");
 const [desc, setDesc] = useState("");
 const [newCatId, setNewCatId] = useState<string>("");

 useEffect(() => {
 if (editing) {
 setName(editing.name);
 setDesc(editing.desc);
 setNewCatId(editing.catId);
 }
 }, [editing]);

 return (
 <AnimatePresence>
 {editing && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
 onClick={onClose}
 >
 <motion.div
 initial={{ scale: 0.95, y: 10 }}
 animate={{ scale: 1, y: 0 }}
 exit={{ scale: 0.95, y: 10 }}
 onClick={(e) => e.stopPropagation()}
 className="w-full max-w-md rounded-2xl border bg-background shadow-2xl overflow-hidden"
 >
 <div className="flex items-center justify-between border-b px-6 py-4 bg-violet-500/5">
 <div className="flex items-center gap-2">
 <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/20">
 <PencilIcon className="h-4 w-4 text-violet-500" />
 </div>
 <h2 className="font-semibold text-sm">Modifier le template</h2>
 </div>
 <Button variant="ghost" size="icon" onClick={onClose}>
 <XIcon className="h-4 w-4" />
 </Button>
 </div>
 <div className="p-6 space-y-4">
 <div>
 <label className="text-xs font-medium text-muted-foreground">Nom <span className="text-rose-500">*</span></label>
 <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5" />
 </div>
 <div>
 <label className="text-xs font-medium text-muted-foreground">Description</label>
 <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} className="mt-1.5 resize-none" />
 </div>
 <div>
 <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Catégorie</label>
 <div className="flex flex-wrap gap-1.5">
 {categories.map((cat) => (
 <button
 key={cat.id}
 type="button"
 onClick={() => setNewCatId(cat.id)}
 className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium transition-all ${newCatId === cat.id ? `${cat.bg} ${cat.color} border-current` : "border-border/50 text-muted-foreground hover:border-border"}`}
 >
 <cat.icon className="h-3 w-3" /> {cat.name}
 </button>
 ))}
 </div>
 </div>
 </div>
 <div className="flex justify-end gap-3 border-t px-6 py-4">
 <Button variant="outline" onClick={onClose}>Annuler</Button>
 <Button
 disabled={!name.trim()}
 onClick={() => {
 if (!editing) return;
 onSave(editing.catId, editing.tplId, name, desc, newCatId);
 onClose();
 }}
 className="gap-1.5 bg-violet-500 hover:bg-violet-600 text-white"
 >
 <CheckIcon className="h-4 w-4" /> Enregistrer
 </Button>
 </div>
 </motion.div>
 </motion.div>
 )}
 </AnimatePresence>
 );
}

function CreateCategoryModal({
 open,
 onOpenChange,
 onCreate,
}: {
 open: boolean;
 onOpenChange: (o: boolean) => void;
 onCreate: (name: string) => void;
}) {
 const [name, setName] = useState("");

 useEffect(() => {
 if (open) setName("");
 }, [open]);

 return (
 <AnimatePresence>
 {open && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
 onClick={() => onOpenChange(false)}
 >
 <motion.div
 initial={{ scale: 0.95, y: 10 }}
 animate={{ scale: 1, y: 0 }}
 exit={{ scale: 0.95, y: 10 }}
 onClick={(e) => e.stopPropagation()}
 className="w-full max-w-sm rounded-2xl border bg-background shadow-2xl overflow-hidden"
 >
 <div className="flex items-center justify-between border-b px-6 py-4 bg-violet-500/5">
 <h2 className="font-semibold text-sm">Nouvelle catégorie</h2>
 <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
 <XIcon className="h-4 w-4" />
 </Button>
 </div>
 <div className="p-6 space-y-4">
 <div>
 <label className="text-xs font-medium text-muted-foreground">Nom <span className="text-rose-500">*</span></label>
 <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex : Coaching" className="mt-1.5" autoFocus />
 </div>
 </div>
 <div className="flex justify-end gap-3 border-t px-6 py-4">
 <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
 <Button
 disabled={!name.trim()}
 onClick={() => {
 onCreate(name);
 onOpenChange(false);
 }}
 className="gap-1.5 bg-violet-500 hover:bg-violet-600 text-white"
 >
 <CheckIcon className="h-4 w-4" /> Créer
 </Button>
 </div>
 </motion.div>
 </motion.div>
 )}
 </AnimatePresence>
 );
}
