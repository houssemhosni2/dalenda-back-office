"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  PlusIcon,
  SearchIcon,
  RefreshCwIcon,
  SettingsIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  Trash2Icon,
  ClockIcon,
  LinkIcon,
  HardDriveIcon,
  FileTextIcon,
  MailIcon,
  CalendarIcon,
  XIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

type AccountType = "principal" | "pro" | "perso";
type SyncStatus = "synced" | "paused" | "syncing";

interface ConnectedAccount {
  id: string;
  email: string;
  provider: string;
  services: string[];
  type: AccountType;
  status: SyncStatus;
  lastSync: string;
  connectedDate: string;
  avatar: { color: string; icon: string };
  syncedElements: { emails: number; files: number; events: number };
  storage: { used: number; total: number };
}

// ─── Mock Data ───────────────────────────────────────────────────────────────

const mockAccounts: ConnectedAccount[] = [
  {
    id: "1",
    email: "alice@jaido.fr",
    provider: "Google",
    services: ["Email", "Drive", "Calendar"],
    type: "principal",
    status: "synced",
    lastSync: "il y a 5 min",
    connectedDate: "15 janvier 2024",
    avatar: { color: "bg-blue-500", icon: "G" },
    syncedElements: { emails: 1234, files: 89, events: 156 },
    storage: { used: 4.1, total: 15.0 },
  },
  {
    id: "2",
    email: "alice.martin@work.com",
    provider: "Microsoft 365",
    services: ["Email", "OneDrive"],
    type: "pro",
    status: "synced",
    lastSync: "il y a 30 min",
    connectedDate: "3 mars 2024",
    avatar: { color: "bg-violet-500", icon: "M" },
    syncedElements: { emails: 856, files: 234, events: 0 },
    storage: { used: 2.8, total: 15.0 },
  },
  {
    id: "3",
    email: "alice.perso@outlook.fr",
    provider: "Outlook",
    services: ["Email"],
    type: "perso",
    status: "paused",
    lastSync: "il y a 2j",
    connectedDate: "20 juin 2024",
    avatar: { color: "bg-pink-500", icon: "O" },
    syncedElements: { emails: 237, files: 0, events: 0 },
    storage: { used: 0.8, total: 15.0 },
  },
];

const typeConfig: Record<AccountType, { label: string; color: string; dot: string }> = {
  principal: { label: "Principal", color: "text-violet-700 bg-violet-50 border-violet-200 dark:text-violet-300 dark:bg-violet-950/30 dark:border-violet-800", dot: "bg-violet-500" },
  pro: { label: "Pro", color: "text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-950/30 dark:border-blue-800", dot: "bg-blue-500" },
  perso: { label: "Perso", color: "text-pink-700 bg-pink-50 border-pink-200 dark:text-pink-300 dark:bg-pink-950/30 dark:border-pink-800", dot: "bg-pink-500" },
};

const statusConfig: Record<SyncStatus, { label: string; color: string; dot: string }> = {
  synced: { label: "Synchronisé", color: "text-green-600 dark:text-green-400", dot: "bg-green-500" },
  paused: { label: "En pause", color: "text-amber-600 dark:text-amber-400", dot: "bg-amber-500" },
  syncing: { label: "Synchronisation...", color: "text-blue-600 dark:text-blue-400", dot: "bg-blue-500" },
};

const filterTabs = [
  { key: "all", label: "Tous" },
  { key: "principal", label: "Principal", dot: "bg-violet-500" },
  { key: "pro", label: "Pro", dot: "bg-blue-500" },
  { key: "perso", label: "Perso", dot: "bg-pink-500" },
];

// ─── Page ────────────────────────────────────────────────────────────────────

export default function Page() {
  const { t } = useTranslation();
  const [accounts, setAccounts] = useState(mockAccounts);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [syncingIds, setSyncingIds] = useState<Set<string>>(new Set());
  const [syncProgress, setSyncProgress] = useState<Record<string, number>>({});

  const filtered = accounts.filter((a) => {
    if (filter !== "all" && a.type !== filter) return false;
    if (search && !a.email.toLowerCase().includes(search.toLowerCase()) && !a.provider.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const activeCount = accounts.filter((a) => a.status !== "paused").length;
  const totalStorage = accounts.reduce((s, a) => s + a.storage.used, 0);
  const totalElements = accounts.reduce((s, a) => s + a.syncedElements.emails + a.syncedElements.files + a.syncedElements.events, 0);

  const handleSync = (id: string) => {
    setSyncingIds((prev) => new Set(prev).add(id));
    setSyncProgress((prev) => ({ ...prev, [id]: 0 }));

    // Simulate sync progress
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15 + 5;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        setSyncingIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        setSyncProgress((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        setAccounts((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status: "synced" as SyncStatus, lastSync: "à l'instant" } : a))
        );
        toast.success("Synchronisation terminée !");
      }
      setSyncProgress((prev) => ({ ...prev, [id]: Math.min(progress, 100) }));
    }, 300);
  };

  const handleDisconnect = (id: string) => {
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    setExpandedId(null);
    toast.success("Compte déconnecté avec succès.");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">Comptes connectés</h2>
          <p className="text-sm text-muted-foreground">Emails et services agrégés sur Jaido</p>
        </div>
        <Button className="w-full rounded-full shadow-sm sm:w-auto">
          <PlusIcon className="mr-1.5 size-4" />
          Ajouter un compte
        </Button>
      </div>

      {/* Stats */}
      <Card className="border-border/60">
        <CardContent className="flex flex-wrap items-center gap-6 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${activeCount === accounts.length ? "bg-green-500" : "bg-amber-500"}`} />
            <span className="text-sm font-medium">{activeCount}/{accounts.length} comptes actifs</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <HardDriveIcon className="size-3.5" />
            <span>{totalStorage.toFixed(1)} Go utilisés</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileTextIcon className="size-3.5" />
            <span>{totalElements.toLocaleString()} éléments synchronisés</span>
          </div>
        </CardContent>
      </Card>

      {/* Filters + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {filterTabs.map((tab) => {
            const count = tab.key === "all" ? accounts.length : accounts.filter((a) => a.type === tab.key).length;
            return (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
                  filter === tab.key
                    ? "border-primary/30 bg-primary/5 text-primary"
                    : "border-border/60 text-muted-foreground hover:border-primary/20 hover:text-foreground"
                )}
              >
                {tab.dot && <span className={`h-2 w-2 rounded-full ${tab.dot}`} />}
                {!tab.dot && <span className="h-2 w-2 rounded-full bg-foreground/40" />}
                {tab.label}
                <Badge variant="secondary" className="ml-0.5 h-5 min-w-5 rounded-full px-1.5 text-[10px]">
                  {count}
                </Badge>
              </button>
            );
          })}
        </div>
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un compte..."
            className="h-9 w-56 rounded-full border-border/60 pl-9 text-xs"
          />
        </div>
      </div>

      {/* Account Cards */}
      <div className="space-y-3">
        {filtered.map((account) => {
          const isSyncing = syncingIds.has(account.id);
          const progress = syncProgress[account.id] ?? 0;
          const isExpanded = expandedId === account.id;
          const st = isSyncing ? statusConfig.syncing : statusConfig[account.status];
          const tp = typeConfig[account.type];

          return (
            <Card key={account.id} className="overflow-hidden border-border/60 shadow-sm transition-all hover:shadow-md">
              <CardContent className="p-0">
                {/* Main row */}
                <div className="flex items-center gap-4 px-5 py-4">
                  {/* Avatar */}
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${account.avatar.color} text-white font-bold text-lg`}>
                    {account.avatar.icon}
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{account.email}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${tp.color}`}>
                        {tp.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {account.provider} — {account.services.join(", ")}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                      <ClockIcon className="size-3" />
                      Dernière sync : {account.lastSync}
                    </div>
                  </div>

                  {/* Sync progress (when syncing) */}
                  {isSyncing && (
                    <div className="flex items-center gap-2">
                      <div className="w-20">
                        <Progress value={progress} className="h-1.5" />
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">{Math.round(progress)}%</span>
                    </div>
                  )}

                  {/* Status + Actions */}
                  <div className="flex items-center gap-2">
                    <span className={`flex items-center gap-1.5 text-xs font-medium ${st.color}`}>
                      <span className={`h-2 w-2 rounded-full ${st.dot} ${isSyncing ? "animate-pulse" : ""}`} />
                      {st.label}
                    </span>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      title="Forcer la synchronisation"
                      disabled={isSyncing}
                      onClick={() => handleSync(account.id)}
                    >
                      <RefreshCwIcon className={`size-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                    </Button>

                    <Button variant="ghost" size="icon" className="size-8" title="Paramètres">
                      <SettingsIcon className="size-3.5" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => setExpandedId(isExpanded ? null : account.id)}
                    >
                      {isExpanded ? <ChevronUpIcon className="size-4" /> : <ChevronDownIcon className="size-4" />}
                    </Button>
                  </div>
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <div className="border-t bg-muted/20 px-5 py-4 space-y-4">
                    {/* Info cards */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-border/60 bg-card p-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                          <LinkIcon className="size-3" />
                          Connecté le
                        </div>
                        <p className="text-sm font-semibold">{account.connectedDate}</p>
                      </div>
                      <div className="rounded-xl border border-border/60 bg-card p-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                          <ClockIcon className="size-3" />
                          Dernière sync
                        </div>
                        <p className="text-sm font-semibold">{account.lastSync}</p>
                      </div>
                      <div className="rounded-xl border border-border/60 bg-card p-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                          <FileTextIcon className="size-3" />
                          Éléments synchronisés
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm">
                          {account.syncedElements.emails > 0 && (
                            <span className="flex items-center gap-1">
                              <MailIcon className="size-3 text-muted-foreground" />
                              <span className="font-semibold">{account.syncedElements.emails.toLocaleString()}</span>
                              <span className="text-xs text-muted-foreground">emails</span>
                            </span>
                          )}
                          {account.syncedElements.files > 0 && (
                            <span className="flex items-center gap-1">
                              <FileTextIcon className="size-3 text-muted-foreground" />
                              <span className="font-semibold">{account.syncedElements.files}</span>
                              <span className="text-xs text-muted-foreground">fichiers</span>
                            </span>
                          )}
                          {account.syncedElements.events > 0 && (
                            <span className="flex items-center gap-1">
                              <CalendarIcon className="size-3 text-muted-foreground" />
                              <span className="font-semibold">{account.syncedElements.events}</span>
                              <span className="text-xs text-muted-foreground">événements</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Storage */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <HardDriveIcon className="size-3" />
                          Stockage
                        </div>
                        <span className="text-xs font-medium">{account.storage.used} Go / {account.storage.total} Go</span>
                      </div>
                      <Progress value={(account.storage.used / account.storage.total) * 100} className="h-2" />
                    </div>

                    {/* Access rights */}
                    <div className="rounded-xl border border-border/60 bg-card p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-medium mb-2">
                        <span className="text-amber-500">⚠</span>
                        Droits d&apos;accès — {account.email}
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">Services autorisés :</p>
                      <div className="flex flex-wrap gap-1.5">
                        {account.services.map((s) => (
                          <span key={s} className="rounded-full border border-border/60 bg-background px-2.5 py-1 text-xs font-medium">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-full"
                        onClick={() => handleDisconnect(account.id)}
                      >
                        <Trash2Icon className="mr-1.5 size-3.5" />
                        Déconnecter
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => setExpandedId(null)}
                      >
                        Fermer
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <SearchIcon className="size-8 text-muted-foreground/40 mb-3" />
            <p className="text-sm font-medium text-muted-foreground">Aucun compte trouvé</p>
            <p className="text-xs text-muted-foreground/60">Essayez de modifier vos filtres</p>
          </div>
        )}
      </div>
    </div>
  );
}
