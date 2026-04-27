"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { useAutoOpenAction } from "@/lib/use-auto-open-action";
import {
  type ApiRole,
  type ApiPermission,
  listRoles,
  getRole,
  createRole,
  updateRole,
  deleteRole,
  restoreRole,
  hardDeleteRole,
  listDeletedRoles,
  assignPermissions,
  listAllPermissions,
  createPermission,
  updatePermission,
  deletePermission,
  type CreatePermissionPayload,
  type UpdatePermissionPayload,
} from "@/lib/api/roles";
import {
  type ApiAuditLog,
  type AuditCategory,
  type AuditLogsQuery,
  type AuditLogsPage,
  listAuditLogs,
  listRoleAuditLogs,
  listPermissionAuditLogs,
  listUserAuditLogs,
  formatAuditAction,
  formatRelativeTime,
  formatDayBucket,
  categoryForAction,
  AUDIT_CATEGORIES,
} from "@/lib/api/audit";
import { humanizeError } from "@/lib/api/errors";
import {
  ADMIN_LIST_PAGE_SIZE,
  WIDGET_LIST_PAGE_SIZE,
  AUDIT_LOGS_PAGE_SIZE,
} from "@/lib/constants";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldCheckIcon,
  PlusIcon,
  SearchIcon,
  PencilIcon,
  Trash2Icon,
  XIcon,
  CheckIcon,
  UsersIcon,
  CopyIcon,
  ToggleLeftIcon,
  ToggleRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  EyeIcon,
  KeyIcon,
  LockIcon,
  CrownIcon,
  ShieldIcon,
  UserIcon,
  ZapIcon,
  LayoutDashboardIcon,
  MessageSquareIcon,
  ImageIcon,
  CreditCardIcon,
  FileTextIcon,
  SettingsIcon,
  BellIcon,
  GlobeIcon,
  AlertTriangleIcon,
  SparklesIcon,
  InfoIcon,
  BadgeCheckIcon,
  Loader2Icon,
  ListChecksIcon,
  MicIcon,
  CalendarIcon,
  MailIcon,
  StickyNoteIcon,
  FolderIcon,
  LifeBuoyIcon,
  ActivityIcon,
  BookOpenIcon,
  KanbanIcon,
  LightbulbIcon,
  WandSparklesIcon,
  BuildingIcon,
  TrashIcon,
  LogInIcon,
  TrendingUpIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

// ─── UI Types ─────────────────────────────────────────────────────────────────

interface ModuleConfig {
  id: string;        // API resource e.g. "users"
  label: string;
  icon: React.ElementType;
  color: string;
  iconColor: string;
  permissions: ApiPermission[]; // all permissions for this resource
}

interface Role {
  id: string;              // `api_${apiId}` for server roles
  apiId: number;
  name: string;
  slug: string;
  description: string;
  color: string;
  icon: React.ElementType;
  isSystem: boolean;
  isActive: boolean;
  usersCount: number;
  permissionIds: Set<number>;
  createdAt: string;
  updatedAt: string;
}

interface UserAssignment {
  id: string;
  name: string;
  email: string;
  initials: string;
  color: string;
  roles: string[];
  verified: boolean;
  lastLogin: string;
}

// ─── Module metadata (label/icon/color per resource) ──────────────────────────

const MODULE_META: Record<string, { label: string; icon: React.ElementType; color: string; iconColor: string; order: number }> = {
  dashboard: { label: "Tableau de bord", icon: LayoutDashboardIcon, color: "bg-blue-50 dark:bg-blue-900/20", iconColor: "text-blue-500", order: 1 },
  users: { label: "Utilisateurs", icon: UsersIcon, color: "bg-violet-50 dark:bg-violet-900/20", iconColor: "text-violet-500", order: 2 },
  roles: { label: "Rôles", icon: LockIcon, color: "bg-red-50 dark:bg-red-900/20", iconColor: "text-red-500", order: 3 },
  permissions: { label: "Permissions", icon: KeyIcon, color: "bg-red-50 dark:bg-red-900/20", iconColor: "text-rose-500", order: 4 },
  tenants: { label: "Tenants", icon: BuildingIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 5 },
  workspaces: { label: "Espaces de travail", icon: FolderIcon, color: "bg-amber-50 dark:bg-amber-900/20", iconColor: "text-amber-500", order: 6 },
  sessions: { label: "Sessions", icon: ActivityIcon, color: "bg-cyan-50 dark:bg-cyan-900/20", iconColor: "text-cyan-500", order: 7 },
  audit: { label: "Audit", icon: EyeIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 8 },
  profiles: { label: "Profils", icon: UserIcon, color: "bg-pink-50 dark:bg-pink-900/20", iconColor: "text-pink-500", order: 9 },
  "ai-chat": { label: "AI Chat", icon: SparklesIcon, color: "bg-purple-50 dark:bg-purple-900/20", iconColor: "text-purple-500", order: 10 },
  "ai-images": { label: "AI Images", icon: ImageIcon, color: "bg-pink-50 dark:bg-pink-900/20", iconColor: "text-pink-500", order: 11 },
  community: { label: "Communauté", icon: MessageSquareIcon, color: "bg-rose-50 dark:bg-rose-900/20", iconColor: "text-rose-500", order: 20 },
  ideabox: { label: "Boîte à idées", icon: LightbulbIcon, color: "bg-yellow-50 dark:bg-yellow-900/20", iconColor: "text-yellow-500", order: 21 },
  tasks: { label: "Tâches", icon: ListChecksIcon, color: "bg-emerald-50 dark:bg-emerald-900/20", iconColor: "text-emerald-500", order: 22 },
  kanban: { label: "Kanban", icon: KanbanIcon, color: "bg-teal-50 dark:bg-teal-900/20", iconColor: "text-teal-500", order: 23 },
  calendar: { label: "Calendrier", icon: CalendarIcon, color: "bg-indigo-50 dark:bg-indigo-900/20", iconColor: "text-indigo-500", order: 24 },
  email: { label: "Email", icon: MailIcon, color: "bg-blue-50 dark:bg-blue-900/20", iconColor: "text-blue-500", order: 25 },
  notes: { label: "Notes", icon: StickyNoteIcon, color: "bg-orange-50 dark:bg-orange-900/20", iconColor: "text-orange-500", order: 26 },
  "file-manager": { label: "Fichiers", icon: FolderIcon, color: "bg-amber-50 dark:bg-amber-900/20", iconColor: "text-amber-500", order: 27 },
  automation: { label: "Automatisations", icon: WandSparklesIcon, color: "bg-violet-50 dark:bg-violet-900/20", iconColor: "text-violet-500", order: 28 },
  "speech-to-text": { label: "Speech to Text", icon: MicIcon, color: "bg-fuchsia-50 dark:bg-fuchsia-900/20", iconColor: "text-fuchsia-500", order: 29 },
  notifications: { label: "Notifications", icon: BellIcon, color: "bg-yellow-50 dark:bg-yellow-900/20", iconColor: "text-yellow-500", order: 30 },
  support: { label: "Support", icon: LifeBuoyIcon, color: "bg-cyan-50 dark:bg-cyan-900/20", iconColor: "text-cyan-500", order: 31 },
  recommendations: { label: "Recommandations", icon: SparklesIcon, color: "bg-purple-50 dark:bg-purple-900/20", iconColor: "text-purple-500", order: 32 },
  "settings-account": { label: "Réglages · Compte", icon: SettingsIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 40 },
  "settings-members": { label: "Réglages · Membres", icon: UsersIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 41 },
  "settings-billing": { label: "Réglages · Facturation", icon: CreditCardIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-emerald-500", order: 42 },
  "settings-security": { label: "Réglages · Sécurité", icon: ShieldIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-red-500", order: 43 },
  "settings-permissions": { label: "Réglages · Permissions", icon: LockIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 44 },
  "settings-appearance": { label: "Réglages · Apparence", icon: SettingsIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 45 },
  "settings-notifications": { label: "Réglages · Notifications", icon: BellIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 46 },
  "settings-privacy": { label: "Réglages · Confidentialité", icon: LockIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 47 },
  "settings-export": { label: "Réglages · Export", icon: FileTextIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 48 },
  "settings-activity": { label: "Réglages · Activité", icon: ActivityIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 49 },
  "settings-connectivity": { label: "Réglages · Connectivité", icon: GlobeIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 50 },
  "settings-trash": { label: "Réglages · Corbeille", icon: TrashIcon, color: "bg-slate-50 dark:bg-slate-900/20", iconColor: "text-slate-500", order: 51 },
};

function getModuleMeta(resource: string): { label: string; icon: React.ElementType; color: string; iconColor: string; order: number } {
  return MODULE_META[resource] ?? {
    label: resource.replace(/-/g, " ").replace(/^\w/, c => c.toUpperCase()),
    icon: BookOpenIcon,
    color: "bg-slate-50 dark:bg-slate-900/20",
    iconColor: "text-slate-500",
    order: 99,
  };
}

// ─── Action metadata (label/color per API action) ─────────────────────────────

const ACTION_META: Record<string, { label: string; short: string; color: string }> = {
  read: { label: "Voir", short: "V", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  view: { label: "Afficher", short: "A", color: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400" },
  create: { label: "Créer", short: "C", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  update: { label: "Modifier", short: "M", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  edit: { label: "Éditer", short: "E", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  delete: { label: "Supprimer", short: "S", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  export: { label: "Exporter", short: "X", color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400" },
  import: { label: "Importer", short: "I", color: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400" },
  share: { label: "Partager", short: "P", color: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400" },
  participants: { label: "Participants", short: "@", color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400" },
  generate: { label: "Générer", short: "G", color: "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/30 dark:text-fuchsia-400" },
  "list-table": { label: "Table", short: "T", color: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
};

function getActionMeta(action: string): { label: string; short: string; color: string } {
  return ACTION_META[action] ?? {
    label: action,
    short: action.slice(0, 1).toUpperCase(),
    color: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };
}

// ─── Build module list from permissions ───────────────────────────────────────

function buildModules(permissions: ApiPermission[]): ModuleConfig[] {
  const grouped = new Map<string, ApiPermission[]>();
  permissions.forEach(p => {
    const arr = grouped.get(p.resource) ?? [];
    arr.push(p);
    grouped.set(p.resource, arr);
  });
  return Array.from(grouped.entries())
    .map(([resource, perms]) => {
      const meta = getModuleMeta(resource);
      return {
        id: resource,
        label: meta.label,
        icon: meta.icon,
        color: meta.color,
        iconColor: meta.iconColor,
        permissions: perms.sort((a, b) => a.action.localeCompare(b.action)),
      };
    })
    .sort((a, b) => getModuleMeta(a.id).order - getModuleMeta(b.id).order);
}

// ─── Map API role → UI role ───────────────────────────────────────────────────

const ROLE_ICONS = [CrownIcon, ShieldCheckIcon, ShieldIcon, UserIcon, ZapIcon, KeyIcon];
const ROLE_COLORS = [
  "bg-gradient-to-r from-amber-500 to-orange-500",
  "bg-gradient-to-r from-violet-500 to-purple-500",
  "bg-gradient-to-r from-blue-500 to-cyan-500",
  "bg-gradient-to-r from-emerald-500 to-teal-500",
  "bg-gradient-to-r from-pink-500 to-rose-500",
  "bg-gradient-to-r from-indigo-500 to-blue-500",
];

function mapApiRoleToRole(api: ApiRole, index: number, usersCount = 0): Role {
  const permIds = new Set<number>((api.permissions ?? []).map(p => p.id));
  return {
    id: `api_${api.id}`,
    apiId: api.id,
    name: api.name,
    slug: api.name.toLowerCase().replace(/\s+/g, "-"),
    description: api.description ?? "",
    color: ROLE_COLORS[index % ROLE_COLORS.length],
    icon: ROLE_ICONS[index % ROLE_ICONS.length],
    isSystem: api.is_system_role ?? false,
    isActive: !api.deleted_at,
    usersCount,
    permissionIds: permIds,
    createdAt: api.created_at ? new Date(api.created_at).toLocaleDateString("fr-FR") : "",
    updatedAt: api.updated_at ? new Date(api.updated_at).toLocaleDateString("fr-FR") : "",
  };
}

// ─── Mock users (no API yet) ──────────────────────────────────────────────────

const initialUsers: UserAssignment[] = [
  { id: "USR-001", name: "Toby Belhome", email: "hello@tobybelhome.com", initials: "TB", color: "bg-violet-500", roles: [], verified: true, lastLogin: "Aujourd'hui, 14h32" },
  { id: "USR-002", name: "Sofia Martin", email: "sofia.martin@gmail.com", initials: "SM", color: "bg-rose-500", roles: [], verified: true, lastLogin: "Aujourd'hui, 09h15" },
  { id: "USR-003", name: "Karim Benzaoui", email: "karim.benz@outlook.com", initials: "KB", color: "bg-emerald-500", roles: [], verified: false, lastLogin: "Hier, 21h30" },
  { id: "USR-004", name: "Lisa Kowalski", email: "lisa.k@hotmail.com", initials: "LK", color: "bg-pink-500", roles: [], verified: false, lastLogin: "Il y a 5 jours" },
  { id: "USR-005", name: "Nadia Boukhris", email: "nadia.b@gmail.com", initials: "NB", color: "bg-teal-500", roles: [], verified: true, lastLogin: "Aujourd'hui, 11h00" },
];

const tabs = [
  { id: "roles", label: "Rôles", icon: ShieldCheckIcon, badge: null as string | null },
  { id: "permissions", label: "Matrice", icon: KeyIcon, badge: null as string | null },
  { id: "assignment", label: "Assignation", icon: UsersIcon, badge: null as string | null },
  { id: "audit", label: "Audit", icon: EyeIcon, badge: null as string | null },
];

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCards({ roles, users, modulesCount, totalPermissions }: {
  roles: Role[];
  users: UserAssignment[];
  modulesCount: number;
  totalPermissions: number;
}) {
  const activeRoles = roles.filter(r => r.isActive).length;
  const totalAssigned = roles.reduce((acc, r) => acc + r.permissionIds.size, 0);
  const usersWithRoles = users.filter(u => u.roles.length > 0).length;

  const kpis = [
    { label: "RÔLES ACTIFS", value: activeRoles, sub: `${roles.length} au total`, icon: ShieldCheckIcon, iconColor: "text-violet-500", iconBg: "bg-violet-50 dark:bg-violet-900/20" },
    { label: "PERMISSIONS", value: totalPermissions, sub: `${modulesCount} modules`, icon: KeyIcon, iconColor: "text-blue-500", iconBg: "bg-blue-50 dark:bg-blue-900/20" },
    { label: "ASSIGNATIONS", value: totalAssigned, sub: "permissions attribuées", icon: BadgeCheckIcon, iconColor: "text-emerald-500", iconBg: "bg-emerald-50 dark:bg-emerald-900/20" },
    { label: "UTILISATEURS", value: usersWithRoles, sub: `sur ${users.length} utilisateurs`, icon: UsersIcon, iconColor: "text-amber-500", iconBg: "bg-amber-50 dark:bg-amber-900/20" },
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
          <Card className="border-border/50">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-muted-foreground">{kpi.label}</p>
                  <p className="mt-1 text-3xl font-bold tracking-tight">{kpi.value}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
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

// ─── Role Form Modal ──────────────────────────────────────────────────────────

function RoleFormModal({
  role,
  modules,
  onSave,
  onClose,
  saving,
}: {
  role?: Role;
  modules: ModuleConfig[];
  onSave: (data: { name: string; description: string; permissionIds: Set<number> }) => void;
  onClose: () => void;
  saving: boolean;
}) {
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [selected, setSelected] = useState<Set<number>>(new Set(role?.permissionIds ?? []));
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());

  const toggleModuleExpand = (moduleId: string) => {
    setExpandedModules(prev => {
      const next = new Set(prev);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  };

  const togglePermission = (permId: number) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(permId)) next.delete(permId);
      else next.add(permId);
      return next;
    });
  };

  const toggleAllModule = (mod: ModuleConfig) => {
    setSelected(prev => {
      const next = new Set(prev);
      const allSelected = mod.permissions.every(p => next.has(p.id));
      if (allSelected) {
        mod.permissions.forEach(p => next.delete(p.id));
      } else {
        mod.permissions.forEach(p => next.add(p.id));
      }
      return next;
    });
  };

  const handleSave = () => {
    if (!name.trim()) {
      toast.error("Nom manquant", {
        description: "Le nom du rôle est obligatoire. Exemple : \"Modérateur\", \"Support client\".",
      });
      return;
    }
    onSave({ name: name.trim(), description: description.trim(), permissionIds: selected });
  };

  const totalPerms = selected.size;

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
        onClick={e => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[85vh] overflow-hidden rounded-2xl border bg-background shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">{role ? "Modifier le rôle" : "Nouveau rôle"}</h2>
            <p className="text-sm text-muted-foreground">{totalPerms} permission(s) sélectionnée(s)</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} disabled={saving}>
            <XIcon className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Nom du rôle *</label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Content Manager" className="mt-1" disabled={saving} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Description</label>
              <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Décrivez ce rôle..." className="mt-1" disabled={saving} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-semibold tracking-wider text-muted-foreground">PERMISSIONS PAR MODULE</label>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-7"
                disabled={saving}
                onClick={() => {
                  if (selected.size > 0) {
                    setSelected(new Set());
                  } else {
                    const all = new Set<number>();
                    modules.forEach(m => m.permissions.forEach(p => all.add(p.id)));
                    setSelected(all);
                  }
                }}
              >
                {selected.size > 0 ? "Tout décocher" : "Tout cocher"}
              </Button>
            </div>

            <div className="space-y-1">
              {modules.map(mod => {
                const isExpanded = expandedModules.has(mod.id);
                const modSelectedCount = mod.permissions.filter(p => selected.has(p.id)).length;
                const allChecked = modSelectedCount === mod.permissions.length;
                const someChecked = modSelectedCount > 0 && !allChecked;

                return (
                  <div key={mod.id} className="rounded-lg border border-border/60 overflow-hidden">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleModuleExpand(mod.id)}
                      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") toggleModuleExpand(mod.id); }}
                      className="flex items-center w-full gap-3 px-3 py-2.5 hover:bg-muted/50 transition-colors text-left cursor-pointer"
                    >
                      {isExpanded ? <ChevronDownIcon className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronRightIcon className="h-3.5 w-3.5 text-muted-foreground" />}
                      <mod.icon className={`h-4 w-4 ${mod.iconColor}`} />
                      <span className="text-sm font-medium flex-1">{mod.label}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {modSelectedCount}/{mod.permissions.length}
                      </span>
                      <button
                        onClick={e => { e.stopPropagation(); toggleAllModule(mod); }}
                        className={`ml-2 h-5 w-9 rounded-full transition-colors ${allChecked ? "bg-primary" : someChecked ? "bg-primary/50" : "bg-muted"}`}
                      >
                        <div className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${allChecked || someChecked ? "translate-x-4" : "translate-x-0.5"}`} />
                      </button>
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="px-4 pb-3 pt-1 flex flex-wrap gap-2">
                            {mod.permissions.map(p => {
                              const active = selected.has(p.id);
                              const meta = getActionMeta(p.action);
                              return (
                                <button
                                  key={p.id}
                                  onClick={() => togglePermission(p.id)}
                                  title={p.description}
                                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                                    active
                                      ? `${meta.color} border-transparent`
                                      : "border-border text-muted-foreground hover:border-primary/30"
                                  }`}
                                >
                                  {active ? <CheckIcon className="h-3 w-3" /> : <PlusIcon className="h-3 w-3" />}
                                  {meta.label}
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t px-6 py-4">
          <Button variant="outline" onClick={onClose} disabled={saving}>Annuler</Button>
          <Button onClick={handleSave} className="gap-2" disabled={saving}>
            {saving ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <CheckIcon className="h-4 w-4" />}
            {role ? "Enregistrer" : "Créer le rôle"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Tab 1: Roles List ────────────────────────────────────────────────────────

function RolesTab({
  roles,
  deletedRoles,
  users,
  viewMode,
  onViewModeChange,
  onEdit,
  onToggle,
  onDuplicate,
  onCreate,
  onHardDelete,
}: {
  roles: Role[];
  deletedRoles: Role[];
  users: UserAssignment[];
  viewMode: "active" | "archived";
  onViewModeChange: (mode: "active" | "archived") => void;
  onEdit: (role: Role) => void;
  onToggle: (id: string) => void;
  onDuplicate: (id: string) => void;
  onCreate: () => void;
  onHardDelete: (role: Role) => void;
}) {
  const [search, setSearch] = useState("");

  const currentList = viewMode === "archived" ? deletedRoles : roles;

  const filtered = useMemo(() => {
    if (!search) return currentList;
    const q = search.toLowerCase();
    return currentList.filter(r => r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q));
  }, [currentList, search]);

  return (
    <div className="space-y-4">
      {/* View mode tabs + search + action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Active/Archived pills */}
        <div className="inline-flex rounded-lg border bg-muted/30 p-0.5">
          <button
            onClick={() => onViewModeChange("active")}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              viewMode === "active"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ShieldCheckIcon className="h-3.5 w-3.5" />
            Actifs
            <Badge variant="outline" className={`text-[9px] h-4 px-1.5 ${viewMode === "active" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}`}>
              {roles.length}
            </Badge>
          </button>
          <button
            onClick={() => onViewModeChange("archived")}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              viewMode === "archived"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Trash2Icon className="h-3.5 w-3.5" />
            Archivés
            <Badge variant="outline" className={`text-[9px] h-4 px-1.5 ${viewMode === "archived" ? "bg-amber-500/10 text-amber-600 border-amber-500/20" : ""}`}>
              {deletedRoles.length}
            </Badge>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-1 sm:flex-initial">
          <div className="relative flex-1 sm:w-[280px]">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..." className="pl-9" />
          </div>
          {viewMode === "active" && (
            <Button onClick={onCreate} className="gap-2 shrink-0">
              <PlusIcon className="h-4 w-4" /> Nouveau rôle
            </Button>
          )}
        </div>
      </div>

      {/* Info banner when viewing archived */}
      {viewMode === "archived" && deletedRoles.length > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-50/50 dark:bg-amber-900/10 px-3 py-2">
          <InfoIcon className="h-4 w-4 text-amber-500 shrink-0" />
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Ces rôles sont archivés. Tu peux les <strong>restaurer</strong> (ils redeviennent actifs) ou les <strong>supprimer définitivement</strong> (irréversible).
          </p>
        </div>
      )}

      {/* Role cards grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((role, i) => {
          const roleUsers = users.filter(u => u.roles.includes(role.id));
          const isArchived = viewMode === "archived";

          return (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <Card className={`group relative overflow-hidden border-border/50 transition-all hover:shadow-lg hover:-translate-y-0.5 ${isArchived ? "opacity-80 border-dashed" : ""}`}>
                <div className={`h-1.5 ${role.color} ${isArchived ? "opacity-50" : ""}`} />

                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${role.color} text-white ${isArchived ? "opacity-70" : ""}`}>
                        <role.icon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className={`font-semibold ${isArchived ? "text-muted-foreground" : ""}`}>{role.name}</h3>
                          {role.isSystem && <Badge variant="outline" className="text-[10px] h-5">Système</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{role.slug}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {isArchived ? (
                        <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-[10px]">Archivé</Badge>
                      ) : (
                        <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-[10px]">Actif</Badge>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-muted-foreground line-clamp-2">{role.description || "Pas de description"}</p>

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div className="rounded-lg bg-muted/50 p-2 text-center">
                      <p className="text-lg font-bold">{roleUsers.length}</p>
                      <p className="text-[10px] text-muted-foreground">Utilisateurs</p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-2 text-center">
                      <p className="text-lg font-bold">{role.permissionIds.size}</p>
                      <p className="text-[10px] text-muted-foreground">Permissions</p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-2 text-center">
                      <p className="text-lg font-bold">#{role.apiId}</p>
                      <p className="text-[10px] text-muted-foreground">ID</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-1 border-t pt-3">
                    {isArchived ? (
                      <>
                        <Button
                          variant="default"
                          size="sm"
                          className="h-8 gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => onToggle(role.id)}
                        >
                          <ToggleLeftIcon className="h-3 w-3" /> Restaurer
                        </Button>
                        {!role.isSystem && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 gap-1.5 text-xs text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 ml-auto"
                            onClick={() => onHardDelete(role)}
                          >
                            <Trash2Icon className="h-3 w-3" /> Supprimer définitivement
                          </Button>
                        )}
                      </>
                    ) : (
                      <>
                        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => onEdit(role)}>
                          <PencilIcon className="h-3 w-3" /> Modifier
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => onDuplicate(role.id)}>
                          <CopyIcon className="h-3 w-3" /> Dupliquer
                        </Button>
                        {!role.isSystem && (
                          <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-amber-600 hover:text-amber-700 ml-auto" onClick={() => onToggle(role.id)}>
                            <ToggleRightIcon className="h-3 w-3" /> Archiver
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border-2 border-dashed py-16 text-center">
          {viewMode === "archived" ? (
            <>
              <Trash2Icon className="mx-auto h-10 w-10 text-muted-foreground/30" />
              <p className="mt-2 text-sm text-muted-foreground">
                {search ? "Aucun rôle archivé ne correspond à ta recherche" : "Aucun rôle archivé"}
              </p>
              {!search && (
                <p className="mt-1 text-[11px] text-muted-foreground/70">
                  Les rôles que tu archives apparaîtront ici
                </p>
              )}
            </>
          ) : (
            <>
              <ShieldCheckIcon className="mx-auto h-10 w-10 text-muted-foreground/30" />
              <p className="mt-2 text-sm text-muted-foreground">Aucun rôle trouvé</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Tab 2: Permissions Matrix ────────────────────────────────────────────────

// ─── Permission form modal (create/edit) ─────────────────────────────────────

function PermissionFormModal({
  permission,
  existingResources,
  onSave,
  onClose,
  saving,
}: {
  permission?: ApiPermission;
  existingResources: string[];
  onSave: (payload: CreatePermissionPayload | UpdatePermissionPayload) => void;
  onClose: () => void;
  saving: boolean;
}) {
  const isEdit = !!permission;
  const [resource, setResource] = useState(permission?.resource ?? "");
  const [action, setAction] = useState(permission?.action ?? "");
  const [description, setDescription] = useState(permission?.description ?? "");
  const [resourceMode, setResourceMode] = useState<"existing" | "new">(
    permission ? "existing" : existingResources.length > 0 ? "existing" : "new"
  );

  const handleSave = () => {
    const r = resource.trim().toLowerCase().replace(/\s+/g, "-");
    const a = action.trim().toLowerCase().replace(/\s+/g, "-");
    if (!r || !a) {
      toast.error("Champs obligatoires manquants", {
        description: "La ressource (ex. \"users\", \"posts\") et l'action (ex. \"read\", \"delete\") sont toutes les deux requises.",
      });
      return;
    }
    onSave({ resource: r, action: a, description: description.trim() || undefined });
  };

  const previewName = resource && action
    ? `${resource.toLowerCase().replace(/\s+/g, "-")}:${action.toLowerCase().replace(/\s+/g, "-")}`
    : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        transition={{ type: "spring", damping: 22 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border bg-background shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="relative overflow-hidden border-b">
          <div className="absolute inset-0 opacity-10 bg-gradient-to-br from-red-500 to-rose-600" />
          <div className="relative flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-md">
                <KeyIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold">{isEdit ? "Modifier la permission" : "Nouvelle permission"}</h2>
                <p className="text-xs text-muted-foreground">
                  {isEdit ? `ID #${permission.id} · ${permission.name}` : "Créer une nouvelle permission dans le système"}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} disabled={saving}>
              <XIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {/* Resource */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold tracking-wider text-muted-foreground">RESSOURCE *</label>
              {!isEdit && existingResources.length > 0 && (
                <div className="flex gap-1 text-[10px]">
                  <button
                    onClick={() => setResourceMode("existing")}
                    className={`rounded px-2 py-0.5 transition-colors ${resourceMode === "existing" ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70 text-muted-foreground"}`}
                  >
                    Existante
                  </button>
                  <button
                    onClick={() => setResourceMode("new")}
                    className={`rounded px-2 py-0.5 transition-colors ${resourceMode === "new" ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70 text-muted-foreground"}`}
                  >
                    Nouvelle
                  </button>
                </div>
              )}
            </div>
            {resourceMode === "existing" && !isEdit ? (
              <select
                value={resource}
                onChange={e => setResource(e.target.value)}
                disabled={saving}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
              >
                <option value="">— Choisir une ressource —</option>
                {existingResources.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            ) : (
              <Input
                value={resource}
                onChange={e => setResource(e.target.value)}
                placeholder="ex: documents, invoices, reports"
                disabled={saving}
              />
            )}
            <p className="mt-1 text-[10px] text-muted-foreground">Le nom technique de la ressource (minuscules, tirets autorisés)</p>
          </div>

          {/* Action */}
          <div>
            <label className="text-xs font-semibold tracking-wider text-muted-foreground">ACTION *</label>
            <Input
              value={action}
              onChange={e => setAction(e.target.value)}
              placeholder="ex: create, read, update, delete, export"
              className="mt-1.5"
              disabled={saving}
            />
            <p className="mt-1 text-[10px] text-muted-foreground">L'action autorisée (create, read, update, delete, export, import, share, view…)</p>
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-semibold tracking-wider text-muted-foreground">DESCRIPTION</label>
            <Input
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="ex: Créer de nouveaux documents"
              className="mt-1.5"
              disabled={saving}
            />
          </div>

          {/* Name preview */}
          {previewName && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Nom généré</p>
              <p className="mt-1 font-mono text-sm font-semibold text-primary">{previewName}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t px-6 py-4 bg-muted/20">
          <Button variant="outline" onClick={onClose} disabled={saving}>Annuler</Button>
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            {saving ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <CheckIcon className="h-4 w-4" />}
            {isEdit ? "Enregistrer" : "Créer la permission"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Hard Delete Role Confirmation Modal ─────────────────────────────────────

function HardDeleteRoleConfirmModal({
  role,
  onConfirm,
  onClose,
  deleting,
}: {
  role: Role;
  onConfirm: () => void;
  onClose: () => void;
  deleting: boolean;
}) {
  const [confirmText, setConfirmText] = useState("");
  const RoleIcon = role.icon;
  const canConfirm = confirmText === role.name;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        transition={{ type: "spring", damping: 22 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border bg-background shadow-2xl"
      >
        <div className="relative overflow-hidden border-b bg-red-500/5">
          <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-red-500/10 blur-2xl" />
          <div className="relative flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-md">
                <AlertTriangleIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold">Supprimer définitivement ?</h2>
                <p className="text-xs text-muted-foreground">Cette action est <strong>irréversible</strong>.</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} disabled={deleting}>
              <XIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {/* Role card */}
          <div className="rounded-lg border bg-muted/30 p-3 flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${role.color} text-white shrink-0`}>
              <RoleIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm">{role.name}</p>
              <p className="text-[11px] text-muted-foreground">ID #{role.apiId} · {role.permissionIds.size} permission(s)</p>
            </div>
          </div>

          {/* Warning */}
          <div className="rounded-lg border border-red-500/30 bg-red-50/50 dark:bg-red-900/10 p-3">
            <p className="flex items-center gap-2 text-xs font-semibold text-red-700 dark:text-red-400">
              <AlertTriangleIcon className="h-3.5 w-3.5" />
              Que va-t-il se passer ?
            </p>
            <ul className="mt-2 space-y-1 text-[11px] text-muted-foreground pl-5 list-disc">
              <li>Le rôle sera <strong>effacé définitivement</strong> de la base de données</li>
              <li>Plus aucune possibilité de le restaurer</li>
              <li>Les utilisateurs qui avaient ce rôle perdront ses permissions</li>
            </ul>
          </div>

          {/* Confirmation input */}
          <div>
            <label className="text-xs font-medium text-muted-foreground">
              Pour confirmer, tape le nom du rôle : <span className="font-mono font-semibold text-foreground">{role.name}</span>
            </label>
            <Input
              value={confirmText}
              onChange={e => setConfirmText(e.target.value)}
              placeholder={role.name}
              className="mt-1.5 font-mono"
              disabled={deleting}
              autoFocus
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t px-6 py-4 bg-muted/20">
          <Button variant="outline" onClick={onClose} disabled={deleting}>Annuler</Button>
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={deleting || !canConfirm}
            className="gap-2"
          >
            {deleting ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <Trash2Icon className="h-4 w-4" />}
            Supprimer définitivement
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Delete Permission Confirmation Modal ────────────────────────────────────

function DeletePermissionConfirmModal({
  permission,
  rolesUsing,
  onConfirm,
  onClose,
  deleting,
}: {
  permission: ApiPermission;
  rolesUsing: Role[];
  onConfirm: () => void;
  onClose: () => void;
  deleting: boolean;
}) {
  const count = rolesUsing.length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        transition={{ type: "spring", damping: 22 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border bg-background shadow-2xl"
      >
        {/* Header */}
        <div className="relative overflow-hidden border-b bg-red-500/5">
          <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-red-500/10 blur-2xl" />
          <div className="relative flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-md">
                <Trash2Icon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold">Supprimer cette permission ?</h2>
                <p className="text-xs text-muted-foreground">Cette action retirera aussi la permission des rôles qui l'utilisent.</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} disabled={deleting}>
              <XIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {/* Permission card */}
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="font-mono text-sm font-semibold">{permission.name}</p>
            {permission.description && (
              <p className="mt-1 text-xs text-muted-foreground">{permission.description}</p>
            )}
            <p className="mt-1 text-[10px] text-muted-foreground">
              ID #{permission.id} · resource: <span className="font-mono">{permission.resource}</span> · action: <span className="font-mono">{permission.action}</span>
            </p>
          </div>

          {/* Roles using it */}
          {count > 0 ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-50/50 dark:bg-amber-900/10 p-3">
              <p className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                <AlertTriangleIcon className="h-3.5 w-3.5" />
                Utilisée par {count} rôle{count > 1 ? "s" : ""}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Ces rôles perdront cette permission immédiatement :
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {rolesUsing.map((role) => {
                  const RoleIcon = role.icon;
                  return (
                    <span
                      key={role.id}
                      className="inline-flex items-center gap-1.5 rounded-full border bg-background px-2 py-0.5 text-[11px] font-medium"
                    >
                      <span className={`flex h-4 w-4 items-center justify-center rounded ${role.color} text-white`}>
                        <RoleIcon className="h-2.5 w-2.5" />
                      </span>
                      {role.name}
                      {role.isSystem && (
                        <Badge variant="outline" className="text-[9px] h-3.5 px-1">Système</Badge>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-900/10 p-3">
              <p className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckIcon className="h-3.5 w-3.5" />
                Aucun rôle n'utilise cette permission
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Suppression sans impact sur les rôles existants.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t px-6 py-4 bg-muted/20">
          <Button variant="outline" onClick={onClose} disabled={deleting}>Annuler</Button>
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={deleting}
            className="gap-2"
          >
            {deleting ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <Trash2Icon className="h-4 w-4" />}
            Supprimer définitivement
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Permissions Matrix (with CRUD) ───────────────────────────────────────────

function PermissionsMatrix({
  roles,
  modules,
  onCreatePermission,
  onEditPermission,
  onDeletePermission,
}: {
  roles: Role[];
  modules: ModuleConfig[];
  onCreatePermission: () => void;
  onEditPermission: (perm: ApiPermission) => void;
  onDeletePermission: (perm: ApiPermission) => void;
}) {
  const activeRoles = roles.filter(r => r.isActive);

  // Count how many roles use each permission (to display in tooltip / delete warning)
  const usageByPermId = useMemo(() => {
    const map = new Map<number, number>();
    roles.forEach(r => r.permissionIds.forEach(pid => map.set(pid, (map.get(pid) ?? 0) + 1)));
    return map;
  }, [roles]);

  return (
    <div className="space-y-4">
      {/* Header with actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <InfoIcon className="h-4 w-4 text-blue-500 shrink-0" />
          <p className="text-sm text-muted-foreground">
            Vue complète des permissions par rôle et module. Cliquez sur ⚙️ à côté d'un module pour gérer ses permissions.
          </p>
        </div>
        <Button onClick={onCreatePermission} size="sm" className="gap-1.5">
          <PlusIcon className="h-3.5 w-3.5" />
          Nouvelle permission
        </Button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(ACTION_META).map(([key, val]) => (
          <span key={key} className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold ${val.color}`}>
            {val.short} = {val.label}
          </span>
        ))}
      </div>

      <Card className="overflow-hidden border-border/50">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="sticky left-0 bg-muted/30 z-10 px-4 py-3 text-left font-semibold text-muted-foreground min-w-[240px]">Module</th>
                {activeRoles.map(role => (
                  <th key={role.id} className="px-3 py-3 text-center font-semibold min-w-[100px]">
                    <div className="flex flex-col items-center gap-1">
                      <div className={`h-7 w-7 rounded-lg ${role.color} flex items-center justify-center text-white`}>
                        <role.icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-[11px]">{role.name}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {modules.map((mod, idx) => {
                return (
                  <tr key={mod.id} className={`border-b transition-colors hover:bg-muted/30 ${idx % 2 === 0 ? "" : "bg-muted/10"}`}>
                    <td className="sticky left-0 bg-background z-10 px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <mod.icon className={`h-4 w-4 ${mod.iconColor}`} />
                        <span className="font-medium flex-1">{mod.label}</span>
                        <span className="text-[10px] text-muted-foreground">{mod.permissions.length}</span>
                        <Popover>
                          <PopoverTrigger asChild>
                            <button
                              className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted data-[state=open]:bg-primary/10 data-[state=open]:text-primary transition-colors"
                              title="Gérer les permissions de ce module"
                            >
                              <SettingsIcon className="h-3 w-3" />
                            </button>
                          </PopoverTrigger>
                          <PopoverContent align="start" side="right" sideOffset={8} className="w-[340px] p-0 overflow-hidden">
                            <div className="flex items-center justify-between border-b px-3 py-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <mod.icon className={`h-3.5 w-3.5 shrink-0 ${mod.iconColor}`} />
                                <p className="text-xs font-semibold truncate">{mod.label}</p>
                                <Badge variant="outline" className="text-[9px] h-4 shrink-0">{mod.permissions.length} perms</Badge>
                              </div>
                            </div>
                            <div className="max-h-[320px] overflow-y-auto p-2">
                              {mod.permissions.length === 0 ? (
                                <p className="py-6 text-center text-[11px] text-muted-foreground">Aucune permission</p>
                              ) : (
                                <div className="space-y-1">
                                  {mod.permissions.map(p => {
                                    const meta = getActionMeta(p.action);
                                    const usage = usageByPermId.get(p.id) ?? 0;
                                    return (
                                      <div key={p.id} className="group/p flex items-center gap-2 rounded-md p-1.5 hover:bg-muted/60">
                                        <span className={`inline-flex h-5 w-5 items-center justify-center rounded text-[9px] font-bold shrink-0 ${meta.color}`}>
                                          {meta.short}
                                        </span>
                                        <div className="flex-1 min-w-0">
                                          <p className="text-[11px] font-medium truncate font-mono">{p.name}</p>
                                          <p className="text-[10px] text-muted-foreground truncate">
                                            {p.description || "—"}
                                            {usage > 0 && <span className="ml-1 text-primary">· {usage} rôle{usage > 1 ? "s" : ""}</span>}
                                          </p>
                                        </div>
                                        <div className="flex items-center gap-0.5 opacity-0 group-hover/p:opacity-100 transition-opacity shrink-0">
                                          <button
                                            onClick={() => onEditPermission(p)}
                                            className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-primary/10 hover:text-primary"
                                            title="Modifier"
                                          >
                                            <PencilIcon className="h-3 w-3" />
                                          </button>
                                          <button
                                            onClick={() => onDeletePermission(p)}
                                            className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                            title="Supprimer"
                                          >
                                            <Trash2Icon className="h-3 w-3" />
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </td>
                    {activeRoles.map(role => (
                      <td key={role.id} className="px-3 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-0.5 flex-wrap">
                          {mod.permissions.map(p => {
                            const has = role.permissionIds.has(p.id);
                            const meta = getActionMeta(p.action);
                            return (
                              <span
                                key={p.id}
                                className={`inline-flex h-5 w-5 items-center justify-center rounded text-[9px] font-bold transition-all ${
                                  has ? meta.color : "bg-muted/50 text-muted-foreground/30"
                                }`}
                                title={`${p.name} — ${meta.label}${has ? " ✓" : " ✗"}`}
                              >
                                {meta.short}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Tab 3: Assignment (mock users) ───────────────────────────────────────────

function AssignmentTab({
  users,
  roles,
  onAssign,
  onRemoveRole,
}: {
  users: UserAssignment[];
  roles: Role[];
  onAssign: (userId: string, roleId: string) => void;
  onRemoveRole: (userId: string, roleId: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [assignModal, setAssignModal] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!search) return users;
    const q = search.toLowerCase();
    return users.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, search]);

  const activeRoles = roles.filter(r => r.isActive);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-50/50 dark:bg-amber-900/10 px-3 py-2">
        <AlertTriangleIcon className="h-4 w-4 text-amber-500 shrink-0" />
        <p className="text-xs text-amber-700 dark:text-amber-400">
          Les assignations utilisateur sont mockées — l'API user↔role n'est pas encore disponible.
        </p>
      </div>

      <div className="relative max-w-md">
        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un utilisateur..." className="pl-9" />
      </div>

      <div className="space-y-2">
        {filtered.map((user, i) => {
          const userRoles = roles.filter(r => user.roles.includes(r.id));
          return (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Card className="border-border/50">
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="relative">
                    <div className={`h-10 w-10 rounded-full ${user.color} flex items-center justify-center text-xs font-bold text-white`}>
                      {user.initials}
                    </div>
                    {user.verified && (
                      <div className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-background flex items-center justify-center">
                        <BadgeCheckIcon className="h-3.5 w-3.5 text-blue-500" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    {userRoles.map(role => (
                      <div key={role.id} className="group/badge flex items-center">
                        <Badge variant="outline" className="gap-1 text-[10px] h-6 pr-1">
                          <div className={`h-3 w-3 rounded ${role.color}`} />
                          {role.name}
                          <button
                            onClick={() => onRemoveRole(user.id, role.id)}
                            className="ml-0.5 h-4 w-4 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30 flex items-center justify-center opacity-0 group-hover/badge:opacity-100 transition-opacity"
                          >
                            <XIcon className="h-2.5 w-2.5 text-red-500" />
                          </button>
                        </Badge>
                      </div>
                    ))}
                    {userRoles.length === 0 && (
                      <span className="text-xs text-muted-foreground italic">Aucun rôle</span>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => setAssignModal(user.id)}
                    >
                      <PlusIcon className="h-3 w-3" />
                    </Button>
                  </div>

                  <span className="text-[10px] text-muted-foreground hidden sm:block w-28 text-right">{user.lastLogin}</span>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <AnimatePresence>
        {assignModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setAssignModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border bg-background p-6 shadow-2xl"
            >
              <h3 className="font-semibold mb-1">Assigner un rôle</h3>
              <p className="text-xs text-muted-foreground mb-4">
                {users.find(u => u.id === assignModal)?.name}
              </p>
              <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                {activeRoles.map(role => {
                  const user = users.find(u => u.id === assignModal)!;
                  const hasRole = user.roles.includes(role.id);
                  return (
                    <button
                      key={role.id}
                      disabled={hasRole}
                      onClick={() => { onAssign(assignModal, role.id); setAssignModal(null); }}
                      className={`w-full flex items-center gap-3 rounded-lg border p-3 text-left transition-all ${
                        hasRole ? "opacity-40 cursor-not-allowed border-primary/20 bg-primary/5" : "hover:border-primary/40 hover:bg-muted/50"
                      }`}
                    >
                      <div className={`h-8 w-8 rounded-lg ${role.color} flex items-center justify-center text-white`}>
                        <role.icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">{role.name}</p>
                        <p className="text-[10px] text-muted-foreground line-clamp-1">{role.description || "—"}</p>
                      </div>
                      {hasRole && <CheckIcon className="h-4 w-4 text-primary" />}
                    </button>
                  );
                })}
              </div>
              <Button variant="outline" className="w-full mt-4" onClick={() => setAssignModal(null)}>Fermer</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Tab 4: Audit Log (real API) ──────────────────────────────────────────────

/**
 * Visual theme per audit category (used for icons, borders, chips).
 * Color choice is semantic:
 *   - auth = blue (neutral/secure)
 *   - user = violet (personal data)
 *   - role = purple (governance)
 *   - permission = amber (sensitive access)
 *   - session = cyan (ephemeral)
 *   - password = red (very sensitive)
 */
const AUDIT_CATEGORY_THEME: Record<AuditCategory, {
  icon: React.ElementType;
  accent: string;       // solid bg for left bar
  iconBg: string;       // icon container bg
  iconColor: string;    // icon tint
  chipBg: string;       // chip bg
  chipText: string;     // chip text
}> = {
  auth: {
    icon: LogInIcon,
    accent: "bg-blue-500",
    iconBg: "bg-blue-500/10",
    iconColor: "text-blue-600 dark:text-blue-400",
    chipBg: "bg-blue-50 dark:bg-blue-900/20",
    chipText: "text-blue-700 dark:text-blue-300",
  },
  user: {
    icon: UserIcon,
    accent: "bg-violet-500",
    iconBg: "bg-violet-500/10",
    iconColor: "text-violet-600 dark:text-violet-400",
    chipBg: "bg-violet-50 dark:bg-violet-900/20",
    chipText: "text-violet-700 dark:text-violet-300",
  },
  role: {
    icon: ShieldCheckIcon,
    accent: "bg-purple-500",
    iconBg: "bg-purple-500/10",
    iconColor: "text-purple-600 dark:text-purple-400",
    chipBg: "bg-purple-50 dark:bg-purple-900/20",
    chipText: "text-purple-700 dark:text-purple-300",
  },
  permission: {
    icon: KeyIcon,
    accent: "bg-amber-500",
    iconBg: "bg-amber-500/10",
    iconColor: "text-amber-600 dark:text-amber-400",
    chipBg: "bg-amber-50 dark:bg-amber-900/20",
    chipText: "text-amber-700 dark:text-amber-300",
  },
  session: {
    icon: ActivityIcon,
    accent: "bg-cyan-500",
    iconBg: "bg-cyan-500/10",
    iconColor: "text-cyan-600 dark:text-cyan-400",
    chipBg: "bg-cyan-50 dark:bg-cyan-900/20",
    chipText: "text-cyan-700 dark:text-cyan-300",
  },
  password: {
    icon: LockIcon,
    accent: "bg-red-500",
    iconBg: "bg-red-500/10",
    iconColor: "text-red-600 dark:text-red-400",
    chipBg: "bg-red-50 dark:bg-red-900/20",
    chipText: "text-red-700 dark:text-red-300",
  },
  other: {
    icon: InfoIcon,
    accent: "bg-slate-400",
    iconBg: "bg-slate-500/10",
    iconColor: "text-slate-600 dark:text-slate-400",
    chipBg: "bg-slate-100 dark:bg-slate-800",
    chipText: "text-slate-700 dark:text-slate-300",
  },
};

function statusMeta(status: string): { label: string; dotColor: string; textColor: string } {
  if (status === "success") return { label: "Succès", dotColor: "bg-emerald-500", textColor: "text-emerald-600 dark:text-emerald-400" };
  if (status === "failure") return { label: "Échec", dotColor: "bg-red-500", textColor: "text-red-600 dark:text-red-400" };
  return { label: status, dotColor: "bg-slate-400", textColor: "text-slate-600 dark:text-slate-400" };
}

/** Hex colors per category for recharts (matching Tailwind 500 shades used in the theme). */
const CATEGORY_HEX: Record<AuditCategory, string> = {
  auth: "#3b82f6",       // blue-500
  user: "#8b5cf6",       // violet-500
  role: "#a855f7",       // purple-500
  permission: "#f59e0b", // amber-500
  session: "#06b6d4",    // cyan-500
  password: "#ef4444",   // red-500
  other: "#94a3b8",      // slate-400
};

// ─── Audit analytics chart ────────────────────────────────────────────────────

type AuditTimeRange = "day" | "week" | "month";

interface AuditChartBucket {
  timestamp: number;
  label: string;
  fullLabel: string;
  auth: number;
  user: number;
  role: number;
  permission: number;
  session: number;
  password: number;
  other: number;
  total: number;
  success: number;
  failure: number;
}

/**
 * Build a complete, zero-filled time series based on the selected range.
 * - day → 24 hourly buckets from 00:00 to 23:00 (current day)
 * - week → 7 daily buckets (last 7 days)
 * - month → 30 daily buckets (last 30 days)
 */
function buildChartBuckets(logs: ApiAuditLog[], range: AuditTimeRange): AuditChartBucket[] {
  const now = new Date();
  const buckets: AuditChartBucket[] = [];
  const empty = (): Pick<AuditChartBucket, "auth" | "user" | "role" | "permission" | "session" | "password" | "other"> => ({
    auth: 0, user: 0, role: 0, permission: 0, session: 0, password: 0, other: 0,
  });

  if (range === "day") {
    // 24 hourly buckets for today
    const start = new Date(now); start.setHours(0, 0, 0, 0);
    for (let h = 0; h < 24; h++) {
      const d = new Date(start); d.setHours(h);
      buckets.push({
        timestamp: d.getTime(),
        label: `${h.toString().padStart(2, "0")}h`,
        fullLabel: d.toLocaleString("fr-FR", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" }),
        ...empty(), total: 0, success: 0, failure: 0,
      });
    }
  } else {
    // 7 or 30 daily buckets
    const count = range === "week" ? 7 : 30;
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      buckets.push({
        timestamp: d.getTime(),
        label: range === "week"
          ? d.toLocaleDateString("fr-FR", { weekday: "short" }) + "\n" + d.getDate()
          : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
        fullLabel: d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
        ...empty(), total: 0, success: 0, failure: 0,
      });
    }
  }

  // Fill buckets from logs
  const bucketSize = range === "day" ? 3600000 : 86400000;
  const firstTs = buckets[0]?.timestamp ?? 0;
  const lastTs = (buckets[buckets.length - 1]?.timestamp ?? 0) + bucketSize;

  logs.forEach(log => {
    const t = new Date(log.created_at).getTime();
    if (t < firstTs || t >= lastTs) return;
    const idx = Math.floor((t - firstTs) / bucketSize);
    if (idx < 0 || idx >= buckets.length) return;
    const b = buckets[idx];
    const cat = categoryForAction(log.action);
    b[cat]++;
    b.total++;
    if (log.status === "success") b.success++;
    else if (log.status === "failure") b.failure++;
  });

  return buckets;
}

function AuditChart({
  logs,
  loading,
  timeRange,
  onTimeRangeChange,
}: {
  logs: ApiAuditLog[];
  loading: boolean;
  timeRange: AuditTimeRange;
  onTimeRangeChange: (r: AuditTimeRange) => void;
}) {
  const [visibleCategories, setVisibleCategories] = useState<Set<AuditCategory>>(
    new Set(Object.keys(AUDIT_CATEGORIES) as AuditCategory[]),
  );

  const chartData = useMemo(() => buildChartBuckets(logs, timeRange), [logs, timeRange]);

  const { totals, successCount, failureCount, uniqueUsers, topCategory, peakBucket, topUser, actionBreakdown } = useMemo(() => {
    const tot: Record<AuditCategory, number> = {
      auth: 0, user: 0, role: 0, permission: 0, session: 0, password: 0, other: 0,
    };
    let successC = 0;
    let failureC = 0;
    const users = new Map<number, number>();
    // Per-category action verb breakdown: cat → (verb → { count, success, failure })
    const breakdown = new Map<AuditCategory, Map<string, { count: number; success: number; failure: number }>>();

    logs.forEach(log => {
      const cat = categoryForAction(log.action);
      tot[cat]++;
      if (log.status === "success") successC++;
      else if (log.status === "failure") failureC++;
      if (log.user_id) users.set(log.user_id, (users.get(log.user_id) ?? 0) + 1);

      const verb = log.action.split(".").slice(1).join(".") || log.action;
      const catMap = breakdown.get(cat) ?? new Map();
      const entry = catMap.get(verb) ?? { count: 0, success: 0, failure: 0 };
      entry.count++;
      if (log.status === "success") entry.success++;
      else if (log.status === "failure") entry.failure++;
      catMap.set(verb, entry);
      breakdown.set(cat, catMap);
    });

    const topCat = (Object.entries(tot) as [AuditCategory, number][]).sort((a, b) => b[1] - a[1])[0] ?? (["other", 0] as [AuditCategory, number]);
    const peak = chartData.reduce<AuditChartBucket | null>(
      (max, b) => (!max || b.total > max.total ? b : max),
      null,
    );
    const tUser = Array.from(users.entries()).sort((a, b) => b[1] - a[1])[0] ?? null;

    return {
      totals: tot,
      successCount: successC,
      failureCount: failureC,
      uniqueUsers: users.size,
      topCategory: topCat,
      peakBucket: peak,
      topUser: tUser,
      actionBreakdown: breakdown,
    };
  }, [logs, chartData]);

  const total = logs.length;
  const successRate = total > 0 ? Math.round((successCount / total) * 100) : 0;
  const failureRate = total > 0 ? Math.round((failureCount / total) * 100) : 0;
  const topCatInfo = AUDIT_CATEGORY_THEME[topCategory[0]];

  const toggleCategory = (cat: AuditCategory) => {
    setVisibleCategories(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const visibleCategoryList = (Object.keys(AUDIT_CATEGORIES) as AuditCategory[]).filter(
    cat => visibleCategories.has(cat) && totals[cat] > 0,
  );

  const rangeLabel = timeRange === "day" ? "aujourd'hui" : timeRange === "week" ? "7 derniers jours" : "30 derniers jours";

  return (
    <Card className="relative overflow-hidden border-border/50">
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/5 blur-3xl" />
      <div className="pointer-events-none absolute -left-20 -bottom-20 h-56 w-56 rounded-full bg-violet-500/5 blur-3xl" />

      <CardContent className="relative p-5 space-y-4">
        {/* Header with time range selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md">
              <ActivityIcon className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Activité de l'audit</h3>
              <p className="text-[11px] text-muted-foreground">
                <strong>{total}</strong> événement{total > 1 ? "s" : ""} · {rangeLabel}
              </p>
            </div>
          </div>

          {/* Time range segmented control */}
          <div className="inline-flex rounded-lg border bg-muted/30 p-0.5">
            {([
              { key: "day" as const, label: "Aujourd'hui" },
              { key: "week" as const, label: "7 jours" },
              { key: "month" as const, label: "30 jours" },
            ]).map(opt => (
              <button
                key={opt.key}
                onClick={() => onTimeRangeChange(opt.key)}
                className={`inline-flex items-center rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  timeRange === opt.key
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* KPI cards row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <StatCard
            icon={<BadgeCheckIcon className="h-3.5 w-3.5" />}
            label="Taux de succès"
            value={`${successRate}%`}
            sub={`${successCount} sur ${total}`}
            color="emerald"
          />
          <StatCard
            icon={<AlertTriangleIcon className="h-3.5 w-3.5" />}
            label="Échecs"
            value={String(failureCount)}
            sub={total > 0 ? `${failureRate}% des events` : "—"}
            color="red"
          />
          <StatCard
            icon={<UsersIcon className="h-3.5 w-3.5" />}
            label="Utilisateurs actifs"
            value={String(uniqueUsers)}
            sub={topUser ? `Top : #${topUser[0]} (${topUser[1]})` : "—"}
            color="blue"
          />
          <StatCard
            icon={<topCatInfo.icon className="h-3.5 w-3.5" />}
            label="Catégorie la + active"
            value={AUDIT_CATEGORIES[topCategory[0]].short}
            sub={`${topCategory[1]} événements`}
            color={topCategory[0]}
          />
        </div>

        {/* Chart */}
        {loading && logs.length === 0 ? (
          <div className="h-[260px] flex items-center justify-center">
            <Loader2Icon className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : total === 0 ? (
          <div className="h-[260px] flex flex-col items-center justify-center text-muted-foreground">
            <ActivityIcon className="h-8 w-8 text-muted-foreground/30" />
            <p className="mt-2 text-xs">Aucune activité sur cette période</p>
            <p className="mt-0.5 text-[10px] text-muted-foreground/70">Essaie une plage plus longue</p>
          </div>
        ) : (
          <div className="h-[260px] -mx-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }} barCategoryGap={timeRange === "day" ? 2 : 6}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" strokeOpacity={0.08} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "currentColor", fillOpacity: 0.5 }}
                  axisLine={false}
                  tickLine={false}
                  interval={timeRange === "month" ? 3 : timeRange === "day" ? 2 : 0}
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
                    const data = payload[0].payload as AuditChartBucket;
                    const filtered = payload.filter(p => Number(p.value) > 0);
                    return (
                      <div className="rounded-lg border bg-background shadow-lg p-3 text-xs min-w-[200px]">
                        <p className="font-semibold mb-2 pb-2 border-b flex items-center justify-between gap-4">
                          <span>{data.fullLabel}</span>
                        </p>
                        <div className="flex items-center justify-between mb-2 text-[11px]">
                          <span className="text-muted-foreground">Total</span>
                          <span className="font-bold">{data.total} event{data.total > 1 ? "s" : ""}</span>
                        </div>
                        {data.total > 0 && (
                          <>
                            <div className="flex items-center justify-between mb-2 text-[11px]">
                              <span className="flex items-center gap-1.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                <span className="text-muted-foreground">Succès</span>
                              </span>
                              <span className="font-mono">
                                {data.success} <span className="text-muted-foreground">({Math.round((data.success / data.total) * 100)}%)</span>
                              </span>
                            </div>
                            {data.failure > 0 && (
                              <div className="flex items-center justify-between mb-2 text-[11px]">
                                <span className="flex items-center gap-1.5">
                                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                                  <span className="text-muted-foreground">Échecs</span>
                                </span>
                                <span className="font-mono text-red-600 dark:text-red-400">{data.failure}</span>
                              </div>
                            )}
                            {filtered.length > 0 && (
                              <div className="pt-2 mt-2 border-t space-y-1">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Par catégorie</p>
                                {filtered.sort((a, b) => Number(b.value) - Number(a.value)).map(p => {
                                  const cat = p.dataKey as AuditCategory;
                                  const pct = Math.round((Number(p.value) / data.total) * 100);
                                  return (
                                    <div key={cat} className="flex items-center gap-2">
                                      <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_HEX[cat] }} />
                                      <span className="flex-1">{AUDIT_CATEGORIES[cat].short}</span>
                                      <span className="font-mono font-semibold">{p.value}</span>
                                      <span className="font-mono text-muted-foreground text-[10px] w-8 text-right">{pct}%</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  }}
                />
                {visibleCategoryList.map((cat, i) => (
                  <Bar
                    key={cat}
                    dataKey={cat}
                    stackId="1"
                    fill={CATEGORY_HEX[cat]}
                    radius={i === visibleCategoryList.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                    isAnimationActive={true}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Insights row */}
        {total > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            {peakBucket && peakBucket.total > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-50/50 dark:bg-amber-900/10 p-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                  <TrendingUpIcon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Pic d'activité</p>
                  <p className="text-xs font-semibold truncate">{peakBucket.fullLabel}</p>
                  <p className="text-[10px] text-muted-foreground">{peakBucket.total} événement{peakBucket.total > 1 ? "s" : ""}</p>
                </div>
              </div>
            )}

            {topCategory[1] > 0 && (
              <div className={`flex items-start gap-2 rounded-lg border p-2.5 ${topCatInfo.chipBg.replace("/20", "/10")}`}>
                <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${topCatInfo.iconBg} shrink-0`}>
                  <topCatInfo.icon className={`h-3.5 w-3.5 ${topCatInfo.iconColor}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Dominante</p>
                  <p className="text-xs font-semibold truncate">{AUDIT_CATEGORIES[topCategory[0]].label}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {Math.round((topCategory[1] / total) * 100)}% des événements
                  </p>
                </div>
              </div>
            )}

            <div className={`flex items-start gap-2 rounded-lg border p-2.5 ${
              failureRate > 10
                ? "border-red-500/30 bg-red-50/50 dark:bg-red-900/10"
                : "border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-900/10"
            }`}>
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg shrink-0 ${
                failureRate > 10 ? "bg-red-500/10 text-red-600" : "bg-emerald-500/10 text-emerald-600"
              }`}>
                {failureRate > 10 ? <AlertTriangleIcon className="h-3.5 w-3.5" /> : <BadgeCheckIcon className="h-3.5 w-3.5" />}
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Santé système</p>
                <p className="text-xs font-semibold">
                  {failureRate > 10 ? "À surveiller" : failureRate > 0 ? "Normal" : "Excellent"}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {successRate}% de succès {failureCount > 0 && `· ${failureCount} échec${failureCount > 1 ? "s" : ""}`}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Category breakdown cards — always show the 3 core categories even if empty,
            plus any other category with events, sorted by count desc. */}
        {total > 0 && (() => {
          const CORE: AuditCategory[] = ["auth", "role", "permission"];
          const allCategories = (Object.keys(AUDIT_CATEGORIES) as AuditCategory[]);
          const shown = allCategories
            .filter(cat => totals[cat] > 0 || CORE.includes(cat))
            .sort((a, b) => totals[b] - totals[a]);

          // Expected action verbs for core categories (to display 0-count placeholders)
          const EXPECTED_VERBS: Record<AuditCategory, string[]> = {
            auth: ["login", "logout", "register"],
            role: ["created", "updated", "deleted", "hard_deleted", "restored"],
            permission: ["created", "updated", "deleted", "hard_deleted", "restored", "assigned"],
            user: [], session: [], password: [], other: [],
          };

          return (
            <div className="pt-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                <EyeIcon className="h-3 w-3" />
                Détail par catégorie
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {shown.map(cat => {
                  const theme = AUDIT_CATEGORY_THEME[cat];
                  const IconComp = theme.icon;
                  const count = totals[cat];
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;

                  // Build verb list: real events found + expected verbs with 0 count
                  const actualVerbs = new Map(actionBreakdown.get(cat) ?? []);
                  const allVerbs = new Set<string>([
                    ...Array.from(actualVerbs.keys()),
                    ...(EXPECTED_VERBS[cat] ?? []),
                  ]);
                  const verbs = Array.from(allVerbs).map(v => {
                    const data = actualVerbs.get(v) ?? { count: 0, success: 0, failure: 0 };
                    return [v, data] as const;
                  }).sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]));

                  const maxVerbCount = Math.max(...verbs.map(([, v]) => v.count), 1);
                  const isEmpty = count === 0;

                  return (
                    <div
                      key={cat}
                      className={`relative overflow-hidden rounded-lg border p-3 transition-all ${
                        isEmpty
                          ? "bg-muted/20 border-dashed"
                          : theme.chipBg.replace("/20", "/10")
                      }`}
                    >
                      {/* Left accent bar */}
                      <div className={`absolute top-0 left-0 h-full w-1 ${theme.accent} ${isEmpty ? "opacity-30" : ""}`} />

                      {/* Header */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${theme.iconBg} shrink-0 ${isEmpty ? "opacity-60" : ""}`}>
                            <IconComp className={`h-3.5 w-3.5 ${theme.iconColor}`} />
                          </div>
                          <div className="min-w-0">
                            <p className={`text-xs font-semibold truncate ${isEmpty ? "text-muted-foreground" : ""}`}>
                              {AUDIT_CATEGORIES[cat].label}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {isEmpty ? "Aucun événement" : `${count} événement${count > 1 ? "s" : ""} · ${pct}%`}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Weight bar */}
                      <div className="relative h-1 w-full rounded-full bg-muted/50 mb-3 overflow-hidden">
                        <div
                          className={`absolute top-0 left-0 h-full rounded-full ${theme.accent} transition-all`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {/* Action verbs list */}
                      {verbs.length === 0 ? (
                        <p className="text-[10px] text-muted-foreground italic text-center py-2">
                          Pas d'action enregistrée
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {verbs.map(([verb, data]) => {
                            const verbPct = Math.round((data.count / maxVerbCount) * 100);
                            const hasFailures = data.failure > 0;
                            const isZero = data.count === 0;
                            return (
                              <div key={verb} className="group/verb">
                                <div className="flex items-center gap-2 text-[11px] mb-0.5">
                                  <span className={`font-mono truncate flex-1 ${isZero ? "text-muted-foreground/60" : "text-foreground"}`}>
                                    {verb}
                                  </span>
                                  <span className={`font-mono font-semibold shrink-0 ${isZero ? "text-muted-foreground/60" : ""}`}>
                                    {data.count}
                                  </span>
                                  {hasFailures && (
                                    <span className="inline-flex items-center gap-0.5 text-[9px] text-red-600 dark:text-red-400 font-medium shrink-0">
                                      <span className="h-1 w-1 rounded-full bg-red-500" />
                                      {data.failure}
                                    </span>
                                  )}
                                </div>
                                <div className="relative h-1 w-full rounded-full bg-muted/30 overflow-hidden">
                                  <div
                                    className="absolute top-0 left-0 h-full rounded-full transition-all"
                                    style={{
                                      width: isZero ? "0%" : `${verbPct}%`,
                                      background: hasFailures
                                        ? `linear-gradient(to right, ${CATEGORY_HEX[cat]} ${Math.round((data.success / data.count) * 100)}%, #ef4444 ${Math.round((data.success / data.count) * 100)}%)`
                                        : CATEGORY_HEX[cat],
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Warning badge for empty categories */}
                      {isEmpty && (
                        <div className="mt-2 pt-2 border-t border-dashed text-[9px] text-muted-foreground flex items-center gap-1">
                          <InfoIcon className="h-2.5 w-2.5" />
                          Ces actions ne sont peut-être pas loggées par l'API
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Interactive legend */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {(Object.keys(AUDIT_CATEGORIES) as AuditCategory[]).map(cat => {
            const count = totals[cat];
            if (count === 0) return null;
            const active = visibleCategories.has(cat);
            return (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-all ${
                  active
                    ? "border-border bg-background text-foreground hover:border-primary/30"
                    : "border-border bg-muted/30 text-muted-foreground/50 line-through"
                }`}
                title={active ? "Masquer" : "Afficher"}
              >
                <span
                  className="h-2 w-2 rounded-full transition-opacity"
                  style={{ background: CATEGORY_HEX[cat], opacity: active ? 1 : 0.3 }}
                />
                <span>{AUDIT_CATEGORIES[cat].short}</span>
                <span className={`font-mono ${active ? "text-muted-foreground" : "text-muted-foreground/40"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

/** Bigger stat card used in the audit chart header (4 across). */
function StatCard({
  icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  color: "emerald" | "red" | "blue" | AuditCategory;
}) {
  const colorMap: Record<string, string> = {
    emerald: "border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-900/10 text-emerald-600 dark:text-emerald-400",
    red: "border-red-500/20 bg-red-50/50 dark:bg-red-900/10 text-red-600 dark:text-red-400",
    blue: "border-blue-500/20 bg-blue-50/50 dark:bg-blue-900/10 text-blue-600 dark:text-blue-400",
    auth: "border-blue-500/20 bg-blue-50/50 dark:bg-blue-900/10 text-blue-600 dark:text-blue-400",
    user: "border-violet-500/20 bg-violet-50/50 dark:bg-violet-900/10 text-violet-600 dark:text-violet-400",
    role: "border-purple-500/20 bg-purple-50/50 dark:bg-purple-900/10 text-purple-600 dark:text-purple-400",
    permission: "border-amber-500/20 bg-amber-50/50 dark:bg-amber-900/10 text-amber-600 dark:text-amber-400",
    session: "border-cyan-500/20 bg-cyan-50/50 dark:bg-cyan-900/10 text-cyan-600 dark:text-cyan-400",
    password: "border-red-500/20 bg-red-50/50 dark:bg-red-900/10 text-red-600 dark:text-red-400",
    other: "border-slate-500/20 bg-slate-50/50 dark:bg-slate-900/10 text-slate-600 dark:text-slate-400",
  };
  return (
    <div className={`rounded-lg border p-2.5 ${colorMap[color]}`}>
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      </div>
      <p className="text-lg font-bold tracking-tight truncate">{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground truncate">{sub}</p>}
    </div>
  );
}

// ─── User Profile Drawer ──────────────────────────────────────────────────────

function UserProfileDrawer({ userId, onClose, onGoToHistory }: {
  userId: number | null;
  onClose: () => void;
  onGoToHistory: (id: number) => void;
}) {
  const [logs, setLogs] = useState<ApiAuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userId === null) return;
    setLoading(true);
    setError(null);
    setLogs([]);
    listUserAuditLogs(userId, { limit: ADMIN_LIST_PAGE_SIZE, page: 1 })
      .then(res => { setLogs(res.items); setTotal(res.total); })
      .catch(e => setError(e instanceof Error ? e.message : "Erreur de chargement"))
      .finally(() => setLoading(false));
  }, [userId]);

  const stats = useMemo(() => {
    if (logs.length === 0) {
      return {
        connexions: 0, roles: 0, permissions: 0, others: 0,
        successCount: 0, failureCount: 0,
        devices: [] as { label: string; count: number }[],
        ips: [] as { ip: string; count: number; timezone?: string }[],
        lastLogin: null as ApiAuditLog | null,
        firstSeen: null as ApiAuditLog | null,
      };
    }
    let connexions = 0, roles = 0, permissions = 0, others = 0;
    let successC = 0, failureC = 0;
    const devices = new Map<string, number>();
    const ips = new Map<string, { count: number; timezone?: string }>();

    logs.forEach(l => {
      const cat = categoryForAction(l.action);
      if (cat === "auth") connexions++;
      else if (cat === "role") roles++;
      else if (cat === "permission") permissions++;
      else others++;

      if (l.status === "success") successC++;
      else if (l.status === "failure") failureC++;

      const det = (l.details ?? {}) as { browser?: unknown; os?: unknown; timezone?: unknown };
      const browser = typeof det.browser === "string" ? det.browser : null;
      const os = typeof det.os === "string" ? det.os : null;
      const tz = typeof det.timezone === "string" ? det.timezone : undefined;
      if (browser && os && browser !== "Unknown" && os !== "Unknown") {
        const key = `${os} · ${browser}`;
        devices.set(key, (devices.get(key) ?? 0) + 1);
      }
      if (l.ip_address) {
        const ip = l.ip_address.split(":")[0];
        const entry = ips.get(ip) ?? { count: 0, timezone: tz };
        entry.count++;
        if (!entry.timezone && tz) entry.timezone = tz;
        ips.set(ip, entry);
      }
    });

    const sortedLogs = [...logs].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    return {
      connexions, roles, permissions, others,
      successCount: successC, failureCount: failureC,
      devices: Array.from(devices.entries()).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
      ips: Array.from(ips.entries()).map(([ip, v]) => ({ ip, ...v })).sort((a, b) => b.count - a.count),
      lastLogin: logs.find(l => l.action === "user.login") ?? null,
      firstSeen: sortedLogs[0] ?? null,
    };
  }, [logs]);

  const recentActions = useMemo(() => logs.slice(0, 15), [logs]);

  return (
    <AnimatePresence>
      {userId !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-stretch justify-end bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-lg h-full bg-background border-l shadow-2xl overflow-y-auto"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 border-b bg-gradient-to-r from-violet-500/10 via-purple-500/5 to-transparent backdrop-blur-sm">
              <div className="flex items-start justify-between gap-3 px-6 py-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg shrink-0">
                    <UserIcon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold flex items-center gap-2">
                      User <span className="font-mono text-violet-600 dark:text-violet-400">#{userId}</span>
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {loading ? "Chargement..." : `${total} événement${total > 1 ? "s" : ""} au total`}
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={onClose}>
                  <XIcon className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Loading */}
            {loading && (
              <div className="flex items-center justify-center py-16">
                <Loader2Icon className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            )}

            {error && (
              <div className="p-6">
                <Card className="border-red-500/30">
                  <CardContent className="p-3 flex items-center gap-2">
                    <AlertTriangleIcon className="h-4 w-4 text-red-500 shrink-0" />
                    <p className="text-xs text-red-700 dark:text-red-400">{error}</p>
                  </CardContent>
                </Card>
              </div>
            )}

            {!loading && !error && logs.length > 0 && (
              <div className="p-6 space-y-5">
                {/* 4 KPI cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <StatCard
                    icon={<LogInIcon className="h-3.5 w-3.5" />}
                    label="Connexions"
                    value={String(stats.connexions)}
                    color="auth"
                  />
                  <StatCard
                    icon={<ShieldCheckIcon className="h-3.5 w-3.5" />}
                    label="Rôles"
                    value={String(stats.roles)}
                    color="role"
                  />
                  <StatCard
                    icon={<KeyIcon className="h-3.5 w-3.5" />}
                    label="Permissions"
                    value={String(stats.permissions)}
                    color="permission"
                  />
                  <StatCard
                    icon={<BadgeCheckIcon className="h-3.5 w-3.5" />}
                    label="Taux succès"
                    value={`${total > 0 ? Math.round((stats.successCount / logs.length) * 100) : 0}%`}
                    sub={stats.failureCount > 0 ? `${stats.failureCount} échec${stats.failureCount > 1 ? "s" : ""}` : "—"}
                    color={stats.failureCount === 0 ? "emerald" : "red"}
                  />
                </div>

                {/* Last login */}
                {stats.lastLogin && (
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1">
                      <LogInIcon className="h-3 w-3" /> Dernière connexion
                    </p>
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-xs">
                        <p className="font-medium">{new Date(stats.lastLogin.created_at).toLocaleString("fr-FR")}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatRelativeTime(stats.lastLogin.created_at)}
                          {stats.lastLogin.ip_address && ` · ${stats.lastLogin.ip_address.split(":")[0]}`}
                        </p>
                      </div>
                      <Badge className={`text-[10px] border-0 ${statusMeta(stats.lastLogin.status).dotColor.replace("bg-", "bg-")}/10 ${statusMeta(stats.lastLogin.status).textColor}`}>
                        <span className={`mr-1 h-1.5 w-1.5 rounded-full ${statusMeta(stats.lastLogin.status).dotColor}`} />
                        {statusMeta(stats.lastLogin.status).label}
                      </Badge>
                    </div>
                  </div>
                )}

                {/* Devices */}
                {stats.devices.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
                      <ActivityIcon className="h-3 w-3" /> Appareils utilisés ({stats.devices.length})
                    </p>
                    <div className="space-y-1.5">
                      {stats.devices.slice(0, 5).map(d => (
                        <div key={d.label} className="flex items-center gap-2 rounded-md border bg-background px-2.5 py-1.5">
                          <span className="flex-1 text-xs font-medium truncate">{d.label}</span>
                          <span className="font-mono text-[10px] text-muted-foreground">{d.count}×</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* IPs / Locations */}
                {stats.ips.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
                      <GlobeIcon className="h-3 w-3" /> IPs & fuseaux ({stats.ips.length})
                    </p>
                    <div className="space-y-1.5">
                      {stats.ips.slice(0, 6).map(ip => (
                        <div key={ip.ip} className="flex items-center gap-2 rounded-md border bg-background px-2.5 py-1.5">
                          <span className="font-mono text-xs flex-1 truncate">{ip.ip}</span>
                          {ip.timezone && <span className="text-[10px] text-muted-foreground">{ip.timezone}</span>}
                          <span className="font-mono text-[10px] text-muted-foreground">{ip.count}×</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent activity timeline */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                      <CalendarIcon className="h-3 w-3" /> Activité récente
                    </p>
                    <button
                      onClick={() => onGoToHistory(userId)}
                      className="text-[10px] font-medium text-primary hover:underline"
                    >
                      Voir les {total} events →
                    </button>
                  </div>
                  <div className="rounded-lg border bg-muted/20 overflow-hidden">
                    {recentActions.map((log, i) => {
                      const cat = categoryForAction(log.action);
                      const theme = AUDIT_CATEGORY_THEME[cat];
                      const IconComp = theme.icon;
                      const status = statusMeta(log.status);
                      const isLast = i === recentActions.length - 1;
                      return (
                        <div key={log.id} className={`flex items-center gap-3 px-3 py-2 ${isLast ? "" : "border-b"}`}>
                          <div className={`flex h-6 w-6 items-center justify-center rounded ${theme.iconBg} shrink-0`}>
                            <IconComp className={`h-3 w-3 ${theme.iconColor}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium truncate">{formatAuditAction(log.action)}</p>
                            <p className="text-[10px] text-muted-foreground truncate">
                              <span className={status.textColor}>{status.label}</span>
                              {log.resource_id ? ` · ${log.resource}#${log.resource_id}` : ""}
                            </p>
                          </div>
                          <span className="text-[10px] text-muted-foreground shrink-0">{formatRelativeTime(log.created_at)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {!loading && !error && logs.length === 0 && userId !== null && (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <UserIcon className="h-10 w-10 text-muted-foreground/30" />
                <p className="mt-3 text-sm text-muted-foreground">Aucune activité pour cet utilisateur</p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AuditTab() {
  const { isAuthenticated } = useAuth();
  // Merged dataset from /audit-logs + /admin/audit/roles + /admin/audit/permissions
  const [allLogs, setAllLogs] = useState<ApiAuditLog[]>([]);
  const [chartLoading, setChartLoading] = useState(true);
  const [page, setPage] = useState(1);
  const limit = WIDGET_LIST_PAGE_SIZE;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ApiAuditLog | null>(null);
  const [profileUserId, setProfileUserId] = useState<number | null>(null);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<AuditCategory | "all">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "success" | "failure">("all");
  const [userIdFilter, setUserIdFilter] = useState("");
  const [chartTimeRange, setChartTimeRange] = useState<AuditTimeRange>("week");

  // Fetch from the appropriate endpoint(s) and build the unified dataset.
  // - Without User ID filter → merges 3 endpoints (general + roles + permissions)
  // - With User ID filter → calls /admin/audit/users/{id} which returns actor+target events
  const load = useCallback(async () => {
    setLoading(true);
    setChartLoading(true);
    setError(null);
    try {
      const now = new Date();
      const from = new Date(now);
      if (chartTimeRange === "day") {
        from.setHours(0, 0, 0, 0);
      } else if (chartTimeRange === "week") {
        from.setDate(from.getDate() - 6); from.setHours(0, 0, 0, 0);
      } else {
        from.setDate(from.getDate() - 29); from.setHours(0, 0, 0, 0);
      }

      const filterUserId = userIdFilter && !Number.isNaN(parseInt(userIdFilter)) ? parseInt(userIdFilter) : null;
      const q: AuditLogsQuery = {
        limit: AUDIT_LOGS_PAGE_SIZE,
        page: 1,
        from: from.toISOString(),
        to: now.toISOString(),
      };

      let items: ApiAuditLog[] = [];
      if (filterUserId !== null) {
        // User-specific history: complete timeline (actor + target) for this user.
        const result = await listUserAuditLogs(filterUserId, q);
        items = [...result.items];
      } else {
        // Global view: merge the 3 dedicated endpoints.
        const [general, roles, perms] = await Promise.all([
          listAuditLogs(q).catch(() => ({ items: [], total: 0, page: 1, limit: AUDIT_LOGS_PAGE_SIZE } as AuditLogsPage)),
          listRoleAuditLogs(q).catch(() => ({ items: [], total: 0, page: 1, limit: AUDIT_LOGS_PAGE_SIZE } as AuditLogsPage)),
          listPermissionAuditLogs(q).catch(() => ({ items: [], total: 0, page: 1, limit: AUDIT_LOGS_PAGE_SIZE } as AuditLogsPage)),
        ]);
        const merged = [...general.items, ...roles.items, ...perms.items];
        items = Array.from(new Map(merged.map(l => [l.id, l])).values());
      }

      items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setAllLogs(items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement");
    } finally {
      setLoading(false);
      setChartLoading(false);
    }
  }, [chartTimeRange, userIdFilter]);

  useEffect(() => {
    if (!isAuthenticated) return;
    load();
  }, [isAuthenticated, load]);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [categoryFilter, statusFilter, userIdFilter, chartTimeRange]);

  // Derive: apply category + status filters client-side on the merged dataset.
  const filteredLogs = useMemo(() => {
    let items = allLogs;
    if (categoryFilter !== "all") items = items.filter(l => categoryForAction(l.action) === categoryFilter);
    if (statusFilter !== "all") items = items.filter(l => l.status === statusFilter);
    return items;
  }, [allLogs, categoryFilter, statusFilter]);

  // Client-side pagination on the filtered list
  const logs = useMemo(() => filteredLogs.slice((page - 1) * limit, page * limit), [filteredLogs, page, limit]);
  const total = filteredLogs.length;
  const chartLogs = filteredLogs;

  // Counts per category across the full merged dataset (before filter) — used for the chips.
  const categoryCounts = useMemo(() => {
    const counts: Record<AuditCategory, number> = {
      auth: 0, user: 0, role: 0, permission: 0, session: 0, password: 0, other: 0,
    };
    allLogs.forEach(l => counts[categoryForAction(l.action)]++);
    return counts;
  }, [allLogs]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  // Group logs by day bucket
  const groups = useMemo(() => {
    const map = new Map<string, ApiAuditLog[]>();
    logs.forEach(log => {
      const key = formatDayBucket(log.created_at);
      const arr = map.get(key) ?? [];
      arr.push(log);
      map.set(key, arr);
    });
    return Array.from(map.entries());
  }, [logs]);

  const categoriesInUse = useMemo(() => {
    const set = new Set<AuditCategory>();
    logs.forEach(l => set.add(categoryForAction(l.action)));
    return set;
  }, [logs]);

  const hasActiveFilter = categoryFilter !== "all" || statusFilter !== "all" || !!userIdFilter;

  return (
    <div className="space-y-4">
      {/* Analytics chart */}
      <AuditChart
        logs={chartLogs}
        loading={chartLoading}
        timeRange={chartTimeRange}
        onTimeRangeChange={setChartTimeRange}
      />

      {/* Category chip filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mr-1">Catégorie</span>
          <FilterChip
            label="Toutes"
            active={categoryFilter === "all"}
            onClick={() => setCategoryFilter("all")}
            theme={null}
            count={allLogs.length}
          />
          {(Object.keys(AUDIT_CATEGORIES) as AuditCategory[]).map(cat => {
            const theme = AUDIT_CATEGORY_THEME[cat];
            const IconComp = theme.icon;
            const count = categoryCounts[cat];
            // Always show auth/role/permission (core categories with dedicated endpoints)
            // Show other categories only if they have events in the current data.
            const CORE: AuditCategory[] = ["auth", "role", "permission"];
            const shouldShow = CORE.includes(cat) || categoriesInUse.has(cat) || categoryFilter === cat;
            if (!shouldShow) return null;
            return (
              <FilterChip
                key={cat}
                label={AUDIT_CATEGORIES[cat].short}
                active={categoryFilter === cat}
                onClick={() => setCategoryFilter(cat)}
                count={count}
                theme={theme}
                icon={<IconComp className="h-3 w-3" />}
              />
            );
          })}
        </div>

        {/* Secondary filter row */}
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1">Statut</label>
            <div className="inline-flex rounded-lg border bg-muted/30 p-0.5">
              {([
                { key: "all" as const, label: "Tous", dot: null },
                { key: "success" as const, label: "Succès", dot: "bg-emerald-500" },
                { key: "failure" as const, label: "Échec", dot: "bg-red-500" },
              ]).map(opt => (
                <button
                  key={opt.key}
                  onClick={() => setStatusFilter(opt.key)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                    statusFilter === opt.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.dot && <span className={`h-1.5 w-1.5 rounded-full ${opt.dot}`} />}
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1">User ID</label>
            <div className="relative">
              <UserIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={userIdFilter}
                onChange={e => setUserIdFilter(e.target.value.replace(/[^\d]/g, ""))}
                placeholder="ex: 45"
                className="h-9 pl-8 w-[140px]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {hasActiveFilter && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setCategoryFilter("all"); setStatusFilter("all"); setUserIdFilter(""); }}
                className="gap-1.5 text-muted-foreground text-xs"
              >
                <XIcon className="h-3.5 w-3.5" /> Effacer
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={load} disabled={loading} className="gap-1.5">
              {loading ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <ActivityIcon className="h-3.5 w-3.5" />}
              Rafraîchir
            </Button>
          </div>
        </div>
      </div>

      {/* User-specific banner */}
      {userIdFilter && !Number.isNaN(parseInt(userIdFilter)) && (
        <div className="flex items-center gap-3 rounded-lg border border-violet-500/30 bg-gradient-to-r from-violet-500/5 to-purple-500/5 px-3 py-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 text-white shrink-0">
            <UserIcon className="h-3.5 w-3.5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-foreground">
              Historique complet de l'utilisateur <span className="font-mono text-violet-600 dark:text-violet-400">#{userIdFilter}</span>
            </p>
            <p className="text-[10px] text-muted-foreground">
              Incluant les actions faites PAR lui et SUR lui — via <span className="font-mono">/admin/audit/users/{userIdFilter}</span>
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setUserIdFilter("")} className="gap-1.5 text-xs">
            <XIcon className="h-3 w-3" /> Quitter
          </Button>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <Card className="border-red-500/30">
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangleIcon className="h-4 w-4 text-red-500 shrink-0" />
            <p className="text-xs text-red-700 dark:text-red-400 flex-1">{error}</p>
            <Button size="sm" variant="outline" onClick={load}>Réessayer</Button>
          </CardContent>
        </Card>
      )}

      {/* Logs list */}
      {loading && logs.length === 0 ? (
        <Card className="border-border/50">
          <CardContent className="flex items-center justify-center py-16">
            <Loader2Icon className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : logs.length === 0 ? (
        <Card className="border-border/50">
          <CardContent className="py-16 text-center">
            <EyeIcon className="mx-auto h-8 w-8 text-muted-foreground/30" />
            <p className="mt-2 text-sm text-muted-foreground">Aucun log ne correspond aux filtres</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {groups.map(([dayLabel, dayLogs]) => (
            <div key={dayLabel}>
              {/* Day header */}
              <div className="flex items-center gap-2 mb-2 px-1">
                <CalendarIcon className="h-3 w-3 text-muted-foreground" />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {dayLabel}
                </span>
                <span className="text-[10px] text-muted-foreground/60">· {dayLogs.length} event{dayLogs.length > 1 ? "s" : ""}</span>
                <div className="flex-1 h-px bg-border/60" />
              </div>

              {/* Logs for this day */}
              <Card className="overflow-hidden border-border/50">
                <CardContent className="p-0">
                  {dayLogs.map((log, i) => {
                    const cat = categoryForAction(log.action);
                    const theme = AUDIT_CATEGORY_THEME[cat];
                    const IconComp = theme.icon;
                    const status = statusMeta(log.status);
                    const isLast = i === dayLogs.length - 1;

                    // Extract the verb part of the action ("role.restored" → "restored")
                    const verb = log.action.split(".").slice(1).join(".") || log.action;

                    return (
                      <motion.div
                        key={log.id}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: Math.min(i, 8) * 0.02 }}
                        onClick={() => setSelected(log)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(log); } }}
                        className={`group/row relative w-full flex items-stretch text-left cursor-pointer transition-colors hover:bg-muted/40 ${isLast ? "" : "border-b"}`}
                      >
                        {/* Left accent bar (category color) */}
                        <div className={`w-1 shrink-0 ${theme.accent} opacity-70 group-hover/row:opacity-100 transition-opacity`} />

                        <div className="flex items-center gap-4 flex-1 px-4 py-3 min-w-0">
                          {/* Icon bubble */}
                          <div className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${theme.iconBg}`}>
                            <IconComp className={`h-4 w-4 ${theme.iconColor}`} />
                          </div>

                          {/* Main content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${theme.chipBg} ${theme.chipText}`}>
                                {AUDIT_CATEGORIES[cat].short}
                              </span>
                              <p className="text-sm font-medium truncate">{formatAuditAction(log.action)}</p>
                              <span className="font-mono text-[10px] text-muted-foreground/60">{verb}</span>
                            </div>

                            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                              <span className={`h-1.5 w-1.5 rounded-full ${status.dotColor}`} />
                              <span className={status.textColor}>{status.label}</span>
                              <span className="text-muted-foreground/40">·</span>
                              {log.user_id ? (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setProfileUserId(log.user_id as number); }}
                                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-violet-600 dark:text-violet-400 hover:bg-violet-500/10 hover:underline transition-colors"
                                  title="Voir le profil complet"
                                >
                                  <UserIcon className="h-2.5 w-2.5" />
                                  User #{log.user_id}
                                </button>
                              ) : (
                                <span>Anonyme</span>
                              )}
                              {log.ip_address && (
                                <>
                                  <span className="text-muted-foreground/40">·</span>
                                  <span className="font-mono">{log.ip_address}</span>
                                </>
                              )}
                              {log.details && typeof log.details.email === "string" && (
                                <>
                                  <span className="text-muted-foreground/40">·</span>
                                  <span className="font-mono truncate">{log.details.email as string}</span>
                                </>
                              )}
                              {log.details && typeof log.details.reason === "string" && (
                                <>
                                  <span className="text-muted-foreground/40">·</span>
                                  <span className="text-red-600 dark:text-red-400">{log.details.reason as string}</span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Right meta */}
                          <div className="text-right hidden sm:block shrink-0">
                            <p className="text-[11px] font-medium text-foreground">{formatRelativeTime(log.created_at)}</p>
                            <p className="text-[10px] text-muted-foreground font-mono">#{log.id}</p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            <strong>{from}</strong>–<strong>{to}</strong> sur <strong>{total}</strong> logs
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1 || loading}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="gap-1"
            >
              <ChevronRightIcon className="h-3.5 w-3.5 rotate-180" /> Précédent
            </Button>
            <span className="text-xs font-medium px-2">
              Page {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(p => p + 1)}
              className="gap-1"
            >
              Suivant <ChevronRightIcon className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* User profile drawer (opens when clicking a "User #X" chip in any log row) */}
      <UserProfileDrawer
        userId={profileUserId}
        onClose={() => setProfileUserId(null)}
        onGoToHistory={(id) => { setProfileUserId(null); setUserIdFilter(String(id)); }}
      />

      {/* Detail drawer */}
      <AnimatePresence>
        {selected && (() => {
          const cat = categoryForAction(selected.action);
          const theme = AUDIT_CATEGORY_THEME[cat];
          const IconComp = theme.icon;
          const status = statusMeta(selected.status);
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-stretch justify-end bg-black/50 backdrop-blur-sm"
              onClick={() => setSelected(null)}
            >
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                onClick={e => e.stopPropagation()}
                className="w-full max-w-md h-full bg-background border-l shadow-2xl overflow-y-auto"
              >
                {/* Header */}
                <div className={`relative border-b px-6 py-4 ${theme.chipBg}`}>
                  <div className={`absolute top-0 left-0 h-full w-1 ${theme.accent}`} />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-background ${theme.chipText}`}>
                          {AUDIT_CATEGORIES[cat].short}
                        </span>
                        <Badge variant="outline" className="text-[10px] bg-background">#{selected.id}</Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <IconComp className={`h-4 w-4 ${theme.iconColor}`} />
                        <h3 className="font-semibold text-sm truncate">{formatAuditAction(selected.action)}</h3>
                      </div>
                      <p className="text-[11px] text-muted-foreground font-mono mt-0.5">{selected.action}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setSelected(null)}>
                      <XIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Body */}
                <div className="p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold bg-muted`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${status.dotColor}`} />
                      <span className={status.textColor}>{status.label}</span>
                    </div>
                    <Badge variant="outline" className="text-[10px]">{formatRelativeTime(selected.created_at)}</Badge>
                  </div>

                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
                    <dt className="font-medium text-muted-foreground">Utilisateur</dt>
                    <dd className="font-mono">{selected.user_id ? `#${selected.user_id}` : "—"}</dd>

                    <dt className="font-medium text-muted-foreground">Ressource</dt>
                    <dd>
                      <span className="font-mono">{selected.resource}</span>
                      {selected.resource_id && <span className="font-mono text-muted-foreground"> · #{selected.resource_id}</span>}
                    </dd>

                    <dt className="font-medium text-muted-foreground">Adresse IP</dt>
                    <dd className="font-mono">{selected.ip_address ?? "—"}</dd>

                    <dt className="font-medium text-muted-foreground">User Agent</dt>
                    <dd className="break-all text-muted-foreground text-[11px]">{selected.user_agent ?? "—"}</dd>

                    <dt className="font-medium text-muted-foreground">Date</dt>
                    <dd>
                      <span>{new Date(selected.created_at).toLocaleString("fr-FR")}</span>
                    </dd>
                  </dl>

                  {selected.details && Object.keys(selected.details).length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-2">Détails</p>
                      <div className="rounded-lg border bg-muted/30 p-3 space-y-1.5">
                        {Object.entries(selected.details).map(([k, v]) => (
                          <div key={k} className="flex items-start gap-3 text-xs">
                            <span className="font-mono text-muted-foreground min-w-[90px]">{k}</span>
                            <span className="font-medium break-all">{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}

/** Reusable filter chip for the audit category selector. */
function FilterChip({
  label,
  active,
  onClick,
  count,
  theme,
  icon,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  count?: number;
  theme: typeof AUDIT_CATEGORY_THEME[AuditCategory] | null;
  icon?: React.ReactNode;
}) {
  const activeClass = theme
    ? `${theme.chipBg} ${theme.chipText} border-transparent shadow-sm ring-1 ring-inset ring-current/20`
    : "bg-primary/10 text-primary border-transparent shadow-sm";

  return (
    <button
      onClick={onClick}
      className={`group/chip inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all hover:border-primary/30 ${
        active ? activeClass : "bg-background text-muted-foreground border-border hover:text-foreground"
      }`}
    >
      {icon}
      <span>{label}</span>
      {typeof count === "number" && (
        <span className={`inline-flex min-w-[18px] h-4 items-center justify-center rounded-full px-1 text-[9px] font-bold ${
          active ? "bg-background/70" : "bg-muted text-muted-foreground"
        }`}>
          {count}
        </span>
      )}
    </button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function AdminRolesPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("roles");
  const [apiRoles, setApiRoles] = useState<ApiRole[]>([]);
  const [deletedApiRoles, setDeletedApiRoles] = useState<ApiRole[]>([]);
  const [rolesViewMode, setRolesViewMode] = useState<"active" | "archived">("active");
  const [hardDeleteModal, setHardDeleteModal] = useState<Role | null>(null);
  const [isHardDeleting, setIsHardDeleting] = useState(false);
  const [allPerms, setAllPerms] = useState<ApiPermission[]>([]);
  const [users, setUsers] = useState<UserAssignment[]>(initialUsers);
  const [formModal, setFormModal] = useState<{ open: boolean; role?: Role }>({ open: false });
  const [permModal, setPermModal] = useState<{ open: boolean; permission?: ApiPermission }>({ open: false });
  const [isSavingPerm, setIsSavingPerm] = useState(false);
  const [deletePermModal, setDeletePermModal] = useState<ApiPermission | null>(null);
  const [isDeletingPerm, setIsDeletingPerm] = useState(false);
  useAutoOpenAction(() => setFormModal({ open: true }));
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Derived state
  const modules = useMemo(() => buildModules(allPerms), [allPerms]);
  const roles = useMemo(() => apiRoles.map((r, i) => mapApiRoleToRole(r, i)), [apiRoles]);
  const deletedRoles = useMemo(
    () => deletedApiRoles.map((r, i) => mapApiRoleToRole(r, i)),
    [deletedApiRoles],
  );

  // Load data from API
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [rolesData, permsData, deletedData] = await Promise.all([
        listRoles({ limit: ADMIN_LIST_PAGE_SIZE }),
        listAllPermissions(),
        listDeletedRoles().catch(() => [] as ApiRole[]),
      ]);
      // For each role, fetch full detail (with permissions embedded) in parallel
      const detailed = await Promise.all(
        rolesData.map(async r => {
          try { return await getRole(r.id); }
          catch { return r; }
        }),
      );
      setApiRoles(detailed);
      setDeletedApiRoles(deletedData);
      setAllPerms(permsData);
    } catch (e) {
      const { title, description } = humanizeError("charger les rôles et permissions", e);
      setError(title);
      toast.error(title, { description });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) { setIsLoading(false); return; }
    loadData();
  }, [authLoading, isAuthenticated, loadData]);

  // Role CRUD
  const handleSaveRole = useCallback(async (data: { name: string; description: string; permissionIds: Set<number> }) => {
    setIsSaving(true);
    try {
      const editing = formModal.role;
      if (editing) {
        // 1) Update name/description
        await updateRole(editing.apiId, { name: data.name, description: data.description });

        // 2) Send FULL new set of permission IDs (expecting REPLACE semantics)
        const requestedIds = Array.from(data.permissionIds);
        await assignPermissions(editing.apiId, requestedIds);

        // 3) Verify the backend actually applied what we asked for
        const refreshed = await getRole(editing.apiId);
        const actualIds = new Set((refreshed.permissions ?? []).map(p => p.id));
        const expectedIds = new Set(requestedIds);

        const missing = requestedIds.filter(id => !actualIds.has(id));
        const extra = Array.from(actualIds).filter(id => !expectedIds.has(id));

        if (missing.length === 0 && extra.length === 0) {
          toast.success(`Rôle "${data.name}" mis à jour`, {
            description: `${actualIds.size} permission(s) associée(s) à ce rôle.`,
          });
        } else if (extra.length > 0 && missing.length === 0) {
          // Backend appended instead of replacing — old perms weren't removed
          toast.warning("Mise à jour partielle", {
            description: `${extra.length} permission(s) que tu avais décochée(s) n'ont pas pu être retirée(s). Retente l'opération, et si le problème persiste contacte le support technique.`,
            duration: 10000,
          });
        } else if (missing.length > 0) {
          toast.error("Certaines permissions n'ont pas pu être ajoutées", {
            description: `${missing.length} permission(s) n'ont pas été enregistrée(s). Réessaie ou contacte le support technique si ça persiste.`,
            duration: 10000,
          });
        }
      } else {
        const created = await createRole({ name: data.name, description: data.description });
        if (data.permissionIds.size > 0) {
          await assignPermissions(created.id, Array.from(data.permissionIds));
        }
        toast.success(`Rôle "${data.name}" créé`, {
          description: `${data.permissionIds.size} permission(s) associée(s). Tu peux maintenant l'assigner à des utilisateurs.`,
        });
      }

      setFormModal({ open: false });
      await loadData(); // refresh from server
    } catch (e) {
      const { title, description } = humanizeError(formModal.role ? "modifier le rôle" : "créer le rôle", e);
      toast.error(title, { description });
    } finally {
      setIsSaving(false);
    }
  }, [formModal.role, loadData]);

  const handleToggleRole = useCallback(async (id: string) => {
    // Search in both active and archived lists
    const role = roles.find(r => r.id === id) ?? deletedRoles.find(r => r.id === id);
    if (!role) {
      toast.error("Rôle introuvable", {
        description: "Il a peut-être été supprimé entre-temps. Rafraîchis la page.",
      });
      return;
    }
    try {
      if (role.isActive) {
        await deleteRole(role.apiId);
        toast.success(`Rôle "${role.name}" archivé`, {
          description: "Il est dans la corbeille. Les utilisateurs assignés ne perdent pas leur rôle tant que tu ne le supprimes pas définitivement.",
        });
      } else {
        await restoreRole(role.apiId);
        toast.success(`Rôle "${role.name}" restauré`, {
          description: "Il est à nouveau utilisable et assignable aux utilisateurs.",
        });
      }
      await loadData();
    } catch (e) {
      const action = role.isActive ? "archiver le rôle" : "restaurer le rôle";
      const { title, description } = humanizeError(action, e);
      toast.error(title, { description });
    }
  }, [roles, deletedRoles, loadData]);

  const handleDuplicateRole = useCallback(async (id: string) => {
    const original = roles.find(r => r.id === id);
    if (!original) return;
    try {
      const newRole = await createRole({
        name: `${original.name} (copie)`,
        description: original.description,
      });
      if (original.permissionIds.size > 0) {
        await assignPermissions(newRole.id, Array.from(original.permissionIds));
      }
      toast.success(`Rôle "${original.name}" dupliqué`, {
        description: `Une copie avec ${original.permissionIds.size} permission(s) a été créée. Tu peux la renommer depuis la liste.`,
      });
      await loadData();
    } catch (e) {
      const { title, description } = humanizeError("dupliquer le rôle", e);
      toast.error(title, { description });
    }
  }, [roles, loadData]);

  // Open hard-delete confirmation (for archived roles)
  const handleRequestHardDelete = useCallback((role: Role) => {
    setHardDeleteModal(role);
  }, []);

  const confirmHardDelete = useCallback(async () => {
    const role = hardDeleteModal;
    if (!role) return;
    setIsHardDeleting(true);
    try {
      await hardDeleteRole(role.apiId);
      toast.success(`Rôle "${role.name}" supprimé définitivement`, {
        description: "Cette suppression est irréversible — le rôle ne peut plus être restauré.",
      });
      setHardDeleteModal(null);
      await loadData();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "erreur";
      // Backend workaround: hard-delete sometimes returns 404 for soft-deleted roles
      // because it filters out deleted_at != null. We restore then hard-delete.
      const is404NotFound = msg.includes("404") && msg.toLowerCase().includes("not found");
      if (is404NotFound && !role.isActive) {
        try {
          await restoreRole(role.apiId);
          await hardDeleteRole(role.apiId);
          toast.success(`Rôle "${role.name}" supprimé définitivement`, {
            description: "Cette suppression est irréversible — le rôle ne peut plus être restauré.",
          });
          setHardDeleteModal(null);
          await loadData();
          return;
        } catch (e2) {
          const { title, description } = humanizeError("supprimer définitivement le rôle", e2);
          toast.error(title, { description });
          return;
        }
      }
      const { title, description } = humanizeError("supprimer définitivement le rôle", e);
      toast.error(title, { description });
    } finally {
      setIsHardDeleting(false);
    }
  }, [hardDeleteModal, loadData]);

  // ─── Permission CRUD handlers ─────────────────────────────────────────────
  const handleSavePermission = useCallback(async (payload: CreatePermissionPayload | UpdatePermissionPayload) => {
    setIsSavingPerm(true);
    try {
      if (permModal.permission) {
        await updatePermission(permModal.permission.id, payload);
        toast.success(`Permission "${permModal.permission.name}" modifiée`, {
          description: "Les rôles qui utilisent cette permission ont été mis à jour automatiquement.",
        });
      } else {
        const p = payload as CreatePermissionPayload;
        const created = await createPermission(p);
        toast.success(`Permission "${created.name}" créée`, {
          description: "Tu peux maintenant l'associer à un ou plusieurs rôles.",
        });
      }
      setPermModal({ open: false });
      await loadData();
    } catch (e) {
      const action = permModal.permission ? "modifier la permission" : "créer la permission";
      const { title, description } = humanizeError(action, e);
      toast.error(title, { description });
    } finally {
      setIsSavingPerm(false);
    }
  }, [permModal.permission, loadData]);

  const handleDeletePermission = useCallback((perm: ApiPermission) => {
    // Just open the confirmation modal — the actual deletion happens in confirmDeletePermission
    setDeletePermModal(perm);
  }, []);

  const confirmDeletePermission = useCallback(async () => {
    const perm = deletePermModal;
    if (!perm) return;
    setIsDeletingPerm(true);
    try {
      await deletePermission(perm.id);
      toast.success(`Permission "${perm.name}" supprimée`, {
        description: "Elle a été retirée de tous les rôles qui l'utilisaient.",
      });
      setDeletePermModal(null);
      await loadData();
    } catch (e) {
      const { title, description } = humanizeError("supprimer la permission", e);
      toast.error(title, { description });
    } finally {
      setIsDeletingPerm(false);
    }
  }, [deletePermModal, loadData]);

  // Mock assignment handlers (user↔role no API yet)
  const handleAssign = useCallback((userId: string, roleId: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, roles: [...u.roles, roleId] } : u));
    const user = users.find(u => u.id === userId);
    const role = roles.find(r => r.id === roleId);
    toast.success(`Rôle assigné`, {
      description: `${role?.name ?? "Le rôle"} a été ajouté à ${user?.name ?? "l'utilisateur"}.`,
    });
  }, [users, roles]);

  const handleRemoveRole = useCallback((userId: string, roleId: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, roles: u.roles.filter(r => r !== roleId) } : u));
    toast.success("Rôle retiré", {
      description: "Les permissions liées à ce rôle ne s'appliquent plus à l'utilisateur.",
    });
  }, []);

  // Loading state
  if (isLoading || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2Icon className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Chargement des rôles et permissions...</p>
        </div>
      </div>
    );
  }

  if (error && roles.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Card className="max-w-md border-red-500/30">
          <CardContent className="p-6 text-center space-y-3">
            <AlertTriangleIcon className="h-10 w-10 text-red-500 mx-auto" />
            <p className="font-semibold">Erreur de chargement</p>
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button onClick={loadData}>Réessayer</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <ShieldCheckIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Rôles & Permissions</h1>
            <p className="text-sm text-muted-foreground">Gérez les accès, permissions et assignations des utilisateurs</p>
          </div>
        </div>
        <Badge variant="outline" className="gap-1.5 px-3 py-1"><LockIcon className="h-3 w-3" /> Admin</Badge>
      </div>

      <KpiCards roles={roles} users={users} modulesCount={modules.length} totalPermissions={allPerms.length} />

      <div className="border-b">
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {activeTab === tab.id && (
                <motion.div layoutId="roles-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-primary rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === "roles" && (
            <RolesTab
              roles={roles}
              deletedRoles={deletedRoles}
              users={users}
              viewMode={rolesViewMode}
              onViewModeChange={setRolesViewMode}
              onEdit={role => setFormModal({ open: true, role })}
              onToggle={handleToggleRole}
              onDuplicate={handleDuplicateRole}
              onCreate={() => setFormModal({ open: true })}
              onHardDelete={handleRequestHardDelete}
            />
          )}
          {activeTab === "permissions" && (
            <PermissionsMatrix
              roles={roles}
              modules={modules}
              onCreatePermission={() => setPermModal({ open: true })}
              onEditPermission={(perm) => setPermModal({ open: true, permission: perm })}
              onDeletePermission={handleDeletePermission}
            />
          )}
          {activeTab === "assignment" && (
            <AssignmentTab users={users} roles={roles} onAssign={handleAssign} onRemoveRole={handleRemoveRole} />
          )}
          {activeTab === "audit" && <AuditTab />}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {formModal.open && (
          <RoleFormModal
            role={formModal.role}
            modules={modules}
            saving={isSaving}
            onSave={handleSaveRole}
            onClose={() => !isSaving && setFormModal({ open: false })}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {permModal.open && (
          <PermissionFormModal
            permission={permModal.permission}
            existingResources={Array.from(new Set(allPerms.map(p => p.resource))).sort()}
            saving={isSavingPerm}
            onSave={handleSavePermission}
            onClose={() => !isSavingPerm && setPermModal({ open: false })}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deletePermModal && (
          <DeletePermissionConfirmModal
            permission={deletePermModal}
            rolesUsing={roles.filter(r => r.permissionIds.has(deletePermModal.id))}
            deleting={isDeletingPerm}
            onConfirm={confirmDeletePermission}
            onClose={() => !isDeletingPerm && setDeletePermModal(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {hardDeleteModal && (
          <HardDeleteRoleConfirmModal
            role={hardDeleteModal}
            deleting={isHardDeleting}
            onConfirm={confirmHardDelete}
            onClose={() => !isHardDeleting && setHardDeleteModal(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
