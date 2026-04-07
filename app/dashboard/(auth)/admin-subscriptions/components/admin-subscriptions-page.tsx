"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ZapIcon,
  SearchIcon,
  XIcon,
  CheckIcon,
  UsersIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowUpDownIcon,
  EyeIcon,
  CreditCardIcon,
  CalendarIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  RefreshCwIcon,
  BanIcon,
  PlayIcon,
  PauseIcon,
  ClockIcon,
  AlertTriangleIcon,
  DownloadIcon,
  FilterIcon,
  SparklesIcon,
  ArrowRightIcon,
  InfoIcon,
  GiftIcon,
  ShieldCheckIcon,
  CrownIcon,
  StarIcon,
  RocketIcon,
  HistoryIcon,
  MailIcon,
  BadgeCheckIcon,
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

type SubStatus = "active" | "pending" | "cancelled" | "expired" | "paused" | "trial";
type SubPlan = "free" | "starter" | "pro" | "enterprise";
type BillingCycle = "monthly" | "quarterly" | "yearly" | "lifetime";

interface Subscription {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userInitials: string;
  userColor: string;
  userVerified: boolean;
  plan: SubPlan;
  status: SubStatus;
  price: number;
  cycle: BillingCycle;
  startDate: string;
  endDate: string;
  nextBilling: string;
  trialEndsAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  autoRenew: boolean;
  paymentMethod: string;
  totalPaid: number;
  invoiceCount: number;
  lastPayment: string;
  usagePercent: number; // AI quota usage
  history: { date: string; action: string; detail: string }[];
}

// ─── Config ───────────────────────────────────────────────────────────────────

const statusConfig: Record<SubStatus, { label: string; color: string; bg: string; dot: string }> = {
  active: { label: "Actif", color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-900/30", dot: "bg-green-500" },
  pending: { label: "En attente", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500" },
  cancelled: { label: "Annulé", color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500" },
  expired: { label: "Expiré", color: "text-slate-500 dark:text-slate-400", bg: "bg-slate-50 dark:bg-slate-800", dot: "bg-slate-400" },
  paused: { label: "En pause", color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-900/30", dot: "bg-orange-500" },
  trial: { label: "Essai", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/30", dot: "bg-blue-500" },
};

const planConfig: Record<SubPlan, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  free: { label: "Free", color: "text-slate-600", bg: "bg-slate-100 dark:bg-slate-800", icon: StarIcon },
  starter: { label: "Starter", color: "text-blue-600", bg: "bg-blue-100 dark:bg-blue-900/30", icon: RocketIcon },
  pro: { label: "Pro", color: "text-violet-600", bg: "bg-violet-100 dark:bg-violet-900/30", icon: SparklesIcon },
  enterprise: { label: "Enterprise", color: "text-amber-600", bg: "bg-amber-100 dark:bg-amber-900/30", icon: CrownIcon },
};

const cycleLabels: Record<BillingCycle, string> = {
  monthly: "/mois",
  quarterly: "/trim.",
  yearly: "/an",
  lifetime: "à vie",
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const initialSubscriptions: Subscription[] = [
  {
    id: "SUB-00101", userId: "USR-001", userName: "Toby Belhome", userEmail: "hello@tobybelhome.com",
    userInitials: "TB", userColor: "bg-violet-500", userVerified: true,
    plan: "enterprise", status: "active", price: 99, cycle: "monthly",
    startDate: "01/01/2026", endDate: "01/01/2027", nextBilling: "01/04/2026",
    autoRenew: true, paymentMethod: "Visa ****4242", totalPaid: 297, invoiceCount: 3,
    lastPayment: "01/03/2026", usagePercent: 62,
    history: [
      { date: "01/03/2026", action: "Paiement", detail: "99€ — Enterprise mensuel" },
      { date: "01/02/2026", action: "Paiement", detail: "99€ — Enterprise mensuel" },
      { date: "01/01/2026", action: "Souscription", detail: "Plan Enterprise activé" },
    ],
  },
  {
    id: "SUB-00102", userId: "USR-002", userName: "Sofia Martin", userEmail: "sofia.martin@gmail.com",
    userInitials: "SM", userColor: "bg-rose-500", userVerified: true,
    plan: "pro", status: "active", price: 29, cycle: "monthly",
    startDate: "01/02/2026", endDate: "01/02/2027", nextBilling: "01/04/2026",
    autoRenew: true, paymentMethod: "Mastercard ****8910", totalPaid: 58, invoiceCount: 2,
    lastPayment: "01/03/2026", usagePercent: 78,
    history: [
      { date: "01/03/2026", action: "Paiement", detail: "29€ — Pro mensuel" },
      { date: "01/02/2026", action: "Souscription", detail: "Plan Pro activé" },
    ],
  },
  {
    id: "SUB-00103", userId: "USR-003", userName: "Karim Benzaoui", userEmail: "karim.benz@outlook.com",
    userInitials: "KB", userColor: "bg-emerald-500", userVerified: false,
    plan: "pro", status: "active", price: 290, cycle: "yearly",
    startDate: "10/06/2025", endDate: "10/06/2026", nextBilling: "10/06/2026",
    autoRenew: true, paymentMethod: "PayPal", totalPaid: 290, invoiceCount: 1,
    lastPayment: "10/06/2025", usagePercent: 45,
    history: [
      { date: "10/06/2025", action: "Souscription", detail: "Plan Pro annuel activé" },
    ],
  },
  {
    id: "SUB-00104", userId: "USR-004", userName: "Lisa Kowalski", userEmail: "lisa.k@hotmail.com",
    userInitials: "LK", userColor: "bg-pink-500", userVerified: false,
    plan: "starter", status: "paused", price: 9, cycle: "monthly",
    startDate: "05/09/2025", endDate: "05/09/2026", nextBilling: "—",
    autoRenew: false, paymentMethod: "Visa ****1234", totalPaid: 54, invoiceCount: 6,
    lastPayment: "05/02/2026", usagePercent: 12,
    history: [
      { date: "10/03/2026", action: "Pause", detail: "Abonnement mis en pause" },
      { date: "05/02/2026", action: "Paiement", detail: "9€ — Starter mensuel" },
    ],
  },
  {
    id: "SUB-00105", userId: "USR-005", userName: "Nadia Boukhris", userEmail: "nadia.b@gmail.com",
    userInitials: "NB", userColor: "bg-teal-500", userVerified: true,
    plan: "pro", status: "active", price: 29, cycle: "monthly",
    startDate: "01/07/2025", endDate: "01/07/2026", nextBilling: "01/04/2026",
    autoRenew: true, paymentMethod: "Visa ****5678", totalPaid: 261, invoiceCount: 9,
    lastPayment: "01/03/2026", usagePercent: 91,
    history: [
      { date: "01/03/2026", action: "Paiement", detail: "29€ — Pro mensuel" },
      { date: "15/02/2026", action: "Alerte", detail: "Usage AI > 90%" },
    ],
  },
  {
    id: "SUB-00106", userId: "USR-006", userName: "Mattias Renard", userEmail: "mattias.r@proton.me",
    userInitials: "MR", userColor: "bg-indigo-500", userVerified: true,
    plan: "enterprise", status: "active", price: 990, cycle: "yearly",
    startDate: "18/02/2025", endDate: "18/02/2026", nextBilling: "18/02/2026",
    autoRenew: true, paymentMethod: "Virement bancaire", totalPaid: 990, invoiceCount: 1,
    lastPayment: "18/02/2025", usagePercent: 34,
    history: [
      { date: "18/02/2025", action: "Souscription", detail: "Plan Enterprise annuel activé" },
    ],
  },
  {
    id: "SUB-00107", userId: "USR-007", userName: "Hugo Petit", userEmail: "hugo.petit@free.fr",
    userInitials: "HP", userColor: "bg-cyan-500", userVerified: false,
    plan: "free", status: "active", price: 0, cycle: "monthly",
    startDate: "20/11/2025", endDate: "—", nextBilling: "—",
    autoRenew: false, paymentMethod: "—", totalPaid: 0, invoiceCount: 0,
    lastPayment: "—", usagePercent: 88,
    history: [
      { date: "20/11/2025", action: "Inscription", detail: "Plan Free activé" },
    ],
  },
  {
    id: "SUB-00108", userId: "USR-008", userName: "Amira Salah", userEmail: "amira.s@yahoo.com",
    userInitials: "AS", userColor: "bg-amber-500", userVerified: false,
    plan: "starter", status: "trial", price: 9, cycle: "monthly",
    startDate: "15/03/2026", endDate: "15/03/2027", nextBilling: "29/03/2026",
    trialEndsAt: "29/03/2026",
    autoRenew: true, paymentMethod: "Visa ****9999", totalPaid: 0, invoiceCount: 0,
    lastPayment: "—", usagePercent: 5,
    history: [
      { date: "15/03/2026", action: "Essai", detail: "Essai Starter 14 jours activé" },
    ],
  },
  {
    id: "SUB-00109", userId: "USR-009", userName: "Omar Farhi", userEmail: "omar.f@proton.me",
    userInitials: "OF", userColor: "bg-orange-500", userVerified: false,
    plan: "pro", status: "cancelled", price: 29, cycle: "monthly",
    startDate: "01/10/2025", endDate: "01/03/2026", nextBilling: "—",
    cancelledAt: "15/02/2026", cancelReason: "Trop cher pour mon usage actuel",
    autoRenew: false, paymentMethod: "PayPal", totalPaid: 145, invoiceCount: 5,
    lastPayment: "01/02/2026", usagePercent: 0,
    history: [
      { date: "15/02/2026", action: "Annulation", detail: "Annulé par l'utilisateur — Raison: Trop cher" },
      { date: "01/02/2026", action: "Paiement", detail: "29€ — Pro mensuel" },
    ],
  },
  {
    id: "SUB-00110", userId: "USR-010", userName: "Léa Dupont", userEmail: "lea.d@gmail.com",
    userInitials: "LD", userColor: "bg-lime-500", userVerified: true,
    plan: "enterprise", status: "pending", price: 99, cycle: "monthly",
    startDate: "20/03/2026", endDate: "20/03/2027", nextBilling: "20/04/2026",
    autoRenew: true, paymentMethod: "Visa ****3333", totalPaid: 0, invoiceCount: 0,
    lastPayment: "—", usagePercent: 0,
    history: [
      { date: "20/03/2026", action: "En attente", detail: "Paiement en cours de validation" },
    ],
  },
];

// ─── KPI Cards ────────────────────────────────────────────────────────────────

function KpiCards({ subs }: { subs: Subscription[] }) {
  const active = subs.filter(s => s.status === "active" || s.status === "trial").length;
  const mrr = subs.filter(s => s.status === "active" && s.cycle === "monthly").reduce((a, s) => a + s.price, 0);
  const churnRate = subs.length > 0 ? ((subs.filter(s => s.status === "cancelled").length / subs.length) * 100).toFixed(1) : "0";
  const trials = subs.filter(s => s.status === "trial").length;

  const kpis = [
    { label: "ABONNEMENTS ACTIFS", value: active, trend: "+12.5%", trendUp: true, sub: `sur ${subs.length} au total`, icon: ZapIcon, iconColor: "text-green-500", iconBg: "bg-green-50 dark:bg-green-900/20" },
    { label: "MRR (MENSUEL)", value: `${mrr}€`, trend: "+8.3%", trendUp: true, sub: "revenus récurrents mensuels", icon: CreditCardIcon, iconColor: "text-violet-500", iconBg: "bg-violet-50 dark:bg-violet-900/20" },
    { label: "TAUX D'ANNULATION", value: `${churnRate}%`, trend: "-0.5%", trendUp: false, sub: "vs mois dernier", icon: TrendingDownIcon, iconColor: "text-red-500", iconBg: "bg-red-50 dark:bg-red-900/20" },
    { label: "EN ESSAI", value: trials, trend: "+2", trendUp: true, sub: "conversions attendues", icon: GiftIcon, iconColor: "text-blue-500", iconBg: "bg-blue-50 dark:bg-blue-900/20" },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi, i) => (
        <motion.div key={kpi.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
          <Card className="border-border/50">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-muted-foreground">{kpi.label}</p>
                  <p className="mt-1 text-3xl font-bold tracking-tight">{kpi.value}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className={`text-xs font-medium ${kpi.trendUp ? "text-green-600" : "text-red-500"}`}>
                      {kpi.trendUp ? <TrendingUpIcon className="inline h-3 w-3 mr-0.5" /> : <TrendingDownIcon className="inline h-3 w-3 mr-0.5" />}
                      {kpi.trend}
                    </span>
                    <span className="text-xs text-muted-foreground">{kpi.sub}</span>
                  </div>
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

// ─── Detail Panel ─────────────────────────────────────────────────────────────

function DetailPanel({
  sub,
  onClose,
  onAction,
}: {
  sub: Subscription;
  onClose: () => void;
  onAction: (id: string, action: string, reason?: string) => void;
}) {
  const [activeDetailTab, setActiveDetailTab] = useState<"info" | "history" | "actions">("info");
  const [reason, setReason] = useState("");
  const [changePlan, setChangePlan] = useState<SubPlan | "">("");
  const status = statusConfig[sub.status];
  const plan = planConfig[sub.plan];
  const PlanIcon = plan.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="fixed inset-y-0 right-0 z-40 w-full max-w-md border-l bg-background shadow-2xl overflow-y-auto"
    >
      {/* Header */}
      <div className="sticky top-0 z-10 border-b bg-background px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`relative h-10 w-10 rounded-full ${sub.userColor} flex items-center justify-center text-sm font-bold text-white`}>
              {sub.userInitials}
              {sub.userVerified && (
                <div className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-background flex items-center justify-center">
                  <BadgeCheckIcon className="h-3.5 w-3.5 text-blue-500" />
                </div>
              )}
            </div>
            <div>
              <h2 className="font-semibold">{sub.userName}</h2>
              <p className="text-xs text-muted-foreground">{sub.id}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><XIcon className="h-4 w-4" /></Button>
        </div>

        {/* Status + Plan badges */}
        <div className="flex items-center gap-2 mt-3">
          <Badge className={`${status.bg} ${status.color} gap-1`}>
            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </Badge>
          <Badge className={`${plan.bg} ${plan.color} gap-1`}>
            <PlanIcon className="h-3 w-3" />
            {plan.label}
          </Badge>
          <Badge variant="outline" className="text-[10px]">{sub.price}€{cycleLabels[sub.cycle]}</Badge>
          {sub.autoRenew && <Badge variant="outline" className="text-[10px] gap-1"><RefreshCwIcon className="h-2.5 w-2.5" />Auto</Badge>}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b px-6">
        {[
          { id: "info" as const, label: "Détails", icon: InfoIcon },
          { id: "history" as const, label: "Historique", icon: HistoryIcon },
          { id: "actions" as const, label: "Actions", icon: ZapIcon },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveDetailTab(tab.id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeDetailTab === tab.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-6 space-y-5">
        {activeDetailTab === "info" && (
          <>
            {/* Usage bar */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium">Utilisation du quota AI</span>
                <span className={`text-xs font-bold ${sub.usagePercent > 80 ? "text-red-500" : sub.usagePercent > 60 ? "text-amber-500" : "text-green-500"}`}>{sub.usagePercent}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${sub.usagePercent > 80 ? "bg-red-500" : sub.usagePercent > 60 ? "bg-amber-500" : "bg-green-500"}`}
                  style={{ width: `${sub.usagePercent}%` }}
                />
              </div>
              {sub.usagePercent > 80 && (
                <p className="text-[10px] text-red-500 mt-1 flex items-center gap-1">
                  <AlertTriangleIcon className="h-3 w-3" /> Quota presque atteint — suggestion d'upgrade
                </p>
              )}
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Total payé", value: `${sub.totalPaid}€`, icon: CreditCardIcon },
                { label: "Factures", value: sub.invoiceCount, icon: CalendarIcon },
                { label: "Dernier paiement", value: sub.lastPayment, icon: ClockIcon },
                { label: "Méthode", value: sub.paymentMethod, icon: CreditCardIcon },
              ].map((item, idx) => (
                <div key={idx} className="rounded-lg border p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <item.icon className="h-3 w-3 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground">{item.label}</span>
                  </div>
                  <p className="text-sm font-semibold">{item.value}</p>
                </div>
              ))}
            </div>

            {/* Dates */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground tracking-wider">DATES</h4>
              {[
                { label: "Début", value: sub.startDate },
                { label: "Fin", value: sub.endDate },
                { label: "Prochain paiement", value: sub.nextBilling },
                ...(sub.trialEndsAt ? [{ label: "Fin d'essai", value: sub.trialEndsAt }] : []),
                ...(sub.cancelledAt ? [{ label: "Annulé le", value: sub.cancelledAt }] : []),
              ].map((d, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{d.label}</span>
                  <span className="font-medium">{d.value}</span>
                </div>
              ))}
            </div>

            {sub.cancelReason && (
              <div className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 p-3">
                <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-1">Raison d'annulation</p>
                <p className="text-sm">{sub.cancelReason}</p>
              </div>
            )}
          </>
        )}

        {activeDetailTab === "history" && (
          <div className="space-y-1">
            {sub.history.map((h, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-start gap-3 rounded-lg p-3 hover:bg-muted/30 transition-colors"
              >
                <div className={`mt-0.5 h-2 w-2 rounded-full flex-shrink-0 ${
                  h.action === "Paiement" ? "bg-green-500" :
                  h.action === "Annulation" ? "bg-red-500" :
                  h.action === "Pause" ? "bg-orange-500" :
                  h.action === "Alerte" ? "bg-amber-500" :
                  "bg-blue-500"
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{h.action}</p>
                  <p className="text-xs text-muted-foreground">{h.detail}</p>
                </div>
                <span className="text-[10px] text-muted-foreground whitespace-nowrap">{h.date}</span>
              </motion.div>
            ))}
          </div>
        )}

        {activeDetailTab === "actions" && (
          <div className="space-y-4">
            {/* Quick Actions */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground tracking-wider">ACTIONS RAPIDES</h4>

              {(sub.status === "active" || sub.status === "trial") && (
                <>
                  <Button variant="outline" className="w-full justify-start gap-2 h-10" onClick={() => onAction(sub.id, "pause")}>
                    <PauseIcon className="h-4 w-4 text-orange-500" /> Mettre en pause
                  </Button>
                  <Button variant="outline" className="w-full justify-start gap-2 h-10 text-red-500 hover:text-red-600" onClick={() => { if (!reason) { toast.error("Entrez une raison"); return; } onAction(sub.id, "cancel", reason); }}>
                    <BanIcon className="h-4 w-4" /> Annuler l'abonnement
                  </Button>
                </>
              )}
              {sub.status === "paused" && (
                <Button variant="outline" className="w-full justify-start gap-2 h-10 text-green-600" onClick={() => onAction(sub.id, "resume")}>
                  <PlayIcon className="h-4 w-4" /> Réactiver l'abonnement
                </Button>
              )}
              {sub.status === "cancelled" && (
                <Button variant="outline" className="w-full justify-start gap-2 h-10 text-green-600" onClick={() => onAction(sub.id, "reactivate")}>
                  <RefreshCwIcon className="h-4 w-4" /> Réactiver l'abonnement
                </Button>
              )}

              <Button variant="outline" className="w-full justify-start gap-2 h-10" onClick={() => onAction(sub.id, "toggle_renew")}>
                <RefreshCwIcon className="h-4 w-4" /> {sub.autoRenew ? "Désactiver" : "Activer"} le renouvellement auto
              </Button>

              <Button variant="outline" className="w-full justify-start gap-2 h-10" onClick={() => { toast.success("Email de rappel envoyé"); }}>
                <MailIcon className="h-4 w-4" /> Envoyer un rappel
              </Button>
            </div>

            {/* Reason field */}
            {(sub.status === "active" || sub.status === "trial") && (
              <div>
                <label className="text-xs font-medium text-muted-foreground">Raison (pour annulation)</label>
                <Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Raison de l'annulation..." className="mt-1" rows={2} />
              </div>
            )}

            {/* Change plan */}
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground tracking-wider mb-2">CHANGER DE PLAN</h4>
              <div className="grid grid-cols-2 gap-2">
                {(Object.entries(planConfig) as [SubPlan, typeof planConfig[SubPlan]][]).map(([key, cfg]) => {
                  const isActive = key === sub.plan;
                  const Icon = cfg.icon;
                  return (
                    <button
                      key={key}
                      onClick={() => {
                        if (isActive) return;
                        setChangePlan(key);
                        onAction(sub.id, "change_plan", key);
                      }}
                      disabled={isActive}
                      className={`flex items-center gap-2 rounded-lg border p-3 text-left transition-all ${
                        isActive ? "border-primary bg-primary/5 opacity-60" : "hover:border-primary/40 hover:bg-muted/50"
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${cfg.color}`} />
                      <div>
                        <p className="text-xs font-semibold">{cfg.label}</p>
                        {isActive && <p className="text-[10px] text-primary">Actuel</p>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Delete */}
            <div className="pt-3 border-t">
              <Button variant="outline" className="w-full justify-start gap-2 h-10 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => onAction(sub.id, "delete")}>
                <BanIcon className="h-4 w-4" /> Supprimer définitivement
              </Button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ─── Sort helpers ─────────────────────────────────────────────────────────────

type SortKey = "userName" | "plan" | "price" | "startDate" | "status";
type SortDir = "asc" | "desc";

function SortHeader({ label, sortKey, currentKey, dir, onSort }: { label: string; sortKey: SortKey; currentKey: SortKey; dir: SortDir; onSort: (k: SortKey) => void }) {
  return (
    <button onClick={() => onSort(sortKey)} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors">
      {label}
      {currentKey === sortKey ? (dir === "asc" ? <ChevronUpIcon className="h-3 w-3" /> : <ChevronDownIcon className="h-3 w-3" />) : <ArrowUpDownIcon className="h-3 w-3 opacity-40" />}
    </button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function AdminSubscriptionsPage() {
  const [subs, setSubs] = useState(initialSubscriptions);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPlan, setFilterPlan] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("userName");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [selectedSub, setSelectedSub] = useState<Subscription | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
  };

  const filtered = useMemo(() => {
    let list = [...subs];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(s => s.userName.toLowerCase().includes(q) || s.userEmail.toLowerCase().includes(q) || s.id.toLowerCase().includes(q));
    }
    if (filterStatus !== "all") list = list.filter(s => s.status === filterStatus);
    if (filterPlan !== "all") list = list.filter(s => s.plan === filterPlan);
    list.sort((a, b) => {
      const aVal = String(a[sortKey] ?? "");
      const bVal = String(b[sortKey] ?? "");
      return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    });
    return list;
  }, [subs, search, filterStatus, filterPlan, sortKey, sortDir]);

  const handleAction = useCallback((id: string, action: string, detail?: string) => {
    setSubs(prev => prev.map(s => {
      if (s.id !== id) return s;
      const now = "Aujourd'hui";
      switch (action) {
        case "cancel": return { ...s, status: "cancelled" as SubStatus, cancelledAt: now, cancelReason: detail, autoRenew: false, history: [{ date: now, action: "Annulation", detail: `Annulé — ${detail}` }, ...s.history] };
        case "pause": return { ...s, status: "paused" as SubStatus, autoRenew: false, history: [{ date: now, action: "Pause", detail: "Abonnement mis en pause" }, ...s.history] };
        case "resume": return { ...s, status: "active" as SubStatus, autoRenew: true, history: [{ date: now, action: "Reprise", detail: "Abonnement réactivé" }, ...s.history] };
        case "reactivate": return { ...s, status: "active" as SubStatus, autoRenew: true, cancelledAt: undefined, cancelReason: undefined, history: [{ date: now, action: "Réactivation", detail: "Abonnement réactivé" }, ...s.history] };
        case "toggle_renew": return { ...s, autoRenew: !s.autoRenew, history: [{ date: now, action: "Config", detail: `Renouvellement auto ${!s.autoRenew ? "activé" : "désactivé"}` }, ...s.history] };
        case "change_plan": {
          const newPlan = detail as SubPlan;
          const prices: Record<SubPlan, number> = { free: 0, starter: 9, pro: 29, enterprise: 99 };
          return { ...s, plan: newPlan, price: prices[newPlan], history: [{ date: now, action: "Changement", detail: `Plan changé → ${planConfig[newPlan].label}` }, ...s.history] };
        }
        case "delete": return s; // handled below
        default: return s;
      }
    }).filter(s => !(action === "delete" && s.id === id)));

    setSelectedSub(prev => (action === "delete" && prev?.id === id) ? null : prev ? subs.find(s => s.id === id) ?? prev : prev);

    const labels: Record<string, string> = { cancel: "Abonnement annulé", pause: "Abonnement mis en pause", resume: "Abonnement réactivé", reactivate: "Abonnement réactivé", toggle_renew: "Renouvellement modifié", change_plan: "Plan modifié", delete: "Abonnement supprimé" };
    toast.success(labels[action] ?? "Action effectuée");
  }, [subs]);

  const handleBulk = useCallback((action: "activate" | "pause" | "cancel") => {
    setSubs(prev => prev.map(s => {
      if (!selectedIds.has(s.id)) return s;
      if (action === "activate") return { ...s, status: "active" as SubStatus, autoRenew: true };
      if (action === "pause") return { ...s, status: "paused" as SubStatus, autoRenew: false };
      if (action === "cancel") return { ...s, status: "cancelled" as SubStatus, autoRenew: false, cancelledAt: "Aujourd'hui", cancelReason: "Action groupée" };
      return s;
    }));
    setSelectedIds(new Set());
    toast.success(`${selectedIds.size} abonnement(s) modifié(s)`);
  }, [selectedIds]);

  const handleExportCSV = () => {
    const sep = ";";
    const bom = "\uFEFF";
    const headers = ["ID", "Utilisateur", "Email", "Plan", "Prix", "Cycle", "Statut", "Debut", "Fin"];
    const rows = filtered.map(s => [s.id, s.userName, s.userEmail, planConfig[s.plan].label, `${s.price}€`, s.cycle, statusConfig[s.status].label, s.startDate, s.endDate]);
    const csv = bom + [headers, ...rows].map(r => r.join(sep)).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `abonnements-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    toast.success("Export CSV telecharge");
  };

  const handleExportPDF = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const date = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

    // Header
    doc.setFillColor(99, 102, 241);
    doc.rect(0, 0, pageW, 28, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Jaido - Abonnements", 14, 12);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Exporte le ${date} | ${filtered.length} abonnement(s)`, 14, 20);
    const activeSubs = filtered.filter(s => s.status === "active" || s.status === "trial").length;
    doc.text(`${activeSubs} actifs | MRR: ${filtered.filter(s => s.status === "active" && s.cycle === "monthly").reduce((a, s) => a + s.price, 0)}€`, pageW - 14, 12, { align: "right" });

    // Table
    const headers = ["ID", "Utilisateur", "Email", "Plan", "Prix", "Cycle", "Statut", "Debut", "Fin", "Usage"];
    const colWidths = [22, 30, 45, 18, 18, 18, 18, 24, 24, 14];
    const startX = 14;
    let y = 36;

    // Table header
    doc.setFillColor(245, 245, 250);
    doc.rect(startX - 2, y - 5, colWidths.reduce((a, b) => a + b, 0) + 4, 8, "F");
    doc.setTextColor(100, 100, 120);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    let x = startX;
    headers.forEach((h, i) => { doc.text(h, x, y); x += colWidths[i]; });

    // Rows
    y += 6;
    doc.setFont("helvetica", "normal");
    filtered.forEach((sub, idx) => {
      if (idx % 2 === 0) { doc.setFillColor(250, 250, 252); doc.rect(startX - 2, y - 4, colWidths.reduce((a, b) => a + b, 0) + 4, 7, "F"); }

      const sc: Record<string, [number, number, number]> = { active: [16, 185, 129], trial: [59, 130, 246], paused: [251, 146, 60], cancelled: [239, 68, 68], expired: [148, 163, 184], pending: [245, 158, 11] };
      const c = sc[sub.status] || [148, 163, 184];
      doc.setFillColor(c[0], c[1], c[2]);
      doc.circle(startX - 0.5, y - 1.5, 1, "F");

      doc.setTextColor(30, 30, 40);
      doc.setFontSize(7);
      x = startX;
      const row = [sub.id, sub.userName, sub.userEmail, planConfig[sub.plan].label, `${sub.price}€`, sub.cycle, statusConfig[sub.status].label, sub.startDate, sub.endDate, `${sub.usagePercent}%`];
      row.forEach((cell, i) => { doc.text(String(cell), x, y); x += colWidths[i]; });
      y += 7;
      if (y > doc.internal.pageSize.getHeight() - 20) { doc.addPage(); y = 20; }
    });

    // Footer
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

    doc.save(`abonnements-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success("Export PDF telecharge");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <ZapIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Abonnements</h1>
            <p className="text-sm text-muted-foreground">Gérez les abonnements, statuts et cycles de facturation</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExportCSV}>
            <DownloadIcon className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExportPDF}>
            <DownloadIcon className="h-4 w-4" /> PDF
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <KpiCards subs={subs} />

      {/* Filters */}
      <Card className="border-border/50">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher utilisateur, statut, ID..." className="pl-9" />
              {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2"><XIcon className="h-3.5 w-3.5 text-muted-foreground" /></button>}
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                {Object.entries(statusConfig).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterPlan} onValueChange={setFilterPlan}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les plans</SelectItem>
                {Object.entries(planConfig).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground whitespace-nowrap">{filtered.length} résultat(s)</span>
          </div>
        </CardContent>
      </Card>

      {/* Bulk actions */}
      <AnimatePresence>
        {selectedIds.size > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
              <span className="text-sm font-medium">{selectedIds.size} sélectionné(s)</span>
              <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" onClick={() => handleBulk("activate")}><PlayIcon className="h-3 w-3" /> Activer</Button>
              <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" onClick={() => handleBulk("pause")}><PauseIcon className="h-3 w-3" /> Pause</Button>
              <Button size="sm" variant="outline" className="gap-1 h-7 text-xs text-red-500" onClick={() => handleBulk("cancel")}><BanIcon className="h-3 w-3" /> Annuler</Button>
              <Button size="sm" variant="ghost" className="ml-auto h-7 text-xs" onClick={() => setSelectedIds(new Set())}>Désélectionner</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <Card className="border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    className="rounded"
                    checked={selectedIds.size === filtered.length && filtered.length > 0}
                    onChange={() => {
                      if (selectedIds.size === filtered.length) setSelectedIds(new Set());
                      else setSelectedIds(new Set(filtered.map(s => s.id)));
                    }}
                  />
                </th>
                <th className="px-4 py-3 text-left"><SortHeader label="ID" sortKey="userName" currentKey={sortKey} dir={sortDir} onSort={toggleSort} /></th>
                <th className="px-4 py-3 text-left"><SortHeader label="Utilisateur" sortKey="userName" currentKey={sortKey} dir={sortDir} onSort={toggleSort} /></th>
                <th className="px-4 py-3 text-left"><SortHeader label="Plan" sortKey="plan" currentKey={sortKey} dir={sortDir} onSort={toggleSort} /></th>
                <th className="px-4 py-3 text-left"><SortHeader label="Prix" sortKey="price" currentKey={sortKey} dir={sortDir} onSort={toggleSort} /></th>
                <th className="px-4 py-3 text-left">Période</th>
                <th className="px-4 py-3 text-left">Usage</th>
                <th className="px-4 py-3 text-right"><SortHeader label="Statut" sortKey="status" currentKey={sortKey} dir={sortDir} onSort={toggleSort} /></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((sub, i) => {
                const status = statusConfig[sub.status];
                const plan = planConfig[sub.plan];
                const PlanIcon = plan.icon;
                const isSelected = selectedIds.has(sub.id);

                return (
                  <motion.tr
                    key={sub.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    onClick={() => setSelectedSub(sub)}
                    className={`border-b cursor-pointer transition-colors hover:bg-muted/30 ${isSelected ? "bg-primary/5" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        className="rounded"
                        checked={isSelected}
                        onChange={e => { e.stopPropagation(); setSelectedIds(prev => { const next = new Set(prev); next.has(sub.id) ? next.delete(sub.id) : next.add(sub.id); return next; }); }}
                        onClick={e => e.stopPropagation()}
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground font-mono">{sub.id}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className={`h-8 w-8 rounded-full ${sub.userColor} flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0`}>
                          {sub.userInitials}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{sub.userName}</p>
                          <p className="text-xs text-muted-foreground truncate">{sub.userEmail}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={`${plan.bg} ${plan.color} gap-1 text-[10px]`}>
                        <PlanIcon className="h-3 w-3" />
                        {plan.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-medium">{sub.price}€{cycleLabels[sub.cycle]}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{sub.startDate} — {sub.endDate}</td>
                    <td className="px-4 py-3">
                      <div className="w-16">
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className={`h-full rounded-full ${sub.usagePercent > 80 ? "bg-red-500" : sub.usagePercent > 60 ? "bg-amber-500" : "bg-green-500"}`}
                            style={{ width: `${sub.usagePercent}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{sub.usagePercent}%</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Badge className={`${status.bg} ${status.color} gap-1 text-[10px]`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                        {status.label}
                      </Badge>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="py-16 text-center">
            <ZapIcon className="mx-auto h-10 w-10 text-muted-foreground/30" />
            <p className="mt-2 text-sm text-muted-foreground">Aucun abonnement trouvé</p>
          </div>
        )}

        {/* Pagination info */}
        <div className="flex items-center justify-between border-t px-4 py-3">
          <p className="text-xs text-muted-foreground">Page 1 sur 1 — {filtered.length} abonnement(s)</p>
        </div>
      </Card>

      {/* Detail Panel */}
      <AnimatePresence>
        {selectedSub && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-30 bg-black/20"
              onClick={() => setSelectedSub(null)}
            />
            <DetailPanel
              sub={selectedSub}
              onClose={() => setSelectedSub(null)}
              onAction={(id, action, detail) => {
                handleAction(id, action, detail);
                if (action === "delete") setSelectedSub(null);
                else {
                  // Refresh selected sub after action
                  setTimeout(() => {
                    setSubs(prev => {
                      const updated = prev.find(s => s.id === id);
                      if (updated) setSelectedSub(updated);
                      return prev;
                    });
                  }, 50);
                }
              }}
            />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
