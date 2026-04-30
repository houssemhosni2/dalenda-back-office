"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { useAutoOpenAction } from "@/lib/use-auto-open-action";
import { useAuth } from "@/components/providers/auth-provider";
import {
  type ApiUserStats,
  type ApiInactiveUser,
  type ApiRegistrationDay,
  type ApiRegistrationMonth,
  getUserStats,
  listInactiveUsers,
  getRegistrationsByDay,
  getRegistrationsByMonth,
} from "@/lib/api/admin-stats";
import {
  type ApiUser,
  type CreateUserPayload,
  type UpdateUserPayload,
  listUsers,
  listDeletedUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  hardDeleteUser,
  restoreUser,
  suspendUser,
  banUser,
  muteUser,
  reactivateUser,
  unbanUser,
  verifyUserEmail,
  resetUserPassword,
  deriveDisplayName,
  deriveInitials,
  deriveAvatarColor,
} from "@/lib/api/users";

/** Split a full name like "Jane Doe" into first/last for the POST /users
 *  payload. The backend requires both, so a single-word input goes to
 *  `first_name` with an empty `last_name`. */
function splitName(full: string): { first_name: string; last_name: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { first_name: "", last_name: "" };
  if (parts.length === 1) return { first_name: parts[0], last_name: "" };
  return { first_name: parts[0], last_name: parts.slice(1).join(" ") };
}
import { listRoles, type ApiRole } from "@/lib/api/roles";
import { humanizeError } from "@/lib/api/errors";
import { invalidateUserDirectory } from "@/hooks/use-user-directory";
import {
  ADMIN_LIST_PAGE_SIZE,
  WIDGET_LIST_PAGE_SIZE,
  INACTIVE_USER_THRESHOLD_DAYS,
  COPIED_FEEDBACK_DURATION_MS,
} from "@/lib/constants";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { motion, AnimatePresence } from "motion/react";
import {
  UsersIcon,
  SearchIcon,
  PlusIcon,
  DownloadIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  UserIcon,
  MailIcon,
  ShieldIcon,
  ShieldCheckIcon,
  LockIcon,
  BanIcon,
  VolumeOffIcon,
  BadgeCheckIcon,
  KeyIcon,
  EyeIcon,
  Trash2Icon,
  PencilIcon,
  XIcon,
  CheckIcon,
  ClockIcon,
  MonitorIcon,
  LogOutIcon,
  CrownIcon,
  ArrowUpDownIcon,
  CopyIcon,
  RefreshCwIcon,
  AlertTriangleIcon,
  CalendarIcon,
  GlobeIcon,
  SmartphoneIcon,
  TrendingUpIcon,
  UserPlusIcon,
  FileTextIcon,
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

type UserStatus = "active" | "suspended" | "banned" | "muted" | "inactive";
type UserRole = "user" | "moderator" | "admin" | "super_admin";
type UserPlan = "free" | "starter" | "pro" | "enterprise";

interface UserSession {
  id: string;
  device: string;
  browser: string;
  ip: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
}

interface ActivityLog {
  id: string;
  action: string;
  detail: string;
  date: string;
  icon: React.ElementType;
  color: string;
}

interface Invoice {
  id: string;
  date: string;
  amount: string;
  plan: string;
  status: "paid" | "pending" | "failed";
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  avatar: string;
  initials: string;
  color: string;
  role: UserRole;
  plan: UserPlan;
  status: UserStatus;
  verified: boolean;
  dateJoined: string;
  lastLogin: string;
  workspaces: number;
  posts: number;
  aiUsage: number;
  storageUsed: string;
  sessions: UserSession[];
  activityLog: ActivityLog[];
  invoices: Invoice[];
  suspendReason?: string;
  banReason?: string;
  muteUntil?: string;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const statusConfig: Record<UserStatus, { label: string; color: string; bg: string; dot: string }> = {
  active: { label: "Actif", color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-900/30", dot: "bg-green-500" },
  suspended: { label: "Suspendu", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500" },
  banned: { label: "Banni", color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500" },
  muted: { label: "Muté", color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-900/30", dot: "bg-orange-500" },
  inactive: { label: "Inactif", color: "text-slate-500 dark:text-slate-400", bg: "bg-slate-50 dark:bg-slate-900/30", dot: "bg-slate-400" },
};

const roleConfig: Record<UserRole, { label: string; color: string; icon: React.ElementType }> = {
  user: { label: "Utilisateur", color: "text-slate-500", icon: UserIcon },
  moderator: { label: "Modérateur", color: "text-blue-500", icon: ShieldIcon },
  admin: { label: "Admin", color: "text-violet-500", icon: ShieldCheckIcon },
  super_admin: { label: "Super Admin", color: "text-amber-500", icon: CrownIcon },
};

const planConfig: Record<UserPlan, { label: string; color: string; bg: string }> = {
  free: { label: "Free", color: "text-slate-600", bg: "bg-slate-100 dark:bg-slate-800" },
  starter: { label: "Starter", color: "text-blue-600", bg: "bg-blue-100 dark:bg-blue-900/30" },
  pro: { label: "Pro", color: "text-violet-600", bg: "bg-violet-100 dark:bg-violet-900/30" },
  enterprise: { label: "Enterprise", color: "text-amber-600", bg: "bg-amber-100 dark:bg-amber-900/30" },
};

// ─── API → UI mapper ─────────────────────────────────────────────────────────

/** Known backend role names that map cleanly to the UI role enum. Anything
 *  else (custom roles) falls back to "user" so the table never explodes. */
const KNOWN_UI_ROLES: UserRole[] = ["super_admin", "admin", "moderator", "user"];

function roleIdToUiRole(roleId: number, roleIndex: Map<number, string>): UserRole {
  const name = (roleIndex.get(roleId) ?? "").toLowerCase();
  if (KNOWN_UI_ROLES.includes(name as UserRole)) return name as UserRole;
  return "user";
}

/** Resolve the displayed status from the backend status + login history.
 *  Special rule: a user with backend status "active" who has NEVER logged
 *  in is shown as "Inactif" (slate badge) — the backend just means "the
 *  account is enabled", but for the admin "active" should imply "actually
 *  using the platform". Moderation states (suspended/banned/muted) are
 *  preserved as-is — they're set explicitly by an admin and shouldn't be
 *  overridden by activity heuristics. */
function apiStatusToUiStatus(status: string, lastLogin: string | null): UserStatus {
  const s = status.toLowerCase();
  if (s === "suspended" || s === "banned" || s === "muted") return s;
  if (s === "active") return lastLogin ? "active" : "inactive";
  return "inactive";
}

function formatDateFr(iso: string | null): string {
  if (!iso) return "Jamais";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function formatLastLoginFr(iso: string | null): string {
  if (!iso) return "Jamais";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const now = Date.now();
  const diffMs = now - d.getTime();
  const diffH = diffMs / 3600000;
  if (diffH < 24) return `Aujourd'hui, ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
  if (diffH < 48) return `Hier, ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
  const days = Math.floor(diffH / 24);
  if (days < 30) return `Il y a ${days} jour${days > 1 ? "s" : ""}`;
  return formatDateFr(iso);
}

/** Convert the ApiUser shape (which is thinner than AdminUser) into the UI
 *  row. Missing fields (sessions/invoices/plan/activityLog/metrics) default to
 *  zero/empty — they'll be filled from dedicated endpoints later. */
function mapApiUserToAdminUser(api: ApiUser, roleIndex: Map<number, string>): AdminUser {
  return {
    id: String(api.id),
    name: deriveDisplayName(api),
    email: api.email,
    avatar: "",
    initials: deriveInitials(api),
    color: deriveAvatarColor(api),
    role: roleIdToUiRole(api.role_id, roleIndex),
    plan: "free",
    status: apiStatusToUiStatus(api.status, api.last_login),
    verified: api.email_verified,
    dateJoined: formatDateFr(api.created_at),
    lastLogin: formatLastLoginFr(api.last_login),
    workspaces: 0,
    posts: 0,
    aiUsage: 0,
    storageUsed: "—",
    sessions: [],
    activityLog: [],
    invoices: [],
  };
}

// ─── Registrations chart (daily/monthly toggle) ──────────────────────────────

function RegistrationsChart({
  dayData,
  monthData,
  view,
  onViewChange,
  loading,
}: {
  dayData: ApiRegistrationDay[];
  monthData: ApiRegistrationMonth[];
  view: "day" | "month";
  onViewChange: (v: "day" | "month") => void;
  loading: boolean;
}) {
  // Zero-fill the chart so empty buckets are visible
  const chartData = useMemo(() => {
    if (view === "day") {
      // 30 daily buckets
      const map = new Map(dayData.map(d => [d.date, d.count]));
      const buckets: { label: string; count: number }[] = [];
      const now = new Date();
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        buckets.push({
          label: d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
          count: map.get(key) ?? 0,
        });
      }
      return buckets;
    }
    // 12 monthly buckets
    const map = new Map(monthData.map(m => [m.month, m.count]));
    const buckets: { label: string; count: number }[] = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      buckets.push({
        label: d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }),
        count: map.get(key) ?? 0,
      });
    }
    return buckets;
  }, [view, dayData, monthData]);

  const total = chartData.reduce((s, b) => s + b.count, 0);
  const peak = chartData.reduce((max, b) => (b.count > max.count ? b : max), chartData[0] ?? { label: "", count: 0 });
  const average = chartData.length > 0 ? Math.round((total / chartData.length) * 10) / 10 : 0;

  return (
    <Card className="h-full relative overflow-hidden">
      <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-emerald-500/5 blur-3xl" />
      <CardContent className="relative p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
              <UserPlusIcon className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Nouvelles inscriptions</h3>
              <p className="text-[11px] text-muted-foreground">
                <strong>{total}</strong> sur {view === "day" ? "30 jours" : "12 mois"}
                {peak.count > 0 && <> · pic <strong>{peak.count}</strong> le <strong>{peak.label}</strong></>}
                {" · "}moy. <strong>{average}</strong>/{view === "day" ? "jour" : "mois"}
              </p>
            </div>
          </div>

          {/* Toggle */}
          <div className="inline-flex rounded-lg border bg-muted/30 p-0.5">
            {([
              { key: "day" as const, label: "30 jours" },
              { key: "month" as const, label: "12 mois" },
            ]).map(opt => (
              <button
                key={opt.key}
                onClick={() => onViewChange(opt.key)}
                className={`inline-flex items-center rounded-md px-3 py-1 text-xs font-medium transition-all ${
                  view === opt.key
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chart */}
        <div className="h-[220px]">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <RefreshCwIcon className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : total === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
              <UserPlusIcon className="h-8 w-8 text-muted-foreground/30" />
              <p className="mt-2 text-xs">Aucune inscription sur cette période</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="reg-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" strokeOpacity={0.08} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "currentColor", fillOpacity: 0.5 }}
                  axisLine={false}
                  tickLine={false}
                  interval={view === "day" ? 4 : 0}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "currentColor", fillOpacity: 0.5 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <RechartsTooltip
                  cursor={{ fill: "currentColor", fillOpacity: 0.05 }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as { label: string; count: number };
                    return (
                      <div className="rounded-lg border bg-background shadow-lg p-2.5 text-xs">
                        <p className="font-semibold mb-1">{d.label}</p>
                        <p className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          <strong>{d.count}</strong> nouvelle{d.count > 1 ? "s" : ""} inscription{d.count > 1 ? "s" : ""}
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#reg-grad)"
                  isAnimationActive
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Inactive users panel ────────────────────────────────────────────────────

function InactiveUsersPanel({ users, loading }: { users: ApiInactiveUser[]; loading: boolean }) {
  return (
    <Card className="h-full relative overflow-hidden">
      <div className="pointer-events-none absolute -right-20 -bottom-20 h-48 w-48 rounded-full bg-amber-500/5 blur-3xl" />
      <CardContent className="relative p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md">
            <ClockIcon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Utilisateurs inactifs</h3>
            <p className="text-[11px] text-muted-foreground">Jamais connectés ou inactifs depuis 30+ jours</p>
          </div>
        </div>

        {loading ? (
          <div className="py-8 flex items-center justify-center">
            <RefreshCwIcon className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : users.length === 0 ? (
          <div className="py-10 text-center">
            <BadgeCheckIcon className="mx-auto h-8 w-8 text-emerald-500/60" />
            <p className="mt-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">Tous actifs !</p>
            <p className="text-[10px] text-muted-foreground">Aucun utilisateur inactif</p>
          </div>
        ) : (
          <div className="space-y-1.5 max-h-[280px] overflow-y-auto">
            {users.map((u, i) => {
              const initial = (u.email || "?").charAt(0).toUpperCase();
              const daysSinceCreation = Math.floor(
                (Date.now() - new Date(u.created_at).getTime()) / 86400000,
              );
              return (
                <motion.div
                  key={u.id}
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(i, 8) * 0.04 }}
                  className="group flex items-center gap-2.5 rounded-lg border bg-background p-2 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-500/80 to-orange-600/80 text-white text-xs font-bold shrink-0">
                    {initial}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{u.email}</p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      #{u.id}
                      {u.last_login ? ` · dernière: ${new Date(u.last_login).toLocaleDateString("fr-FR")}` : " · jamais connecté"}
                      {` · créé il y a ${daysSinceCreation}j`}
                    </p>
                  </div>
                  {u.profile_percentage < 50 && (
                    <Badge variant="outline" className="text-[9px] h-4 shrink-0 bg-red-500/10 text-red-600 border-red-500/20">
                      {u.profile_percentage}% profil
                    </Badge>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── KPI Cards (real API) ─────────────────────────────────────────────────────

function KpiCards({ stats, loading }: { stats: ApiUserStats | null; loading: boolean }) {
  const total = stats?.total ?? 0;
  const active = stats?.by_status?.active ?? 0;
  const banned = (stats?.by_status?.banned ?? 0) + (stats?.by_status?.suspended ?? 0);
  const newThisMonth = stats?.registered_this_month ?? 0;
  // Retention = active in last 7 days / total (rough proxy — backend doesn't give delta).
  const retentionPct = total > 0 ? Math.round(((stats?.active_last_7_days ?? 0) / total) * 100) : 0;
  const active24h = stats?.active_last_24h ?? 0;

  const kpis = [
    {
      label: "TOTAL UTILISATEURS",
      value: total.toLocaleString(),
      icon: UsersIcon,
      color: "text-primary",
      iconBg: "bg-primary/10",
      sub: `${active} actifs · ${active24h} en ligne (24h)`,
    },
    {
      label: "NOUVEAUX CE MOIS",
      value: newThisMonth.toString(),
      icon: UserPlusIcon,
      color: "text-emerald-500",
      iconBg: "bg-emerald-500/10",
      sub: `${stats?.registered_today ?? 0} aujourd'hui · ${stats?.registered_this_week ?? 0} cette semaine`,
    },
    {
      label: "BANNIS / SUSPENDUS",
      value: banned.toString(),
      icon: BanIcon,
      color: "text-red-500",
      iconBg: "bg-red-500/10",
      sub: total > 0 ? `${Math.round((banned / total) * 100)}% des utilisateurs` : "—",
    },
    {
      label: "ACTIFS (7 JOURS)",
      value: `${retentionPct}%`,
      icon: TrendingUpIcon,
      color: "text-violet-500",
      iconBg: "bg-violet-500/10",
      sub: `${stats?.active_last_7_days ?? 0} actifs · ${stats?.never_logged_in ?? 0} jamais connectés`,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi, i) => (
        <motion.div
          key={kpi.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08 }}
        >
          <Card className="relative overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-1 min-w-0 flex-1">
                  <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{kpi.label}</p>
                  {loading ? (
                    <div className="h-8 w-16 rounded bg-muted animate-pulse" />
                  ) : (
                    <p className="text-2xl font-bold tracking-tight">{kpi.value}</p>
                  )}
                  <p className="text-xs text-muted-foreground truncate">{kpi.sub}</p>
                </div>
                <div className={`rounded-xl p-2.5 ${kpi.iconBg} ${kpi.color} shrink-0`}>
                  <kpi.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Registrations breakdown (4-period grid) ─────────────────────────────────

/** Compact KPI grid showing registration counts for today / week / month /
 *  year. Complements the registrations chart by surfacing exact numbers
 *  without having to hover the curve. */
function RegistrationsBreakdownCard({ stats, loading }: { stats: ApiUserStats | null; loading: boolean }) {
  const periods = [
    { label: "Aujourd'hui", value: stats?.registered_today ?? 0,       icon: ClockIcon,   color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { label: "Cette semaine", value: stats?.registered_this_week ?? 0, icon: CalendarIcon, color: "text-blue-500",    bg: "bg-blue-500/10" },
    { label: "Ce mois", value: stats?.registered_this_month ?? 0,      icon: CalendarIcon, color: "text-violet-500",  bg: "bg-violet-500/10" },
    { label: "Cette année", value: stats?.registered_this_year ?? 0,   icon: TrendingUpIcon, color: "text-amber-500",  bg: "bg-amber-500/10" },
  ];

  return (
    <Card className="h-full relative overflow-hidden">
      <div className="pointer-events-none absolute -right-20 -bottom-20 h-48 w-48 rounded-full bg-emerald-500/5 blur-3xl" />
      <CardContent className="relative p-5 space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
            <UserPlusIcon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Inscriptions par période</h3>
            <p className="text-[11px] text-muted-foreground">
              Compteurs précis sur les 4 fenêtres de temps clés
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {periods.map((p, i) => (
            <motion.div
              key={p.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="rounded-lg border bg-background p-3"
            >
              <div className="flex items-center gap-2 mb-1">
                <div className={`flex h-6 w-6 items-center justify-center rounded ${p.bg} ${p.color}`}>
                  <p.icon className="h-3 w-3" />
                </div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground truncate">
                  {p.label}
                </p>
              </div>
              {loading ? (
                <div className="h-7 w-12 rounded bg-muted animate-pulse" />
              ) : (
                <p className="text-2xl font-bold tabular-nums">{p.value.toLocaleString()}</p>
              )}
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Security Card ───────────────────────────────────────────────────────────

/** Three security indicators that surface what /admin/stats/users already
 *  tells us but we'd otherwise ignore:
 *    - locked_accounts          → users currently rate-limited (auto-lock
 *                                  after N failed login attempts)
 *    - total_failed_login_attempts → cumulative counter; a sudden spike =
 *                                     likely brute-force in progress
 *    - two_fa_enabled / total   → percentage with 2FA active. Higher is
 *                                  better. Targets >50% in admin orgs.
 *
 *  Visual cues (color of the stat number) escalate as the situation gets
 *  worse — green when nothing to do, amber when admin attention helpful,
 *  red when likely action needed. */
function SecurityCard({ stats, loading }: { stats: ApiUserStats | null; loading: boolean }) {
  const total = stats?.total ?? 0;
  const locked = stats?.locked_accounts ?? 0;
  const failedAttempts = stats?.total_failed_login_attempts ?? 0;
  const twoFa = stats?.two_fa_enabled ?? 0;
  const twoFaPercent = total > 0 ? Math.round((twoFa / total) * 100) : 0;

  // Severity per indicator. Thresholds are first-pass heuristics — tune
  // to your audit team's expectations once you have real data.
  const lockedSeverity = locked === 0 ? "ok" : locked < 5 ? "warn" : "alert";
  const failedSeverity = failedAttempts < 20 ? "ok" : failedAttempts < 100 ? "warn" : "alert";
  const twoFaSeverity = total === 0 ? "ok" : twoFaPercent >= 50 ? "ok" : twoFaPercent >= 20 ? "warn" : "alert";

  const overallAlerts = [lockedSeverity, failedSeverity, twoFaSeverity].filter(s => s !== "ok").length;

  const severityClasses = {
    ok:    { number: "text-emerald-600 dark:text-emerald-400", icon: "bg-emerald-500/10 text-emerald-600", dot: "bg-emerald-500" },
    warn:  { number: "text-amber-600 dark:text-amber-400",     icon: "bg-amber-500/10 text-amber-600",     dot: "bg-amber-500" },
    alert: { number: "text-red-600 dark:text-red-400",         icon: "bg-red-500/10 text-red-600",         dot: "bg-red-500" },
  } as const;

  const indicators: Array<{
    label: string;
    sublabel: string;
    value: string;
    icon: typeof LockIcon;
    severity: "ok" | "warn" | "alert";
  }> = [
    {
      label: "Comptes verrouillés",
      sublabel: locked === 0 ? "Aucun blocage actif" : "Reset auto possible",
      value: locked.toString(),
      icon: LockIcon,
      severity: lockedSeverity,
    },
    {
      label: "Tentatives échouées",
      sublabel: "Cumul total — pic = attaque ?",
      value: failedAttempts.toLocaleString(),
      icon: AlertTriangleIcon,
      severity: failedSeverity,
    },
    {
      label: "2FA activée",
      sublabel: total > 0 ? `${twoFa} / ${total} utilisateurs` : "—",
      value: total > 0 ? `${twoFaPercent}%` : "—",
      icon: ShieldCheckIcon,
      severity: twoFaSeverity,
    },
  ];

  return (
    <Card className="h-full relative overflow-hidden">
      <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-red-500/5 blur-3xl" />
      <CardContent className="relative p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-md">
              <ShieldIcon className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Sécurité</h3>
              <p className="text-[11px] text-muted-foreground">
                {overallAlerts === 0
                  ? "Aucune alerte — tout est calme"
                  : `${overallAlerts} indicateur${overallAlerts > 1 ? "s" : ""} à surveiller`}
              </p>
            </div>
          </div>
          {overallAlerts === 0 ? (
            <Badge variant="outline" className="text-[10px] bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-0 gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              OK
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px] bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-0 gap-1">
              <AlertTriangleIcon className="h-2.5 w-2.5" />
              Attention
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {indicators.map((ind, i) => {
            const sev = severityClasses[ind.severity];
            return (
              <motion.div
                key={ind.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="rounded-lg border bg-background p-3"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className={`flex h-6 w-6 items-center justify-center rounded ${sev.icon}`}>
                    <ind.icon className="h-3 w-3" />
                  </div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground truncate">
                    {ind.label}
                  </p>
                </div>
                {loading ? (
                  <div className="h-7 w-16 rounded bg-muted animate-pulse" />
                ) : (
                  <p className={`text-2xl font-bold tabular-nums ${sev.number}`}>{ind.value}</p>
                )}
                <p className="text-[10px] text-muted-foreground mt-1 truncate">{ind.sublabel}</p>
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── User Avatar ──────────────────────────────────────────────────────────────

function UserAvatar({ user, size = "md" }: { user: AdminUser; size?: "sm" | "md" | "lg" }) {
  const sizeClasses = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-16 w-16 text-lg" };
  return (
    <div className={`relative flex items-center justify-center rounded-full text-white font-semibold ${user.color} ${sizeClasses[size]}`}>
      {user.initials}
      {user.verified && (
        <div className="absolute -bottom-0.5 -right-0.5 rounded-full bg-background p-0.5">
          <BadgeCheckIcon className="h-3.5 w-3.5 text-blue-500 fill-blue-500" />
        </div>
      )}
      {user.status === "active" && (
        <div className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-green-500" />
      )}
    </div>
  );
}

// ─── Add/Edit User Modal ──────────────────────────────────────────────────────

interface UserFormData {
  name: string;
  email: string;
  role: UserRole;
  plan: UserPlan;
  status: UserStatus;
}

function UserFormModal({
  user,
  onClose,
  onSave,
}: {
  user?: AdminUser;
  onClose: () => void;
  onSave: (data: UserFormData) => void;
}) {
  const [form, setForm] = useState<UserFormData>({
    name: user?.name || "",
    email: user?.email || "",
    role: user?.role || "user",
    plan: user?.plan || "free",
    status: user?.status || "active",
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-background border shadow-2xl"
      >
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h3 className="text-lg font-semibold">{user ? "Modifier l'utilisateur" : "Ajouter un utilisateur"}</h3>
            <p className="text-sm text-muted-foreground">{user ? `Modifier ${user.name}` : "Créer un nouveau compte utilisateur"}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><XIcon className="h-4 w-4" /></Button>
        </div>
        <div className="space-y-4 p-5">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Nom complet</label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nom complet" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Email</label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Rôle</label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as UserRole })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(roleConfig).map(([key, cfg]) => (
                    <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Plan</label>
              <Select value={form.plan} onValueChange={(v) => setForm({ ...form, plan: v as UserPlan })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(planConfig).map(([key, cfg]) => (
                    <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Statut</label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as UserStatus })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(statusConfig).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t p-5">
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button
            onClick={() => {
              if (!form.name || !form.email) {
                toast.error("Champs obligatoires manquants", {
                  description: "Le nom et l'email sont requis pour créer un utilisateur.",
                });
                return;
              }
              onSave(form);
            }}
          >
            {user ? "Enregistrer" : "Créer l'utilisateur"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Generated Password Modal (shown once after user creation) ───────────────

function GeneratedPasswordModal({
  email,
  password,
  onClose,
}: {
  email: string;
  password: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      toast.success("Mot de passe copié", {
        description: "Tu peux maintenant le coller et le transmettre à l'utilisateur.",
      });
      setTimeout(() => setCopied(false), COPIED_FEEDBACK_DURATION_MS);
    } catch {
      toast.error("Copie impossible", {
        description: "Ton navigateur bloque l'accès au presse-papier. Copie manuellement le mot de passe.",
      });
    }
  };
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        className="w-full max-w-md rounded-2xl bg-background border shadow-2xl"
      >
        <div className="p-5 border-b">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-600">
              <CheckIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Utilisateur créé</h3>
              <p className="text-sm text-muted-foreground truncate">{email}</p>
            </div>
          </div>
        </div>
        <div className="p-5 space-y-3">
          <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-3 text-xs text-amber-700 dark:text-amber-400 flex gap-2">
            <AlertTriangleIcon className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <strong>Mot de passe affiché une seule fois.</strong> Copie-le et transmets-le au
              nouvel utilisateur par un canal sécurisé — il ne pourra plus être récupéré.
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Mot de passe généré</label>
            <div className="flex gap-2">
              <div className="flex-1 rounded-lg border bg-muted/50 px-3 py-2 font-mono text-sm select-all break-all">
                {password}
              </div>
              <Button onClick={handleCopy} variant={copied ? "default" : "outline"} className="gap-1.5 shrink-0">
                {copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
                {copied ? "Copié" : "Copier"}
              </Button>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t p-5">
          <Button onClick={onClose}>J&apos;ai noté le mot de passe</Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Reason Modal (for suspend/ban/mute) ──────────────────────────────────────

function ReasonModal({
  title,
  description,
  actionLabel,
  actionColor,
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  actionLabel: string;
  actionColor?: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-background border shadow-2xl"
      >
        <div className="p-5 border-b">
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="p-5">
          <Textarea
            placeholder="Raison (obligatoire)..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="min-h-[80px]"
          />
        </div>
        <div className="flex justify-end gap-2 border-t p-5">
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button
            variant="destructive"
            className={actionColor}
            onClick={() => {
              if (!reason.trim()) {
                toast.error("Raison obligatoire", {
                  description: "Indique pourquoi tu effectues cette action de modération (elle sera enregistrée dans l'audit).",
                });
                return;
              }
              onConfirm(reason);
            }}
          >
            {actionLabel}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── User Detail Panel ────────────────────────────────────────────────────────

function UserDetailPanel({
  user,
  onClose,
  onAction,
  onRefresh,
}: {
  user: AdminUser;
  onClose: () => void;
  onAction: (action: string, userId: string, reason?: string) => void;
  onRefresh: (userId: string) => Promise<void>;
}) {
  const [detailTab, setDetailTab] = useState<"profile" | "activity" | "sessions" | "invoices">("profile");
  const [refreshing, setRefreshing] = useState(false);
  const status = statusConfig[user.status];
  const role = roleConfig[user.role];
  const plan = planConfig[user.plan];

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh(user.id);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 400 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 400 }}
      transition={{ type: "spring", damping: 30, stiffness: 300 }}
      className="fixed inset-y-0 right-0 z-40 w-full max-w-xl border-l bg-background shadow-2xl overflow-y-auto"
    >
      {/* Header — sticky so the close button stays accessible while scrolling.
          The "Rafraîchir" button lives in the Quick Actions row below where
          it's more discoverable next to the other action buttons. */}
      <div className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="flex items-center justify-between p-4">
          <h3 className="font-semibold">Détails utilisateur</h3>
          <Button variant="ghost" size="icon" onClick={onClose}><XIcon className="h-4 w-4" /></Button>
        </div>
      </div>

      {/* Profile Header */}
      <div className="p-6 border-b">
        <div className="flex items-start gap-4">
          <UserAvatar user={user} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold truncate">{user.name}</h2>
              {user.verified && <BadgeCheckIcon className="h-5 w-5 text-blue-500 fill-blue-500 shrink-0" />}
            </div>
            <p className="text-sm text-muted-foreground">{user.email}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge variant="outline" className={`${status.bg} ${status.color} border-0`}>
                <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${status.dot}`} />
                {status.label}
              </Badge>
              <Badge variant="outline" className={`${plan.bg} ${plan.color} border-0`}>{plan.label}</Badge>
              <Badge variant="outline" className="gap-1">
                <role.icon className="h-3 w-3" />
                {role.label}
              </Badge>
            </div>
            {user.suspendReason && (
              <div className="mt-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 p-2 text-xs text-amber-700 dark:text-amber-400">
                <AlertTriangleIcon className="inline h-3 w-3 mr-1" />Raison: {user.suspendReason}
              </div>
            )}
            {user.banReason && (
              <div className="mt-2 rounded-lg bg-red-50 dark:bg-red-900/20 p-2 text-xs text-red-700 dark:text-red-400">
                <BanIcon className="inline h-3 w-3 mr-1" />Raison: {user.banReason}
              </div>
            )}
            {user.muteUntil && (
              <div className="mt-2 rounded-lg bg-orange-50 dark:bg-orange-900/20 p-2 text-xs text-orange-700 dark:text-orange-400">
                <VolumeOffIcon className="inline h-3 w-3 mr-1" />Muté jusqu&apos;au {user.muteUntil}
              </div>
            )}
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-4 gap-3 mt-5">
          {[
            { label: "Workspaces", value: user.workspaces },
            { label: "Posts", value: user.posts },
            { label: "AI Requêtes", value: user.aiUsage.toLocaleString() },
            { label: "Stockage", value: user.storageUsed },
          ].map(stat => (
            <div key={stat.label} className="text-center rounded-lg bg-muted/50 p-2.5">
              <p className="text-lg font-bold">{stat.value}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2 mt-4">
          {user.status === "active" && (
            <>
              <Button size="sm" variant="outline" className="gap-1.5 text-amber-600 border-amber-200 hover:bg-amber-50" onClick={() => onAction("suspend", user.id)}>
                <AlertTriangleIcon className="h-3.5 w-3.5" /> Suspendre
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5 text-orange-600 border-orange-200 hover:bg-orange-50" onClick={() => onAction("mute", user.id)}>
                <VolumeOffIcon className="h-3.5 w-3.5" /> Muter
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5 text-red-600 border-red-200 hover:bg-red-50" onClick={() => onAction("ban", user.id)}>
                <BanIcon className="h-3.5 w-3.5" /> Bannir
              </Button>
            </>
          )}
          {/* Banned users get a dedicated "Débannir" CTA — calls
              POST /users/{id}/unban specifically (vs the generic
              /reactivate). Audit logs benefit from the explicit verb. */}
          {user.status === "banned" && (
            <Button size="sm" variant="outline" className="gap-1.5 text-emerald-600 border-emerald-200 hover:bg-emerald-50" onClick={() => onAction("unban", user.id)}>
              <BanIcon className="h-3.5 w-3.5 line-through" /> Débannir
            </Button>
          )}
          {(user.status === "suspended" || user.status === "muted" || user.status === "inactive") && (
            <Button size="sm" variant="outline" className="gap-1.5 text-green-600 border-green-200 hover:bg-green-50" onClick={() => onAction("reactivate", user.id)}>
              <RefreshCwIcon className="h-3.5 w-3.5" /> Réactiver
            </Button>
          )}
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => onAction("verify", user.id)}>
            <BadgeCheckIcon className="h-3.5 w-3.5" /> {user.verified ? "Retirer badge" : "Vérifier"}
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => onAction("reset-password", user.id)}>
            <KeyIcon className="h-3.5 w-3.5" /> Reset mot de passe
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5 text-violet-600 border-violet-200 hover:bg-violet-50" onClick={() => { toast.info("Mode impersonation", { description: `Tu serais maintenant connecté en tant que ${user.name}. Cette fonctionnalité sera branchée prochainement.` }); }}>
            <EyeIcon className="h-3.5 w-3.5" /> Impersonation
          </Button>
          {/* Pull the latest snapshot from the server — useful after a
              moderation action to confirm the DB matches the displayed state. */}
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 text-slate-600 border-slate-200 hover:bg-slate-50"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCwIcon className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Actualisation…" : "Rafraîchir"}
          </Button>
        </div>
      </div>

      {/* Detail Tabs */}
      <div className="border-b">
        <div className="flex gap-0 px-4">
          {(["profile", "activity", "sessions", "invoices"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setDetailTab(tab)}
              className={`relative px-4 py-3 text-sm font-medium transition-colors ${
                detailTab === tab ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {{ profile: "Profil", activity: "Activité", sessions: "Sessions", invoices: "Factures" }[tab]}
              {detailTab === tab && (
                <motion.div layoutId="detail-tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-5">
        {detailTab === "profile" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "ID", value: user.id, icon: UserIcon },
                { label: "Inscrit le", value: user.dateJoined, icon: CalendarIcon },
                { label: "Dernière connexion", value: user.lastLogin, icon: ClockIcon },
                { label: "Email", value: user.email, icon: MailIcon },
              ].map(item => (
                <div key={item.label} className="rounded-lg border p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <item.icon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground uppercase tracking-wider">{item.label}</span>
                  </div>
                  <p className="text-sm font-medium truncate">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {detailTab === "activity" && (
          <div className="space-y-1">
            {user.activityLog.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Aucune activité enregistrée</p>
            ) : (
              user.activityLog.map((log, i) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-start gap-3 rounded-lg p-3 hover:bg-muted/50 transition-colors"
                >
                  <div className={`mt-0.5 rounded-lg bg-muted p-2 ${log.color}`}>
                    <log.icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{log.action}</p>
                    <p className="text-xs text-muted-foreground">{log.detail}</p>
                  </div>
                  <span className="text-[11px] text-muted-foreground shrink-0">{log.date}</span>
                </motion.div>
              ))
            )}
          </div>
        )}

        {detailTab === "sessions" && (
          <div className="space-y-3">
            {user.sessions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Aucune session active</p>
            ) : (
              user.sessions.map((session) => (
                <div key={session.id} className={`rounded-lg border p-4 ${session.isCurrent ? "border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-900/10" : ""}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-muted p-2">
                        {session.device.includes("iPhone") || session.device.includes("Android") ? (
                          <SmartphoneIcon className="h-4 w-4 text-muted-foreground" />
                        ) : session.device.includes("iPad") ? (
                          <MonitorIcon className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <MonitorIcon className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{session.device}</p>
                          {session.isCurrent && <Badge variant="outline" className="text-[10px] bg-green-100 text-green-700 border-0">Session actuelle</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground">{session.browser} · {session.location}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <GlobeIcon className="h-3 w-3" /> {session.ip}
                          </span>
                          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <ClockIcon className="h-3 w-3" /> {session.lastActive}
                          </span>
                        </div>
                      </div>
                    </div>
                    {!session.isCurrent && (
                      <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-600 hover:bg-red-50 gap-1" onClick={() => toast.success("Session déconnectée", { description: "L'appareil a été déconnecté du compte." })}>
                        <LogOutIcon className="h-3.5 w-3.5" /> Déconnecter
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {detailTab === "invoices" && (
          <div className="space-y-2">
            {user.invoices.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Aucune facture</p>
            ) : (
              user.invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-muted p-2">
                      <FileTextIcon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{inv.id}</p>
                      <p className="text-xs text-muted-foreground">{inv.date} · {inv.plan}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold">{inv.amount}</span>
                    <Badge variant="outline" className={`border-0 text-[10px] ${
                      inv.status === "paid" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                      inv.status === "pending" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                      "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    }`}>
                      {inv.status === "paid" ? "Payé" : inv.status === "pending" ? "En attente" : "Échoué"}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type SortKey = "name" | "email" | "role" | "plan" | "dateJoined" | "lastLogin" | "status";
type SortDir = "asc" | "desc";

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [roles, setRoles] = useState<ApiRole[]>([]);
  const roleIndex = useMemo(() => {
    const m = new Map<number, string>();
    for (const r of roles) m.set(r.id, r.name);
    return m;
  }, [roles]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterPlan, setFilterPlan] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [showForm, setShowForm] = useState<false | "add" | "edit">(false);
  const [editingUser, setEditingUser] = useState<AdminUser | undefined>(undefined);
  const [reasonModal, setReasonModal] = useState<{ type: string; userId: string } | null>(null);
  const [generatedPasswordModal, setGeneratedPasswordModal] = useState<{ email: string; password: string } | null>(null);

  // ─── Trash view ──────────────────────────────────────────────────────
  // Active = working list shown by default. Archived = soft-deleted users
  // fetched on demand so we don't waste a request when the admin never
  // visits the trash.
  const [viewMode, setViewMode] = useState<"active" | "archived">("active");
  const [archivedUsers, setArchivedUsers] = useState<AdminUser[]>([]);
  const [archivedLoading, setArchivedLoading] = useState(false);
  const [archivedFetched, setArchivedFetched] = useState(false);
  /** Modal for "permanently delete" — hard-delete is irreversible so we
   *  always confirm via a dedicated dialog rather than window.confirm. */
  const [hardDeleteModal, setHardDeleteModal] = useState<AdminUser | null>(null);

  /** Soft-delete confirmation. Two modes:
   *   - { kind: "single", user }   → single-user delete from the active list
   *   - { kind: "bulk", count }    → bulk delete from the selection
   *  Either way, the action is reversible (corbeille), but we still show a
   *  proper modal for affordance + brand consistency. */
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<
    | { kind: "single"; user: AdminUser }
    | { kind: "bulk"; count: number }
    | null
  >(null);

  // Real API stats
  const { isAuthenticated } = useAuth();
  const [userStats, setUserStats] = useState<ApiUserStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [inactiveUsers, setInactiveUsers] = useState<ApiInactiveUser[]>([]);
  const [inactiveLoading, setInactiveLoading] = useState(true);
  const [regDayData, setRegDayData] = useState<ApiRegistrationDay[]>([]);
  const [regMonthData, setRegMonthData] = useState<ApiRegistrationMonth[]>([]);
  const [regView, setRegView] = useState<"day" | "month">("day");
  const [regLoading, setRegLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) return;
    // Fetch all stats + roles + users in parallel
    setStatsLoading(true);
    setInactiveLoading(true);
    setRegLoading(true);
    setUsersLoading(true);

    // Roles + users are coupled: we need roles first so we can map role_id → name.
    // Do the initial roles fetch, then users right after.
    const fetchUsersWithRoles = async () => {
      try {
        const rolesList = await listRoles({ limit: ADMIN_LIST_PAGE_SIZE, page: 1 });
        setRoles(rolesList);
        const index = new Map<number, string>();
        for (const r of rolesList) index.set(r.id, r.name);

        const page = await listUsers({ limit: ADMIN_LIST_PAGE_SIZE, page: 1 });
        setUsers(page.items.map(u => mapApiUserToAdminUser(u, index)));
      } catch (e) {
        const { title, description } = humanizeError("charger la liste des utilisateurs", e);
        toast.error(title, { description });
      } finally {
        setUsersLoading(false);
      }
    };

    Promise.all([
      getUserStats().then(s => setUserStats(s)).catch(() => null).finally(() => setStatsLoading(false)),
      listInactiveUsers({ days: INACTIVE_USER_THRESHOLD_DAYS, limit: WIDGET_LIST_PAGE_SIZE, page: 1 }).then(r => setInactiveUsers(r.items)).catch(() => null).finally(() => setInactiveLoading(false)),
      Promise.all([
        getRegistrationsByDay(30).then(r => setRegDayData(r.data)).catch(() => null),
        getRegistrationsByMonth(12).then(r => setRegMonthData(r.data)).catch(() => null),
      ]).finally(() => setRegLoading(false)),
      fetchUsersWithRoles(),
    ]);
  }, [isAuthenticated]);

  // Auto-open "Add user" modal when navigated from a dashboard quick action
  useAutoOpenAction(() => setShowForm("add"));

  // Lazy-load the trash the first time the admin opens it. Subsequent
  // visits re-use the cached list unless `archivedFetched` is reset.
  useEffect(() => {
    if (viewMode !== "archived" || archivedFetched || !isAuthenticated || roles.length === 0) return;
    setArchivedLoading(true);
    listDeletedUsers({ limit: ADMIN_LIST_PAGE_SIZE, page: 1 })
      .then(page => {
        setArchivedUsers(page.items.map(u => mapApiUserToAdminUser(u, roleIndex)));
        setArchivedFetched(true);
      })
      .catch(e => {
        const { title, description } = humanizeError("charger la corbeille", e);
        toast.error(title, { description });
      })
      .finally(() => setArchivedLoading(false));
  }, [viewMode, archivedFetched, isAuthenticated, roles, roleIndex]);

  // ─── Trash actions ───────────────────────────────────────────────────
  const handleRestoreUser = useCallback(async (userId: string) => {
    const numericId = parseInt(userId, 10);
    if (Number.isNaN(numericId)) return;
    const target = archivedUsers.find(u => u.id === userId);
    try {
      await restoreUser(numericId);
      // Move user from archived → active list (we'll refetch archived on
      // next view to be safe, but optimistic local update keeps the UI
      // snappy).
      setArchivedUsers(prev => prev.filter(u => u.id !== userId));
      setArchivedFetched(false); // force refetch next time
      invalidateUserDirectory();
      toast.success(`${target?.name ?? "Utilisateur"} restauré`, {
        description: "Il réapparaît dans la liste active et peut à nouveau se connecter.",
      });
    } catch (e) {
      const { title, description } = humanizeError("restaurer l'utilisateur", e);
      toast.error(title, { description });
    }
  }, [archivedUsers]);

  const handleHardDeleteRequest = useCallback((user: AdminUser) => {
    setHardDeleteModal(user);
  }, []);

  const confirmHardDelete = useCallback(async () => {
    if (!hardDeleteModal) return;
    const numericId = parseInt(hardDeleteModal.id, 10);
    if (Number.isNaN(numericId)) return;
    const name = hardDeleteModal.name;
    try {
      await hardDeleteUser(numericId);
      setArchivedUsers(prev => prev.filter(u => u.id !== hardDeleteModal.id));
      invalidateUserDirectory();
      setHardDeleteModal(null);
      toast.success("Utilisateur supprimé définitivement", {
        description: `${name} et ses données ont été retirés. Cette action est irréversible.`,
      });
    } catch (e) {
      const { title, description } = humanizeError("supprimer définitivement l'utilisateur", e);
      toast.error(title, { description });
    }
  }, [hardDeleteModal]);

  // Filtering & Sorting
  const filtered = useMemo(() => {
    let list = [...users];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(u =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q)
      );
    }
    if (filterStatus !== "all") list = list.filter(u => u.status === filterStatus);
    if (filterRole !== "all") list = list.filter(u => u.role === filterRole);
    if (filterPlan !== "all") list = list.filter(u => u.plan === filterPlan);

    list.sort((a, b) => {
      const aVal = a[sortKey] ?? "";
      const bVal = b[sortKey] ?? "";
      const cmp = String(aVal).localeCompare(String(bVal));
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [users, search, filterStatus, filterRole, filterPlan, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map(u => u.id)));
  };

  // ─── Moderation handler ───────────────────────────────────────────────
  // Each branch hits the dedicated backend endpoint, refreshes the user
  // in local state with the server response (so badges/banners reflect
  // the actual stored state), and surfaces a humanized toast.
  const handleAction = useCallback(async (action: string, userId: string, reason?: string) => {
    // Reason-required actions go through the modal first
    if (["suspend", "ban", "mute"].includes(action) && reason === undefined) {
      setReasonModal({ type: action, userId });
      return;
    }

    const numericId = parseInt(userId, 10);
    if (Number.isNaN(numericId)) return;

    /** Helper: patch ONE field on the local user, since the backend's
     *  moderation endpoints don't return a full ApiUser (they confirm
     *  with a `{reason, user_id}` envelope). We trust the action succeeded
     *  if the call didn't throw, and reflect the expected state locally. */
    const patchLocal = (patch: Partial<AdminUser>) => {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, ...patch } : u));
      setSelectedUser(prev => prev && prev.id === userId ? { ...prev, ...patch } : prev);
    };

    /** Refetch this user from the backend and replace the local copy with
     *  the authoritative server state. Used after moderation actions so
     *  the UI reflects exactly what the DB stores (no risk of optimistic
     *  patches diverging from reality). */
    const refreshFromBackend = async () => {
      try {
        const fresh = await getUser(numericId);
        const mapped = mapApiUserToAdminUser(fresh, roleIndex);
        setUsers(prev => prev.map(u => u.id === userId ? mapped : u));
        setSelectedUser(prev => prev && prev.id === userId ? mapped : prev);
      } catch {
        // Silent fail — the optimistic patch already gives the user
        // visible feedback, and we don't want a refresh failure to look
        // like the action failed.
      }
    };

    try {
      switch (action) {
        case "suspend": {
          await suspendUser(numericId, reason);
          patchLocal({ status: "suspended", suspendReason: reason });
          await refreshFromBackend();
          toast.success("Utilisateur suspendu", {
            description: "Il ne peut plus se connecter jusqu'à sa réactivation. L'action est enregistrée dans l'audit.",
          });
          break;
        }
        case "ban": {
          await banUser(numericId, reason);
          patchLocal({ status: "banned", banReason: reason });
          await refreshFromBackend();
          toast.success("Utilisateur banni", {
            description: "Toutes ses sessions actives ont été terminées. L'action est enregistrée dans l'audit.",
          });
          break;
        }
        case "mute": {
          await muteUser(numericId, reason);
          patchLocal({ status: "muted" });
          await refreshFromBackend();
          toast.success("Utilisateur muté", {
            description: "Il peut toujours lire mais ne peut plus publier ni commenter.",
          });
          break;
        }
        case "reactivate": {
          // "Inactif" is a UI-only status (backend says "active" but the
          // user has never logged in). Calling /reactivate on such a user
          // returns an error since there's nothing to reactivate. Catch
          // this case here and explain it to the admin instead.
          const target = users.find(u => u.id === userId);
          if (target?.status === "inactive") {
            toast.info("Ce compte est déjà actif", {
              description: "L'utilisateur n'a jamais connecté mais son compte est activé côté serveur — il n'y a rien à réactiver. Pour qu'il puisse se connecter, envoie-lui un nouveau mot de passe via le bouton \"Reset mot de passe\".",
              duration: 8000,
            });
            return;
          }
          await reactivateUser(numericId);
          patchLocal({ status: "active", suspendReason: undefined, banReason: undefined, muteUntil: undefined });
          await refreshFromBackend();
          toast.success("Utilisateur réactivé", {
            description: "Son statut repasse à \"actif\" et les compteurs de verrouillage sont remis à zéro.",
          });
          break;
        }
        case "unban": {
          // Dedicated /unban endpoint — preferred over /reactivate when
          // the user was specifically banned (preserves audit clarity).
          await unbanUser(numericId);
          patchLocal({ status: "active", banReason: undefined });
          await refreshFromBackend();
          toast.success("Utilisateur débanni", {
            description: "Il peut à nouveau se connecter. L'action est enregistrée dans l'audit comme un \"unban\" explicite.",
          });
          break;
        }
        case "verify": {
          // Real toggle: the dedicated /verify endpoint only knows how to
          // SET email_verified=true (admin override). To REMOVE the badge
          // we go through the generic PUT with `email_verified: false`.
          const target = users.find(u => u.id === userId);
          if (target?.verified) {
            await updateUser(numericId, { email_verified: false });
            patchLocal({ verified: false });
            await refreshFromBackend();
            toast.success("Badge de vérification retiré", {
              description: "Le compte n'est plus marqué comme vérifié.",
            });
          } else {
            await verifyUserEmail(numericId);
            patchLocal({ verified: true });
            await refreshFromBackend();
            toast.success("Email vérifié", {
              description: "Le badge de vérification est maintenant actif sur ce compte.",
            });
          }
          break;
        }
        case "reset-password": {
          const { password } = await resetUserPassword(numericId);
          // Backend invalidated the user's sessions — display the new
          // password to the admin so they can hand it over.
          const target = users.find(u => u.id === userId);
          setGeneratedPasswordModal({
            email: target?.email ?? "(email inconnu)",
            password,
          });
          break;
        }
        default:
          break;
      }
    } catch (e) {
      const labels: Record<string, string> = {
        suspend: "suspendre l'utilisateur",
        ban: "bannir l'utilisateur",
        mute: "muter l'utilisateur",
        reactivate: "réactiver l'utilisateur",
        unban: "débannir l'utilisateur",
        verify: "modifier la vérification",
        "reset-password": "réinitialiser le mot de passe",
      };
      const { title, description } = humanizeError(labels[action] ?? "effectuer cette action", e);
      toast.error(title, { description });
    }
  }, [users, roleIndex]);

  // ─── Bulk actions ─────────────────────────────────────────────────────
  // Each action fans out to N parallel API calls and reports a partial
  // outcome if some succeed and some fail. We refetch the affected users
  // from the server response so client state matches the DB exactly.
  const handleBulkAction = async (action: "activate" | "suspend" | "delete") => {
    if (selectedIds.size === 0) return;

    if (action === "delete") {
      // Open the modal — actual delete happens via `executeBulkDelete`.
      setDeleteConfirmModal({ kind: "bulk", count: selectedIds.size });
      return;
    }

    const ids = Array.from(selectedIds);
    if (action === "activate") {
      const results = await Promise.allSettled(ids.map(id => reactivateUser(parseInt(id, 10))));
      const okIds = new Set(
        results
          .map((r, i) => ({ r, id: ids[i] }))
          .filter(({ r }) => r.status === "fulfilled")
          .map(({ id }) => id),
      );
      const failed = results.length - okIds.size;
      setUsers(prev => prev.map(u => okIds.has(u.id)
        ? { ...u, status: "active" as const, suspendReason: undefined, banReason: undefined, muteUntil: undefined }
        : u));
      if (failed > 0) {
        toast.warning("Réactivation partielle", {
          description: `${okIds.size} réactivé(s), ${failed} échec(s).`,
        });
      } else {
        toast.success(`${okIds.size} utilisateur(s) réactivé(s)`, {
          description: "Leurs sessions peuvent reprendre dès leur prochaine connexion.",
        });
      }
    } else if (action === "suspend") {
      // Bulk suspend — same reason for all (action groupée)
      const reason = "Action groupée — modération";
      const results = await Promise.allSettled(ids.map(id => suspendUser(parseInt(id, 10), reason)));
      const okIds = new Set(
        results
          .map((r, i) => ({ r, id: ids[i] }))
          .filter(({ r }) => r.status === "fulfilled")
          .map(({ id }) => id),
      );
      const failed = results.length - okIds.size;
      setUsers(prev => prev.map(u => okIds.has(u.id)
        ? { ...u, status: "suspended" as const, suspendReason: reason }
        : u));
      if (failed > 0) {
        toast.warning("Suspension partielle", {
          description: `${okIds.size} suspendu(s), ${failed} échec(s).`,
        });
      } else {
        toast.success(`${okIds.size} utilisateur(s) suspendu(s)`, {
          description: "Toutes les sessions actives ont été terminées.",
        });
      }
    }
    setSelectedIds(new Set());
  };

  /** Manual refresh — fetch one user from the backend and replace the
   *  local copy. Used by the "↻" button in the drawer header so an admin
   *  can verify the displayed state matches the DB at any moment. */
  const handleRefreshUser = useCallback(async (userId: string) => {
    const numericId = parseInt(userId, 10);
    if (Number.isNaN(numericId)) return;
    try {
      const fresh = await getUser(numericId);
      const mapped = mapApiUserToAdminUser(fresh, roleIndex);
      setUsers(prev => prev.map(u => u.id === userId ? mapped : u));
      setSelectedUser(prev => prev && prev.id === userId ? mapped : prev);
      toast.success("Profil rafraîchi", {
        description: "Les données affichées sont synchronisées avec le serveur.",
      });
    } catch (e) {
      const { title, description } = humanizeError("rafraîchir l'utilisateur", e);
      toast.error(title, { description });
    }
  }, [roleIndex]);

  /** Run after the bulk-delete modal is confirmed. Same fan-out pattern as
   *  the other bulk actions: parallel calls + partial-success reporting. */
  const executeBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    const results = await Promise.allSettled(ids.map(id => deleteUser(parseInt(id, 10))));
    const ok = results.filter(r => r.status === "fulfilled").length;
    const failed = results.length - ok;
    setUsers(prev => prev.filter(u => !selectedIds.has(u.id)));
    if (ok > 0) invalidateUserDirectory();
    setDeleteConfirmModal(null);
    setSelectedIds(new Set());
    if (failed > 0) {
      toast.warning("Suppression partielle", {
        description: `${ok} utilisateur(s) supprimé(s), ${failed} n'a/ont pas pu l'être. Vérifie la liste et réessaie.`,
      });
    } else {
      toast.success(`${ok} utilisateur(s) supprimé(s)`, {
        description: "Retrouve-les dans la corbeille si tu veux les restaurer.",
      });
    }
  };

  /** Map a UI role enum ("admin" / "user" / …) back to a backend role_id,
   *  falling back to the first "user"-ish role when the exact name is missing. */
  const uiRoleToRoleId = useCallback((ui: UserRole): number | null => {
    const byName = roles.find(r => r.name.toLowerCase() === ui.toLowerCase());
    if (byName) return byName.id;
    const fallback = roles.find(r => r.name.toLowerCase() === "user") ?? roles[0];
    return fallback?.id ?? null;
  }, [roles]);

  const handleSaveUser = async (data: UserFormData) => {
    const roleId = uiRoleToRoleId(data.role);
    if (roleId === null) {
      toast.error("Rôle introuvable", {
        description: "La liste des rôles n'a pas fini de charger. Attends une seconde et réessaie.",
      });
      return;
    }

    if (editingUser) {
      const { first_name, last_name } = splitName(data.name);
      // Build a diff — only send fields that actually changed so we don't
      // trigger unintended updates or FK checks when the admin is just
      // tweaking one field.
      const payload: UpdateUserPayload = {};
      if (data.email !== editingUser.email) payload.email = data.email;
      if (data.status !== editingUser.status) payload.status = data.status;
      if (roleId !== undefined && roleId !== null) {
        const currentRoleId = roles.find(r => r.name.toLowerCase() === editingUser.role.toLowerCase())?.id;
        if (roleId !== currentRoleId) payload.role_id = roleId;
      }
      if (data.name.trim() !== editingUser.name) {
        payload.first_name = first_name;
        payload.last_name = last_name;
      }

      if (Object.keys(payload).length === 0) {
        toast.info("Aucun changement à enregistrer", {
          description: "Tu n'as modifié aucun champ, il n'y a rien à sauvegarder.",
        });
        setShowForm(false);
        setEditingUser(undefined);
        return;
      }

      try {
        const updated = await updateUser(parseInt(editingUser.id, 10), payload);
        const mapped = mapApiUserToAdminUser(updated, roleIndex);
        setUsers(prev => prev.map(u => u.id === editingUser.id ? mapped : u));
        setSelectedUser(prev => prev && prev.id === editingUser.id ? mapped : prev);
        invalidateUserDirectory();
        toast.success("Utilisateur modifié", {
          description: `Les changements sur ${mapped.name} ont été enregistrés.`,
        });
      } catch (e) {
        const { title, description } = humanizeError("modifier l'utilisateur", e);
        toast.error(title, { description });
        return;
      }
    } else {
      const { first_name, last_name } = splitName(data.name);
      const payload: CreateUserPayload = {
        email: data.email,
        role_id: roleId,
        first_name,
        last_name,
      };
      try {
        const result = await createUser(payload);
        const mapped = mapApiUserToAdminUser(result.user, roleIndex);
        setUsers(prev => [mapped, ...prev]);
        invalidateUserDirectory();
        if (result.generated_password) {
          // Show password modal — the password is displayed ONCE by the
          // backend and cannot be recovered afterward.
          setGeneratedPasswordModal({ email: result.user.email, password: result.generated_password });
        } else {
          toast.success("Utilisateur créé", {
            description: `${mapped.name} a été ajouté. Un email de bienvenue a été envoyé.`,
          });
        }
      } catch (e) {
        const { title, description } = humanizeError("créer l'utilisateur", e);
        toast.error(title, { description });
        return;
      }
    }
    setShowForm(false);
    setEditingUser(undefined);
  };

  /** Open the confirmation modal — actual deletion happens in
   *  `executeSingleDelete` after the user clicks "Supprimer" in the modal. */
  const handleDeleteUser = (userId: string) => {
    const target = users.find(u => u.id === userId);
    if (!target) return;
    setDeleteConfirmModal({ kind: "single", user: target });
  };

  const executeSingleDelete = async (target: AdminUser) => {
    const numericId = parseInt(target.id, 10);
    if (Number.isNaN(numericId)) return;
    try {
      await deleteUser(numericId);
      setUsers(prev => prev.filter(u => u.id !== target.id));
      if (selectedUser?.id === target.id) setSelectedUser(null);
      invalidateUserDirectory();
      setDeleteConfirmModal(null);
      toast.success("Utilisateur supprimé", {
        description: `${target.name} a été déplacé vers la corbeille. Tu peux le restaurer à tout moment.`,
      });
    } catch (e) {
      const { title, description } = humanizeError("supprimer l'utilisateur", e);
      toast.error(title, { description });
    }
  };

  const handleExportCSV = () => {
    const sep = ";";
    const bom = "\uFEFF";
    const csv = bom + [
      ["ID", "Nom", "Email", "Role", "Plan", "Statut", "Inscrit le", "Derniere connexion"].join(sep),
      ...filtered.map(u => [u.id, u.name, u.email, roleConfig[u.role].label, planConfig[u.plan].label, statusConfig[u.status].label, u.dateJoined, u.lastLogin].join(sep))
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `utilisateurs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export CSV téléchargé", {
      description: `${filtered.length} utilisateur(s) exportés. Le fichier est dans tes téléchargements.`,
    });
  };

  const handleExportPDF = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const date = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

    doc.setFillColor(99, 102, 241);
    doc.rect(0, 0, pageW, 28, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Jaido - Utilisateurs", 14, 12);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Exporte le ${date} | ${filtered.length} utilisateur(s)`, 14, 20);
    const activeUsers = filtered.filter(u => u.status === "active").length;
    doc.text(`${activeUsers} actifs | ${filtered.length} total`, pageW - 14, 12, { align: "right" });

    const headers = ["ID", "Nom", "Email", "Role", "Plan", "Statut", "Inscrit le", "Derniere connexion"];
    const colWidths = [20, 30, 50, 22, 20, 20, 24, 30];
    const startX = 14;
    let y = 36;

    doc.setFillColor(245, 245, 250);
    doc.rect(startX - 2, y - 5, colWidths.reduce((a, b) => a + b, 0) + 4, 8, "F");
    doc.setTextColor(100, 100, 120);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    let x = startX;
    headers.forEach((h, i) => { doc.text(h, x, y); x += colWidths[i]; });

    y += 6;
    doc.setFont("helvetica", "normal");
    filtered.forEach((u, idx) => {
      if (idx % 2 === 0) { doc.setFillColor(250, 250, 252); doc.rect(startX - 2, y - 4, colWidths.reduce((a, b) => a + b, 0) + 4, 7, "F"); }

      const sc: Record<string, [number, number, number]> = { active: [16, 185, 129], suspended: [245, 158, 11], banned: [239, 68, 68], muted: [251, 146, 60], inactive: [148, 163, 184] };
      const c = sc[u.status] || [148, 163, 184];
      doc.setFillColor(c[0], c[1], c[2]);
      doc.circle(startX - 0.5, y - 1.5, 1, "F");

      doc.setTextColor(30, 30, 40);
      doc.setFontSize(7);
      x = startX;
      const row = [u.id, u.name, u.email, roleConfig[u.role].label, planConfig[u.plan].label, statusConfig[u.status].label, u.dateJoined, u.lastLogin];
      row.forEach((cell, i) => { doc.text(String(cell), x, y); x += colWidths[i]; });
      y += 7;
      if (y > doc.internal.pageSize.getHeight() - 20) { doc.addPage(); y = 20; }
    });

    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      const ph = doc.internal.pageSize.getHeight();
      doc.setDrawColor(230, 230, 235);
      doc.line(14, ph - 12, pageW - 14, ph - 12);
      doc.setTextColor(160, 160, 170);
      doc.setFontSize(7);
      doc.text("Jaido - Back Office Admin", 14, ph - 7);
      doc.text(`Page ${i}/${totalPages}`, pageW - 14, ph - 7, { align: "right" });
    }

    doc.save(`utilisateurs-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success("Export PDF téléchargé", {
      description: `${filtered.length} utilisateur(s) exportés. Le fichier est dans tes téléchargements.`,
    });
  };

  const SortHeader = ({ label, sortKeyName }: { label: string; sortKeyName: SortKey }) => (
    <th
      className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors select-none"
      onClick={() => toggleSort(sortKeyName)}
    >
      <div className="flex items-center gap-1">
        {label}
        {sortKey === sortKeyName ? (
          sortDir === "asc" ? <ChevronUpIcon className="h-3 w-3" /> : <ChevronDownIcon className="h-3 w-3" />
        ) : (
          <ArrowUpDownIcon className="h-3 w-3 opacity-30" />
        )}
      </div>
    </th>
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2.5">
            <UsersIcon className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Gestion des Utilisateurs</h1>
            <p className="text-sm text-muted-foreground">Gérez les comptes, rôles, statuts et activités de vos utilisateurs</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExportCSV}>
            <DownloadIcon className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExportPDF}>
            <DownloadIcon className="h-4 w-4" /> PDF
          </Button>
          <Button size="sm" className="gap-1.5" onClick={() => { setEditingUser(undefined); setShowForm("add"); }}>
            <PlusIcon className="h-4 w-4" /> Ajouter un utilisateur
          </Button>
        </div>
      </motion.div>

      {/* KPIs (real API: /admin/stats/users) */}
      <KpiCards stats={userStats} loading={statsLoading} />

      {/* Registrations chart + Inactive users */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RegistrationsChart
            dayData={regDayData}
            monthData={regMonthData}
            view={regView}
            onViewChange={setRegView}
            loading={regLoading}
          />
        </div>
        <InactiveUsersPanel users={inactiveUsers} loading={inactiveLoading} />
      </div>

      {/* Registrations breakdown — exact counters per period, complements
          the curve chart above with discrete numbers. Same endpoint as the
          KPIs (no extra API call). */}
      <RegistrationsBreakdownCard stats={userStats} loading={statsLoading} />

      {/* Security indicators — locked accounts / failed-login attempts /
          2FA adoption rate. Same source endpoint, no extra cost. */}
      <SecurityCard stats={userStats} loading={statsLoading} />

      {/* Filters & Search */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher par nom, email ou ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <XIcon className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[140px] h-9 text-sm">
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  {Object.entries(statusConfig).map(([key, cfg]) => (
                    <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterRole} onValueChange={setFilterRole}>
                <SelectTrigger className="w-[140px] h-9 text-sm">
                  <SelectValue placeholder="Rôle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les rôles</SelectItem>
                  {Object.entries(roleConfig).map(([key, cfg]) => (
                    <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterPlan} onValueChange={setFilterPlan}>
                <SelectTrigger className="w-[140px] h-9 text-sm">
                  <SelectValue placeholder="Plan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les plans</SelectItem>
                  {Object.entries(planConfig).map(([key, cfg]) => (
                    <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className="text-xs text-muted-foreground ml-1">{filtered.length} résultat(s)</span>
            </div>
          </div>

          {/* Bulk actions */}
          <AnimatePresence>
            {selectedIds.size > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                  <span className="text-sm font-medium">{selectedIds.size} sélectionné(s)</span>
                  <Button size="sm" variant="outline" className="gap-1 text-green-600" onClick={() => handleBulkAction("activate")}>
                    <CheckIcon className="h-3.5 w-3.5" /> Activer
                  </Button>
                  <Button size="sm" variant="outline" className="gap-1 text-amber-600" onClick={() => handleBulkAction("suspend")}>
                    <AlertTriangleIcon className="h-3.5 w-3.5" /> Suspendre
                  </Button>
                  <Button size="sm" variant="outline" className="gap-1 text-red-600" onClick={() => handleBulkAction("delete")}>
                    <Trash2Icon className="h-3.5 w-3.5" /> Supprimer
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* View mode toggle (Active / Trash) */}
      <div className="inline-flex rounded-lg border bg-muted/30 p-0.5 self-start">
        {([
          { key: "active" as const, label: "Actifs", count: users.length, icon: UsersIcon },
          { key: "archived" as const, label: "Corbeille", count: archivedFetched ? archivedUsers.length : "?", icon: Trash2Icon },
        ]).map(opt => (
          <button
            key={opt.key}
            onClick={() => setViewMode(opt.key)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              viewMode === opt.key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <opt.icon className="h-3.5 w-3.5" />
            {opt.label}
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
              viewMode === opt.key ? "bg-muted text-foreground" : "bg-muted/60 text-muted-foreground"
            }`}>
              {opt.count}
            </span>
          </button>
        ))}
      </div>

      {/* ─── Active users table (default view) ─────────────────────── */}
      {viewMode === "active" && (
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.size === filtered.length}
                    onChange={toggleSelectAll}
                    className="rounded border-muted-foreground/30"
                  />
                </th>
                <SortHeader label="Utilisateur" sortKeyName="name" />
                <SortHeader label="Rôle" sortKeyName="role" />
                <SortHeader label="Plan" sortKeyName="plan" />
                <SortHeader label="Statut" sortKeyName="status" />
                <SortHeader label="Inscrit le" sortKeyName="dateJoined" />
                <SortHeader label="Dernière connexion" sortKeyName="lastLogin" />
                <th className="px-4 py-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user, i) => {
                const status = statusConfig[user.status];
                const role = roleConfig[user.role];
                const plan = planConfig[user.plan];
                return (
                  <motion.tr
                    key={user.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer group"
                    onClick={() => setSelectedUser(user)}
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(user.id)}
                        onChange={() => toggleSelect(user.id)}
                        className="rounded border-muted-foreground/30"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <UserAvatar user={user} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-medium truncate">{user.name}</p>
                            {user.verified && <BadgeCheckIcon className="h-3.5 w-3.5 text-blue-500 fill-blue-500 shrink-0" />}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <role.icon className={`h-3.5 w-3.5 ${role.color}`} />
                        <span className="text-sm">{role.label}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={`${plan.bg} ${plan.color} border-0 text-[11px]`}>{plan.label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={`${status.bg} ${status.color} border-0 text-[11px]`}>
                        <span className={`mr-1.5 h-1.5 w-1.5 rounded-full inline-block ${status.dot}`} />
                        {status.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{user.dateJoined}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{user.lastLogin}</td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingUser(user); setShowForm("edit"); }}>
                          <PencilIcon className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600" onClick={() => handleDeleteUser(user.id)}>
                          <Trash2Icon className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {usersLoading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <RefreshCwIcon className="h-6 w-6 animate-spin text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">Chargement des utilisateurs…</p>
          </div>
        )}

        {!usersLoading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <SearchIcon className="h-10 w-10 text-muted-foreground/30 mb-3" />
            <p className="text-sm text-muted-foreground">Aucun utilisateur trouvé</p>
            <p className="text-xs text-muted-foreground mt-1">
              {users.length === 0 ? "Aucun utilisateur dans le système" : "Essayez de modifier vos filtres de recherche"}
            </p>
          </div>
        )}
      </Card>
      )}

      {/* ─── Archived users (trash) ─────────────────────────────────── */}
      {viewMode === "archived" && (
        <Card>
          <div className="border-b bg-muted/20 px-5 py-3">
            <div className="flex items-center gap-2">
              <Trash2Icon className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">Corbeille — utilisateurs archivés</h3>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Ces utilisateurs ont été supprimés mais leurs données sont conservées. Tu peux les restaurer à tout moment, ou les supprimer définitivement.
            </p>
          </div>

          {archivedLoading && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <RefreshCwIcon className="h-6 w-6 animate-spin text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">Chargement de la corbeille…</p>
            </div>
          )}

          {!archivedLoading && archivedUsers.length === 0 && archivedFetched && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <BadgeCheckIcon className="h-10 w-10 text-emerald-500/60 mb-3" />
              <p className="text-sm font-medium">Corbeille vide</p>
              <p className="text-xs text-muted-foreground mt-1">Aucun utilisateur archivé pour le moment.</p>
            </div>
          )}

          {!archivedLoading && archivedUsers.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Utilisateur</th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Rôle</th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Inscrit le</th>
                    <th className="px-4 py-3 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {archivedUsers.map((user, i) => {
                    const role = roleConfig[user.role];
                    return (
                      <motion.tr
                        key={user.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.03 }}
                        className="border-b last:border-0 opacity-70"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <UserAvatar user={user} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate italic">{user.name}</p>
                              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <role.icon className={`h-3.5 w-3.5 ${role.color}`} />
                            <span className="text-sm">{role.label}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{user.dateJoined}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1.5 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-900/50"
                              onClick={() => handleRestoreUser(user.id)}
                            >
                              <RefreshCwIcon className="h-3.5 w-3.5" /> Restaurer
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1.5 text-red-600 border-red-200 hover:bg-red-50 dark:border-red-900/50"
                              onClick={() => handleHardDeleteRequest(user)}
                            >
                              <Trash2Icon className="h-3.5 w-3.5" /> Définitif
                            </Button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Detail Panel */}
      <AnimatePresence>
        {selectedUser && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-30 bg-black/20"
              onClick={() => setSelectedUser(null)}
            />
            <UserDetailPanel
              user={users.find(u => u.id === selectedUser.id) || selectedUser}
              onClose={() => setSelectedUser(null)}
              onAction={handleAction}
              onRefresh={handleRefreshUser}
            />
          </>
        )}
      </AnimatePresence>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showForm && (
          <UserFormModal
            user={editingUser}
            onClose={() => { setShowForm(false); setEditingUser(undefined); }}
            onSave={handleSaveUser}
          />
        )}
      </AnimatePresence>

      {/* Generated Password Modal (shown after successful create when
          backend auto-generated the password) */}
      <AnimatePresence>
        {generatedPasswordModal && (
          <GeneratedPasswordModal
            email={generatedPasswordModal.email}
            password={generatedPasswordModal.password}
            onClose={() => setGeneratedPasswordModal(null)}
          />
        )}
      </AnimatePresence>

      {/* Reason Modal */}
      <AnimatePresence>
        {reasonModal && (
          <ReasonModal
            title={
              reasonModal.type === "suspend" ? "Suspendre l'utilisateur" :
              reasonModal.type === "ban" ? "Bannir l'utilisateur" :
              "Muter l'utilisateur"
            }
            description={
              reasonModal.type === "suspend" ? "Le compte sera désactivé temporairement." :
              reasonModal.type === "ban" ? "L'utilisateur ne pourra plus accéder à la plateforme." :
              "L'utilisateur ne pourra plus publier ni commenter pendant 30 jours."
            }
            actionLabel={
              reasonModal.type === "suspend" ? "Suspendre" :
              reasonModal.type === "ban" ? "Bannir" :
              "Muter"
            }
            onClose={() => setReasonModal(null)}
            onConfirm={(reason) => {
              handleAction(reasonModal.type, reasonModal.userId, reason);
              setReasonModal(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Soft delete (corbeille) confirmation — single or bulk */}
      <AnimatePresence>
        {deleteConfirmModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setDeleteConfirmModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-background border shadow-2xl"
            >
              <div className="p-5 border-b">
                <div className="flex items-center gap-2">
                  <div className="rounded-xl bg-amber-500/10 p-2 text-amber-600">
                    <Trash2Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">
                      {deleteConfirmModal.kind === "single" ? "Supprimer l'utilisateur ?" : "Supprimer plusieurs utilisateurs ?"}
                    </h3>
                    <p className="text-sm text-muted-foreground">Action réversible — corbeille</p>
                  </div>
                </div>
              </div>
              <div className="p-5 space-y-3">
                {deleteConfirmModal.kind === "single" ? (
                  <>
                    <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
                      <UserAvatar user={deleteConfirmModal.user} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{deleteConfirmModal.user.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{deleteConfirmModal.user.email}</p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Cet utilisateur sera déplacé vers la <strong>corbeille</strong>. Tu pourras le restaurer à tout moment ou le supprimer définitivement plus tard.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="rounded-lg border bg-muted/30 p-3 text-center">
                      <p className="text-2xl font-bold">{deleteConfirmModal.count}</p>
                      <p className="text-xs text-muted-foreground">utilisateur{deleteConfirmModal.count > 1 ? "s" : ""} sélectionné{deleteConfirmModal.count > 1 ? "s" : ""}</p>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Ces utilisateurs seront déplacés vers la <strong>corbeille</strong>. Tu pourras les restaurer un par un ou tous ensemble depuis la corbeille.
                    </p>
                  </>
                )}
              </div>
              <div className="flex justify-end gap-2 border-t p-5">
                <Button variant="outline" onClick={() => setDeleteConfirmModal(null)}>
                  Annuler
                </Button>
                <Button
                  className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5"
                  onClick={() => {
                    if (deleteConfirmModal.kind === "single") {
                      executeSingleDelete(deleteConfirmModal.user);
                    } else {
                      executeBulkDelete();
                    }
                  }}
                >
                  <Trash2Icon className="h-4 w-4" />
                  {deleteConfirmModal.kind === "single" ? "Déplacer vers la corbeille" : `Supprimer les ${deleteConfirmModal.count}`}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hard delete (irréversible) confirmation */}
      <AnimatePresence>
        {hardDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setHardDeleteModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-background border shadow-2xl"
            >
              <div className="p-5 border-b">
                <div className="flex items-center gap-2">
                  <div className="rounded-xl bg-red-500/10 p-2 text-red-600">
                    <AlertTriangleIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">Suppression définitive</h3>
                    <p className="text-sm text-muted-foreground">Cette action est irréversible.</p>
                  </div>
                </div>
              </div>
              <div className="p-5 space-y-3">
                <p className="text-sm">
                  Tu vas supprimer <strong>{hardDeleteModal.name}</strong> ({hardDeleteModal.email}) <strong>définitivement</strong>.
                </p>
                <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-xs text-red-700 dark:text-red-400 flex gap-2">
                  <AlertTriangleIcon className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Toutes ses données seront perdues</strong> : sessions, historique, contributions à la communauté. Aucun retour en arrière n'est possible.
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t p-5">
                <Button variant="outline" onClick={() => setHardDeleteModal(null)}>Annuler</Button>
                <Button variant="destructive" onClick={confirmHardDelete}>
                  Supprimer définitivement
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
