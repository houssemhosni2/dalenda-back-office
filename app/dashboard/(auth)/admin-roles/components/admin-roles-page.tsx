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
  assignPermissions,
  listAllPermissions,
} from "@/lib/api/roles";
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
  ArrowRightIcon,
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
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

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
    if (!name.trim()) { toast.error("Le nom du rôle est requis"); return; }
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
  users,
  onEdit,
  onDelete,
  onToggle,
  onDuplicate,
  onCreate,
}: {
  roles: Role[];
  users: UserAssignment[];
  onEdit: (role: Role) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
  onDuplicate: (id: string) => void;
  onCreate: () => void;
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search) return roles;
    const q = search.toLowerCase();
    return roles.filter(r => r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q));
  }, [roles, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un rôle..." className="pl-9" />
        </div>
        <Button onClick={onCreate} className="gap-2"><PlusIcon className="h-4 w-4" /> Nouveau rôle</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((role, i) => {
          const roleUsers = users.filter(u => u.roles.includes(role.id));

          return (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <Card className={`group relative overflow-hidden border-border/50 transition-all hover:shadow-lg hover:-translate-y-0.5 ${!role.isActive ? "opacity-60" : ""}`}>
                <div className={`h-1.5 ${role.color}`} />

                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${role.color} text-white`}>
                        <role.icon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{role.name}</h3>
                          {role.isSystem && <Badge variant="outline" className="text-[10px] h-5">Système</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{role.slug}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {role.isActive ? (
                        <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-[10px]">Actif</Badge>
                      ) : (
                        <Badge className="bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 text-[10px]">Archivé</Badge>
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
                    <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => onEdit(role)}>
                      <PencilIcon className="h-3 w-3" /> Modifier
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => onDuplicate(role.id)}>
                      <CopyIcon className="h-3 w-3" /> Dupliquer
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => onToggle(role.id)}>
                      {role.isActive ? <ToggleRightIcon className="h-3 w-3" /> : <ToggleLeftIcon className="h-3 w-3" />}
                      {role.isActive ? "Archiver" : "Restaurer"}
                    </Button>
                    {!role.isSystem && (
                      <Button variant="ghost" size="sm" className="h-8 text-xs text-red-500 hover:text-red-600 ml-auto" onClick={() => onDelete(role.id)}>
                        <Trash2Icon className="h-3 w-3" />
                      </Button>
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
          <ShieldCheckIcon className="mx-auto h-10 w-10 text-muted-foreground/30" />
          <p className="mt-2 text-sm text-muted-foreground">Aucun rôle trouvé</p>
        </div>
      )}
    </div>
  );
}

// ─── Tab 2: Permissions Matrix ────────────────────────────────────────────────

function PermissionsMatrix({ roles, modules }: { roles: Role[]; modules: ModuleConfig[] }) {
  const activeRoles = roles.filter(r => r.isActive);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <InfoIcon className="h-4 w-4 text-blue-500" />
        <p className="text-sm text-muted-foreground">Vue complète des permissions par rôle et par module. Les cases colorées indiquent un accès autorisé.</p>
      </div>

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
                <th className="sticky left-0 bg-muted/30 z-10 px-4 py-3 text-left font-semibold text-muted-foreground min-w-[200px]">Module</th>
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
              {modules.map((mod, idx) => (
                <tr key={mod.id} className={`border-b transition-colors hover:bg-muted/30 ${idx % 2 === 0 ? "" : "bg-muted/10"}`}>
                  <td className="sticky left-0 bg-background z-10 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <mod.icon className={`h-4 w-4 ${mod.iconColor}`} />
                      <span className="font-medium">{mod.label}</span>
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
                              title={`${meta.label}${has ? " ✓" : " ✗"}`}
                            >
                              {meta.short}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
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

// ─── Tab 4: Audit Log (mock) ──────────────────────────────────────────────────

const auditLogs = [
  { id: "1", action: "Rôle créé", target: "Agent Support", user: "Toby Belhome", date: "Aujourd'hui, 14h32", icon: PlusIcon, color: "text-green-500" },
  { id: "2", action: "Permission modifiée", target: "Modérateur → +Gérer Communauté", user: "Toby Belhome", date: "Aujourd'hui, 12h10", icon: KeyIcon, color: "text-amber-500" },
  { id: "3", action: "Rôle assigné", target: "Karim Benzaoui → Agent Support", user: "Sofia Martin", date: "Hier, 16h45", icon: ArrowRightIcon, color: "text-blue-500" },
  { id: "4", action: "Rôle désactivé", target: "Lecteur", user: "Toby Belhome", date: "Hier, 09h00", icon: ToggleLeftIcon, color: "text-slate-500" },
  { id: "5", action: "Permission retirée", target: "Admin → -Gérer Rôles", user: "Toby Belhome", date: "Il y a 3 jours", icon: LockIcon, color: "text-red-500" },
];

function AuditTab() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-50/50 dark:bg-amber-900/10 px-3 py-2">
        <AlertTriangleIcon className="h-4 w-4 text-amber-500 shrink-0" />
        <p className="text-xs text-amber-700 dark:text-amber-400">
          Logs d'audit mockés — l'endpoint d'audit n'est pas encore intégré.
        </p>
      </div>

      <Card className="border-border/50">
        <CardContent className="p-0">
          {auditLogs.map((log, i) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
              className={`flex items-center gap-4 px-5 py-3.5 ${i < auditLogs.length - 1 ? "border-b" : ""} hover:bg-muted/30 transition-colors`}
            >
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-muted/60 ${log.color}`}>
                <log.icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{log.action}</p>
                <p className="text-xs text-muted-foreground truncate">{log.target}</p>
              </div>
              <div className="text-right hidden sm:block">
                <p className="text-xs font-medium">{log.user}</p>
                <p className="text-[10px] text-muted-foreground">{log.date}</p>
              </div>
            </motion.div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function AdminRolesPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("roles");
  const [apiRoles, setApiRoles] = useState<ApiRole[]>([]);
  const [allPerms, setAllPerms] = useState<ApiPermission[]>([]);
  const [users, setUsers] = useState<UserAssignment[]>(initialUsers);
  const [formModal, setFormModal] = useState<{ open: boolean; role?: Role }>({ open: false });
  useAutoOpenAction(() => setFormModal({ open: true }));
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Derived state
  const modules = useMemo(() => buildModules(allPerms), [allPerms]);
  const roles = useMemo(() => apiRoles.map((r, i) => mapApiRoleToRole(r, i)), [apiRoles]);

  // Load data from API
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [rolesData, permsData] = await Promise.all([
        listRoles({ limit: 100 }),
        listAllPermissions(),
      ]);
      // For each role, fetch full detail (with permissions embedded) in parallel
      const detailed = await Promise.all(
        rolesData.map(async r => {
          try { return await getRole(r.id); }
          catch { return r; }
        }),
      );
      setApiRoles(detailed);
      setAllPerms(permsData);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erreur de chargement";
      setError(msg);
      toast.error(`Chargement échoué: ${msg}`);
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
        await updateRole(editing.apiId, { name: data.name, description: data.description });
        await assignPermissions(editing.apiId, Array.from(data.permissionIds));
        toast.success(`Rôle "${data.name}" mis à jour`);
      } else {
        const created = await createRole({ name: data.name, description: data.description });
        if (data.permissionIds.size > 0) {
          await assignPermissions(created.id, Array.from(data.permissionIds));
        }
        toast.success(`Rôle "${data.name}" créé`);
      }

      setFormModal({ open: false });
      await loadData(); // refresh from server
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erreur";
      toast.error(`Échec de l'enregistrement: ${msg}`);
    } finally {
      setIsSaving(false);
    }
  }, [formModal.role, loadData]);

  const handleDeleteRole = useCallback(async (id: string) => {
    const role = roles.find(r => r.id === id);
    if (!role) return;
    if (role.isSystem) { toast.error("Impossible de supprimer un rôle système"); return; }
    if (!confirm(`Supprimer le rôle "${role.name}" ?`)) return;
    try {
      await deleteRole(role.apiId);
      toast.success("Rôle supprimé");
      await loadData();
    } catch (e) {
      toast.error(`Échec: ${e instanceof Error ? e.message : "erreur"}`);
    }
  }, [roles, loadData]);

  const handleToggleRole = useCallback(async (id: string) => {
    const role = roles.find(r => r.id === id);
    if (!role) return;
    try {
      if (role.isActive) {
        await deleteRole(role.apiId);
        toast.success(`Rôle "${role.name}" archivé`);
      } else {
        await restoreRole(role.apiId);
        toast.success(`Rôle "${role.name}" restauré`);
      }
      await loadData();
    } catch (e) {
      toast.error(`Échec: ${e instanceof Error ? e.message : "erreur"}`);
    }
  }, [roles, loadData]);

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
      toast.success(`Rôle "${original.name}" dupliqué`);
      await loadData();
    } catch (e) {
      toast.error(`Échec: ${e instanceof Error ? e.message : "erreur"}`);
    }
  }, [roles, loadData]);

  // Mock assignment handlers (user↔role no API yet)
  const handleAssign = useCallback((userId: string, roleId: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, roles: [...u.roles, roleId] } : u));
    const user = users.find(u => u.id === userId);
    const role = roles.find(r => r.id === roleId);
    toast.success(`${role?.name} assigné à ${user?.name}`);
  }, [users, roles]);

  const handleRemoveRole = useCallback((userId: string, roleId: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, roles: u.roles.filter(r => r !== roleId) } : u));
    toast.success("Rôle retiré");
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
              users={users}
              onEdit={role => setFormModal({ open: true, role })}
              onDelete={handleDeleteRole}
              onToggle={handleToggleRole}
              onDuplicate={handleDuplicateRole}
              onCreate={() => setFormModal({ open: true })}
            />
          )}
          {activeTab === "permissions" && <PermissionsMatrix roles={roles} modules={modules} />}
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
    </div>
  );
}
