"use client";

import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";
import {
  ActivityIcon,
  BookOpenIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
  ClockIcon,
  DatabaseIcon,
  HeadphonesIcon,
  LifeBuoyIcon,
  LightbulbIcon,
  LoaderIcon,
  MessageCircleIcon,
  NetworkIcon,
  SearchIcon,
  SendIcon,
  ServerIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StarIcon,
  StethoscopeIcon,
  TicketIcon,
  WifiIcon,
  XCircleIcon,
  XIcon,
  AlertCircleIcon,
  ZapIcon,
  FileTextIcon,
  VideoIcon,
  ArrowRightIcon,
  MailIcon,
  CommandIcon,
  HashIcon,
  TrendingUpIcon,
  ChevronLeftIcon,
  CircleIcon,
  CheckIcon,
  CircleCheckIcon,
  PlayCircleIcon,
  ImageIcon,
  Trash2Icon,
  UploadCloudIcon,
  ArrowLeftIcon,
  UserIcon,
  PaperclipIcon,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Data ────────────────────────────────────────────────────────────────────

const faqCategories = [
  {
    id: "general",
    category: "Général",
    icon: LifeBuoyIcon,
    color: "text-violet-500",
    bg: "bg-violet-50 dark:bg-violet-950/40",
    border: "border-violet-200 dark:border-violet-800",
    activeBg: "bg-violet-100 dark:bg-violet-900/40",
    questions: [
      { q: "Comment démarrer avec Jaido ?", a: "Après votre inscription, accédez au tableau de bord et commencez par configurer votre profil. Ensuite, explorez les fonctionnalités AI Chat ou configurez vos premières automatisations." },
      { q: "Quelles sont les limites de mon plan actuel ?", a: "Vous pouvez consulter les détails de votre plan dans Paramètres > Facturation. Chaque plan inclut un nombre défini de requêtes AI, d'automatisations et de tâches planifiées par mois." },
      { q: "Comment inviter des membres dans mon équipe ?", a: "Rendez-vous dans Paramètres > Membres d'équipe, puis cliquez sur 'Inviter'. Entrez l'adresse email du collaborateur et définissez son rôle." },
    ],
  },
  {
    id: "ai-chat",
    category: "AI Chat",
    icon: SparklesIcon,
    color: "text-blue-500",
    bg: "bg-blue-50 dark:bg-blue-950/40",
    border: "border-blue-200 dark:border-blue-800",
    activeBg: "bg-blue-100 dark:bg-blue-900/40",
    questions: [
      { q: "Comment fonctionne l'AI Chat ?", a: "L'AI Chat utilise des modèles de langage avancés pour comprendre vos questions et fournir des réponses pertinentes. Vous pouvez lui demander d'analyser des données ou rédiger du contenu." },
      { q: "Puis-je entraîner l'AI avec mes propres données ?", a: "Oui ! Vous pouvez uploader des documents pour que l'AI les utilise comme contexte. Accédez à AI Chat > Configuration." },
      { q: "L'AI conserve-t-elle l'historique des conversations ?", a: "Oui, toutes vos conversations sont sauvegardées et accessibles depuis la barre latérale. Vous pouvez les organiser, renommer ou supprimer." },
    ],
  },
  {
    id: "automatisation",
    category: "Automatisation",
    icon: ZapIcon,
    color: "text-amber-500",
    bg: "bg-amber-50 dark:bg-amber-950/40",
    border: "border-amber-200 dark:border-amber-800",
    activeBg: "bg-amber-100 dark:bg-amber-900/40",
    questions: [
      { q: "Comment créer ma première automatisation ?", a: "Allez dans Automatisation, cliquez sur 'Nouvelle automatisation'. Choisissez un déclencheur, ajoutez vos actions, puis activez le workflow." },
      { q: "Quels services puis-je connecter ?", a: "Jaido supporte Google Workspace, Slack, Notion, Airtable, et bien d'autres. Consultez la liste complète dans Automatisation > Intégrations." },
      { q: "Que faire si une automatisation échoue ?", a: "Chaque exécution est loguée avec des détails. Allez dans l'historique pour voir les erreurs. Vous pouvez aussi configurer des notifications d'échec." },
    ],
  },
  {
    id: "tasks",
    category: "Tâches planifiées",
    icon: ClockIcon,
    color: "text-green-500",
    bg: "bg-green-50 dark:bg-green-950/40",
    border: "border-green-200 dark:border-green-800",
    activeBg: "bg-green-100 dark:bg-green-900/40",
    questions: [
      { q: "Comment planifier une tâche récurrente ?", a: "Dans Tâches planifiées, créez une nouvelle tâche et définissez la fréquence (quotidienne, hebdomadaire, mensuelle ou via expression cron)." },
      { q: "Puis-je assigner des tâches à d'autres membres ?", a: "Oui, lors de la création d'une tâche, vous pouvez l'assigner à n'importe quel membre de votre équipe." },
    ],
  },
];

const knowledgeBase = [
  { title: "Guide de démarrage rapide", description: "Apprenez les bases de Jaido en 5 minutes avec notre guide pas à pas.", icon: PlayCircleIcon, tag: "Débutant", tagColor: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400", readTime: "5 min", color: "text-green-500", bg: "bg-green-50 dark:bg-green-950/30", featured: true },
  { title: "Maîtriser l'AI Chat", description: "Techniques avancées pour tirer le maximum de l'intelligence artificielle.", icon: SparklesIcon, tag: "Avancé", tagColor: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400", readTime: "10 min", color: "text-purple-500", bg: "bg-purple-50 dark:bg-purple-950/30", featured: false },
  { title: "Automatisations avancées", description: "Créez des workflows complexes multi-étapes et automatisez vos processus.", icon: ZapIcon, tag: "Avancé", tagColor: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", readTime: "15 min", color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/30", featured: false },
  { title: "Gestion d'équipe", description: "Rôles, permissions et collaboration efficace en équipe.", icon: HeadphonesIcon, tag: "Intermédiaire", tagColor: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400", readTime: "8 min", color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/30", featured: false },
  { title: "API & Intégrations", description: "Connectez Jaido à vos outils existants via notre API REST.", icon: FileTextIcon, tag: "Développeur", tagColor: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400", readTime: "12 min", color: "text-orange-500", bg: "bg-orange-50 dark:bg-orange-950/30", featured: false },
];

type TicketMessage = { sender: string; content: string; date: string; isSupport: boolean };
type Ticket = { id: string; subject: string; description: string; status: string; priority: string; date: string; category: string; lastReply: string; messages: TicketMessage[] };

const initialTickets: Ticket[] = [
  {
    id: "TK-1042", subject: "Erreur lors de l'export CSV", description: "Lorsque j'essaie d'exporter mes données en CSV depuis le tableau de bord, j'obtiens une erreur 500. Le fichier ne se télécharge pas.", status: "open", priority: "high", date: "Aujourd'hui, 14h23", category: "Bug", lastReply: "Équipe Support",
    messages: [
      { sender: "Vous", content: "Lorsque j'essaie d'exporter mes données en CSV depuis le tableau de bord, j'obtiens une erreur 500. Le fichier ne se télécharge pas.", date: "Aujourd'hui, 14h00", isSupport: false },
      { sender: "Équipe Support", content: "Merci pour votre signalement. Nous avons identifié le problème et notre équipe technique travaille dessus. Pourriez-vous nous préciser quel navigateur vous utilisez ?", date: "Aujourd'hui, 14h23", isSupport: true },
    ],
  },
  {
    id: "TK-1038", subject: "Intégration Slack ne se connecte pas", description: "J'ai configuré l'intégration Slack mais la connexion échoue à chaque tentative avec le message 'Token invalide'.", status: "in_progress", priority: "medium", date: "Hier, 09h15", category: "Intégrations", lastReply: "Vous",
    messages: [
      { sender: "Vous", content: "J'ai configuré l'intégration Slack mais la connexion échoue à chaque tentative avec le message 'Token invalide'.", date: "Il y a 2 jours, 16h30", isSupport: false },
      { sender: "Équipe Support", content: "Pouvez-vous vérifier que vous avez bien les permissions admin sur votre workspace Slack ? Essayez de révoquer le token et d'en générer un nouveau.", date: "Hier, 08h45", isSupport: true },
      { sender: "Vous", content: "J'ai régénéré le token mais le problème persiste. Je suis bien admin du workspace.", date: "Hier, 09h15", isSupport: false },
    ],
  },
  {
    id: "TK-1025", subject: "Question sur la facturation", description: "Je souhaite passer du plan mensuel au plan annuel. Comment procéder et y a-t-il une différence de prix ?", status: "resolved", priority: "low", date: "Il y a 3 jours", category: "Facturation", lastReply: "Équipe Support",
    messages: [
      { sender: "Vous", content: "Je souhaite passer du plan mensuel au plan annuel. Comment procéder et y a-t-il une différence de prix ?", date: "Il y a 4 jours, 10h00", isSupport: false },
      { sender: "Équipe Support", content: "Bien sûr ! Vous bénéficiez de 2 mois gratuits avec le plan annuel. Rendez-vous dans Paramètres > Facturation > Changer de plan. Le prorata sera calculé automatiquement.", date: "Il y a 3 jours", isSupport: true },
    ],
  },
];

const statusMap: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  open: { label: "Ouvert", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/30", dot: "bg-blue-500" },
  in_progress: { label: "En cours", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500" },
  resolved: { label: "Résolu", color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-900/30", dot: "bg-green-500" },
};

const priorityMap: Record<string, { label: string; dot: string }> = {
  low: { label: "Basse", dot: "bg-slate-400" },
  medium: { label: "Moyenne", dot: "bg-amber-400" },
  high: { label: "Haute", dot: "bg-orange-500" },
  critical: { label: "Critique", dot: "bg-red-500" },
};

const initialChecks = [
  { id: "connectivity", label: "Connexion Internet", description: "Vérification de la connectivité réseau", icon: WifiIcon, status: "pending" as const },
  { id: "api", label: "API Jaido", description: "État du serveur API principal", icon: ServerIcon, status: "pending" as const },
  { id: "ai-service", label: "Service AI Chat", description: "Disponibilité du modèle d'IA", icon: SparklesIcon, status: "pending" as const },
  { id: "database", label: "Base de données", description: "Connexion et temps de réponse", icon: DatabaseIcon, status: "pending" as const },
  { id: "auth", label: "Authentification", description: "Validité du token et permissions", icon: ShieldCheckIcon, status: "pending" as const },
  { id: "automations", label: "Moteur d'automatisation", description: "État du service de workflows", icon: ZapIcon, status: "pending" as const },
  { id: "integrations", label: "Intégrations tierces", description: "Connexion aux services externes", icon: NetworkIcon, status: "pending" as const },
  { id: "storage", label: "Stockage fichiers", description: "Espace disponible et état du stockage", icon: DatabaseIcon, status: "pending" as const },
];

const diagnosticResults: Record<string, { status: "success" | "warning" | "error"; detail: string; duration: number }> = {
  connectivity: { status: "success", detail: "Latence : 12ms — Connexion stable", duration: 800 },
  api: { status: "success", detail: "API v2.4.1 — Temps de réponse : 45ms", duration: 1200 },
  "ai-service": { status: "success", detail: "Modèle actif — 847 requêtes restantes", duration: 1800 },
  database: { status: "success", detail: "PostgreSQL — 8ms de réponse", duration: 1000 },
  auth: { status: "success", detail: "Token valide — Expire dans 23h", duration: 600 },
  automations: { status: "warning", detail: "2 automatisations en pause — 1 erreur/24h", duration: 1500 },
  integrations: { status: "error", detail: "Slack : déconnecté — Google : OK", duration: 2000 },
  storage: { status: "success", detail: "2.4 Go / 10 Go utilisés (24%)", duration: 900 },
};

// ─── Spotlight Search ─────────────────────────────────────────────────────────

const popularSearches = ["Comment démarrer ?", "Automatisation webhook", "Facturation & plans", "Connecter Slack", "Export CSV"];

type SpotlightResult = { type: "faq" | "article" | "ticket"; title: string; subtitle: string; tab: string; icon: React.ElementType };

function SpotlightSearch({ onClose, onNavigate }: { onClose: () => void; onNavigate: (tab: string) => void }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const results: SpotlightResult[] = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    const out: SpotlightResult[] = [];
    faqCategories.forEach((cat) => {
      cat.questions.forEach((faq) => {
        if (faq.q.toLowerCase().includes(q) || faq.a.toLowerCase().includes(q)) {
          out.push({ type: "faq", title: faq.q, subtitle: cat.category, tab: "faq", icon: cat.icon });
        }
      });
    });
    knowledgeBase.forEach((art) => {
      if (art.title.toLowerCase().includes(q) || art.description.toLowerCase().includes(q)) {
        out.push({ type: "article", title: art.title, subtitle: `${art.readTime} de lecture · ${art.tag}`, tab: "knowledge", icon: art.icon });
      }
    });
    return out.slice(0, 8);
  }, [query]);

  const allItems = results.length > 0 ? results : [];

  useEffect(() => { setSelected(0); }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSelected((s) => Math.min(s + 1, allItems.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setSelected((s) => Math.max(s - 1, 0)); }
    if (e.key === "Enter" && allItems[selected]) { onNavigate(allItems[selected].tab); onClose(); }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-md" />

      {/* Panel */}
      <div
        className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-border/60 bg-background shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 border-b px-4 py-3.5">
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Rechercher dans FAQ, guides, tickets..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
          />
          {query && (
            <button onClick={() => setQuery("")} className="rounded-md p-0.5 text-muted-foreground hover:text-foreground">
              <XIcon className="size-3.5" />
            </button>
          )}
          <kbd className="hidden rounded-md border border-border/60 bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground sm:block">Esc</kbd>
        </div>

        {/* Results */}
        <div className="max-h-[340px] overflow-y-auto">
          {query === "" ? (
            <div className="p-4 space-y-4">
              <div>
                <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Recherches populaires</p>
                <div className="flex flex-wrap gap-1.5">
                  {popularSearches.map((s) => (
                    <button
                      key={s}
                      onClick={() => setQuery(s)}
                      className="rounded-full border border-border/60 bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/30 hover:bg-primary/5 hover:text-primary"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Accès rapide</p>
                <div className="space-y-0.5">
                  {[
                    { label: "Mes tickets", icon: TicketIcon, tab: "tickets" },
                    { label: "Nouveau ticket", icon: SendIcon, tab: "new-ticket" },
                    { label: "Diagnostic système", icon: StethoscopeIcon, tab: "diagnostic" },
                  ].map((item) => (
                    <button
                      key={item.tab}
                      onClick={() => { onNavigate(item.tab); onClose(); }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-muted/60"
                    >
                      <item.icon className="size-4 text-muted-foreground" />
                      <span>{item.label}</span>
                      <ArrowRightIcon className="ml-auto size-3.5 text-muted-foreground/40" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <SearchIcon className="mb-2 size-8 text-muted-foreground/20" />
              <p className="text-sm font-medium">Aucun résultat</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Essayez d&apos;autres mots-clés</p>
            </div>
          ) : (
            <div className="p-2">
              {/* Group by type */}
              {(["faq", "article"] as const).map((type) => {
                const group = results.filter((r) => r.type === type);
                if (group.length === 0) return null;
                return (
                  <div key={type} className="mb-1">
                    <p className="mb-1 px-3 pt-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                      {type === "faq" ? "Questions fréquentes" : "Articles & Guides"}
                    </p>
                    {group.map((item, i) => {
                      const globalIdx = results.indexOf(item);
                      return (
                        <button
                          key={i}
                          onClick={() => { onNavigate(item.tab); onClose(); }}
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${selected === globalIdx ? "bg-primary/10 text-primary" : "hover:bg-muted/50"}`}
                        >
                          <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${selected === globalIdx ? "bg-primary/15" : "bg-muted"}`}>
                            <item.icon className="size-3.5 text-current opacity-70" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-xs">{item.title}</p>
                            <p className="text-[10px] text-muted-foreground">{item.subtitle}</p>
                          </div>
                          <ChevronRightIcon className="ml-auto size-3.5 shrink-0 text-muted-foreground/30" />
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 border-t bg-muted/20 px-4 py-2.5">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <kbd className="rounded border border-border/60 bg-background px-1 py-0.5 font-mono text-[9px]">↑↓</kbd>
            <span>Naviguer</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <kbd className="rounded border border-border/60 bg-background px-1 py-0.5 font-mono text-[9px]">↵</kbd>
            <span>Ouvrir</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <kbd className="rounded border border-border/60 bg-background px-1 py-0.5 font-mono text-[9px]">Esc</kbd>
            <span>Fermer</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── System Status Orb ────────────────────────────────────────────────────────

function StatusOrb() {
  return (
    <div className="flex items-center gap-2.5 rounded-full border border-green-200/60 bg-green-50/80 px-3.5 py-1.5 dark:border-green-800/40 dark:bg-green-950/30">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
      </span>
      <span className="text-xs font-medium text-green-700 dark:text-green-400">Tous les systèmes opérationnels</span>
    </div>
  );
}

// ─── Two-Column FAQ ────────────────────────────────────────────────────────────

function TwoColumnFAQ() {
  const [activeCategory, setActiveCategory] = useState(faqCategories[0].id);
  const currentCat = faqCategories.find((c) => c.id === activeCategory)!;

  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
      {/* Mobile: category pills */}
      <div className="flex gap-2 overflow-x-auto border-b bg-muted/20 p-3 md:hidden">
        {faqCategories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
              activeCategory === cat.id
                ? `${cat.activeBg} ${cat.color} ring-1 ring-current/30`
                : "bg-background text-muted-foreground"
            }`}
          >
            <cat.icon className="size-3 shrink-0" />
            {cat.category}
          </button>
        ))}
      </div>

      <div className="flex">
        {/* Left nav — desktop only */}
        <div className="hidden w-52 shrink-0 flex-col border-r bg-muted/20 p-3 md:flex">
          <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Catégories</p>
          <div className="space-y-0.5">
            {faqCategories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all ${
                  activeCategory === cat.id
                    ? `${cat.activeBg} ${cat.color}`
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                <cat.icon className="size-4 shrink-0" />
                <span className="truncate">{cat.category}</span>
                <span className="ml-auto text-[10px] font-normal opacity-60">{cat.questions.length}</span>
              </button>
            ))}
          </div>

          {/* Contact card at bottom */}
          <div className="mt-auto pt-4">
            <div className="rounded-xl bg-gradient-to-br from-primary/10 to-violet-500/10 p-3 text-center">
              <HeadphonesIcon className="mx-auto mb-1.5 size-5 text-primary" />
              <p className="text-xs font-medium">Besoin d&apos;aide ?</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">Réponse en moins de 2h</p>
            </div>
          </div>
        </div>

        {/* Right content */}
        <div className="flex-1 p-4 md:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${currentCat.bg}`}>
            <currentCat.icon className={`size-4 ${currentCat.color}`} />
          </div>
          <div>
            <h3 className="font-semibold">{currentCat.category}</h3>
            <p className="text-xs text-muted-foreground">{currentCat.questions.length} questions</p>
          </div>
        </div>

        <Accordion type="single" collapsible className="space-y-1">
          {currentCat.questions.map((q, i) => (
            <AccordionItem
              key={i}
              value={`${currentCat.id}-${i}`}
              className="rounded-xl border border-border/50 px-4 transition-colors data-[state=open]:border-primary/20 data-[state=open]:bg-primary/5"
            >
              <AccordionTrigger className="py-3.5 text-left text-sm font-medium hover:no-underline hover:text-primary [&[data-state=open]]:text-primary">
                {q.q}
              </AccordionTrigger>
              <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
                {q.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
    </div>
  );
}

// ─── Magazine Grid (Knowledge Base) ──────────────────────────────────────────

function MagazineGrid() {
  const featured = knowledgeBase[0];
  const rest = knowledgeBase.slice(1);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Featured big card */}
      <Card className="group cursor-pointer overflow-hidden border-border/60 shadow-sm transition-all hover:shadow-lg hover:-translate-y-0.5 lg:col-span-1 lg:row-span-2">
        <CardContent className="flex h-full flex-col p-0">
          <div className={`flex flex-1 flex-col justify-between p-6 ${featured.bg}`}>
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${featured.tagColor}`}>{featured.tag}</span>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <ClockIcon className="size-3" />
                  {featured.readTime}
                </div>
              </div>
              <div className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-background/60 backdrop-blur-sm transition-transform group-hover:scale-105`}>
                <featured.icon className={`size-7 ${featured.color}`} />
              </div>
              <h3 className="text-xl font-bold leading-tight group-hover:text-primary transition-colors">{featured.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{featured.description}</p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-sm font-medium text-primary">
              Lire le guide
              <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Smaller cards */}
      {rest.map((article) => (
        <Card key={article.title} className="group cursor-pointer border-border/60 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5 hover:border-primary/20">
          <CardContent className="flex items-start gap-4 p-5">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${article.bg} transition-transform group-hover:scale-105`}>
              <article.icon className={`size-5 ${article.color}`} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold leading-snug group-hover:text-primary transition-colors">{article.title}</h3>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${article.tagColor}`}>{article.tag}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{article.description}</p>
              <div className="mt-2.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                <ClockIcon className="size-3" />
                {article.readTime} de lecture
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ─── Timeline Tickets ─────────────────────────────────────────────────────────

function TimelineTickets({ tickets, onNewTicket, onUpdateTicket }: { tickets: Ticket[]; onNewTicket: () => void; onUpdateTicket: (ticket: Ticket) => void }) {
  const [showSatisfaction, setShowSatisfaction] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  if (selectedTicket) {
    const freshTicket = tickets.find((t) => t.id === selectedTicket.id) ?? selectedTicket;
    return (
      <TicketDetail
        ticket={freshTicket}
        onBack={() => setSelectedTicket(null)}
        onUpdateTicket={(updated) => { onUpdateTicket(updated); setSelectedTicket(updated); }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Vos tickets récents</h3>
          <p className="text-xs text-muted-foreground">{tickets.length} tickets · {tickets.filter(t => t.status !== "resolved").length} actifs</p>
        </div>
        <Button size="sm" className="rounded-full shadow-sm" onClick={onNewTicket}>
          <SendIcon className="mr-1.5 size-3.5" />
          Nouveau ticket
        </Button>
      </div>

      {/* Timeline */}
      <div className="relative space-y-0">
        {tickets.map((ticket, i) => {
          const st = statusMap[ticket.status];
          const pr = priorityMap[ticket.priority];
          return (
            <div key={ticket.id} className="relative flex gap-4" onClick={() => setSelectedTicket(ticket)}>
              {/* Timeline line */}
              {i < tickets.length - 1 && (
                <div className="absolute left-5 top-10 h-full w-px bg-border/60" />
              )}

              {/* Status dot */}
              <div className={`relative z-10 mt-3.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-background ${st.bg}`}>
                {ticket.status === "open" && <AlertCircleIcon className="size-4 text-blue-500" />}
                {ticket.status === "in_progress" && <ClockIcon className="size-4 text-amber-500" />}
                {ticket.status === "resolved" && <CircleCheckIcon className="size-4 text-green-500" />}
              </div>

              {/* Content */}
              <Card className="group mb-3 flex-1 cursor-pointer border-border/60 shadow-sm transition-all hover:shadow-md hover:border-primary/20">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-mono text-[11px] text-muted-foreground">{ticket.id}</span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${st.bg} ${st.color}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                          <span className={`h-1.5 w-1.5 rounded-full ${pr.dot}`} />
                          {pr.label}
                        </span>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">{ticket.category}</span>
                      </div>
                      <p className="text-sm font-semibold">{ticket.subject}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Dernière réponse de <span className="font-medium">{ticket.lastReply}</span> · {ticket.date}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {ticket.status === "resolved" && (
                        <Button variant="outline" size="sm" className="h-7 rounded-full px-3 text-[11px]" onClick={(e) => { e.stopPropagation(); setShowSatisfaction(ticket.id); }}>
                          <StarIcon className="mr-1 size-3 fill-amber-400 text-amber-400" />
                          Évaluer
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="h-7 rounded-full px-3 text-[11px] opacity-0 group-hover:opacity-100 transition-opacity">
                        Voir
                        <ChevronRightIcon className="ml-0.5 size-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        })}
      </div>

      {/* Satisfaction modal */}
      {showSatisfaction && (
        <SatisfactionModal ticketId={showSatisfaction} onClose={() => setShowSatisfaction(null)} />
      )}
    </div>
  );
}

// ─── Ticket Detail View ───────────────────────────────────────────────────────

function TicketDetail({ ticket, onBack, onUpdateTicket }: { ticket: Ticket; onBack: () => void; onUpdateTicket: (ticket: Ticket) => void }) {
  const [replyText, setReplyText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const st = statusMap[ticket.status];
  const pr = priorityMap[ticket.priority];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [ticket.messages.length]);

  const handleSendReply = () => {
    if (!replyText.trim()) return;
    const now = new Date();
    const dateStr = `Aujourd'hui, ${now.getHours().toString().padStart(2, "0")}h${now.getMinutes().toString().padStart(2, "0")}`;
    const newMessage: TicketMessage = { sender: "Vous", content: replyText.trim(), date: dateStr, isSupport: false };
    onUpdateTicket({ ...ticket, messages: [...ticket.messages, newMessage], lastReply: "Vous", date: dateStr });
    setReplyText("");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" className="rounded-full" onClick={onBack}>
          <ArrowLeftIcon className="mr-1 size-4" />
          Retour
        </Button>
      </div>

      <Card className="overflow-hidden border-border/60 shadow-sm">
        {/* Ticket info header */}
        <div className="border-b bg-muted/20 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="font-mono text-xs font-bold text-muted-foreground">{ticket.id}</span>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${st.bg} ${st.color}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
              {st.label}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <span className={`h-1.5 w-1.5 rounded-full ${pr.dot}`} />
              {pr.label}
            </span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{ticket.category}</span>
          </div>
          <h2 className="text-lg font-bold">{ticket.subject}</h2>
          <p className="mt-1 text-xs text-muted-foreground">Créé {ticket.date}</p>
        </div>

        {/* Messages / Conversation */}
        <div className="max-h-[450px] overflow-y-auto px-6 py-4">
          <div className="space-y-4">
            {ticket.messages.map((msg, i) => (
              <div key={i} className={`flex gap-3 ${msg.isSupport ? "" : "flex-row-reverse"}`}>
                {/* Avatar */}
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${msg.isSupport ? "bg-primary/10" : "bg-muted"}`}>
                  {msg.isSupport ? (
                    <HeadphonesIcon className="size-3.5 text-primary" />
                  ) : (
                    <UserIcon className="size-3.5 text-muted-foreground" />
                  )}
                </div>
                {/* Bubble */}
                <div className={`max-w-[75%] space-y-1 ${msg.isSupport ? "" : "text-right"}`}>
                  <div className={`inline-block rounded-2xl px-4 py-2.5 text-sm ${
                    msg.isSupport
                      ? "rounded-tl-sm bg-muted/60 text-foreground"
                      : "rounded-tr-sm bg-primary text-primary-foreground"
                  }`}>
                    <p className="whitespace-pre-wrap text-left">{msg.content}</p>
                  </div>
                  <div className={`flex items-center gap-1.5 text-[10px] text-muted-foreground ${msg.isSupport ? "" : "justify-end"}`}>
                    <span className="font-medium">{msg.sender}</span>
                    <span>·</span>
                    <span>{msg.date}</span>
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Reply box */}
        {ticket.status !== "resolved" && (
          <div className="border-t bg-muted/10 px-6 py-4">
            <div className="flex gap-2">
              <Textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Écrire une réponse..."
                rows={2}
                className="flex-1 resize-none rounded-xl border-border/60 text-sm"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSendReply(); }
                }}
              />
              <Button
                className="self-end rounded-xl px-4 shadow-sm"
                disabled={!replyText.trim()}
                onClick={handleSendReply}
              >
                <SendIcon className="size-4" />
              </Button>
            </div>
            <p className="mt-1.5 text-[10px] text-muted-foreground">Appuyez sur Entrée pour envoyer, Maj+Entrée pour un saut de ligne</p>
          </div>
        )}

        {/* Resolved banner */}
        {ticket.status === "resolved" && (
          <div className="flex items-center gap-2 border-t bg-green-50 px-6 py-3 dark:bg-green-950/20">
            <CircleCheckIcon className="size-4 text-green-500" />
            <p className="text-xs font-medium text-green-700 dark:text-green-400">Ce ticket a été résolu. Si le problème persiste, créez un nouveau ticket.</p>
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── Satisfaction Modal ────────────────────────────────────────────────────────

function SatisfactionModal({ ticketId, onClose }: { ticketId: string; onClose: () => void }) {
  const [rating, setRating] = useState<number | null>(null);
  const [stars, setStars] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = () => {
    if (!rating) return;
    setDone(true);
    toast.success("Merci pour votre retour !", { description: "Votre avis nous aide à améliorer le service." });
  };

  const emojis = [{ v: 1, e: "😡" }, { v: 2, e: "😞" }, { v: 3, e: "😐" }, { v: 4, e: "😊" }, { v: 5, e: "🤩" }];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <Card className="relative w-full max-w-sm animate-in fade-in zoom-in-95 border-0 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <CardContent className="flex flex-col items-center py-10 text-center">
            <div className="mb-3 text-5xl">🎉</div>
            <h3 className="text-lg font-bold">Merci !</h3>
            <p className="mt-1 text-sm text-muted-foreground">Votre avis est précieux pour nous.</p>
            <Button className="mt-5 rounded-full px-8" onClick={onClose}>Fermer</Button>
          </CardContent>
        ) : (
          <>
            <CardHeader className="relative border-b pb-3">
              <button onClick={onClose} className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
                <XIcon className="size-3.5" />
              </button>
              <CardTitle className="text-sm">Ticket {ticketId} — Évaluer l&apos;expérience</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                {emojis.map((item) => (
                  <button key={item.v} onClick={() => setRating(item.v)}
                    className={`rounded-xl p-2.5 text-2xl transition-all ${rating === item.v ? "bg-primary/10 scale-125 ring-2 ring-primary/30" : "hover:bg-muted hover:scale-110"}`}>
                    {item.e}
                  </button>
                ))}
              </div>
              <div className="flex justify-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => setStars(s)} onMouseEnter={() => setHovered(s)} onMouseLeave={() => setHovered(0)} className="p-0.5 transition-transform hover:scale-110">
                    <StarIcon className={`size-6 transition-colors ${s <= (hovered || stars) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/20"}`} />
                  </button>
                ))}
              </div>
              <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Commentaire optionnel..." rows={2} className="resize-none text-sm" />
              <div className="flex gap-2">
                <Button className="flex-1 rounded-full" disabled={!rating} onClick={handleSubmit}>Envoyer</Button>
                <Button variant="outline" className="rounded-full" onClick={onClose}>Plus tard</Button>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}

// ─── Multi-step Ticket Form ───────────────────────────────────────────────────

const ticketSteps = ["Type", "Détails", "Priorité"];

function MultiStepTicketForm({ onTicketCreated }: { onTicketCreated: (ticket: Ticket) => void }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ category: "", subject: "", description: "", priority: "" });
  const [attachments, setAttachments] = useState<{ file: File; preview: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, 5 - attachments.length);
    const newAttachments = newFiles.map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setAttachments((prev) => [...prev, ...newAttachments].slice(0, 5));
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    handleFileSelect(e.dataTransfer.files);
  };

  const categories = [
    { value: "bug", label: "Bug / Erreur", icon: XCircleIcon, color: "text-red-500", bg: "bg-red-50 dark:bg-red-950/30" },
    { value: "feature", label: "Fonctionnalité", icon: SparklesIcon, color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-950/30" },
    { value: "billing", label: "Facturation", icon: TrendingUpIcon, color: "text-green-500", bg: "bg-green-50 dark:bg-green-950/30" },
    { value: "ai-chat", label: "AI Chat", icon: MessageCircleIcon, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/30" },
    { value: "automatisation", label: "Automatisation", icon: ZapIcon, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/30" },
    { value: "general", label: "Général", icon: LifeBuoyIcon, color: "text-muted-foreground", bg: "bg-muted/40" },
  ];

  const priorities = [
    { value: "low", label: "Basse", desc: "Réponse sous 48h", dot: "bg-slate-400", border: "border-slate-200 dark:border-slate-700" },
    { value: "medium", label: "Moyenne", desc: "Réponse sous 24h", dot: "bg-amber-400", border: "border-amber-200 dark:border-amber-700" },
    { value: "high", label: "Haute", desc: "Réponse sous 6h", dot: "bg-orange-500", border: "border-orange-200 dark:border-orange-700" },
    { value: "critical", label: "Critique", desc: "Réponse sous 2h", dot: "bg-red-500", border: "border-red-200 dark:border-red-700" },
  ];

  const handleSubmit = () => {
    const ticketId = `TK-${Math.floor(1000 + Math.random() * 9000)}`;
    const categoryLabel = categories.find((c) => c.value === form.category)?.label ?? form.category;
    const now = new Date();
    const dateStr = `Aujourd'hui, ${now.getHours().toString().padStart(2, "0")}h${now.getMinutes().toString().padStart(2, "0")}`;

    const newTicket: Ticket = {
      id: ticketId,
      subject: form.subject,
      description: form.description,
      status: "open",
      priority: form.priority,
      date: dateStr,
      category: categoryLabel,
      lastReply: "Vous",
      messages: [{ sender: "Vous", content: form.description, date: dateStr, isSupport: false }],
    };

    toast.success("Ticket envoyé avec succès !", {
      description: `Référence : ${ticketId} · Réponse garantie`,
    });

    setStep(0);
    setForm({ category: "", subject: "", description: "", priority: "" });
    attachments.forEach((a) => URL.revokeObjectURL(a.preview));
    setAttachments([]);
    onTicketCreated(newTicket);
  };

  const canNext = () => {
    if (step === 0) return !!form.category;
    if (step === 1) return !!form.subject && !!form.description;
    if (step === 2) return !!form.priority;
    return false;
  };

  return (
    <div className="mx-auto max-w-2xl">
      {/* Stepper */}
      <div className="mb-8 flex items-center gap-0">
        {ticketSteps.map((label, i) => (
          <React.Fragment key={label}>
            <div className="flex flex-col items-center gap-1.5">
              <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all ${
                i < step ? "bg-primary text-primary-foreground" :
                i === step ? "bg-primary text-primary-foreground ring-4 ring-primary/20" :
                "bg-muted text-muted-foreground"
              }`}>
                {i < step ? <CheckIcon className="size-3.5" /> : i + 1}
              </div>
              <span className={`text-[10px] font-medium whitespace-nowrap ${i === step ? "text-primary" : "text-muted-foreground"}`}>{label}</span>
            </div>
            {i < ticketSteps.length - 1 && (
              <div className={`mb-5 h-px flex-1 transition-colors ${i < step ? "bg-primary" : "bg-border/60"}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Step content */}
      <Card className="overflow-hidden border-border/60 shadow-sm">
        <div className="h-1 w-full bg-gradient-to-r from-primary via-violet-500 to-blue-500" style={{ clipPath: `inset(0 ${100 - ((step + 1) / 3) * 100}% 0 0)` }} />
        <CardContent className="p-6">

          {/* Step 0: Category */}
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold">Quel est le type de votre demande ?</h3>
                <p className="mt-1 text-sm text-muted-foreground">Sélectionnez la catégorie qui correspond le mieux.</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {categories.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setForm((p) => ({ ...p, category: cat.value }))}
                    className={`flex flex-col items-start gap-2.5 rounded-xl border p-4 text-left transition-all ${
                      form.category === cat.value
                        ? "border-primary/40 bg-primary/5 ring-2 ring-primary/20"
                        : "border-border/60 hover:border-primary/20 hover:bg-muted/30"
                    }`}
                  >
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${cat.bg}`}>
                      <cat.icon className={`size-4 ${cat.color}`} />
                    </div>
                    <span className="text-sm font-medium">{cat.label}</span>
                    {form.category === cat.value && (
                      <CheckCircle2Icon className="size-4 text-primary" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 1: Details */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold">Décrivez votre problème</h3>
                <p className="mt-1 text-sm text-muted-foreground">Plus vous êtes précis, plus vite nous pouvons vous aider.</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sujet</label>
                <Input
                  value={form.subject}
                  onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="Résumez votre problème en une phrase..."
                  className="rounded-xl border-border/60"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Description</label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Étapes pour reproduire, messages d'erreur, comportement attendu..."
                  rows={5}
                  className="resize-none rounded-xl border-border/60 text-sm"
                />
              </div>
              {/* Attachments */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Captures d&apos;écran <span className="font-normal normal-case">(optionnel, max 5)</span>
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files)}
                />
                <div
                  onClick={() => attachments.length < 5 && fileInputRef.current?.click()}
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border/60 p-5 text-center transition-colors hover:border-primary/40 hover:bg-primary/5 ${attachments.length >= 5 ? "pointer-events-none opacity-50" : ""}`}
                >
                  <UploadCloudIcon className="size-8 text-muted-foreground/60" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Glissez vos images ici ou cliquez pour parcourir</p>
                    <p className="text-xs text-muted-foreground/60">PNG, JPG, GIF — max 5 fichiers</p>
                  </div>
                </div>
                {attachments.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {attachments.map((att, i) => (
                      <div key={i} className="group relative h-20 w-20 overflow-hidden rounded-lg border border-border/60">
                        <img src={att.preview} alt={att.file.name} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); removeAttachment(i); }}
                          className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          <Trash2Icon className="size-4 text-white" />
                        </button>
                        <div className="absolute bottom-0 left-0 right-0 truncate bg-black/60 px-1 py-0.5 text-[9px] text-white">
                          {att.file.name}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2 rounded-xl bg-muted/30 p-3.5">
                <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-amber-500" />
                <ul className="space-y-1 text-xs text-muted-foreground">
                  <li>Incluez les messages d&apos;erreur complets</li>
                  <li>Précisez votre navigateur et système d&apos;exploitation</li>
                  <li>Ajoutez des captures d&apos;écran si possible</li>
                </ul>
              </div>
            </div>
          )}

          {/* Step 2: Priority */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold">Quelle est l&apos;urgence ?</h3>
                <p className="mt-1 text-sm text-muted-foreground">Choisissez la priorité selon l&apos;impact sur votre activité.</p>
              </div>
              <div className="space-y-2">
                {priorities.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => setForm((prev) => ({ ...prev, priority: p.value }))}
                    className={`flex w-full items-center gap-4 rounded-xl border px-4 py-3.5 text-left transition-all ${
                      form.priority === p.value
                        ? `${p.border} bg-primary/5 ring-2 ring-primary/20`
                        : `border-border/60 hover:border-primary/20`
                    }`}
                  >
                    <span className={`h-3 w-3 shrink-0 rounded-full ${p.dot}`} />
                    <div>
                      <p className="text-sm font-medium">{p.label}</p>
                      <p className="text-xs text-muted-foreground">{p.desc}</p>
                    </div>
                    {form.priority === p.value && (
                      <CheckCircle2Icon className="ml-auto size-4 text-primary" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>

        {/* Footer nav */}
        <div className="flex items-center justify-between border-t bg-muted/20 px-6 py-4">
          <Button
            variant="ghost"
            className="rounded-full"
            onClick={() => setStep((s) => s - 1)}
            disabled={step === 0}
          >
            <ChevronLeftIcon className="mr-1.5 size-4" />
            Retour
          </Button>
          {step < 2 ? (
            <Button
              className="rounded-full px-7 shadow-sm"
              disabled={!canNext()}
              onClick={() => setStep((s) => s + 1)}
            >
              Continuer
              <ChevronRightIcon className="ml-1.5 size-4" />
            </Button>
          ) : (
            <Button
              className="rounded-full px-7 shadow-sm"
              disabled={!canNext()}
              onClick={handleSubmit}
            >
              <SendIcon className="mr-2 size-3.5" />
              Envoyer le ticket
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

// ─── Diagnostic Tool ──────────────────────────────────────────────────────────

type CheckStatus = "pending" | "checking" | "success" | "warning" | "error";
type DiagCheck = { id: string; label: string; description: string; icon: React.ComponentType<{ className?: string }>; status: CheckStatus; detail?: string; duration?: number };

function DiagnosticTool() {
  const [status, setStatus] = useState<"idle" | "running" | "done">("idle");
  const [checks, setChecks] = useState<DiagCheck[]>(initialChecks.map(c => ({ ...c, status: "pending" })));
  const [progress, setProgress] = useState(0);

  const run = useCallback(() => {
    setStatus("running");
    setProgress(0);
    setChecks(initialChecks.map((c) => ({ ...c, status: "pending" })));
    let completed = 0;
    initialChecks.forEach((check, index) => {
      setTimeout(() => setChecks((p) => p.map((c) => c.id === check.id ? { ...c, status: "checking" } : c)), index * 400);
      const result = diagnosticResults[check.id];
      setTimeout(() => {
        setChecks((p) => p.map((c) => c.id === check.id ? { ...c, ...result } : c));
        completed++;
        setProgress(Math.round((completed / initialChecks.length) * 100));
        if (completed === initialChecks.length) setStatus("done");
      }, index * 400 + result.duration);
    });
  }, []);

  const icon = (s: CheckStatus) => {
    if (s === "pending") return <CircleIcon className="size-4 text-muted-foreground/20" />;
    if (s === "checking") return <LoaderIcon className="size-4 animate-spin text-primary" />;
    if (s === "success") return <CheckCircle2Icon className="size-4 text-green-500" />;
    if (s === "warning") return <AlertCircleIcon className="size-4 text-amber-500" />;
    return <XCircleIcon className="size-4 text-red-500" />;
  };

  const rowBg = (s: CheckStatus) => {
    if (s === "success") return "border-green-200/50 bg-green-50/60 dark:border-green-900/30 dark:bg-green-950/20";
    if (s === "warning") return "border-amber-200/50 bg-amber-50/60 dark:border-amber-900/30 dark:bg-amber-950/20";
    if (s === "error") return "border-red-200/50 bg-red-50/60 dark:border-red-900/30 dark:bg-red-950/20";
    return "border-border/40 bg-muted/10";
  };

  const summary = { ok: checks.filter(c => c.status === "success").length, warn: checks.filter(c => c.status === "warning").length, err: checks.filter(c => c.status === "error").length };

  return (
    <Card className="overflow-hidden border-border/60 shadow-sm">
      <div className="h-1 bg-gradient-to-r from-primary via-violet-500 to-blue-500" />
      <CardContent className="p-6 space-y-5">
        {status === "idle" && (
          <div className="flex flex-col items-center py-8 text-center">
            <div className="relative mb-5">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-violet-500/20">
                <ActivityIcon className="size-10 text-primary" />
              </div>
              <div className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-green-500 ring-2 ring-background">
                <CheckIcon className="size-3 text-white" />
              </div>
            </div>
            <p className="text-lg font-bold">Diagnostic système</p>
            <p className="mt-1.5 max-w-xs text-sm text-muted-foreground">Vérifiez l&apos;état de tous vos services : connexion, API, base de données, intégrations...</p>
            <Button className="mt-6 rounded-full px-8 shadow-sm" onClick={run}>
              <StethoscopeIcon className="mr-2 size-4" />
              Lancer le diagnostic
            </Button>
          </div>
        )}

        {status === "running" && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Analyse en cours...</span>
              <span className="font-mono text-xs font-bold text-primary">{progress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-to-r from-primary to-violet-500 transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {status !== "idle" && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {checks.map((check) => (
              <div key={check.id} className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all duration-300 ${rowBg(check.status)}`}>
                <div className="mt-0.5 shrink-0">{icon(check.status)}</div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <check.icon className="size-3.5 text-muted-foreground" />
                    <span className="text-sm font-medium">{check.label}</span>
                    {check.duration && <span className="ml-auto font-mono text-[10px] text-muted-foreground">{check.duration}ms</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{check.detail ?? check.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {status === "done" && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-xl bg-muted/40 p-3">
              <div className="flex items-center gap-1.5 rounded-lg bg-green-100 px-2.5 py-1 dark:bg-green-900/30">
                <CheckCircle2Icon className="size-3.5 text-green-600 dark:text-green-400" />
                <span className="text-xs font-semibold text-green-700 dark:text-green-400">{summary.ok} OK</span>
              </div>
              {summary.warn > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 dark:bg-amber-900/30">
                  <AlertCircleIcon className="size-3.5 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">{summary.warn} Alerte</span>
                </div>
              )}
              {summary.err > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg bg-red-100 px-2.5 py-1 dark:bg-red-900/30">
                  <XCircleIcon className="size-3.5 text-red-600 dark:text-red-400" />
                  <span className="text-xs font-semibold text-red-700 dark:text-red-400">{summary.err} Erreur</span>
                </div>
              )}
              <Button variant="ghost" size="sm" className="ml-auto rounded-full text-xs" onClick={run}>Relancer</Button>
            </div>
            {(summary.warn > 0 || summary.err > 0) && (
              <div className="rounded-xl border border-amber-200/60 bg-amber-50/50 p-4 dark:border-amber-900/30 dark:bg-amber-950/20">
                <div className="flex gap-2.5">
                  <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-amber-500" />
                  <div>
                    <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">Actions recommandées</p>
                    <ul className="mt-1.5 space-y-1.5 text-xs text-amber-700 dark:text-amber-400">
                      {summary.err > 0 && <li className="flex items-start gap-1.5"><ChevronRightIcon className="mt-0.5 size-3 shrink-0" />Reconnectez Slack dans Paramètres &gt; Intégrations</li>}
                      {summary.warn > 0 && <li className="flex items-start gap-1.5"><ChevronRightIcon className="mt-0.5 size-3 shrink-0" />Vérifiez vos automatisations en pause</li>}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Live Chat ────────────────────────────────────────────────────────────────

function LiveChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ text: string; from: "bot" | "user"; time: string }[]>([{ text: "Bonjour ! Je suis l'assistant Jaido. Comment puis-je vous aider ?", from: "bot", time: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) }]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (open) endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, open]);

  const botReplies = ["Je comprends. Laissez-moi vérifier cela...", "Merci ! Je recommande de consulter notre guide de démarrage.", "Notre équipe technique peut vous aider. Souhaitez-vous créer un ticket ?", "Bien sûr ! Configurez cela dans Paramètres > Automatisation.", "Je transfère votre demande à un agent. Attente estimée : 2 min."];

  const send = () => {
    if (!input.trim()) return;
    const now = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    setMessages((p) => [...p, { text: input, from: "user", time: now }]);
    setInput("");
    setTyping(true);
    setTimeout(() => {
      const reply = botReplies[Math.floor(Math.random() * botReplies.length)];
      const t = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      setMessages((p) => [...p, { text: reply, from: "bot", time: t }]);
      setTyping(false);
    }, 1500);
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary to-violet-600 text-white shadow-lg shadow-primary/30 transition-all hover:scale-105 hover:shadow-xl hover:shadow-primary/40"
      >
        {open ? <XIcon className="size-5" /> : <MessageCircleIcon className="size-5" />}
        {!open && <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-green-500 ring-2 ring-background text-[7px] text-white font-bold">●</span>}
      </button>

      {open && (
        <div className="fixed bottom-24 right-4 z-50 flex h-[490px] w-[calc(100vw-2rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl bg-background shadow-2xl ring-1 ring-black/10 dark:ring-white/10 animate-in slide-in-from-bottom-4 fade-in duration-200">
          {/* Header */}
          <div className="flex items-center gap-3 bg-gradient-to-r from-primary to-violet-600 px-4 py-3.5 text-white">
            <div className="relative">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
                <HeadphonesIcon className="size-4" />
              </div>
              <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full bg-green-400 ring-2 ring-violet-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">Support Jaido</p>
              <p className="text-[11px] opacity-80">En ligne · Répond en &lt; 2 min</p>
            </div>
            <button onClick={() => setOpen(false)} className="rounded-full p-1 hover:bg-white/10">
              <XIcon className="size-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 bg-muted/10">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.from === "user" ? "justify-end" : "justify-start"}`}>
                {msg.from === "bot" && (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center self-end rounded-full bg-gradient-to-br from-primary to-violet-600">
                    <HeadphonesIcon className="size-3 text-white" />
                  </div>
                )}
                <div className={`max-w-[76%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${msg.from === "user" ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-background"}`}>
                  <p className="leading-relaxed">{msg.text}</p>
                  <p className={`mt-0.5 text-[10px] ${msg.from === "user" ? "text-primary-foreground/50" : "text-muted-foreground"}`}>{msg.time}</p>
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex items-end gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-primary to-violet-600">
                  <HeadphonesIcon className="size-3 text-white" />
                </div>
                <div className="flex gap-1 rounded-2xl rounded-bl-sm bg-background px-3.5 py-3 shadow-sm">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <div className="border-t bg-background p-3">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Écrivez un message..."
                className="flex-1 rounded-full border-muted text-sm"
              />
              <Button size="icon" className="h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-primary to-violet-600 shadow-sm" onClick={send}>
                <SendIcon className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── Navigation Tabs ──────────────────────────────────────────────────────────

const navItems = [
  { id: "faq", label: "FAQ", icon: LightbulbIcon },
  { id: "knowledge", label: "Guides", icon: BookOpenIcon },
  { id: "tickets", label: "Tickets", icon: TicketIcon },
  { id: "diagnostic", label: "Diagnostic", icon: StethoscopeIcon },
  { id: "new-ticket", label: "Nouveau ticket", icon: SendIcon },
];

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SupportPage() {
  const [activeTab, setActiveTab] = useState("faq");
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);

  const handleTicketCreated = (ticket: Ticket) => {
    setTickets((prev) => [ticket, ...prev]);
    setActiveTab("tickets");
  };

  const handleUpdateTicket = (updated: Ticket) => {
    setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  // Keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSpotlightOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-20">

      {/* ─── Hero ─────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/10 bg-gradient-to-br from-primary/10 via-violet-500/5 to-blue-500/5 p-5 sm:p-8 md:p-10">
        {/* Animated blobs */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 animate-pulse rounded-full bg-primary/8 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 left-20 h-48 w-48 animate-pulse rounded-full bg-violet-500/8 blur-2xl" style={{ animationDelay: "1s" }} />
        <div className="pointer-events-none absolute bottom-0 right-1/3 h-32 w-32 animate-pulse rounded-full bg-blue-500/8 blur-xl" style={{ animationDelay: "2s" }} />

        <div className="relative z-10">
          {/* Status + badge row */}
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <StatusOrb />
            <div className="flex items-center gap-1.5 rounded-full border border-border/60 bg-background/60 px-3 py-1 backdrop-blur-sm">
              <LifeBuoyIcon className="size-3.5 text-primary" />
              <span className="text-xs font-medium text-primary">Centre d&apos;aide Jaido</span>
            </div>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl md:text-[2.6rem] md:leading-tight">
            Comment pouvons-nous<br />
            <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">vous aider ?</span>
          </h1>
          <p className="mt-3 max-w-lg text-muted-foreground">
            Réponses instantanées, guides, tickets et diagnostic — tout ce qu&apos;il vous faut, en un seul endroit.
          </p>

          {/* Spotlight trigger */}
          <button
            onClick={() => setSpotlightOpen(true)}
            className="mt-6 flex h-12 w-full max-w-lg items-center gap-3 rounded-xl border border-border/60 bg-background/80 px-4 text-left shadow-sm backdrop-blur-sm transition-all hover:border-primary/30 hover:bg-background hover:shadow-md"
          >
            <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="flex-1 text-sm text-muted-foreground">Rechercher dans FAQ, guides, tickets...</span>
            <div className="flex items-center gap-1">
              <kbd className="rounded border border-border/60 bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">⌘K</kbd>
            </div>
          </button>

          {/* Popular topics */}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="text-xs text-muted-foreground self-center">Populaire :</span>
            {["Démarrage rapide", "Automatisation", "Connecter Slack", "Facturation"].map((topic) => (
              <button
                key={topic}
                onClick={() => setSpotlightOpen(true)}
                className="rounded-full border border-border/60 bg-background/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur-sm transition-all hover:border-primary/30 hover:bg-primary/5 hover:text-primary"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Stats strip ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { icon: CheckCircle2Icon, value: "99.9%", label: "Disponibilité", color: "text-green-500", bg: "bg-green-50 dark:bg-green-950/30" },
          { icon: ClockIcon, value: "< 2h", label: "Temps de réponse", color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/30" },
          { icon: TrendingUpIcon, value: "98%", label: "Satisfaction", color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-950/30" },
        ].map((s) => (
          <div key={s.label} className="flex flex-col items-center gap-1.5 rounded-xl border border-border/60 bg-card p-3 shadow-sm sm:flex-row sm:gap-3 sm:p-4">
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9 ${s.bg}`}>
              <s.icon className={`size-3.5 sm:size-4 ${s.color}`} />
            </div>
            <div className="text-center sm:text-left">
              <p className="font-bold text-sm">{s.value}</p>
              <p className="text-[10px] text-muted-foreground sm:text-[11px]">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ─── Navigation ───────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 rounded-2xl border border-border/60 bg-card p-1.5 shadow-sm">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-all ${
              activeTab === item.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <item.icon className="size-3.5 shrink-0" />
            <span className="hidden sm:block">{item.label}</span>
          </button>
        ))}
      </div>

      {/* ─── Tab Content ──────────────────────────────────────────────────── */}
      <div className="min-h-[400px]">
        {activeTab === "faq" && <TwoColumnFAQ />}
        {activeTab === "knowledge" && <MagazineGrid />}
        {activeTab === "tickets" && <TimelineTickets tickets={tickets} onNewTicket={() => setActiveTab("new-ticket")} onUpdateTicket={handleUpdateTicket} />}
        {activeTab === "diagnostic" && <DiagnosticTool />}
        {activeTab === "new-ticket" && <MultiStepTicketForm onTicketCreated={handleTicketCreated} />}
      </div>

      {/* Contact strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/30">
            <MailIcon className="size-4 text-blue-500" />
          </div>
          <div>
            <p className="text-xs font-semibold">Email</p>
            <p className="text-xs text-muted-foreground">support@jaido.fr</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 dark:bg-green-950/30">
            <MessageCircleIcon className="size-4 text-green-500" />
          </div>
          <div>
            <p className="text-xs font-semibold">Chat en direct</p>
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              <p className="text-xs text-muted-foreground">Disponible maintenant</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-950/30">
            <StethoscopeIcon className="size-4 text-violet-500" />
          </div>
          <button onClick={() => setActiveTab("diagnostic")} className="group flex items-center gap-1">
            <div>
              <p className="text-xs font-semibold">Diagnostic</p>
              <p className="text-xs text-muted-foreground">Vérifier votre système</p>
            </div>
            <ArrowRightIcon className="ml-2 size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Spotlight search */}
      {spotlightOpen && (
        <SpotlightSearch
          onClose={() => setSpotlightOpen(false)}
          onNavigate={(tab) => setActiveTab(tab)}
        />
      )}

      {/* Live chat */}
      <LiveChat />
    </div>
  );
}
