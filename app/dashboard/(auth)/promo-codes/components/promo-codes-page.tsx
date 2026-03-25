"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  TagIcon,
  PlusIcon,
  SearchIcon,
  CopyIcon,
  CheckIcon,
  TrashIcon,
  PencilIcon,
  MoreHorizontalIcon,
  ArrowUpDownIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  CalendarIcon,
  PercentIcon,
  DollarSignIcon,
  ZapIcon,
  UsersIcon,
  EyeIcon,
  DownloadIcon,
  SparklesIcon,
  RefreshCwIcon,
  GiftIcon,
  ClockIcon,
  ShieldCheckIcon,
  TargetIcon,
  BarChart3Icon,
  XIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FilterIcon,
  ToggleLeftIcon,
  ToggleRightIcon,
  InfinityIcon,
  AlertTriangleIcon,
  CheckCircle2Icon,
  PauseCircleIcon,
  TimerIcon,
  CrownIcon,
  ShareIcon,
  HashIcon,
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

type PromoStatus = "active" | "inactive" | "expired" | "scheduled";
type DiscountType = "percentage" | "fixed";
type PromoTarget = "all" | "new_users" | "returning" | "premium" | "specific";

interface PromoCode {
  id: string;
  code: string;
  description: string;
  discount: number;
  type: DiscountType;
  maxUsage: number | null; // null = unlimited
  currentUsage: number;
  validFrom: string;
  validUntil: string;
  status: PromoStatus;
  target: PromoTarget;
  minPurchase: number | null;
  maxDiscount: number | null; // cap for percentage discounts
  createdAt: string;
  createdBy: string;
  tags: string[];
  conversions: number; // users who actually completed purchase
  revenue: number; // revenue generated
}

interface UsageEntry {
  user: string;
  date: string;
  amount: number;
  plan: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const initialCodes: PromoCode[] = [
  {
    id: "1", code: "HAZEM100", description: "Code VIP exclusif — 100€ de réduction", discount: 100, type: "fixed",
    maxUsage: null, currentUsage: 12, validFrom: "2026-01-03", validUntil: "2026-12-31", status: "active",
    target: "all", minPurchase: 200, maxDiscount: null, createdAt: "2026-01-01", createdBy: "Admin",
    tags: ["VIP", "Exclusif"], conversions: 10, revenue: 2400,
  },
  {
    id: "2", code: "SUMMER2026", description: "Promo été — 20% de réduction sur tous les plans", discount: 20, type: "percentage",
    maxUsage: 500, currentUsage: 142, validFrom: "2026-03-01", validUntil: "2026-09-30", status: "active",
    target: "all", minPurchase: null, maxDiscount: 50, createdAt: "2026-02-15", createdBy: "Admin",
    tags: ["Été", "Campagne"], conversions: 128, revenue: 6400,
  },
  {
    id: "3", code: "WELCOME10", description: "Bienvenue — 10% pour les nouveaux inscrits", discount: 10, type: "percentage",
    maxUsage: 1000, currentUsage: 389, validFrom: "2026-01-15", validUntil: "2026-12-31", status: "active",
    target: "new_users", minPurchase: null, maxDiscount: 30, createdAt: "2026-01-10", createdBy: "Admin",
    tags: ["Onboarding", "Nouveaux"], conversions: 312, revenue: 9360,
  },
  {
    id: "4", code: "BLACKFRIDAY", description: "Black Friday — 50% de réduction exceptionnelle", discount: 50, type: "percentage",
    maxUsage: 950, currentUsage: 950, validFrom: "2025-11-20", validUntil: "2025-11-30", status: "expired",
    target: "all", minPurchase: null, maxDiscount: 100, createdAt: "2025-11-15", createdBy: "Admin",
    tags: ["Black Friday", "Événement"], conversions: 876, revenue: 43800,
  },
  {
    id: "5", code: "VIP2026", description: "Accès Premium — 30% pour membres fidèles", discount: 30, type: "percentage",
    maxUsage: 50, currentUsage: 0, validFrom: "2026-03-01", validUntil: "2026-06-01", status: "inactive",
    target: "premium", minPurchase: 100, maxDiscount: 80, createdAt: "2026-02-20", createdBy: "Admin",
    tags: ["Premium", "Fidélité"], conversions: 0, revenue: 0,
  },
  {
    id: "6", code: "LOYALTY5EUR", description: "Fidélité — 5€ offerts après 6 mois d'abonnement", discount: 5, type: "fixed",
    maxUsage: 200, currentUsage: 67, validFrom: "2026-02-10", validUntil: "2026-08-10", status: "active",
    target: "returning", minPurchase: null, maxDiscount: null, createdAt: "2026-02-01", createdBy: "Admin",
    tags: ["Fidélité", "Rétention"], conversions: 61, revenue: 1830,
  },
  {
    id: "7", code: "LAUNCH2026", description: "Lancement nouvelle fonctionnalité", discount: 25, type: "percentage",
    maxUsage: 300, currentUsage: 0, validFrom: "2026-04-01", validUntil: "2026-04-30", status: "scheduled",
    target: "all", minPurchase: null, maxDiscount: 60, createdAt: "2026-03-20", createdBy: "Admin",
    tags: ["Lancement", "Produit"], conversions: 0, revenue: 0,
  },
  {
    id: "8", code: "REFER50", description: "Parrainage — 50% pour le filleul", discount: 50, type: "percentage",
    maxUsage: null, currentUsage: 234, validFrom: "2026-01-01", validUntil: "2026-12-31", status: "active",
    target: "new_users", minPurchase: null, maxDiscount: 100, createdAt: "2025-12-20", createdBy: "Admin",
    tags: ["Parrainage", "Croissance"], conversions: 198, revenue: 9900,
  },
];

const recentUsage: UsageEntry[] = [
  { user: "Sofia M.", date: "Il y a 5 min", amount: 29.99, plan: "Pro Mensuel" },
  { user: "Hugo P.", date: "Il y a 12 min", amount: 49.99, plan: "Pro Annuel" },
  { user: "Lisa K.", date: "Il y a 34 min", amount: 9.99, plan: "Starter" },
  { user: "Mattias R.", date: "Il y a 1h", amount: 99.99, plan: "Enterprise" },
  { user: "Nadia B.", date: "Il y a 2h", amount: 29.99, plan: "Pro Mensuel" },
];

// ─── Config ───────────────────────────────────────────────────────────────────

const statusConfig: Record<PromoStatus, { label: string; color: string; bg: string; icon: typeof CheckCircle2Icon }> = {
  active: { label: "Actif", color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/30", icon: CheckCircle2Icon },
  inactive: { label: "Inactif", color: "text-slate-500 dark:text-slate-400", bg: "bg-slate-50 dark:bg-slate-800/50", icon: PauseCircleIcon },
  expired: { label: "Expiré", color: "text-red-500 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", icon: AlertTriangleIcon },
  scheduled: { label: "Planifié", color: "text-blue-500 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/30", icon: TimerIcon },
};

const targetConfig: Record<PromoTarget, { label: string; icon: typeof UsersIcon }> = {
  all: { label: "Tous", icon: UsersIcon },
  new_users: { label: "Nouveaux", icon: SparklesIcon },
  returning: { label: "Fidèles", icon: RefreshCwIcon },
  premium: { label: "Premium", icon: CrownIcon },
  specific: { label: "Spécifique", icon: TargetIcon },
};

// ─── Code Generator ───────────────────────────────────────────────────────────

function generateCode(prefix: string = ""): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = prefix;
  for (let i = 0; i < (prefix ? 6 : 8); i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// ─── KPI Cards ────────────────────────────────────────────────────────────────

function KpiCards({ codes }: { codes: PromoCode[] }) {
  const activeCodes = codes.filter(c => c.status === "active").length;
  const totalRedemptions = codes.reduce((sum, c) => sum + c.currentUsage, 0);
  const expiredCodes = codes.filter(c => c.status === "expired").length;
  const totalRevenue = codes.reduce((sum, c) => sum + c.revenue, 0);
  const nearMaxCodes = codes.filter(c => c.maxUsage && c.currentUsage / c.maxUsage > 0.8).length;

  const kpis = [
    {
      title: "CODES ACTIFS",
      value: activeCodes.toString(),
      sub: `${nearMaxCodes} sur ${codes.length} codes proches du max`,
      icon: TagIcon,
      iconBg: "bg-primary/10",
      iconColor: "text-primary",
      trend: null as null | { value: string; up: boolean },
      progress: { current: activeCodes, total: codes.length },
    },
    {
      title: "UTILISATIONS RÉUSSIES",
      value: totalRedemptions.toLocaleString("fr-FR"),
      sub: "Plus que le mois dernier",
      icon: CheckCircle2Icon,
      iconBg: "bg-emerald-50 dark:bg-emerald-900/30",
      iconColor: "text-emerald-500",
      trend: { value: "+18.5%", up: true },
      progress: null,
    },
    {
      title: "CODES EXPIRÉS",
      value: expiredCodes.toString(),
      sub: "Codes passé la date d'expiration",
      icon: AlertTriangleIcon,
      iconBg: "bg-red-50 dark:bg-red-900/30",
      iconColor: "text-red-500",
      trend: null,
      progress: null,
      badge: expiredCodes > 0 ? expiredCodes.toString() : null,
    },
    {
      title: "REVENUS GÉNÉRÉS",
      value: totalRevenue.toLocaleString("fr-FR") + "€",
      sub: "Revenus totaux via codes promo",
      icon: TrendingUpIcon,
      iconBg: "bg-amber-50 dark:bg-amber-900/30",
      iconColor: "text-amber-500",
      trend: { value: "+12.7%", up: true },
      progress: null,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {kpis.map((kpi, i) => (
        <motion.div
          key={kpi.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08, duration: 0.4 }}
        >
          <Card className="relative overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{kpi.title}</p>
                  <p className="text-2xl font-bold tracking-tight">{kpi.value}</p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${kpi.iconBg} relative`}>
                  <kpi.icon className={`h-5 w-5 ${kpi.iconColor}`} />
                  {"badge" in kpi && kpi.badge && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                      {kpi.badge}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                {kpi.trend && (
                  <span className={`flex items-center gap-0.5 text-xs font-medium ${kpi.trend.up ? "text-emerald-600" : "text-red-500"}`}>
                    {kpi.trend.up ? <TrendingUpIcon className="h-3 w-3" /> : <TrendingDownIcon className="h-3 w-3" />}
                    {kpi.trend.value}
                  </span>
                )}
                <span className="text-xs text-muted-foreground">{kpi.sub}</span>
              </div>
              {kpi.progress && (
                <div className="mt-3">
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-primary"
                      initial={{ width: 0 }}
                      animate={{ width: `${(kpi.progress.current / kpi.progress.total) * 100}%` }}
                      transition={{ delay: 0.5, duration: 0.8 }}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Create / Edit Dialog ─────────────────────────────────────────────────────

interface CodeFormData {
  code: string;
  description: string;
  discount: number;
  type: DiscountType;
  maxUsage: string;
  validFrom: string;
  validUntil: string;
  target: PromoTarget;
  minPurchase: string;
  maxDiscount: string;
  tags: string;
}

function emptyForm(): CodeFormData {
  return {
    code: "", description: "", discount: 10, type: "percentage",
    maxUsage: "", validFrom: new Date().toISOString().slice(0, 10),
    validUntil: "", target: "all", minPurchase: "", maxDiscount: "", tags: "",
  };
}

function CreateEditDialog({
  open, onClose, onSave, editingCode
}: {
  open: boolean;
  onClose: () => void;
  onSave: (code: PromoCode) => void;
  editingCode: PromoCode | null;
}) {
  const isEditing = !!editingCode;
  const [form, setForm] = useState<CodeFormData>(() => {
    if (editingCode) {
      return {
        code: editingCode.code,
        description: editingCode.description,
        discount: editingCode.discount,
        type: editingCode.type,
        maxUsage: editingCode.maxUsage?.toString() ?? "",
        validFrom: editingCode.validFrom,
        validUntil: editingCode.validUntil,
        target: editingCode.target,
        minPurchase: editingCode.minPurchase?.toString() ?? "",
        maxDiscount: editingCode.maxDiscount?.toString() ?? "",
        tags: editingCode.tags.join(", "),
      };
    }
    return emptyForm();
  });
  const [step, setStep] = useState(0);

  const handleGenerate = () => {
    setForm(prev => ({ ...prev, code: generateCode() }));
  };

  const handleSave = () => {
    if (!form.code || !form.validUntil || form.discount <= 0) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }
    const now = new Date().toISOString().slice(0, 10);
    const status: PromoStatus = form.validFrom > now ? "scheduled" : "active";
    const newCode: PromoCode = {
      id: editingCode?.id ?? Date.now().toString(),
      code: form.code.toUpperCase(),
      description: form.description,
      discount: form.discount,
      type: form.type,
      maxUsage: form.maxUsage ? parseInt(form.maxUsage) : null,
      currentUsage: editingCode?.currentUsage ?? 0,
      validFrom: form.validFrom,
      validUntil: form.validUntil,
      status: editingCode?.status ?? status,
      target: form.target,
      minPurchase: form.minPurchase ? parseFloat(form.minPurchase) : null,
      maxDiscount: form.maxDiscount ? parseFloat(form.maxDiscount) : null,
      createdAt: editingCode?.createdAt ?? now,
      createdBy: "Admin",
      tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
      conversions: editingCode?.conversions ?? 0,
      revenue: editingCode?.revenue ?? 0,
    };
    onSave(newCode);
    onClose();
  };

  if (!open) return null;

  const steps = [
    { label: "Code & Réduction", icon: TagIcon },
    { label: "Conditions", icon: ShieldCheckIcon },
    { label: "Confirmation", icon: CheckCircle2Icon },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-lg mx-4 rounded-2xl bg-background border shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">{isEditing ? "Modifier le code" : "Créer un code promo"}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isEditing ? "Modifier les paramètres du code promotionnel." : "Configurez un nouveau code promotionnel pour vos utilisateurs."}
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-muted transition-colors">
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Stepper */}
        <div className="flex items-center gap-1 px-6 pt-4 pb-2">
          {steps.map((s, i) => (
            <div key={s.label} className="flex items-center gap-1 flex-1">
              <div className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${i <= step ? "text-primary" : "text-muted-foreground/50"}`}>
                <div className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition-all ${
                  i < step ? "bg-primary text-white" : i === step ? "bg-primary/10 text-primary ring-2 ring-primary/20" : "bg-muted text-muted-foreground"
                }`}>
                  {i < step ? <CheckIcon className="h-3 w-3" /> : i + 1}
                </div>
                <span className="hidden sm:inline">{s.label}</span>
              </div>
              {i < steps.length - 1 && (
                <div className={`flex-1 h-0.5 rounded-full mx-1 transition-colors ${i < step ? "bg-primary" : "bg-muted"}`} />
              )}
            </div>
          ))}
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-4 min-h-[260px]">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div key="step0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                {/* Code */}
                <div>
                  <label className="text-sm font-medium">Code promo *</label>
                  <div className="flex gap-2 mt-1.5">
                    <Input
                      value={form.code}
                      onChange={e => setForm(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                      placeholder="Ex: SUMMER2026"
                      className="font-mono uppercase"
                    />
                    <Button variant="outline" size="sm" onClick={handleGenerate} className="shrink-0 gap-1.5">
                      <SparklesIcon className="h-3.5 w-3.5" />
                      Générer
                    </Button>
                  </div>
                </div>
                {/* Discount */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium">Réduction *</label>
                    <Input
                      type="number"
                      value={form.discount}
                      onChange={e => setForm(prev => ({ ...prev, discount: parseFloat(e.target.value) || 0 }))}
                      min={0}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Type</label>
                    <Select value={form.type} onValueChange={(v: DiscountType) => setForm(prev => ({ ...prev, type: v }))}>
                      <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">Pourcentage (%)</SelectItem>
                        <SelectItem value="fixed">Montant fixe (€)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {/* Description */}
                <div>
                  <label className="text-sm font-medium">Description</label>
                  <Textarea
                    value={form.description}
                    onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Description interne du code..."
                    rows={2}
                    className="mt-1.5 resize-none"
                  />
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                {/* Dates */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium">Date de début *</label>
                    <Input type="date" value={form.validFrom} onChange={e => setForm(prev => ({ ...prev, validFrom: e.target.value }))} className="mt-1.5" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Date d&apos;expiration *</label>
                    <Input type="date" value={form.validUntil} onChange={e => setForm(prev => ({ ...prev, validUntil: e.target.value }))} className="mt-1.5" />
                  </div>
                </div>
                {/* Usage & Target */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium">Utilisation max</label>
                    <Input type="number" value={form.maxUsage} onChange={e => setForm(prev => ({ ...prev, maxUsage: e.target.value }))} placeholder="∞ Illimité" className="mt-1.5" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Public cible</label>
                    <Select value={form.target} onValueChange={(v: PromoTarget) => setForm(prev => ({ ...prev, target: v }))}>
                      <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous les utilisateurs</SelectItem>
                        <SelectItem value="new_users">Nouveaux inscrits</SelectItem>
                        <SelectItem value="returning">Utilisateurs fidèles</SelectItem>
                        <SelectItem value="premium">Membres Premium</SelectItem>
                        <SelectItem value="specific">Groupe spécifique</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {/* Min purchase & Max discount */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium">Achat minimum (€)</label>
                    <Input type="number" value={form.minPurchase} onChange={e => setForm(prev => ({ ...prev, minPurchase: e.target.value }))} placeholder="Aucun" className="mt-1.5" />
                  </div>
                  {form.type === "percentage" && (
                    <div>
                      <label className="text-sm font-medium">Réduction max (€)</label>
                      <Input type="number" value={form.maxDiscount} onChange={e => setForm(prev => ({ ...prev, maxDiscount: e.target.value }))} placeholder="Aucun plafond" className="mt-1.5" />
                    </div>
                  )}
                </div>
                {/* Tags */}
                <div>
                  <label className="text-sm font-medium">Tags</label>
                  <Input
                    value={form.tags}
                    onChange={e => setForm(prev => ({ ...prev, tags: e.target.value }))}
                    placeholder="Été, Campagne, VIP (séparés par virgule)"
                    className="mt-1.5"
                  />
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                      <TagIcon className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-mono text-lg font-bold">{form.code || "CODE"}</p>
                      <p className="text-sm text-muted-foreground">{form.description || "Pas de description"}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="rounded-lg bg-background p-2.5 border">
                      <p className="text-[10px] text-muted-foreground uppercase">Réduction</p>
                      <p className="font-semibold">{form.discount}{form.type === "percentage" ? "%" : "€"}</p>
                    </div>
                    <div className="rounded-lg bg-background p-2.5 border">
                      <p className="text-[10px] text-muted-foreground uppercase">Limite</p>
                      <p className="font-semibold">{form.maxUsage || "Illimité"}</p>
                    </div>
                    <div className="rounded-lg bg-background p-2.5 border">
                      <p className="text-[10px] text-muted-foreground uppercase">Validité</p>
                      <p className="font-semibold text-xs">{form.validFrom} → {form.validUntil || "?"}</p>
                    </div>
                    <div className="rounded-lg bg-background p-2.5 border">
                      <p className="text-[10px] text-muted-foreground uppercase">Cible</p>
                      <p className="font-semibold">{targetConfig[form.target].label}</p>
                    </div>
                  </div>
                  {form.tags && (
                    <div className="flex flex-wrap gap-1.5">
                      {form.tags.split(",").map(t => t.trim()).filter(Boolean).map(tag => (
                        <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-900/20 p-3">
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2Icon className="h-3.5 w-3.5" />
                    {isEditing ? "Le code sera mis à jour immédiatement." : "Le code sera créé et activé selon les dates configurées."}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t px-6 py-4">
          <Button variant="ghost" size="sm" onClick={() => step > 0 ? setStep(step - 1) : onClose()} className="gap-1">
            <ChevronLeftIcon className="h-3.5 w-3.5" />
            {step > 0 ? "Retour" : "Annuler"}
          </Button>
          {step < 2 ? (
            <Button size="sm" onClick={() => {
              if (step === 0 && (!form.code || form.discount <= 0)) {
                toast.error("Code et réduction sont obligatoires");
                return;
              }
              if (step === 1 && !form.validUntil) {
                toast.error("La date d'expiration est obligatoire");
                return;
              }
              setStep(step + 1);
            }} className="gap-1">
              Suivant
              <ChevronRightIcon className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button size="sm" onClick={handleSave} className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white">
              <CheckIcon className="h-3.5 w-3.5" />
              {isEditing ? "Enregistrer" : "Créer le code"}
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ─── Code Detail Panel ────────────────────────────────────────────────────────

function CodeDetailPanel({ code, onClose, onStatusChange }: {
  code: PromoCode;
  onClose: () => void;
  onStatusChange: (id: string, status: PromoStatus) => void;
}) {
  const st = statusConfig[code.status];
  const tg = targetConfig[code.target];
  const usagePercent = code.maxUsage ? Math.round((code.currentUsage / code.maxUsage) * 100) : null;
  const conversionRate = code.currentUsage > 0 ? Math.round((code.conversions / code.currentUsage) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="w-full lg:w-[420px] shrink-0 border-l bg-background overflow-y-auto"
    >
      <div className="p-5 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <p className="font-mono text-xl font-bold">{code.code}</p>
            <p className="text-sm text-muted-foreground mt-0.5">{code.description}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-muted transition-colors">
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Status + Discount */}
        <div className="flex items-center gap-2">
          <Badge className={`${st.bg} ${st.color} border-0`}>
            <st.icon className="h-3 w-3 mr-1" />
            {st.label}
          </Badge>
          <Badge variant="secondary" className="font-mono font-bold">
            {code.type === "percentage" ? <PercentIcon className="h-3 w-3 mr-1" /> : <DollarSignIcon className="h-3 w-3 mr-1" />}
            {code.discount}{code.type === "percentage" ? "%" : "€"}
          </Badge>
          <Badge variant="outline" className="gap-1">
            <tg.icon className="h-3 w-3" />
            {tg.label}
          </Badge>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border p-3 text-center">
            <p className="text-lg font-bold">{code.currentUsage}</p>
            <p className="text-[10px] text-muted-foreground uppercase">Utilisations</p>
          </div>
          <div className="rounded-xl border p-3 text-center">
            <p className="text-lg font-bold">{conversionRate}%</p>
            <p className="text-[10px] text-muted-foreground uppercase">Conversion</p>
          </div>
          <div className="rounded-xl border p-3 text-center">
            <p className="text-lg font-bold">{code.revenue.toLocaleString("fr-FR")}€</p>
            <p className="text-[10px] text-muted-foreground uppercase">Revenus</p>
          </div>
        </div>

        {/* Usage progress */}
        {usagePercent !== null && (
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-muted-foreground">Utilisation</span>
              <span className="font-medium">{code.currentUsage} / {code.maxUsage}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${usagePercent > 90 ? "bg-red-500" : usagePercent > 70 ? "bg-amber-500" : "bg-primary"}`}
                initial={{ width: 0 }}
                animate={{ width: `${usagePercent}%` }}
                transition={{ duration: 0.6 }}
              />
            </div>
            {usagePercent > 80 && (
              <p className="text-[10px] text-amber-600 mt-1 flex items-center gap-1">
                <AlertTriangleIcon className="h-3 w-3" />
                {usagePercent >= 100 ? "Limite atteinte" : "Approche de la limite"}
              </p>
            )}
          </div>
        )}

        {/* Details grid */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Détails</p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg bg-muted/40 p-2.5">
              <p className="text-[10px] text-muted-foreground">Début</p>
              <p className="font-medium">{new Date(code.validFrom).toLocaleDateString("fr-FR")}</p>
            </div>
            <div className="rounded-lg bg-muted/40 p-2.5">
              <p className="text-[10px] text-muted-foreground">Expiration</p>
              <p className="font-medium">{new Date(code.validUntil).toLocaleDateString("fr-FR")}</p>
            </div>
            <div className="rounded-lg bg-muted/40 p-2.5">
              <p className="text-[10px] text-muted-foreground">Achat min.</p>
              <p className="font-medium">{code.minPurchase ? code.minPurchase + "€" : "Aucun"}</p>
            </div>
            <div className="rounded-lg bg-muted/40 p-2.5">
              <p className="text-[10px] text-muted-foreground">Plafond</p>
              <p className="font-medium">{code.maxDiscount ? code.maxDiscount + "€" : "Aucun"}</p>
            </div>
          </div>
        </div>

        {/* Tags */}
        {code.tags.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Tags</p>
            <div className="flex flex-wrap gap-1.5">
              {code.tags.map(tag => (
                <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
              ))}
            </div>
          </div>
        )}

        {/* Recent usage */}
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Dernières utilisations</p>
          <div className="space-y-2">
            {recentUsage.slice(0, 4).map((u, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg border p-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {u.user.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium text-xs">{u.user}</p>
                    <p className="text-[10px] text-muted-foreground">{u.date}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium">{u.amount}€</p>
                  <p className="text-[10px] text-muted-foreground">{u.plan}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2 pt-2 border-t">
          {code.status === "active" && (
            <Button variant="outline" className="w-full gap-2" onClick={() => { onStatusChange(code.id, "inactive"); toast.success("Code désactivé"); }}>
              <PauseCircleIcon className="h-4 w-4" />
              Désactiver
            </Button>
          )}
          {code.status === "inactive" && (
            <Button variant="outline" className="w-full gap-2" onClick={() => { onStatusChange(code.id, "active"); toast.success("Code activé"); }}>
              <CheckCircle2Icon className="h-4 w-4" />
              Activer
            </Button>
          )}
          <Button variant="outline" className="w-full gap-2 text-muted-foreground">
            <ShareIcon className="h-4 w-4" />
            Partager le code
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function PromoCodesPage() {
  const [codes, setCodes] = useState<PromoCode[]>(initialCodes);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | PromoStatus>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | DiscountType>("all");
  const [sortBy, setSortBy] = useState<"code" | "discount" | "usage" | "validFrom" | "validUntil">("code");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [showCreate, setShowCreate] = useState(false);
  const [editingCode, setEditingCode] = useState<PromoCode | null>(null);
  const [selectedCode, setSelectedCode] = useState<PromoCode | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const perPage = 6;

  // Filter + sort
  const filtered = useMemo(() => {
    let list = [...codes];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(c => c.code.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || c.tags.some(t => t.toLowerCase().includes(q)));
    }
    if (statusFilter !== "all") list = list.filter(c => c.status === statusFilter);
    if (typeFilter !== "all") list = list.filter(c => c.type === typeFilter);
    list.sort((a, b) => {
      let cmp = 0;
      switch (sortBy) {
        case "code": cmp = a.code.localeCompare(b.code); break;
        case "discount": cmp = a.discount - b.discount; break;
        case "usage": cmp = a.currentUsage - b.currentUsage; break;
        case "validFrom": cmp = a.validFrom.localeCompare(b.validFrom); break;
        case "validUntil": cmp = a.validUntil.localeCompare(b.validUntil); break;
      }
      return sortDir === "desc" ? -cmp : cmp;
    });
    return list;
  }, [codes, search, statusFilter, typeFilter, sortBy, sortDir]);

  const paged = filtered.slice(page * perPage, (page + 1) * perPage);
  const totalPages = Math.ceil(filtered.length / perPage);

  const handleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortBy(col); setSortDir("asc"); }
  };

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    toast.success(`Code ${code} copié !`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveCode = (newCode: PromoCode) => {
    setCodes(prev => {
      const exists = prev.find(c => c.id === newCode.id);
      if (exists) return prev.map(c => c.id === newCode.id ? newCode : c);
      return [newCode, ...prev];
    });
    setSelectedCode(null);
    toast.success(editingCode ? "Code mis à jour" : `Code ${newCode.code} créé !`);
    setEditingCode(null);
  };

  const handleDelete = (id: string) => {
    setCodes(prev => prev.filter(c => c.id !== id));
    if (selectedCode?.id === id) setSelectedCode(null);
    toast.success("Code supprimé");
  };

  const handleBulkAction = (action: "activate" | "deactivate" | "delete") => {
    setCodes(prev => {
      if (action === "delete") return prev.filter(c => !selectedIds.has(c.id));
      return prev.map(c => selectedIds.has(c.id) ? { ...c, status: action === "activate" ? "active" as const : "inactive" as const } : c);
    });
    toast.success(`${selectedIds.size} code(s) ${action === "delete" ? "supprimés" : action === "activate" ? "activés" : "désactivés"}`);
    setSelectedIds(new Set());
  };

  const handleStatusChange = (id: string, status: PromoStatus) => {
    setCodes(prev => prev.map(c => c.id === id ? { ...c, status } : c));
    if (selectedCode?.id === id) setSelectedCode(prev => prev ? { ...prev, status } : null);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIds.size === paged.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(paged.map(c => c.id)));
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <TagIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Codes Promo</h1>
            <p className="text-sm text-muted-foreground">Créez, gérez et analysez vos codes promotionnels.</p>
          </div>
        </div>
        <Button onClick={() => { setEditingCode(null); setShowCreate(true); }} className="gap-2">
          <PlusIcon className="h-4 w-4" />
          Créer un code promo
        </Button>
      </motion.div>

      {/* KPIs */}
      <KpiCards codes={codes} />

      {/* Main content */}
      <div className="flex gap-0 overflow-hidden rounded-xl border bg-background">
        {/* Table section */}
        <div className="flex-1 min-w-0">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 max-w-xs">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={e => { setSearch(e.target.value); setPage(0); }}
                  placeholder="Filtrer les codes promo..."
                  className="pl-9 h-9"
                />
              </div>
              <Select value={statusFilter} onValueChange={(v: "all" | PromoStatus) => { setStatusFilter(v); setPage(0); }}>
                <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="Statut" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="active">Actif</SelectItem>
                  <SelectItem value="inactive">Inactif</SelectItem>
                  <SelectItem value="expired">Expiré</SelectItem>
                  <SelectItem value="scheduled">Planifié</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={(v: "all" | DiscountType) => { setTypeFilter(v); setPage(0); }}>
                <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous types</SelectItem>
                  <SelectItem value="percentage">Pourcentage</SelectItem>
                  <SelectItem value="fixed">Montant fixe</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {/* Bulk actions */}
            <AnimatePresence>
              {selectedIds.size > 0 && (
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{selectedIds.size} sélectionné(s)</span>
                  <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={() => handleBulkAction("activate")}>
                    <CheckCircle2Icon className="h-3 w-3" /> Activer
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={() => handleBulkAction("deactivate")}>
                    <PauseCircleIcon className="h-3 w-3" /> Désactiver
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 text-xs gap-1 text-red-500 hover:text-red-600" onClick={() => handleBulkAction("delete")}>
                    <TrashIcon className="h-3 w-3" /> Supprimer
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-left">
                  <th className="p-3 w-10">
                    <input
                      type="checkbox"
                      checked={paged.length > 0 && selectedIds.size === paged.length}
                      onChange={toggleAll}
                      className="rounded border-muted-foreground/30"
                    />
                  </th>
                  {[
                    { key: "code" as const, label: "Code" },
                    { key: "discount" as const, label: "Discount" },
                    { key: "usage" as const, label: "Usage" },
                    { key: "validFrom" as const, label: "Valid From" },
                    { key: "validUntil" as const, label: "Valid Until" },
                  ].map(col => (
                    <th key={col.key} className="p-3 font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors" onClick={() => handleSort(col.key)}>
                      <div className="flex items-center gap-1">
                        {col.label}
                        <ArrowUpDownIcon className={`h-3 w-3 ${sortBy === col.key ? "text-primary" : "opacity-30"}`} />
                      </div>
                    </th>
                  ))}
                  <th className="p-3 font-medium text-muted-foreground">Status</th>
                  <th className="p-3 w-10"></th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {paged.map((code, i) => {
                    const st = statusConfig[code.status];
                    const usagePct = code.maxUsage ? (code.currentUsage / code.maxUsage) * 100 : null;
                    const isSelected = selectedIds.has(code.id);
                    return (
                      <motion.tr
                        key={code.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className={`border-b cursor-pointer transition-colors hover:bg-muted/30 ${isSelected ? "bg-primary/5" : ""} ${selectedCode?.id === code.id ? "bg-primary/10" : ""}`}
                        onClick={() => setSelectedCode(code)}
                      >
                        <td className="p-3" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={isSelected} onChange={() => toggleSelect(code.id)} className="rounded border-muted-foreground/30" />
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold">{code.code}</span>
                            <button
                              onClick={e => { e.stopPropagation(); handleCopy(code.code, code.id); }}
                              className="rounded p-1 hover:bg-muted transition-colors"
                            >
                              {copiedId === code.id ? <CheckIcon className="h-3 w-3 text-emerald-500" /> : <CopyIcon className="h-3 w-3 text-muted-foreground" />}
                            </button>
                          </div>
                        </td>
                        <td className="p-3">
                          <Badge variant="secondary" className="font-mono">
                            {code.type === "percentage" ? `${code.discount}%` : `${code.discount}€`}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2 min-w-[120px]">
                            <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  usagePct === null ? "bg-primary/50 w-1/3" : usagePct > 90 ? "bg-red-500" : usagePct > 70 ? "bg-amber-500" : "bg-primary"
                                }`}
                                style={usagePct !== null ? { width: `${Math.min(usagePct, 100)}%` } : undefined}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                              {code.currentUsage} / {code.maxUsage ?? "∞"}
                            </span>
                          </div>
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">{new Date(code.validFrom).toLocaleDateString("fr-FR")}</td>
                        <td className="p-3 text-xs text-muted-foreground">{new Date(code.validUntil).toLocaleDateString("fr-FR")}</td>
                        <td className="p-3">
                          <Badge className={`${st.bg} ${st.color} border-0 text-[11px]`}>
                            {st.label}
                          </Badge>
                        </td>
                        <td className="p-3" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center gap-1">
                            <button
                              className="rounded p-1.5 hover:bg-muted transition-colors"
                              onClick={() => { setEditingCode(code); setShowCreate(true); }}
                            >
                              <PencilIcon className="h-3.5 w-3.5 text-muted-foreground" />
                            </button>
                            <button
                              className="rounded p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                              onClick={() => handleDelete(code.id)}
                            >
                              <TrashIcon className="h-3.5 w-3.5 text-red-400" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>

          {/* Empty state */}
          {paged.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <TagIcon className="h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">Aucun code trouvé</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Essayez de modifier vos filtres ou créez un nouveau code.</p>
            </div>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between border-t px-4 py-3">
            <p className="text-xs text-muted-foreground">
              {selectedIds.size} sur {filtered.length} sélectionné(s)
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="h-8" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
                <ChevronLeftIcon className="h-3.5 w-3.5" />
              </Button>
              <span className="text-xs text-muted-foreground">
                Page {page + 1} sur {Math.max(totalPages, 1)}
              </span>
              <Button variant="outline" size="sm" className="h-8" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
                <ChevronRightIcon className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Detail panel */}
        <AnimatePresence>
          {selectedCode && (
            <CodeDetailPanel
              key={selectedCode.id}
              code={selectedCode}
              onClose={() => setSelectedCode(null)}
              onStatusChange={handleStatusChange}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Recent activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">Dernières utilisations</CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">Activité en temps réel</p>
                </div>
                <Badge variant="outline" className="gap-1 text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  En direct
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {recentUsage.map((entry, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {entry.user.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{entry.user}</p>
                      <p className="text-[11px] text-muted-foreground">{entry.plan}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{entry.amount}€</p>
                    <p className="text-[11px] text-muted-foreground">{entry.date}</p>
                  </div>
                </motion.div>
              ))}
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-5">
          <Card className="h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Astuces & Bonnes pratiques</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { icon: SparklesIcon, color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-900/30", title: "Codes limités", desc: "Les codes à durée limitée convertissent 3x mieux que les permanents." },
                { icon: TargetIcon, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-900/30", title: "Cibler les nouveaux", desc: "Les codes 'Nouveaux inscrits' ont un taux de conversion de 67%." },
                { icon: GiftIcon, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-900/30", title: "Parrainage", desc: "Offrez un code au parrain ET au filleul pour maximiser la viralité." },
                { icon: BarChart3Icon, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-900/30", title: "Analysez", desc: "Surveillez le taux de conversion, pas seulement le nombre d'utilisations." },
                { icon: ClockIcon, color: "text-rose-500", bg: "bg-rose-50 dark:bg-rose-900/30", title: "Planifiez", desc: "Programmez les codes à l'avance pour les événements (Black Friday, Noël...)." },
              ].map((tip, i) => (
                <motion.div
                  key={tip.title}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.08 }}
                  className="flex items-start gap-3 rounded-lg border p-3"
                >
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tip.bg}`}>
                    <tip.icon className={`h-4 w-4 ${tip.color}`} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold">{tip.title}</p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">{tip.desc}</p>
                  </div>
                </motion.div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Create/Edit dialog */}
      <AnimatePresence>
        {showCreate && (
          <CreateEditDialog
            open={showCreate}
            onClose={() => { setShowCreate(false); setEditingCode(null); }}
            onSave={handleSaveCode}
            editingCode={editingCode}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
