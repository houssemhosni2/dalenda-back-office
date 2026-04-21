"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useAutoOpenAction } from "@/lib/use-auto-open-action";
import { motion, AnimatePresence } from "motion/react";
import {
  UsersIcon,
  SearchIcon,
  PlusIcon,
  DownloadIcon,
  FilterIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  MoreHorizontalIcon,
  UserIcon,
  MailIcon,
  ShieldIcon,
  ShieldCheckIcon,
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
  ActivityIcon,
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
  HardDriveIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  UserPlusIcon,
  UserMinusIcon,
  FileTextIcon,
  SparklesIcon,
  WifiIcon,
  ZapIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

// ─── Mock Data ────────────────────────────────────────────────────────────────

const mockUsers: AdminUser[] = [
  {
    id: "USR-001", name: "Toby Belhome", email: "hello@tobybelhome.com", avatar: "", initials: "TB", color: "bg-violet-500",
    role: "super_admin", plan: "enterprise", status: "active", verified: true,
    dateJoined: "15/01/2025", lastLogin: "Aujourd'hui, 14h32", workspaces: 3, posts: 47, aiUsage: 2340, storageUsed: "4.2 Go",
    sessions: [
      { id: "s1", device: "Windows 11", browser: "Chrome 120", ip: "192.168.1.42", location: "Paris, FR", lastActive: "Maintenant", isCurrent: true },
      { id: "s2", device: "iPhone 15 Pro", browser: "Safari", ip: "10.0.0.12", location: "Paris, FR", lastActive: "Il y a 2h", isCurrent: false },
    ],
    activityLog: [
      { id: "a1", action: "Connexion", detail: "Connexion depuis Chrome/Windows", date: "Aujourd'hui, 14h32", icon: MonitorIcon, color: "text-green-500" },
      { id: "a2", action: "AI Chat", detail: "15 conversations cette semaine", date: "Aujourd'hui, 13h15", icon: SparklesIcon, color: "text-violet-500" },
      { id: "a3", action: "Upload", detail: "rapport-q4.pdf (2.3 Mo)", date: "Hier, 16h45", icon: HardDriveIcon, color: "text-blue-500" },
      { id: "a4", action: "Modification profil", detail: "Bio mise à jour", date: "Il y a 3 jours", icon: PencilIcon, color: "text-amber-500" },
    ],
    invoices: [
      { id: "INV-2024-012", date: "01/03/2026", amount: "99€", plan: "Enterprise", status: "paid" },
      { id: "INV-2024-011", date: "01/02/2026", amount: "99€", plan: "Enterprise", status: "paid" },
      { id: "INV-2024-010", date: "01/01/2026", amount: "99€", plan: "Enterprise", status: "paid" },
    ],
  },
  {
    id: "USR-002", name: "Sofia Martin", email: "sofia.martin@gmail.com", avatar: "", initials: "SM", color: "bg-rose-500",
    role: "admin", plan: "pro", status: "active", verified: true,
    dateJoined: "22/03/2025", lastLogin: "Aujourd'hui, 09h15", workspaces: 2, posts: 89, aiUsage: 1567, storageUsed: "2.8 Go",
    sessions: [
      { id: "s3", device: "macOS Sonoma", browser: "Safari 17", ip: "172.16.0.5", location: "Lyon, FR", lastActive: "Maintenant", isCurrent: true },
    ],
    activityLog: [
      { id: "a5", action: "Publication", detail: "Nouveau post dans la communauté React", date: "Aujourd'hui, 09h15", icon: FileTextIcon, color: "text-blue-500" },
      { id: "a6", action: "AI Image", detail: "3 images générées", date: "Hier, 17h00", icon: SparklesIcon, color: "text-violet-500" },
    ],
    invoices: [
      { id: "INV-2024-089", date: "01/03/2026", amount: "29€", plan: "Pro", status: "paid" },
      { id: "INV-2024-078", date: "01/02/2026", amount: "29€", plan: "Pro", status: "paid" },
    ],
  },
  {
    id: "USR-003", name: "Karim Benzaoui", email: "karim.benz@outlook.com", avatar: "", initials: "KB", color: "bg-emerald-500",
    role: "moderator", plan: "pro", status: "active", verified: false,
    dateJoined: "10/06/2025", lastLogin: "Hier, 21h30", workspaces: 1, posts: 34, aiUsage: 890, storageUsed: "1.2 Go",
    sessions: [
      { id: "s4", device: "Windows 10", browser: "Firefox 121", ip: "88.12.45.67", location: "Alger, DZ", lastActive: "Hier, 21h30", isCurrent: false },
    ],
    activityLog: [
      { id: "a7", action: "Modération", detail: "5 posts approuvés, 2 masqués", date: "Hier, 21h30", icon: ShieldIcon, color: "text-blue-500" },
      { id: "a8", action: "Commentaire", detail: "Répondu à 8 tickets support", date: "Il y a 2 jours", icon: ActivityIcon, color: "text-green-500" },
    ],
    invoices: [
      { id: "INV-2024-145", date: "01/03/2026", amount: "29€", plan: "Pro", status: "paid" },
    ],
  },
  {
    id: "USR-004", name: "Lisa Kowalski", email: "lisa.k@hotmail.com", avatar: "", initials: "LK", color: "bg-pink-500",
    role: "user", plan: "starter", status: "suspended", verified: false,
    dateJoined: "05/09/2025", lastLogin: "Il y a 5 jours", workspaces: 1, posts: 12, aiUsage: 234, storageUsed: "0.5 Go",
    suspendReason: "Spam répété dans la communauté",
    sessions: [],
    activityLog: [
      { id: "a9", action: "Suspension", detail: "Compte suspendu pour spam", date: "Il y a 5 jours", icon: AlertTriangleIcon, color: "text-amber-500" },
      { id: "a10", action: "Signalement", detail: "3 signalements de spam reçus", date: "Il y a 6 jours", icon: BanIcon, color: "text-red-500" },
    ],
    invoices: [
      { id: "INV-2024-201", date: "01/03/2026", amount: "9€", plan: "Starter", status: "pending" },
    ],
  },
  {
    id: "USR-005", name: "Hugo Petit", email: "hugo.petit@free.fr", avatar: "", initials: "HP", color: "bg-cyan-500",
    role: "user", plan: "free", status: "banned", verified: false,
    dateJoined: "20/11/2025", lastLogin: "Il y a 30 jours", workspaces: 0, posts: 3, aiUsage: 15, storageUsed: "0.1 Go",
    banReason: "Contenu offensant et harcèlement répété",
    sessions: [],
    activityLog: [
      { id: "a11", action: "Bannissement", detail: "Banni pour harcèlement", date: "Il y a 30 jours", icon: BanIcon, color: "text-red-500" },
    ],
    invoices: [],
  },
  {
    id: "USR-006", name: "Nadia Boukhris", email: "nadia.b@gmail.com", avatar: "", initials: "NB", color: "bg-teal-500",
    role: "user", plan: "pro", status: "muted", verified: true,
    dateJoined: "01/07/2025", lastLogin: "Aujourd'hui, 11h00", workspaces: 2, posts: 56, aiUsage: 1200, storageUsed: "3.1 Go",
    muteUntil: "25/04/2026",
    sessions: [
      { id: "s5", device: "macOS Ventura", browser: "Chrome 120", ip: "82.67.12.89", location: "Tunis, TN", lastActive: "Il y a 1h", isCurrent: false },
    ],
    activityLog: [
      { id: "a12", action: "Mute", detail: "Muté pour langage inapproprié (30 jours)", date: "Il y a 5 jours", icon: VolumeOffIcon, color: "text-orange-500" },
      { id: "a13", action: "AI Chat", detail: "45 conversations ce mois", date: "Aujourd'hui, 11h00", icon: SparklesIcon, color: "text-violet-500" },
    ],
    invoices: [
      { id: "INV-2024-167", date: "01/03/2026", amount: "29€", plan: "Pro", status: "paid" },
    ],
  },
  {
    id: "USR-007", name: "Mattias Renard", email: "mattias.r@proton.me", avatar: "", initials: "MR", color: "bg-indigo-500",
    role: "user", plan: "enterprise", status: "active", verified: true,
    dateJoined: "18/02/2025", lastLogin: "Aujourd'hui, 15h10", workspaces: 5, posts: 123, aiUsage: 4500, storageUsed: "8.7 Go",
    sessions: [
      { id: "s6", device: "Linux Ubuntu", browser: "Firefox 122", ip: "91.23.45.12", location: "Berlin, DE", lastActive: "Maintenant", isCurrent: true },
      { id: "s7", device: "Android 14", browser: "Chrome Mobile", ip: "91.23.45.13", location: "Berlin, DE", lastActive: "Il y a 30min", isCurrent: false },
      { id: "s8", device: "iPad Pro", browser: "Safari", ip: "91.23.45.14", location: "Berlin, DE", lastActive: "Hier", isCurrent: false },
    ],
    activityLog: [
      { id: "a14", action: "Automatisation", detail: "12 workflows actifs", date: "Aujourd'hui, 15h10", icon: ZapIcon, color: "text-amber-500" },
      { id: "a15", action: "AI Chat", detail: "8 conversations aujourd'hui", date: "Aujourd'hui, 14h00", icon: SparklesIcon, color: "text-violet-500" },
      { id: "a16", action: "Export", detail: "Export CSV de données", date: "Hier, 10h00", icon: DownloadIcon, color: "text-blue-500" },
    ],
    invoices: [
      { id: "INV-2024-055", date: "01/03/2026", amount: "99€", plan: "Enterprise", status: "paid" },
      { id: "INV-2024-044", date: "01/02/2026", amount: "99€", plan: "Enterprise", status: "paid" },
    ],
  },
  {
    id: "USR-008", name: "Amira Salah", email: "amira.s@yahoo.com", avatar: "", initials: "AS", color: "bg-amber-500",
    role: "user", plan: "starter", status: "inactive", verified: false,
    dateJoined: "30/12/2025", lastLogin: "Il y a 45 jours", workspaces: 1, posts: 2, aiUsage: 10, storageUsed: "0.05 Go",
    sessions: [],
    activityLog: [
      { id: "a17", action: "Inscription", detail: "Compte créé", date: "30/12/2025", icon: UserPlusIcon, color: "text-green-500" },
      { id: "a18", action: "Dernière connexion", detail: "Il y a 45 jours", date: "10/02/2026", icon: ClockIcon, color: "text-slate-500" },
    ],
    invoices: [
      { id: "INV-2024-298", date: "01/01/2026", amount: "9€", plan: "Starter", status: "failed" },
    ],
  },
];

// ─── KPI Cards ────────────────────────────────────────────────────────────────

function KpiCards({ users }: { users: AdminUser[] }) {
  const total = users.length;
  const active = users.filter(u => u.status === "active").length;
  const banned = users.filter(u => u.status === "banned" || u.status === "suspended").length;
  const newThisMonth = 3; // mock

  const kpis = [
    { label: "TOTAL UTILISATEURS", value: total.toLocaleString(), trend: "+12.5%", trendUp: true, icon: UsersIcon, color: "text-primary", sub: `${active} actifs` },
    { label: "NOUVEAUX CE MOIS", value: newThisMonth.toString(), trend: "+23%", trendUp: true, icon: UserPlusIcon, color: "text-green-500", sub: "vs mois dernier" },
    { label: "BANNIS / SUSPENDUS", value: banned.toString(), trend: "-2", trendUp: false, icon: BanIcon, color: "text-red-500", sub: `sur ${total} utilisateurs` },
    { label: "TAUX DE RÉTENTION", value: "94.2%", trend: "+1.8%", trendUp: true, icon: TrendingUpIcon, color: "text-violet-500", sub: "vs mois dernier" },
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
                <div className="space-y-1">
                  <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{kpi.label}</p>
                  <p className="text-2xl font-bold tracking-tight">{kpi.value}</p>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-medium ${kpi.trendUp ? "text-green-500" : "text-red-500"}`}>
                      {kpi.trendUp ? <TrendingUpIcon className="inline h-3 w-3" /> : <TrendingDownIcon className="inline h-3 w-3" />}
                      {" "}{kpi.trend}
                    </span>
                    <span className="text-xs text-muted-foreground">{kpi.sub}</span>
                  </div>
                </div>
                <div className={`rounded-xl p-2.5 bg-muted/50 ${kpi.color}`}>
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
              if (!form.name || !form.email) { toast.error("Veuillez remplir tous les champs"); return; }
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
              if (!reason.trim()) { toast.error("Veuillez indiquer une raison"); return; }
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
}: {
  user: AdminUser;
  onClose: () => void;
  onAction: (action: string, userId: string, reason?: string) => void;
}) {
  const [detailTab, setDetailTab] = useState<"profile" | "activity" | "sessions" | "invoices">("profile");
  const status = statusConfig[user.status];
  const role = roleConfig[user.role];
  const plan = planConfig[user.plan];

  return (
    <motion.div
      initial={{ opacity: 0, x: 400 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 400 }}
      transition={{ type: "spring", damping: 30, stiffness: 300 }}
      className="fixed inset-y-0 right-0 z-40 w-full max-w-xl border-l bg-background shadow-2xl overflow-y-auto"
    >
      {/* Header */}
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
          {(user.status === "suspended" || user.status === "banned" || user.status === "muted") && (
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
          <Button size="sm" variant="outline" className="gap-1.5 text-violet-600 border-violet-200 hover:bg-violet-50" onClick={() => { toast.info(`Impersonation: Connecté en tant que ${user.name}`); }}>
            <EyeIcon className="h-3.5 w-3.5" /> Impersonation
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
                      <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-600 hover:bg-red-50 gap-1" onClick={() => toast.success("Session déconnectée")}>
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
  const [users, setUsers] = useState<AdminUser[]>(mockUsers);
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

  // Auto-open "Add user" modal when navigated from a dashboard quick action
  useAutoOpenAction(() => setShowForm("add"));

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

  // Actions
  const handleAction = useCallback((action: string, userId: string, reason?: string) => {
    if (["suspend", "ban", "mute"].includes(action) && !reason) {
      setReasonModal({ type: action, userId });
      return;
    }

    setUsers(prev => prev.map(u => {
      if (u.id !== userId) return u;
      switch (action) {
        case "suspend": return { ...u, status: "suspended" as const, suspendReason: reason };
        case "ban": return { ...u, status: "banned" as const, banReason: reason };
        case "mute": return { ...u, status: "muted" as const, muteUntil: "25/04/2026" };
        case "reactivate": return { ...u, status: "active" as const, suspendReason: undefined, banReason: undefined, muteUntil: undefined };
        case "verify": return { ...u, verified: !u.verified };
        case "reset-password":
          toast.success(`Email de réinitialisation envoyé à ${u.email}`);
          return u;
        default: return u;
      }
    }));

    if (selectedUser?.id === userId) {
      setSelectedUser(prev => prev ? { ...prev, ...users.find(u => u.id === userId) } : null);
    }

    const labels: Record<string, string> = {
      suspend: "suspendu", ban: "banni", mute: "muté",
      reactivate: "réactivé", verify: "vérifié",
    };
    if (labels[action]) toast.success(`Utilisateur ${labels[action]} avec succès`);
  }, [selectedUser, users]);

  const handleBulkAction = (action: "activate" | "suspend" | "delete") => {
    if (selectedIds.size === 0) return;
    if (action === "delete") {
      setUsers(prev => prev.filter(u => !selectedIds.has(u.id)));
      toast.success(`${selectedIds.size} utilisateur(s) supprimé(s)`);
    } else if (action === "activate") {
      setUsers(prev => prev.map(u => selectedIds.has(u.id) ? { ...u, status: "active" as const } : u));
      toast.success(`${selectedIds.size} utilisateur(s) activé(s)`);
    } else if (action === "suspend") {
      setUsers(prev => prev.map(u => selectedIds.has(u.id) ? { ...u, status: "suspended" as const, suspendReason: "Action groupée" } : u));
      toast.success(`${selectedIds.size} utilisateur(s) suspendu(s)`);
    }
    setSelectedIds(new Set());
  };

  const handleSaveUser = (data: UserFormData) => {
    if (editingUser) {
      setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, name: data.name, email: data.email, role: data.role, plan: data.plan, status: data.status } : u));
      toast.success("Utilisateur modifié avec succès");
    } else {
      const newUser: AdminUser = {
        id: `USR-${String(users.length + 1).padStart(3, "0")}`,
        name: data.name,
        email: data.email,
        avatar: "",
        initials: data.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2),
        color: ["bg-violet-500", "bg-rose-500", "bg-emerald-500", "bg-cyan-500", "bg-pink-500"][Math.floor(Math.random() * 5)],
        role: data.role,
        plan: data.plan,
        status: data.status,
        verified: false,
        dateJoined: new Date().toLocaleDateString("fr-FR"),
        lastLogin: "Jamais",
        workspaces: 0,
        posts: 0,
        aiUsage: 0,
        storageUsed: "0 Go",
        sessions: [],
        activityLog: [{ id: `a-new-${Date.now()}`, action: "Inscription", detail: "Compte créé par l'admin", date: "Maintenant", icon: UserPlusIcon, color: "text-green-500" }],
        invoices: [],
      };
      setUsers(prev => [newUser, ...prev]);
      toast.success("Utilisateur créé avec succès");
    }
    setShowForm(false);
    setEditingUser(undefined);
  };

  const handleDeleteUser = (userId: string) => {
    setUsers(prev => prev.filter(u => u.id !== userId));
    setSelectedUser(null);
    toast.success("Utilisateur supprimé");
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
    toast.success("Export CSV telecharge");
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
    toast.success("Export PDF telecharge");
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

      {/* KPIs */}
      <KpiCards users={users} />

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

      {/* Users Table */}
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

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <SearchIcon className="h-10 w-10 text-muted-foreground/30 mb-3" />
            <p className="text-sm text-muted-foreground">Aucun utilisateur trouvé</p>
            <p className="text-xs text-muted-foreground mt-1">Essayez de modifier vos filtres de recherche</p>
          </div>
        )}
      </Card>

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
    </div>
  );
}
