"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BrainIcon,
  PlayIcon,
  SquareIcon,
  RefreshCwIcon,
  DownloadIcon,
  SearchIcon,
  XIcon,
  CheckIcon,
  AlertTriangleIcon,
  ActivityIcon,
  GlobeIcon,
  ZapIcon,
  ClockIcon,
  CpuIcon,
  ServerIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  SparklesIcon,
  EyeIcon,
  SettingsIcon,
  TrendingUpIcon,
  LoaderIcon,
  CircleCheckIcon,
  CircleXIcon,
  PauseIcon,
  InfoIcon,
  LayersIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

type ProviderStatus = "running" | "stopped" | "error" | "starting" | "pulling";

interface LlmModel {
  id: string;
  name: string;
  size: string;
  context: string;
  type: string;
  isDefault: boolean;
}

interface LlmProvider {
  id: string;
  name: string;
  slug: string;
  logo: string;
  color: string;
  gradient: string;
  status: ProviderStatus;
  version: string;
  endpoint: string;
  latency: string;
  uptime: string;
  totalRequests: number;
  todayRequests: number;
  errorRate: string;
  lastStarted: string;
  models: LlmModel[];
  description: string;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const statusConfig: Record<ProviderStatus, { label: string; color: string; bg: string; dot: string }> = {
  running: { label: "En ligne", color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-900/30", dot: "bg-green-500" },
  stopped: { label: "Arrêté", color: "text-slate-500 dark:text-slate-400", bg: "bg-slate-50 dark:bg-slate-800", dot: "bg-slate-400" },
  error: { label: "Erreur", color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500" },
  starting: { label: "Démarrage...", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500" },
  pulling: { label: "Pull en cours...", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/30", dot: "bg-blue-500" },
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const initialProviders: LlmProvider[] = [
  {
    id: "openai", name: "OpenAI", slug: "openai", logo: "🟢", color: "text-emerald-600", gradient: "from-emerald-500 to-green-500",
    status: "running", version: "v1.61.0", endpoint: "https://api.openai.com/v1", latency: "42ms", uptime: "99.98%",
    totalRequests: 1245600, todayRequests: 8420, errorRate: "0.02%", lastStarted: "Il y a 14 jours",
    description: "GPT-4o, GPT-4, GPT-3.5 et modèles d'embeddings",
    models: [
      { id: "gpt-4o", name: "GPT-4o", size: "—", context: "128K", type: "Chat", isDefault: true },
      { id: "gpt-4-turbo", name: "GPT-4 Turbo", size: "—", context: "128K", type: "Chat", isDefault: false },
      { id: "gpt-4", name: "GPT-4", size: "—", context: "8K", type: "Chat", isDefault: false },
      { id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo", size: "—", context: "16K", type: "Chat", isDefault: false },
      { id: "text-embedding-3-large", name: "Embedding 3 Large", size: "—", context: "8K", type: "Embedding", isDefault: false },
      { id: "dall-e-3", name: "DALL·E 3", size: "—", context: "—", type: "Image", isDefault: false },
      { id: "whisper-1", name: "Whisper", size: "—", context: "—", type: "Audio", isDefault: false },
      { id: "tts-1-hd", name: "TTS-1 HD", size: "—", context: "—", type: "TTS", isDefault: false },
    ],
  },
  {
    id: "anthropic", name: "Anthropic", slug: "anthropic", logo: "🟤", color: "text-amber-700", gradient: "from-amber-600 to-orange-500",
    status: "running", version: "v2024.10", endpoint: "https://api.anthropic.com/v1", latency: "38ms", uptime: "99.95%",
    totalRequests: 892300, todayRequests: 6150, errorRate: "0.05%", lastStarted: "Il y a 7 jours",
    description: "Claude Opus, Sonnet, Haiku — modèles les plus récents",
    models: [
      { id: "claude-opus-4", name: "Claude Opus 4", size: "—", context: "200K", type: "Chat", isDefault: true },
      { id: "claude-sonnet-4", name: "Claude Sonnet 4", size: "—", context: "200K", type: "Chat", isDefault: false },
      { id: "claude-haiku-3.5", name: "Claude Haiku 3.5", size: "—", context: "200K", type: "Chat", isDefault: false },
    ],
  },
  {
    id: "google", name: "Google AI", slug: "google", logo: "🔵", color: "text-blue-600", gradient: "from-blue-500 to-cyan-500",
    status: "running", version: "v1beta", endpoint: "https://generativelanguage.googleapis.com/v1beta", latency: "55ms", uptime: "99.90%",
    totalRequests: 567800, todayRequests: 3200, errorRate: "0.08%", lastStarted: "Il y a 21 jours",
    description: "Gemini Pro, Ultra et modèles multimodaux",
    models: [
      { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", size: "—", context: "1M", type: "Chat", isDefault: true },
      { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", size: "—", context: "1M", type: "Chat", isDefault: false },
      { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", size: "—", context: "1M", type: "Chat", isDefault: false },
      { id: "imagen-3", name: "Imagen 3", size: "—", context: "—", type: "Image", isDefault: false },
    ],
  },
  {
    id: "mistral", name: "Mistral AI", slug: "mistral", logo: "🟠", color: "text-orange-600", gradient: "from-orange-500 to-red-500",
    status: "running", version: "v1.2.0", endpoint: "https://api.mistral.ai/v1", latency: "31ms", uptime: "99.92%",
    totalRequests: 345200, todayRequests: 2100, errorRate: "0.03%", lastStarted: "Il y a 10 jours",
    description: "Mistral Large, Medium, Small et Codestral",
    models: [
      { id: "mistral-large", name: "Mistral Large", size: "—", context: "128K", type: "Chat", isDefault: true },
      { id: "mistral-medium", name: "Mistral Medium", size: "—", context: "32K", type: "Chat", isDefault: false },
      { id: "mistral-small", name: "Mistral Small", size: "—", context: "32K", type: "Chat", isDefault: false },
      { id: "codestral", name: "Codestral", size: "—", context: "32K", type: "Code", isDefault: false },
      { id: "mistral-embed", name: "Mistral Embed", size: "—", context: "8K", type: "Embedding", isDefault: false },
    ],
  },
  {
    id: "meta", name: "Meta (Llama)", slug: "meta", logo: "🔷", color: "text-blue-700", gradient: "from-blue-600 to-indigo-600",
    status: "stopped", version: "v3.1", endpoint: "http://localhost:11434/v1", latency: "—", uptime: "—",
    totalRequests: 12400, todayRequests: 0, errorRate: "—", lastStarted: "Il y a 30 jours",
    description: "Llama 3.1 hébergé localement via Ollama",
    models: [
      { id: "llama-3.1-70b", name: "Llama 3.1 70B", size: "40 Go", context: "128K", type: "Chat", isDefault: true },
      { id: "llama-3.1-8b", name: "Llama 3.1 8B", size: "4.7 Go", context: "128K", type: "Chat", isDefault: false },
      { id: "codellama-34b", name: "Code Llama 34B", size: "19 Go", context: "16K", type: "Code", isDefault: false },
    ],
  },
  {
    id: "cohere", name: "Cohere", slug: "cohere", logo: "🟣", color: "text-purple-600", gradient: "from-purple-500 to-violet-500",
    status: "error", version: "v2", endpoint: "https://api.cohere.ai/v2", latency: "—", uptime: "98.50%",
    totalRequests: 89200, todayRequests: 0, errorRate: "2.1%", lastStarted: "Il y a 3 jours",
    description: "Command R+, Embed et Rerank",
    models: [
      { id: "command-r-plus", name: "Command R+", size: "—", context: "128K", type: "Chat", isDefault: true },
      { id: "command-r", name: "Command R", size: "—", context: "128K", type: "Chat", isDefault: false },
      { id: "embed-v3", name: "Embed v3", size: "—", context: "512", type: "Embedding", isDefault: false },
      { id: "rerank-v3", name: "Rerank v3", size: "—", context: "4K", type: "Rerank", isDefault: false },
    ],
  },
  {
    id: "groq", name: "Groq", slug: "groq", logo: "⚡", color: "text-cyan-600", gradient: "from-cyan-500 to-teal-500",
    status: "running", version: "v1", endpoint: "https://api.groq.com/openai/v1", latency: "12ms", uptime: "99.80%",
    totalRequests: 234500, todayRequests: 4800, errorRate: "0.01%", lastStarted: "Il y a 5 jours",
    description: "Inférence ultra-rapide — Llama, Mixtral sur hardware LPU",
    models: [
      { id: "llama-3.1-70b-groq", name: "Llama 3.1 70B", size: "—", context: "128K", type: "Chat", isDefault: true },
      { id: "mixtral-8x7b-groq", name: "Mixtral 8x7B", size: "—", context: "32K", type: "Chat", isDefault: false },
      { id: "gemma-2-9b-groq", name: "Gemma 2 9B", size: "—", context: "8K", type: "Chat", isDefault: false },
    ],
  },
  {
    id: "deepseek", name: "DeepSeek", slug: "deepseek", logo: "🐋", color: "text-sky-600", gradient: "from-sky-500 to-blue-600",
    status: "running", version: "v1", endpoint: "https://api.deepseek.com/v1", latency: "65ms", uptime: "99.70%",
    totalRequests: 156700, todayRequests: 1890, errorRate: "0.12%", lastStarted: "Il y a 12 jours",
    description: "DeepSeek V3, Coder — modèles open-source performants",
    models: [
      { id: "deepseek-v3", name: "DeepSeek V3", size: "—", context: "64K", type: "Chat", isDefault: true },
      { id: "deepseek-coder-v2", name: "DeepSeek Coder V2", size: "—", context: "128K", type: "Code", isDefault: false },
    ],
  },
];

// ─── KPI Cards ────────────────────────────────────────────────────────────────

function KpiCards({ providers }: { providers: LlmProvider[] }) {
  const online = providers.filter(p => p.status === "running").length;
  const totalReqs = providers.reduce((s, p) => s + p.todayRequests, 0);
  const avgLatency = providers.filter(p => p.latency !== "—").reduce((s, p) => s + parseInt(p.latency), 0) / Math.max(providers.filter(p => p.latency !== "—").length, 1);
  const totalModels = providers.reduce((s, p) => s + p.models.length, 0);

  const kpis = [
    { label: "PROVIDERS EN LIGNE", value: `${online}/${providers.length}`, icon: ServerIcon, iconColor: "text-green-500", iconBg: "bg-green-50 dark:bg-green-900/20" },
    { label: "REQUÊTES AUJOURD'HUI", value: totalReqs.toLocaleString(), icon: ActivityIcon, iconColor: "text-blue-500", iconBg: "bg-blue-50 dark:bg-blue-900/20" },
    { label: "LATENCE MOYENNE", value: `${Math.round(avgLatency)}ms`, icon: ZapIcon, iconColor: "text-amber-500", iconBg: "bg-amber-50 dark:bg-amber-900/20" },
    { label: "MODÈLES DISPONIBLES", value: totalModels, icon: LayersIcon, iconColor: "text-violet-500", iconBg: "bg-violet-50 dark:bg-violet-900/20" },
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

// ─── Provider Detail Panel ────────────────────────────────────────────────────

function ProviderDetail({ provider, onClose, onAction }: { provider: LlmProvider; onClose: () => void; onAction: (id: string, action: string) => void }) {
  const st = statusConfig[provider.status];
  const [pullModel, setPullModel] = useState("");

  return (
    <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}
      className="fixed inset-y-0 right-0 z-40 w-full max-w-lg border-l bg-background shadow-2xl overflow-y-auto">
      <div className="sticky top-0 z-10 border-b bg-background px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${provider.gradient} text-2xl`}>{provider.logo}</div>
            <div>
              <h2 className="font-bold text-lg">{provider.name}</h2>
              <p className="text-xs text-muted-foreground">{provider.endpoint}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><XIcon className="h-4 w-4" /></Button>
        </div>
        <div className="flex items-center gap-2 mt-3">
          <Badge className={`${st.bg} ${st.color} gap-1`}><span className={`h-1.5 w-1.5 rounded-full ${st.dot} ${provider.status === "running" ? "animate-pulse" : ""}`} />{st.label}</Badge>
          <Badge variant="outline" className="text-[10px]">v{provider.version}</Badge>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Latence", value: provider.latency, icon: ZapIcon },
            { label: "Uptime", value: provider.uptime, icon: TrendingUpIcon },
            { label: "Requêtes totales", value: provider.totalRequests.toLocaleString(), icon: ActivityIcon },
            { label: "Aujourd'hui", value: provider.todayRequests.toLocaleString(), icon: ClockIcon },
            { label: "Taux d'erreur", value: provider.errorRate, icon: AlertTriangleIcon },
            { label: "Dernier démarrage", value: provider.lastStarted, icon: PlayIcon },
          ].map((s, i) => (
            <div key={i} className="rounded-lg border p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <s.icon className="h-3 w-3 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground">{s.label}</span>
              </div>
              <p className="text-sm font-semibold">{s.value}</p>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-muted-foreground tracking-wider">ACTIONS</h4>
          <div className="grid grid-cols-3 gap-2">
            {provider.status === "running" ? (
              <Button variant="outline" className="gap-1.5 h-10 text-xs" onClick={() => onAction(provider.id, "stop")}>
                <SquareIcon className="h-3.5 w-3.5 text-red-500" /> Arrêter
              </Button>
            ) : (
              <Button variant="outline" className="gap-1.5 h-10 text-xs" onClick={() => onAction(provider.id, "start")}>
                <PlayIcon className="h-3.5 w-3.5 text-green-500" /> Démarrer
              </Button>
            )}
            <Button variant="outline" className="gap-1.5 h-10 text-xs" onClick={() => onAction(provider.id, "restart")}>
              <RefreshCwIcon className="h-3.5 w-3.5 text-amber-500" /> Redémarrer
            </Button>
            <Button variant="outline" className="gap-1.5 h-10 text-xs" onClick={() => onAction(provider.id, "pull")}>
              <DownloadIcon className="h-3.5 w-3.5 text-blue-500" /> Pull
            </Button>
          </div>
        </div>

        {/* Pull model */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-muted-foreground tracking-wider">PULL UN MODÈLE</h4>
          <div className="flex gap-2">
            <Input value={pullModel} onChange={e => setPullModel(e.target.value)} placeholder="Ex: gpt-4o-mini, llama-3.2..." className="text-xs" />
            <Button size="sm" disabled={!pullModel.trim()} onClick={() => { toast.success(`Pull "${pullModel}" lancé sur ${provider.name}`); setPullModel(""); }}>
              <DownloadIcon className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Models */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-muted-foreground tracking-wider">MODÈLES ({provider.models.length})</h4>
          <div className="space-y-1.5">
            {provider.models.map(model => (
              <div key={model.id} className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/30 transition-colors">
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${provider.gradient} text-white text-[10px] font-bold`}>
                  {model.type === "Chat" ? "💬" : model.type === "Code" ? "💻" : model.type === "Image" ? "🖼️" : model.type === "Embedding" ? "📊" : model.type === "Audio" ? "🎙️" : model.type === "TTS" ? "🔊" : "📦"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{model.name}</p>
                    {model.isDefault && <Badge className="bg-primary/10 text-primary text-[9px] h-4">Défaut</Badge>}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-[10px] text-muted-foreground">{model.type}</span>
                    {model.context !== "—" && <span className="text-[10px] text-muted-foreground">Ctx: {model.context}</span>}
                    {model.size !== "—" && <span className="text-[10px] text-muted-foreground">{model.size}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function LlmManagerPage() {
  const [providers, setProviders] = useState(initialProviders);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedProvider, setSelectedProvider] = useState<LlmProvider | null>(null);
  const [expandedProvider, setExpandedProvider] = useState<string | null>(null);

  const filtered = providers.filter(p => {
    if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.slug.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterStatus !== "all" && p.status !== filterStatus) return false;
    return true;
  });

  const handleAction = useCallback((id: string, action: string) => {
    setProviders(prev => prev.map(p => {
      if (p.id !== id) return p;
      switch (action) {
        case "start":
          toast.success(`${p.name} — Démarrage en cours...`);
          setTimeout(() => setProviders(pr => pr.map(pp => pp.id === id ? { ...pp, status: "running" as ProviderStatus, lastStarted: "Maintenant" } : pp)), 2000);
          return { ...p, status: "starting" as ProviderStatus };
        case "stop":
          toast.success(`${p.name} arrêté`);
          return { ...p, status: "stopped" as ProviderStatus, latency: "—", todayRequests: 0 };
        case "restart":
          toast.success(`${p.name} — Redémarrage en cours...`);
          setTimeout(() => setProviders(pr => pr.map(pp => pp.id === id ? { ...pp, status: "running" as ProviderStatus, lastStarted: "Maintenant" } : pp)), 2500);
          return { ...p, status: "starting" as ProviderStatus };
        case "pull":
          toast.success(`${p.name} — Pull des modèles en cours...`);
          setTimeout(() => setProviders(pr => pr.map(pp => pp.id === id ? { ...pp, status: pp.status === "starting" ? "starting" : "running" as ProviderStatus } : pp)), 3000);
          return p;
        default: return p;
      }
    }));
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <BrainIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">LLM Manager</h1>
            <p className="text-sm text-muted-foreground">Gérez vos providers LLM, modèles et monitoring en temps réel</p>
          </div>
        </div>
        <Badge variant="outline" className="gap-1.5 px-3 py-1"><ServerIcon className="h-3 w-3" /> {providers.filter(p => p.status === "running").length} en ligne</Badge>
      </div>

      <KpiCards providers={providers} />

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un provider..." className="pl-9" />
        </div>
        <div className="flex gap-2">
          {["all", "running", "stopped", "error"].map(s => (
            <Button key={s} variant={filterStatus === s ? "default" : "outline"} size="sm" className="text-xs h-8" onClick={() => setFilterStatus(s)}>
              {s === "all" ? "Tous" : statusConfig[s as ProviderStatus]?.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Provider Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((provider, i) => {
          const st = statusConfig[provider.status];
          const isExpanded = expandedProvider === provider.id;

          return (
            <motion.div key={provider.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Card className={`border-border/50 overflow-hidden transition-all hover:shadow-lg cursor-pointer group ${provider.status === "error" ? "border-l-4 border-l-red-500" : provider.status === "running" ? "border-l-4 border-l-green-500" : ""}`}>
                {/* Gradient top */}
                <div className={`h-1 bg-gradient-to-r ${provider.gradient}`} />

                <CardContent className="p-5">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3" onClick={() => setSelectedProvider(provider)}>
                      <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${provider.gradient} text-xl shadow-sm`}>
                        {provider.logo}
                      </div>
                      <div>
                        <h3 className="font-semibold">{provider.name}</h3>
                        <p className="text-[10px] text-muted-foreground">{provider.description}</p>
                      </div>
                    </div>
                    <Badge className={`${st.bg} ${st.color} gap-1 text-[10px]`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${st.dot} ${provider.status === "running" ? "animate-pulse" : provider.status === "starting" ? "animate-ping" : ""}`} />
                      {st.label}
                    </Badge>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <div className="rounded-lg bg-muted/40 p-2 text-center">
                      <p className="text-xs font-bold">{provider.latency}</p>
                      <p className="text-[9px] text-muted-foreground">Latence</p>
                    </div>
                    <div className="rounded-lg bg-muted/40 p-2 text-center">
                      <p className="text-xs font-bold">{provider.todayRequests.toLocaleString()}</p>
                      <p className="text-[9px] text-muted-foreground">Req/jour</p>
                    </div>
                    <div className="rounded-lg bg-muted/40 p-2 text-center">
                      <p className="text-xs font-bold">{provider.models.length}</p>
                      <p className="text-[9px] text-muted-foreground">Modèles</p>
                    </div>
                  </div>

                  {/* Models preview */}
                  <div className="mb-3">
                    <button onClick={() => setExpandedProvider(isExpanded ? null : provider.id)} className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors">
                      {isExpanded ? <ChevronDownIcon className="h-3 w-3" /> : <ChevronRightIcon className="h-3 w-3" />}
                      {provider.models.length} modèles disponibles
                    </button>
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="flex flex-wrap gap-1 mt-2">
                            {provider.models.map(m => (
                              <Badge key={m.id} variant="outline" className="text-[9px] h-5 gap-1">
                                {m.isDefault && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                                {m.name}
                              </Badge>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 pt-3 border-t" onClick={e => e.stopPropagation()}>
                    {provider.status === "running" ? (
                      <Button variant="ghost" size="sm" className="h-7 gap-1 text-[10px]" onClick={() => handleAction(provider.id, "stop")}>
                        <SquareIcon className="h-3 w-3 text-red-500" /> Arrêter
                      </Button>
                    ) : provider.status === "stopped" || provider.status === "error" ? (
                      <Button variant="ghost" size="sm" className="h-7 gap-1 text-[10px]" onClick={() => handleAction(provider.id, "start")}>
                        <PlayIcon className="h-3 w-3 text-green-500" /> Démarrer
                      </Button>
                    ) : (
                      <Button variant="ghost" size="sm" className="h-7 gap-1 text-[10px]" disabled>
                        <LoaderIcon className="h-3 w-3 animate-spin" /> En cours...
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" className="h-7 gap-1 text-[10px]" onClick={() => handleAction(provider.id, "restart")}>
                      <RefreshCwIcon className="h-3 w-3" /> Restart
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 gap-1 text-[10px] ml-auto" onClick={() => setSelectedProvider(provider)}>
                      <EyeIcon className="h-3 w-3" /> Détails
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border-2 border-dashed py-16 text-center">
          <BrainIcon className="mx-auto h-10 w-10 text-muted-foreground/30" />
          <p className="mt-2 text-sm text-muted-foreground">Aucun provider trouvé</p>
        </div>
      )}

      {/* Detail Panel */}
      <AnimatePresence>
        {selectedProvider && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-30 bg-black/20" onClick={() => setSelectedProvider(null)} />
            <ProviderDetail provider={selectedProvider} onClose={() => setSelectedProvider(null)} onAction={handleAction} />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
