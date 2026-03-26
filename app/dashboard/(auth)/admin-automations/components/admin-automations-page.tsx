"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BrainCircuitIcon,
  SearchIcon,
  XIcon,
  CheckIcon,
  PlayIcon,
  PauseIcon,
  Trash2Icon,
  RefreshCwIcon,
  AlertTriangleIcon,
  ClockIcon,
  ZapIcon,
  ActivityIcon,
  MailIcon,
  DatabaseIcon,
  GlobeIcon,
  WebhookIcon,
  CalendarIcon,
  FileTextIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  FilterIcon,
  EyeIcon,
  CopyIcon,
  SettingsIcon,
  ToggleLeftIcon,
  ToggleRightIcon,
  ChevronRightIcon,
  ArrowRightIcon,
  TimerIcon,
  CircleCheckIcon,
  CircleXIcon,
  CircleAlertIcon,
  BarChart3Icon,
  InfoIcon,
  SparklesIcon,
  UsersIcon,
  DownloadIcon,
  PlusIcon,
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

type AutoStatus = "active" | "paused" | "error" | "draft";
type TriggerType = "schedule" | "webhook" | "event" | "manual";
type LogLevel = "success" | "error" | "warning" | "info";

interface AutomationLog {
  id: string;
  timestamp: string;
  level: LogLevel;
  message: string;
  duration?: string;
}

interface Automation {
  id: string;
  name: string;
  description: string;
  owner: string;
  ownerInitials: string;
  ownerColor: string;
  status: AutoStatus;
  trigger: TriggerType;
  triggerDetail: string;
  steps: number;
  lastRun: string;
  lastStatus: LogLevel;
  nextRun: string;
  totalRuns: number;
  successRate: number;
  avgDuration: string;
  createdAt: string;
  category: string;
  logs: AutomationLog[];
}

// ─── Config ───────────────────────────────────────────────────────────────────

const statusConfig: Record<AutoStatus, { label: string; color: string; bg: string; dot: string }> = {
  active: { label: "Actif", color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-900/30", dot: "bg-green-500" },
  paused: { label: "En pause", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500" },
  error: { label: "Erreur", color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500" },
  draft: { label: "Brouillon", color: "text-slate-500 dark:text-slate-400", bg: "bg-slate-50 dark:bg-slate-800", dot: "bg-slate-400" },
};

const triggerConfig: Record<TriggerType, { label: string; icon: React.ElementType; color: string }> = {
  schedule: { label: "Planifié", icon: CalendarIcon, color: "text-blue-500" },
  webhook: { label: "Webhook", icon: WebhookIcon, color: "text-violet-500" },
  event: { label: "Événement", icon: ZapIcon, color: "text-amber-500" },
  manual: { label: "Manuel", icon: PlayIcon, color: "text-slate-500" },
};

const logLevelConfig: Record<LogLevel, { color: string; bg: string; icon: React.ElementType }> = {
  success: { color: "text-green-600", bg: "bg-green-50 dark:bg-green-900/30", icon: CircleCheckIcon },
  error: { color: "text-red-600", bg: "bg-red-50 dark:bg-red-900/30", icon: CircleXIcon },
  warning: { color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/30", icon: CircleAlertIcon },
  info: { color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/30", icon: InfoIcon },
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const initialAutomations: Automation[] = [
  {
    id: "AUTO-001", name: "Backup quotidien BDD", description: "Sauvegarde automatique de la base de données PostgreSQL chaque nuit à 3h.",
    owner: "Toby Belhome", ownerInitials: "TB", ownerColor: "bg-violet-500",
    status: "active", trigger: "schedule", triggerDetail: "Chaque jour à 03:00", steps: 4,
    lastRun: "Aujourd'hui, 03:00", lastStatus: "success", nextRun: "Demain, 03:00",
    totalRuns: 365, successRate: 99.7, avgDuration: "2m 34s", createdAt: "01/01/2025", category: "Infrastructure",
    logs: [
      { id: "l1", timestamp: "Aujourd'hui 03:02", level: "success", message: "Backup terminé — 2.4 Go compressé", duration: "2m 34s" },
      { id: "l2", timestamp: "Hier 03:01", level: "success", message: "Backup terminé — 2.4 Go compressé", duration: "2m 28s" },
      { id: "l3", timestamp: "Il y a 2j 03:03", level: "success", message: "Backup terminé — 2.3 Go compressé", duration: "2m 45s" },
    ],
  },
  {
    id: "AUTO-002", name: "Email de bienvenue", description: "Envoie un email personnalisé aux nouveaux inscrits avec guide de démarrage.",
    owner: "Sofia Martin", ownerInitials: "SM", ownerColor: "bg-rose-500",
    status: "active", trigger: "event", triggerDetail: "Nouvel utilisateur inscrit", steps: 3,
    lastRun: "Aujourd'hui, 14h32", lastStatus: "success", nextRun: "Sur événement",
    totalRuns: 1847, successRate: 98.2, avgDuration: "1.2s", createdAt: "15/01/2025", category: "Communication",
    logs: [
      { id: "l4", timestamp: "Aujourd'hui 14:32", level: "success", message: "Email envoyé à lea.d@gmail.com", duration: "1.1s" },
      { id: "l5", timestamp: "Aujourd'hui 10:15", level: "success", message: "Email envoyé à test@mail.com", duration: "1.3s" },
      { id: "l6", timestamp: "Hier 16:45", level: "error", message: "Échec envoi — SMTP timeout vers omar.f@proton.me", duration: "30s" },
    ],
  },
  {
    id: "AUTO-003", name: "Sync CRM Slack", description: "Synchronise les nouveaux tickets support vers le canal #support Slack.",
    owner: "Karim Benzaoui", ownerInitials: "KB", ownerColor: "bg-emerald-500",
    status: "error", trigger: "webhook", triggerDetail: "POST /api/webhooks/slack-sync", steps: 5,
    lastRun: "Il y a 2h", lastStatus: "error", nextRun: "Sur webhook",
    totalRuns: 523, successRate: 87.4, avgDuration: "3.8s", createdAt: "01/03/2025", category: "Intégration",
    logs: [
      { id: "l7", timestamp: "Il y a 2h", level: "error", message: "Slack API 401 — Token expiré. Reconnexion nécessaire.", duration: "0.5s" },
      { id: "l8", timestamp: "Il y a 4h", level: "error", message: "Slack API 401 — Token expiré", duration: "0.4s" },
      { id: "l9", timestamp: "Il y a 6h", level: "warning", message: "Rate limit Slack approché (80/100 req/min)", duration: "3.2s" },
    ],
  },
  {
    id: "AUTO-004", name: "Nettoyage sessions expirées", description: "Supprime les sessions utilisateur expirées depuis plus de 7 jours.",
    owner: "Toby Belhome", ownerInitials: "TB", ownerColor: "bg-violet-500",
    status: "active", trigger: "schedule", triggerDetail: "Chaque dimanche à 02:00", steps: 2,
    lastRun: "Dimanche, 02:00", lastStatus: "success", nextRun: "Dimanche prochain, 02:00",
    totalRuns: 52, successRate: 100, avgDuration: "45s", createdAt: "01/02/2025", category: "Infrastructure",
    logs: [
      { id: "l10", timestamp: "Dimanche 02:00", level: "success", message: "847 sessions supprimées", duration: "42s" },
      { id: "l11", timestamp: "Dimanche dernier", level: "success", message: "612 sessions supprimées", duration: "38s" },
    ],
  },
  {
    id: "AUTO-005", name: "Alerte quota AI > 80%", description: "Notifie l'utilisateur par email et notification quand son quota AI dépasse 80%.",
    owner: "Sofia Martin", ownerInitials: "SM", ownerColor: "bg-rose-500",
    status: "active", trigger: "event", triggerDetail: "Quota AI > 80%", steps: 3,
    lastRun: "Aujourd'hui, 11h00", lastStatus: "success", nextRun: "Sur événement",
    totalRuns: 234, successRate: 100, avgDuration: "0.8s", createdAt: "10/02/2025", category: "Notification",
    logs: [
      { id: "l12", timestamp: "Aujourd'hui 11:00", level: "success", message: "Alerte envoyée à nadia.b@gmail.com (91%)", duration: "0.7s" },
      { id: "l13", timestamp: "Hier 15:30", level: "success", message: "Alerte envoyée à sofia.martin@gmail.com (82%)", duration: "0.9s" },
    ],
  },
  {
    id: "AUTO-006", name: "Rapport hebdomadaire admin", description: "Génère et envoie le rapport d'activité hebdomadaire aux admins.",
    owner: "Toby Belhome", ownerInitials: "TB", ownerColor: "bg-violet-500",
    status: "active", trigger: "schedule", triggerDetail: "Chaque lundi à 08:00", steps: 6,
    lastRun: "Lundi, 08:00", lastStatus: "success", nextRun: "Lundi prochain, 08:00",
    totalRuns: 48, successRate: 95.8, avgDuration: "12s", createdAt: "20/01/2025", category: "Reporting",
    logs: [
      { id: "l14", timestamp: "Lundi 08:00", level: "success", message: "Rapport envoyé à 3 admins — PDF 2.1 Mo", duration: "11s" },
      { id: "l15", timestamp: "Lundi dernier", level: "warning", message: "Rapport généré mais 1 admin email bounce", duration: "14s" },
    ],
  },
  {
    id: "AUTO-007", name: "Relance factures impayées", description: "Envoie un rappel automatique 3 jours après l'échéance d'une facture impayée.",
    owner: "Mattias Renard", ownerInitials: "MR", ownerColor: "bg-indigo-500",
    status: "paused", trigger: "schedule", triggerDetail: "Chaque jour à 09:00", steps: 4,
    lastRun: "Il y a 5 jours", lastStatus: "success", nextRun: "— (en pause)",
    totalRuns: 89, successRate: 96.6, avgDuration: "4.5s", createdAt: "15/02/2025", category: "Facturation",
    logs: [
      { id: "l16", timestamp: "Il y a 5 jours", level: "success", message: "2 relances envoyées", duration: "4.2s" },
      { id: "l17", timestamp: "Il y a 6 jours", level: "info", message: "Aucune facture impayée à relancer", duration: "0.3s" },
    ],
  },
  {
    id: "AUTO-008", name: "Détection de spam AI", description: "Analyse les nouveaux posts communauté avec l'IA pour détecter le spam.",
    owner: "Karim Benzaoui", ownerInitials: "KB", ownerColor: "bg-emerald-500",
    status: "active", trigger: "event", triggerDetail: "Nouveau post publié", steps: 4,
    lastRun: "Aujourd'hui, 15h10", lastStatus: "success", nextRun: "Sur événement",
    totalRuns: 3420, successRate: 99.1, avgDuration: "2.1s", createdAt: "01/03/2025", category: "Modération",
    logs: [
      { id: "l18", timestamp: "Aujourd'hui 15:10", level: "success", message: "Post analysé — score spam: 0.02 (OK)", duration: "1.9s" },
      { id: "l19", timestamp: "Aujourd'hui 14:45", level: "warning", message: "Post flaggé — score spam: 0.78 → masqué auto", duration: "2.3s" },
      { id: "l20", timestamp: "Aujourd'hui 12:30", level: "success", message: "Post analysé — score spam: 0.05 (OK)", duration: "2.0s" },
    ],
  },
  {
    id: "AUTO-009", name: "Export données RGPD", description: "Exporte les données personnelles d'un utilisateur sur demande (conformité RGPD).",
    owner: "Toby Belhome", ownerInitials: "TB", ownerColor: "bg-violet-500",
    status: "draft", trigger: "manual", triggerDetail: "Déclenché manuellement", steps: 7,
    lastRun: "Jamais", lastStatus: "info", nextRun: "—",
    totalRuns: 0, successRate: 0, avgDuration: "—", createdAt: "20/03/2026", category: "Conformité",
    logs: [],
  },
];

// ─── Tabs ─────────────────────────────────────────────────────────────────────

const tabs = [
  { id: "overview", label: "Vue d'ensemble", icon: BarChart3Icon },
  { id: "workflows", label: "Workflows", icon: BrainCircuitIcon, badge: "9" },
  { id: "logs", label: "Logs en direct", icon: ActivityIcon },
  { id: "templates", label: "Templates", icon: CopyIcon },
];

// ─── KPI Cards ────────────────────────────────────────────────────────────────

function KpiCards({ autos }: { autos: Automation[] }) {
  const active = autos.filter(a => a.status === "active").length;
  const errors = autos.filter(a => a.status === "error").length;
  const totalRuns = autos.reduce((s, a) => s + a.totalRuns, 0);
  const avgSuccess = autos.filter(a => a.totalRuns > 0).reduce((s, a) => s + a.successRate, 0) / Math.max(autos.filter(a => a.totalRuns > 0).length, 1);

  const kpis = [
    { label: "WORKFLOWS ACTIFS", value: active, trend: `${autos.length} au total`, icon: BrainCircuitIcon, iconColor: "text-green-500", iconBg: "bg-green-50 dark:bg-green-900/20" },
    { label: "EN ERREUR", value: errors, trend: errors > 0 ? "Action requise" : "Tout va bien", icon: AlertTriangleIcon, iconColor: errors > 0 ? "text-red-500" : "text-green-500", iconBg: errors > 0 ? "bg-red-50 dark:bg-red-900/20" : "bg-green-50 dark:bg-green-900/20" },
    { label: "EXÉCUTIONS TOTALES", value: totalRuns.toLocaleString(), trend: "+12.3% ce mois", icon: ActivityIcon, iconColor: "text-blue-500", iconBg: "bg-blue-50 dark:bg-blue-900/20" },
    { label: "TAUX DE SUCCÈS MOYEN", value: `${avgSuccess.toFixed(1)}%`, trend: "+0.8% vs mois dernier", icon: CircleCheckIcon, iconColor: "text-emerald-500", iconBg: "bg-emerald-50 dark:bg-emerald-900/20" },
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
                  <p className="mt-1 text-xs text-muted-foreground">{kpi.trend}</p>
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

function OverviewTab({ autos }: { autos: Automation[] }) {
  const errorAutos = autos.filter(a => a.status === "error");
  const recentLogs = autos.flatMap(a => a.logs.map(l => ({ ...l, autoName: a.name, autoId: a.id }))).sort((a, b) => b.id.localeCompare(a.id)).slice(0, 8);
  const categories = [...new Set(autos.map(a => a.category))];

  return (
    <div className="space-y-6">
      {/* Error alerts */}
      {errorAutos.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-900/10">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangleIcon className="h-4 w-4 text-red-500" />
                <h3 className="font-semibold text-red-600 dark:text-red-400 text-sm">{errorAutos.length} workflow(s) en erreur</h3>
              </div>
              <div className="space-y-2">
                {errorAutos.map(auto => (
                  <div key={auto.id} className="flex items-center justify-between rounded-lg bg-white dark:bg-background border p-3">
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                      <div>
                        <p className="text-sm font-medium">{auto.name}</p>
                        <p className="text-xs text-red-500">{auto.logs[0]?.message}</p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">{auto.lastRun}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Category breakdown */}
        <div className="lg:col-span-4">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold mb-4">Par catégorie</h3>
              <div className="space-y-3">
                {categories.map(cat => {
                  const count = autos.filter(a => a.category === cat).length;
                  const active = autos.filter(a => a.category === cat && a.status === "active").length;
                  return (
                    <div key={cat} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-sm bg-primary/20" />
                        <span className="text-sm">{cat}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{active}/{count} actifs</span>
                        <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-primary rounded-full" style={{ width: `${(active / count) * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent activity */}
        <div className="lg:col-span-8">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold">Activité récente</h3>
                <Badge variant="outline" className="gap-1 text-[10px]"><div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" /> En direct</Badge>
              </div>
              <div className="space-y-1">
                {recentLogs.map((log, i) => {
                  const cfg = logLevelConfig[log.level];
                  const Icon = cfg.icon;
                  return (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted/30 transition-colors"
                    >
                      <Icon className={`h-4 w-4 flex-shrink-0 ${cfg.color}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs truncate"><span className="font-medium">{log.autoName}</span> — {log.message}</p>
                      </div>
                      {log.duration && <span className="text-[10px] text-muted-foreground">{log.duration}</span>}
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">{log.timestamp}</span>
                    </motion.div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Top performers */}
      <Card className="border-border/50">
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold mb-4">Top 5 workflows les plus exécutés</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            {autos.sort((a, b) => b.totalRuns - a.totalRuns).slice(0, 5).map((auto, i) => (
              <div key={auto.id} className="rounded-lg border p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">#{i + 1}</p>
                <p className="text-sm font-medium truncate">{auto.name}</p>
                <p className="text-xl font-bold mt-1">{auto.totalRuns.toLocaleString()}</p>
                <p className="text-[10px] text-muted-foreground">exécutions</p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div className={`h-full rounded-full ${auto.successRate > 95 ? "bg-green-500" : auto.successRate > 85 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${auto.successRate}%` }} />
                </div>
                <p className="text-[10px] mt-1">{auto.successRate}% succès</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Workflows Tab ────────────────────────────────────────────────────────────

function WorkflowsTab({
  autos,
  onToggle,
  onDelete,
  onRetry,
  onSelect,
}: {
  autos: Automation[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onRetry: (id: string) => void;
  onSelect: (auto: Automation) => void;
}) {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterTrigger, setFilterTrigger] = useState("all");

  const filtered = useMemo(() => {
    let list = [...autos];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(a => a.name.toLowerCase().includes(q) || a.owner.toLowerCase().includes(q) || a.category.toLowerCase().includes(q));
    }
    if (filterStatus !== "all") list = list.filter(a => a.status === filterStatus);
    if (filterTrigger !== "all") list = list.filter(a => a.trigger === filterTrigger);
    return list;
  }, [autos, search, filterStatus, filterTrigger]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher workflow, owner, catégorie..." className="pl-9" />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            {Object.entries(statusConfig).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterTrigger} onValueChange={setFilterTrigger}>
          <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les triggers</SelectItem>
            {Object.entries(triggerConfig).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">{filtered.length} workflow(s)</span>
      </div>

      {/* Workflow cards */}
      <div className="space-y-3">
        {filtered.map((auto, i) => {
          const st = statusConfig[auto.status];
          const tr = triggerConfig[auto.trigger];
          const TrIcon = tr.icon;

          return (
            <motion.div
              key={auto.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Card className={`border-border/50 overflow-hidden transition-all hover:shadow-md cursor-pointer ${auto.status === "error" ? "border-l-4 border-l-red-500" : ""}`}
                onClick={() => onSelect(auto)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    {/* Status indicator */}
                    <div className={`mt-1 flex h-10 w-10 items-center justify-center rounded-xl flex-shrink-0 ${st.bg}`}>
                      <BrainCircuitIcon className={`h-5 w-5 ${st.color}`} />
                    </div>

                    {/* Main info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-sm">{auto.name}</h3>
                        <Badge className={`${st.bg} ${st.color} gap-1 text-[10px]`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${st.dot} ${auto.status === "error" ? "animate-pulse" : ""}`} />
                          {st.label}
                        </Badge>
                        <Badge variant="outline" className="gap-1 text-[10px]">
                          <TrIcon className={`h-2.5 w-2.5 ${tr.color}`} />
                          {tr.label}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">{auto.category}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{auto.description}</p>

                      {/* Stats row */}
                      <div className="flex items-center gap-4 mt-2 flex-wrap">
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <ActivityIcon className="h-3 w-3" /> {auto.totalRuns} exécutions
                        </span>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <CircleCheckIcon className="h-3 w-3" /> {auto.successRate}% succès
                        </span>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <TimerIcon className="h-3 w-3" /> ~{auto.avgDuration}
                        </span>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <ClockIcon className="h-3 w-3" /> {auto.lastRun}
                        </span>
                      </div>
                    </div>

                    {/* Owner + Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <div className={`h-7 w-7 rounded-full ${auto.ownerColor} flex items-center justify-center text-[9px] font-bold text-white`} title={auto.owner}>
                        {auto.ownerInitials}
                      </div>
                      <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                        {auto.status === "error" && (
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onRetry(auto.id)} title="Relancer">
                            <RefreshCwIcon className="h-3.5 w-3.5 text-amber-500" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onToggle(auto.id)} title={auto.status === "active" ? "Pause" : "Activer"}>
                          {auto.status === "active" ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5 text-green-500" />}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500" onClick={() => onDelete(auto.id)} title="Supprimer">
                          <Trash2Icon className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border-2 border-dashed py-16 text-center">
          <BrainCircuitIcon className="mx-auto h-10 w-10 text-muted-foreground/30" />
          <p className="mt-2 text-sm text-muted-foreground">Aucun workflow trouvé</p>
        </div>
      )}
    </div>
  );
}

// ─── Logs Tab ─────────────────────────────────────────────────────────────────

function LogsTab({ autos }: { autos: Automation[] }) {
  const [filterLevel, setFilterLevel] = useState("all");
  const allLogs = autos.flatMap(a => a.logs.map(l => ({ ...l, autoName: a.name, autoId: a.id }))).sort((a, b) => b.id.localeCompare(a.id));
  const filtered = filterLevel === "all" ? allLogs : allLogs.filter(l => l.level === filterLevel);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Badge variant="outline" className="gap-1"><div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" /> En direct</Badge>
        <Select value={filterLevel} onValueChange={setFilterLevel}>
          <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les niveaux</SelectItem>
            <SelectItem value="success">Succès</SelectItem>
            <SelectItem value="error">Erreur</SelectItem>
            <SelectItem value="warning">Avertissement</SelectItem>
            <SelectItem value="info">Info</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">{filtered.length} entrées</span>
      </div>

      <Card className="border-border/50 overflow-hidden">
        <div className="divide-y">
          {filtered.map((log, i) => {
            const cfg = logLevelConfig[log.level];
            const Icon = cfg.icon;
            return (
              <motion.div
                key={`${log.autoId}-${log.id}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors"
              >
                <Icon className={`h-4 w-4 flex-shrink-0 ${cfg.color}`} />
                <span className="text-xs font-mono text-muted-foreground w-28 flex-shrink-0">{log.timestamp}</span>
                <Badge variant="outline" className="text-[10px] w-20 justify-center flex-shrink-0">{log.autoName.length > 12 ? log.autoName.slice(0, 12) + "…" : log.autoName}</Badge>
                <span className="text-xs flex-1 truncate">{log.message}</span>
                {log.duration && <span className="text-[10px] text-muted-foreground flex-shrink-0">{log.duration}</span>}
              </motion.div>
            );
          })}
        </div>
        {filtered.length === 0 && (
          <div className="py-12 text-center">
            <ActivityIcon className="mx-auto h-8 w-8 text-muted-foreground/30" />
            <p className="mt-2 text-sm text-muted-foreground">Aucun log pour ce filtre</p>
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── Templates Tab ────────────────────────────────────────────────────────────

const templates = [
  { id: "t1", name: "Email de bienvenue", description: "Envoie un email personnalisé aux nouveaux inscrits", trigger: "event" as TriggerType, category: "Communication", steps: 3, users: 342, icon: MailIcon, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-900/20" },
  { id: "t2", name: "Backup automatique", description: "Sauvegarde planifiée de la base de données", trigger: "schedule" as TriggerType, category: "Infrastructure", steps: 4, users: 156, icon: DatabaseIcon, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
  { id: "t3", name: "Sync Slack", description: "Synchronise les événements vers un canal Slack", trigger: "webhook" as TriggerType, category: "Intégration", steps: 5, users: 89, icon: GlobeIcon, color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-900/20" },
  { id: "t4", name: "Alerte quota", description: "Notifie quand un utilisateur atteint ses limites", trigger: "event" as TriggerType, category: "Notification", steps: 3, users: 278, icon: AlertTriangleIcon, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-900/20" },
  { id: "t5", name: "Rapport PDF", description: "Génère et envoie des rapports périodiques en PDF", trigger: "schedule" as TriggerType, category: "Reporting", steps: 6, users: 134, icon: FileTextIcon, color: "text-rose-500", bg: "bg-rose-50 dark:bg-rose-900/20" },
  { id: "t6", name: "Détection spam IA", description: "Analyse le contenu avec l'IA pour détecter le spam", trigger: "event" as TriggerType, category: "Modération", steps: 4, users: 67, icon: SparklesIcon, color: "text-purple-500", bg: "bg-purple-50 dark:bg-purple-900/20" },
  { id: "t7", name: "Relance impayés", description: "Envoie des rappels automatiques pour les factures en retard", trigger: "schedule" as TriggerType, category: "Facturation", steps: 4, users: 201, icon: RefreshCwIcon, color: "text-orange-500", bg: "bg-orange-50 dark:bg-orange-900/20" },
  { id: "t8", name: "Nettoyage données", description: "Supprime les données expirées (sessions, tokens, cache)", trigger: "schedule" as TriggerType, category: "Infrastructure", steps: 2, users: 98, icon: Trash2Icon, color: "text-slate-500", bg: "bg-slate-50 dark:bg-slate-800/20" },
];

function TemplatesTab() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <InfoIcon className="h-4 w-4 text-blue-500" />
        <p className="text-sm text-muted-foreground">Templates prêts à l'emploi. Cliquez pour créer un workflow basé sur ce modèle.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {templates.map((tpl, i) => {
          const tr = triggerConfig[tpl.trigger];
          return (
            <motion.div
              key={tpl.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="border-border/50 group cursor-pointer transition-all hover:shadow-lg hover:-translate-y-0.5">
                <CardContent className="p-5">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tpl.bg} mb-3`}>
                    <tpl.icon className={`h-5 w-5 ${tpl.color}`} />
                  </div>
                  <h4 className="font-semibold text-sm">{tpl.name}</h4>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{tpl.description}</p>
                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    <Badge variant="outline" className="text-[10px] gap-1">
                      <tr.icon className={`h-2.5 w-2.5 ${tr.color}`} />
                      {tr.label}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">{tpl.steps} étapes</Badge>
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t">
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1"><UsersIcon className="h-3 w-3" /> {tpl.users} utilisations</span>
                    <Button size="sm" variant="ghost" className="h-7 text-xs gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => toast.success(`Template "${tpl.name}" ajouté en brouillon`)}>
                      <PlusIcon className="h-3 w-3" /> Utiliser
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Detail Panel ─────────────────────────────────────────────────────────────

function DetailPanel({ auto, onClose }: { auto: Automation; onClose: () => void }) {
  const st = statusConfig[auto.status];
  const tr = triggerConfig[auto.trigger];
  const TrIcon = tr.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="fixed inset-y-0 right-0 z-40 w-full max-w-md border-l bg-background shadow-2xl overflow-y-auto"
    >
      <div className="sticky top-0 z-10 border-b bg-background px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">{auto.name}</h2>
            <p className="text-xs text-muted-foreground">{auto.id}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><XIcon className="h-4 w-4" /></Button>
        </div>
        <div className="flex items-center gap-2 mt-2">
          <Badge className={`${st.bg} ${st.color} gap-1`}><span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />{st.label}</Badge>
          <Badge variant="outline" className="gap-1 text-[10px]"><TrIcon className={`h-2.5 w-2.5 ${tr.color}`} />{tr.label}</Badge>
          <Badge variant="outline" className="text-[10px]">{auto.category}</Badge>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <p className="text-sm text-muted-foreground">{auto.description}</p>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Exécutions", value: auto.totalRuns.toLocaleString() },
            { label: "Taux succès", value: `${auto.successRate}%` },
            { label: "Durée moyenne", value: auto.avgDuration },
            { label: "Étapes", value: auto.steps },
            { label: "Déclencheur", value: auto.triggerDetail },
            { label: "Prochain run", value: auto.nextRun },
          ].map((s, i) => (
            <div key={i} className="rounded-lg border p-3">
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
              <p className="text-sm font-semibold mt-0.5">{s.value}</p>
            </div>
          ))}
        </div>

        {/* Owner */}
        <div className="flex items-center gap-3 rounded-lg border p-3">
          <div className={`h-8 w-8 rounded-full ${auto.ownerColor} flex items-center justify-center text-[10px] font-bold text-white`}>{auto.ownerInitials}</div>
          <div>
            <p className="text-sm font-medium">{auto.owner}</p>
            <p className="text-[10px] text-muted-foreground">Créé le {auto.createdAt}</p>
          </div>
        </div>

        {/* Logs */}
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground tracking-wider mb-3">DERNIERS LOGS</h4>
          <div className="space-y-1">
            {auto.logs.map((log, i) => {
              const cfg = logLevelConfig[log.level];
              const Icon = cfg.icon;
              return (
                <div key={log.id} className="flex items-start gap-2 rounded-lg p-2 hover:bg-muted/30">
                  <Icon className={`h-3.5 w-3.5 mt-0.5 flex-shrink-0 ${cfg.color}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs">{log.message}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-muted-foreground">{log.timestamp}</span>
                      {log.duration && <span className="text-[10px] text-muted-foreground">• {log.duration}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
            {auto.logs.length === 0 && <p className="text-xs text-muted-foreground italic">Aucun log disponible</p>}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function AdminAutomationsPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [autos, setAutos] = useState(initialAutomations);
  const [selectedAuto, setSelectedAuto] = useState<Automation | null>(null);

  const handleToggle = useCallback((id: string) => {
    setAutos(prev => prev.map(a => {
      if (a.id !== id) return a;
      const next = a.status === "active" ? "paused" : "active";
      toast.success(next === "active" ? `${a.name} activé` : `${a.name} mis en pause`);
      return { ...a, status: next as AutoStatus };
    }));
  }, []);

  const handleDelete = useCallback((id: string) => {
    setAutos(prev => prev.filter(a => a.id !== id));
    if (selectedAuto?.id === id) setSelectedAuto(null);
    toast.success("Workflow supprimé");
  }, [selectedAuto]);

  const handleRetry = useCallback((id: string) => {
    setAutos(prev => prev.map(a => {
      if (a.id !== id) return a;
      return {
        ...a,
        lastRun: "Maintenant",
        lastStatus: "info" as LogLevel,
        logs: [{ id: `retry-${Date.now()}`, timestamp: "Maintenant", level: "info" as LogLevel, message: "Relance manuelle en cours...", duration: "—" }, ...a.logs],
      };
    }));
    toast.success("Relance en cours...");
    setTimeout(() => {
      setAutos(prev => prev.map(a => {
        if (a.id !== id) return a;
        return { ...a, status: "active" as AutoStatus, lastStatus: "success" as LogLevel, totalRuns: a.totalRuns + 1, logs: [{ id: `ok-${Date.now()}`, timestamp: "Maintenant", level: "success" as LogLevel, message: "Relance réussie", duration: "1.2s" }, ...a.logs] };
      }));
      toast.success("Relance réussie !");
    }, 2000);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <BrainCircuitIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Admin Automatisations</h1>
            <p className="text-sm text-muted-foreground">Supervision des workflows, monitoring en temps réel et templates</p>
          </div>
        </div>
        <Badge variant="outline" className="gap-1.5 px-3 py-1"><SettingsIcon className="h-3 w-3" /> Admin</Badge>
      </div>

      <KpiCards autos={autos} />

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
              {activeTab === tab.id && <motion.div layoutId="auto-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-primary rounded-full" />}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          {activeTab === "overview" && <OverviewTab autos={autos} />}
          {activeTab === "workflows" && <WorkflowsTab autos={autos} onToggle={handleToggle} onDelete={handleDelete} onRetry={handleRetry} onSelect={setSelectedAuto} />}
          {activeTab === "logs" && <LogsTab autos={autos} />}
          {activeTab === "templates" && <TemplatesTab />}
        </motion.div>
      </AnimatePresence>

      {/* Detail Panel */}
      <AnimatePresence>
        {selectedAuto && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-30 bg-black/20" onClick={() => setSelectedAuto(null)} />
            <DetailPanel auto={selectedAuto} onClose={() => setSelectedAuto(null)} />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
