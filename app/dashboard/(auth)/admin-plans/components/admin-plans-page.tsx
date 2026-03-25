"use client";

import React, { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  LayoutGridIcon,
  PlusIcon,
  XIcon,
  CheckIcon,
  PencilIcon,
  Trash2Icon,
  ArchiveIcon,
  EyeIcon,
  EyeOffIcon,
  CrownIcon,
  ZapIcon,
  SparklesIcon,
  RocketIcon,
  StarIcon,
  ShieldCheckIcon,
  UsersIcon,
  ClockIcon,
  RefreshCwIcon,
  AlertTriangleIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  CopyIcon,
  ToggleLeftIcon,
  ToggleRightIcon,
  InfinityIcon,
  GaugeIcon,
  BellIcon,
  SettingsIcon,
  DollarSignIcon,
  PercentIcon,
  CalendarIcon,
  TagIcon,
  LockIcon,
  GlobeIcon,
  DatabaseIcon,
  MessageSquareIcon,
  ImageIcon,
  BrainCircuitIcon,
  HardDriveIcon,
  MailIcon,
  SearchIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowUpDownIcon,
  FilterIcon,
  BarChart3Icon,
  LayersIcon,
  CircleDollarSignIcon,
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

type PlanStatus = "active" | "archived" | "draft";
type PlanVisibility = "public" | "private";
type BillingCycle = "monthly" | "quarterly" | "yearly" | "lifetime";
type QuotaType = "ai_chat" | "ai_images" | "storage" | "automations" | "email" | "api_calls" | "workspaces" | "members";
type RuleAction = "discount" | "override" | "addon" | "trial_extension";

interface PlanQuota {
  id: string;
  type: QuotaType;
  limit: number | null; // null = unlimited
  used: number;
  resetPeriod: "monthly" | "daily" | "never";
  notifyAt: number; // percentage threshold for notification
}

interface PricingRule {
  id: string;
  name: string;
  description: string;
  action: RuleAction;
  value: number;
  planId: string;
  planName: string;
  conditions: string;
  active: boolean;
  validFrom?: string;
  validUntil?: string;
  usageCount: number;
}

interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: React.ElementType;
  color: string;
  gradient: string;
  price: Record<BillingCycle, number | null>;
  status: PlanStatus;
  visibility: PlanVisibility;
  trial: number; // days
  features: string[];
  quotas: PlanQuota[];
  subscribers: number;
  revenue: number;
  popular: boolean;
  limitPerHour: number | null;
  createdAt: string;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const statusConfig: Record<PlanStatus, { label: string; color: string; bg: string; dot: string }> = {
  active: { label: "Actif", color: "text-green-600", bg: "bg-green-50 dark:bg-green-900/30", dot: "bg-green-500" },
  archived: { label: "Archivé", color: "text-slate-500", bg: "bg-slate-50 dark:bg-slate-900/30", dot: "bg-slate-400" },
  draft: { label: "Brouillon", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/30", dot: "bg-blue-500" },
};

const quotaConfig: Record<QuotaType, { label: string; icon: React.ElementType; unit: string; color: string }> = {
  ai_chat: { label: "AI Chat", icon: BrainCircuitIcon, unit: "requêtes", color: "text-violet-500" },
  ai_images: { label: "AI Images", icon: ImageIcon, unit: "générations", color: "text-blue-500" },
  storage: { label: "Stockage", icon: HardDriveIcon, unit: "Go", color: "text-emerald-500" },
  automations: { label: "Automatisations", icon: ZapIcon, unit: "workflows", color: "text-amber-500" },
  email: { label: "Emails", icon: MailIcon, unit: "emails/mois", color: "text-rose-500" },
  api_calls: { label: "Appels API", icon: DatabaseIcon, unit: "appels/jour", color: "text-cyan-500" },
  workspaces: { label: "Workspaces", icon: LayoutGridIcon, unit: "espaces", color: "text-indigo-500" },
  members: { label: "Membres", icon: UsersIcon, unit: "utilisateurs", color: "text-teal-500" },
};

const ruleActionConfig: Record<RuleAction, { label: string; color: string; bg: string }> = {
  discount: { label: "Réduction", color: "text-green-600", bg: "bg-green-50 dark:bg-green-900/30" },
  override: { label: "Override prix", color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-900/30" },
  addon: { label: "Add-on", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/30" },
  trial_extension: { label: "Extension trial", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/30" },
};

const cycleLabels: Record<BillingCycle, string> = {
  monthly: "Mensuel",
  quarterly: "Trimestriel",
  yearly: "Annuel",
  lifetime: "À vie",
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const mockPlans: Plan[] = [
  {
    id: "plan-free", name: "Free", slug: "free", description: "Découvrez Jaido gratuitement avec les fonctionnalités de base.",
    icon: StarIcon, color: "text-slate-500", gradient: "from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900",
    price: { monthly: 0, quarterly: 0, yearly: 0, lifetime: null },
    status: "active", visibility: "public", trial: 0, popular: false, limitPerHour: 10, createdAt: "01/01/2025",
    features: ["5 requêtes AI/jour", "1 workspace", "500 Mo stockage", "Support communautaire"],
    quotas: [
      { id: "q1", type: "ai_chat", limit: 150, used: 0, resetPeriod: "monthly", notifyAt: 80 },
      { id: "q2", type: "ai_images", limit: 10, used: 0, resetPeriod: "monthly", notifyAt: 80 },
      { id: "q3", type: "storage", limit: 0.5, used: 0, resetPeriod: "never", notifyAt: 90 },
      { id: "q4", type: "workspaces", limit: 1, used: 0, resetPeriod: "never", notifyAt: 100 },
      { id: "q5", type: "members", limit: 1, used: 0, resetPeriod: "never", notifyAt: 100 },
    ],
    subscribers: 3420, revenue: 0,
  },
  {
    id: "plan-starter", name: "Starter", slug: "starter", description: "Idéal pour les freelances et petites équipes.",
    icon: RocketIcon, color: "text-blue-500", gradient: "from-blue-50 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30",
    price: { monthly: 9, quarterly: 24, yearly: 89, lifetime: null },
    status: "active", visibility: "public", trial: 14, popular: false, limitPerHour: 30, createdAt: "01/01/2025",
    features: ["100 requêtes AI/jour", "3 workspaces", "5 Go stockage", "Support email", "Automatisations basiques"],
    quotas: [
      { id: "q6", type: "ai_chat", limit: 3000, used: 0, resetPeriod: "monthly", notifyAt: 80 },
      { id: "q7", type: "ai_images", limit: 100, used: 0, resetPeriod: "monthly", notifyAt: 80 },
      { id: "q8", type: "storage", limit: 5, used: 0, resetPeriod: "never", notifyAt: 90 },
      { id: "q9", type: "automations", limit: 10, used: 0, resetPeriod: "never", notifyAt: 80 },
      { id: "q10", type: "workspaces", limit: 3, used: 0, resetPeriod: "never", notifyAt: 100 },
      { id: "q11", type: "members", limit: 5, used: 0, resetPeriod: "never", notifyAt: 100 },
    ],
    subscribers: 1245, revenue: 11205,
  },
  {
    id: "plan-pro", name: "Pro", slug: "pro", description: "Pour les équipes qui veulent aller plus loin avec l'IA.",
    icon: ZapIcon, color: "text-violet-500", gradient: "from-violet-50 to-purple-100 dark:from-violet-900/30 dark:to-purple-900/30",
    price: { monthly: 29, quarterly: 79, yearly: 290, lifetime: null },
    status: "active", visibility: "public", trial: 14, popular: true, limitPerHour: 100, createdAt: "01/01/2025",
    features: ["Requêtes AI illimitées", "10 workspaces", "25 Go stockage", "Support prioritaire", "Automatisations avancées", "API access"],
    quotas: [
      { id: "q12", type: "ai_chat", limit: null, used: 0, resetPeriod: "monthly", notifyAt: 0 },
      { id: "q13", type: "ai_images", limit: 500, used: 0, resetPeriod: "monthly", notifyAt: 80 },
      { id: "q14", type: "storage", limit: 25, used: 0, resetPeriod: "never", notifyAt: 90 },
      { id: "q15", type: "automations", limit: 50, used: 0, resetPeriod: "never", notifyAt: 80 },
      { id: "q16", type: "api_calls", limit: 10000, used: 0, resetPeriod: "daily", notifyAt: 80 },
      { id: "q17", type: "workspaces", limit: 10, used: 0, resetPeriod: "never", notifyAt: 100 },
      { id: "q18", type: "members", limit: 25, used: 0, resetPeriod: "never", notifyAt: 100 },
    ],
    subscribers: 876, revenue: 25404,
  },
  {
    id: "plan-enterprise", name: "Enterprise", slug: "enterprise", description: "Solution complète pour les grandes organisations.",
    icon: CrownIcon, color: "text-amber-500", gradient: "from-amber-50 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30",
    price: { monthly: 99, quarterly: 269, yearly: 990, lifetime: 4990 },
    status: "active", visibility: "public", trial: 30, popular: false, limitPerHour: null, createdAt: "01/01/2025",
    features: ["Tout illimité", "Workspaces illimités", "100 Go stockage", "Support dédié 24/7", "SSO & SAML", "SLA 99.9%", "API illimitée", "Manager dédié"],
    quotas: [
      { id: "q19", type: "ai_chat", limit: null, used: 0, resetPeriod: "monthly", notifyAt: 0 },
      { id: "q20", type: "ai_images", limit: null, used: 0, resetPeriod: "monthly", notifyAt: 0 },
      { id: "q21", type: "storage", limit: 100, used: 0, resetPeriod: "never", notifyAt: 90 },
      { id: "q22", type: "automations", limit: null, used: 0, resetPeriod: "never", notifyAt: 0 },
      { id: "q23", type: "api_calls", limit: null, used: 0, resetPeriod: "daily", notifyAt: 0 },
      { id: "q24", type: "workspaces", limit: null, used: 0, resetPeriod: "never", notifyAt: 0 },
      { id: "q25", type: "members", limit: null, used: 0, resetPeriod: "never", notifyAt: 0 },
    ],
    subscribers: 142, revenue: 14058,
  },
  {
    id: "plan-beta", name: "Beta Tester", slug: "beta", description: "Accès anticipé aux nouvelles fonctionnalités.",
    icon: SparklesIcon, color: "text-pink-500", gradient: "from-pink-50 to-rose-100 dark:from-pink-900/30 dark:to-rose-900/30",
    price: { monthly: 0, quarterly: null, yearly: null, lifetime: null },
    status: "draft", visibility: "private", trial: 0, popular: false, limitPerHour: 50, createdAt: "15/03/2026",
    features: ["Accès aux features beta", "5 workspaces", "10 Go stockage", "Feedback prioritaire"],
    quotas: [
      { id: "q26", type: "ai_chat", limit: 5000, used: 0, resetPeriod: "monthly", notifyAt: 80 },
      { id: "q27", type: "ai_images", limit: 200, used: 0, resetPeriod: "monthly", notifyAt: 80 },
      { id: "q28", type: "storage", limit: 10, used: 0, resetPeriod: "never", notifyAt: 90 },
    ],
    subscribers: 0, revenue: 0,
  },
];

const mockRules: PricingRule[] = [
  { id: "rule-1", name: "Early Bird -20%", description: "Réduction pour les 100 premiers inscrits du mois", action: "discount", value: 20, planId: "plan-pro", planName: "Pro", conditions: "100 premiers inscrits/mois", active: true, validFrom: "01/03/2026", validUntil: "31/03/2026", usageCount: 67 },
  { id: "rule-2", name: "Annuel -15%", description: "Réduction automatique pour abonnement annuel", action: "discount", value: 15, planId: "plan-pro", planName: "Pro", conditions: "Cycle = Annuel", active: true, usageCount: 234 },
  { id: "rule-3", name: "Étudiant override", description: "Prix fixe pour les comptes étudiants vérifiés", action: "override", value: 14.99, planId: "plan-pro", planName: "Pro", conditions: "Compte étudiant vérifié", active: true, usageCount: 89 },
  { id: "rule-4", name: "Storage addon 50Go", description: "50 Go de stockage supplémentaire", action: "addon", value: 4.99, planId: "plan-pro", planName: "Pro", conditions: "Ajout optionnel", active: true, usageCount: 156 },
  { id: "rule-5", name: "Trial 60 jours", description: "Extension de la période d'essai à 60 jours", action: "trial_extension", value: 60, planId: "plan-enterprise", planName: "Enterprise", conditions: "Entreprise > 50 employés", active: false, usageCount: 12 },
  { id: "rule-6", name: "ONG -50%", description: "Tarif préférentiel pour les organisations à but non lucratif", action: "discount", value: 50, planId: "plan-enterprise", planName: "Enterprise", conditions: "Statut ONG vérifié", active: true, usageCount: 8 },
];

// ─── Plan Card ────────────────────────────────────────────────────────────────

function PlanCard({
  plan,
  onEdit,
  onAction,
}: {
  plan: Plan;
  onEdit: () => void;
  onAction: (action: string) => void;
}) {
  const st = statusConfig[plan.status];
  const Icon = plan.icon;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <Card className={`relative overflow-hidden hover:shadow-lg transition-all ${plan.popular ? "ring-2 ring-primary" : ""}`}>
        {plan.popular && (
          <div className="absolute top-3 right-3 z-10">
            <Badge className="bg-primary text-primary-foreground gap-1 text-[10px]"><StarIcon className="h-3 w-3" /> Populaire</Badge>
          </div>
        )}

        {/* Gradient header */}
        <div className={`bg-gradient-to-br ${plan.gradient} p-5 border-b`}>
          <div className="flex items-start gap-3">
            <div className={`rounded-xl bg-background/80 p-2.5 shadow-sm ${plan.color}`}>
              <Icon className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold">{plan.name}</h3>
                <Badge variant="outline" className={`${st.bg} ${st.color} border-0 text-[10px]`}>
                  <span className={`mr-1 h-1.5 w-1.5 rounded-full inline-block ${st.dot}`} />{st.label}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">{plan.description}</p>
            </div>
          </div>

          {/* Price */}
          <div className="mt-4 flex items-baseline gap-1">
            {plan.price.monthly !== null ? (
              <>
                <span className="text-3xl font-bold">{plan.price.monthly}€</span>
                <span className="text-sm text-muted-foreground">/mois</span>
              </>
            ) : (
              <span className="text-lg font-medium text-muted-foreground">Sur devis</span>
            )}
          </div>
          {plan.price.yearly !== null && plan.price.yearly > 0 && (
            <p className="text-xs text-muted-foreground mt-1">{plan.price.yearly}€/an · {plan.price.quarterly}€/trim</p>
          )}
        </div>

        <CardContent className="p-5 space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center rounded-lg bg-muted/50 p-2">
              <p className="text-lg font-bold">{plan.subscribers.toLocaleString()}</p>
              <p className="text-[10px] text-muted-foreground uppercase">Abonnés</p>
            </div>
            <div className="text-center rounded-lg bg-muted/50 p-2">
              <p className="text-lg font-bold">{plan.revenue > 0 ? `${(plan.revenue / 1000).toFixed(1)}k€` : "—"}</p>
              <p className="text-[10px] text-muted-foreground uppercase">Revenus</p>
            </div>
            <div className="text-center rounded-lg bg-muted/50 p-2">
              <p className="text-lg font-bold">{plan.trial > 0 ? `${plan.trial}j` : "—"}</p>
              <p className="text-[10px] text-muted-foreground uppercase">Trial</p>
            </div>
          </div>

          {/* Key quotas */}
          <div className="space-y-2">
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Quotas principaux</p>
            {plan.quotas.slice(0, 4).map(q => {
              const cfg = quotaConfig[q.type];
              return (
                <div key={q.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <cfg.icon className={`h-3.5 w-3.5 ${cfg.color}`} />
                    <span className="text-muted-foreground">{cfg.label}</span>
                  </div>
                  <span className="font-medium">
                    {q.limit === null ? <InfinityIcon className="h-4 w-4 inline text-green-500" /> : `${q.limit.toLocaleString()} ${cfg.unit}`}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Visibility + Rate limit */}
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="gap-1 text-[10px]">
              {plan.visibility === "public" ? <GlobeIcon className="h-3 w-3" /> : <LockIcon className="h-3 w-3" />}
              {plan.visibility === "public" ? "Public" : "Privé"}
            </Badge>
            {plan.limitPerHour && (
              <Badge variant="outline" className="gap-1 text-[10px]">
                <GaugeIcon className="h-3 w-3" /> {plan.limitPerHour} req/h
              </Badge>
            )}
            {plan.price.lifetime && (
              <Badge variant="outline" className="gap-1 text-[10px] bg-amber-50 text-amber-600 dark:bg-amber-900/20 border-0">
                <InfinityIcon className="h-3 w-3" /> {plan.price.lifetime}€ à vie
              </Badge>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2 border-t">
            <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={onEdit}>
              <PencilIcon className="h-3.5 w-3.5" /> Modifier
            </Button>
            {plan.status === "active" ? (
              <Button size="sm" variant="outline" className="gap-1 text-amber-600" onClick={() => onAction("archive")}>
                <ArchiveIcon className="h-3.5 w-3.5" />
              </Button>
            ) : plan.status === "draft" ? (
              <Button size="sm" variant="outline" className="gap-1 text-green-600" onClick={() => onAction("activate")}>
                <CheckIcon className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button size="sm" variant="outline" className="gap-1 text-green-600" onClick={() => onAction("restore")}>
                <RefreshCwIcon className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button size="sm" variant="outline" className="gap-1" onClick={() => onAction("duplicate")}>
              <CopyIcon className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="outline" className="gap-1" onClick={() => onAction(plan.visibility === "public" ? "make-private" : "make-public")}>
              {plan.visibility === "public" ? <EyeOffIcon className="h-3.5 w-3.5" /> : <EyeIcon className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Plan Form Modal ──────────────────────────────────────────────────────────

function PlanFormModal({
  plan,
  onClose,
  onSave,
}: {
  plan?: Plan;
  onClose: () => void;
  onSave: (data: Partial<Plan>) => void;
}) {
  const [form, setForm] = useState({
    name: plan?.name || "",
    description: plan?.description || "",
    priceMonthly: plan?.price.monthly?.toString() || "0",
    priceQuarterly: plan?.price.quarterly?.toString() || "",
    priceYearly: plan?.price.yearly?.toString() || "",
    priceLifetime: plan?.price.lifetime?.toString() || "",
    trial: plan?.trial?.toString() || "0",
    visibility: plan?.visibility || "public" as PlanVisibility,
    limitPerHour: plan?.limitPerHour?.toString() || "",
    features: plan?.features.join("\n") || "",
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-background border shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-background p-5">
          <div>
            <h3 className="text-lg font-semibold">{plan ? `Modifier ${plan.name}` : "Créer un plan"}</h3>
            <p className="text-sm text-muted-foreground">Configurez les détails et tarification</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><XIcon className="h-4 w-4" /></Button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-2">
              <label className="text-sm font-medium">Nom du plan</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ex: Pro Plus" />
            </div>
            <div className="space-y-1.5 col-span-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description courte du plan..." className="min-h-[60px]" />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Tarification</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Mensuel (€)", key: "priceMonthly" },
                { label: "Trimestriel (€)", key: "priceQuarterly" },
                { label: "Annuel (€)", key: "priceYearly" },
                { label: "À vie (€)", key: "priceLifetime" },
              ].map(item => (
                <div key={item.key} className="space-y-1">
                  <label className="text-xs text-muted-foreground">{item.label}</label>
                  <Input type="number" value={(form as Record<string, string>)[item.key]} onChange={(e) => setForm({ ...form, [item.key]: e.target.value })} placeholder="—" />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Trial (jours)</label>
              <Input type="number" value={form.trial} onChange={(e) => setForm({ ...form, trial: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Limite/heure</label>
              <Input type="number" value={form.limitPerHour} onChange={(e) => setForm({ ...form, limitPerHour: e.target.value })} placeholder="∞" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Visibilité</label>
              <div className="flex gap-1">
                {(["public", "private"] as const).map(v => (
                  <button key={v} onClick={() => setForm({ ...form, visibility: v })} className={`flex-1 rounded-lg border p-2 text-xs font-medium transition-all ${form.visibility === v ? "border-primary bg-primary/5" : "hover:border-primary/30"}`}>
                    {v === "public" ? <><GlobeIcon className="h-3 w-3 inline mr-1" />Public</> : <><LockIcon className="h-3 w-3 inline mr-1" />Privé</>}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Fonctionnalités <span className="text-muted-foreground font-normal">(une par ligne)</span></label>
            <Textarea value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder={"Requêtes AI illimitées\n10 workspaces\n25 Go stockage"} className="min-h-[100px] font-mono text-xs" />
          </div>
        </div>

        <div className="sticky bottom-0 flex justify-end gap-2 border-t bg-background p-5">
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button onClick={() => {
            if (!form.name) { toast.error("Le nom est requis"); return; }
            onSave({
              name: form.name,
              description: form.description,
              price: {
                monthly: form.priceMonthly ? Number(form.priceMonthly) : 0,
                quarterly: form.priceQuarterly ? Number(form.priceQuarterly) : null,
                yearly: form.priceYearly ? Number(form.priceYearly) : null,
                lifetime: form.priceLifetime ? Number(form.priceLifetime) : null,
              },
              trial: Number(form.trial) || 0,
              visibility: form.visibility,
              limitPerHour: form.limitPerHour ? Number(form.limitPerHour) : null,
              features: form.features.split("\n").filter(Boolean),
            });
          }}>
            {plan ? "Enregistrer" : "Créer le plan"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type ActiveTab = "plans" | "rules" | "quotas";

export function AdminPlansPage() {
  const [plans, setPlans] = useState(mockPlans);
  const [rules, setRules] = useState(mockRules);
  const [activeTab, setActiveTab] = useState<ActiveTab>("plans");
  const [showForm, setShowForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | undefined>();
  const [filterStatus, setFilterStatus] = useState("all");
  const [ruleSearch, setRuleSearch] = useState("");
  const [ruleFilter, setRuleFilter] = useState("all");

  const filteredPlans = useMemo(() => {
    if (filterStatus === "all") return plans;
    return plans.filter(p => p.status === filterStatus);
  }, [plans, filterStatus]);

  const filteredRules = useMemo(() => {
    let list = [...rules];
    if (ruleSearch) {
      const q = ruleSearch.toLowerCase();
      list = list.filter(r => r.name.toLowerCase().includes(q) || r.planName.toLowerCase().includes(q));
    }
    if (ruleFilter !== "all") list = list.filter(r => r.action === ruleFilter);
    return list;
  }, [rules, ruleSearch, ruleFilter]);

  const handlePlanAction = useCallback((planId: string, action: string) => {
    setPlans(prev => prev.map(p => {
      if (p.id !== planId) return p;
      switch (action) {
        case "archive": return { ...p, status: "archived" as const };
        case "activate": return { ...p, status: "active" as const };
        case "restore": return { ...p, status: "active" as const };
        case "make-private": return { ...p, visibility: "private" as const };
        case "make-public": return { ...p, visibility: "public" as const };
        case "duplicate":
          const dup: Plan = { ...p, id: `plan-${Date.now()}`, name: `${p.name} (copie)`, slug: `${p.slug}-copy`, status: "draft", subscribers: 0, revenue: 0 };
          setPlans(prev2 => [...prev2, dup]);
          toast.success("Plan dupliqué");
          return p;
        default: return p;
      }
    }));
    const labels: Record<string, string> = { archive: "archivé", activate: "activé", restore: "restauré", "make-private": "passé en privé", "make-public": "passé en public" };
    if (labels[action]) toast.success(`Plan ${labels[action]}`);
  }, []);

  const handleSavePlan = (data: Partial<Plan>) => {
    if (editingPlan) {
      setPlans(prev => prev.map(p => p.id === editingPlan.id ? { ...p, ...data } : p));
      toast.success("Plan modifié");
    } else {
      const newPlan: Plan = {
        id: `plan-${Date.now()}`,
        name: data.name || "",
        slug: (data.name || "").toLowerCase().replace(/\s+/g, "-"),
        description: data.description || "",
        icon: SparklesIcon,
        color: "text-primary",
        gradient: "from-primary/10 to-violet-100 dark:from-primary/20 dark:to-violet-900/30",
        price: data.price || { monthly: 0, quarterly: null, yearly: null, lifetime: null },
        status: "draft",
        visibility: data.visibility || "private",
        trial: data.trial || 0,
        features: data.features || [],
        quotas: [],
        subscribers: 0,
        revenue: 0,
        popular: false,
        limitPerHour: data.limitPerHour || null,
        createdAt: new Date().toLocaleDateString("fr-FR"),
      };
      setPlans(prev => [...prev, newPlan]);
      toast.success("Plan créé");
    }
    setShowForm(false);
    setEditingPlan(undefined);
  };

  const handleToggleRule = (ruleId: string) => {
    setRules(prev => prev.map(r => r.id === ruleId ? { ...r, active: !r.active } : r));
    toast.success("Règle mise à jour");
  };

  // KPIs
  const totalSubscribers = plans.filter(p => p.status === "active").reduce((s, p) => s + p.subscribers, 0);
  const totalMRR = plans.filter(p => p.status === "active").reduce((s, p) => s + (p.price.monthly || 0) * p.subscribers, 0);
  const activePlans = plans.filter(p => p.status === "active").length;

  const tabs = [
    { id: "plans" as const, label: "Plans", icon: LayersIcon, badge: activePlans },
    { id: "rules" as const, label: "Règles de tarification", icon: CircleDollarSignIcon, badge: rules.filter(r => r.active).length },
    { id: "quotas" as const, label: "Quotas & Limites", icon: GaugeIcon },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2.5"><LayoutGridIcon className="h-6 w-6 text-primary" /></div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">Gestion des Plans</h1>
              <Badge variant="outline" className="bg-primary/5">Admin</Badge>
            </div>
            <p className="text-sm text-muted-foreground">Créez et configurez les plans d&apos;abonnement, quotas et règles de tarification</p>
          </div>
        </div>
        <Button size="sm" className="gap-1.5" onClick={() => { setEditingPlan(undefined); setShowForm(true); }}>
          <PlusIcon className="h-4 w-4" /> Nouveau plan
        </Button>
      </motion.div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "ABONNÉS ACTIFS", value: totalSubscribers.toLocaleString(), icon: UsersIcon, color: "text-primary", trend: "+8.2%", sub: "vs mois dernier" },
          { label: "MRR ESTIMÉ", value: `${(totalMRR / 1000).toFixed(1)}k€`, icon: TrendingUpIcon, color: "text-green-500", trend: "+12.5%", sub: "Monthly Recurring Revenue" },
          { label: "PLANS ACTIFS", value: activePlans.toString(), icon: LayoutGridIcon, color: "text-violet-500", trend: `${plans.filter(p => p.status === "draft").length} brouillons`, sub: "" },
        ].map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{kpi.label}</p>
                    <p className="text-2xl font-bold tracking-tight">{kpi.value}</p>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-green-500"><TrendingUpIcon className="inline h-3 w-3" /> {kpi.trend}</span>
                      {kpi.sub && <span className="text-xs text-muted-foreground">{kpi.sub}</span>}
                    </div>
                  </div>
                  <div className={`rounded-xl p-2.5 bg-muted/50 ${kpi.color}`}><kpi.icon className="h-5 w-5" /></div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Tabs */}
      <div className="border-b">
        <div className="flex gap-0">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`relative flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors ${activeTab === tab.id ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}>
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {tab.badge !== undefined && <span className="ml-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">{tab.badge}</span>}
              {activeTab === tab.id && <motion.div layoutId="plans-tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ─── Plans Tab ─────────────────────────────────────────── */}
        {activeTab === "plans" && (
          <motion.div key="plans" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="flex items-center gap-2">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[150px] h-9 text-sm"><SelectValue placeholder="Statut" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  {Object.entries(statusConfig).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <span className="text-xs text-muted-foreground">{filteredPlans.length} plan(s)</span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredPlans.map(plan => (
                <PlanCard key={plan.id} plan={plan} onEdit={() => { setEditingPlan(plan); setShowForm(true); }} onAction={(action) => handlePlanAction(plan.id, action)} />
              ))}
            </div>
          </motion.div>
        )}

        {/* ─── Pricing Rules Tab ─────────────────────────────────── */}
        {activeTab === "rules" && (
          <motion.div key="rules" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                  <div className="relative flex-1">
                    <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="Rechercher une règle..." value={ruleSearch} onChange={(e) => setRuleSearch(e.target.value)} className="pl-9" />
                  </div>
                  <Select value={ruleFilter} onValueChange={setRuleFilter}>
                    <SelectTrigger className="w-[160px] h-9 text-sm"><SelectValue placeholder="Type" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les types</SelectItem>
                      {Object.entries(ruleActionConfig).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3">
              {filteredRules.map((rule, i) => {
                const actionCfg = ruleActionConfig[rule.action];
                return (
                  <motion.div key={rule.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Card className={`transition-all ${!rule.active ? "opacity-60" : ""}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <button onClick={() => handleToggleRule(rule.id)} className={`mt-0.5 shrink-0 rounded-full p-1 transition-colors ${rule.active ? "text-green-500" : "text-muted-foreground"}`}>
                            {rule.active ? <ToggleRightIcon className="h-6 w-6" /> : <ToggleLeftIcon className="h-6 w-6" />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-semibold text-sm">{rule.name}</h4>
                              <Badge variant="outline" className={`${actionCfg.bg} ${actionCfg.color} border-0 text-[10px]`}>{actionCfg.label}</Badge>
                              <Badge variant="outline" className="text-[10px]">{rule.planName}</Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">{rule.description}</p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1"><FilterIcon className="h-3 w-3" /> {rule.conditions}</span>
                              <span className="flex items-center gap-1"><UsersIcon className="h-3 w-3" /> {rule.usageCount} utilisations</span>
                              {rule.validFrom && <span className="flex items-center gap-1"><CalendarIcon className="h-3 w-3" /> {rule.validFrom} → {rule.validUntil}</span>}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-lg font-bold">
                              {rule.action === "discount" ? `-${rule.value}%` : rule.action === "trial_extension" ? `${rule.value}j` : `${rule.value}€`}
                            </p>
                            <p className="text-[10px] text-muted-foreground">{actionCfg.label}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ─── Quotas Tab ────────────────────────────────────────── */}
        {activeTab === "quotas" && (
          <motion.div key="quotas" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
            {/* Quota comparison table */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Comparaison des quotas par plan</CardTitle>
                <p className="text-sm text-muted-foreground">Vue d&apos;ensemble de toutes les limites</p>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Ressource</th>
                        {plans.filter(p => p.status === "active").map(p => (
                          <th key={p.id} className="px-4 py-3 text-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                            <div className="flex items-center justify-center gap-1.5">
                              <p.icon className={`h-3.5 w-3.5 ${p.color}`} />
                              {p.name}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(Object.keys(quotaConfig) as QuotaType[]).map(type => {
                        const cfg = quotaConfig[type];
                        return (
                          <tr key={type} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <cfg.icon className={`h-4 w-4 ${cfg.color}`} />
                                <span className="text-sm font-medium">{cfg.label}</span>
                              </div>
                            </td>
                            {plans.filter(p => p.status === "active").map(p => {
                              const quota = p.quotas.find(q => q.type === type);
                              return (
                                <td key={p.id} className="px-4 py-3 text-center">
                                  {quota ? (
                                    quota.limit === null ? (
                                      <Badge variant="outline" className="bg-green-50 text-green-600 dark:bg-green-900/20 border-0 text-[10px]">
                                        <InfinityIcon className="h-3 w-3 mr-1" /> Illimité
                                      </Badge>
                                    ) : (
                                      <span className="text-sm font-medium">{quota.limit.toLocaleString()} <span className="text-muted-foreground font-normal">{cfg.unit}</span></span>
                                    )
                                  ) : (
                                    <span className="text-xs text-muted-foreground">—</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                      {/* Rate limit row */}
                      <tr className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <GaugeIcon className="h-4 w-4 text-orange-500" />
                            <span className="text-sm font-medium">Rate limit</span>
                          </div>
                        </td>
                        {plans.filter(p => p.status === "active").map(p => (
                          <td key={p.id} className="px-4 py-3 text-center">
                            {p.limitPerHour ? (
                              <span className="text-sm font-medium">{p.limitPerHour} <span className="text-muted-foreground font-normal">req/h</span></span>
                            ) : (
                              <Badge variant="outline" className="bg-green-50 text-green-600 dark:bg-green-900/20 border-0 text-[10px]">
                                <InfinityIcon className="h-3 w-3 mr-1" /> Illimité
                              </Badge>
                            )}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Notification thresholds */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <BellIcon className="h-4 w-4 text-amber-500" />
                  <CardTitle className="text-base">Seuils de notification</CardTitle>
                </div>
                <p className="text-sm text-muted-foreground">Alertes automatiques quand un utilisateur atteint un pourcentage de sa limite</p>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {plans.filter(p => p.status === "active").map(plan => (
                    <div key={plan.id} className="rounded-lg border p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <plan.icon className={`h-4 w-4 ${plan.color}`} />
                        <h4 className="text-sm font-semibold">{plan.name}</h4>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {plan.quotas.filter(q => q.notifyAt > 0).map(q => {
                          const cfg = quotaConfig[q.type];
                          return (
                            <div key={q.id} className="flex items-center gap-2 rounded-md bg-muted/30 p-2">
                              <cfg.icon className={`h-3.5 w-3.5 ${cfg.color} shrink-0`} />
                              <div className="min-w-0">
                                <p className="text-xs font-medium truncate">{cfg.label}</p>
                                <p className="text-[10px] text-muted-foreground">Alerte à {q.notifyAt}%</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Tips */}
            <Card className="border-dashed">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-violet-50 dark:bg-violet-900/20 p-2">
                    <SparklesIcon className="h-5 w-5 text-violet-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold mb-1">Bonnes pratiques</h4>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      <li>- Proposez un plan Free pour maximiser les inscriptions et la conversion</li>
                      <li>- Les essais de 14 jours convertissent 3x mieux que les essais de 7 jours</li>
                      <li>- Gardez 3-4 plans maximum pour éviter la paralysie de choix</li>
                      <li>- Le plan annuel devrait offrir 15-20% de réduction vs mensuel</li>
                      <li>- Utilisez les règles de tarification pour les promotions temporaires sans modifier les plans</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Form Modal */}
      <AnimatePresence>
        {showForm && <PlanFormModal plan={editingPlan} onClose={() => { setShowForm(false); setEditingPlan(undefined); }} onSave={handleSavePlan} />}
      </AnimatePresence>
    </div>
  );
}
