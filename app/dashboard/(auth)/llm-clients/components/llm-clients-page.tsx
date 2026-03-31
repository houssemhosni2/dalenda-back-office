"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  SparklesIcon,
  SearchIcon,
  PlusIcon,
  PencilIcon,
  Trash2Icon,
  XIcon,
  CheckIcon,
  RefreshCwIcon,
  EyeIcon,
  CopyIcon,
  AlertTriangleIcon,
  ActivityIcon,
  ClockIcon,
  ArchiveRestoreIcon,
  BanIcon,
  FilterIcon,
  DownloadIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ArrowUpDownIcon,
  InfoIcon,
  ZapIcon,
  GlobeIcon,
  ToggleLeftIcon,
  ToggleRightIcon,
  BrainIcon,
  ImageIcon,
  MessageSquareIcon,
  CodeIcon,
  LayersIcon,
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

type ClientStatus = "active" | "inactive" | "deleted";

interface LlmClient {
  id: string;
  name: string;
  model: string;
  provider: string;
  providerColor: string;
  endpoint: string;
  apiKey: string;
  status: ClientStatus;
  isMultimodal: boolean;
  maxTokens: number;
  temperature: number;
  totalRequests: number;
  todayRequests: number;
  avgLatency: string;
  errorRate: string;
  costTotal: string;
  costToday: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  description: string;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const statusConfig: Record<ClientStatus, { label: string; color: string; bg: string; dot: string }> = {
  active: { label: "Actif", color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-900/30", dot: "bg-green-500" },
  inactive: { label: "Inactif", color: "text-slate-500 dark:text-slate-400", bg: "bg-slate-50 dark:bg-slate-800", dot: "bg-slate-400" },
  deleted: { label: "Supprimé", color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500" },
};

const providerColors: Record<string, string> = {
  OpenAI: "from-emerald-500 to-green-500",
  Anthropic: "from-amber-600 to-orange-500",
  Google: "from-blue-500 to-cyan-500",
  Mistral: "from-orange-500 to-red-500",
  Groq: "from-cyan-500 to-teal-500",
  DeepSeek: "from-sky-500 to-blue-600",
  Cohere: "from-purple-500 to-violet-500",
  Meta: "from-blue-600 to-indigo-600",
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const initialClients: LlmClient[] = [
  { id: "CLI-001", name: "Jaido AI Chat Principal", model: "gpt-4o", provider: "OpenAI", providerColor: "from-emerald-500 to-green-500", endpoint: "https://api.openai.com/v1", apiKey: "sk-••••••••abcd", status: "active", isMultimodal: true, maxTokens: 4096, temperature: 0.7, totalRequests: 458200, todayRequests: 3420, avgLatency: "340ms", errorRate: "0.02%", costTotal: "$1,245.80", costToday: "$12.40", createdAt: "01/01/2025", updatedAt: "25/03/2026", description: "Client principal pour le chat AI — production" },
  { id: "CLI-002", name: "Jaido AI Chat Rapide", model: "claude-sonnet-4", provider: "Anthropic", providerColor: "from-amber-600 to-orange-500", endpoint: "https://api.anthropic.com/v1", apiKey: "sk-ant-••••efgh", status: "active", isMultimodal: true, maxTokens: 8192, temperature: 0.5, totalRequests: 234100, todayRequests: 2100, avgLatency: "280ms", errorRate: "0.05%", costTotal: "$892.30", costToday: "$8.90", createdAt: "15/02/2025", updatedAt: "20/03/2026", description: "Client Claude pour réponses rapides" },
  { id: "CLI-003", name: "Générateur d'Images", model: "dall-e-3", provider: "OpenAI", providerColor: "from-emerald-500 to-green-500", endpoint: "https://api.openai.com/v1", apiKey: "sk-••••••••ijkl", status: "active", isMultimodal: false, maxTokens: 0, temperature: 0, totalRequests: 67800, todayRequests: 450, avgLatency: "4.2s", errorRate: "0.1%", costTotal: "$3,456.00", costToday: "$23.10", createdAt: "01/03/2025", updatedAt: "18/03/2026", description: "Génération d'images via DALL·E 3" },
  { id: "CLI-004", name: "Code Assistant", model: "codestral", provider: "Mistral", providerColor: "from-orange-500 to-red-500", endpoint: "https://api.mistral.ai/v1", apiKey: "sk-mist-••••mnop", status: "active", isMultimodal: false, maxTokens: 16384, temperature: 0.2, totalRequests: 89400, todayRequests: 780, avgLatency: "190ms", errorRate: "0.01%", costTotal: "$234.50", costToday: "$2.10", createdAt: "10/03/2025", updatedAt: "22/03/2026", description: "Assistant de code avec Codestral" },
  { id: "CLI-005", name: "Embeddings Production", model: "text-embedding-3-large", provider: "OpenAI", providerColor: "from-emerald-500 to-green-500", endpoint: "https://api.openai.com/v1", apiKey: "sk-••••••••qrst", status: "active", isMultimodal: false, maxTokens: 0, temperature: 0, totalRequests: 1245000, todayRequests: 8900, avgLatency: "45ms", errorRate: "0.005%", costTotal: "$567.20", costToday: "$4.20", createdAt: "01/01/2025", updatedAt: "25/03/2026", description: "Vectorisation de documents pour RAG" },
  { id: "CLI-006", name: "Fast Inference", model: "llama-3.1-70b", provider: "Groq", providerColor: "from-cyan-500 to-teal-500", endpoint: "https://api.groq.com/openai/v1", apiKey: "gsk_••••••••uvwx", status: "active", isMultimodal: false, maxTokens: 8192, temperature: 0.6, totalRequests: 156200, todayRequests: 2340, avgLatency: "85ms", errorRate: "0.01%", costTotal: "$89.40", costToday: "$0.90", createdAt: "15/02/2025", updatedAt: "24/03/2026", description: "Inférence ultra-rapide pour tâches simples" },
  { id: "CLI-007", name: "Gemini Multimodal", model: "gemini-2.5-pro", provider: "Google", providerColor: "from-blue-500 to-cyan-500", endpoint: "https://generativelanguage.googleapis.com/v1beta", apiKey: "AIza-••••••••yz", status: "inactive", isMultimodal: true, maxTokens: 8192, temperature: 0.7, totalRequests: 23400, todayRequests: 0, avgLatency: "420ms", errorRate: "0.2%", costTotal: "$123.60", costToday: "$0", createdAt: "01/03/2025", updatedAt: "10/03/2026", description: "Client Gemini — en pause pour optimisation" },
  { id: "CLI-008", name: "Spam Detection AI", model: "mistral-small", provider: "Mistral", providerColor: "from-orange-500 to-red-500", endpoint: "https://api.mistral.ai/v1", apiKey: "sk-mist-••••1234", status: "active", isMultimodal: false, maxTokens: 1024, temperature: 0.1, totalRequests: 345600, todayRequests: 4200, avgLatency: "110ms", errorRate: "0.008%", costTotal: "$67.80", costToday: "$0.80", createdAt: "20/02/2025", updatedAt: "25/03/2026", description: "Détection de spam dans les posts communauté" },
  { id: "CLI-009", name: "Legacy GPT-3.5", model: "gpt-3.5-turbo", provider: "OpenAI", providerColor: "from-emerald-500 to-green-500", endpoint: "https://api.openai.com/v1", apiKey: "sk-••••••••5678", status: "deleted", isMultimodal: false, maxTokens: 4096, temperature: 0.7, totalRequests: 567800, todayRequests: 0, avgLatency: "—", errorRate: "—", costTotal: "$234.10", costToday: "$0", createdAt: "01/01/2025", updatedAt: "01/02/2026", deletedAt: "01/02/2026", description: "Ancien client — remplacé par GPT-4o" },
];

// ─── Sort ─────────────────────────────────────────────────────────────────────

type SortKey = "name" | "model" | "provider" | "totalRequests" | "status";
type SortDir = "asc" | "desc";

function SortBtn({ label, sortKey, current, dir, onSort }: { label: string; sortKey: SortKey; current: SortKey; dir: SortDir; onSort: (k: SortKey) => void }) {
  return (
    <button onClick={() => onSort(sortKey)} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
      {label}
      {current === sortKey ? (dir === "asc" ? <ChevronUpIcon className="h-3 w-3" /> : <ChevronDownIcon className="h-3 w-3" />) : <ArrowUpDownIcon className="h-3 w-3 opacity-30" />}
    </button>
  );
}

// ─── Form Modal ───────────────────────────────────────────────────────────────

function ClientFormModal({ client, onSave, onClose }: { client?: LlmClient; onSave: (data: Partial<LlmClient>) => void; onClose: () => void }) {
  const [name, setName] = useState(client?.name ?? "");
  const [model, setModel] = useState(client?.model ?? "");
  const [provider, setProvider] = useState(client?.provider ?? "OpenAI");
  const [endpoint, setEndpoint] = useState(client?.endpoint ?? "");
  const [apiKey, setApiKey] = useState(client?.apiKey ?? "");

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={e => e.stopPropagation()} className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border bg-background shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="font-semibold">{client ? "Modifier le client" : "Nouveau client LLM"}</h2>
          <Button variant="ghost" size="icon" onClick={onClose}><XIcon className="h-4 w-4" /></Button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-xs font-medium text-muted-foreground">Nom *</label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Jaido AI Chat" className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Provider</label>
              <Select value={provider} onValueChange={setProvider}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(providerColors).map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Modèle *</label>
              <Input value={model} onChange={e => setModel(e.target.value)} placeholder="Ex: gpt-4o" className="mt-1" />
            </div>
            <div className="col-span-2">
              <label className="text-xs font-medium text-muted-foreground">Endpoint</label>
              <Input value={endpoint} onChange={e => setEndpoint(e.target.value)} placeholder="https://api.openai.com/v1" className="mt-1 font-mono text-xs" />
            </div>
            <div className="col-span-2">
              <label className="text-xs font-medium text-muted-foreground">API Key</label>
              <Input value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="sk-..." className="mt-1 font-mono text-xs" type="password" />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t px-6 py-4">
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button onClick={() => {
            if (!name.trim() || !model.trim()) { toast.error("Nom et modèle requis"); return; }
            onSave({ name, model, provider, providerColor: providerColors[provider] || "from-slate-500 to-slate-600", endpoint, apiKey });
          }} className="gap-1"><CheckIcon className="h-4 w-4" /> {client ? "Enregistrer" : "Créer"}</Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function LlmClientsPage() {
  const [clients, setClients] = useState(initialClients);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterProvider, setFilterProvider] = useState("all");
  const [showDeleted, setShowDeleted] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [selectedClient, setSelectedClient] = useState<LlmClient | null>(null);
  const [formModal, setFormModal] = useState<{ open: boolean; client?: LlmClient }>({ open: false });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggleSort = (k: SortKey) => { if (sortKey === k) setSortDir(d => d === "asc" ? "desc" : "asc"); else { setSortKey(k); setSortDir("asc"); } };

  const filtered = useMemo(() => {
    let list = showDeleted ? clients.filter(c => c.status === "deleted") : clients.filter(c => c.status !== "deleted");
    if (search) { const q = search.toLowerCase(); list = list.filter(c => c.name.toLowerCase().includes(q) || c.model.toLowerCase().includes(q) || c.provider.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)); }
    if (filterStatus !== "all" && !showDeleted) list = list.filter(c => c.status === filterStatus);
    if (filterProvider !== "all") list = list.filter(c => c.provider === filterProvider);
    list.sort((a, b) => { const av = String((a as any)[sortKey] ?? ""); const bv = String((b as any)[sortKey] ?? ""); return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });
    return list;
  }, [clients, search, filterStatus, filterProvider, showDeleted, sortKey, sortDir]);

  const activeCount = clients.filter(c => c.status === "active").length;
  const deletedCount = clients.filter(c => c.status === "deleted").length;
  const totalReqs = clients.filter(c => c.status === "active").reduce((s, c) => s + c.todayRequests, 0);

  const handleSave = useCallback((data: Partial<LlmClient>) => {
    if (formModal.client) {
      setClients(prev => prev.map(c => c.id === formModal.client!.id ? { ...c, ...data, updatedAt: "Aujourd'hui" } : c));
      toast.success("Client mis à jour");
    } else {
      const newClient: LlmClient = {
        id: `CLI-${String(clients.length + 1).padStart(3, "0")}`,
        status: "active", totalRequests: 0, todayRequests: 0, avgLatency: "—", errorRate: "—", costTotal: "$0", costToday: "$0",
        createdAt: "Aujourd'hui", updatedAt: "Aujourd'hui",
        ...data,
      } as LlmClient;
      setClients(prev => [newClient, ...prev]);
      toast.success("Client créé");
    }
    setFormModal({ open: false });
  }, [formModal.client, clients.length]);

  const handleSoftDelete = useCallback((id: string) => {
    setClients(prev => prev.map(c => c.id === id ? { ...c, status: "deleted" as ClientStatus, deletedAt: "Aujourd'hui", todayRequests: 0 } : c));
    toast.success("Client supprimé (soft delete)");
  }, []);

  const handleRestore = useCallback((id: string) => {
    setClients(prev => prev.map(c => c.id === id ? { ...c, status: "active" as ClientStatus, deletedAt: undefined } : c));
    toast.success("Client restauré");
  }, []);

  const handleHardDelete = useCallback((id: string) => {
    setClients(prev => prev.filter(c => c.id !== id));
    toast.success("Client supprimé définitivement");
  }, []);

  const handleToggle = useCallback((id: string) => {
    setClients(prev => prev.map(c => {
      if (c.id !== id) return c;
      const next = c.status === "active" ? "inactive" : "active";
      return { ...c, status: next as ClientStatus };
    }));
  }, []);

  const handleExport = () => {
    const headers = ["ID", "Nom", "Modèle", "Provider", "Statut", "Requêtes", "Latence", "Coût"];
    const rows = filtered.map(c => [c.id, c.name, c.model, c.provider, c.status, c.totalRequests, c.avgLatency, c.costTotal]);
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `llm-clients-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    toast.success("Export CSV téléchargé");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <SparklesIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">LLM Clients</h1>
            <p className="text-sm text-muted-foreground">Configurez et monitorer vos clients de modèles de langage</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-1" onClick={handleExport}><DownloadIcon className="h-3.5 w-3.5" /> Export</Button>
          <Button size="sm" className="gap-1" onClick={() => setFormModal({ open: true })}><PlusIcon className="h-3.5 w-3.5" /> Nouveau client</Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {[
          { label: "CLIENTS ACTIFS", value: activeCount, icon: SparklesIcon, iconColor: "text-green-500", iconBg: "bg-green-50 dark:bg-green-900/20" },
          { label: "REQUÊTES AUJOURD'HUI", value: totalReqs.toLocaleString(), icon: ActivityIcon, iconColor: "text-blue-500", iconBg: "bg-blue-50 dark:bg-blue-900/20" },
          { label: "TOTAL CLIENTS", value: clients.length, icon: LayersIcon, iconColor: "text-violet-500", iconBg: "bg-violet-50 dark:bg-violet-900/20" },
          { label: "CORBEILLE", value: deletedCount, icon: Trash2Icon, iconColor: deletedCount > 0 ? "text-red-500" : "text-slate-400", iconBg: deletedCount > 0 ? "bg-red-50 dark:bg-red-900/20" : "bg-slate-50 dark:bg-slate-800" },
        ].map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Card className="border-border/50"><CardContent className="p-5"><div className="flex items-start justify-between"><div><p className="text-[11px] font-semibold tracking-wider text-muted-foreground">{kpi.label}</p><p className="mt-1 text-3xl font-bold tracking-tight">{kpi.value}</p></div><div className={`flex h-10 w-10 items-center justify-center rounded-xl ${kpi.iconBg}`}><kpi.icon className={`h-5 w-5 ${kpi.iconColor}`} /></div></div></CardContent></Card>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <Card className="border-border/50">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher client, modèle, provider, ID..." className="pl-9" />
            </div>
            {!showDeleted && (
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous statuts</SelectItem>
                  <SelectItem value="active">Actif</SelectItem>
                  <SelectItem value="inactive">Inactif</SelectItem>
                </SelectContent>
              </Select>
            )}
            <Select value={filterProvider} onValueChange={setFilterProvider}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous providers</SelectItem>
                {[...new Set(clients.map(c => c.provider))].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant={showDeleted ? "default" : "outline"} size="sm" className="gap-1 text-xs" onClick={() => setShowDeleted(!showDeleted)}>
              <Trash2Icon className="h-3.5 w-3.5" /> Corbeille {deletedCount > 0 && `(${deletedCount})`}
            </Button>
            <span className="text-xs text-muted-foreground">{filtered.length} client(s)</span>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="w-10 px-4 py-3"><input type="checkbox" className="rounded" checked={selectedIds.size === filtered.length && filtered.length > 0} onChange={() => { if (selectedIds.size === filtered.length) setSelectedIds(new Set()); else setSelectedIds(new Set(filtered.map(c => c.id))); }} /></th>
                <th className="px-4 py-3 text-left"><SortBtn label="Nom" sortKey="name" current={sortKey} dir={sortDir} onSort={toggleSort} /></th>
                <th className="px-4 py-3 text-left"><SortBtn label="Modèle" sortKey="model" current={sortKey} dir={sortDir} onSort={toggleSort} /></th>
                <th className="px-4 py-3 text-left"><SortBtn label="Provider" sortKey="provider" current={sortKey} dir={sortDir} onSort={toggleSort} /></th>
                <th className="px-4 py-3 text-left">Latence</th>
                <th className="px-4 py-3 text-left"><SortBtn label="Requêtes" sortKey="totalRequests" current={sortKey} dir={sortDir} onSort={toggleSort} /></th>
                <th className="px-4 py-3 text-left">Coût</th>
                <th className="px-4 py-3 text-right"><SortBtn label="Statut" sortKey="status" current={sortKey} dir={sortDir} onSort={toggleSort} /></th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((client, i) => {
                const st = statusConfig[client.status];
                return (
                  <motion.tr key={client.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                    className={`border-b hover:bg-muted/30 transition-colors ${selectedIds.has(client.id) ? "bg-primary/5" : ""}`}>
                    <td className="px-4 py-3"><input type="checkbox" className="rounded" checked={selectedIds.has(client.id)} onChange={() => setSelectedIds(prev => { const next = new Set(prev); next.has(client.id) ? next.delete(client.id) : next.add(client.id); return next; })} /></td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm font-medium">{client.name}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">{client.id}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-mono">{client.model}</span>
                        {client.isMultimodal && <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400 text-[8px] h-4">Multi</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="gap-1 text-[10px]">
                        <div className={`h-2 w-2 rounded-full bg-gradient-to-r ${client.providerColor}`} />
                        {client.provider}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">{client.avgLatency}</td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-xs font-medium">{client.totalRequests.toLocaleString()}</p>
                        <p className="text-[10px] text-muted-foreground">+{client.todayRequests.toLocaleString()} auj.</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-xs font-medium">{client.costTotal}</p>
                        <p className="text-[10px] text-muted-foreground">{client.costToday} auj.</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Badge className={`${st.bg} ${st.color} gap-1 text-[10px]`}><span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />{st.label}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {client.status === "deleted" ? (
                          <>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleRestore(client.id)} title="Restaurer"><ArchiveRestoreIcon className="h-3.5 w-3.5 text-green-500" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleHardDelete(client.id)} title="Supprimer définitivement"><BanIcon className="h-3.5 w-3.5 text-red-500" /></Button>
                          </>
                        ) : (
                          <>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleToggle(client.id)} title={client.status === "active" ? "Désactiver" : "Activer"}>
                              {client.status === "active" ? <ToggleRightIcon className="h-3.5 w-3.5 text-green-500" /> : <ToggleLeftIcon className="h-3.5 w-3.5" />}
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setFormModal({ open: true, client })} title="Modifier"><PencilIcon className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleSoftDelete(client.id)} title="Supprimer"><Trash2Icon className="h-3.5 w-3.5 text-red-500" /></Button>
                          </>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="py-16 text-center">
            <SparklesIcon className="mx-auto h-10 w-10 text-muted-foreground/30" />
            <p className="mt-2 text-sm text-muted-foreground">{showDeleted ? "Corbeille vide" : "Aucun client trouvé"}</p>
          </div>
        )}
        <div className="flex items-center justify-between border-t px-4 py-3">
          <p className="text-xs text-muted-foreground">{filtered.length} client(s)</p>
        </div>
      </Card>

      {/* Form Modal */}
      <AnimatePresence>
        {formModal.open && <ClientFormModal client={formModal.client} onSave={handleSave} onClose={() => setFormModal({ open: false })} />}
      </AnimatePresence>
    </div>
  );
}
