"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BrainCircuitIcon,
  BarChart3Icon,
  LayersIcon,
  FileTextIcon,
  ShieldCheckIcon,
  ActivityIcon,
  GitBranchIcon,
  SearchIcon,
  XIcon,
  CheckIcon,
  PlayIcon,
  PauseIcon,
  PencilIcon,
  SaveIcon,
  RefreshCwIcon,
  AlertTriangleIcon,
  ZapIcon,
  ImageIcon,
  MessageSquareIcon,
  CodeIcon,
  GlobeIcon,
  SparklesIcon,
  MicIcon,
  ScanIcon,
  BookOpenIcon,
  MailIcon,
  EyeIcon,
  ToggleLeftIcon,
  ToggleRightIcon,
  CircleCheckIcon,
  CircleXIcon,
  CircleAlertIcon,
  ClockIcon,
  DollarSignIcon,
  TrendingUpIcon,
  DownloadIcon,
  CopyIcon,
  HistoryIcon,
  OctagonXIcon,
  ArrowRightIcon,
  InfoIcon,
  TestTubeIcon,
  SettingsIcon,
  UsersIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AiAgent {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  gradient: string;
  isActive: boolean;
  clientLlm: string;
  provider: string;
  model: string;
  totalRequests: number;
  todayRequests: number;
  avgLatency: string;
  costToday: string;
  costMonth: string;
  successRate: number;
  systemPrompt: string;
  promptVersion: number;
  lastEdited: string;
}

interface GuardRail {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  detections: number;
}

interface AiLog {
  id: string;
  timestamp: string;
  agent: string;
  agentIcon: React.ElementType;
  agentColor: string;
  user: string;
  model: string;
  tokens: number;
  latency: string;
  cost: string;
  status: "success" | "error" | "blocked";
  message: string;
}

interface RoutingRule {
  id: string;
  name: string;
  condition: string;
  action: string;
  isActive: boolean;
  priority: number;
  triggers: number;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const initialAgents: AiAgent[] = [
  { id: "agent-chat", name: "Chat Assistant", description: "Chatbot principal — répond aux utilisateurs en conversation", icon: MessageSquareIcon, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-900/20", gradient: "from-blue-500 to-cyan-500", isActive: true, clientLlm: "CLI-001", provider: "OpenAI", model: "gpt-4o", totalRequests: 458200, todayRequests: 3420, avgLatency: "340ms", costToday: "$12.40", costMonth: "$342.80", successRate: 99.8, systemPrompt: "Tu es Jaido AI, un assistant intelligent et amical. Tu aides les utilisateurs avec leurs tâches quotidiennes. Réponds toujours en français sauf si l'utilisateur parle une autre langue. Sois concis et utile.", promptVersion: 5, lastEdited: "Il y a 3 jours" },
  { id: "agent-image", name: "Image Generator", description: "Génère des images à partir de descriptions textuelles", icon: ImageIcon, color: "text-pink-500", bg: "bg-pink-50 dark:bg-pink-900/20", gradient: "from-pink-500 to-rose-500", isActive: true, clientLlm: "CLI-003", provider: "OpenAI", model: "dall-e-3", totalRequests: 67800, todayRequests: 450, avgLatency: "4.2s", costToday: "$23.10", costMonth: "$678.40", successRate: 98.5, systemPrompt: "Generate high-quality, safe images based on user descriptions. Refuse any NSFW or violent content requests.", promptVersion: 2, lastEdited: "Il y a 1 semaine" },
  { id: "agent-spam", name: "Spam Detector", description: "Analyse les posts communauté pour détecter le spam et contenu toxique", icon: ScanIcon, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-900/20", gradient: "from-amber-500 to-orange-500", isActive: true, clientLlm: "CLI-008", provider: "Mistral", model: "mistral-small", totalRequests: 345600, todayRequests: 4200, avgLatency: "110ms", costToday: "$0.80", costMonth: "$18.60", successRate: 99.9, systemPrompt: "Analyse le texte suivant et retourne un score de spam entre 0 et 1. Si > 0.7, flag comme spam. Retourne un JSON: {score: number, reason: string}", promptVersion: 8, lastEdited: "Hier" },
  { id: "agent-code", name: "Code Assistant", description: "Aide les développeurs avec du code, debugging et explications", icon: CodeIcon, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-900/20", gradient: "from-emerald-500 to-green-500", isActive: true, clientLlm: "CLI-004", provider: "Mistral", model: "codestral", totalRequests: 89400, todayRequests: 780, avgLatency: "190ms", costToday: "$2.10", costMonth: "$56.30", successRate: 99.2, systemPrompt: "Tu es un expert en programmation. Fournis du code propre, bien commenté et testé. Supporte Python, JavaScript, TypeScript, Go, Rust.", promptVersion: 3, lastEdited: "Il y a 5 jours" },
  { id: "agent-summarizer", name: "Document Summarizer", description: "Résume les documents uploadés (PDF, DOCX, etc.)", icon: BookOpenIcon, color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-900/20", gradient: "from-violet-500 to-purple-500", isActive: true, clientLlm: "CLI-001", provider: "OpenAI", model: "gpt-4o", totalRequests: 23400, todayRequests: 180, avgLatency: "1.8s", costToday: "$3.20", costMonth: "$78.50", successRate: 99.5, systemPrompt: "Résume le document fourni en bullet points clairs et concis. Garde les informations clés, dates et chiffres importants.", promptVersion: 4, lastEdited: "Il y a 2 jours" },
  { id: "agent-email", name: "Email Writer", description: "Génère des brouillons d'emails professionnels", icon: MailIcon, color: "text-cyan-500", bg: "bg-cyan-50 dark:bg-cyan-900/20", gradient: "from-cyan-500 to-teal-500", isActive: false, clientLlm: "CLI-002", provider: "Anthropic", model: "claude-haiku-3.5", totalRequests: 12300, todayRequests: 0, avgLatency: "220ms", costToday: "$0", costMonth: "$12.40", successRate: 98.8, systemPrompt: "Rédige des emails professionnels et adaptés au contexte. Ton formel mais accessible. Adapte la langue au destinataire.", promptVersion: 2, lastEdited: "Il y a 2 semaines" },
  { id: "agent-translate", name: "Translation Agent", description: "Traduit le contenu entre FR, EN, AR, ES, DE", icon: GlobeIcon, color: "text-indigo-500", bg: "bg-indigo-50 dark:bg-indigo-900/20", gradient: "from-indigo-500 to-blue-600", isActive: true, clientLlm: "CLI-006", provider: "Groq", model: "llama-3.1-70b", totalRequests: 45600, todayRequests: 340, avgLatency: "85ms", costToday: "$0.30", costMonth: "$8.90", successRate: 99.6, systemPrompt: "Traduis le texte dans la langue demandée. Garde le ton et le style. Ne traduis pas les noms propres, marques ou termes techniques.", promptVersion: 3, lastEdited: "Il y a 4 jours" },
  { id: "agent-embed", name: "Embedding Agent", description: "Vectorise les documents pour la recherche sémantique (RAG)", icon: LayersIcon, color: "text-orange-500", bg: "bg-orange-50 dark:bg-orange-900/20", gradient: "from-orange-500 to-red-500", isActive: true, clientLlm: "CLI-005", provider: "OpenAI", model: "text-embedding-3-large", totalRequests: 1245000, todayRequests: 8900, avgLatency: "45ms", costToday: "$4.20", costMonth: "$124.30", successRate: 99.99, systemPrompt: "—", promptVersion: 1, lastEdited: "—" },
  { id: "agent-moderation", name: "Moderation Agent", description: "Analyse le contenu pour toxicité, NSFW et conformité", icon: ShieldCheckIcon, color: "text-red-500", bg: "bg-red-50 dark:bg-red-900/20", gradient: "from-red-500 to-rose-600", isActive: true, clientLlm: "CLI-008", provider: "Mistral", model: "mistral-small", totalRequests: 234500, todayRequests: 2890, avgLatency: "95ms", costToday: "$0.60", costMonth: "$15.20", successRate: 99.7, systemPrompt: "Analyse le contenu et retourne: {toxic: boolean, nsfw: boolean, score: 0-1, categories: string[]}. Sois strict sur le contenu haineux.", promptVersion: 6, lastEdited: "Aujourd'hui" },
  { id: "agent-tts", name: "TTS Agent", description: "Convertit le texte en voix naturelle", icon: MicIcon, color: "text-teal-500", bg: "bg-teal-50 dark:bg-teal-900/20", gradient: "from-teal-500 to-emerald-500", isActive: false, clientLlm: "CLI-001", provider: "OpenAI", model: "tts-1-hd", totalRequests: 5600, todayRequests: 0, avgLatency: "2.1s", costToday: "$0", costMonth: "$23.40", successRate: 97.2, systemPrompt: "—", promptVersion: 1, lastEdited: "—" },
];

const initialGuardRails: GuardRail[] = [
  { id: "gr-1", name: "Filtre contenu dangereux", description: "Bloque les requêtes demandant du contenu illégal, dangereux ou violent", isActive: true, detections: 234 },
  { id: "gr-2", name: "Filtre NSFW", description: "Bloque les requêtes à caractère explicite ou pornographique", isActive: true, detections: 89 },
  { id: "gr-3", name: "Filtre informations personnelles", description: "Empêche l'IA de révéler des données personnelles (email, téléphone, adresse)", isActive: true, detections: 156 },
  { id: "gr-4", name: "Anti-jailbreak", description: "Détecte et bloque les tentatives de contournement du prompt système", isActive: true, detections: 67 },
  { id: "gr-5", name: "Limite de tokens par requête", description: "Bloque les requêtes qui dépassent le quota de tokens du plan", isActive: true, detections: 1230 },
  { id: "gr-6", name: "Rate limiting AI", description: "Limite le nombre de requêtes AI par utilisateur par heure", isActive: true, detections: 456 },
  { id: "gr-7", name: "Filtre langue inappropriée", description: "Détecte et filtre les insultes et le langage offensant", isActive: true, detections: 312 },
  { id: "gr-8", name: "Anti-hallucination", description: "Détecte quand l'IA invente des faits et ajoute un disclaimer", isActive: false, detections: 45 },
];

const initialLogs: AiLog[] = [
  { id: "log-1", timestamp: "14:32:15", agent: "Chat Assistant", agentIcon: MessageSquareIcon, agentColor: "text-blue-500", user: "Toby Belhome", model: "gpt-4o", tokens: 1240, latency: "320ms", cost: "$0.004", status: "success", message: "Conversation: aide sur la configuration d'automatisation" },
  { id: "log-2", timestamp: "14:31:50", agent: "Spam Detector", agentIcon: ScanIcon, agentColor: "text-amber-500", user: "Hugo Petit", model: "mistral-small", tokens: 180, latency: "95ms", cost: "$0.0001", status: "success", message: "Post analysé — score: 0.02 (OK)" },
  { id: "log-3", timestamp: "14:31:22", agent: "Image Generator", agentIcon: ImageIcon, agentColor: "text-pink-500", user: "Sofia Martin", model: "dall-e-3", tokens: 0, latency: "3.8s", cost: "$0.04", status: "success", message: "Image générée: 'Futuristic office design'" },
  { id: "log-4", timestamp: "14:30:45", agent: "Moderation Agent", agentIcon: ShieldCheckIcon, agentColor: "text-red-500", user: "Anonyme", model: "mistral-small", tokens: 210, latency: "88ms", cost: "$0.0001", status: "blocked", message: "Contenu bloqué — toxicité: 0.92 (haine)" },
  { id: "log-5", timestamp: "14:29:30", agent: "Translation Agent", agentIcon: GlobeIcon, agentColor: "text-indigo-500", user: "Karim Benzaoui", model: "llama-3.1-70b", tokens: 450, latency: "78ms", cost: "$0.0002", status: "success", message: "Traduction FR→EN: document marketing (450 tokens)" },
  { id: "log-6", timestamp: "14:28:10", agent: "Code Assistant", agentIcon: CodeIcon, agentColor: "text-emerald-500", user: "Mattias Renard", model: "codestral", tokens: 2340, latency: "210ms", cost: "$0.003", status: "success", message: "Aide code: refactoring composant React" },
  { id: "log-7", timestamp: "14:27:00", agent: "Chat Assistant", agentIcon: MessageSquareIcon, agentColor: "text-blue-500", user: "Nadia Boukhris", model: "gpt-4o", tokens: 890, latency: "280ms", cost: "$0.003", status: "error", message: "Erreur: timeout — requête annulée après 30s" },
  { id: "log-8", timestamp: "14:26:30", agent: "Embedding Agent", agentIcon: LayersIcon, agentColor: "text-orange-500", user: "Système", model: "text-embedding-3-large", tokens: 8192, latency: "42ms", cost: "$0.0008", status: "success", message: "Vectorisation: 15 documents (batch)" },
  { id: "log-9", timestamp: "14:25:15", agent: "Spam Detector", agentIcon: ScanIcon, agentColor: "text-amber-500", user: "Anonyme", model: "mistral-small", tokens: 195, latency: "102ms", cost: "$0.0001", status: "success", message: "Post flaggé — score: 0.81 → masqué automatiquement" },
  { id: "log-10", timestamp: "14:24:00", agent: "Document Summarizer", agentIcon: BookOpenIcon, agentColor: "text-violet-500", user: "Sofia Martin", model: "gpt-4o", tokens: 3200, latency: "1.9s", cost: "$0.01", status: "success", message: "Résumé: rapport-q4-2025.pdf (24 pages → 12 bullet points)" },
];

const initialRouting: RoutingRule[] = [
  { id: "rt-1", name: "Fallback OpenAI → Anthropic", condition: "Si OpenAI est down ou latence > 5s", action: "Basculer vers Claude Sonnet 4", isActive: true, priority: 1, triggers: 12 },
  { id: "rt-2", name: "Fallback Anthropic → Groq", condition: "Si Anthropic est down", action: "Basculer vers Llama 3.1 70B (Groq)", isActive: true, priority: 2, triggers: 3 },
  { id: "rt-3", name: "Plan Free → Modèle léger", condition: "Si utilisateur plan Free", action: "Router vers Mistral Small", isActive: true, priority: 3, triggers: 4560 },
  { id: "rt-4", name: "Plan Enterprise → Premium", condition: "Si utilisateur plan Enterprise", action: "Router vers Claude Opus 4", isActive: true, priority: 4, triggers: 890 },
  { id: "rt-5", name: "Heures creuses → Économique", condition: "Entre 00h et 06h", action: "Router vers Groq (Llama) pour réduire les coûts", isActive: false, priority: 5, triggers: 0 },
  { id: "rt-6", name: "A/B Test Chat", condition: "50% des requêtes Chat", action: "GPT-4o vs Claude Sonnet (comparaison qualité)", isActive: false, priority: 6, triggers: 0 },
];

// ─── Tabs ─────────────────────────────────────────────────────────────────────

const tabs = [
  { id: "overview", label: "Vue d'ensemble", icon: BarChart3Icon },
  { id: "agents", label: "Agents", icon: BrainCircuitIcon, badge: "10" },
  { id: "prompts", label: "Prompts", icon: FileTextIcon },
  { id: "guardrails", label: "Garde-fous", icon: ShieldCheckIcon },
  { id: "logs", label: "Logs", icon: ActivityIcon },
  { id: "routing", label: "Routing", icon: GitBranchIcon },
];

// ─── KPI Cards ────────────────────────────────────────────────────────────────

function KpiCards({ agents }: { agents: AiAgent[] }) {
  const activeAgents = agents.filter(a => a.isActive).length;
  const totalReqs = agents.reduce((s, a) => s + a.todayRequests, 0);
  const totalCostToday = agents.reduce((s, a) => s + parseFloat(a.costToday.replace("$", "")), 0);
  const totalCostMonth = agents.reduce((s, a) => s + parseFloat(a.costMonth.replace("$", "")), 0);

  const kpis = [
    { label: "AGENTS ACTIFS", value: `${activeAgents}/${agents.length}`, icon: BrainCircuitIcon, iconColor: "text-green-500", iconBg: "bg-green-50 dark:bg-green-900/20" },
    { label: "REQUÊTES AUJOURD'HUI", value: totalReqs.toLocaleString(), icon: ActivityIcon, iconColor: "text-blue-500", iconBg: "bg-blue-50 dark:bg-blue-900/20" },
    { label: "COÛT AUJOURD'HUI", value: `$${totalCostToday.toFixed(2)}`, icon: DollarSignIcon, iconColor: "text-amber-500", iconBg: "bg-amber-50 dark:bg-amber-900/20" },
    { label: "COÛT CE MOIS", value: `$${totalCostMonth.toFixed(0)}`, icon: TrendingUpIcon, iconColor: "text-violet-500", iconBg: "bg-violet-50 dark:bg-violet-900/20" },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi, i) => (
        <motion.div key={kpi.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
          <Card className="border-border/50"><CardContent className="p-5"><div className="flex items-start justify-between"><div><p className="text-[11px] font-semibold tracking-wider text-muted-foreground">{kpi.label}</p><p className="mt-1 text-3xl font-bold tracking-tight">{kpi.value}</p></div><div className={`flex h-10 w-10 items-center justify-center rounded-xl ${kpi.iconBg}`}><kpi.icon className={`h-5 w-5 ${kpi.iconColor}`} /></div></div></CardContent></Card>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab({ agents, logs }: { agents: AiAgent[]; logs: AiLog[] }) {
  const topAgents = [...agents].sort((a, b) => b.todayRequests - a.todayRequests).slice(0, 5);

  return (
    <div className="space-y-4">
      {/* Cost breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold mb-4">Répartition par agent</h3>
              <div className="space-y-3">
                {topAgents.map((agent, i) => {
                  const Icon = agent.icon;
                  const maxReqs = topAgents[0].todayRequests;
                  const pct = maxReqs > 0 ? (agent.todayRequests / maxReqs) * 100 : 0;
                  return (
                    <motion.div key={agent.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${agent.bg} flex-shrink-0`}><Icon className={`h-4 w-4 ${agent.color}`} /></div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium truncate">{agent.name}</span>
                          <span className="text-xs text-muted-foreground">{agent.todayRequests.toLocaleString()} req · {agent.costToday}</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ delay: i * 0.05 + 0.3, duration: 0.6 }} className={`h-full rounded-full bg-gradient-to-r ${agent.gradient}`} />
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold">Activité en direct</h3>
                <Badge variant="outline" className="gap-1 text-[10px]"><div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" /> Live</Badge>
              </div>
              <div className="space-y-1">
                {logs.slice(0, 6).map((log, i) => {
                  const Icon = log.agentIcon;
                  const stIcon = log.status === "success" ? CircleCheckIcon : log.status === "error" ? CircleXIcon : OctagonXIcon;
                  const stColor = log.status === "success" ? "text-green-500" : log.status === "error" ? "text-red-500" : "text-amber-500";
                  return (
                    <motion.div key={log.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }} className="flex items-center gap-2 rounded-lg p-2 hover:bg-muted/30 transition-colors text-xs">
                      <Icon className={`h-3.5 w-3.5 flex-shrink-0 ${log.agentColor}`} />
                      <span className="flex-1 truncate">{log.message}</span>
                      {React.createElement(stIcon, { className: `h-3 w-3 flex-shrink-0 ${stColor}` })}
                      <span className="text-[10px] text-muted-foreground">{log.timestamp}</span>
                    </motion.div>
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

// ─── Agents Tab ───────────────────────────────────────────────────────────────

function AgentsTab({ agents, onToggle, onSelect }: { agents: AiAgent[]; onToggle: (id: string) => void; onSelect: (agent: AiAgent) => void }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {agents.map((agent, i) => {
        const Icon = agent.icon;
        return (
          <motion.div key={agent.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className={`border-border/50 overflow-hidden transition-all hover:shadow-lg cursor-pointer group ${!agent.isActive ? "opacity-60" : ""}`} onClick={() => onSelect(agent)}>
              <div className={`h-1.5 bg-gradient-to-r ${agent.gradient}`} />
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${agent.gradient} text-white`}><Icon className="h-5 w-5" /></div>
                    <div>
                      <h3 className="font-semibold text-sm">{agent.name}</h3>
                      <p className="text-[10px] text-muted-foreground">{agent.provider} · {agent.model}</p>
                    </div>
                  </div>
                  <div onClick={e => e.stopPropagation()}>
                    <button onClick={() => onToggle(agent.id)} className={`h-6 w-11 rounded-full transition-colors ${agent.isActive ? "bg-green-500" : "bg-muted"}`}>
                      <div className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${agent.isActive ? "translate-x-5.5" : "translate-x-0.5"}`} />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{agent.description}</p>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="rounded-lg bg-muted/40 p-2 text-center"><p className="text-xs font-bold">{agent.todayRequests.toLocaleString()}</p><p className="text-[9px] text-muted-foreground">Req/jour</p></div>
                  <div className="rounded-lg bg-muted/40 p-2 text-center"><p className="text-xs font-bold">{agent.avgLatency}</p><p className="text-[9px] text-muted-foreground">Latence</p></div>
                  <div className="rounded-lg bg-muted/40 p-2 text-center"><p className="text-xs font-bold">{agent.costToday}</p><p className="text-[9px] text-muted-foreground">Coût/jour</p></div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t">
                  <span className="text-[10px] text-muted-foreground">{agent.successRate}% succès</span>
                  <Badge variant="outline" className="text-[10px]">Prompt v{agent.promptVersion}</Badge>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

// ─── Prompts Tab ──────────────────────────────────────────────────────────────

function PromptsTab({ agents, onUpdatePrompt }: { agents: AiAgent[]; onUpdatePrompt: (id: string, prompt: string) => void }) {
  const [selectedAgent, setSelectedAgent] = useState(agents[0]?.id ?? "");
  const agent = agents.find(a => a.id === selectedAgent);
  const [editedPrompt, setEditedPrompt] = useState(agent?.systemPrompt ?? "");
  const [testInput, setTestInput] = useState("");

  const handleSelectAgent = (id: string) => {
    setSelectedAgent(id);
    const a = agents.find(ag => ag.id === id);
    setEditedPrompt(a?.systemPrompt ?? "");
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Agent list */}
      <div className="lg:col-span-3">
        <Card className="border-border/50">
          <CardContent className="p-2">
            <nav className="space-y-0.5">
              {agents.filter(a => a.systemPrompt !== "—").map(a => {
                const Icon = a.icon;
                return (
                  <button key={a.id} onClick={() => handleSelectAgent(a.id)} className={`flex items-center gap-2 w-full rounded-lg px-3 py-2 text-xs font-medium transition-colors text-left ${selectedAgent === a.id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/50"}`}>
                    <Icon className="h-3.5 w-3.5" />{a.name}
                  </button>
                );
              })}
            </nav>
          </CardContent>
        </Card>
      </div>

      {/* Editor */}
      <div className="lg:col-span-9 space-y-4">
        {agent && (
          <>
            <Card className="border-border/50">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold">{agent.name} — Prompt système</h3>
                    <Badge variant="outline" className="text-[10px]">v{agent.promptVersion}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground">Modifié {agent.lastEdited}</span>
                    <Button size="sm" className="gap-1 h-7" onClick={() => { onUpdatePrompt(agent.id, editedPrompt); toast.success("Prompt sauvegardé (v" + (agent.promptVersion + 1) + ")"); }}>
                      <SaveIcon className="h-3 w-3" /> Sauvegarder
                    </Button>
                  </div>
                </div>
                <div className="rounded-lg border bg-muted/20 p-1">
                  <div className="flex items-center gap-2 px-3 py-1.5 border-b text-[10px] text-muted-foreground">
                    <FileTextIcon className="h-3 w-3" /> system_prompt.txt
                    <span className="ml-auto">{editedPrompt.length} caractères</span>
                  </div>
                  <Textarea value={editedPrompt} onChange={e => setEditedPrompt(e.target.value)} className="min-h-[200px] border-0 bg-transparent resize-y font-mono text-xs focus-visible:ring-0" />
                </div>
              </CardContent>
            </Card>

            {/* Test */}
            <Card className="border-border/50">
              <CardContent className="p-5 space-y-3">
                <h4 className="text-xs font-semibold flex items-center gap-2"><TestTubeIcon className="h-3.5 w-3.5" /> Tester le prompt</h4>
                <div className="flex gap-2">
                  <Input value={testInput} onChange={e => setTestInput(e.target.value)} placeholder="Entrez un message test..." className="text-xs" />
                  <Button size="sm" className="gap-1" onClick={() => { if (!testInput) return; toast.success("Test envoyé — réponse en 2s..."); setTestInput(""); }}>
                    <PlayIcon className="h-3 w-3" /> Tester
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}

// ─── GuardRails Tab ───────────────────────────────────────────────────────────

function GuardRailsTab({ guardRails, onToggle, killSwitch, onKillSwitch }: { guardRails: GuardRail[]; onToggle: (id: string) => void; killSwitch: boolean; onKillSwitch: () => void }) {
  return (
    <div className="space-y-6">
      {/* Kill switch */}
      <Card className={`border-2 overflow-hidden transition-all ${killSwitch ? "border-red-500 bg-red-50/50 dark:bg-red-900/10" : "border-border/50"}`}>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${killSwitch ? "bg-red-500" : "bg-red-100 dark:bg-red-900/30"}`}>
                <OctagonXIcon className={`h-6 w-6 ${killSwitch ? "text-white" : "text-red-500"}`} />
              </div>
              <div>
                <h3 className="font-bold text-sm">Kill Switch — Arrêt d'urgence</h3>
                <p className="text-xs text-muted-foreground">Coupe immédiatement TOUS les agents AI. Les utilisateurs verront un message d'indisponibilité.</p>
              </div>
            </div>
            <Button variant={killSwitch ? "default" : "destructive"} size="sm" className="gap-1" onClick={onKillSwitch}>
              {killSwitch ? <><PlayIcon className="h-3.5 w-3.5" /> Réactiver l'IA</> : <><OctagonXIcon className="h-3.5 w-3.5" /> Couper l'IA</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Token limits by plan */}
      <Card className="border-border/50">
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold mb-4">Limites de tokens par requête (par plan)</h3>
          <div className="grid grid-cols-4 gap-3">
            {[
              { plan: "Free", limit: "1 000", color: "text-slate-600", bg: "bg-slate-50 dark:bg-slate-800" },
              { plan: "Starter", limit: "4 000", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/20" },
              { plan: "Pro", limit: "8 000", color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-900/20" },
              { plan: "Enterprise", limit: "16 000", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/20" },
            ].map(p => (
              <div key={p.plan} className={`rounded-lg border p-3 text-center ${p.bg}`}>
                <p className={`text-xs font-semibold ${p.color}`}>{p.plan}</p>
                <p className="text-lg font-bold mt-1">{p.limit}</p>
                <p className="text-[10px] text-muted-foreground">tokens/req</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Guard rails list */}
      <div className="space-y-2">
        {guardRails.map((gr, i) => (
          <motion.div key={gr.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Card className="border-border/50">
              <CardContent className="flex items-center gap-4 p-4">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl flex-shrink-0 ${gr.isActive ? "bg-green-50 dark:bg-green-900/20" : "bg-muted"}`}>
                  <ShieldCheckIcon className={`h-5 w-5 ${gr.isActive ? "text-green-500" : "text-muted-foreground"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium">{gr.name}</h4>
                  <p className="text-xs text-muted-foreground">{gr.description}</p>
                </div>
                <Badge variant="outline" className="text-[10px]">{gr.detections} détections</Badge>
                <button onClick={() => onToggle(gr.id)} className={`h-6 w-11 rounded-full transition-colors flex-shrink-0 ${gr.isActive ? "bg-green-500" : "bg-muted"}`}>
                  <div className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${gr.isActive ? "translate-x-5.5" : "translate-x-0.5"}`} />
                </button>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Logs Tab ─────────────────────────────────────────────────────────────────

function LogsTab({ logs }: { logs: AiLog[] }) {
  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    let list = [...logs];
    if (filterStatus !== "all") list = list.filter(l => l.status === filterStatus);
    if (search) { const q = search.toLowerCase(); list = list.filter(l => l.agent.toLowerCase().includes(q) || l.user.toLowerCase().includes(q) || l.message.toLowerCase().includes(q)); }
    return list;
  }, [logs, filterStatus, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Badge variant="outline" className="gap-1 w-fit"><div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" /> En direct</Badge>
        <div className="relative flex-1 max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher agent, utilisateur, message..." className="pl-9" />
        </div>
        <div className="flex gap-2">
          {["all", "success", "error", "blocked"].map(s => (
            <Button key={s} variant={filterStatus === s ? "default" : "outline"} size="sm" className="text-xs h-7" onClick={() => setFilterStatus(s)}>
              {s === "all" ? "Tous" : s === "success" ? "Succès" : s === "error" ? "Erreurs" : "Bloqués"}
            </Button>
          ))}
        </div>
      </div>

      <Card className="border-border/50 overflow-hidden">
        <div className="divide-y">
          {filtered.map((log, i) => {
            const Icon = log.agentIcon;
            const stIcon = log.status === "success" ? CircleCheckIcon : log.status === "error" ? CircleXIcon : OctagonXIcon;
            const stColor = log.status === "success" ? "text-green-500" : log.status === "error" ? "text-red-500" : "text-amber-500";
            const stBg = log.status === "blocked" ? "bg-amber-50/50 dark:bg-amber-900/10" : log.status === "error" ? "bg-red-50/50 dark:bg-red-900/10" : "";
            const StIcon = stIcon;
            return (
              <motion.div key={log.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className={`flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors ${stBg}`}>
                <Icon className={`h-4 w-4 flex-shrink-0 ${log.agentColor}`} />
                <span className="text-[10px] font-mono text-muted-foreground w-16 flex-shrink-0">{log.timestamp}</span>
                <span className="text-xs w-20 flex-shrink-0 truncate font-medium">{log.user}</span>
                <span className="text-xs flex-1 truncate">{log.message}</span>
                <span className="text-[10px] text-muted-foreground flex-shrink-0">{log.tokens} tok</span>
                <span className="text-[10px] text-muted-foreground flex-shrink-0 w-12">{log.latency}</span>
                <span className="text-[10px] font-medium flex-shrink-0 w-14 text-right">{log.cost}</span>
                <StIcon className={`h-3.5 w-3.5 flex-shrink-0 ${stColor}`} />
              </motion.div>
            );
          })}
        </div>
        {filtered.length === 0 && (
          <div className="py-12 text-center"><ActivityIcon className="mx-auto h-8 w-8 text-muted-foreground/30" /><p className="mt-2 text-sm text-muted-foreground">Aucun log pour ce filtre</p></div>
        )}
      </Card>
    </div>
  );
}

// ─── Routing Tab ──────────────────────────────────────────────────────────────

function RoutingTab({ rules, onToggle }: { rules: RoutingRule[]; onToggle: (id: string) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <InfoIcon className="h-4 w-4 text-blue-500" />
        <p className="text-sm text-muted-foreground">Règles de routage intelligent — l'IA bascule automatiquement selon les conditions définies.</p>
      </div>

      <div className="space-y-3">
        {rules.sort((a, b) => a.priority - b.priority).map((rule, i) => (
          <motion.div key={rule.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className={`border-border/50 overflow-hidden ${!rule.isActive ? "opacity-60" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary flex-shrink-0">#{rule.priority}</div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium">{rule.name}</h4>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="outline" className="text-[10px] gap-1"><AlertTriangleIcon className="h-2.5 w-2.5" /> {rule.condition}</Badge>
                      <ArrowRightIcon className="h-3 w-3 text-muted-foreground" />
                      <Badge className="bg-primary/10 text-primary text-[10px] gap-1"><ZapIcon className="h-2.5 w-2.5" /> {rule.action}</Badge>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[10px] flex-shrink-0">{rule.triggers} triggers</Badge>
                  <button onClick={() => onToggle(rule.id)} className={`h-6 w-11 rounded-full transition-colors flex-shrink-0 ${rule.isActive ? "bg-green-500" : "bg-muted"}`}>
                    <div className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${rule.isActive ? "translate-x-5.5" : "translate-x-0.5"}`} />
                  </button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

import React from "react";

export function IaAgentPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [agents, setAgents] = useState(initialAgents);
  const [guardRails, setGuardRails] = useState(initialGuardRails);
  const [routingRules, setRoutingRules] = useState(initialRouting);
  const [killSwitch, setKillSwitch] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AiAgent | null>(null);

  const handleToggleAgent = useCallback((id: string) => {
    setAgents(prev => prev.map(a => a.id === id ? { ...a, isActive: !a.isActive } : a));
  }, []);

  const handleToggleGuardRail = useCallback((id: string) => {
    setGuardRails(prev => prev.map(g => g.id === id ? { ...g, isActive: !g.isActive } : g));
  }, []);

  const handleToggleRouting = useCallback((id: string) => {
    setRoutingRules(prev => prev.map(r => r.id === id ? { ...r, isActive: !r.isActive } : r));
  }, []);

  const handleKillSwitch = useCallback(() => {
    if (!killSwitch) {
      setAgents(prev => prev.map(a => ({ ...a, isActive: false })));
      toast.error("KILL SWITCH ACTIVÉ — Tous les agents IA sont coupés");
    } else {
      setAgents(initialAgents);
      toast.success("IA réactivée — Tous les agents sont de retour");
    }
    setKillSwitch(!killSwitch);
  }, [killSwitch]);

  const handleUpdatePrompt = useCallback((id: string, prompt: string) => {
    setAgents(prev => prev.map(a => a.id === id ? { ...a, systemPrompt: prompt, promptVersion: a.promptVersion + 1, lastEdited: "Maintenant" } : a));
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600">
            <BrainCircuitIcon className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">IA Agent</h1>
            <p className="text-sm text-muted-foreground">Centre de contrôle unifié pour tous vos agents d'intelligence artificielle</p>
          </div>
        </div>
        {killSwitch && <Badge className="bg-red-500 text-white gap-1 animate-pulse"><OctagonXIcon className="h-3 w-3" /> IA COUPÉE</Badge>}
      </div>

      <KpiCards agents={agents} />

      {/* Tabs */}
      <div className="border-b">
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`relative flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${activeTab === tab.id ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              <tab.icon className="h-4 w-4" />{tab.label}
              {tab.badge && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-[10px] font-bold text-primary">{tab.badge}</span>}
              {activeTab === tab.id && <motion.div layoutId="ia-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-primary rounded-full" />}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          {activeTab === "overview" && <OverviewTab agents={agents} logs={initialLogs} />}
          {activeTab === "agents" && <AgentsTab agents={agents} onToggle={handleToggleAgent} onSelect={setSelectedAgent} />}
          {activeTab === "prompts" && <PromptsTab agents={agents} onUpdatePrompt={handleUpdatePrompt} />}
          {activeTab === "guardrails" && <GuardRailsTab guardRails={guardRails} onToggle={handleToggleGuardRail} killSwitch={killSwitch} onKillSwitch={handleKillSwitch} />}
          {activeTab === "logs" && <LogsTab logs={initialLogs} />}
          {activeTab === "routing" && <RoutingTab rules={routingRules} onToggle={handleToggleRouting} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
