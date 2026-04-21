"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useAutoOpenAction } from "@/lib/use-auto-open-action";
import { motion, AnimatePresence } from "motion/react";
import {
  ReceiptIcon,
  SearchIcon,
  PlusIcon,
  DownloadIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ArrowUpDownIcon,
  XIcon,
  CheckCircleIcon,
  ClockIcon,
  AlertTriangleIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  FileTextIcon,
  EyeIcon,
  PrinterIcon,
  SendIcon,
  BanIcon,
  CreditCardIcon,
  CalendarIcon,
  DollarSignIcon,
  MailIcon,
  CopyIcon,
  ExternalLinkIcon,
  RefreshCwIcon,
  FilterIcon,
  MoreHorizontalIcon,
  CoinsIcon,
  BadgeCheckIcon,
  UserIcon,
  BuildingIcon,
  HashIcon,
  Trash2Icon,
  PencilIcon,
  CheckIcon,
  ArrowRightIcon,
  SparklesIcon,
  ZapIcon,
  BarChart3Icon,
  WalletIcon,
  FileDownIcon,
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
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// ─── Types ────────────────────────────────────────────────────────────────────

type InvoiceStatus = "paid" | "pending" | "overdue" | "cancelled" | "draft" | "refunded";

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface Invoice {
  id: string;
  number: string;
  userId: string;
  userName: string;
  userEmail: string;
  userInitials: string;
  userColor: string;
  userPlan: string;
  status: InvoiceStatus;
  amount: number;
  tax: number;
  total: number;
  currency: string;
  items: InvoiceItem[];
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  paymentMethod?: string;
  creditApplied: number;
  notes?: string;
  recurring: boolean;
  recurringPeriod?: string;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const statusConfig: Record<InvoiceStatus, { label: string; color: string; bg: string; dot: string; icon: React.ElementType }> = {
  paid: { label: "Payée", color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-900/30", dot: "bg-green-500", icon: CheckCircleIcon },
  pending: { label: "En attente", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500", icon: ClockIcon },
  overdue: { label: "En retard", color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500", icon: AlertTriangleIcon },
  cancelled: { label: "Annulée", color: "text-slate-500 dark:text-slate-400", bg: "bg-slate-50 dark:bg-slate-900/30", dot: "bg-slate-400", icon: BanIcon },
  draft: { label: "Brouillon", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/30", dot: "bg-blue-500", icon: FileTextIcon },
  refunded: { label: "Remboursée", color: "text-violet-600 dark:text-violet-400", bg: "bg-violet-50 dark:bg-violet-900/30", dot: "bg-violet-500", icon: RefreshCwIcon },
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const mockInvoices: Invoice[] = [
  {
    id: "inv-001", number: "INV-2026-0042", userId: "USR-001", userName: "Toby Belhome", userEmail: "hello@tobybelhome.com", userInitials: "TB", userColor: "bg-violet-500", userPlan: "Enterprise",
    status: "paid", amount: 99, tax: 19.80, total: 118.80, currency: "€",
    items: [
      { description: "Plan Enterprise — Mars 2026", quantity: 1, unitPrice: 99, total: 99 },
    ],
    issueDate: "01/03/2026", dueDate: "15/03/2026", paidDate: "03/03/2026",
    paymentMethod: "Carte Visa ****4242", creditApplied: 0, recurring: true, recurringPeriod: "Mensuel",
  },
  {
    id: "inv-002", number: "INV-2026-0041", userId: "USR-007", userName: "Mattias Renard", userEmail: "mattias.r@proton.me", userInitials: "MR", userColor: "bg-indigo-500", userPlan: "Enterprise",
    status: "paid", amount: 99, tax: 19.80, total: 118.80, currency: "€",
    items: [
      { description: "Plan Enterprise — Mars 2026", quantity: 1, unitPrice: 99, total: 99 },
    ],
    issueDate: "01/03/2026", dueDate: "15/03/2026", paidDate: "02/03/2026",
    paymentMethod: "Carte Mastercard ****8910", creditApplied: 0, recurring: true, recurringPeriod: "Mensuel",
  },
  {
    id: "inv-003", number: "INV-2026-0040", userId: "USR-002", userName: "Sofia Martin", userEmail: "sofia.martin@gmail.com", userInitials: "SM", userColor: "bg-rose-500", userPlan: "Pro",
    status: "pending", amount: 29, tax: 5.80, total: 34.80, currency: "€",
    items: [
      { description: "Plan Pro — Mars 2026", quantity: 1, unitPrice: 29, total: 29 },
    ],
    issueDate: "01/03/2026", dueDate: "15/03/2026",
    creditApplied: 0, recurring: true, recurringPeriod: "Mensuel",
  },
  {
    id: "inv-004", number: "INV-2026-0039", userId: "USR-006", userName: "Nadia Boukhris", userEmail: "nadia.b@gmail.com", userInitials: "NB", userColor: "bg-teal-500", userPlan: "Pro",
    status: "paid", amount: 29, tax: 5.80, total: 34.80, currency: "€",
    items: [
      { description: "Plan Pro — Mars 2026", quantity: 1, unitPrice: 29, total: 29 },
    ],
    issueDate: "01/03/2026", dueDate: "15/03/2026", paidDate: "05/03/2026",
    paymentMethod: "PayPal", creditApplied: 0, recurring: true, recurringPeriod: "Mensuel",
  },
  {
    id: "inv-005", number: "INV-2026-0038", userId: "USR-003", userName: "Karim Benzaoui", userEmail: "karim.benz@outlook.com", userInitials: "KB", userColor: "bg-emerald-500", userPlan: "Pro",
    status: "overdue", amount: 29, tax: 5.80, total: 34.80, currency: "€",
    items: [
      { description: "Plan Pro — Février 2026", quantity: 1, unitPrice: 29, total: 29 },
    ],
    issueDate: "01/02/2026", dueDate: "15/02/2026",
    creditApplied: 0, recurring: true, recurringPeriod: "Mensuel",
    notes: "3ème relance envoyée le 10/03/2026",
  },
  {
    id: "inv-006", number: "INV-2026-0037", userId: "USR-004", userName: "Lisa Kowalski", userEmail: "lisa.k@hotmail.com", userInitials: "LK", userColor: "bg-pink-500", userPlan: "Starter",
    status: "cancelled", amount: 9, tax: 1.80, total: 10.80, currency: "€",
    items: [
      { description: "Plan Starter — Mars 2026", quantity: 1, unitPrice: 9, total: 9 },
    ],
    issueDate: "01/03/2026", dueDate: "15/03/2026",
    creditApplied: 0, recurring: false,
    notes: "Compte suspendu — facture annulée",
  },
  {
    id: "inv-007", number: "INV-2026-0036", userId: "USR-001", userName: "Toby Belhome", userEmail: "hello@tobybelhome.com", userInitials: "TB", userColor: "bg-violet-500", userPlan: "Enterprise",
    status: "paid", amount: 499, tax: 99.80, total: 598.80, currency: "€",
    items: [
      { description: "Pack crédits Enterprise x5000", quantity: 1, unitPrice: 499, total: 499 },
    ],
    issueDate: "20/02/2026", dueDate: "05/03/2026", paidDate: "22/02/2026",
    paymentMethod: "Carte Visa ****4242", creditApplied: 0, recurring: false,
  },
  {
    id: "inv-008", number: "INV-2026-0035", userId: "USR-007", userName: "Mattias Renard", userEmail: "mattias.r@proton.me", userInitials: "MR", userColor: "bg-indigo-500", userPlan: "Enterprise",
    status: "refunded", amount: 99, tax: 19.80, total: 118.80, currency: "€",
    items: [
      { description: "Plan Enterprise — Février 2026 (doublon)", quantity: 1, unitPrice: 99, total: 99 },
    ],
    issueDate: "01/02/2026", dueDate: "15/02/2026", paidDate: "01/02/2026",
    paymentMethod: "Carte Mastercard ****8910", creditApplied: 0, recurring: false,
    notes: "Remboursement pour double facturation",
  },
  {
    id: "inv-009", number: "INV-2026-0034", userId: "USR-002", userName: "Sofia Martin", userEmail: "sofia.martin@gmail.com", userInitials: "SM", userColor: "bg-rose-500", userPlan: "Pro",
    status: "paid", amount: 29, tax: 5.80, total: 24.80, currency: "€",
    items: [
      { description: "Plan Pro — Février 2026", quantity: 1, unitPrice: 29, total: 29 },
    ],
    issueDate: "01/02/2026", dueDate: "15/02/2026", paidDate: "04/02/2026",
    paymentMethod: "Carte Visa ****1234", creditApplied: 10, recurring: true, recurringPeriod: "Mensuel",
    notes: "10€ de crédit appliqué (code WELCOME10)",
  },
  {
    id: "inv-010", number: "INV-2026-0033", userId: "USR-008", userName: "Amira Salah", userEmail: "amira.s@yahoo.com", userInitials: "AS", userColor: "bg-amber-500", userPlan: "Starter",
    status: "draft", amount: 9, tax: 1.80, total: 10.80, currency: "€",
    items: [
      { description: "Plan Starter — Avril 2026", quantity: 1, unitPrice: 9, total: 9 },
    ],
    issueDate: "01/04/2026", dueDate: "15/04/2026",
    creditApplied: 0, recurring: true, recurringPeriod: "Mensuel",
  },
];

// Chart data
const revenueByMonth = [
  { name: "Oct", revenue: 2800 },
  { name: "Nov", revenue: 3200 },
  { name: "Déc", revenue: 3600 },
  { name: "Jan", revenue: 4100 },
  { name: "Fév", revenue: 4500 },
  { name: "Mar", revenue: 5200 },
];

const statusBreakdown = [
  { name: "Payées", value: 55, color: "#22c55e" },
  { name: "En attente", value: 20, color: "#f59e0b" },
  { name: "En retard", value: 12, color: "#ef4444" },
  { name: "Brouillon", value: 8, color: "#3b82f6" },
  { name: "Annulées", value: 5, color: "#94a3b8" },
];

// ─── Invoice Detail Panel ─────────────────────────────────────────────────────

function InvoiceDetailPanel({
  invoice,
  onClose,
  onAction,
}: {
  invoice: Invoice;
  onClose: () => void;
  onAction: (action: string, invoiceId: string) => void;
}) {
  const status = statusConfig[invoice.status];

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
          <div className="flex items-center gap-3">
            <div className={`rounded-lg ${status.bg} p-2`}>
              <status.icon className={`h-4 w-4 ${status.color}`} />
            </div>
            <div>
              <h3 className="font-semibold">{invoice.number}</h3>
              <Badge variant="outline" className={`${status.bg} ${status.color} border-0 text-[10px]`}>
                <span className={`mr-1.5 h-1.5 w-1.5 rounded-full inline-block ${status.dot}`} />
                {status.label}
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => { navigator.clipboard.writeText(invoice.number); toast.success("Numéro copié"); }}>
              <CopyIcon className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose}><XIcon className="h-4 w-4" /></Button>
          </div>
        </div>
      </div>

      {/* Amount Header */}
      <div className="p-6 border-b text-center">
        <p className="text-4xl font-bold tracking-tight">{invoice.total.toFixed(2)}{invoice.currency}</p>
        <p className="text-sm text-muted-foreground mt-1">
          {invoice.amount.toFixed(2)}{invoice.currency} HT + {invoice.tax.toFixed(2)}{invoice.currency} TVA
          {invoice.creditApplied > 0 && (
            <span className="text-green-600"> — {invoice.creditApplied}{invoice.currency} crédit appliqué</span>
          )}
        </p>
        {invoice.recurring && (
          <Badge variant="outline" className="mt-2 gap-1 bg-violet-50 dark:bg-violet-900/20 text-violet-600 border-0">
            <RefreshCwIcon className="h-3 w-3" /> Récurrent {invoice.recurringPeriod}
          </Badge>
        )}
      </div>

      {/* Client info */}
      <div className="p-5 border-b">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Client</h4>
        <div className="flex items-center gap-3">
          <div className={`h-11 w-11 rounded-full ${invoice.userColor} text-white flex items-center justify-center font-semibold text-sm`}>
            {invoice.userInitials}
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold">{invoice.userName}</p>
            <p className="text-xs text-muted-foreground">{invoice.userEmail}</p>
          </div>
          <Badge variant="outline" className="text-[10px]">{invoice.userPlan}</Badge>
        </div>
      </div>

      {/* Dates & Payment */}
      <div className="p-5 border-b">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Détails</h4>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Date d'émission", value: invoice.issueDate, icon: CalendarIcon },
            { label: "Date d'échéance", value: invoice.dueDate, icon: ClockIcon },
            ...(invoice.paidDate ? [{ label: "Date de paiement", value: invoice.paidDate, icon: CheckCircleIcon }] : []),
            ...(invoice.paymentMethod ? [{ label: "Moyen de paiement", value: invoice.paymentMethod, icon: CreditCardIcon }] : []),
          ].map(item => (
            <div key={item.label} className="rounded-lg border p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <item.icon className="h-3 w-3 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{item.label}</span>
              </div>
              <p className="text-sm font-medium">{item.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Line items */}
      <div className="p-5 border-b">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Articles</h4>
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-muted/50">
                <th className="px-3 py-2 text-left text-[10px] font-medium text-muted-foreground uppercase">Description</th>
                <th className="px-3 py-2 text-center text-[10px] font-medium text-muted-foreground uppercase">Qté</th>
                <th className="px-3 py-2 text-right text-[10px] font-medium text-muted-foreground uppercase">Prix unit.</th>
                <th className="px-3 py-2 text-right text-[10px] font-medium text-muted-foreground uppercase">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, i) => (
                <tr key={i} className="border-t">
                  <td className="px-3 py-2.5 text-sm">{item.description}</td>
                  <td className="px-3 py-2.5 text-sm text-center">{item.quantity}</td>
                  <td className="px-3 py-2.5 text-sm text-right">{item.unitPrice.toFixed(2)}€</td>
                  <td className="px-3 py-2.5 text-sm text-right font-medium">{item.total.toFixed(2)}€</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-muted/30">
              <tr className="border-t">
                <td colSpan={3} className="px-3 py-2 text-sm text-right text-muted-foreground">Sous-total HT</td>
                <td className="px-3 py-2 text-sm text-right font-medium">{invoice.amount.toFixed(2)}€</td>
              </tr>
              <tr>
                <td colSpan={3} className="px-3 py-2 text-sm text-right text-muted-foreground">TVA (20%)</td>
                <td className="px-3 py-2 text-sm text-right font-medium">{invoice.tax.toFixed(2)}€</td>
              </tr>
              {invoice.creditApplied > 0 && (
                <tr>
                  <td colSpan={3} className="px-3 py-2 text-sm text-right text-green-600">Crédit appliqué</td>
                  <td className="px-3 py-2 text-sm text-right font-medium text-green-600">-{invoice.creditApplied.toFixed(2)}€</td>
                </tr>
              )}
              <tr className="border-t">
                <td colSpan={3} className="px-3 py-3 text-sm text-right font-bold">Total TTC</td>
                <td className="px-3 py-3 text-right text-lg font-bold">{invoice.total.toFixed(2)}€</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Notes */}
      {invoice.notes && (
        <div className="p-5 border-b">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Notes</h4>
          <p className="text-sm text-muted-foreground bg-muted/30 rounded-lg p-3">{invoice.notes}</p>
        </div>
      )}

      {/* Actions */}
      <div className="p-5">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Actions</h4>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => onAction("download", invoice.id)}>
            <FileDownIcon className="h-3.5 w-3.5" /> Télécharger PDF
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => onAction("send", invoice.id)}>
            <SendIcon className="h-3.5 w-3.5" /> Envoyer par email
          </Button>
          {invoice.status === "pending" && (
            <Button variant="outline" size="sm" className="gap-1.5 text-green-600" onClick={() => onAction("mark-paid", invoice.id)}>
              <CheckCircleIcon className="h-3.5 w-3.5" /> Marquer payée
            </Button>
          )}
          {invoice.status === "overdue" && (
            <Button variant="outline" size="sm" className="gap-1.5 text-amber-600" onClick={() => onAction("send-reminder", invoice.id)}>
              <MailIcon className="h-3.5 w-3.5" /> Relancer
            </Button>
          )}
          {(invoice.status === "pending" || invoice.status === "draft") && (
            <Button variant="outline" size="sm" className="gap-1.5 text-red-600" onClick={() => onAction("cancel", invoice.id)}>
              <BanIcon className="h-3.5 w-3.5" /> Annuler
            </Button>
          )}
          {invoice.status === "paid" && (
            <Button variant="outline" size="sm" className="gap-1.5 text-violet-600" onClick={() => onAction("refund", invoice.id)}>
              <RefreshCwIcon className="h-3.5 w-3.5" /> Rembourser
            </Button>
          )}
          {invoice.status === "draft" && (
            <Button variant="outline" size="sm" className="gap-1.5 text-blue-600" onClick={() => onAction("finalize", invoice.id)}>
              <ZapIcon className="h-3.5 w-3.5" /> Finaliser
            </Button>
          )}
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => onAction("apply-credit", invoice.id)}>
            <CoinsIcon className="h-3.5 w-3.5" /> Appliquer crédit
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Create Invoice Modal ─────────────────────────────────────────────────────

function CreateInvoiceModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (inv: Partial<Invoice>) => void;
}) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    userName: "",
    userEmail: "",
    plan: "pro" as string,
    description: "",
    amount: "",
    dueDate: "",
    notes: "",
    recurring: false,
    recurringPeriod: "Mensuel",
  });

  const users = [
    { name: "Toby Belhome", email: "hello@tobybelhome.com", initials: "TB", color: "bg-violet-500" },
    { name: "Sofia Martin", email: "sofia.martin@gmail.com", initials: "SM", color: "bg-rose-500" },
    { name: "Mattias Renard", email: "mattias.r@proton.me", initials: "MR", color: "bg-indigo-500" },
    { name: "Karim Benzaoui", email: "karim.benz@outlook.com", initials: "KB", color: "bg-emerald-500" },
    { name: "Nadia Boukhris", email: "nadia.b@gmail.com", initials: "NB", color: "bg-teal-500" },
    { name: "Amira Salah", email: "amira.s@yahoo.com", initials: "AS", color: "bg-amber-500" },
  ];

  const selectedUser = users.find(u => u.email === form.userEmail);
  const amt = Number(form.amount) || 0;
  const tax = amt * 0.2;
  const total = amt + tax;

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
        className="w-full max-w-lg rounded-2xl bg-background border shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h3 className="text-lg font-semibold">Créer une facture</h3>
            <p className="text-sm text-muted-foreground">Étape {step + 1} sur 3</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><XIcon className="h-4 w-4" /></Button>
        </div>

        <div className="h-1 bg-muted">
          <motion.div className="h-full bg-gradient-to-r from-primary to-violet-500" animate={{ width: `${((step + 1) / 3) * 100}%` }} />
        </div>

        <div className="p-5 space-y-4">
          {step === 0 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Client</label>
                <Select value={form.userEmail} onValueChange={(v) => { const u = users.find(x => x.email === v); setForm({ ...form, userEmail: v, userName: u?.name || "" }); }}>
                  <SelectTrigger><SelectValue placeholder="Sélectionner un client" /></SelectTrigger>
                  <SelectContent>
                    {users.map(u => (
                      <SelectItem key={u.email} value={u.email}>
                        <span className="flex items-center gap-2">
                          <span className={`h-5 w-5 rounded-full ${u.color} text-[10px] text-white flex items-center justify-center font-semibold`}>{u.initials}</span>
                          {u.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Description</label>
                <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="ex: Plan Pro — Avril 2026" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Montant HT (€)</label>
                  <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" />
                  <div className="flex gap-1.5 flex-wrap">
                    {[9, 29, 99, 499].map(a => (
                      <button key={a} onClick={() => setForm({ ...form, amount: String(a) })} className={`rounded-full px-2.5 py-0.5 text-[11px] border ${form.amount === String(a) ? "bg-primary text-primary-foreground border-primary" : "hover:border-primary/50"}`}>
                        {a}€
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Échéance</label>
                  <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
                </div>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              <div className="flex items-center gap-3 rounded-lg border p-3">
                <input type="checkbox" checked={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.checked })} className="rounded" />
                <div className="flex-1">
                  <p className="text-sm font-medium">Facture récurrente</p>
                  <p className="text-xs text-muted-foreground">Générer automatiquement cette facture chaque période</p>
                </div>
                <RefreshCwIcon className="h-4 w-4 text-muted-foreground" />
              </div>
              {form.recurring && (
                <Select value={form.recurringPeriod} onValueChange={(v) => setForm({ ...form, recurringPeriod: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Mensuel", "Trimestriel", "Annuel"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Notes internes <span className="text-muted-foreground font-normal">(optionnel)</span></label>
                <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notes visibles par les admins uniquement..." className="min-h-[60px]" />
              </div>

              {/* Preview */}
              <div className="rounded-xl border bg-muted/20 p-4 space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Aperçu</p>
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">Sous-total HT</span><span className="font-medium">{amt.toFixed(2)}€</span></div>
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">TVA (20%)</span><span className="font-medium">{tax.toFixed(2)}€</span></div>
                <div className="flex justify-between text-sm font-bold border-t pt-2"><span>Total TTC</span><span className="text-lg">{total.toFixed(2)}€</span></div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              <div className="rounded-xl border bg-muted/20 p-5 space-y-4 text-center">
                <div className="mx-auto h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                  <ReceiptIcon className="h-7 w-7 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{total.toFixed(2)}€</p>
                  <p className="text-sm text-muted-foreground">{form.description || "Facture"}</p>
                </div>
                <div className="space-y-2 text-sm text-left">
                  {[
                    { label: "Client", value: form.userName },
                    { label: "Email", value: form.userEmail },
                    { label: "Montant HT", value: `${amt.toFixed(2)}€` },
                    { label: "TVA", value: `${tax.toFixed(2)}€` },
                    { label: "Échéance", value: form.dueDate || "Non définie" },
                    ...(form.recurring ? [{ label: "Récurrence", value: form.recurringPeriod }] : []),
                  ].map(item => (
                    <div key={item.label} className="flex justify-between">
                      <span className="text-muted-foreground">{item.label}</span>
                      <span className="font-medium">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </div>

        <div className="flex justify-between border-t p-5">
          <Button variant="outline" onClick={() => step > 0 ? setStep(step - 1) : onClose()}>
            {step === 0 ? "Annuler" : "Retour"}
          </Button>
          <Button onClick={() => {
            if (step === 0) {
              if (!form.userEmail || !form.description || !form.amount) { toast.error("Remplissez tous les champs"); return; }
              setStep(1);
            } else if (step === 1) {
              setStep(2);
            } else {
              onSave({
                userName: form.userName,
                userEmail: form.userEmail,
                amount: amt,
                tax,
                total,
                items: [{ description: form.description, quantity: 1, unitPrice: amt, total: amt }],
                dueDate: form.dueDate,
                notes: form.notes || undefined,
                recurring: form.recurring,
                recurringPeriod: form.recurring ? form.recurringPeriod : undefined,
              });
            }
          }}>
            {step === 2 ? <><CheckCircleIcon className="h-4 w-4 mr-1.5" /> Créer la facture</> : "Suivant"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function AdminInvoicesPage() {
  const [invoices, setInvoices] = useState(mockInvoices);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortKey, setSortKey] = useState<"issueDate" | "total" | "userName" | "dueDate">("issueDate");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  useAutoOpenAction(() => setShowCreate(true));
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<"list" | "overview">("overview");

  const filtered = useMemo(() => {
    let list = [...invoices];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(inv => inv.number.toLowerCase().includes(q) || inv.userName.toLowerCase().includes(q) || inv.userEmail.toLowerCase().includes(q));
    }
    if (filterStatus !== "all") list = list.filter(inv => inv.status === filterStatus);
    list.sort((a, b) => {
      const cmp = sortKey === "total" ? a.total - b.total : String(a[sortKey]).localeCompare(String(b[sortKey]));
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [invoices, search, filterStatus, sortKey, sortDir]);

  const handleAction = useCallback((action: string, invoiceId: string) => {
    const labels: Record<string, string> = {
      "mark-paid": "marquée comme payée",
      "cancel": "annulée",
      "refund": "remboursée",
      "finalize": "finalisée",
      "send": "envoyée par email",
      "send-reminder": "relance envoyée",
      "download": "PDF téléchargé",
      "apply-credit": "crédit appliqué",
    };

    setInvoices(prev => prev.map(inv => {
      if (inv.id !== invoiceId) return inv;
      switch (action) {
        case "mark-paid": return { ...inv, status: "paid" as const, paidDate: new Date().toLocaleDateString("fr-FR"), paymentMethod: "Marqué manuellement" };
        case "cancel": return { ...inv, status: "cancelled" as const };
        case "refund": return { ...inv, status: "refunded" as const };
        case "finalize": return { ...inv, status: "pending" as const };
        case "apply-credit": return { ...inv, creditApplied: inv.creditApplied + 10, total: Math.max(0, inv.total - 10) };
        default: return inv;
      }
    }));

    if (selectedInvoice?.id === invoiceId) {
      setSelectedInvoice(prev => prev ? invoices.find(i => i.id === invoiceId) || prev : null);
    }

    toast.success(`Facture ${labels[action] || action}`);
  }, [invoices, selectedInvoice]);

  const handleCreateInvoice = (data: Partial<Invoice>) => {
    const user = mockInvoices.find(i => i.userEmail === data.userEmail);
    const newInv: Invoice = {
      id: `inv-${String(invoices.length + 1).padStart(3, "0")}`,
      number: `INV-2026-${String(invoices.length + 43).padStart(4, "0")}`,
      userId: user?.userId || "USR-NEW",
      userName: data.userName || "",
      userEmail: data.userEmail || "",
      userInitials: (data.userName || "").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2),
      userColor: user?.userColor || "bg-slate-500",
      userPlan: user?.userPlan || "Free",
      status: "draft",
      amount: data.amount || 0,
      tax: data.tax || 0,
      total: data.total || 0,
      currency: "€",
      items: data.items || [],
      issueDate: new Date().toLocaleDateString("fr-FR"),
      dueDate: data.dueDate || "",
      creditApplied: 0,
      recurring: data.recurring || false,
      recurringPeriod: data.recurringPeriod,
      notes: data.notes,
    };
    setInvoices(prev => [newInv, ...prev]);
    setShowCreate(false);
    toast.success("Facture créée avec succès");
  };

  const handleExportCSV = () => {
    const sep = ";";
    const bom = "\uFEFF";
    const csv = bom + [
      ["Numero", "Client", "Email", "Montant HT", "TVA", "Total TTC", "Statut", "Date emission", "Echeance", "Date paiement"].join(sep),
      ...filtered.map(inv => [inv.number, inv.userName, inv.userEmail, inv.amount, inv.tax, inv.total, inv.status, inv.issueDate, inv.dueDate, inv.paidDate || ""].join(sep))
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `factures-${new Date().toISOString().slice(0, 10)}.csv`;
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
    doc.text("Jaido - Factures", 14, 12);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Exporte le ${date} | ${filtered.length} facture(s)`, 14, 20);
    const totalRev = filtered.filter(i => i.status === "paid").reduce((s, i) => s + i.total, 0);
    doc.text(`Revenus: ${totalRev.toFixed(2)}€`, pageW - 14, 12, { align: "right" });

    const headers = ["Numero", "Client", "Montant HT", "TVA", "Total TTC", "Statut", "Emission", "Echeance", "Paiement"];
    const colWidths = [28, 35, 22, 18, 22, 20, 24, 24, 24];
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
    filtered.forEach((inv, idx) => {
      if (idx % 2 === 0) { doc.setFillColor(250, 250, 252); doc.rect(startX - 2, y - 4, colWidths.reduce((a, b) => a + b, 0) + 4, 7, "F"); }

      const sc: Record<string, [number, number, number]> = { paid: [16, 185, 129], pending: [245, 158, 11], overdue: [239, 68, 68], cancelled: [148, 163, 184], draft: [59, 130, 246], refunded: [139, 92, 246] };
      const c = sc[inv.status] || [148, 163, 184];
      doc.setFillColor(c[0], c[1], c[2]);
      doc.circle(startX - 0.5, y - 1.5, 1, "F");

      doc.setTextColor(30, 30, 40);
      doc.setFontSize(7);
      x = startX;
      const row = [inv.number, inv.userName, `${inv.amount}€`, `${inv.tax}€`, `${inv.total}€`, inv.status, inv.issueDate, inv.dueDate, inv.paidDate || "-"];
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

    doc.save(`factures-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success("Export PDF telecharge");
  };

  // KPIs
  const totalRevenue = invoices.filter(i => i.status === "paid").reduce((s, i) => s + i.total, 0);
  const pendingAmount = invoices.filter(i => i.status === "pending").reduce((s, i) => s + i.total, 0);
  const overdueAmount = invoices.filter(i => i.status === "overdue").reduce((s, i) => s + i.total, 0);
  const paidCount = invoices.filter(i => i.status === "paid").length;

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  };

  const SortHeader = ({ label, k }: { label: string; k: typeof sortKey }) => (
    <th
      className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground select-none"
      onClick={() => { if (sortKey === k) setSortDir(d => d === "asc" ? "desc" : "asc"); else { setSortKey(k); setSortDir("desc"); } }}
    >
      <div className="flex items-center gap-1">
        {label}
        {sortKey === k ? (sortDir === "asc" ? <ChevronUpIcon className="h-3 w-3" /> : <ChevronDownIcon className="h-3 w-3" />) : <ArrowUpDownIcon className="h-3 w-3 opacity-30" />}
      </div>
    </th>
  );

  const tabs = [
    { id: "overview" as const, label: "Vue d'ensemble", icon: BarChart3Icon },
    { id: "list" as const, label: "Toutes les factures", icon: ReceiptIcon, badge: invoices.filter(i => i.status === "overdue").length },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2.5">
            <ReceiptIcon className="h-6 w-6 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">Gestion des Factures</h1>
              <Badge variant="outline" className="bg-primary/5">Admin</Badge>
            </div>
            <p className="text-sm text-muted-foreground">Créez, suivez et gérez toutes les factures de la plateforme</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExportCSV}>
            <DownloadIcon className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExportPDF}>
            <DownloadIcon className="h-4 w-4" /> PDF
          </Button>
          <Button size="sm" className="gap-1.5" onClick={() => setShowCreate(true)}>
            <PlusIcon className="h-4 w-4" /> Créer une facture
          </Button>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="border-b">
        <div className="flex gap-0">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors ${activeTab === tab.id ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {tab.badge && tab.badge > 0 && <span className="ml-1 rounded-full bg-red-100 text-red-600 px-1.5 py-0.5 text-[10px] font-semibold">{tab.badge}</span>}
              {activeTab === tab.id && <motion.div layoutId="inv-tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ─── Overview ──────────────────────────────────────────── */}
        {activeTab === "overview" && (
          <motion.div key="overview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
            {/* KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "REVENUS ENCAISSÉS", value: `${totalRevenue.toFixed(2)}€`, icon: DollarSignIcon, color: "text-green-500", trend: "+18.5%", trendUp: true, sub: "ce mois" },
                { label: "EN ATTENTE", value: `${pendingAmount.toFixed(2)}€`, icon: ClockIcon, color: "text-amber-500", trend: `${invoices.filter(i => i.status === "pending").length} factures`, trendUp: true, sub: "" },
                { label: "EN RETARD", value: `${overdueAmount.toFixed(2)}€`, icon: AlertTriangleIcon, color: "text-red-500", trend: `${invoices.filter(i => i.status === "overdue").length} factures`, trendUp: false, sub: "" },
                { label: "TAUX DE PAIEMENT", value: `${Math.round((paidCount / invoices.length) * 100)}%`, icon: CheckCircleIcon, color: "text-violet-500", trend: "+2.3%", trendUp: true, sub: "vs mois dernier" },
              ].map((kpi, i) => (
                <motion.div key={kpi.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                  <Card>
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
                            {kpi.sub && <span className="text-xs text-muted-foreground">{kpi.sub}</span>}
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

            {/* Charts */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-8">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Revenus mensuels</CardTitle>
                  <p className="text-sm text-muted-foreground">Évolution sur les 6 derniers mois</p>
                </CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueByMonth}>
                        <defs>
                          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="name" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                        <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                        <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", backgroundColor: "hsl(var(--background))" }} />
                        <Area type="monotone" dataKey="revenue" name="Revenus (€)" stroke="hsl(var(--primary))" fill="url(#revGrad)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Répartition des statuts</CardTitle>
                  <p className="text-sm text-muted-foreground">Sur toutes les factures</p>
                </CardHeader>
                <CardContent>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={statusBreakdown} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                          {statusBreakdown.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", backgroundColor: "hsl(var(--background))" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center mt-2">
                    {statusBreakdown.map(item => (
                      <div key={item.name} className="flex items-center gap-1.5 text-xs">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                        {item.name} <span className="text-muted-foreground">{item.value}%</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent overdue */}
            {invoices.filter(i => i.status === "overdue").length > 0 && (
              <Card className="border-red-200 dark:border-red-800">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangleIcon className="h-4 w-4 text-red-500" />
                    <CardTitle className="text-base text-red-600">Factures en retard</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {invoices.filter(i => i.status === "overdue").map(inv => (
                      <div key={inv.id} className="flex items-center justify-between rounded-lg bg-red-50/50 dark:bg-red-900/10 p-3 cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" onClick={() => setSelectedInvoice(inv)}>
                        <div className="flex items-center gap-3">
                          <div className={`h-8 w-8 rounded-full ${inv.userColor} text-white flex items-center justify-center text-xs font-semibold`}>{inv.userInitials}</div>
                          <div>
                            <p className="text-sm font-medium">{inv.number} — {inv.userName}</p>
                            <p className="text-xs text-muted-foreground">Échéance : {inv.dueDate}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-red-600">{inv.total.toFixed(2)}€</span>
                          <Button size="sm" variant="outline" className="gap-1 text-amber-600" onClick={(e) => { e.stopPropagation(); handleAction("send-reminder", inv.id); }}>
                            <MailIcon className="h-3.5 w-3.5" /> Relancer
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}

        {/* ─── Invoice List ──────────────────────────────────────── */}
        {activeTab === "list" && (
          <motion.div key="list" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            {/* Filters */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                  <div className="relative flex-1">
                    <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="Rechercher par numéro, client ou email..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
                    {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2"><XIcon className="h-4 w-4 text-muted-foreground" /></button>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger className="w-[150px] h-9 text-sm"><SelectValue placeholder="Statut" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous les statuts</SelectItem>
                        {Object.entries(statusConfig).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <span className="text-xs text-muted-foreground">{filtered.length} facture(s)</span>
                  </div>
                </div>

                {/* Bulk */}
                <AnimatePresence>
                  {selectedIds.size > 0 && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                        <span className="text-sm font-medium">{selectedIds.size} sélectionnée(s)</span>
                        <Button size="sm" variant="outline" className="gap-1 text-green-600" onClick={() => { selectedIds.forEach(id => handleAction("mark-paid", id)); setSelectedIds(new Set()); }}>
                          <CheckIcon className="h-3.5 w-3.5" /> Marquer payées
                        </Button>
                        <Button size="sm" variant="outline" className="gap-1" onClick={() => { selectedIds.forEach(id => handleAction("send", id)); setSelectedIds(new Set()); toast.success(`${selectedIds.size} facture(s) envoyée(s)`); }}>
                          <SendIcon className="h-3.5 w-3.5" /> Envoyer
                        </Button>
                        <Button size="sm" variant="outline" className="gap-1 text-red-600" onClick={() => { selectedIds.forEach(id => handleAction("cancel", id)); setSelectedIds(new Set()); }}>
                          <BanIcon className="h-3.5 w-3.5" /> Annuler
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>

            {/* Table */}
            <Card>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="px-4 py-3 w-10">
                        <input type="checkbox" checked={filtered.length > 0 && selectedIds.size === filtered.length} onChange={() => { if (selectedIds.size === filtered.length) setSelectedIds(new Set()); else setSelectedIds(new Set(filtered.map(i => i.id))); }} className="rounded" />
                      </th>
                      <SortHeader label="Numéro" k="issueDate" />
                      <SortHeader label="Client" k="userName" />
                      <th className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Statut</th>
                      <SortHeader label="Total TTC" k="total" />
                      <SortHeader label="Échéance" k="dueDate" />
                      <th className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Paiement</th>
                      <th className="px-4 py-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((inv, i) => {
                      const st = statusConfig[inv.status];
                      return (
                        <motion.tr
                          key={inv.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: i * 0.02 }}
                          className="border-b last:border-0 hover:bg-muted/30 cursor-pointer transition-colors group"
                          onClick={() => setSelectedInvoice(inv)}
                        >
                          <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                            <input type="checkbox" checked={selectedIds.has(inv.id)} onChange={() => toggleSelect(inv.id)} className="rounded" />
                          </td>
                          <td className="px-4 py-3">
                            <div>
                              <p className="text-sm font-medium">{inv.number}</p>
                              <p className="text-xs text-muted-foreground">{inv.issueDate}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className={`h-8 w-8 rounded-full ${inv.userColor} text-white flex items-center justify-center text-xs font-semibold`}>{inv.userInitials}</div>
                              <div>
                                <p className="text-sm font-medium">{inv.userName}</p>
                                <p className="text-xs text-muted-foreground">{inv.userPlan}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className={`${st.bg} ${st.color} border-0 text-[11px]`}>
                              <span className={`mr-1.5 h-1.5 w-1.5 rounded-full inline-block ${st.dot}`} />
                              {st.label}
                            </Badge>
                            {inv.recurring && <RefreshCwIcon className="inline h-3 w-3 ml-1.5 text-violet-400" />}
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-sm font-bold">{inv.total.toFixed(2)}€</p>
                            {inv.creditApplied > 0 && <p className="text-[10px] text-green-600">-{inv.creditApplied}€ crédit</p>}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">{inv.dueDate}</td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">{inv.paymentMethod ? inv.paymentMethod.split(" ").slice(0, 2).join(" ") : "—"}</td>
                          <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100" onClick={() => handleAction("download", inv.id)}>
                              <FileDownIcon className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {filtered.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16">
                  <SearchIcon className="h-10 w-10 text-muted-foreground/30 mb-3" />
                  <p className="text-sm text-muted-foreground">Aucune facture trouvée</p>
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail Panel */}
      <AnimatePresence>
        {selectedInvoice && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-30 bg-black/20" onClick={() => setSelectedInvoice(null)} />
            <InvoiceDetailPanel invoice={invoices.find(i => i.id === selectedInvoice.id) || selectedInvoice} onClose={() => setSelectedInvoice(null)} onAction={handleAction} />
          </>
        )}
      </AnimatePresence>

      {/* Create Modal */}
      <AnimatePresence>
        {showCreate && <CreateInvoiceModal onClose={() => setShowCreate(false)} onSave={handleCreateInvoice} />}
      </AnimatePresence>
    </div>
  );
}
