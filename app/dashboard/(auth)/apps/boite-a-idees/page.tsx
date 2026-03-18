"use client";

import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";
import {
  SparklesIcon,
  HeartIcon,
  MessageCircleIcon,
  SearchIcon,
  PlusIcon,
  TrendingUpIcon,
  ClockIcon,
  BookmarkIcon,
  ShareIcon,
  XIcon,
  SendIcon,
  ChevronRightIcon,
  ZapIcon,
  LightbulbIcon,
  RocketIcon,
  StarIcon,
  UsersIcon,
  ArrowUpIcon,
  FilterIcon,
  CheckIcon,
  FlameIcon,
  BrainCircuitIcon,
  TagIcon,
  EyeIcon,
  CornerDownRightIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

// ─── Types ─────────────────────────────────────────────────────────────────────

type IdeaCategory = "all" | "ia" | "automatisation" | "ux" | "integration" | "analytics" | "securite";
type IdeaStatus = "trending" | "new" | "hot" | "reviewed" | "implemented";
type ExpertiseLevel = "debutant" | "intermediaire" | "avance" | "expert";

const levelConfig: Record<ExpertiseLevel, { label: string; color: string; icon: string }> = {
  debutant: { label: "Débutant", color: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400", icon: "🌱" },
  intermediaire: { label: "Intermédiaire", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", icon: "⚡" },
  avance: { label: "Avancé", color: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400", icon: "🔥" },
  expert: { label: "Expert", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400", icon: "👑" },
};

interface Idea {
  id: string;
  title: string;
  summary: string;
  fullContent: string;
  author: { name: string; role: string; initials: string; color: string; level: ExpertiseLevel };
  category: Exclude<IdeaCategory, "all">;
  tags: string[];
  likes: number;
  comments: number;
  views: number;
  date: string;
  status: IdeaStatus;
  gradient: string;
  icon: React.ElementType;
  iconBg: string;
  beforeTime?: string;
  afterTime?: string;
  aiSummary?: string;
  likedByMe?: boolean;
  savedByMe?: boolean;
}

// ─── Data ──────────────────────────────────────────────────────────────────────

const ideas: Idea[] = [
  {
    id: "idea-1",
    title: "Assistant IA qui anticipe les tâches répétitives avant que tu les demandes",
    summary: "Un moteur prédictif qui analyse tes patterns d'usage pour suggérer des automatisations au bon moment.",
    fullContent: `## Le problème\n\nChaque semaine, on répète les mêmes séquences d'actions : générer un rapport, envoyer un récap Slack, mettre à jour le CRM. Ces tâches sont prévisibles, mais on les fait manuellement par habitude.\n\n## L'idée\n\nDévelopper un moteur d'analyse comportementale intégré à Jaido qui :\n\n- **Détecte les patterns** : si tu fais A → B → C trois fois, il propose de l'automatiser\n- **Anticipe les actions** : basé sur le jour, l'heure, et le contexte, il prépare les tâches avant que tu arrives\n- **S'améliore en continu** : feedback positif/négatif pour affiner les prédictions\n\n## Impact attendu\n\nGain de temps estimé : **2h/semaine** par utilisateur. Réduction des erreurs humaines de **40%**.`,
    author: { name: "Sofia Martin", role: "Product Manager", initials: "SM", color: "bg-violet-500", level: "expert" as ExpertiseLevel },
    category: "ia",
    tags: ["IA", "Prédiction", "Productivité"],
    likes: 114,
    comments: 38,
    views: 892,
    date: "Il y a 2 heures",
    status: "hot",
    gradient: "from-violet-600 via-purple-700 to-indigo-800",
    icon: BrainCircuitIcon,
    iconBg: "bg-violet-500/20",
    beforeTime: "3 Heures",
    afterTime: "5 Minutes",
    aiSummary: "Cette idée propose un moteur prédictif qui analyse les habitudes d'usage pour automatiser proactivement les tâches répétitives. L'approche combine l'analyse comportementale, la détection de patterns et l'apprentissage continu via feedback. Impact estimé : 2h gagnées par semaine par utilisateur avec 40% de réduction des erreurs.",
  },
  {
    id: "idea-2",
    title: "Tableau de bord Analytics en temps réel avec alertes intelligentes",
    summary: "Des insights actionnables avec des alertes qui s'adaptent à ton contexte, pas juste des chiffres bruts.",
    fullContent: `## Contexte\n\nLes dashboards actuels montrent des données, mais ne disent pas *quoi faire*. Les alertes sont trop génériques et créent du bruit.\n\n## Solution proposée\n\n- **Alertes contextuelles** : "Tes conversions ont chuté de 23% depuis hier — c'est lié au changement de prix"\n- **Score de santé global** : indicateur synthétique qui agrège les KPIs critiques\n- **Recommandations IA** : actions prioritaires suggérées chaque matin\n- **Drill-down en 1 clic** : de l'alerte à la cause racine instantanément\n\n## Valeur ajoutée\n\nTransformer un dashboard passif en **copilote actif** qui guide les décisions.`,
    author: { name: "AIA Team", role: "Admin", initials: "AI", color: "bg-emerald-500", level: "expert" as ExpertiseLevel },
    category: "analytics",
    tags: ["Analytics", "Temps réel", "Alertes"],
    likes: 90,
    comments: 35,
    views: 650,
    date: "Il y a 1 jour",
    status: "trending",
    gradient: "from-emerald-500 via-teal-600 to-cyan-700",
    icon: TrendingUpIcon,
    iconBg: "bg-emerald-500/20",
    beforeTime: "4 Heures",
    afterTime: "10 Minutes",
    aiSummary: "Proposition de transformer les dashboards passifs en outils actifs avec des alertes contextuelles intelligentes, un score de santé global et des recommandations IA quotidiennes. L'objectif est de réduire le temps d'analyse en guidant directement les décisions avec des insights actionnables.",
  },
  {
    id: "idea-3",
    title: "Mode Focus : bloquer les distractions et booster la productivité avec l'IA",
    summary: "Un mode Pomodoro intelligent qui s'adapte à ta charge de travail et bloque automatiquement les sources de distraction.",
    fullContent: `## Problème identifié\n\nLes interruptions coûtent en moyenne **23 minutes** de recontextualisation. Les outils de focus actuels sont statiques.\n\n## Vision\n\nUn **Mode Focus IA** qui :\n- Analyse ta charge et suggère des sessions optimales\n- Bloque les notifications non-urgentes automatiquement\n- Regroupe les tâches similaires pour le flux cognitif\n- Génère un rapport de session avec tes accomplissements\n\n## Différenciation\n\nContrairement aux apps Pomodoro classiques, l'adaptation en temps réel selon ton état et ta charge.`,
    author: { name: "Lisa K.", role: "UX Designer", initials: "LK", color: "bg-rose-500", level: "avance" as ExpertiseLevel },
    category: "ux",
    tags: ["Focus", "UX", "Bien-être"],
    likes: 82,
    comments: 76,
    views: 1240,
    date: "Il y a 6 heures",
    status: "trending",
    gradient: "from-rose-500 via-pink-600 to-fuchsia-700",
    icon: ZapIcon,
    iconBg: "bg-rose-500/20",
    beforeTime: "3 Heures",
    afterTime: "15 Minutes",
    aiSummary: "Idée d'un mode focus adaptatif basé sur l'IA qui analyse la charge de travail pour suggérer des sessions optimales, bloque automatiquement les distractions et génère des rapports de productivité. Se distingue des outils Pomodoro classiques par son adaptation en temps réel selon le contexte et l'état de l'utilisateur.",
  },
  {
    id: "idea-4",
    title: "Intégration Slack bidirectionnelle : gérer Jaido depuis Slack",
    summary: "Exécuter des actions Jaido directement depuis Slack sans changer d'outil. Slash commands, bots et résumés automatiques.",
    fullContent: `## Le cas d'usage\n\nTon équipe vit sur Slack. Forcer un switch vers Jaido crée de la friction. Et si Jaido *venait* à toi ?\n\n## Fonctionnalités proposées\n\n- \`/jaido tâche "Appeler le client" @julien vendredi\` — créer une tâche\n- \`/jaido résumé semaine\` — recevoir un résumé IA\n- Bot qui notifie les échéances dans le bon channel\n- Approbations de workflow directement depuis un message Slack\n\n## ROI\n\nRéduction du context-switching estimée à **35%** pour les équipes Slack-first.`,
    author: { name: "Mattias R.", role: "Dev Lead", initials: "MR", color: "bg-blue-500", level: "expert" as ExpertiseLevel },
    category: "integration",
    tags: ["Slack", "Intégration", "Collaboration"],
    likes: 73,
    comments: 38,
    views: 520,
    date: "Il y a 21 heures",
    status: "new",
    gradient: "from-blue-500 via-indigo-600 to-violet-700",
    icon: UsersIcon,
    iconBg: "bg-blue-500/20",
    beforeTime: "2 Heures",
    afterTime: "5 Minutes",
    aiSummary: "Proposition d'intégration bidirectionnelle avec Slack permettant de gérer Jaido via des slash commands, un bot de notifications et des approbations de workflow directement depuis Slack. L'objectif est de réduire le context-switching de 35% pour les équipes Slack-first en amenant Jaido dans leur outil principal.",
  },
  {
    id: "idea-5",
    title: "Générateur automatique de SOP avec l'IA à partir de tes actions",
    summary: "Enregistre ce que tu fais, l'IA le transforme en procédure documentée et partageable en 30 secondes.",
    fullContent: `## Pain point\n\nDocumenter les procédures prend du temps et personne ne le fait. Résultat : dépendance aux personnes clés.\n\n## Solution\n\nUn **enregistreur d'actions** intégré qui :\n1. Capture ta séquence d'actions dans Jaido\n2. L'IA génère une SOP structurée (étapes, captures, conditions)\n3. Tu valides, édites, et partages en 1 clic\n4. La procédure reste vivante et se met à jour automatiquement\n\n## Cas d'usage\n\nOnboarding nouveaux employés, audits, transfert de connaissances.`,
    author: { name: "Hugo P.", role: "Operations", initials: "HP", color: "bg-amber-500", level: "intermediaire" as ExpertiseLevel },
    category: "automatisation",
    tags: ["Documentation", "SOP", "Automatisation"],
    likes: 61,
    comments: 23,
    views: 430,
    date: "Il y a 2 jours",
    status: "reviewed",
    gradient: "from-amber-500 via-orange-600 to-red-700",
    icon: LightbulbIcon,
    iconBg: "bg-amber-500/20",
    beforeTime: "5 Heures",
    afterTime: "30 Secondes",
    aiSummary: "Idée d'un générateur automatique de procédures (SOP) qui enregistre les actions de l'utilisateur et les transforme via IA en documentation structurée partageable. Le système maintient les procédures vivantes en les mettant à jour automatiquement. Cas d'usage principaux : onboarding, audits et transfert de connaissances.",
  },
  {
    id: "idea-6",
    title: "Score de confiance IA : savoir quand faire confiance à l'automatisation",
    summary: "Un indicateur de fiabilité pour chaque action automatisée, avec explication transparente des décisions de l'IA.",
    fullContent: `## Problème\n\nOn hésite à faire confiance à l'IA car on ne sait pas *pourquoi* elle prend une décision. L'opacité freine l'adoption.\n\n## Proposition\n\nChaque action automatisée affiche :\n- **Score de confiance** (0-100%) avec code couleur\n- **Explication** : "Basé sur 47 exécutions similaires avec 98% de succès"\n- **Alternatives suggérées** si le score est faible\n- **Mode supervision** : valider manuellement sous un certain seuil\n\n## Impact\n\nAugmenter la confiance utilisateur = augmenter le taux d'adoption des automatisations.`,
    author: { name: "Nadia B.", role: "AI Ethics", initials: "NB", color: "bg-teal-500", level: "avance" as ExpertiseLevel },
    category: "securite",
    tags: ["IA", "Confiance", "Transparence"],
    likes: 48,
    comments: 19,
    views: 310,
    date: "Il y a 14 heures",
    status: "new",
    gradient: "from-teal-500 via-cyan-600 to-sky-700",
    icon: StarIcon,
    iconBg: "bg-teal-500/20",
    beforeTime: "1 Heure",
    afterTime: "15 Minutes",
    aiSummary: "Proposition d'un système de score de confiance transparent pour chaque action IA, avec explications détaillées des décisions, alternatives suggérées et mode supervision configurable. L'objectif est d'augmenter l'adoption des automatisations en rendant les décisions de l'IA compréhensibles et contrôlables.",
  },
];

const categoryConfig: Record<IdeaCategory, { label: string; color: string }> = {
  all: { label: "Toutes les idées", color: "bg-primary text-primary-foreground" },
  ia: { label: "Intelligence Artificielle", color: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400" },
  automatisation: { label: "Automatisation", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  ux: { label: "Expérience utilisateur", color: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400" },
  integration: { label: "Intégrations", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  analytics: { label: "Analytics", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  securite: { label: "Sécurité", color: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400" },
};

const statusConfig: Record<IdeaStatus, { label: string; color: string }> = {
  hot: { label: "🔥 Hot", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  trending: { label: "📈 Trending", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  new: { label: "✨ Nouveau", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  reviewed: { label: "👁 Reviewed", color: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400" },
  implemented: { label: "✅ Implémenté", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
};

// ─── AI Summary Component ───────────────────────────────────────────────────────

function AISummaryPanel({ text, onClose }: { text: string; onClose: () => void }) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDisplayed("");
    setDone(false);
    let i = 0;
    const interval = setInterval(() => {
      if (i < text.length) {
        setDisplayed(text.slice(0, i + 1));
        i++;
      } else {
        setDone(true);
        clearInterval(interval);
      }
    }, 18);
    return () => clearInterval(interval);
  }, [text]);

  return (
    <div className="relative rounded-2xl border border-violet-200/60 bg-gradient-to-br from-violet-50/80 to-indigo-50/80 p-4 dark:border-violet-800/40 dark:from-violet-950/30 dark:to-indigo-950/30 animate-in slide-in-from-top-2 fade-in duration-300">
      {/* Header */}
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 shadow-sm">
          <SparklesIcon className="size-3 text-white" />
        </div>
        <span className="text-xs font-semibold text-violet-700 dark:text-violet-400">Résumé IA</span>
        {!done && (
          <span className="ml-1 flex gap-0.5">
            {[0,1,2].map(i => (
              <span key={i} className="h-1 w-1 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </span>
        )}
        {done && <span className="ml-auto text-[10px] text-violet-400">Généré par IA</span>}
        <button onClick={onClose} className="ml-auto rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-violet-100 hover:text-foreground dark:hover:bg-violet-900/30">
          <XIcon className="size-3.5" />
        </button>
      </div>

      {/* Text */}
      <p className="text-sm leading-relaxed text-foreground/80">
        {displayed}
        {!done && <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-violet-500 align-middle" />}
      </p>

      {done && (
        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-violet-500 dark:text-violet-400 animate-in fade-in duration-500">
          <CheckIcon className="size-3" />
          Analyse complète · Basé sur le contenu de l&apos;idée
        </div>
      )}
    </div>
  );
}

// ─── Idea Card ─────────────────────────────────────────────────────────────────

function IdeaCard({
  idea,
  featured = false,
  onOpen,
  onLike,
  onSave,
}: {
  idea: Idea;
  featured?: boolean;
  onOpen: (idea: Idea) => void;
  onLike: (id: string) => void;
  onSave: (id: string) => void;
}) {
  const Icon = idea.icon;
  const status = statusConfig[idea.status];
  const cat = categoryConfig[idea.category];

  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-border/50 bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/8 cursor-pointer ${featured ? "md:col-span-2 md:row-span-2" : ""}`}
      onClick={() => onOpen(idea)}
    >
      {/* Thumbnail */}
      <div className={`relative overflow-hidden bg-gradient-to-br ${idea.gradient} ${featured ? "h-52" : "h-36"}`}>
        {/* Before/After badges */}
        {idea.beforeTime && (
          <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
            <ClockIcon className="size-3 text-red-400" />
            AVANT · {idea.beforeTime}
          </div>
        )}
        {idea.afterTime && (
          <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-green-500/90 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
            <CheckIcon className="size-3" />
            APRÈS · {idea.afterTime}
          </div>
        )}

        {/* Central icon */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2 text-center px-4">
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-lg ${featured ? "h-16 w-16" : ""}`}>
              <Icon className={`${featured ? "size-8" : "size-6"} text-white`} />
            </div>
            {featured && (
              <p className="text-sm font-semibold text-white/90 leading-snug max-w-[280px] drop-shadow">
                {idea.title}
              </p>
            )}
          </div>
        </div>

        {/* Hack badge */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
          <LightbulbIcon className="size-2.5" />
          Idée de la semaine
        </div>

        {/* Shimmer on hover */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 -translate-x-full group-hover:translate-x-full transform" />
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        {/* Status + category */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${status.color}`}>
            {status.label}
          </span>
          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${cat.color}`}>
            {cat.label}
          </span>
        </div>

        {/* Title */}
        {!featured && (
          <h3 className="text-sm font-semibold leading-snug line-clamp-2 group-hover:text-primary transition-colors">
            {idea.title}
          </h3>
        )}

        {/* Summary */}
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{idea.summary}</p>

        {/* Author */}
        <div className="mt-auto flex items-center gap-2 pt-2">
          <div className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white ${idea.author.color}`}>
            {idea.author.initials}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium truncate">{idea.author.name}</p>
            <p className="text-[10px] text-muted-foreground">{idea.date}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center justify-between border-t border-border/40 pt-2">
          <div className="flex items-center gap-3">
            <button
              onClick={(e) => { e.stopPropagation(); onLike(idea.id); }}
              className={`flex items-center gap-1 text-[11px] transition-all hover:scale-110 active:scale-95 ${idea.likedByMe ? "text-rose-500" : "text-muted-foreground hover:text-rose-500"}`}
            >
              <HeartIcon className={`size-3.5 transition-all ${idea.likedByMe ? "fill-rose-500" : ""}`} />
              {idea.likes}
            </button>
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <MessageCircleIcon className="size-3.5" />
              {idea.comments}
            </span>
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <EyeIcon className="size-3.5" />
              {idea.views}
            </span>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); onSave(idea.id); }}
            className={`rounded-full p-1 transition-all hover:scale-110 ${idea.savedByMe ? "text-primary" : "text-muted-foreground hover:text-primary"}`}
          >
            <BookmarkIcon className={`size-3.5 ${idea.savedByMe ? "fill-primary" : ""}`} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Idea Modal ────────────────────────────────────────────────────────────────

function IdeaModal({
  idea,
  onClose,
  onLike,
  onSave,
}: {
  idea: Idea;
  onClose: () => void;
  onLike: (id: string) => void;
  onSave: (id: string) => void;
}) {
  const [showSummary, setShowSummary] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [comment, setComment] = useState("");
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const replyInputRef = useRef<HTMLTextAreaElement>(null);
  const [comments, setComments] = useState([
    { id: 1, author: "Thomas D.", initials: "TD", color: "bg-blue-500", text: "Excellente idée ! On en discutait justement la semaine dernière en réunion produit.", time: "il y a 3h", replies: [] as { id: number; author: string; initials: string; color: string; text: string; time: string }[] },
    { id: 2, author: "Camille F.", initials: "CF", color: "bg-rose-500", text: "Le point sur l'adaptation en temps réel est clé. Les outils actuels sont trop rigides.", time: "il y a 1h", replies: [] as { id: number; author: string; initials: string; color: string; text: string; time: string }[] },
  ]);
  const Icon = idea.icon;
  const status = statusConfig[idea.status];

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  function handleSummarize() {
    if (showSummary) { setShowSummary(false); return; }
    setSummarizing(true);
    setTimeout(() => {
      setSummarizing(false);
      setShowSummary(true);
    }, 1200);
  }

  useEffect(() => {
    if (replyingTo !== null && replyInputRef.current) {
      replyInputRef.current.focus();
    }
  }, [replyingTo]);

  function handleComment() {
    if (!comment.trim()) return;
    setComments(prev => [...prev, {
      id: Date.now(),
      author: "Vous",
      initials: "VU",
      color: "bg-primary",
      text: comment,
      time: "à l'instant",
      replies: [],
    }]);
    setComment("");
    toast.success("Commentaire ajouté !");
  }

  function handleReply(commentId: number) {
    if (!replyText.trim()) return;
    setComments(prev => prev.map(c => {
      if (c.id !== commentId) return c;
      return {
        ...c,
        replies: [...c.replies, {
          id: Date.now(),
          author: "Vous",
          initials: "VU",
          color: "bg-primary",
          text: replyText,
          time: "à l'instant",
        }],
      };
    }));
    setReplyText("");
    setReplyingTo(null);
    toast.success("Réponse ajoutée !");
  }

  const lines = idea.fullContent.split("\n").filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose} />

      {/* Modal */}
      <div className="relative z-10 flex h-[95vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl sm:h-[90vh] sm:rounded-3xl bg-background shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
        {/* Hero */}
        <div className={`relative h-40 shrink-0 bg-gradient-to-br ${idea.gradient}`}>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-xl">
              <Icon className="size-8 text-white" />
            </div>
          </div>

          {/* Status badge */}
          <div className="absolute left-4 top-4">
            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm ${status.color}`}>
              {status.label}
            </span>
          </div>

          {/* Actions top-right */}
          <div className="absolute right-4 top-4 flex items-center gap-2">
            {/* ✨ Summarize button */}
            <button
              onClick={handleSummarize}
              disabled={summarizing}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shadow-lg transition-all hover:scale-105 active:scale-95 ${
                showSummary
                  ? "bg-violet-600 text-white"
                  : "bg-white/90 text-foreground hover:bg-white"
              } ${summarizing ? "opacity-70 cursor-wait" : ""}`}
            >
              {summarizing ? (
                <>
                  <span className="flex gap-0.5">
                    {[0,1,2].map(i => (
                      <span key={i} className="h-1 w-1 rounded-full bg-violet-500 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </span>
                  Analyse...
                </>
              ) : (
                <>
                  <SparklesIcon className="size-3.5" />
                  {showSummary ? "Masquer" : "Résumer"}
                </>
              )}
            </button>

            <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-colors hover:bg-white/30">
              <XIcon className="size-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {/* Title & meta */}
            <div className="mb-4">
              <h2 className="text-xl font-bold leading-tight">{idea.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <div className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white ${idea.author.color}`}>
                  {idea.author.initials}
                </div>
                <span className="font-medium text-foreground">{idea.author.name}</span>
                <span>·</span>
                <span>{idea.author.role}</span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${levelConfig[idea.author.level].color}`}>
                  <span>{levelConfig[idea.author.level].icon}</span>
                  {levelConfig[idea.author.level].label}
                </span>
                <span>·</span>
                <span>{idea.date}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {idea.tags.map(tag => (
                  <span key={tag} className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground">
                    <TagIcon className="size-2.5" />
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Stats bar */}
            <div className="mb-4 flex flex-col gap-2 rounded-xl border border-border/40 bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-sm">
                  <HeartIcon className={`size-4 ${idea.likedByMe ? "fill-rose-500 text-rose-500" : "text-muted-foreground"}`} />
                  <span className="font-semibold">{idea.likes}</span>
                  <span className="text-xs text-muted-foreground">votes</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm">
                  <MessageCircleIcon className="size-4 text-muted-foreground" />
                  <span className="font-semibold">{comments.length}</span>
                  <span className="text-xs text-muted-foreground">commentaires</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm">
                  <EyeIcon className="size-4 text-muted-foreground" />
                  <span className="font-semibold">{idea.views}</span>
                  <span className="hidden text-xs text-muted-foreground sm:inline">vues</span>
                </div>
              </div>
              <div className="flex items-center gap-2 sm:ml-auto">
                <button onClick={() => onLike(idea.id)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all hover:scale-105 active:scale-95 sm:flex-none ${idea.likedByMe ? "bg-rose-100 text-rose-600 dark:bg-rose-900/30" : "bg-muted hover:bg-rose-50 hover:text-rose-500"}`}>
                  <HeartIcon className={`size-3.5 ${idea.likedByMe ? "fill-rose-500" : ""}`} />
                  {idea.likedByMe ? "Aimé" : "Aimer"}
                </button>
                <button onClick={() => onSave(idea.id)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all hover:scale-105 active:scale-95 sm:flex-none ${idea.savedByMe ? "bg-primary/10 text-primary" : "bg-muted hover:bg-primary/5 hover:text-primary"}`}>
                  <BookmarkIcon className={`size-3.5 ${idea.savedByMe ? "fill-primary" : ""}`} />
                  <span className="hidden sm:inline">Sauvegarder</span>
                  <span className="sm:hidden">Sauver</span>
                </button>
                <button className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium transition-all hover:scale-105 hover:bg-muted/80 sm:flex-none">
                  <ShareIcon className="size-3.5" />
                  Partager
                </button>
              </div>
            </div>

            {/* AI Summary */}
            {showSummary && idea.aiSummary && (
              <div className="mb-4">
                <AISummaryPanel text={idea.aiSummary} onClose={() => setShowSummary(false)} />
              </div>
            )}

            {/* Full content rendered as markdown-lite */}
            <div className="prose prose-sm dark:prose-invert max-w-none space-y-3">
              {lines.map((line, i) => {
                if (line.startsWith("## ")) {
                  return <h3 key={i} className="mt-5 mb-2 text-base font-bold text-foreground first:mt-0">{line.replace("## ", "")}</h3>;
                }
                if (line.startsWith("- ")) {
                  return (
                    <div key={i} className="flex gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      <p className="text-sm text-foreground/80 leading-relaxed" dangerouslySetInnerHTML={{ __html: line.replace("- ", "").replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/`(.*?)`/g, "<code class='bg-muted px-1 rounded text-xs font-mono'>$1</code>") }} />
                    </div>
                  );
                }
                if (/^\d\./.test(line)) {
                  return (
                    <div key={i} className="flex gap-2">
                      <span className="shrink-0 text-xs font-bold text-primary">{line[0]}.</span>
                      <p className="text-sm text-foreground/80 leading-relaxed">{line.replace(/^\d\. /, "")}</p>
                    </div>
                  );
                }
                return <p key={i} className="text-sm text-foreground/80 leading-relaxed" dangerouslySetInnerHTML={{ __html: line.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />;
              })}
            </div>

            {/* Comments */}
            <div className="mt-6 border-t border-border/40 pt-5">
              <h4 className="mb-4 text-sm font-semibold flex items-center gap-2">
                <MessageCircleIcon className="size-4 text-muted-foreground" />
                Commentaires ({comments.length})
              </h4>
              <div className="space-y-3">
                {comments.map(c => (
                  <div key={c.id} className="animate-in slide-in-from-bottom-1 fade-in duration-300">
                    {/* Main comment */}
                    <div className="flex gap-3">
                      <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${c.color}`}>
                        {c.initials}
                      </div>
                      <div className="flex-1">
                        <div className="rounded-xl bg-muted/40 px-3 py-2.5">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-semibold">{c.author}</span>
                            <span className="text-[10px] text-muted-foreground">{c.time}</span>
                          </div>
                          <p className="text-sm text-foreground/80 leading-relaxed">{c.text}</p>
                        </div>
                        <button
                          onClick={() => { setReplyingTo(replyingTo === c.id ? null : c.id); setReplyText(""); }}
                          className="mt-1 ml-1 flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-primary transition-colors"
                        >
                          <CornerDownRightIcon className="size-3" />
                          Répondre
                        </button>
                      </div>
                    </div>

                    {/* Replies */}
                    {c.replies.length > 0 && (
                      <div className="ml-10 mt-2 space-y-2 border-l-2 border-border/40 pl-3">
                        {c.replies.map(r => (
                          <div key={r.id} className="flex gap-2.5 animate-in slide-in-from-bottom-1 fade-in duration-300">
                            <div className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white ${r.color}`}>
                              {r.initials}
                            </div>
                            <div className="flex-1 rounded-lg bg-muted/30 px-2.5 py-2">
                              <div className="flex items-center justify-between mb-0.5">
                                <span className="text-[11px] font-semibold">{r.author}</span>
                                <span className="text-[10px] text-muted-foreground">{r.time}</span>
                              </div>
                              <p className="text-[13px] text-foreground/80 leading-relaxed">{r.text}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Reply input */}
                    {replyingTo === c.id && (
                      <div className="ml-10 mt-2 flex gap-2 animate-in slide-in-from-top-1 fade-in duration-200">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                          VU
                        </div>
                        <div className="flex flex-1 items-end gap-2 rounded-lg border border-border/60 bg-muted/20 px-2.5 py-1.5">
                          <Textarea
                            ref={replyInputRef}
                            value={replyText}
                            onChange={e => setReplyText(e.target.value)}
                            placeholder={`Répondre à ${c.author}...`}
                            className="min-h-0 flex-1 resize-none border-0 bg-transparent p-0 text-[13px] focus-visible:ring-0 focus-visible:ring-offset-0"
                            rows={1}
                            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleReply(c.id); } if (e.key === "Escape") { setReplyingTo(null); setReplyText(""); } }}
                          />
                          <div className="flex items-center gap-1">
                            <button onClick={() => { setReplyingTo(null); setReplyText(""); }} className="shrink-0 rounded-full p-1 text-muted-foreground hover:text-foreground transition-colors">
                              <XIcon className="size-3" />
                            </button>
                            <button onClick={() => handleReply(c.id)} disabled={!replyText.trim()} className="shrink-0 rounded-full p-1.5 bg-primary text-primary-foreground disabled:opacity-40 transition-all hover:scale-110 active:scale-95">
                              <SendIcon className="size-2.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Comment input */}
              <div className="mt-4 flex gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  VU
                </div>
                <div className="flex flex-1 items-end gap-2 rounded-xl border border-border/60 bg-muted/20 px-3 py-2">
                  <Textarea
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder="Votre commentaire..."
                    className="min-h-0 flex-1 resize-none border-0 bg-transparent p-0 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                    rows={1}
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleComment(); } }}
                  />
                  <button onClick={handleComment} disabled={!comment.trim()} className="shrink-0 rounded-full p-1.5 bg-primary text-primary-foreground disabled:opacity-40 transition-all hover:scale-110 active:scale-95">
                    <SendIcon className="size-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── New Idea Form ─────────────────────────────────────────────────────────────

interface NewIdeaData {
  title: string;
  summary: string;
  category: Exclude<IdeaCategory, "all">;
  tags: string;
}

function NewIdeaModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (data: NewIdeaData) => void }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<NewIdeaData>({ title: "", summary: "", category: "ia", tags: "" });
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  function handleSubmit() {
    setSubmitted(true);
    setTimeout(() => {
      onSubmit(form);
      onClose();
      toast.success("Idée soumise avec succès !", { description: "Elle apparaît maintenant dans la liste." });
    }, 1800);
  }

  const steps = ["Titre & Catégorie", "Résumé", "Confirmation"];
  const canNext = step === 0 ? form.title.length > 5 : step === 1 ? form.summary.length > 10 : true;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl sm:rounded-3xl bg-background shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-primary to-violet-600 px-6 py-5 text-white">
          <div className="relative z-10">
            <div className="mb-1 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <LightbulbIcon className="size-5" />
                <span className="font-bold">Soumettre une idée</span>
              </div>
              <button onClick={onClose} className="rounded-full p-1 hover:bg-white/20 transition-colors">
                <XIcon className="size-4" />
              </button>
            </div>
            <p className="text-xs text-white/70">Vos idées façonnent le produit</p>
          </div>
          {/* Stepper */}
          <div className="relative z-10 mt-4 flex items-center gap-2">
            {steps.map((s, i) => (
              <React.Fragment key={i}>
                <div className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition-all ${i < step ? "bg-white text-primary" : i === step ? "bg-white/30 text-white ring-2 ring-white" : "bg-white/10 text-white/50"}`}>
                  {i < step ? <CheckIcon className="size-3" /> : i + 1}
                </div>
                <span className={`text-[10px] font-medium ${i === step ? "text-white" : "text-white/50"}`}>{s}</span>
                {i < steps.length - 1 && <div className={`flex-1 h-px ${i < step ? "bg-white" : "bg-white/20"}`} />}
              </React.Fragment>
            ))}
          </div>
        </div>

        {submitted ? (
          <div className="flex flex-col items-center justify-center gap-4 px-6 py-12 animate-in zoom-in-50 fade-in duration-500">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30 animate-in zoom-in-0 duration-500">
              <CheckIcon className="size-10 text-green-600 dark:text-green-400" strokeWidth={3} />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold">Idée soumise !</h3>
              <p className="mt-1 text-sm text-muted-foreground">Votre idée est maintenant visible par la communauté</p>
            </div>
            <div className="mt-2 flex items-center gap-3">
              {[0, 1, 2].map(i => (
                <span key={i} className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 0.2}s` }} />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Form content */}
            <div className="p-6">
              {step === 0 && (
                <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Titre de l&apos;idée</label>
                    <Input
                      autoFocus
                      value={form.title}
                      onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                      placeholder="Ex: Assistant IA pour automatiser les rapports hebdomadaires"
                      className="rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Catégorie</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["ia", "automatisation", "ux", "integration", "analytics", "securite"] as const).map(cat => (
                        <button
                          key={cat}
                          onClick={() => setForm(p => ({ ...p, category: cat }))}
                          className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all hover:scale-105 ${form.category === cat ? "border-primary bg-primary/10 text-primary" : "border-border/60 text-muted-foreground hover:border-primary/40 hover:text-foreground"}`}
                        >
                          {categoryConfig[cat].label.split(" ")[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Résumé de l&apos;idée</label>
                    <Textarea
                      autoFocus
                      value={form.summary}
                      onChange={e => setForm(p => ({ ...p, summary: e.target.value }))}
                      placeholder="Décrivez le problème que ça résout et comment. Plus c'est précis, plus c'est impactant..."
                      className="min-h-[120px] rounded-xl resize-none"
                    />
                    <p className="mt-1 text-right text-[10px] text-muted-foreground">{form.summary.length} caractères</p>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tags (optionnel)</label>
                    <Input
                      value={form.tags}
                      onChange={e => setForm(p => ({ ...p, tags: e.target.value }))}
                      placeholder="Ex: IA, Productivité, Équipe"
                      className="rounded-xl"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                  <div className="rounded-2xl border border-border/50 bg-muted/20 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${categoryConfig[form.category].color}`}>{categoryConfig[form.category].label}</span>
                    </div>
                    <h3 className="font-semibold leading-snug">{form.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{form.summary}</p>
                    {form.tags && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {form.tags.split(",").map(t => (
                          <span key={t} className="rounded-full border border-border/60 bg-background px-2 py-0.5 text-[10px]">{t.trim()}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-start gap-2 rounded-xl border border-green-200/60 bg-green-50/60 p-3 dark:border-green-900/30 dark:bg-green-950/20">
                    <CheckIcon className="mt-0.5 size-4 shrink-0 text-green-600" />
                    <p className="text-xs text-muted-foreground">Votre idée sera examinée par l&apos;équipe produit et soumise au vote de la communauté.</p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-border/40 px-6 py-4">
              <button
                onClick={() => step > 0 ? setStep(s => s - 1) : onClose()}
                className="rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {step === 0 ? "Annuler" : "Retour"}
              </button>
              <Button
                onClick={() => step < 2 ? setStep(s => s + 1) : handleSubmit()}
                disabled={!canNext}
                className="rounded-full px-6"
              >
                {step < 2 ? (
                  <>Suivant <ChevronRightIcon className="ml-1 size-3.5" /></>
                ) : (
                  <><RocketIcon className="mr-1.5 size-3.5" />Soumettre l&apos;idée</>
                )}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function BoiteAIdeesPage() {
  const [ideasData, setIdeasData] = useState<Idea[]>(ideas);
  const [activeCategory, setActiveCategory] = useState<IdeaCategory>("all");
  const [activeSort, setActiveSort] = useState<"trending" | "recent" | "popular">("trending");
  const [search, setSearch] = useState("");
  const [openedIdea, setOpenedIdea] = useState<Idea | null>(null);
  const [showNewIdea, setShowNewIdea] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    let list = ideasData;
    if (activeCategory !== "all") list = list.filter(i => i.category === activeCategory);
    if (search.trim()) list = list.filter(i =>
      i.title.toLowerCase().includes(search.toLowerCase()) ||
      i.summary.toLowerCase().includes(search.toLowerCase()) ||
      i.tags.some(t => t.toLowerCase().includes(search.toLowerCase()))
    );
    if (activeSort === "popular") list = [...list].sort((a, b) => b.likes - a.likes);
    else if (activeSort === "recent") list = [...list].sort((a, b) => a.date.localeCompare(b.date));
    else list = [...list].sort((a, b) => (b.likes + b.comments * 2) - (a.likes + a.comments * 2));
    return list;
  }, [ideasData, activeCategory, search, activeSort]);

  const handleLike = useCallback((id: string) => {
    setIdeasData(prev => prev.map(i =>
      i.id === id ? { ...i, likedByMe: !i.likedByMe, likes: i.likedByMe ? i.likes - 1 : i.likes + 1 } : i
    ));
    if (openedIdea?.id === id) {
      setOpenedIdea(prev => prev ? { ...prev, likedByMe: !prev.likedByMe, likes: prev.likedByMe ? prev.likes - 1 : prev.likes + 1 } : null);
    }
  }, [openedIdea]);

  const handleSave = useCallback((id: string) => {
    setIdeasData(prev => prev.map(i => i.id === id ? { ...i, savedByMe: !i.savedByMe } : i));
    if (openedIdea?.id === id) {
      setOpenedIdea(prev => prev ? { ...prev, savedByMe: !prev.savedByMe } : null);
    }
  }, [openedIdea]);

  // Cmd+K focuses search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const totalLikes = ideasData.reduce((s, i) => s + i.likes, 0);
  const totalIdeas = ideasData.length;
  const hotIdeas = ideasData.filter(i => i.status === "hot" || i.status === "trending").length;

  const [featured, ...rest] = filtered;

  return (
    <div className="mx-auto max-w-[1400px] pb-16">
      {/* ── Hero Header ── */}
      <div className="relative mb-6 overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-primary via-violet-600 to-indigo-700 px-5 py-7 sm:px-8 sm:py-10 text-white shadow-xl shadow-primary/20">
        {/* Background decoration */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white/5" />
          <div className="absolute -bottom-12 -left-12 h-60 w-60 rounded-full bg-white/5" />
          <div className="absolute right-1/3 top-1/2 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
        </div>

        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center">
          <div className="flex-1">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                <LightbulbIcon className="size-4 text-white" />
              </div>
              <span className="text-sm font-semibold text-white/80">Boîte à idées</span>
              <span className="animate-pulse h-2 w-2 rounded-full bg-green-400" />
            </div>
            <h1 className="text-2xl font-black leading-tight sm:text-3xl">
              Les idées qui font<br />
              <span className="text-yellow-300">évoluer Jaido</span>
            </h1>
            <p className="mt-2 max-w-md text-sm text-white/70 leading-relaxed">
              Proposez, votez, commentez. Les meilleures idées de la communauté sont intégrées au produit.
            </p>

            {/* Stats */}
            <div className="mt-4 flex flex-wrap gap-4">
              {[
                { label: "Idées soumises", value: totalIdeas, icon: LightbulbIcon },
                { label: "Votes cumulés", value: totalLikes, icon: ArrowUpIcon },
                { label: "En tendance", value: hotIdeas, icon: FlameIcon },
              ].map(stat => (
                <div key={stat.label} className="flex items-center gap-2">
                  <stat.icon className="size-3.5 text-white/60" />
                  <span className="text-xl font-black">{stat.value}</span>
                  <span className="text-xs text-white/60">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="flex flex-col gap-2">
            <Button
              onClick={() => setShowNewIdea(true)}
              className="rounded-2xl bg-white px-6 py-5 text-sm font-bold text-primary shadow-lg hover:bg-yellow-50 hover:scale-105 transition-all active:scale-95"
            >
              <PlusIcon className="mr-2 size-4" />
              Soumettre une idée
            </Button>
            <p className="text-center text-[10px] text-white/50">Toutes les idées sont examinées</p>
          </div>
        </div>
      </div>

      {/* ── Filters & Search ── */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search */}
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher une idée... (⌘K)"
            className="rounded-xl pl-9 pr-4"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <XIcon className="size-3.5" />
            </button>
          )}
        </div>

        {/* Sort */}
        <div className="flex items-center gap-1 rounded-xl border border-border/60 bg-muted/30 p-1">
          {([["trending", "Tendance", FlameIcon], ["popular", "Populaire", ArrowUpIcon], ["recent", "Récent", ClockIcon]] as const).map(([val, label, Icon]) => (
            <button
              key={val}
              onClick={() => setActiveSort(val)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${activeSort === val ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Icon className="size-3" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Category Pills ── */}
      <div className="mb-6 flex flex-wrap gap-2">
        {(Object.keys(categoryConfig) as IdeaCategory[]).map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all hover:scale-105 active:scale-95 ${activeCategory === cat ? "bg-primary text-primary-foreground shadow-sm" : "border border-border/60 bg-muted/40 text-muted-foreground hover:border-primary/40 hover:text-foreground"}`}
          >
            {cat === "all" ? "Toutes" : categoryConfig[cat].label}
          </button>
        ))}
        {filtered.length > 0 && (
          <span className="ml-auto self-center text-xs text-muted-foreground">{filtered.length} idée{filtered.length > 1 ? "s" : ""}</span>
        )}
      </div>

      {/* ── Grid ── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border/40 py-16 text-center">
          <SearchIcon className="size-10 text-muted-foreground/30" />
          <p className="font-semibold text-muted-foreground">Aucune idée trouvée</p>
          <p className="text-sm text-muted-foreground/70">Essayez d&apos;autres filtres ou termes de recherche</p>
          <Button variant="outline" size="sm" className="mt-1 rounded-full" onClick={() => { setSearch(""); setActiveCategory("all"); }}>
            Réinitialiser les filtres
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured && (
            <IdeaCard key={featured.id} idea={featured} featured onOpen={setOpenedIdea} onLike={handleLike} onSave={handleSave} />
          )}
          {rest.map(idea => (
            <IdeaCard key={idea.id} idea={idea} onOpen={setOpenedIdea} onLike={handleLike} onSave={handleSave} />
          ))}
        </div>
      )}

      {/* ── Bottom CTA ── */}
      <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border/60 bg-muted/20 py-10 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-violet-600 shadow-lg">
          <RocketIcon className="size-7 text-white" />
        </div>
        <h3 className="font-bold text-lg">Vous avez une idée brillante ?</h3>
        <p className="max-w-sm text-sm text-muted-foreground">Partagez-la avec la communauté. Les idées les plus votées sont intégrées dans les prochaines versions.</p>
        <Button onClick={() => setShowNewIdea(true)} className="mt-1 rounded-full px-6">
          <LightbulbIcon className="mr-2 size-4" />
          Partager mon idée
        </Button>
      </div>

      {/* ── Modals ── */}
      {openedIdea && (
        <IdeaModal
          idea={openedIdea}
          onClose={() => setOpenedIdea(null)}
          onLike={handleLike}
          onSave={handleSave}
        />
      )}
      {showNewIdea && (
        <NewIdeaModal
          onClose={() => setShowNewIdea(false)}
          onSubmit={(data) => {
            const gradientMap: Record<Exclude<IdeaCategory, "all">, string> = {
              ia: "from-violet-600 via-purple-700 to-indigo-800",
              automatisation: "from-amber-500 via-orange-600 to-red-700",
              ux: "from-rose-500 via-pink-600 to-fuchsia-700",
              integration: "from-blue-500 via-indigo-600 to-violet-700",
              analytics: "from-emerald-500 via-teal-600 to-cyan-700",
              securite: "from-teal-500 via-cyan-600 to-sky-700",
            };
            const iconMap: Record<Exclude<IdeaCategory, "all">, React.ElementType> = {
              ia: BrainCircuitIcon,
              automatisation: ZapIcon,
              ux: StarIcon,
              integration: UsersIcon,
              analytics: TrendingUpIcon,
              securite: StarIcon,
            };
            const newIdea: Idea = {
              id: `idea-${Date.now()}`,
              title: data.title,
              summary: data.summary,
              fullContent: data.summary,
              author: { name: "Vous", role: "Membre", initials: "VU", color: "bg-primary", level: "intermediaire" as ExpertiseLevel },
              category: data.category,
              tags: data.tags ? data.tags.split(",").map(t => t.trim()).filter(Boolean) : [],
              likes: 0,
              comments: 0,
              views: 0,
              date: "À l'instant",
              status: "new",
              gradient: gradientMap[data.category],
              icon: iconMap[data.category],
              iconBg: "bg-white/20",
            };
            setIdeasData(prev => [newIdea, ...prev]);
          }}
        />
      )}
    </div>
  );
}
