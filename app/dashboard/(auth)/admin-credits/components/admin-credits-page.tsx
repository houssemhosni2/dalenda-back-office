"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useAutoOpenAction } from "@/lib/use-auto-open-action";
import { motion, AnimatePresence } from "motion/react";
import {
  CoinsIcon,
  SearchIcon,
  PlusIcon,
  MinusIcon,
  DownloadIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ArrowUpDownIcon,
  XIcon,
  UserIcon,
  CalendarIcon,
  ClockIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  ArrowUpRightIcon,
  ArrowDownLeftIcon,
  RefreshCwIcon,
  GiftIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  CreditCardIcon,
  WalletIcon,
  SparklesIcon,
  ZapIcon,
  ShieldCheckIcon,
  EyeIcon,
  FileTextIcon,
  FilterIcon,
  ReceiptIcon,
  SendIcon,
  UsersIcon,
  BarChart3Icon,
  ArrowRightIcon,
  CopyIcon,
  BadgeCheckIcon,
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

type TransactionType = "credit" | "debit" | "bonus" | "refund" | "expiry" | "transfer";
type TransactionStatus = "completed" | "pending" | "failed" | "cancelled";

interface CreditTransaction {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userInitials: string;
  userColor: string;
  type: TransactionType;
  amount: number;
  balance: number;
  reason: string;
  note?: string;
  date: string;
  status: TransactionStatus;
  adminBy?: string;
}

interface UserBalance {
  userId: string;
  name: string;
  email: string;
  initials: string;
  color: string;
  verified: boolean;
  plan: string;
  balance: number;
  totalEarned: number;
  totalSpent: number;
  lastActivity: string;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const typeConfig: Record<TransactionType, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  credit: { label: "Crédit", icon: PlusIcon, color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-900/30" },
  debit: { label: "Débit", icon: MinusIcon, color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30" },
  bonus: { label: "Bonus", icon: GiftIcon, color: "text-violet-600 dark:text-violet-400", bg: "bg-violet-50 dark:bg-violet-900/30" },
  refund: { label: "Remboursement", icon: RefreshCwIcon, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/30" },
  expiry: { label: "Expiration", icon: ClockIcon, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30" },
  transfer: { label: "Transfert", icon: SendIcon, color: "text-cyan-600 dark:text-cyan-400", bg: "bg-cyan-50 dark:bg-cyan-900/30" },
};

const statusConfig: Record<TransactionStatus, { label: string; color: string; bg: string; dot: string }> = {
  completed: { label: "Complété", color: "text-green-600", bg: "bg-green-50 dark:bg-green-900/30", dot: "bg-green-500" },
  pending: { label: "En attente", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500" },
  failed: { label: "Échoué", color: "text-red-600", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500" },
  cancelled: { label: "Annulé", color: "text-slate-500", bg: "bg-slate-50 dark:bg-slate-900/30", dot: "bg-slate-400" },
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

const mockTransactions: CreditTransaction[] = [
  { id: "TXN-001", userId: "USR-001", userName: "Toby Belhome", userEmail: "hello@tobybelhome.com", userInitials: "TB", userColor: "bg-violet-500", type: "credit", amount: 500, balance: 2340, reason: "Achat pack Enterprise", date: "Aujourd'hui, 14h32", status: "completed", adminBy: "Système" },
  { id: "TXN-002", userId: "USR-002", userName: "Sofia Martin", userEmail: "sofia.martin@gmail.com", userInitials: "SM", userColor: "bg-rose-500", type: "debit", amount: 45, balance: 1522, reason: "Génération AI image x15", date: "Aujourd'hui, 12h18", status: "completed" },
  { id: "TXN-003", userId: "USR-007", userName: "Mattias Renard", userEmail: "mattias.r@proton.me", userInitials: "MR", userColor: "bg-indigo-500", type: "bonus", amount: 200, balance: 4700, reason: "Bonus fidélité 6 mois", note: "Programme fidélité automatique", date: "Aujourd'hui, 10h00", status: "completed", adminBy: "Admin" },
  { id: "TXN-004", userId: "USR-003", userName: "Karim Benzaoui", userEmail: "karim.benz@outlook.com", userInitials: "KB", userColor: "bg-emerald-500", type: "debit", amount: 120, balance: 770, reason: "AI Chat — 400 requêtes", date: "Hier, 21h30", status: "completed" },
  { id: "TXN-005", userId: "USR-006", userName: "Nadia Boukhris", userEmail: "nadia.b@gmail.com", userInitials: "NB", userColor: "bg-teal-500", type: "refund", amount: 75, balance: 1275, reason: "Remboursement erreur facturation", note: "Ticket TK-1042", date: "Hier, 15h00", status: "completed", adminBy: "Admin" },
  { id: "TXN-006", userId: "USR-008", userName: "Amira Salah", userEmail: "amira.s@yahoo.com", userInitials: "AS", userColor: "bg-amber-500", type: "credit", amount: 50, balance: 50, reason: "Crédit bienvenue nouveau compte", date: "Hier, 09h00", status: "completed", adminBy: "Système" },
  { id: "TXN-007", userId: "USR-004", userName: "Lisa Kowalski", userEmail: "lisa.k@hotmail.com", userInitials: "LK", userColor: "bg-pink-500", type: "expiry", amount: 30, balance: 204, reason: "Crédits bonus expirés (30 jours)", date: "Il y a 2 jours", status: "completed", adminBy: "Système" },
  { id: "TXN-008", userId: "USR-002", userName: "Sofia Martin", userEmail: "sofia.martin@gmail.com", userInitials: "SM", userColor: "bg-rose-500", type: "transfer", amount: 100, balance: 1567, reason: "Transfert vers workspace Design Team", date: "Il y a 3 jours", status: "completed" },
  { id: "TXN-009", userId: "USR-001", userName: "Toby Belhome", userEmail: "hello@tobybelhome.com", userInitials: "TB", userColor: "bg-violet-500", type: "debit", amount: 200, balance: 1840, reason: "Automatisation avancée x10", date: "Il y a 3 jours", status: "completed" },
  { id: "TXN-010", userId: "USR-007", userName: "Mattias Renard", userEmail: "mattias.r@proton.me", userInitials: "MR", userColor: "bg-indigo-500", type: "credit", amount: 1000, balance: 4500, reason: "Achat pack Enterprise annuel", date: "Il y a 5 jours", status: "completed" },
  { id: "TXN-011", userId: "USR-003", userName: "Karim Benzaoui", userEmail: "karim.benz@outlook.com", userInitials: "KB", userColor: "bg-emerald-500", type: "credit", amount: 200, balance: 890, reason: "Achat pack Pro", date: "Il y a 7 jours", status: "pending" },
  { id: "TXN-012", userId: "USR-006", userName: "Nadia Boukhris", userEmail: "nadia.b@gmail.com", userInitials: "NB", userColor: "bg-teal-500", type: "debit", amount: 80, balance: 1200, reason: "Text-to-Speech premium", date: "Il y a 7 jours", status: "failed" },
];

const mockBalances: UserBalance[] = [
  { userId: "USR-001", name: "Toby Belhome", email: "hello@tobybelhome.com", initials: "TB", color: "bg-violet-500", verified: true, plan: "Enterprise", balance: 2340, totalEarned: 5500, totalSpent: 3160, lastActivity: "Aujourd'hui" },
  { userId: "USR-007", name: "Mattias Renard", email: "mattias.r@proton.me", initials: "MR", color: "bg-indigo-500", verified: true, plan: "Enterprise", balance: 4700, totalEarned: 8200, totalSpent: 3500, lastActivity: "Aujourd'hui" },
  { userId: "USR-002", name: "Sofia Martin", email: "sofia.martin@gmail.com", initials: "SM", color: "bg-rose-500", verified: true, plan: "Pro", balance: 1522, totalEarned: 3800, totalSpent: 2278, lastActivity: "Aujourd'hui" },
  { userId: "USR-006", name: "Nadia Boukhris", email: "nadia.b@gmail.com", initials: "NB", color: "bg-teal-500", verified: true, plan: "Pro", balance: 1275, totalEarned: 2900, totalSpent: 1625, lastActivity: "Hier" },
  { userId: "USR-003", name: "Karim Benzaoui", email: "karim.benz@outlook.com", initials: "KB", color: "bg-emerald-500", verified: false, plan: "Pro", balance: 770, totalEarned: 1500, totalSpent: 730, lastActivity: "Hier" },
  { userId: "USR-004", name: "Lisa Kowalski", email: "lisa.k@hotmail.com", initials: "LK", color: "bg-pink-500", verified: false, plan: "Starter", balance: 204, totalEarned: 450, totalSpent: 246, lastActivity: "Il y a 5 jours" },
  { userId: "USR-008", name: "Amira Salah", email: "amira.s@yahoo.com", initials: "AS", color: "bg-amber-500", verified: false, plan: "Starter", balance: 50, totalEarned: 50, totalSpent: 0, lastActivity: "Hier" },
];

// Chart data
const weeklyCredits = [
  { name: "Lun", credits: 1200, debits: 450 },
  { name: "Mar", credits: 800, debits: 620 },
  { name: "Mer", credits: 1500, debits: 780 },
  { name: "Jeu", credits: 950, debits: 520 },
  { name: "Ven", credits: 1800, debits: 900 },
  { name: "Sam", credits: 400, debits: 200 },
  { name: "Dim", credits: 300, debits: 150 },
];

const usageBreakdown = [
  { name: "AI Chat", value: 35, color: "#8b5cf6" },
  { name: "AI Images", value: 25, color: "#3b82f6" },
  { name: "Automatisation", value: 20, color: "#f59e0b" },
  { name: "TTS", value: 10, color: "#10b981" },
  { name: "Stockage", value: 10, color: "#6366f1" },
];

const creditsTrend = [
  { name: "Sem 1", total: 8500 },
  { name: "Sem 2", total: 9200 },
  { name: "Sem 3", total: 11000 },
  { name: "Sem 4", total: 10500 },
  { name: "Sem 5", total: 12800 },
  { name: "Sem 6", total: 14200 },
];

// ─── Adjust Credit Modal ──────────────────────────────────────────────────────

function AdjustCreditModal({
  users,
  onClose,
  onConfirm,
}: {
  users: UserBalance[];
  onClose: () => void;
  onConfirm: (data: { userId: string; type: TransactionType; amount: number; reason: string; note: string }) => void;
}) {
  const [selectedUser, setSelectedUser] = useState("");
  const [type, setType] = useState<TransactionType>("credit");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [step, setStep] = useState(0);

  const user = users.find(u => u.userId === selectedUser);
  const presetAmounts = [50, 100, 200, 500, 1000];
  const presetReasons: Record<string, string[]> = {
    credit: ["Achat de crédits", "Compensation support", "Migration plan", "Crédit promotionnel"],
    debit: ["Ajustement manuel", "Correction d'erreur", "Pénalité", "Annulation service"],
    bonus: ["Bonus fidélité", "Parrainage réussi", "Événement spécial", "Récompense engagement"],
    refund: ["Erreur facturation", "Service non fourni", "Résiliation anticipée", "Geste commercial"],
    expiry: ["Crédits expirés", "Fin de promotion"],
    transfer: ["Transfert workspace", "Transfert utilisateur"],
  };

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
        {/* Header */}
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h3 className="text-lg font-semibold">Ajuster les crédits</h3>
            <p className="text-sm text-muted-foreground">Étape {step + 1} sur 3</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><XIcon className="h-4 w-4" /></Button>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-muted">
          <motion.div
            className="h-full bg-gradient-to-r from-primary to-violet-500"
            initial={{ width: "33%" }}
            animate={{ width: `${((step + 1) / 3) * 100}%` }}
          />
        </div>

        <div className="p-5 space-y-5">
          {/* Step 0: Select user & type */}
          {step === 0 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Utilisateur</label>
                <Select value={selectedUser} onValueChange={setSelectedUser}>
                  <SelectTrigger><SelectValue placeholder="Sélectionner un utilisateur" /></SelectTrigger>
                  <SelectContent>
                    {users.map(u => (
                      <SelectItem key={u.userId} value={u.userId}>
                        <span className="flex items-center gap-2">
                          <span className={`h-5 w-5 rounded-full ${u.color} text-[10px] text-white flex items-center justify-center font-semibold`}>{u.initials}</span>
                          {u.name} <span className="text-muted-foreground">— {u.balance} crédits</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Type d&apos;opération</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["credit", "debit", "bonus", "refund", "transfer", "expiry"] as TransactionType[]).map(t => {
                    const cfg = typeConfig[t];
                    return (
                      <button
                        key={t}
                        onClick={() => setType(t)}
                        className={`flex items-center gap-2 rounded-lg border p-3 text-left text-sm transition-all ${
                          type === t ? "border-primary bg-primary/5 shadow-sm" : "border-muted hover:border-muted-foreground/30"
                        }`}
                      >
                        <cfg.icon className={`h-4 w-4 ${cfg.color}`} />
                        <span className="font-medium">{cfg.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {user && (
                <div className="rounded-lg border bg-muted/30 p-3 flex items-center gap-3">
                  <div className={`h-10 w-10 rounded-full ${user.color} text-white flex items-center justify-center font-semibold text-sm`}>{user.initials}</div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="text-xs text-muted-foreground">{user.plan} · {user.email}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold">{user.balance.toLocaleString()}</p>
                    <p className="text-[10px] text-muted-foreground uppercase">crédits actuels</p>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Step 1: Amount & Reason */}
          {step === 1 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Montant (crédits)</label>
                <Input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="text-2xl h-14 font-bold text-center"
                />
                <div className="flex gap-2 flex-wrap">
                  {presetAmounts.map(a => (
                    <button
                      key={a}
                      onClick={() => setAmount(String(a))}
                      className={`rounded-full px-3 py-1 text-xs font-medium border transition-all ${
                        amount === String(a) ? "bg-primary text-primary-foreground border-primary" : "hover:border-primary/50"
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Raison</label>
                <div className="flex gap-1.5 flex-wrap mb-2">
                  {(presetReasons[type] || []).map(r => (
                    <button
                      key={r}
                      onClick={() => setReason(r)}
                      className={`rounded-full px-2.5 py-1 text-[11px] border transition-all ${
                        reason === r ? "bg-primary/10 border-primary text-primary" : "hover:border-primary/50"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Raison de l'ajustement..." />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Note interne <span className="text-muted-foreground font-normal">(optionnel)</span></label>
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note visible uniquement par les admins..." className="min-h-[60px]" />
              </div>

              {user && amount && (
                <div className={`rounded-lg border p-3 ${type === "debit" || type === "expiry" ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800" : "bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800"}`}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Solde actuel</span>
                    <span className="font-medium">{user.balance.toLocaleString()} crédits</span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-1">
                    <span className="text-muted-foreground">{type === "debit" || type === "expiry" ? "Débit" : "Crédit"}</span>
                    <span className={`font-medium ${type === "debit" || type === "expiry" ? "text-red-600" : "text-green-600"}`}>
                      {type === "debit" || type === "expiry" ? "-" : "+"}{Number(amount).toLocaleString()}
                    </span>
                  </div>
                  <div className="border-t mt-2 pt-2 flex items-center justify-between text-sm font-bold">
                    <span>Nouveau solde</span>
                    <span>{(type === "debit" || type === "expiry" ? user.balance - Number(amount) : user.balance + Number(amount)).toLocaleString()} crédits</span>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Step 2: Confirmation */}
          {step === 2 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              <div className="rounded-xl border bg-muted/20 p-5 space-y-4">
                <div className="text-center">
                  <div className={`mx-auto h-14 w-14 rounded-full ${typeConfig[type].bg} flex items-center justify-center mb-3`}>
                    {React.createElement(typeConfig[type].icon, { className: `h-7 w-7 ${typeConfig[type].color}` })}
                  </div>
                  <p className="text-2xl font-bold">{type === "debit" || type === "expiry" ? "-" : "+"}{Number(amount).toLocaleString()} crédits</p>
                  <p className="text-sm text-muted-foreground mt-1">{typeConfig[type].label}</p>
                </div>
                <div className="space-y-2 text-sm">
                  {[
                    { label: "Utilisateur", value: user?.name || "" },
                    { label: "Email", value: user?.email || "" },
                    { label: "Raison", value: reason },
                    ...(note ? [{ label: "Note", value: note }] : []),
                    { label: "Nouveau solde", value: `${(type === "debit" || type === "expiry" ? (user?.balance || 0) - Number(amount) : (user?.balance || 0) + Number(amount)).toLocaleString()} crédits` },
                  ].map(item => (
                    <div key={item.label} className="flex justify-between">
                      <span className="text-muted-foreground">{item.label}</span>
                      <span className="font-medium text-right max-w-[60%] truncate">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 p-3 text-sm text-amber-700 dark:text-amber-400">
                <AlertTriangleIcon className="h-4 w-4 shrink-0" />
                <span>Cette action est irréversible. Vérifiez les détails avant de confirmer.</span>
              </div>
            </motion.div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between border-t p-5">
          <Button variant="outline" onClick={() => step > 0 ? setStep(step - 1) : onClose()}>
            {step === 0 ? "Annuler" : "Retour"}
          </Button>
          <Button
            onClick={() => {
              if (step === 0) {
                if (!selectedUser) { toast.error("Sélectionnez un utilisateur"); return; }
                setStep(1);
              } else if (step === 1) {
                if (!amount || Number(amount) <= 0) { toast.error("Montant invalide"); return; }
                if (!reason) { toast.error("Indiquez une raison"); return; }
                setStep(2);
              } else {
                onConfirm({ userId: selectedUser, type, amount: Number(amount), reason, note });
              }
            }}
            className={step === 2 ? "gap-1.5" : ""}
          >
            {step === 2 ? <><CheckCircleIcon className="h-4 w-4" /> Confirmer l&apos;ajustement</> : "Suivant"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Transaction Detail Modal ─────────────────────────────────────────────────

function TransactionDetailModal({
  transaction,
  onClose,
}: {
  transaction: CreditTransaction;
  onClose: () => void;
}) {
  const typeCfg = typeConfig[transaction.type];
  const statusCfg = statusConfig[transaction.status];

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
        className="w-full max-w-md rounded-2xl bg-background border shadow-2xl"
      >
        <div className="p-6 text-center border-b">
          <div className={`mx-auto h-14 w-14 rounded-full ${typeCfg.bg} flex items-center justify-center mb-3`}>
            <typeCfg.icon className={`h-7 w-7 ${typeCfg.color}`} />
          </div>
          <p className={`text-3xl font-bold ${transaction.type === "debit" || transaction.type === "expiry" ? "text-red-600" : "text-green-600"}`}>
            {transaction.type === "debit" || transaction.type === "expiry" ? "-" : "+"}{transaction.amount.toLocaleString()}
          </p>
          <p className="text-sm text-muted-foreground mt-1">crédits · {typeCfg.label}</p>
        </div>
        <div className="p-5 space-y-3">
          {[
            { label: "ID Transaction", value: transaction.id },
            { label: "Utilisateur", value: `${transaction.userName} (${transaction.userEmail})` },
            { label: "Raison", value: transaction.reason },
            ...(transaction.note ? [{ label: "Note interne", value: transaction.note }] : []),
            { label: "Date", value: transaction.date },
            { label: "Solde après", value: `${transaction.balance.toLocaleString()} crédits` },
            ...(transaction.adminBy ? [{ label: "Exécuté par", value: transaction.adminBy }] : []),
          ].map(item => (
            <div key={item.label} className="flex justify-between text-sm">
              <span className="text-muted-foreground">{item.label}</span>
              <span className="font-medium text-right max-w-[60%]">{item.value}</span>
            </div>
          ))}
          <div className="flex justify-between text-sm items-center">
            <span className="text-muted-foreground">Statut</span>
            <Badge variant="outline" className={`${statusCfg.bg} ${statusCfg.color} border-0`}>
              <span className={`mr-1.5 h-1.5 w-1.5 rounded-full inline-block ${statusCfg.dot}`} />
              {statusCfg.label}
            </Badge>
          </div>
        </div>
        <div className="flex justify-end border-t p-4">
          <Button variant="outline" onClick={onClose}>Fermer</Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type ActiveTab = "overview" | "transactions" | "balances";

export function AdminCreditsPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [transactions, setTransactions] = useState(mockTransactions);
  const [balances] = useState(mockBalances);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showAdjust, setShowAdjust] = useState(false);
  useAutoOpenAction(() => setShowAdjust(true));
  const [selectedTxn, setSelectedTxn] = useState<CreditTransaction | null>(null);
  const [sortKey, setSortKey] = useState<"date" | "amount" | "userName">("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // Filtered transactions
  const filtered = useMemo(() => {
    let list = [...transactions];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(t => t.userName.toLowerCase().includes(q) || t.id.toLowerCase().includes(q) || t.reason.toLowerCase().includes(q));
    }
    if (filterType !== "all") list = list.filter(t => t.type === filterType);
    if (filterStatus !== "all") list = list.filter(t => t.status === filterStatus);
    list.sort((a, b) => {
      const cmp = sortKey === "amount" ? a.amount - b.amount : String(a[sortKey]).localeCompare(String(b[sortKey]));
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [transactions, search, filterType, filterStatus, sortKey, sortDir]);

  // Filtered balances
  const [balanceSearch, setBalanceSearch] = useState("");
  const filteredBalances = useMemo(() => {
    if (!balanceSearch) return balances;
    const q = balanceSearch.toLowerCase();
    return balances.filter(b => b.name.toLowerCase().includes(q) || b.email.toLowerCase().includes(q));
  }, [balances, balanceSearch]);

  const handleAdjust = useCallback((data: { userId: string; type: TransactionType; amount: number; reason: string; note: string }) => {
    const user = balances.find(u => u.userId === data.userId);
    if (!user) return;
    const newBalance = (data.type === "debit" || data.type === "expiry") ? user.balance - data.amount : user.balance + data.amount;
    const newTxn: CreditTransaction = {
      id: `TXN-${String(transactions.length + 1).padStart(3, "0")}`,
      userId: data.userId,
      userName: user.name,
      userEmail: user.email,
      userInitials: user.initials,
      userColor: user.color,
      type: data.type,
      amount: data.amount,
      balance: newBalance,
      reason: data.reason,
      note: data.note || undefined,
      date: "À l'instant",
      status: "completed",
      adminBy: "Admin",
    };
    setTransactions(prev => [newTxn, ...prev]);
    setShowAdjust(false);
    toast.success(`${data.amount} crédits ${data.type === "debit" || data.type === "expiry" ? "retirés de" : "ajoutés à"} ${user.name}`);
  }, [balances, transactions]);

  const handleExportCSV = () => {
    const sep = ";";
    const bom = "\uFEFF";
    const csv = bom + [
      ["ID", "Utilisateur", "Email", "Type", "Montant", "Solde", "Raison", "Date", "Statut"].join(sep),
      ...filtered.map(t => [t.id, t.userName, t.userEmail, t.type, t.amount, t.balance, t.reason, t.date, t.status].join(sep))
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `credits-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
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
    doc.text("Jaido - Transactions Credits", 14, 12);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Exporte le ${date} | ${filtered.length} transaction(s)`, 14, 20);

    const headers = ["ID", "Utilisateur", "Type", "Montant", "Solde", "Raison", "Date", "Statut"];
    const colWidths = [22, 35, 20, 20, 20, 60, 30, 22];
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
    filtered.forEach((t, idx) => {
      if (idx % 2 === 0) { doc.setFillColor(250, 250, 252); doc.rect(startX - 2, y - 4, colWidths.reduce((a, b) => a + b, 0) + 4, 7, "F"); }

      const sc: Record<string, [number, number, number]> = { completed: [16, 185, 129], pending: [245, 158, 11], failed: [239, 68, 68], cancelled: [148, 163, 184] };
      const c = sc[t.status] || [148, 163, 184];
      doc.setFillColor(c[0], c[1], c[2]);
      doc.circle(startX - 0.5, y - 1.5, 1, "F");

      doc.setTextColor(30, 30, 40);
      doc.setFontSize(7);
      x = startX;
      const amtPrefix = ["credit", "bonus", "refund"].includes(t.type) ? "+" : "-";
      const row = [t.id, t.userName, t.type, `${amtPrefix}${t.amount}`, String(t.balance), t.reason.slice(0, 40), t.date, t.status];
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

    doc.save(`credits-transactions-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success("Export PDF telecharge");
  };

  // KPIs
  const totalCreditsInCirculation = balances.reduce((sum, b) => sum + b.balance, 0);
  const totalEarned = balances.reduce((sum, b) => sum + b.totalEarned, 0);
  const totalSpent = balances.reduce((sum, b) => sum + b.totalSpent, 0);
  const todayTransactions = transactions.filter(t => t.date.includes("Aujourd'hui")).length;

  const tabs = [
    { id: "overview" as const, label: "Vue d'ensemble", icon: BarChart3Icon },
    { id: "transactions" as const, label: "Transactions", icon: ReceiptIcon, badge: todayTransactions },
    { id: "balances" as const, label: "Soldes utilisateurs", icon: WalletIcon },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2.5">
            <CoinsIcon className="h-6 w-6 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">Gestion des Crédits</h1>
              <Badge variant="outline" className="bg-primary/5">Admin</Badge>
            </div>
            <p className="text-sm text-muted-foreground">Ajustez, suivez et analysez les crédits de vos utilisateurs</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExportCSV}>
            <DownloadIcon className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExportPDF}>
            <DownloadIcon className="h-4 w-4" /> PDF
          </Button>
          <Button size="sm" className="gap-1.5" onClick={() => setShowAdjust(true)}>
            <PlusIcon className="h-4 w-4" /> Ajuster crédits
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
              className={`relative flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.id ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {tab.badge && (
                <span className="ml-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">{tab.badge}</span>
              )}
              {activeTab === tab.id && (
                <motion.div layoutId="credits-tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ─── Overview Tab ─────────────────────────────────────────── */}
        {activeTab === "overview" && (
          <motion.div key="overview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
            {/* KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "CRÉDITS EN CIRCULATION", value: totalCreditsInCirculation.toLocaleString(), icon: CoinsIcon, color: "text-primary", trend: "+8.3%", trendUp: true, sub: "total en circulation" },
                { label: "CRÉDITS DISTRIBUÉS", value: totalEarned.toLocaleString(), icon: ArrowUpRightIcon, color: "text-green-500", trend: "+15.2%", trendUp: true, sub: "vs mois dernier" },
                { label: "CRÉDITS CONSOMMÉS", value: totalSpent.toLocaleString(), icon: ArrowDownLeftIcon, color: "text-blue-500", trend: "+12.1%", trendUp: true, sub: "vs mois dernier" },
                { label: "TRANSACTIONS AUJOURD'HUI", value: todayTransactions.toString(), icon: ZapIcon, color: "text-violet-500", trend: "+3", trendUp: true, sub: "vs hier" },
              ].map((kpi, i) => (
                <motion.div key={kpi.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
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

            {/* Charts */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Weekly credits/debits */}
              <Card className="lg:col-span-8">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Flux de crédits / semaine</CardTitle>
                  <p className="text-sm text-muted-foreground">Crédits distribués vs consommés cette semaine</p>
                </CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={weeklyCredits} barGap={4}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="name" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", backgroundColor: "hsl(var(--background))" }} />
                        <Bar dataKey="credits" name="Crédités" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="debits" name="Consommés" fill="hsl(var(--muted-foreground))" opacity={0.3} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Usage breakdown */}
              <Card className="lg:col-span-4">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Répartition des dépenses</CardTitle>
                  <p className="text-sm text-muted-foreground">Par catégorie de service</p>
                </CardHeader>
                <CardContent>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={usageBreakdown} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                          {usageBreakdown.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", backgroundColor: "hsl(var(--background))" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center mt-2">
                    {usageBreakdown.map(item => (
                      <div key={item.name} className="flex items-center gap-1.5 text-xs">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                        {item.name} <span className="text-muted-foreground">{item.value}%</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Trend + Recent */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Trend */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Tendance crédits distribués</CardTitle>
                  <p className="text-sm text-muted-foreground">Évolution sur les 6 dernières semaines</p>
                </CardHeader>
                <CardContent>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={creditsTrend}>
                        <defs>
                          <linearGradient id="creditGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="name" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", backgroundColor: "hsl(var(--background))" }} />
                        <Area type="monotone" dataKey="total" stroke="hsl(var(--primary))" fill="url(#creditGrad)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Recent transactions */}
              <Card>
                <CardHeader className="pb-2 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Dernières transactions</CardTitle>
                    <p className="text-sm text-muted-foreground">Les plus récentes</p>
                  </div>
                  <Badge variant="outline" className="gap-1 bg-green-50 text-green-600 dark:bg-green-900/30 border-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" /> En direct
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    {transactions.slice(0, 5).map((txn, i) => {
                      const cfg = typeConfig[txn.type];
                      return (
                        <motion.div
                          key={txn.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.05 }}
                          className="flex items-center gap-3 rounded-lg p-2.5 hover:bg-muted/50 transition-colors cursor-pointer"
                          onClick={() => setSelectedTxn(txn)}
                        >
                          <div className={`h-8 w-8 rounded-full ${txn.userColor} text-white flex items-center justify-center text-xs font-semibold`}>{txn.userInitials}</div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{txn.userName}</p>
                            <p className="text-xs text-muted-foreground truncate">{txn.reason}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className={`text-sm font-bold ${txn.type === "debit" || txn.type === "expiry" ? "text-red-500" : "text-green-500"}`}>
                              {txn.type === "debit" || txn.type === "expiry" ? "-" : "+"}{txn.amount}
                            </p>
                            <p className="text-[10px] text-muted-foreground">{txn.date.split(",")[0]}</p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        )}

        {/* ─── Transactions Tab ─────────────────────────────────────── */}
        {activeTab === "transactions" && (
          <motion.div key="transactions" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                  <div className="relative flex-1">
                    <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="Rechercher par nom, ID ou raison..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
                    {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2"><XIcon className="h-4 w-4 text-muted-foreground" /></button>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={filterType} onValueChange={setFilterType}>
                      <SelectTrigger className="w-[150px] h-9 text-sm"><SelectValue placeholder="Type" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous les types</SelectItem>
                        {Object.entries(typeConfig).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger className="w-[150px] h-9 text-sm"><SelectValue placeholder="Statut" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous les statuts</SelectItem>
                        {Object.entries(statusConfig).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <span className="text-xs text-muted-foreground">{filtered.length} résultat(s)</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      {[
                        { label: "Transaction", key: "date" as const },
                        { label: "Utilisateur", key: "userName" as const },
                        { label: "Type", key: null },
                        { label: "Montant", key: "amount" as const },
                        { label: "Solde après", key: null },
                        { label: "Statut", key: null },
                        { label: "Date", key: "date" as const },
                      ].map(col => (
                        <th
                          key={col.label}
                          className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground select-none"
                          onClick={() => col.key && (() => {
                            if (sortKey === col.key) setSortDir(d => d === "asc" ? "desc" : "asc");
                            else { setSortKey(col.key!); setSortDir("desc"); }
                          })()}
                        >
                          <div className="flex items-center gap-1">
                            {col.label}
                            {col.key && (sortKey === col.key ? (sortDir === "asc" ? <ChevronUpIcon className="h-3 w-3" /> : <ChevronDownIcon className="h-3 w-3" />) : <ArrowUpDownIcon className="h-3 w-3 opacity-30" />)}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((txn, i) => {
                      const typeCfg = typeConfig[txn.type];
                      const stCfg = statusConfig[txn.status];
                      return (
                        <motion.tr
                          key={txn.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: i * 0.02 }}
                          className="border-b last:border-0 hover:bg-muted/30 cursor-pointer transition-colors"
                          onClick={() => setSelectedTxn(txn)}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className={`h-8 w-8 rounded-lg ${typeCfg.bg} flex items-center justify-center`}>
                                <typeCfg.icon className={`h-4 w-4 ${typeCfg.color}`} />
                              </div>
                              <div>
                                <p className="text-sm font-medium">{txn.id}</p>
                                <p className="text-xs text-muted-foreground truncate max-w-[180px]">{txn.reason}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className={`h-7 w-7 rounded-full ${txn.userColor} text-white flex items-center justify-center text-[10px] font-semibold`}>{txn.userInitials}</div>
                              <div>
                                <p className="text-sm font-medium">{txn.userName}</p>
                                <p className="text-xs text-muted-foreground">{txn.userEmail}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className={`${typeCfg.bg} ${typeCfg.color} border-0 text-[11px]`}>{typeCfg.label}</Badge>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-sm font-bold ${txn.type === "debit" || txn.type === "expiry" ? "text-red-500" : "text-green-500"}`}>
                              {txn.type === "debit" || txn.type === "expiry" ? "-" : "+"}{txn.amount.toLocaleString()}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">{txn.balance.toLocaleString()}</td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className={`${stCfg.bg} ${stCfg.color} border-0 text-[11px]`}>
                              <span className={`mr-1.5 h-1.5 w-1.5 rounded-full inline-block ${stCfg.dot}`} />
                              {stCfg.label}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">{txn.date}</td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {filtered.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16">
                  <SearchIcon className="h-10 w-10 text-muted-foreground/30 mb-3" />
                  <p className="text-sm text-muted-foreground">Aucune transaction trouvée</p>
                </div>
              )}
            </Card>
          </motion.div>
        )}

        {/* ─── Balances Tab ─────────────────────────────────────────── */}
        {activeTab === "balances" && (
          <motion.div key="balances" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input placeholder="Rechercher un utilisateur..." value={balanceSearch} onChange={(e) => setBalanceSearch(e.target.value)} className="pl-9" />
              </div>
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowAdjust(true)}>
                <PlusIcon className="h-4 w-4" /> Ajuster crédits
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredBalances.map((user, i) => {
                const usagePercent = user.totalEarned > 0 ? Math.round((user.totalSpent / user.totalEarned) * 100) : 0;
                return (
                  <motion.div
                    key={user.userId}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className={`relative h-11 w-11 rounded-full ${user.color} text-white flex items-center justify-center font-semibold text-sm`}>
                              {user.initials}
                              {user.verified && (
                                <div className="absolute -bottom-0.5 -right-0.5 rounded-full bg-background p-0.5">
                                  <BadgeCheckIcon className="h-3.5 w-3.5 text-blue-500 fill-blue-500" />
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-semibold">{user.name}</p>
                              <p className="text-xs text-muted-foreground">{user.plan} · {user.email}</p>
                            </div>
                          </div>
                        </div>

                        {/* Balance */}
                        <div className="text-center bg-muted/30 rounded-xl p-4 mb-4">
                          <p className="text-3xl font-bold tracking-tight">{user.balance.toLocaleString()}</p>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">crédits disponibles</p>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-2 gap-3 mb-4">
                          <div className="rounded-lg border p-2.5 text-center">
                            <p className="text-xs text-muted-foreground">Total gagné</p>
                            <p className="text-sm font-bold text-green-600">{user.totalEarned.toLocaleString()}</p>
                          </div>
                          <div className="rounded-lg border p-2.5 text-center">
                            <p className="text-xs text-muted-foreground">Total dépensé</p>
                            <p className="text-sm font-bold text-blue-600">{user.totalSpent.toLocaleString()}</p>
                          </div>
                        </div>

                        {/* Usage bar */}
                        <div className="space-y-1.5 mb-4">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">Consommation</span>
                            <span className="font-medium">{usagePercent}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${usagePercent}%` }}
                              transition={{ delay: 0.3 + i * 0.05, duration: 0.5 }}
                              className={`h-full rounded-full ${usagePercent > 80 ? "bg-red-500" : usagePercent > 50 ? "bg-amber-500" : "bg-green-500"}`}
                            />
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" className="flex-1 gap-1 text-green-600" onClick={() => setShowAdjust(true)}>
                            <PlusIcon className="h-3.5 w-3.5" /> Créditer
                          </Button>
                          <Button size="sm" variant="outline" className="flex-1 gap-1 text-red-600" onClick={() => setShowAdjust(true)}>
                            <MinusIcon className="h-3.5 w-3.5" /> Débiter
                          </Button>
                        </div>

                        <p className="text-[10px] text-muted-foreground text-center mt-3">Dernière activité : {user.lastActivity}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <AnimatePresence>
        {showAdjust && (
          <AdjustCreditModal users={balances} onClose={() => setShowAdjust(false)} onConfirm={handleAdjust} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {selectedTxn && (
          <TransactionDetailModal transaction={selectedTxn} onClose={() => setSelectedTxn(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
