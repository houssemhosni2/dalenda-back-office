"use client";

import { useState, useMemo, useCallback } from "react";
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
  UnlockIcon,
  CrownIcon,
  ShieldIcon,
  UserIcon,
  ZapIcon,
  LayoutDashboardIcon,
  MessageSquareIcon,
  ImageIcon,
  CreditCardIcon,
  FileTextIcon,
  BarChart3Icon,
  SettingsIcon,
  BellIcon,
  GlobeIcon,
  DatabaseIcon,
  AlertTriangleIcon,
  SparklesIcon,
  ArrowRightIcon,
  InfoIcon,
  BadgeCheckIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

type PermissionAction = "view" | "create" | "edit" | "delete" | "manage";

interface Permission {
  id: string;
  module: string;
  moduleIcon: React.ElementType;
  moduleColor: string;
  actions: PermissionAction[];
  description: string;
}

interface Role {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  icon: React.ElementType;
  isSystem: boolean; // system roles can't be deleted
  isActive: boolean;
  usersCount: number;
  permissions: Record<string, PermissionAction[]>; // moduleId -> actions
  createdAt: string;
  updatedAt: string;
}

interface UserAssignment {
  id: string;
  name: string;
  email: string;
  initials: string;
  color: string;
  roles: string[]; // role ids
  verified: boolean;
  lastLogin: string;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const allModules: Permission[] = [
  { id: "dashboard", module: "Tableau de bord", moduleIcon: LayoutDashboardIcon, moduleColor: "text-blue-500", actions: ["view"], description: "Accès au tableau de bord et KPIs" },
  { id: "users", module: "Utilisateurs", moduleIcon: UsersIcon, moduleColor: "text-violet-500", actions: ["view", "create", "edit", "delete", "manage"], description: "Gestion des comptes utilisateurs" },
  { id: "community", module: "Communauté", moduleIcon: MessageSquareIcon, moduleColor: "text-rose-500", actions: ["view", "create", "edit", "delete", "manage"], description: "Posts, commentaires, communautés" },
  { id: "ai_chat", module: "AI Chat", moduleIcon: SparklesIcon, moduleColor: "text-purple-500", actions: ["view", "create", "manage"], description: "Conversations et configuration IA" },
  { id: "ai_images", module: "AI Images", moduleIcon: ImageIcon, moduleColor: "text-pink-500", actions: ["view", "create", "manage"], description: "Génération et modification d'images" },
  { id: "credits", module: "Crédits", moduleIcon: CreditCardIcon, moduleColor: "text-emerald-500", actions: ["view", "create", "edit", "manage"], description: "Gestion des crédits et transactions" },
  { id: "invoices", module: "Factures", moduleIcon: FileTextIcon, moduleColor: "text-amber-500", actions: ["view", "create", "edit", "delete", "manage"], description: "Facturation et paiements" },
  { id: "plans", module: "Plans", moduleIcon: ZapIcon, moduleColor: "text-orange-500", actions: ["view", "create", "edit", "delete", "manage"], description: "Abonnements et tarification" },
  { id: "promo_codes", module: "Codes Promo", moduleIcon: KeyIcon, moduleColor: "text-teal-500", actions: ["view", "create", "edit", "delete"], description: "Création et gestion de codes promo" },
  { id: "support", module: "Support", moduleIcon: ShieldCheckIcon, moduleColor: "text-cyan-500", actions: ["view", "create", "edit", "manage"], description: "Tickets et base de connaissances" },
  { id: "analytics", module: "Statistiques", moduleIcon: BarChart3Icon, moduleColor: "text-indigo-500", actions: ["view", "manage"], description: "Rapports et analytics" },
  { id: "settings", module: "Paramètres", moduleIcon: SettingsIcon, moduleColor: "text-slate-500", actions: ["view", "edit", "manage"], description: "Configuration de la plateforme" },
  { id: "notifications", module: "Notifications", moduleIcon: BellIcon, moduleColor: "text-yellow-500", actions: ["view", "create", "manage"], description: "Gestion des notifications" },
  { id: "roles", module: "Rôles & Permissions", moduleIcon: LockIcon, moduleColor: "text-red-500", actions: ["view", "create", "edit", "delete", "manage"], description: "Gestion des rôles et accès" },
];

const actionLabels: Record<PermissionAction, { label: string; short: string; color: string }> = {
  view: { label: "Voir", short: "V", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  create: { label: "Créer", short: "C", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  edit: { label: "Modifier", short: "M", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  delete: { label: "Supprimer", short: "S", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  manage: { label: "Gérer", short: "G", color: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400" },
};

const initialRoles: Role[] = [
  {
    id: "super_admin",
    name: "Super Admin",
    slug: "super-admin",
    description: "Accès total à toutes les fonctionnalités. Peut gérer les rôles et permissions.",
    color: "bg-gradient-to-r from-amber-500 to-orange-500",
    icon: CrownIcon,
    isSystem: true,
    isActive: true,
    usersCount: 1,
    permissions: Object.fromEntries(allModules.map(m => [m.id, m.actions])),
    createdAt: "01/01/2025",
    updatedAt: "25/03/2026",
  },
  {
    id: "admin",
    name: "Admin",
    slug: "admin",
    description: "Administration complète sauf gestion des rôles et paramètres critiques.",
    color: "bg-gradient-to-r from-violet-500 to-purple-500",
    icon: ShieldCheckIcon,
    isSystem: true,
    isActive: true,
    usersCount: 2,
    permissions: Object.fromEntries(
      allModules.filter(m => m.id !== "roles").map(m => [m.id, m.actions.filter(a => a !== "manage")])
    ),
    createdAt: "01/01/2025",
    updatedAt: "20/03/2026",
  },
  {
    id: "moderator",
    name: "Modérateur",
    slug: "moderateur",
    description: "Modération du contenu communautaire et gestion du support.",
    color: "bg-gradient-to-r from-blue-500 to-cyan-500",
    icon: ShieldIcon,
    isSystem: true,
    isActive: true,
    usersCount: 3,
    permissions: {
      dashboard: ["view"],
      community: ["view", "edit", "delete", "manage"],
      support: ["view", "create", "edit"],
      ai_chat: ["view"],
      analytics: ["view"],
      notifications: ["view", "create"],
    },
    createdAt: "01/01/2025",
    updatedAt: "18/03/2026",
  },
  {
    id: "support_agent",
    name: "Agent Support",
    slug: "agent-support",
    description: "Gestion des tickets de support et de la base de connaissances.",
    color: "bg-gradient-to-r from-emerald-500 to-teal-500",
    icon: ShieldCheckIcon,
    isSystem: false,
    isActive: true,
    usersCount: 2,
    permissions: {
      dashboard: ["view"],
      support: ["view", "create", "edit", "manage"],
      users: ["view"],
      notifications: ["view", "create"],
    },
    createdAt: "15/02/2025",
    updatedAt: "10/03/2026",
  },
  {
    id: "billing_manager",
    name: "Responsable Facturation",
    slug: "responsable-facturation",
    description: "Gestion complète de la facturation, crédits et plans.",
    color: "bg-gradient-to-r from-green-500 to-emerald-500",
    icon: CreditCardIcon,
    isSystem: false,
    isActive: true,
    usersCount: 1,
    permissions: {
      dashboard: ["view"],
      credits: ["view", "create", "edit", "manage"],
      invoices: ["view", "create", "edit", "delete", "manage"],
      plans: ["view", "edit"],
      promo_codes: ["view", "create", "edit", "delete"],
      users: ["view"],
      analytics: ["view"],
    },
    createdAt: "01/03/2025",
    updatedAt: "22/03/2026",
  },
  {
    id: "viewer",
    name: "Lecteur",
    slug: "lecteur",
    description: "Accès en lecture seule à toutes les sections. Aucune modification possible.",
    color: "bg-gradient-to-r from-slate-400 to-slate-500",
    icon: EyeIcon,
    isSystem: false,
    isActive: false,
    usersCount: 0,
    permissions: Object.fromEntries(allModules.map(m => [m.id, ["view" as PermissionAction]])),
    createdAt: "10/03/2025",
    updatedAt: "10/03/2025",
  },
];

const initialUsers: UserAssignment[] = [
  { id: "USR-001", name: "Toby Belhome", email: "hello@tobybelhome.com", initials: "TB", color: "bg-violet-500", roles: ["super_admin"], verified: true, lastLogin: "Aujourd'hui, 14h32" },
  { id: "USR-002", name: "Sofia Martin", email: "sofia.martin@gmail.com", initials: "SM", color: "bg-rose-500", roles: ["admin"], verified: true, lastLogin: "Aujourd'hui, 09h15" },
  { id: "USR-003", name: "Karim Benzaoui", email: "karim.benz@outlook.com", initials: "KB", color: "bg-emerald-500", roles: ["moderator", "support_agent"], verified: false, lastLogin: "Hier, 21h30" },
  { id: "USR-004", name: "Lisa Kowalski", email: "lisa.k@hotmail.com", initials: "LK", color: "bg-pink-500", roles: ["support_agent"], verified: false, lastLogin: "Il y a 5 jours" },
  { id: "USR-005", name: "Nadia Boukhris", email: "nadia.b@gmail.com", initials: "NB", color: "bg-teal-500", roles: ["moderator"], verified: true, lastLogin: "Aujourd'hui, 11h00" },
  { id: "USR-006", name: "Mattias Renard", email: "mattias.r@proton.me", initials: "MR", color: "bg-indigo-500", roles: ["billing_manager"], verified: true, lastLogin: "Aujourd'hui, 15h10" },
  { id: "USR-007", name: "Hugo Petit", email: "hugo.petit@free.fr", initials: "HP", color: "bg-cyan-500", roles: [], verified: false, lastLogin: "Il y a 30 jours" },
  { id: "USR-008", name: "Amira Salah", email: "amira.s@yahoo.com", initials: "AS", color: "bg-amber-500", roles: [], verified: false, lastLogin: "Il y a 45 jours" },
];

// ─── Tabs config ──────────────────────────────────────────────────────────────

const tabs = [
  { id: "roles", label: "Rôles", icon: ShieldCheckIcon, badge: null },
  { id: "permissions", label: "Matrice", icon: KeyIcon, badge: null },
  { id: "assignment", label: "Assignation", icon: UsersIcon, badge: "8" },
  { id: "audit", label: "Audit", icon: EyeIcon, badge: null },
];

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCards({ roles, users }: { roles: Role[]; users: UserAssignment[] }) {
  const activeRoles = roles.filter(r => r.isActive).length;
  const totalPerms = roles.reduce((acc, r) => acc + Object.values(r.permissions).flat().length, 0);
  const usersWithRoles = users.filter(u => u.roles.length > 0).length;
  const multiRoleUsers = users.filter(u => u.roles.length > 1).length;

  const kpis = [
    { label: "RÔLES ACTIFS", value: activeRoles, sub: `${roles.length} au total`, icon: ShieldCheckIcon, iconColor: "text-violet-500", iconBg: "bg-violet-50 dark:bg-violet-900/20" },
    { label: "PERMISSIONS TOTALES", value: totalPerms, sub: `${allModules.length} modules`, icon: KeyIcon, iconColor: "text-blue-500", iconBg: "bg-blue-50 dark:bg-blue-900/20" },
    { label: "UTILISATEURS ASSIGNÉS", value: usersWithRoles, sub: `sur ${users.length} utilisateurs`, icon: UsersIcon, iconColor: "text-emerald-500", iconBg: "bg-emerald-50 dark:bg-emerald-900/20" },
    { label: "MULTI-RÔLES", value: multiRoleUsers, sub: "utilisateurs avec 2+ rôles", icon: SparklesIcon, iconColor: "text-amber-500", iconBg: "bg-amber-50 dark:bg-amber-900/20" },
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
  onSave,
  onClose,
}: {
  role?: Role;
  onSave: (data: { name: string; description: string; permissions: Record<string, PermissionAction[]> }) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [perms, setPerms] = useState<Record<string, PermissionAction[]>>(role?.permissions ?? { dashboard: ["view"] });
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev => {
      const next = new Set(prev);
      next.has(moduleId) ? next.delete(moduleId) : next.add(moduleId);
      return next;
    });
  };

  const toggleAction = (moduleId: string, action: PermissionAction) => {
    setPerms(prev => {
      const current = prev[moduleId] ?? [];
      const has = current.includes(action);
      let next: PermissionAction[];
      if (has) {
        next = current.filter(a => a !== action);
      } else {
        next = [...current, action];
      }
      if (next.length === 0) {
        const { [moduleId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [moduleId]: next };
    });
  };

  const toggleAllModule = (moduleId: string, actions: PermissionAction[]) => {
    setPerms(prev => {
      const current = prev[moduleId] ?? [];
      if (current.length === actions.length) {
        const { [moduleId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [moduleId]: [...actions] };
    });
  };

  const handleSave = () => {
    if (!name.trim()) { toast.error("Le nom du rôle est requis"); return; }
    onSave({ name: name.trim(), description: description.trim(), permissions: perms });
  };

  const totalPerms = Object.values(perms).flat().length;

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
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">{role ? "Modifier le rôle" : "Nouveau rôle"}</h2>
            <p className="text-sm text-muted-foreground">{totalPerms} permission(s) sélectionnée(s)</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><XIcon className="h-4 w-4" /></Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Name & Description */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Nom du rôle *</label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Content Manager" className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Description</label>
              <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Décrivez ce rôle..." className="mt-1" />
            </div>
          </div>

          {/* Permissions per module */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-semibold tracking-wider text-muted-foreground">PERMISSIONS PAR MODULE</label>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-7"
                onClick={() => {
                  if (totalPerms > 0) setPerms({});
                  else setPerms(Object.fromEntries(allModules.map(m => [m.id, m.actions])));
                }}
              >
                {totalPerms > 0 ? "Tout décocher" : "Tout cocher"}
              </Button>
            </div>

            <div className="space-y-1">
              {allModules.map(mod => {
                const isExpanded = expandedModules.has(mod.id);
                const currentActions = perms[mod.id] ?? [];
                const allChecked = currentActions.length === mod.actions.length;
                const someChecked = currentActions.length > 0 && !allChecked;

                return (
                  <div key={mod.id} className="rounded-lg border border-border/60 overflow-hidden">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleModule(mod.id)}
                      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") toggleModule(mod.id); }}
                      className="flex items-center w-full gap-3 px-3 py-2.5 hover:bg-muted/50 transition-colors text-left cursor-pointer"
                    >
                      {isExpanded ? <ChevronDownIcon className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronRightIcon className="h-3.5 w-3.5 text-muted-foreground" />}
                      <mod.moduleIcon className={`h-4 w-4 ${mod.moduleColor}`} />
                      <span className="text-sm font-medium flex-1">{mod.module}</span>
                      {/* Quick badges */}
                      <div className="flex items-center gap-1">
                        {currentActions.map(a => (
                          <span key={a} className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${actionLabels[a].color}`}>
                            {actionLabels[a].short}
                          </span>
                        ))}
                      </div>
                      {/* Select all toggle */}
                      <button
                        onClick={e => { e.stopPropagation(); toggleAllModule(mod.id, mod.actions); }}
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
                            {mod.actions.map(action => {
                              const active = currentActions.includes(action);
                              return (
                                <button
                                  key={action}
                                  onClick={() => toggleAction(mod.id, action)}
                                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                                    active
                                      ? `${actionLabels[action].color} border-transparent`
                                      : "border-border text-muted-foreground hover:border-primary/30"
                                  }`}
                                >
                                  {active ? <CheckIcon className="h-3 w-3" /> : <PlusIcon className="h-3 w-3" />}
                                  {actionLabels[action].label}
                                </button>
                              );
                            })}
                            <span className="text-[10px] text-muted-foreground self-center ml-1">{mod.description}</span>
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

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t px-6 py-4">
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button onClick={handleSave} className="gap-2"><CheckIcon className="h-4 w-4" /> {role ? "Enregistrer" : "Créer le rôle"}</Button>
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
      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un rôle..." className="pl-9" />
        </div>
        <Button onClick={onCreate} className="gap-2"><PlusIcon className="h-4 w-4" /> Nouveau rôle</Button>
      </div>

      {/* Role Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((role, i) => {
          const permCount = Object.values(role.permissions).flat().length;
          const moduleCount = Object.keys(role.permissions).length;
          const roleUsers = users.filter(u => u.roles.includes(role.id));

          return (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <Card className={`group relative overflow-hidden border-border/50 transition-all hover:shadow-lg hover:-translate-y-0.5 ${!role.isActive ? "opacity-60" : ""}`}>
                {/* Color bar */}
                <div className={`h-1.5 ${role.color}`} />

                <CardContent className="p-5">
                  {/* Header */}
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
                        <Badge className="bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 text-[10px]">Inactif</Badge>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-muted-foreground line-clamp-2">{role.description}</p>

                  {/* Stats */}
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div className="rounded-lg bg-muted/50 p-2 text-center">
                      <p className="text-lg font-bold">{roleUsers.length}</p>
                      <p className="text-[10px] text-muted-foreground">Utilisateurs</p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-2 text-center">
                      <p className="text-lg font-bold">{moduleCount}</p>
                      <p className="text-[10px] text-muted-foreground">Modules</p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-2 text-center">
                      <p className="text-lg font-bold">{permCount}</p>
                      <p className="text-[10px] text-muted-foreground">Permissions</p>
                    </div>
                  </div>

                  {/* Users avatars */}
                  {roleUsers.length > 0 && (
                    <div className="mt-3 flex items-center gap-1">
                      {roleUsers.slice(0, 4).map(u => (
                        <div key={u.id} className={`h-7 w-7 rounded-full ${u.color} flex items-center justify-center text-[10px] font-bold text-white ring-2 ring-background`}>
                          {u.initials}
                        </div>
                      ))}
                      {roleUsers.length > 4 && (
                        <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-[10px] font-medium ring-2 ring-background">
                          +{roleUsers.length - 4}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-4 flex items-center gap-1 border-t pt-3">
                    <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => onEdit(role)}>
                      <PencilIcon className="h-3 w-3" /> Modifier
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => onDuplicate(role.id)}>
                      <CopyIcon className="h-3 w-3" /> Dupliquer
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => onToggle(role.id)}>
                      {role.isActive ? <ToggleRightIcon className="h-3 w-3" /> : <ToggleLeftIcon className="h-3 w-3" />}
                      {role.isActive ? "Désactiver" : "Activer"}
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

function PermissionsMatrix({ roles }: { roles: Role[] }) {
  const activeRoles = roles.filter(r => r.isActive);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <InfoIcon className="h-4 w-4 text-blue-500" />
        <p className="text-sm text-muted-foreground">Vue complète des permissions par rôle et par module. Les cases vertes indiquent un accès autorisé.</p>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(actionLabels).map(([key, val]) => (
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
              {allModules.map((mod, idx) => (
                <tr key={mod.id} className={`border-b transition-colors hover:bg-muted/30 ${idx % 2 === 0 ? "" : "bg-muted/10"}`}>
                  <td className="sticky left-0 bg-background z-10 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <mod.moduleIcon className={`h-4 w-4 ${mod.moduleColor}`} />
                      <span className="font-medium">{mod.module}</span>
                    </div>
                  </td>
                  {activeRoles.map(role => {
                    const rolePerms = role.permissions[mod.id] ?? [];
                    return (
                      <td key={role.id} className="px-3 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-0.5 flex-wrap">
                          {mod.actions.map(action => {
                            const has = rolePerms.includes(action);
                            return (
                              <span
                                key={action}
                                className={`inline-flex h-5 w-5 items-center justify-center rounded text-[9px] font-bold transition-all ${
                                  has ? actionLabels[action].color : "bg-muted/50 text-muted-foreground/30"
                                }`}
                                title={`${actionLabels[action].label}${has ? " ✓" : " ✗"}`}
                              >
                                {actionLabels[action].short}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Tab 3: Assignment ────────────────────────────────────────────────────────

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
  const [assignModal, setAssignModal] = useState<string | null>(null); // userId

  const filtered = useMemo(() => {
    if (!search) return users;
    const q = search.toLowerCase();
    return users.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, search]);

  const activeRoles = roles.filter(r => r.isActive);

  return (
    <div className="space-y-4">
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
                  {/* Avatar */}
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

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>

                  {/* Roles */}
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

      {/* Assign Modal */}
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
              <div className="space-y-2">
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
                        <p className="text-[10px] text-muted-foreground line-clamp-1">{role.description}</p>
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

// ─── Tab 4: Audit Log ─────────────────────────────────────────────────────────

const auditLogs = [
  { id: "1", action: "Rôle créé", target: "Agent Support", user: "Toby Belhome", date: "Aujourd'hui, 14h32", icon: PlusIcon, color: "text-green-500" },
  { id: "2", action: "Permission modifiée", target: "Modérateur → +Gérer Communauté", user: "Toby Belhome", date: "Aujourd'hui, 12h10", icon: KeyIcon, color: "text-amber-500" },
  { id: "3", action: "Rôle assigné", target: "Karim Benzaoui → Agent Support", user: "Sofia Martin", date: "Hier, 16h45", icon: ArrowRightIcon, color: "text-blue-500" },
  { id: "4", action: "Rôle désactivé", target: "Lecteur", user: "Toby Belhome", date: "Hier, 09h00", icon: ToggleLeftIcon, color: "text-slate-500" },
  { id: "5", action: "Permission retirée", target: "Admin → -Gérer Rôles", user: "Toby Belhome", date: "Il y a 3 jours", icon: LockIcon, color: "text-red-500" },
  { id: "6", action: "Rôle dupliqué", target: "Modérateur → Modérateur (copie)", user: "Sofia Martin", date: "Il y a 5 jours", icon: CopyIcon, color: "text-violet-500" },
  { id: "7", action: "Rôle assigné", target: "Mattias Renard → Responsable Facturation", user: "Toby Belhome", date: "Il y a 1 semaine", icon: ArrowRightIcon, color: "text-blue-500" },
  { id: "8", action: "Rôle retiré", target: "Hugo Petit → Moderateur", user: "Sofia Martin", date: "Il y a 1 semaine", icon: XIcon, color: "text-red-500" },
];

function AuditTab() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <InfoIcon className="h-4 w-4 text-blue-500" />
        <p className="text-sm text-muted-foreground">Historique complet de toutes les modifications de rôles et permissions.</p>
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
  const [activeTab, setActiveTab] = useState("roles");
  const [roles, setRoles] = useState<Role[]>(initialRoles);
  const [users, setUsers] = useState<UserAssignment[]>(initialUsers);
  const [formModal, setFormModal] = useState<{ open: boolean; role?: Role }>({ open: false });

  // Role CRUD
  const handleSaveRole = useCallback((data: { name: string; description: string; permissions: Record<string, PermissionAction[]> }) => {
    if (formModal.role) {
      setRoles(prev => prev.map(r => r.id === formModal.role!.id ? { ...r, ...data, updatedAt: "Aujourd'hui" } : r));
      toast.success(`Rôle "${data.name}" mis à jour`);
    } else {
      const slug = data.name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
      const colors = ["bg-gradient-to-r from-cyan-500 to-blue-500", "bg-gradient-to-r from-pink-500 to-rose-500", "bg-gradient-to-r from-lime-500 to-green-500"];
      const newRole: Role = {
        id: `custom_${Date.now()}`,
        name: data.name,
        slug,
        description: data.description,
        color: colors[roles.length % colors.length],
        icon: ShieldIcon,
        isSystem: false,
        isActive: true,
        usersCount: 0,
        permissions: data.permissions,
        createdAt: "Aujourd'hui",
        updatedAt: "Aujourd'hui",
      };
      setRoles(prev => [...prev, newRole]);
      toast.success(`Rôle "${data.name}" créé`);
    }
    setFormModal({ open: false });
  }, [formModal.role, roles.length]);

  const handleDeleteRole = useCallback((id: string) => {
    const role = roles.find(r => r.id === id);
    if (role?.isSystem) { toast.error("Impossible de supprimer un rôle système"); return; }
    setRoles(prev => prev.filter(r => r.id !== id));
    setUsers(prev => prev.map(u => ({ ...u, roles: u.roles.filter(r => r !== id) })));
    toast.success("Rôle supprimé");
  }, [roles]);

  const handleToggleRole = useCallback((id: string) => {
    setRoles(prev => prev.map(r => r.id === id ? { ...r, isActive: !r.isActive } : r));
  }, []);

  const handleDuplicateRole = useCallback((id: string) => {
    const original = roles.find(r => r.id === id);
    if (!original) return;
    const newRole: Role = {
      ...original,
      id: `copy_${Date.now()}`,
      name: `${original.name} (copie)`,
      slug: `${original.slug}-copie`,
      isSystem: false,
      usersCount: 0,
      createdAt: "Aujourd'hui",
      updatedAt: "Aujourd'hui",
    };
    setRoles(prev => [...prev, newRole]);
    toast.success(`Rôle "${original.name}" dupliqué`);
  }, [roles]);

  // Assignment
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

  return (
    <div className="space-y-6">
      {/* Header */}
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

      {/* KPIs */}
      <KpiCards roles={roles} users={users} />

      {/* Tabs */}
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
              {tab.badge && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-[10px] font-bold text-primary">
                  {tab.badge}
                </span>
              )}
              {activeTab === tab.id && (
                <motion.div layoutId="roles-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-primary rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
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
          {activeTab === "permissions" && <PermissionsMatrix roles={roles} />}
          {activeTab === "assignment" && (
            <AssignmentTab users={users} roles={roles} onAssign={handleAssign} onRemoveRole={handleRemoveRole} />
          )}
          {activeTab === "audit" && <AuditTab />}
        </motion.div>
      </AnimatePresence>

      {/* Form Modal */}
      <AnimatePresence>
        {formModal.open && (
          <RoleFormModal
            role={formModal.role}
            onSave={handleSaveRole}
            onClose={() => setFormModal({ open: false })}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
