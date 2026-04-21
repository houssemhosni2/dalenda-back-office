"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  SparklesIcon,
  SendIcon,
  UsersIcon,
  TrendingUpIcon,
  AlertTriangleIcon,
  PlusIcon,
  SearchIcon,
  ArrowRightIcon,
  ShieldIcon,
  ServerIcon,
  ActivityIcon,
  ClockIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { QUICK_ACTIONS_CONFIG, PRIMARY_COUNT, type QuickActionConfig } from "./quick-actions-config";

// ─── Suggested AI prompts (admin-focused) ─────────────────────────────────────

interface SuggestedPrompt {
  id: string;
  label: string;
  icon: React.ElementType;
  prompt: string;
}

const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    id: "inactive-users",
    label: "Analyser les utilisateurs inactifs ce mois",
    icon: UsersIcon,
    prompt: "Analyse les utilisateurs inactifs ce mois et propose des actions de réengagement.",
  },
  {
    id: "weekly-summary",
    label: "Résumer l'activité de la semaine",
    icon: TrendingUpIcon,
    prompt: "Résume l'activité globale de la plateforme sur les 7 derniers jours.",
  },
  {
    id: "churn-risk",
    label: "Identifier les abonnements à risque",
    icon: AlertTriangleIcon,
    prompt: "Liste les abonnements à risque de churn et explique pourquoi.",
  },
];

// ─── Today's summary stats (mock — plug to API later) ─────────────────────────

const TODAY_STATS = [
  { value: "342", label: "Utilisateurs actifs" },
  { value: "3", label: "Tickets support", urgent: true },
  { value: "2", label: "Alertes système", urgent: true },
];

// ─── Live system stats ────────────────────────────────────────────────────────

const LIVE_STATS = [
  { icon: UsersIcon, label: "342 en ligne", color: "text-emerald-500", bg: "bg-emerald-500/10 border-emerald-500/20" },
  { icon: ServerIcon, label: "Tous services OK", color: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  { icon: ActivityIcon, label: "99.97% uptime", color: "text-violet-500", bg: "bg-violet-500/10 border-violet-500/20" },
  { icon: ClockIcon, label: "42ms latence", color: "text-amber-500", bg: "bg-amber-500/10 border-amber-500/20" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function greetingByTime() {
  const h = new Date().getHours();
  if (h < 12) return "Bonjour";
  if (h < 18) return "Bon après-midi";
  return "Bonsoir";
}

// ─── Component ────────────────────────────────────────────────────────────────

export function AdminAiAssistant() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [moreSearch, setMoreSearch] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [currentDate, setCurrentDate] = useState("");
  const [currentTime, setCurrentTime] = useState("");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setCurrentDate(now.toLocaleDateString("fr-FR", {
        weekday: "long", year: "numeric", month: "long", day: "numeric",
      }));
      setCurrentTime(now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }));
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, []);

  const primaryActions = QUICK_ACTIONS_CONFIG.slice(0, PRIMARY_COUNT);
  const extraActions = QUICK_ACTIONS_CONFIG.slice(PRIMARY_COUNT);
  const filteredExtras = moreSearch.trim()
    ? extraActions.filter(a =>
        a.title.toLowerCase().includes(moreSearch.toLowerCase()) ||
        a.description.toLowerCase().includes(moreSearch.toLowerCase()),
      )
    : extraActions;

  const triggerAction = (action: QuickActionConfig) => {
    const url = action.autoOpen ? `${action.href}?action=new` : action.href;
    router.push(url);
  };

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed) { toast.error("Écrivez une requête pour votre IA"); return; }
    setSending(true);
    setTimeout(() => {
      toast.success("Votre IA traite la demande...", { description: trimmed.slice(0, 80) + (trimmed.length > 80 ? "…" : "") });
      setValue("");
      setSending(false);
    }, 600);
  };

  const handleSuggestion = (p: SuggestedPrompt) => {
    setValue(p.prompt);
    textareaRef.current?.focus();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative"
    >
      {/* Decorative gradient blobs */}
      <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-purple-500/20 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -right-10 -bottom-10 h-40 w-40 rounded-full bg-pink-500/20 blur-3xl" aria-hidden />

      {/* Main unified card */}
      <div
        className="relative overflow-hidden rounded-2xl border bg-card/80 p-5 backdrop-blur-sm sm:p-6"
        style={{
          boxShadow:
            "-20px 20px 40px -15px rgba(168, 85, 247, 0.25), 20px 20px 40px -15px rgba(236, 72, 153, 0.2)",
        }}
      >
        {/* Subtle gradient line at top */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/40 to-transparent" />

        {/* ─── Greeting + live stats (was welcome header) ─── */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="flex items-center gap-2.5"
            >
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                {greetingByTime()}, Admin
              </h1>
              <Badge variant="outline" className="gap-1.5 border-primary/30 bg-primary/5">
                <ShieldIcon className="h-3 w-3 text-primary" />
                <span className="text-[11px] font-medium">Super Admin</span>
              </Badge>
            </motion.div>
            {currentDate && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="capitalize">{currentDate}</span>
                <span>•</span>
                <span>{currentTime}</span>
              </div>
            )}
          </div>

          {/* Live stats pills */}
          <div className="flex flex-wrap gap-1.5">
            {LIVE_STATS.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15 + index * 0.06 }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm ${stat.bg}`}
              >
                <motion.div
                  animate={{ scale: [1, 1.25, 1] }}
                  transition={{ duration: 2, repeat: Infinity, delay: index * 0.5 }}
                >
                  <stat.icon className={`h-3 w-3 ${stat.color}`} />
                </motion.div>
                <span>{stat.label}</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="my-4 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        {/* ─── AI summary line ─── */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shrink-0">
            <SparklesIcon className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-semibold tracking-tight sm:text-base">
              Voici ce que j'ai géré pour vous aujourd'hui
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
              {TODAY_STATS.map((s, i) => (
                <span key={s.label} className="inline-flex items-center gap-1">
                  {i > 0 && <span className="text-muted-foreground/40">·</span>}
                  <strong className={s.urgent ? "text-amber-600 dark:text-amber-400" : "text-foreground"}>{s.value}</strong>
                  <span>{s.label}</span>
                </span>
              ))}
              <span className="text-muted-foreground/40">·</span>
              <span>Nécessitent votre validation</span>
            </p>
          </div>
        </div>

        {/* Prompt textarea + send */}
        <div className="mt-3">
          <div className="group relative rounded-xl border bg-background/70 transition-all focus-within:border-primary/40 focus-within:bg-background focus-within:shadow-sm">
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
              }}
              placeholder="Demandez-moi de gérer vos emails, tâches ou automatisations..."
              className="w-full resize-none bg-transparent px-4 py-3 pr-28 text-sm placeholder:text-muted-foreground focus:outline-none"
              rows={2}
              disabled={sending}
            />
            <button
              onClick={handleSend}
              disabled={sending || !value.trim()}
              className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-md transition-all hover:shadow-lg hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              style={{ background: "linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)" }}
            >
              {sending ? (
                <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="inline-block">
                  <SendIcon className="h-3.5 w-3.5" />
                </motion.span>
              ) : (
                <SendIcon className="h-3.5 w-3.5" />
              )}
              <span>{sending ? "Envoi..." : "Envoyer"}</span>
            </button>
          </div>
          <p className="mt-1.5 text-[10px] text-muted-foreground/70">
            Appuyez sur <kbd className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">Entrée</kbd> pour envoyer, <kbd className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">Maj + Entrée</kbd> pour une nouvelle ligne
          </p>
        </div>

        {/* Suggested prompts */}
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((p, i) => (
            <motion.button
              key={p.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.05 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleSuggestion(p)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/60 px-3 py-1.5 text-xs font-medium text-foreground/80 transition-all hover:border-violet-500/40 hover:bg-violet-500/5 hover:text-foreground"
            >
              <SparklesIcon className="h-3 w-3 text-violet-500" />
              <span>{p.label}</span>
            </motion.button>
          ))}
        </div>

        {/* Divider */}
        <div className="my-5 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        {/* ─── Quick access ─── */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="h-3.5 w-0.5 rounded-full bg-primary" />
              Accès rapide
            </h3>
            <Badge variant="outline" className="gap-1 text-[10px] px-2 py-0.5">
              <SparklesIcon className="h-2.5 w-2.5 text-primary" />
              {QUICK_ACTIONS_CONFIG.length} actions
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {primaryActions.map((action, i) => (
              <motion.button
                key={action.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + i * 0.04 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => triggerAction(action)}
                title={action.description}
                className="group/qa relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-border/60 bg-background/70 px-3 py-1.5 text-xs font-medium transition-all hover:border-primary/30 hover:shadow-sm"
              >
                <span className={`absolute inset-0 opacity-0 transition-opacity group-hover/qa:opacity-10 bg-gradient-to-r ${action.gradient}`} />
                <span className={`relative flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br ${action.gradient} text-white shadow-sm`}>
                  <action.icon className="h-3 w-3" />
                </span>
                <span className="relative">{action.title}</span>
                <ArrowRightIcon className="relative h-3 w-3 opacity-0 transition-all group-hover/qa:opacity-100 group-hover/qa:translate-x-0.5 text-muted-foreground" />
              </motion.button>
            ))}

            {/* More actions popover */}
            {extraActions.length > 0 && (
              <Popover open={moreOpen} onOpenChange={(v) => { setMoreOpen(v); if (!v) setMoreSearch(""); }}>
                <PopoverTrigger asChild>
                  <motion.button
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 + primaryActions.length * 0.04 }}
                    whileHover={{ y: -2, scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    title={`Voir ${extraActions.length} actions supplémentaires`}
                    className="group/more relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-border bg-background/70 text-muted-foreground transition-all hover:border-primary/40 hover:text-primary hover:shadow-sm"
                  >
                    <PlusIcon className="h-3.5 w-3.5 transition-transform group-hover/more:rotate-90" />
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                      {extraActions.length}
                    </span>
                  </motion.button>
                </PopoverTrigger>

                <PopoverContent align="end" sideOffset={8} className="w-80 p-0 overflow-hidden">
                  <div className="relative overflow-hidden border-b">
                    <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-primary/10 blur-2xl" />
                    <div className="relative px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                          <SparklesIcon className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Plus d'actions rapides</p>
                          <p className="text-[10px] text-muted-foreground">{extraActions.length} actions disponibles</p>
                        </div>
                      </div>
                      <div className="relative mt-3">
                        <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                          value={moreSearch}
                          onChange={(e) => setMoreSearch(e.target.value)}
                          placeholder="Rechercher une action..."
                          className="pl-8 h-8 text-xs"
                          autoFocus
                        />
                      </div>
                    </div>
                  </div>

                  <div className="max-h-[340px] overflow-y-auto p-2">
                    {filteredExtras.length === 0 ? (
                      <div className="py-8 text-center text-xs text-muted-foreground">
                        Aucune action ne correspond à &quot;{moreSearch}&quot;
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {filteredExtras.map((action, i) => (
                          <motion.button
                            key={action.id}
                            initial={{ opacity: 0, x: -5 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.02 }}
                            onClick={() => { triggerAction(action); setMoreOpen(false); setMoreSearch(""); }}
                            className="group/item w-full flex items-center gap-3 rounded-lg p-2 text-left transition-all hover:bg-muted/60"
                          >
                            <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${action.gradient} text-white shadow-sm shrink-0 transition-transform group-hover/item:scale-110`}>
                              <action.icon className="h-3.5 w-3.5" />
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium truncate">{action.title}</p>
                              <p className="text-[10px] text-muted-foreground truncate">{action.description}</p>
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
