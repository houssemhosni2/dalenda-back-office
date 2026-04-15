"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  GraduationCapIcon,
  PlayCircleIcon,
  BookOpenIcon,
  ClockIcon,
  UsersIcon,
  StarIcon,
  CheckCircle2Icon,
  SearchIcon,
  FilterIcon,
  PlusIcon,
  XIcon,
  ExternalLinkIcon,
  BarChart3Icon,
  TrendingUpIcon,
  BrainCircuitIcon,
  ZapIcon,
  ShieldCheckIcon,
  SettingsIcon,
  DatabaseIcon,
  CodeIcon,
  PaletteIcon,
  MessageSquareIcon,
  TargetIcon,
  AwardIcon,
  ChevronRightIcon,
  EyeIcon,
  LinkIcon,
  FileTextIcon,
  CheckIcon,
  UploadCloudIcon,
  FileVideoIcon,
  VideoIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Formation {
  id: string;
  title: string;
  description: string;
  category: string;
  thumbnail: string;
  duration: string;
  modules: number;
  level: "debutant" | "intermediaire" | "avance";
  instructor: string;
  instructorRole: string;
  progress: number;
  completed: boolean;
  rating: number;
  enrolled: number;
  tags: string[];
  resources: { type: "video" | "pdf" | "link" | "exercise"; title: string; duration?: string; url?: string }[];
  isNew?: boolean;
  isFeatured?: boolean;
}

interface Category {
  id: string;
  name: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  count: number;
}

// ─── Categories ──────────────────────────────────────────────────────────────

const categories: Category[] = [
  { id: "all", name: "Toutes", icon: BookOpenIcon, color: "text-foreground", bg: "bg-primary/10", count: 0 },
  { id: "automation", name: "Automatisation", icon: ZapIcon, color: "text-amber-500", bg: "bg-amber-500/10", count: 4 },
  { id: "ai", name: "Intelligence Artificielle", icon: BrainCircuitIcon, color: "text-violet-500", bg: "bg-violet-500/10", count: 3 },
  { id: "security", name: "Sécurité", icon: ShieldCheckIcon, color: "text-red-500", bg: "bg-red-500/10", count: 2 },
  { id: "data", name: "Données & Analytics", icon: DatabaseIcon, color: "text-blue-500", bg: "bg-blue-500/10", count: 2 },
  { id: "dev", name: "Développement", icon: CodeIcon, color: "text-emerald-500", bg: "bg-emerald-500/10", count: 2 },
  { id: "design", name: "Design & UX", icon: PaletteIcon, color: "text-pink-500", bg: "bg-pink-500/10", count: 1 },
  { id: "management", name: "Management", icon: TargetIcon, color: "text-cyan-500", bg: "bg-cyan-500/10", count: 1 },
];

// ─── Formations Data ─────────────────────────────────────────────────────────

const formations: Formation[] = [
  {
    id: "f1", title: "Maîtriser n8n — Automatisation No-Code", description: "Formation complète sur n8n : créez des workflows d'automatisation puissants sans écrire une seule ligne de code. De l'installation aux workflows avancés avec webhooks, APIs et conditions.",
    category: "automation", thumbnail: "🔄", duration: "8h 30min", modules: 12, level: "intermediaire",
    instructor: "Karim Benzaoui", instructorRole: "Lead DevOps", progress: 65, completed: false, rating: 4.9, enrolled: 12, tags: ["n8n", "No-Code", "Workflows", "API"],
    isNew: true, isFeatured: true,
    resources: [
      { type: "video", title: "Introduction à n8n — Concepts clés", duration: "18 min" },
      { type: "video", title: "Installation et configuration", duration: "25 min" },
      { type: "video", title: "Premier workflow — Trigger + Action", duration: "32 min" },
      { type: "video", title: "Webhooks et API REST", duration: "45 min" },
      { type: "video", title: "Conditions et boucles", duration: "38 min" },
      { type: "video", title: "Intégration Slack + Google Sheets", duration: "42 min" },
      { type: "video", title: "Workflows avancés — Error handling", duration: "35 min" },
      { type: "pdf", title: "Cheatsheet n8n — Noeuds essentiels" },
      { type: "exercise", title: "TP : Automatiser le onboarding client" },
      { type: "link", title: "Documentation officielle n8n", url: "#" },
    ],
  },
  {
    id: "f2", title: "Make (Integromat) — Automatisation avancée", description: "Apprenez à créer des scénarios complexes avec Make : routeurs, itérateurs, agrégateurs, et intégrations avec 1000+ applications.",
    category: "automation", thumbnail: "⚡", duration: "6h 15min", modules: 9, level: "intermediaire",
    instructor: "Sofia Martin", instructorRole: "Product Manager", progress: 100, completed: true, rating: 4.7, enrolled: 10, tags: ["Make", "Integromat", "Scénarios", "Intégrations"],
    resources: [
      { type: "video", title: "Make vs n8n — Quand utiliser quoi", duration: "15 min" },
      { type: "video", title: "Créer un scénario de A à Z", duration: "40 min" },
      { type: "video", title: "Routeurs et filtres avancés", duration: "35 min" },
      { type: "pdf", title: "Guide des modules Make" },
      { type: "exercise", title: "TP : Pipeline CRM automatisé" },
    ],
  },
  {
    id: "f3", title: "Zapier pour l'équipe — Quick Wins", description: "Les automatisations Zapier les plus utiles pour notre équipe admin : alertes, rapports automatiques, synchronisation de données.",
    category: "automation", thumbnail: "⚙️", duration: "3h 45min", modules: 6, level: "debutant",
    instructor: "Nadia Boukhris", instructorRole: "Office Manager", progress: 30, completed: false, rating: 4.5, enrolled: 15, tags: ["Zapier", "Quick Wins", "Alertes"],
    resources: [
      { type: "video", title: "Top 10 Zaps pour l'admin", duration: "22 min" },
      { type: "video", title: "Alertes Slack automatiques", duration: "18 min" },
      { type: "video", title: "Rapports hebdo automatisés", duration: "30 min" },
      { type: "exercise", title: "TP : Créer 3 Zaps utiles" },
    ],
  },
  {
    id: "f4", title: "API & Webhooks — Les fondamentaux", description: "Comprendre les APIs REST, les webhooks, l'authentification OAuth2, et comment les utiliser dans vos automatisations.",
    category: "automation", thumbnail: "🔗", duration: "5h", modules: 8, level: "avance",
    instructor: "Karim Benzaoui", instructorRole: "Lead DevOps", progress: 0, completed: false, rating: 4.8, enrolled: 8, tags: ["API", "REST", "Webhooks", "OAuth2"],
    resources: [
      { type: "video", title: "Qu'est-ce qu'une API ?", duration: "20 min" },
      { type: "video", title: "Postman — Tester ses APIs", duration: "35 min" },
      { type: "video", title: "Authentification OAuth2", duration: "40 min" },
      { type: "pdf", title: "Glossaire API" },
    ],
  },
  {
    id: "f5", title: "Prompt Engineering — Maîtriser ChatGPT & Claude", description: "Techniques avancées de prompt engineering pour tirer le maximum de l'IA : chaîne de pensée, few-shot, system prompts, et intégration dans nos outils.",
    category: "ai", thumbnail: "🧠", duration: "4h 20min", modules: 7, level: "intermediaire",
    instructor: "Sofia Martin", instructorRole: "Product Manager", progress: 80, completed: false, rating: 4.9, enrolled: 15, tags: ["Prompt Engineering", "ChatGPT", "Claude", "IA"],
    isFeatured: true,
    resources: [
      { type: "video", title: "Les bases du prompt engineering", duration: "25 min" },
      { type: "video", title: "Techniques avancées — Chain of Thought", duration: "35 min" },
      { type: "video", title: "System prompts pour notre plateforme", duration: "30 min" },
      { type: "pdf", title: "Bibliothèque de prompts Jaido" },
      { type: "exercise", title: "TP : Créer un prompt de résumé" },
    ],
  },
  {
    id: "f6", title: "IA Agents — Créer des assistants autonomes", description: "Concevoir et déployer des agents IA avec LangChain, CrewAI et notre stack interne. De la théorie à la production.",
    category: "ai", thumbnail: "🤖", duration: "7h", modules: 10, level: "avance",
    instructor: "Karim Benzaoui", instructorRole: "Lead DevOps", progress: 15, completed: false, rating: 4.6, enrolled: 6, tags: ["Agents IA", "LangChain", "CrewAI", "Autonome"],
    isNew: true,
    resources: [
      { type: "video", title: "Architecture d'un agent IA", duration: "30 min" },
      { type: "video", title: "LangChain — Premiers pas", duration: "45 min" },
      { type: "video", title: "CrewAI — Agents collaboratifs", duration: "40 min" },
      { type: "video", title: "Déploiement en production", duration: "50 min" },
      { type: "pdf", title: "Blueprint Agents Jaido" },
    ],
  },
  {
    id: "f7", title: "RAG — Retrieval Augmented Generation", description: "Implémenter un système RAG : embeddings, vector stores, chunking, et intégration avec nos bases de connaissances.",
    category: "ai", thumbnail: "📚", duration: "5h 30min", modules: 8, level: "avance",
    instructor: "Mattias Renard", instructorRole: "ML Engineer", progress: 0, completed: false, rating: 4.8, enrolled: 5, tags: ["RAG", "Embeddings", "Vector DB", "LLM"],
    resources: [
      { type: "video", title: "Comprendre le RAG", duration: "25 min" },
      { type: "video", title: "Embeddings et similarité", duration: "35 min" },
      { type: "video", title: "Pinecone / Weaviate setup", duration: "40 min" },
      { type: "exercise", title: "TP : RAG sur notre documentation" },
    ],
  },
  {
    id: "f8", title: "Cybersécurité pour admins", description: "Bonnes pratiques de sécurité : gestion des accès, 2FA, audit logs, conformité RGPD, et réponse aux incidents.",
    category: "security", thumbnail: "🔒", duration: "4h", modules: 6, level: "intermediaire",
    instructor: "Lisa Kowalski", instructorRole: "Security Analyst", progress: 45, completed: false, rating: 4.7, enrolled: 12, tags: ["Sécurité", "RGPD", "2FA", "Audit"],
    resources: [
      { type: "video", title: "Gestion des rôles et permissions", duration: "30 min" },
      { type: "video", title: "2FA et authentification forte", duration: "25 min" },
      { type: "video", title: "RGPD — Ce que l'admin doit savoir", duration: "35 min" },
      { type: "pdf", title: "Checklist sécurité admin" },
    ],
  },
  {
    id: "f9", title: "Sécurité des APIs et webhooks", description: "Sécuriser les endpoints, valider les payloads, gérer les tokens, et monitorer les appels API.",
    category: "security", thumbnail: "🛡️", duration: "3h 15min", modules: 5, level: "avance",
    instructor: "Karim Benzaoui", instructorRole: "Lead DevOps", progress: 0, completed: false, rating: 4.5, enrolled: 4, tags: ["API Security", "Tokens", "Rate Limiting"],
    resources: [
      { type: "video", title: "OWASP Top 10 pour APIs", duration: "35 min" },
      { type: "video", title: "JWT et tokens sécurisés", duration: "30 min" },
      { type: "exercise", title: "TP : Audit de sécurité API" },
    ],
  },
  {
    id: "f10", title: "Analytics & Dashboards avec Metabase", description: "Créer des dashboards puissants avec Metabase : requêtes, visualisations, alertes, et embed dans notre plateforme.",
    category: "data", thumbnail: "📊", duration: "5h 45min", modules: 8, level: "intermediaire",
    instructor: "Sofia Martin", instructorRole: "Product Manager", progress: 90, completed: false, rating: 4.6, enrolled: 10, tags: ["Metabase", "Dashboard", "SQL", "KPI"],
    resources: [
      { type: "video", title: "Metabase — Installation et config", duration: "20 min" },
      { type: "video", title: "Requêtes SQL pour admins", duration: "40 min" },
      { type: "video", title: "Créer un dashboard KPI", duration: "45 min" },
      { type: "pdf", title: "Templates SQL Jaido" },
    ],
  },
  {
    id: "f11", title: "Google Sheets avancé + Apps Script", description: "Maîtriser Google Sheets pour l'admin : formules avancées, pivot tables, Apps Script, et automatisations.",
    category: "data", thumbnail: "📋", duration: "4h 30min", modules: 7, level: "debutant",
    instructor: "Nadia Boukhris", instructorRole: "Office Manager", progress: 100, completed: true, rating: 4.4, enrolled: 15, tags: ["Google Sheets", "Apps Script", "Formules"],
    resources: [
      { type: "video", title: "Formules avancées (INDEX, MATCH, QUERY)", duration: "35 min" },
      { type: "video", title: "Pivot tables et graphiques", duration: "25 min" },
      { type: "video", title: "Apps Script — Automatiser Sheets", duration: "45 min" },
      { type: "exercise", title: "TP : Dashboard RH automatisé" },
    ],
  },
  {
    id: "f12", title: "Next.js & React pour admins", description: "Comprendre notre stack technique : Next.js, React, TypeScript. Pouvoir faire des modifications simples et comprendre les PRs.",
    category: "dev", thumbnail: "⚛️", duration: "6h", modules: 9, level: "debutant",
    instructor: "Mattias Renard", instructorRole: "ML Engineer", progress: 20, completed: false, rating: 4.3, enrolled: 7, tags: ["Next.js", "React", "TypeScript"],
    resources: [
      { type: "video", title: "React — Composants et props", duration: "30 min" },
      { type: "video", title: "Next.js — Routing et pages", duration: "35 min" },
      { type: "video", title: "TypeScript — Les bases", duration: "25 min" },
      { type: "exercise", title: "TP : Modifier une page admin" },
    ],
  },
  {
    id: "f13", title: "Git & GitHub pour l'équipe", description: "Versionner le code, faire des PRs, gérer les conflits, et utiliser GitHub Actions pour le CI/CD.",
    category: "dev", thumbnail: "🔀", duration: "3h", modules: 5, level: "debutant",
    instructor: "Karim Benzaoui", instructorRole: "Lead DevOps", progress: 100, completed: true, rating: 4.6, enrolled: 12, tags: ["Git", "GitHub", "CI/CD", "PR"],
    resources: [
      { type: "video", title: "Git — Commandes essentielles", duration: "25 min" },
      { type: "video", title: "GitHub — PRs et code review", duration: "30 min" },
      { type: "video", title: "GitHub Actions basics", duration: "20 min" },
    ],
  },
  {
    id: "f14", title: "Design System & Figma pour admins", description: "Comprendre notre design system, utiliser Figma pour prototyper, et communiquer efficacement avec les designers.",
    category: "design", thumbnail: "🎨", duration: "3h 30min", modules: 5, level: "debutant",
    instructor: "Sofia Martin", instructorRole: "Product Manager", progress: 55, completed: false, rating: 4.5, enrolled: 9, tags: ["Figma", "Design System", "UI/UX"],
    resources: [
      { type: "video", title: "Notre design system — Tour d'horizon", duration: "20 min" },
      { type: "video", title: "Figma — Les bases pour non-designers", duration: "35 min" },
      { type: "video", title: "Prototyper une idée rapidement", duration: "30 min" },
    ],
  },
  {
    id: "f15", title: "Gestion de projet agile pour admins", description: "Scrum, Kanban, sprints, rétrospectives — organiser le travail de l'équipe admin avec les méthodes agiles.",
    category: "management", thumbnail: "🎯", duration: "3h", modules: 5, level: "debutant",
    instructor: "Sofia Martin", instructorRole: "Product Manager", progress: 70, completed: false, rating: 4.4, enrolled: 11, tags: ["Agile", "Scrum", "Kanban", "Sprints"],
    resources: [
      { type: "video", title: "Agile pour les non-devs", duration: "25 min" },
      { type: "video", title: "Kanban — Organiser le travail admin", duration: "20 min" },
      { type: "video", title: "Rétrospectives efficaces", duration: "15 min" },
      { type: "pdf", title: "Template board Kanban admin" },
    ],
  },
];

// ─── Level config ────────────────────────────────────────────────────────────

const levelConfig = {
  debutant: { label: "Débutant", color: "text-emerald-500", bg: "bg-emerald-500/10" },
  intermediaire: { label: "Intermédiaire", color: "text-amber-500", bg: "bg-amber-500/10" },
  avance: { label: "Avancé", color: "text-red-500", bg: "bg-red-500/10" },
};

// ═══════════════════════════════════════════════════════════════════════════════

export function AdminFormationPage() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFormation, setSelectedFormation] = useState<Formation | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState("automation");
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newLevel, setNewLevel] = useState<"debutant" | "intermediaire" | "avance">("debutant");
  const [newInstructor, setNewInstructor] = useState("");
  const [newUploadFiles, setNewUploadFiles] = useState<string[]>([]);
  const [newVideoMethod, setNewVideoMethod] = useState<"url" | "upload">("url");
  const [playingVideo, setPlayingVideo] = useState<{ title: string; url?: string; index: number } | null>(null);
  // Dynamic categories
  const [dynamicCategories, setDynamicCategories] = useState<Category[]>(categories);
  const [showNewCatModal, setShowNewCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState(0);
  const [levelFilter, setLevelFilter] = useState<string | null>(null);
  const [allFormations, setAllFormations] = useState<Formation[]>(formations);
  const [formationProgress, setFormationProgress] = useState<Record<string, number>>(
    Object.fromEntries(formations.map(f => [f.id, f.progress]))
  );

  const filteredFormations = allFormations.filter(f => {
    if (activeCategory !== "all" && f.category !== activeCategory) return false;
    if (levelFilter && f.level !== levelFilter) return false;
    if (searchQuery && !f.title.toLowerCase().includes(searchQuery.toLowerCase()) && !f.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))) return false;
    return true;
  });

  const totalHours = allFormations.reduce((acc, f) => acc + parseFloat(f.duration), 0);
  const completedCount = allFormations.filter(f => f.completed).length;
  const avgProgress = Math.round(allFormations.reduce((acc, f) => acc + f.progress, 0) / formations.length);

  return (
    <div className="space-y-5">

      {/* ══ HERO ════════════════════════════════════════════════════ */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-6 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 left-20 h-40 w-40 rounded-full bg-amber-400/15 blur-2xl" />
        <div className="pointer-events-none absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "24px 24px" }} />

        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 shadow-lg">
              <GraduationCapIcon className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Formation Admin</h1>
              <p className="text-sm text-white/70 mt-0.5">Centre de formation interne — Montez en compétences avec votre équipe</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-8">
            {[
              { label: "Formations", value: formations.length, icon: "📚" },
              { label: "Terminées", value: completedCount, icon: "✅" },
              { label: "Heures", value: `${Math.round(totalHours)}h`, icon: "⏱️" },
              { label: "Progression", value: `${avgProgress}%`, icon: "📈" },
            ].map(s => (
              <div key={s.label} className="text-center">
                <div className="text-2xl font-bold">{s.value}</div>
                <div className="text-[10px] text-white/60 flex items-center gap-1 justify-center">{s.icon} {s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══ SEARCH + FILTERS ════════════════════════════════════════ */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Rechercher une formation, un tag..." className="pl-9" />
        </div>
        <div className="flex items-center gap-1.5">
          <FilterIcon className="h-3.5 w-3.5 text-muted-foreground" />
          {(["debutant", "intermediaire", "avance"] as const).map(lvl => (
            <button key={lvl} onClick={() => setLevelFilter(levelFilter === lvl ? null : lvl)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition-all ${levelFilter === lvl ? `${levelConfig[lvl].bg} ${levelConfig[lvl].color}` : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}>
              {levelConfig[lvl].label}
            </button>
          ))}
        </div>
        <Button size="sm" className="gap-1.5 ml-auto" onClick={() => setShowAddModal(true)}>
          <PlusIcon className="h-3.5 w-3.5" /> Ajouter
        </Button>
      </div>

      {/* ══ CATEGORIES ══════════════════════════════════════════════ */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {dynamicCategories.map(cat => (
          <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium whitespace-nowrap transition-all ${activeCategory === cat.id
              ? "bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/25"
              : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}>
            <cat.icon className="h-3.5 w-3.5" />
            {cat.name}
            {cat.id !== "all" && <span className="text-[10px] opacity-70">({cat.count})</span>}
          </button>
        ))}
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={() => setShowNewCatModal(true)}
          className="flex items-center gap-1.5 rounded-full border-2 border-dashed border-border/60 px-4 py-2 text-xs font-medium text-muted-foreground hover:border-primary/40 hover:text-primary transition-all whitespace-nowrap">
          <PlusIcon className="h-3.5 w-3.5" /> Catégorie
        </motion.button>
      </div>

      {/* ══ NEW CATEGORY MODAL ══════════════════════════════════════ */}
      <AnimatePresence>
        {showNewCatModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setShowNewCatModal(false)}>
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border bg-background shadow-2xl overflow-hidden">
              <div className="bg-gradient-to-r from-violet-500/10 to-pink-500/10 border-b px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/20">
                    <PlusIcon className="h-4 w-4 text-violet-500" />
                  </div>
                  <h2 className="font-semibold text-sm">Nouvelle catégorie</h2>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setShowNewCatModal(false)}><XIcon className="h-4 w-4" /></Button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Nom de la catégorie <span className="text-red-500">*</span></label>
                  <Input value={newCatName} onChange={e => setNewCatName(e.target.value)} placeholder="Ex: DevOps, Marketing, RH..." className="mt-1.5" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-2 block">Icône & couleur</label>
                  <div className="grid grid-cols-4 gap-2">
                    {([
                      { icon: ZapIcon, color: "text-amber-500", bg: "bg-amber-500/10", label: "Automatisation" },
                      { icon: BrainCircuitIcon, color: "text-violet-500", bg: "bg-violet-500/10", label: "IA" },
                      { icon: ShieldCheckIcon, color: "text-red-500", bg: "bg-red-500/10", label: "Sécurité" },
                      { icon: DatabaseIcon, color: "text-blue-500", bg: "bg-blue-500/10", label: "Data" },
                      { icon: CodeIcon, color: "text-emerald-500", bg: "bg-emerald-500/10", label: "Dev" },
                      { icon: PaletteIcon, color: "text-pink-500", bg: "bg-pink-500/10", label: "Design" },
                      { icon: TargetIcon, color: "text-cyan-500", bg: "bg-cyan-500/10", label: "Gestion" },
                      { icon: MessageSquareIcon, color: "text-indigo-500", bg: "bg-indigo-500/10", label: "Comm." },
                    ]).map((opt, i) => (
                      <motion.button key={i} whileTap={{ scale: 0.92 }}
                        onClick={() => setNewCatIcon(i)}
                        className={`flex flex-col items-center gap-1 rounded-xl border-2 p-2.5 transition-all ${newCatIcon === i ? `${opt.bg} border-current ${opt.color} shadow-sm` : "border-border/50 text-muted-foreground hover:border-border"}`}>
                        <opt.icon className="h-5 w-5" />
                        <span className="text-[9px] font-medium">{opt.label}</span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3 border-t px-6 py-4">
                <Button variant="outline" onClick={() => setShowNewCatModal(false)}>Annuler</Button>
                <Button disabled={!newCatName.trim()} onClick={() => {
                  const iconOpts = [
                    { icon: ZapIcon, color: "text-amber-500", bg: "bg-amber-500/10" },
                    { icon: BrainCircuitIcon, color: "text-violet-500", bg: "bg-violet-500/10" },
                    { icon: ShieldCheckIcon, color: "text-red-500", bg: "bg-red-500/10" },
                    { icon: DatabaseIcon, color: "text-blue-500", bg: "bg-blue-500/10" },
                    { icon: CodeIcon, color: "text-emerald-500", bg: "bg-emerald-500/10" },
                    { icon: PaletteIcon, color: "text-pink-500", bg: "bg-pink-500/10" },
                    { icon: TargetIcon, color: "text-cyan-500", bg: "bg-cyan-500/10" },
                    { icon: MessageSquareIcon, color: "text-indigo-500", bg: "bg-indigo-500/10" },
                  ];
                  const opt = iconOpts[newCatIcon];
                  const newCat: Category = {
                    id: `cat-${Date.now()}`,
                    name: newCatName.trim(),
                    icon: opt.icon,
                    color: opt.color,
                    bg: opt.bg,
                    count: 0,
                  };
                  setDynamicCategories(prev => [...prev, newCat]);
                  toast.success(`Catégorie "${newCatName}" créée`);
                  setNewCatName("");
                  setNewCatIcon(0);
                  setShowNewCatModal(false);
                }} className="gap-1.5 bg-gradient-to-r from-violet-500 to-purple-600 border-0">
                  <CheckIcon className="h-4 w-4" /> Créer
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══ FEATURED ════════════════════════════════════════════════ */}
      {activeCategory === "all" && !searchQuery && !levelFilter && (
        <div>
          <h2 className="text-sm font-semibold mb-3 flex items-center gap-2"><StarIcon className="h-4 w-4 text-amber-500" /> Formations en vedette</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allFormations.filter(f => f.isFeatured).map((f, i) => {
              const cat = dynamicCategories.find(c => c.id === f.category);
              return (
                <motion.div key={f.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                  <Card className="border-0 overflow-hidden shadow-lg cursor-pointer group hover:-translate-y-1 transition-all"
                    onClick={() => setSelectedFormation(f)}>
                    <div className="bg-gradient-to-r from-violet-500/10 via-purple-500/5 to-pink-500/10 p-5">
                      <div className="flex items-start gap-4">
                        <div className="text-4xl">{f.thumbnail}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            {f.isNew && <Badge className="bg-emerald-500 text-white text-[9px] h-4">Nouveau</Badge>}
                            <Badge className={`${cat?.bg} ${cat?.color} text-[9px] h-4`}>{cat?.name}</Badge>
                            <Badge className={`${levelConfig[f.level].bg} ${levelConfig[f.level].color} text-[9px] h-4`}>{levelConfig[f.level].label}</Badge>
                          </div>
                          <h3 className="font-bold text-base group-hover:text-primary transition-colors">{f.title}</h3>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{f.description}</p>
                          <div className="flex items-center gap-4 mt-3">
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1"><ClockIcon className="h-3 w-3" /> {f.duration}</span>
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1"><PlayCircleIcon className="h-3 w-3" /> {f.modules} modules</span>
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1"><UsersIcon className="h-3 w-3" /> {f.enrolled} inscrits</span>
                            <span className="text-[10px] text-amber-500 flex items-center gap-1"><StarIcon className="h-3 w-3 fill-amber-500" /> {f.rating}</span>
                          </div>
                          {/* Progress bar */}
                          <div className="mt-3">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] text-muted-foreground">{formationProgress[f.id] || f.progress}% terminé</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                              <motion.div initial={{ width: 0 }} animate={{ width: `${formationProgress[f.id] || f.progress}%` }} transition={{ duration: 1 }}
                                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══ FORMATIONS GRID ═════════════════════════════════════════ */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold">{activeCategory === "all" ? "Toutes les formations" : dynamicCategories.find(c => c.id === activeCategory)?.name} ({filteredFormations.length})</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFormations.map((f, i) => {
            const cat = dynamicCategories.find(c => c.id === f.category);
            const progress = formationProgress[f.id] || f.progress;
            return (
              <motion.div key={f.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className="border-border/50 overflow-hidden cursor-pointer group hover:shadow-lg hover:-translate-y-0.5 transition-all h-full"
                  onClick={() => setSelectedFormation(f)}>
                  <CardContent className="p-0 flex flex-col h-full">
                    {/* Top color bar */}
                    <div className={`h-1 ${cat?.bg?.replace("/10", "") || "bg-primary"}`} />
                    <div className="p-4 flex-1 flex flex-col">
                      {/* Header */}
                      <div className="flex items-start gap-3 mb-3">
                        <div className={`text-2xl flex-shrink-0 flex h-11 w-11 items-center justify-center rounded-xl ${cat?.bg}`}>{f.thumbnail}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                            {f.isNew && <Badge className="bg-emerald-500 text-white text-[9px] h-4 px-1.5">New</Badge>}
                            <Badge className={`${levelConfig[f.level].bg} ${levelConfig[f.level].color} text-[9px] h-4`}>{levelConfig[f.level].label}</Badge>
                          </div>
                          <h3 className="text-sm font-semibold leading-tight group-hover:text-primary transition-colors">{f.title}</h3>
                        </div>
                      </div>
                      {/* Description */}
                      <p className="text-[11px] text-muted-foreground line-clamp-2 mb-3 flex-1">{f.description}</p>
                      {/* Meta */}
                      <div className="flex items-center gap-3 mb-3 text-[10px] text-muted-foreground">
                        <span className="flex items-center gap-1"><ClockIcon className="h-3 w-3" /> {f.duration}</span>
                        <span className="flex items-center gap-1"><PlayCircleIcon className="h-3 w-3" /> {f.modules} mod.</span>
                        <span className="flex items-center gap-1 text-amber-500"><StarIcon className="h-3 w-3 fill-amber-500" /> {f.rating}</span>
                      </div>
                      {/* Progress */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] text-muted-foreground">{progress}%</span>
                          {f.completed && <Badge className="bg-emerald-500/10 text-emerald-500 text-[9px] h-4 gap-0.5"><CheckCircle2Icon className="h-2.5 w-2.5" /> Terminé</Badge>}
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                          <div className={`h-full rounded-full transition-all ${f.completed ? "bg-emerald-500" : "bg-gradient-to-r from-violet-500 to-pink-500"}`} style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                    </div>
                    {/* Footer */}
                    <div className="border-t px-4 py-2.5 flex items-center justify-between bg-muted/20">
                      <div className="flex items-center gap-2">
                        <div className="h-5 w-5 rounded-full bg-violet-500 flex items-center justify-center text-[7px] font-bold text-white">
                          {f.instructor.split(" ").map(w => w[0]).join("")}
                        </div>
                        <span className="text-[10px] text-muted-foreground">{f.instructor}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1"><UsersIcon className="h-3 w-3" /> {f.enrolled}</span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
        {filteredFormations.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed py-16 text-center">
            <GraduationCapIcon className="mx-auto h-10 w-10 text-muted-foreground/30" />
            <p className="mt-2 text-sm text-muted-foreground">Aucune formation trouvée</p>
          </div>
        )}
      </div>

      {/* ══ FORMATION DETAIL MODAL ══════════════════════════════════ */}
      <AnimatePresence>
        {selectedFormation && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto pt-[5vh]"
            onClick={() => { setSelectedFormation(null); setPlayingVideo(null); }}>
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-3xl rounded-2xl border bg-background shadow-2xl overflow-hidden mb-10">
              {/* Header */}
              <div className="bg-gradient-to-r from-violet-500/10 via-purple-500/5 to-pink-500/10 border-b px-6 py-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="text-4xl">{selectedFormation.thumbnail}</div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        {selectedFormation.isNew && <Badge className="bg-emerald-500 text-white text-[9px]">Nouveau</Badge>}
                        <Badge className={`${levelConfig[selectedFormation.level].bg} ${levelConfig[selectedFormation.level].color} text-[9px]`}>{levelConfig[selectedFormation.level].label}</Badge>
                        <Badge variant="outline" className="text-[9px]">{dynamicCategories.find(c => c.id === selectedFormation.category)?.name}</Badge>
                      </div>
                      <h2 className="text-lg font-bold">{selectedFormation.title}</h2>
                      <p className="text-xs text-muted-foreground mt-1">{selectedFormation.description}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1"><ClockIcon className="h-3.5 w-3.5" /> {selectedFormation.duration}</span>
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1"><PlayCircleIcon className="h-3.5 w-3.5" /> {selectedFormation.modules} modules</span>
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1"><UsersIcon className="h-3.5 w-3.5" /> {selectedFormation.enrolled} inscrits</span>
                        <span className="text-[11px] text-amber-500 flex items-center gap-1"><StarIcon className="h-3.5 w-3.5 fill-amber-500" /> {selectedFormation.rating}/5</span>
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => { setSelectedFormation(null); setPlayingVideo(null); }}><XIcon className="h-4 w-4" /></Button>
                </div>
                {/* Instructor */}
                <div className="flex items-center gap-2 mt-4 p-2.5 rounded-xl bg-background/60 border border-border/50 w-fit">
                  <div className="h-8 w-8 rounded-full bg-violet-500 flex items-center justify-center text-[10px] font-bold text-white">
                    {selectedFormation.instructor.split(" ").map(w => w[0]).join("")}
                  </div>
                  <div>
                    <p className="text-xs font-semibold">{selectedFormation.instructor}</p>
                    <p className="text-[10px] text-muted-foreground">{selectedFormation.instructorRole}</p>
                  </div>
                </div>
              </div>

              {/* Progress */}
              <div className="px-6 py-4 border-b">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold">Votre progression</span>
                  <span className="text-sm font-bold text-primary">{formationProgress[selectedFormation.id] || selectedFormation.progress}%</span>
                </div>
                <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${formationProgress[selectedFormation.id] || selectedFormation.progress}%` }} transition={{ duration: 1 }}
                    className={`h-full rounded-full ${selectedFormation.completed ? "bg-emerald-500" : "bg-gradient-to-r from-violet-500 to-pink-500"}`} />
                </div>
              </div>

              {/* Video Player */}
              <AnimatePresence>
                {playingVideo && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                    className="border-b">
                    <div className="relative bg-black">
                      {/* Close button */}
                      <Button variant="ghost" size="icon"
                        className="absolute top-3 right-3 z-10 h-8 w-8 bg-black/50 hover:bg-black/70 text-white rounded-full"
                        onClick={() => setPlayingVideo(null)}>
                        <XIcon className="h-4 w-4" />
                      </Button>
                      {/* Video area */}
                      <div className="aspect-video w-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 relative overflow-hidden">
                        {/* Decorative elements */}
                        <div className="pointer-events-none absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "32px 32px" }} />
                        <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-violet-500/20 blur-3xl" />
                        <div className="pointer-events-none absolute -left-20 -bottom-20 h-60 w-60 rounded-full bg-pink-500/15 blur-3xl" />

                        {/* Play animation */}
                        <div className="relative flex flex-col items-center gap-4">
                          <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity }}
                            className="flex h-20 w-20 items-center justify-center rounded-full bg-white/10 backdrop-blur-sm border border-white/20">
                            <motion.div animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                              className="absolute inset-0 rounded-full border-2 border-transparent border-t-violet-400 border-r-pink-400" />
                            <PlayCircleIcon className="h-10 w-10 text-white ml-0.5" />
                          </motion.div>
                          <div className="text-center">
                            <p className="text-white font-semibold text-sm">{playingVideo.title}</p>
                            <p className="text-white/40 text-[11px] mt-1">Module {playingVideo.index + 1} · Lecture en cours...</p>
                          </div>
                          {/* Simulated progress */}
                          <div className="w-64">
                            <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                              <motion.div initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 30, ease: "linear" }}
                                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
                            </div>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[10px] text-white/30 font-mono">00:00</span>
                              <span className="text-[10px] text-white/30 font-mono">{selectedFormation.resources[playingVideo.index]?.duration || "--:--"}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    {/* Now playing bar */}
                    <div className="flex items-center gap-3 px-6 py-2.5 bg-violet-500/5 border-b border-violet-500/10">
                      <motion.span animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 1.5, repeat: Infinity }}
                        className="h-2 w-2 rounded-full bg-violet-500" />
                      <span className="text-xs font-medium text-violet-600">En lecture</span>
                      <span className="text-xs text-muted-foreground flex-1 truncate">{playingVideo.title}</span>
                      <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1" onClick={() => {
                        const nextIdx = playingVideo.index + 1;
                        const nextRes = selectedFormation.resources[nextIdx];
                        if (nextRes && nextRes.type === "video") {
                          setPlayingVideo({ title: nextRes.title, url: nextRes.url, index: nextIdx });
                          setFormationProgress(prev => ({ ...prev, [selectedFormation.id]: Math.min(100, (prev[selectedFormation.id] || selectedFormation.progress) + 10) }));
                        } else {
                          toast.info("Dernière vidéo atteinte");
                        }
                      }}>
                        Suivant <ChevronRightIcon className="h-3 w-3" />
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Resources / Modules */}
              <div className="px-6 py-5">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <PlayCircleIcon className="h-4 w-4 text-violet-500" /> Contenu de la formation ({selectedFormation.resources.length})
                </h3>
                <div className="space-y-2">
                  {selectedFormation.resources.map((res, ri) => {
                    const isPlaying = playingVideo?.index === ri;
                    return (
                      <motion.div key={ri} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: ri * 0.05 }}
                        className={`flex items-center gap-3 rounded-xl border p-3 transition-all cursor-pointer group ${isPlaying
                          ? "border-violet-500/40 bg-violet-500/5 shadow-sm"
                          : "border-border/50 hover:bg-muted/30 hover:border-primary/20"}`}
                        onClick={() => {
                          if (res.type === "video") {
                            setPlayingVideo({ title: res.title, url: res.url, index: ri });
                            setFormationProgress(prev => ({ ...prev, [selectedFormation.id]: Math.min(100, (prev[selectedFormation.id] || selectedFormation.progress) + 10) }));
                          }
                        }}>
                        {/* Icon */}
                        <div className={`flex h-9 w-9 items-center justify-center rounded-xl flex-shrink-0 ${isPlaying ? "bg-violet-500 text-white" : res.type === "video" ? "bg-violet-500/10" : res.type === "pdf" ? "bg-red-500/10" : res.type === "exercise" ? "bg-emerald-500/10" : "bg-blue-500/10"}`}>
                          {isPlaying ? (
                            <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1, repeat: Infinity }}>
                              <VideoIcon className="h-4 w-4" />
                            </motion.div>
                          ) : res.type === "video" ? <PlayCircleIcon className="h-4 w-4 text-violet-500" /> :
                           res.type === "pdf" ? <FileTextIcon className="h-4 w-4 text-red-500" /> :
                           res.type === "exercise" ? <TargetIcon className="h-4 w-4 text-emerald-500" /> :
                           <LinkIcon className="h-4 w-4 text-blue-500" />}
                        </div>
                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium transition-colors ${isPlaying ? "text-violet-600" : "group-hover:text-primary"}`}>{res.title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            {isPlaying && (
                              <Badge className="bg-violet-500 text-white text-[9px] h-4 gap-0.5 animate-pulse">
                                <VideoIcon className="h-2.5 w-2.5" /> En lecture
                              </Badge>
                            )}
                            <Badge variant="outline" className="text-[9px] h-4 capitalize">{res.type === "exercise" ? "Exercice" : res.type.toUpperCase()}</Badge>
                            {res.duration && <span className="text-[10px] text-muted-foreground">{res.duration}</span>}
                          </div>
                        </div>
                        {/* Action */}
                        {res.type === "video" && !isPlaying && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                            <PlayCircleIcon className="h-4 w-4 text-primary" />
                          </Button>
                        )}
                        {res.type === "link" && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                            <ExternalLinkIcon className="h-4 w-4" />
                          </Button>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Tags */}
              <div className="px-6 pb-5">
                <div className="flex flex-wrap gap-1.5">
                  {selectedFormation.tags.map(tag => (
                    <span key={tag} className="rounded-full bg-muted/50 border border-border/50 px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground">{tag}</span>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="border-t px-6 py-4 flex items-center justify-between bg-muted/20">
                <Button variant="outline" onClick={() => setSelectedFormation(null)}>Fermer</Button>
                <Button className="gap-1.5 bg-gradient-to-r from-violet-500 to-purple-600 border-0"
                  onClick={() => { toast.success("Continuer la formation"); }}>
                  <PlayCircleIcon className="h-4 w-4" /> {selectedFormation.completed ? "Revoir" : "Continuer"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══ ADD FORMATION MODAL ═════════════════════════════════════ */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto pt-[5vh]"
            onClick={() => setShowAddModal(false)}>
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-2xl rounded-2xl border bg-background shadow-2xl overflow-hidden mb-10">
              {/* Header */}
              <div className="bg-gradient-to-r from-violet-500/10 to-pink-500/10 border-b px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/20"><GraduationCapIcon className="h-4 w-4 text-violet-500" /></div>
                  <div>
                    <h2 className="font-semibold">Ajouter une formation</h2>
                    <p className="text-[10px] text-muted-foreground">Créez une nouvelle formation pour votre équipe</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setShowAddModal(false)}><XIcon className="h-4 w-4" /></Button>
              </div>

              <div className="p-6 space-y-5">

                {/* ── Section 1: Infos de base ── */}
                <div className="rounded-2xl border border-border/60 bg-muted/20 p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">1</div>
                    <span className="text-sm font-semibold">Informations</span>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Titre de la formation <span className="text-red-500">*</span></label>
                    <Input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Ex: Maîtriser Docker pour admins" className="mt-1.5" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Description</label>
                    <Textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="Décrivez le contenu, les objectifs et ce que l'équipe va apprendre..." className="mt-1.5 resize-none" rows={3} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Formateur</label>
                      <Input value={newInstructor} onChange={e => setNewInstructor(e.target.value)} placeholder="Nom du formateur" className="mt-1.5" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Niveau</label>
                      <div className="flex gap-1.5">
                        {(["debutant", "intermediaire", "avance"] as const).map(lvl => (
                          <button key={lvl} onClick={() => setNewLevel(lvl)}
                            className={`flex-1 rounded-lg border py-2 text-[11px] font-medium text-center transition-all ${newLevel === lvl
                              ? `${levelConfig[lvl].bg} ${levelConfig[lvl].color} border-current shadow-sm`
                              : "border-border/50 text-muted-foreground hover:border-border"}`}>
                            {levelConfig[lvl].label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Section 2: Catégorie ── */}
                <div className="rounded-2xl border border-border/60 bg-muted/20 p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">2</div>
                    <span className="text-sm font-semibold">Catégorie</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {dynamicCategories.filter(c => c.id !== "all").map(cat => (
                      <motion.button key={cat.id} whileTap={{ scale: 0.95 }}
                        onClick={() => setNewCategory(cat.id)}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 transition-all ${newCategory === cat.id
                          ? `${cat.bg} border-current ${cat.color} shadow-sm`
                          : "border-border/50 text-muted-foreground hover:border-border"}`}>
                        <cat.icon className="h-5 w-5" />
                        <span className="text-[10px] font-medium text-center leading-tight">{cat.name}</span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* ── Section 3: Vidéo ── */}
                <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-500/15 text-[10px] font-bold text-violet-600">3</div>
                    <span className="text-sm font-semibold">Contenu vidéo</span>
                    <span className="ml-auto text-[10px] text-muted-foreground bg-violet-500/10 px-2 py-0.5 rounded-full">Optionnel</span>
                  </div>

                  {/* Method toggle */}
                  <div className="flex items-center gap-1 rounded-xl border border-border/60 bg-background p-1">
                    <button onClick={() => setNewVideoMethod("url")}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all ${newVideoMethod === "url" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                      <LinkIcon className="h-3.5 w-3.5" /> Lien URL
                    </button>
                    <button onClick={() => setNewVideoMethod("upload")}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all ${newVideoMethod === "upload" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                      <UploadCloudIcon className="h-3.5 w-3.5" /> Upload fichier
                    </button>
                  </div>

                  <AnimatePresence mode="wait">
                    {newVideoMethod === "url" ? (
                      <motion.div key="url" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
                        <Input value={newVideoUrl} onChange={e => setNewVideoUrl(e.target.value)}
                          placeholder="https://youtube.com/watch?v=... ou https://vimeo.com/..."
                          className="bg-background" />
                        <div className="flex items-center gap-3 mt-2">
                          {["YouTube", "Vimeo", "Loom", "Drive"].map(p => (
                            <span key={p} className="text-[9px] text-muted-foreground/60 flex items-center gap-1">
                              <span className="h-1 w-1 rounded-full bg-muted-foreground/30" /> {p}
                            </span>
                          ))}
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div key="upload" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}
                        className="space-y-2">
                        {/* Uploaded files list */}
                        {newUploadFiles.length > 0 && (
                          <div className="space-y-1.5">
                            {newUploadFiles.map((fileName, fi) => (
                              <motion.div key={fi} initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
                                className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-background p-2.5">
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/10 flex-shrink-0">
                                  <FileVideoIcon className="h-4 w-4 text-violet-500" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-medium truncate">{fileName}</p>
                                  <p className="text-[9px] text-emerald-500 flex items-center gap-1"><CheckIcon className="h-2.5 w-2.5" /> Prêt · Module {fi + 1}</p>
                                </div>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500 hover:bg-red-500/10"
                                  onClick={() => setNewUploadFiles(prev => prev.filter((_, i) => i !== fi))}>
                                  <XIcon className="h-3 w-3" />
                                </Button>
                              </motion.div>
                            ))}
                            <p className="text-[10px] text-muted-foreground text-center">{newUploadFiles.length} vidéo{newUploadFiles.length > 1 ? "s" : ""} · {newUploadFiles.length} module{newUploadFiles.length > 1 ? "s" : ""}</p>
                          </div>
                        )}
                        {/* Drop zone — always visible */}
                        <label className="flex items-center gap-3 rounded-xl border-2 border-dashed border-violet-500/30 p-4 cursor-pointer hover:border-violet-500/60 hover:bg-violet-500/5 transition-all">
                          <input type="file" accept="video/*,.mp4,.webm,.mov,.avi" multiple className="hidden"
                            onChange={e => {
                              const files = e.target.files;
                              if (files) {
                                const names = Array.from(files).map(f => f.name);
                                setNewUploadFiles(prev => [...prev, ...names]);
                                toast.success(`${names.length} vidéo${names.length > 1 ? "s" : ""} ajoutée${names.length > 1 ? "s" : ""}`);
                              }
                              e.target.value = "";
                            }} />
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 flex-shrink-0">
                            <UploadCloudIcon className="h-5 w-5 text-violet-500" />
                          </div>
                          <div>
                            <p className="text-xs font-medium">{newUploadFiles.length > 0 ? "Ajouter d'autres vidéos" : "Cliquez pour uploader des vidéos"}</p>
                            <p className="text-[9px] text-muted-foreground">MP4, WebM, MOV, AVI — Max 500 Mo par fichier — Sélection multiple</p>
                          </div>
                          <PlusIcon className="h-4 w-4 text-violet-400 ml-auto" />
                        </label>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Footer */}
              <div className="sticky bottom-0 flex items-center justify-between border-t bg-background/95 backdrop-blur-sm px-6 py-4">
                <p className="text-[10px] text-muted-foreground">
                  {newTitle.trim() ? <span className="text-foreground font-medium">&ldquo;{newTitle}&rdquo;</span> : "Remplissez au minimum le titre"}
                  {newCategory && dynamicCategories.find(c => c.id === newCategory) && (
                    <span> → <span className="text-primary">{dynamicCategories.find(c => c.id === newCategory)?.name}</span></span>
                  )}
                </p>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setShowAddModal(false)}>Annuler</Button>
                  <Button disabled={!newTitle.trim()} onClick={() => {
                    const newFormation: Formation = {
                      id: `f-${Date.now()}`,
                      title: newTitle.trim(),
                      description: newDesc.trim() || "Aucune description",
                      category: newCategory,
                      thumbnail: dynamicCategories.find(c => c.id === newCategory)?.name.slice(0, 2) === "Au" ? "🔄" : "📖",
                      duration: "0h",
                      modules: newUploadFiles.length || (newVideoUrl ? 1 : 0),
                      level: newLevel,
                      instructor: newInstructor.trim() || "Équipe Admin",
                      instructorRole: "Formateur",
                      progress: 0,
                      completed: false,
                      rating: 0,
                      enrolled: 0,
                      tags: [dynamicCategories.find(c => c.id === newCategory)?.name || "Autre"],
                      isNew: true,
                      resources: [
                        ...(newVideoUrl ? [{ type: "video" as const, title: newTitle.trim(), duration: "À définir", url: newVideoUrl }] : []),
                        ...newUploadFiles.map(f => ({ type: "video" as const, title: f, duration: "À définir" })),
                      ],
                    };
                    setAllFormations(prev => [newFormation, ...prev]);
                    setFormationProgress(prev => ({ ...prev, [newFormation.id]: 0 }));
                    // Update category count
                    setDynamicCategories(prev => prev.map(c => c.id === newCategory ? { ...c, count: c.count + 1 } : c));
                    toast.success(`Formation "${newTitle}" créée`);
                    setShowAddModal(false);
                    setNewTitle(""); setNewDesc(""); setNewVideoUrl(""); setNewInstructor(""); setNewUploadFiles([]); setNewLevel("debutant"); setNewVideoMethod("url");
                  }} className="gap-1.5 bg-gradient-to-r from-violet-500 to-purple-600 border-0 px-5">
                    <CheckIcon className="h-4 w-4" /> Créer la formation
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
