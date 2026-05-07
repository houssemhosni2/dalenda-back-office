"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  SearchIcon,
  BanIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  RefreshCwIcon,
  Loader2Icon,
  ShieldCheckIcon,
  UserIcon,
  Building2Icon,
  CalendarIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import { PromptModal } from "@/components/prompt-modal";
import {
  listUsers,
  banUser,
  unbanUser,
  deriveDisplayName,
  deriveInitials,
  deriveAvatarColor,
  type ApiUser,
} from "@/lib/api/users";
import {
  banCommunityUser,
  unbanCommunityUser,
} from "@/lib/api/community/users";

// ─── Visual config ────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  active:    { label: "Actif",     color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/30", dot: "bg-emerald-500" },
  banned:    { label: "Banni",     color: "text-red-600 dark:text-red-400",         bg: "bg-red-50 dark:bg-red-900/30",         dot: "bg-red-500" },
  suspended: { label: "Suspendu",  color: "text-orange-600 dark:text-orange-400",   bg: "bg-orange-50 dark:bg-orange-900/30",   dot: "bg-orange-500" },
  muted:     { label: "Muet",      color: "text-amber-600 dark:text-amber-400",     bg: "bg-amber-50 dark:bg-amber-900/30",     dot: "bg-amber-500" },
  inactive:  { label: "Inactif",   color: "text-slate-500 dark:text-slate-400",     bg: "bg-slate-50 dark:bg-slate-900/30",     dot: "bg-slate-400" },
};

function statusOf(u: ApiUser): keyof typeof STATUS_CONFIG {
  const s = u.status?.toLowerCase();
  if (s === "banned" || s === "suspended" || s === "muted") return s;
  if (s === "active") return u.last_login ? "active" : "inactive";
  return "inactive";
}

function relativeLastLogin(iso: string | null): string {
  if (!iso) return "Jamais connecté";
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 60) return `Il y a ${Math.max(1, m)} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `Il y a ${d} j`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

// ─── Component ──────────────────────────────────────────────────────────────

export function UserManagement() {
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Modal states for branded confirmations + reason inputs.
  const [aaaBanPrompt, setAaaBanPrompt] = useState<ApiUser | null>(null);
  const [communityBanConfirm, setCommunityBanConfirm] = useState<ApiUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    listUsers({ limit: 100, page: 1 })
      .then(page => {
        if (cancelled) return;
        setUsers(Array.isArray(page?.items) ? page.items : []);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Erreur de chargement des utilisateurs");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [reloadKey]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(u => {
      const status = statusOf(u);
      if (filterStatus !== "all" && status !== filterStatus) return false;
      if (q) {
        const haystack = `${u.username ?? ""} ${u.email ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [users, search, filterStatus]);

  const statusCounts = useMemo(() => {
    const c: Record<string, number> = { active: 0, banned: 0, suspended: 0, muted: 0, inactive: 0 };
    for (const u of users) c[statusOf(u)]++;
    return c;
  }, [users]);

  // ─── Action handlers ───────────────────────────────────────────────────────

  /** AAA-level ban — suspends the entire account across all products. */
  const handleAaaBanWithReason = async (u: ApiUser, reason: string) => {
    setBusyId(u.id);
    try {
      await banUser(u.id, reason || undefined);
      setUsers(prev => prev.map(x => x.id === u.id ? { ...x, status: "banned" } : x));
      toast.success("Compte suspendu (AAA)", {
        description: reason || undefined,
        action: {
          label: "Annuler",
          onClick: async () => {
            try {
              await unbanUser(u.id);
              setUsers(prev => prev.map(x => x.id === u.id ? { ...x, status: "active" } : x));
              toast.success("Bannissement annulé");
            } catch (err) {
              toast.error("Impossible d'annuler", {
                description: err instanceof Error ? err.message : "Erreur inconnue",
              });
            }
          },
        },
      });
      setAaaBanPrompt(null);
    } catch (err) {
      toast.error("Échec du bannissement", { description: err instanceof Error ? err.message : "Erreur inconnue" });
    } finally {
      setBusyId(null);
    }
  };

  const handleAaaUnban = async (u: ApiUser) => {
    setBusyId(u.id);
    try {
      await unbanUser(u.id);
      setUsers(prev => prev.map(x => x.id === u.id ? { ...x, status: "active" } : x));
      toast.success("Utilisateur débanni");
    } catch (err) {
      toast.error("Échec du débannissement", { description: err instanceof Error ? err.message : "Erreur inconnue" });
    } finally {
      setBusyId(null);
    }
  };

  /** Community-only ban — user keeps their account but loses posting rights
   *  inside the social product. Different surface from the AAA-level ban. */
  const handleCommunityBanConfirm = async () => {
    if (!communityBanConfirm) return;
    const u = communityBanConfirm;
    setBusyId(u.id);
    try {
      await banCommunityUser(u.uuid);
      toast.success("Banni de la communauté", {
        description: "Le compte reste actif au niveau global.",
        action: {
          label: "Annuler",
          onClick: async () => {
            try {
              await unbanCommunityUser(u.uuid);
              toast.success("Bannissement community annulé");
            } catch (err) {
              toast.error("Impossible d'annuler", {
                description: err instanceof Error ? err.message : "Erreur inconnue",
              });
            }
          },
        },
      });
    } catch (err) {
      toast.error("Échec du bannissement community", { description: err instanceof Error ? err.message : "Erreur inconnue" });
    } finally {
      setBusyId(null);
      setCommunityBanConfirm(null);
    }
  };

  const handleCommunityUnban = async (u: ApiUser) => {
    setBusyId(u.id);
    try {
      await unbanCommunityUser(u.uuid);
      toast.success("Débanni de la communauté");
    } catch (err) {
      toast.error("Échec du débannissement community", { description: err instanceof Error ? err.message : "Erreur inconnue" });
    } finally {
      setBusyId(null);
    }
  };

  // ─── Loading / error ───────────────────────────────────────────────────────
  if (loading && users.length === 0) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 rounded-xl" />
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
      </div>
    );
  }

  if (error && users.length === 0) {
    return (
      <Card className="border-rose-500/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <AlertCircleIcon className="h-10 w-10 text-rose-500" />
          <p className="text-sm font-medium">Impossible de charger les utilisateurs</p>
          <p className="max-w-md text-xs text-muted-foreground">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setReloadKey(k => k + 1)} className="gap-2 mt-2">
            <RefreshCwIcon className="h-3.5 w-3.5" />
            Réessayer
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status pills */}
      <div className="flex flex-wrap gap-2">
        {([
          { id: "all", label: "Tous", count: users.length },
          { id: "active", label: "Actifs", count: statusCounts.active },
          { id: "banned", label: "Bannis", count: statusCounts.banned },
          { id: "suspended", label: "Suspendus", count: statusCounts.suspended },
          { id: "muted", label: "Muets", count: statusCounts.muted },
          { id: "inactive", label: "Inactifs", count: statusCounts.inactive },
        ]).map(opt => {
          const active = filterStatus === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => setFilterStatus(opt.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-foreground bg-foreground text-background"
                  : "bg-background hover:bg-muted/40"
              }`}
            >
              {opt.label}
              <span className={`rounded-full px-1.5 text-[10px] tabular-nums ${active ? "bg-background/20" : "bg-muted"}`}>
                {opt.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters row */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom ou email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Statut" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            <SelectItem value="active">Actifs</SelectItem>
            <SelectItem value="banned">Bannis</SelectItem>
            <SelectItem value="suspended">Suspendus</SelectItem>
            <SelectItem value="muted">Muets</SelectItem>
            <SelectItem value="inactive">Inactifs</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="ghost" size="sm" onClick={() => setReloadKey(k => k + 1)} className="ml-auto gap-1.5">
          <RefreshCwIcon className="h-3.5 w-3.5" />
          Actualiser
        </Button>
      </div>

      {/* Users list */}
      <div className="space-y-2">
        {filtered.map((user, i) => {
          const status = statusOf(user);
          const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.inactive;
          const displayName = deriveDisplayName(user);
          const initials = deriveInitials(user);
          const avatarColor = deriveAvatarColor(user);
          const isBusy = busyId === user.id;
          const isAaaBanned = user.status?.toLowerCase() === "banned";

          return (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.02 }}
            >
              <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4 flex-wrap">
                    {/* Avatar */}
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white font-bold text-xs ${avatarColor}`}>
                      {initials}
                    </div>

                    {/* User info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold truncate">{displayName}</span>
                        {user.email_verified && (
                          <Badge variant="outline" className="text-[9px] border-blue-200 text-blue-600 bg-blue-50">
                            Vérifié
                          </Badge>
                        )}
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${cfg.bg} ${cfg.color}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                          {cfg.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{user.email}</p>
                      <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <CalendarIcon className="h-3 w-3" />
                          Inscrit le {new Date(user.created_at).toLocaleDateString("fr-FR")}
                        </span>
                        <span>·</span>
                        <span>{relativeLastLogin(user.last_login)}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isAaaBanned ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setCommunityBanConfirm(user)}
                          disabled={isBusy}
                          className="h-8 text-xs gap-1.5 text-amber-600 border-amber-200 hover:bg-amber-50 dark:border-amber-800 dark:hover:bg-amber-950/30"
                          title="Bannir de la communauté seulement (le compte reste actif)"
                        >
                          {isBusy ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <Building2Icon className="h-3.5 w-3.5" />}
                          Bannir community
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCommunityUnban(user)}
                          disabled={isBusy}
                          className="h-8 text-xs gap-1.5"
                        >
                          {isBusy ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <Building2Icon className="h-3.5 w-3.5" />}
                          Débannir community
                        </Button>
                      )}

                      {!isAaaBanned ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setAaaBanPrompt(user)}
                          disabled={isBusy}
                          className="h-8 text-xs gap-1.5 text-red-600 border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950/30"
                          title="Suspendre le compte au niveau global (AAA)"
                        >
                          <BanIcon className="h-3.5 w-3.5" />
                          Bannir compte
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAaaUnban(user)}
                          disabled={isBusy}
                          className="h-8 text-xs gap-1.5 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-800 dark:hover:bg-emerald-950/30"
                        >
                          <CheckCircleIcon className="h-3.5 w-3.5" />
                          Débannir compte
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}

        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-16 text-center">
            <UserIcon className="h-10 w-10 text-muted-foreground/30 mb-3" />
            <p className="text-sm font-medium">
              {users.length === 0 ? "Aucun utilisateur" : "Aucun utilisateur ne correspond"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {users.length === 0 ? "Le service AAA n'a renvoyé aucun utilisateur" : "Essaie d'élargir les filtres ou la recherche"}
            </p>
          </div>
        )}
      </div>

      {/* Footer hint */}
      <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-violet-50 dark:from-blue-950/30 dark:to-violet-950/30">
        <CardContent className="p-3 flex items-start gap-2">
          <ShieldCheckIcon className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
          <div className="text-[11px] text-muted-foreground space-y-0.5">
            <p><strong className="text-foreground">Bannir community</strong> retire les droits de poster/commenter dans l&apos;app sociale uniquement — le compte reste utilisable.</p>
            <p><strong className="text-foreground">Bannir compte</strong> suspend le compte au niveau AAA — l&apos;utilisateur ne peut plus se connecter à aucun produit.</p>
          </div>
        </CardContent>
      </Card>

      {/* Community ban confirm */}
      <ConfirmModal
        open={!!communityBanConfirm}
        tone="amber"
        title="Bannir de la communauté ?"
        body={
          <>
            <strong>{communityBanConfirm ? deriveDisplayName(communityBanConfirm) : ""}</strong> ne pourra plus poster ou commenter dans l&apos;app sociale.
            <br />
            <span className="text-[11px] text-muted-foreground">Le compte AAA reste actif. Action réversible (bouton « Débannir community »).</span>
          </>
        }
        confirmLabel="Bannir community"
        confirming={!!communityBanConfirm && busyId === communityBanConfirm.id}
        onConfirm={handleCommunityBanConfirm}
        onClose={() => setCommunityBanConfirm(null)}
      />

      {/* AAA ban with reason prompt */}
      <PromptModal
        open={!!aaaBanPrompt}
        title="Suspendre le compte AAA ?"
        description={
          aaaBanPrompt
            ? `${deriveDisplayName(aaaBanPrompt)} ne pourra plus se connecter à aucun produit Jaido tant que le ban est actif.`
            : ""
        }
        inputLabel="Raison du bannissement"
        placeholder="Ex: spam massif, violation des CGU, comportement abusif…"
        required
        tone="rose"
        confirmLabel="Suspendre le compte"
        submitting={!!aaaBanPrompt && busyId === aaaBanPrompt.id}
        onSubmit={(reason) => { if (aaaBanPrompt) void handleAaaBanWithReason(aaaBanPrompt, reason); }}
        onClose={() => setAaaBanPrompt(null)}
      />
    </div>
  );
}
