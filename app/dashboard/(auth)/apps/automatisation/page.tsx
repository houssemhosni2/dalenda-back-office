"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  LinkIcon,
  RefreshCwIcon,
  ZapIcon,
  CheckIcon,
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  ServerIcon,
  CloudIcon,
  MonitorIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  PlayIcon,
  Loader2Icon,
  SettingsIcon,
  PlusIcon,
  WorkflowIcon,
  MailIcon,
  UsersIcon,
  ShoppingCartIcon,
  FileTextIcon,
  HeadphonesIcon,
  BarChart3Icon,
  DatabaseIcon,
  BellIcon,
  CalendarIcon,
  ShieldIcon,
  SparklesIcon,
  ClockIcon,
  ArrowDownIcon,
  SearchIcon,
  HistoryIcon,
  CircleCheckIcon,
  CircleXIcon,
  TimerIcon,
  ExternalLinkIcon,
  Trash2Icon,
  CopyPlusIcon,
  WandSparklesIcon,
  SplitIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  ActivityIcon,
  StethoscopeIcon,
  CrownIcon,
  FlaskConicalIcon,
  TestTubeDiagonalIcon,
  ChevronRightIcon,
  RotateCcwIcon,
  DownloadIcon,
  UploadIcon,
  FileJsonIcon,
  Share2Icon,
  MessageCircleIcon,
  UserPlusIcon,
  BookOpenIcon,
  LightbulbIcon,
  GlobeIcon,
  SendIcon,
  CircleUserRoundIcon,
  GripVerticalIcon,
  PencilIcon,
  BotIcon,
  XIcon,
  ChevronDownIcon,
  Maximize2Icon,
  Minimize2Icon,
  ChevronUpIcon,
  SkipForwardIcon
} from "lucide-react";
import { toast } from "sonner";
import { LocaleLink as Link } from "@/components/locale-link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart";
import { Area, AreaChart, XAxis, YAxis } from "recharts";
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from "@/components/ui/popover";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from "@/components/ui/context-menu";

// --- Types ---

interface AutomationService {
  id: string;
  name: string;
  url: string;
  iconBg: string;
  iconContent: React.ReactNode;
  connected: boolean;
  details?: {
    user: string;
    lastSync: string;
    workflows: number;
    apiKey: string;
  };
}

type LogStatus = "success" | "error" | "running";
type LogFilter = "all" | LogStatus;

interface ExecutionStep {
  id: string;
  name: string;
  type: "trigger" | "condition" | "action";
  status: "success" | "error" | "skipped" | "running";
  duration: string;
  input?: string;
  output?: string;
  errorMessage?: string;
}

interface ExecutionLog {
  id: string;
  workflowName: string;
  status: LogStatus;
  startedAt: string;
  duration: string;
  trigger: string;
  service: string;
  errorMessage?: string;
  input?: string;
  output?: string;
  steps?: ExecutionStep[];
}

// --- n8n Import Types ---
interface N8nNode {
  id: string;
  name: string;
  type: string;
  position: [number, number];
  parameters?: Record<string, unknown>;
}

interface N8nConnection {
  node: string;
  type: string;
  index: number;
}

interface N8nWorkflow {
  name: string;
  nodes: N8nNode[];
  connections: Record<string, { main: N8nConnection[][] }>;
  active?: boolean;
  id?: string;
}

// n8n node type → icon + color mapping
const n8nNodeStyles: Record<string, { icon: string; bg: string; color: string }> = {
  "n8n-nodes-base.manualTrigger": { icon: "▶", bg: "bg-rose-100 dark:bg-rose-900/30", color: "text-rose-600" },
  "n8n-nodes-base.webhook": { icon: "🔗", bg: "bg-purple-100 dark:bg-purple-900/30", color: "text-purple-600" },
  "n8n-nodes-base.scheduleTrigger": { icon: "⏰", bg: "bg-orange-100 dark:bg-orange-900/30", color: "text-orange-600" },
  "n8n-nodes-base.httpRequest": { icon: "🌐", bg: "bg-blue-100 dark:bg-blue-900/30", color: "text-blue-600" },
  "n8n-nodes-base.code": { icon: "{}", bg: "bg-amber-100 dark:bg-amber-900/30", color: "text-amber-600" },
  "n8n-nodes-base.set": { icon: "✏️", bg: "bg-indigo-100 dark:bg-indigo-900/30", color: "text-indigo-600" },
  "n8n-nodes-base.if": { icon: "◇", bg: "bg-green-100 dark:bg-green-900/30", color: "text-green-600" },
  "n8n-nodes-base.emailSend": { icon: "✉", bg: "bg-teal-100 dark:bg-teal-900/30", color: "text-teal-600" },
  "n8n-nodes-base.googleSheets": { icon: "📊", bg: "bg-emerald-100 dark:bg-emerald-900/30", color: "text-emerald-600" },
  "n8n-nodes-base.merge": { icon: "⇌", bg: "bg-cyan-100 dark:bg-cyan-900/30", color: "text-cyan-600" },
  "n8n-nodes-base.wait": { icon: "⏸", bg: "bg-gray-100 dark:bg-gray-800/30", color: "text-gray-600" },
  "n8n-nodes-base.slack": { icon: "💬", bg: "bg-violet-100 dark:bg-violet-900/30", color: "text-violet-600" },
  "n8n-nodes-base.function": { icon: "ƒ", bg: "bg-yellow-100 dark:bg-yellow-900/30", color: "text-yellow-700" },
  "n8n-nodes-base.noOp": { icon: "○", bg: "bg-gray-100 dark:bg-gray-800/30", color: "text-gray-500" },
};

function getN8nNodeStyle(type: string) {
  return n8nNodeStyles[type] ?? { icon: "⬡", bg: "bg-slate-100 dark:bg-slate-800/30", color: "text-slate-600" };
}

// ─── PDF Export ──────────────────────────────────────────────────────────────

async function exportWorkflowToPDF(
  wf: { name: string; status: string; lastUpdated: string; createdAt: string; tags: string[] },
  nodes: { id: string; label: string; type: string; icon: string }[],
  edges: [string, string][]
) {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  // ── Background
  doc.setFillColor(250, 250, 252);
  doc.rect(0, 0, pageW, pageH, "F");

  // ── Header bar
  doc.setFillColor(99, 102, 241); // indigo-500
  doc.rect(0, 0, pageW, 28, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text(wf.name, 15, 13);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(220, 220, 255);
  doc.text(`Statut: ${wf.status === "active" ? "Actif" : wf.status === "error" ? "Erreur" : "Inactif"}  |  Créé: ${wf.createdAt}  |  Mis à jour: ${wf.lastUpdated}`, 15, 21);

  // Jaido branding
  doc.setFontSize(10);
  doc.setTextColor(200, 200, 255);
  doc.text("Jaido Workflow Export", pageW - 15, 13, { align: "right" });
  doc.setFontSize(8);
  doc.text(new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }), pageW - 15, 21, { align: "right" });

  // ── Summary section
  let y = 38;
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 50);
  doc.text("Résumé du workflow", 15, y);
  y += 8;

  const triggers = nodes.filter((n) => n.type === "trigger").length;
  const conditions = nodes.filter((n) => n.type === "condition").length;
  const actions = nodes.filter((n) => n.type === "action").length;

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80, 80, 100);

  const summaryItems = [
    `${nodes.length} nœuds au total`,
    `${triggers} déclencheur${triggers > 1 ? "s" : ""}`,
    `${actions} action${actions > 1 ? "s" : ""}`,
    `${conditions} condition${conditions > 1 ? "s" : ""}`,
    `${edges.length} connexion${edges.length > 1 ? "s" : ""}`,
  ];

  if (wf.tags.length > 0) {
    summaryItems.push(`Tags: ${wf.tags.join(", ")}`);
  }

  summaryItems.forEach((item) => {
    doc.text(`•  ${item}`, 18, y);
    y += 5;
  });

  // ── Flow visualization
  y += 6;
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 50);
  doc.text("Visualisation du flux", 15, y);
  y += 10;

  const nodeW = 38;
  const nodeH = 22;
  const gap = 12;
  const startX = 15;

  // Draw nodes
  const nodePositions: Record<string, { x: number; y: number }> = {};

  nodes.forEach((node, i) => {
    const x = startX + i * (nodeW + gap);
    const nY = y;
    nodePositions[node.id] = { x: x + nodeW / 2, y: nY + nodeH / 2 };

    // Node box
    if (node.type === "trigger") {
      doc.setFillColor(254, 226, 226); // rose-100
      doc.setDrawColor(244, 63, 94); // rose-500
    } else if (node.type === "condition") {
      doc.setFillColor(220, 252, 231); // green-100
      doc.setDrawColor(34, 197, 94); // green-500
    } else {
      doc.setFillColor(219, 234, 254); // blue-100
      doc.setDrawColor(59, 130, 246); // blue-500
    }

    doc.setLineWidth(0.5);
    doc.roundedRect(x, nY, nodeW, nodeH, 3, 3, "FD");

    // Node icon
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 80);
    doc.text(node.icon, x + nodeW / 2, nY + 8, { align: "center" });

    // Node label
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(40, 40, 60);
    const labelLines = doc.splitTextToSize(node.label, nodeW - 4);
    doc.text(labelLines, x + nodeW / 2, nY + 13, { align: "center" });

    // Type badge
    doc.setFontSize(5);
    doc.setFont("helvetica", "normal");
    if (node.type === "trigger") {
      doc.setTextColor(190, 18, 60);
    } else if (node.type === "condition") {
      doc.setTextColor(21, 128, 61);
    } else {
      doc.setTextColor(37, 99, 235);
    }
    doc.text(node.type.toUpperCase(), x + nodeW / 2, nY + nodeH - 2, { align: "center" });
  });

  // Draw edges (arrows)
  doc.setDrawColor(160, 160, 180);
  doc.setLineWidth(0.3);
  edges.forEach(([from, to]) => {
    const fromPos = nodePositions[from];
    const toPos = nodePositions[to];
    if (fromPos && toPos) {
      const fromX = fromPos.x + nodeW / 2 - 1;
      const toX = toPos.x - nodeW / 2 + 1;
      const lineY = fromPos.y;
      doc.line(fromX, lineY, toX, lineY);
      // Arrowhead
      doc.setFillColor(160, 160, 180);
      doc.triangle(toX, lineY, toX - 2, lineY - 1.2, toX - 2, lineY + 1.2, "F");
    }
  });

  // ── Node detail table
  const tableY = y + nodeH + 15;
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 50);
  doc.text("Détail des nœuds", 15, tableY);

  let rowY = tableY + 8;

  // Table header
  doc.setFillColor(240, 240, 248);
  doc.rect(15, rowY - 4, pageW - 30, 7, "F");
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(80, 80, 100);
  doc.text("ID", 18, rowY);
  doc.text("NOM", 35, rowY);
  doc.text("TYPE", 130, rowY);
  doc.text("CONNEXIONS SORTANTES", 165, rowY);
  rowY += 8;

  // Table rows
  doc.setFont("helvetica", "normal");
  nodes.forEach((node) => {
    if (rowY > pageH - 15) {
      doc.addPage();
      rowY = 20;
    }

    doc.setFontSize(7);
    doc.setTextColor(60, 60, 80);
    doc.text(node.id, 18, rowY);

    doc.setFont("helvetica", "bold");
    doc.text(node.label, 35, rowY);
    doc.setFont("helvetica", "normal");

    // Type with color
    if (node.type === "trigger") doc.setTextColor(190, 18, 60);
    else if (node.type === "condition") doc.setTextColor(21, 128, 61);
    else doc.setTextColor(37, 99, 235);
    doc.text(node.type.toUpperCase(), 130, rowY);

    doc.setTextColor(60, 60, 80);
    const outEdges = edges.filter(([from]) => from === node.id).map(([, to]) => {
      const target = nodes.find((n) => n.id === to);
      return target ? target.label : to;
    });
    doc.text(outEdges.length > 0 ? outEdges.join(", ") : "—", 165, rowY);

    rowY += 6;
  });

  // ── Footer
  doc.setFontSize(7);
  doc.setTextColor(160, 160, 180);
  doc.text("Généré par Jaido — Automatisation", 15, pageH - 8);
  doc.text(`Page 1/${doc.getNumberOfPages()}`, pageW - 15, pageH - 8, { align: "right" });

  // Save
  doc.save(`workflow-${wf.name.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase()}.pdf`);
}

type CloudProvider = "n8n" | "make" | "zapier";
type Step = "checking" | "select-account" | "connect-n8n-jaido" | "connect-cloud" | "connect-local" | "dashboard";

type TemplateCategory = "all" | "commercial" | "support" | "rh" | "finance" | "marketing" | "ops";

interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  categoryLabel: string;
  icon: React.ReactNode;
  iconBg: string;
  trigger: string;
  actions: string[];
  popular?: boolean;
  estimatedTime: string;
}

// --- Rule Builder Types ---

interface RuleCondition {
  id: string;
  field: string;
  operator: string;
  value: string;
}

interface RuleAction {
  id: string;
  type: string;
  target: string;
}

interface SavedRule {
  id: string;
  name: string;
  trigger: string;
  triggerLabel: string;
  conditions: { field: string; operator: string; value: string }[];
  actions: { type: string; target: string }[];
  active: boolean;
  createdAt: string;
}

// --- Chat Builder Types ---

interface ChatMsg {
  id: string;
  role: "assistant" | "user";
  content: string;
  type: "text" | "suggestions" | "question" | "rule-preview";
  suggestions?: string[];
  options?: { label: string; value: string }[];
  questionKey?: string;
  allowCustom?: boolean;
  customPlaceholder?: string;
}

// --- Flow Chat Types ---

interface FlowChatMsg {
  id: string;
  role: "assistant" | "user";
  content: string;
  timestamp: Date;
  suggestions?: string[];
  isTyping?: boolean;
}

type FlowChatIntent =
  | { intent: "add_trigger"; trigger: string }
  | { intent: "add_condition"; field: string; operator: string; value: string }
  | { intent: "add_action"; actionType: string; target: string }
  | { intent: "modify_trigger"; trigger: string }
  | { intent: "modify_condition"; condId: string; field?: string; value?: string }
  | { intent: "modify_action"; actId: string; target?: string }
  | { intent: "delete_condition"; which: "last" | "all" | string }
  | { intent: "delete_action"; which: "last" | "all" | string }
  | { intent: "list_flow" }
  | { intent: "reset_flow" }
  | { intent: "apply_template"; template: string }
  | { intent: "help" }
  | { intent: "pick_action" }
  | { intent: "pick_condition" }
  | { intent: "unknown" };

// --- Workflow Templates for Chat ---

const flowChatTemplates: Record<string, {
  name: string;
  trigger: string;
  conditions: { field: string; operator: string; value: string }[];
  actions: { type: string; target: string }[];
}> = {
  relance_facture: {
    name: "Relance facture impayée",
    trigger: "invoice_overdue",
    conditions: [{ field: "amount", operator: "greater", value: "1 000€" }],
    actions: [
      { type: "send_email", target: "Client" },
      { type: "slack_notify", target: "#commercial" },
    ],
  },
  bienvenue_client: {
    name: "Bienvenue nouveau client",
    trigger: "new_contact",
    conditions: [{ field: "source", operator: "equals", value: "Site web" }],
    actions: [
      { type: "send_email", target: "Client" },
      { type: "add_to_crm", target: "HubSpot" },
      { type: "add_to_segment", target: "Prospects" },
    ],
  },
  alerte_stock: {
    name: "Alerte stock bas",
    trigger: "stock_low",
    conditions: [{ field: "category", operator: "equals", value: "Logistique" }],
    actions: [
      { type: "slack_notify", target: "#alerts" },
      { type: "create_task", target: "Équipe commerciale" },
    ],
  },
  ticket_urgent: {
    name: "Ticket urgent → Assignation",
    trigger: "new_ticket",
    conditions: [{ field: "priority", operator: "equals", value: "Urgente" }],
    actions: [
      { type: "assign_agent", target: "Agent spécialisé" },
      { type: "slack_notify", target: "#alerts" },
    ],
  },
  securite: {
    name: "Alerte sécurité",
    trigger: "suspicious_login",
    conditions: [{ field: "country", operator: "not_equals", value: "France" }],
    actions: [
      { type: "slack_notify", target: "#alerts" },
      { type: "send_email", target: "Manager" },
    ],
  },
};

const builderPromptSuggestions = [
  "Quand un lead arrive du site web, l'ajouter au CRM et envoyer un email de bienvenue",
  "Relancer les factures impayées de plus de 1 000€ par email et Slack",
  "Assigner les tickets urgents à un agent spécialisé et alerter sur Slack",
  "Quand un paiement est reçu, mettre à jour le statut et notifier l'équipe",
  "Alerter la sécurité si une connexion suspecte est détectée",
  "Notifier les RH quand une absence est déclarée",
];

// --- Sandbox Types ---

type SandboxStepStatus = "pending" | "running" | "success" | "error";

interface SandboxStep {
  id: string;
  label: string;
  description: string;
  status: SandboxStepStatus;
  duration?: string;
  output?: string;
}

interface SandboxWorkflow {
  id: string;
  name: string;
  trigger: string;
  sampleInput: string;
  steps: Omit<SandboxStep, "status" | "duration" | "output">[];
}

const sandboxWorkflows: SandboxWorkflow[] = [
  {
    id: "sb-1",
    name: "Nouveau lead → CRM + Slack",
    trigger: "Webhook (formulaire contact)",
    sampleInput: '{\n  "email": "test.user@acme.fr",\n  "name": "Jean Test",\n  "source": "site_web",\n  "company": "ACME Corp"\n}',
    steps: [
      { id: "s1", label: "Réception du webhook", description: "Validation du payload JSON entrant" },
      { id: "s2", label: "Créer le contact dans le CRM", description: "POST /api/crm/contacts avec les données du lead" },
      { id: "s3", label: "Notification Slack", description: "Envoi du message sur #commercial" },
      { id: "s4", label: "Email de bienvenue", description: "Envoi via SMTP à test.user@acme.fr" }
    ]
  },
  {
    id: "sb-2",
    name: "Facture en retard → Relance auto",
    trigger: "Planification (cron)",
    sampleInput: '{\n  "facture_id": "INV-2026-TEST",\n  "client": "SAS Demo",\n  "montant": 1250.00,\n  "echeance": "2026-02-15"\n}',
    steps: [
      { id: "s1", label: "Vérification échéance", description: "Contrôle de la date d'échéance vs aujourd'hui" },
      { id: "s2", label: "Compteur de relances", description: "Lecture du nombre de relances déjà envoyées" },
      { id: "s3", label: "Envoi email relance", description: "Email de relance n°1 au client SAS Demo" },
      { id: "s4", label: "Mise à jour statut facture", description: "PATCH /api/invoices/INV-2026-TEST → relancé" }
    ]
  },
  {
    id: "sb-3",
    name: "Commande → Stock + Confirmation",
    trigger: "API (e-commerce)",
    sampleInput: '{\n  "order_id": "ORD-TEST-001",\n  "sku": "PRD-1234",\n  "qty": 3,\n  "client_email": "demo@test.fr"\n}',
    steps: [
      { id: "s1", label: "Validation commande", description: "Vérification du format et des champs requis" },
      { id: "s2", label: "Mise à jour stock", description: "PUT /api/inventory/sku/PRD-1234 → qty -3" },
      { id: "s3", label: "Confirmation email", description: "Email de confirmation avec récapitulatif" },
      { id: "s4", label: "Suivi logistique", description: "Création entrée dans le tableau de suivi" }
    ]
  },
  {
    id: "sb-4",
    name: "Ticket support → Attribution auto",
    trigger: "Webhook (helpdesk)",
    sampleInput: '{\n  "ticket_id": "TK-TEST-01",\n  "subject": "Problème facturation",\n  "category": "facturation",\n  "priority": "haute"\n}',
    steps: [
      { id: "s1", label: "Analyse du ticket", description: "Catégorisation automatique via mots-clés" },
      { id: "s2", label: "Recherche agent disponible", description: "Requête sur le planning des agents" },
      { id: "s3", label: "Attribution", description: "Assignation à marie.leblanc@jaido.fr (spécialiste facturation)" },
      { id: "s4", label: "Accusé de réception", description: "Email au client : ticket pris en charge" }
    ]
  }
];

// Simulated step results for sandbox execution
const sandboxStepResults: Record<string, { duration: string; output: string }[]> = {
  "sb-1": [
    { duration: "45ms", output: '✓ Payload valide · 4 champs reçus' },
    { duration: "320ms", output: '✓ Contact créé · crm_id: "ct_test_001"' },
    { duration: "180ms", output: '✓ Message envoyé sur #commercial' },
    { duration: "890ms", output: '✓ Email envoyé à test.user@acme.fr' }
  ],
  "sb-2": [
    { duration: "12ms", output: '✓ Échéance dépassée de 16 jours' },
    { duration: "85ms", output: '✓ Relance n°1 (première relance)' },
    { duration: "920ms", output: '✓ Email relance envoyé à SAS Demo' },
    { duration: "150ms", output: '✓ Statut → "relancé" · relance_num: 1' }
  ],
  "sb-3": [
    { duration: "18ms", output: '✓ Commande valide · 4 champs OK' },
    { duration: "250ms", output: '✓ Stock PRD-1234 : 47 → 44 unités' },
    { duration: "780ms", output: '✓ Email confirmation envoyé à demo@test.fr' },
    { duration: "120ms", output: '✓ Entrée logistique créée · tracking: TRK-0042' }
  ],
  "sb-4": [
    { duration: "65ms", output: '✓ Catégorie détectée : facturation (confiance: 94%)' },
    { duration: "110ms", output: '✓ Agent trouvé : marie.leblanc (disponible, spécialiste)' },
    { duration: "95ms", output: '✓ Ticket assigné à marie.leblanc@jaido.fr' },
    { duration: "680ms", output: '✓ Accusé de réception envoyé au client' }
  ]
};

// --- Collaboration Types ---

interface RuleComment {
  id: string;
  author: string;
  avatar: string;
  text: string;
  date: string;
}

interface SharedRule {
  ruleId: string;
  sharedWith: { name: string; avatar: string; role: "viewer" | "editor" }[];
  owner: string;
  comments: RuleComment[];
}

const initialSharedRules: SharedRule[] = [
  {
    ruleId: "rule-1",
    owner: "Alice Martin",
    sharedWith: [
      { name: "Thomas Durand", avatar: "TD", role: "editor" },
      { name: "Marie Leblanc", avatar: "ML", role: "viewer" }
    ],
    comments: [
      { id: "c1", author: "Thomas Durand", avatar: "TD", text: "J'ai ajusté le segment pour cibler aussi les leads API.", date: "Il y a 2h" },
      { id: "c2", author: "Alice Martin", avatar: "AM", text: "Parfait, on peut activer en prod.", date: "Il y a 1h" }
    ]
  },
  {
    ruleId: "rule-2",
    owner: "Alice Martin",
    sharedWith: [
      { name: "Sophie Petit", avatar: "SP", role: "viewer" }
    ],
    comments: [
      { id: "c3", author: "Sophie Petit", avatar: "SP", text: "Le seuil de 1 000€ est correct pour notre marché.", date: "Il y a 1j" }
    ]
  }
];

// Team members (existing users in the workspace)
interface TeamMember {
  id: string;
  firstName: string;
  lastName: string;
  avatar: string;
  role: string;
}

const teamMembers: TeamMember[] = [
  { id: "m-1", firstName: "Thomas", lastName: "Durand", avatar: "TD", role: "Développeur" },
  { id: "m-2", firstName: "Marie", lastName: "Leblanc", avatar: "ML", role: "Designer" },
  { id: "m-3", firstName: "Sophie", lastName: "Petit", avatar: "SP", role: "Product Manager" },
  { id: "m-4", firstName: "Lucas", lastName: "Bernard", avatar: "LB", role: "Développeur" },
  { id: "m-5", firstName: "Camille", lastName: "Moreau", avatar: "CM", role: "Marketing" },
  { id: "m-6", firstName: "Julien", lastName: "Garcia", avatar: "JG", role: "Support" },
  { id: "m-7", firstName: "Léa", lastName: "Fournier", avatar: "LF", role: "Data Analyst" },
  { id: "m-8", firstName: "Hugo", lastName: "Roux", avatar: "HR", role: "CTO" },
];

// --- Documentation Data ---

interface DocGuide {
  id: string;
  title: string;
  description: string;
  category: "connexion" | "webhooks" | "regles" | "bonnes-pratiques";
  categoryLabel: string;
  readTime: string;
  steps: string[];
  tips: string[];
}

const docGuides: DocGuide[] = [
  {
    id: "doc-1",
    title: "Comment connecter Slack",
    description: "Configurez l'intégration Slack pour recevoir des notifications automatiques dans vos canaux.",
    category: "connexion",
    categoryLabel: "Connexion",
    readTime: "3 min",
    steps: [
      "Accédez à api.slack.com/apps et créez une nouvelle application",
      "Activez les \"Incoming Webhooks\" dans les fonctionnalités",
      "Ajoutez le webhook au canal souhaité (#commercial, #support...)",
      "Copiez l'URL du webhook et collez-la dans Jaido → Paramètres → Automatisation",
      "Testez avec le mode Sandbox pour vérifier la réception"
    ],
    tips: [
      "Créez un canal dédié #jaido-alerts pour ne pas polluer les canaux existants",
      "Utilisez des mentions @channel uniquement pour les alertes critiques"
    ]
  },
  {
    id: "doc-2",
    title: "Bonnes pratiques pour les webhooks",
    description: "Optimisez la fiabilité et la sécurité de vos webhooks d'automatisation.",
    category: "webhooks",
    categoryLabel: "Webhooks",
    readTime: "5 min",
    steps: [
      "Utilisez toujours HTTPS pour vos endpoints webhook",
      "Validez la signature HMAC des payloads entrants",
      "Implémentez un timeout de 30s maximum côté serveur",
      "Retournez un code 200 rapidement, traitez en arrière-plan",
      "Configurez des retries (3 tentatives avec backoff exponentiel)",
      "Loggez chaque réception pour faciliter le debug"
    ],
    tips: [
      "Testez vos webhooks avec le mode Sandbox avant la mise en production",
      "Surveillez le taux d'erreur dans le dashboard de monitoring"
    ]
  },
  {
    id: "doc-3",
    title: "Créer sa première règle QUAND → SI → ALORS",
    description: "Guide pas à pas pour créer et activer votre première règle d'automatisation sans code.",
    category: "regles",
    categoryLabel: "Règles",
    readTime: "4 min",
    steps: [
      "Cliquez sur \"Nouvelle règle\" en haut de la page",
      "Donnez un nom clair à votre règle (ex: \"Lead web → CRM\")",
      "Choisissez le déclencheur SI (événement qui lance la règle)",
      "Ajoutez des conditions ET pour filtrer (optionnel)",
      "Définissez les actions ALORS à exécuter",
      "Vérifiez l'aperçu puis cliquez sur Enregistrer"
    ],
    tips: [
      "Commencez simple : 1 déclencheur, 1 condition, 1 action",
      "Testez avec le Sandbox avant d'activer en production",
      "Nommez vos règles avec le format : Déclencheur → Action principale"
    ]
  },
  {
    id: "doc-4",
    title: "Optimiser les performances",
    description: "Réduisez les temps d'exécution et améliorez la fiabilité de vos workflows.",
    category: "bonnes-pratiques",
    categoryLabel: "Bonnes pratiques",
    readTime: "4 min",
    steps: [
      "Limitez le nombre d'actions par workflow à 5 maximum",
      "Utilisez des conditions précises pour éviter les exécutions inutiles",
      "Planifiez les tâches lourdes en heures creuses (nuit)",
      "Activez les notifications d'erreur pour réagir rapidement",
      "Consultez le monitoring régulièrement pour identifier les goulots"
    ],
    tips: [
      "Le temps moyen d'exécution idéal est < 5 secondes",
      "Regroupez les actions similaires dans un même workflow plutôt que de créer plusieurs règles"
    ]
  },
  {
    id: "doc-5",
    title: "Connecter un CRM externe",
    description: "Intégrez HubSpot, Salesforce ou Pipedrive à vos workflows Jaido.",
    category: "connexion",
    categoryLabel: "Connexion",
    readTime: "5 min",
    steps: [
      "Générez une clé API depuis les paramètres de votre CRM",
      "Dans Jaido, allez dans Paramètres → Automatisation",
      "Ajoutez la clé API dans le champ correspondant",
      "Mappez les champs entre Jaido et votre CRM",
      "Testez avec un contact fictif via le Sandbox"
    ],
    tips: [
      "HubSpot : utilisez l'API v3 pour de meilleures performances",
      "Salesforce : activez le \"Change Data Capture\" pour les triggers temps réel"
    ]
  },
  {
    id: "doc-6",
    title: "Sécuriser vos automatisations",
    description: "Protégez vos workflows et données sensibles avec les bonnes pratiques de sécurité.",
    category: "bonnes-pratiques",
    categoryLabel: "Bonnes pratiques",
    readTime: "3 min",
    steps: [
      "Ne stockez jamais de mots de passe en clair dans les règles",
      "Utilisez les variables/secrets de Jaido pour les clés API",
      "Limitez les permissions des tokens API au strict nécessaire",
      "Activez l'authentification 2FA sur vos services connectés",
      "Révoquez les accès des collaborateurs qui quittent l'équipe"
    ],
    tips: [
      "Régénérez vos clés API tous les 90 jours",
      "Auditez les accès partagés dans la section Collaboration"
    ]
  }
];

// --- Mock Data ---

const initialServices: AutomationService[] = [
  {
    id: "n8n",
    name: "n8n",
    url: "https://n8n.jaido.cloud",
    iconBg: "bg-gradient-to-br from-orange-400 to-red-500",
    iconContent: <LinkIcon className="size-4 text-white" />,
    connected: true,
    details: {
      user: "alice@jaido.fr",
      lastSync: "Il y a 2h",
      workflows: 8,
      apiKey: "••••••••••••••••••••••"
    }
  },
  {
    id: "make",
    name: "Make (ex-Integromat)",
    url: "https://eu1.make.com",
    iconBg: "bg-purple-600",
    iconContent: <span className="text-white text-xs font-bold">M</span>,
    connected: false
  },
  {
    id: "zapier",
    name: "Zapier",
    url: "https://zapier.com",
    iconBg: "bg-orange-500",
    iconContent: <ZapIcon className="size-4 text-white" />,
    connected: false
  }
];

// --- Templates ---

const templateCategories: { id: TemplateCategory; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "commercial", label: "Commercial" },
  { id: "support", label: "Support" },
  { id: "rh", label: "RH" },
  { id: "finance", label: "Finance" },
  { id: "marketing", label: "Marketing" },
  { id: "ops", label: "Ops / IT" }
];

const workflowTemplates: WorkflowTemplate[] = [
  {
    id: "tpl-1",
    name: "Nouveau lead → CRM + Slack",
    description:
      "Lorsqu'un nouveau lead arrive via formulaire ou API, il est automatiquement ajouté dans le CRM et une notification est envoyée sur le canal Slack de l'équipe commerciale.",
    category: "commercial",
    categoryLabel: "Commercial",
    icon: <UsersIcon className="size-5 text-white" />,
    iconBg: "bg-blue-500",
    trigger: "Nouveau contact créé (formulaire / API)",
    actions: [
      "Créer le contact dans le CRM",
      "Envoyer une notification Slack à l'équipe commerciale",
      "Envoyer un email de bienvenue au lead"
    ],
    popular: true,
    estimatedTime: "2 min"
  },
  {
    id: "tpl-2",
    name: "Facture en retard → Relance auto",
    description:
      "Si une facture dépasse son échéance, un email de relance est envoyé automatiquement au client. Après 3 relances sans paiement, le manager est notifié.",
    category: "finance",
    categoryLabel: "Finance",
    icon: <FileTextIcon className="size-5 text-white" />,
    iconBg: "bg-emerald-500",
    trigger: "Facture dont l'échéance est dépassée",
    actions: [
      "Envoyer un email de relance au client",
      "Mettre à jour le statut de la facture",
      "Notifier le manager après 3 relances"
    ],
    popular: true,
    estimatedTime: "3 min"
  },
  {
    id: "tpl-3",
    name: "Ticket support → Attribution auto",
    description:
      "À la création d'un ticket, il est analysé puis automatiquement assigné à l'agent disponible le plus compétent selon la catégorie du ticket.",
    category: "support",
    categoryLabel: "Support",
    icon: <HeadphonesIcon className="size-5 text-white" />,
    iconBg: "bg-purple-500",
    trigger: "Nouveau ticket de support créé",
    actions: [
      "Catégoriser le ticket automatiquement",
      "Assigner à l'agent compétent disponible",
      "Envoyer un accusé de réception au client"
    ],
    estimatedTime: "2 min"
  },
  {
    id: "tpl-4",
    name: "Nouvelle candidature → Accusé + RH",
    description:
      "Quand un candidat postule, il reçoit automatiquement un email de confirmation et le responsable RH est notifié avec le CV en pièce jointe.",
    category: "rh",
    categoryLabel: "RH",
    icon: <UsersIcon className="size-5 text-white" />,
    iconBg: "bg-pink-500",
    trigger: "Nouvelle candidature reçue",
    actions: [
      "Envoyer un email d'accusé de réception au candidat",
      "Notifier le responsable RH",
      "Ajouter le candidat dans le tableau de suivi"
    ],
    estimatedTime: "2 min"
  },
  {
    id: "tpl-5",
    name: "Commande → Stock + Confirmation",
    description:
      "À chaque nouvelle commande, le stock est mis à jour et un email de confirmation est envoyé au client avec le récapitulatif et le suivi.",
    category: "commercial",
    categoryLabel: "Commercial",
    icon: <ShoppingCartIcon className="size-5 text-white" />,
    iconBg: "bg-orange-500",
    trigger: "Nouvelle commande passée",
    actions: [
      "Mettre à jour le stock",
      "Envoyer la confirmation de commande par email",
      "Créer une entrée dans le suivi logistique"
    ],
    popular: true,
    estimatedTime: "3 min"
  },
  {
    id: "tpl-6",
    name: "Rapport hebdo → Génération + Envoi",
    description:
      "Chaque lundi matin, un rapport d'activité est généré automatiquement et envoyé à toute l'équipe par email avec les KPIs de la semaine précédente.",
    category: "ops",
    categoryLabel: "Ops / IT",
    icon: <BarChart3Icon className="size-5 text-white" />,
    iconBg: "bg-indigo-500",
    trigger: "Planification : chaque lundi à 9h00",
    actions: [
      "Collecter les données de la semaine",
      "Générer le rapport PDF avec KPIs",
      "Envoyer par email à l'équipe"
    ],
    estimatedTime: "5 min"
  },
  {
    id: "tpl-7",
    name: "Email marketing → Segment + Envoi",
    description:
      "Envoyez automatiquement des campagnes email ciblées aux segments de contacts définis. Les ouvertures et clics sont trackés.",
    category: "marketing",
    categoryLabel: "Marketing",
    icon: <MailIcon className="size-5 text-white" />,
    iconBg: "bg-rose-500",
    trigger: "Nouveau contact ajouté à un segment",
    actions: [
      "Vérifier le segment du contact",
      "Envoyer la campagne email correspondante",
      "Logger les statistiques d'ouverture"
    ],
    estimatedTime: "4 min"
  },
  {
    id: "tpl-8",
    name: "Sauvegarde BDD → Cloud quotidien",
    description:
      "Chaque nuit à 2h, une sauvegarde complète de la base de données est effectuée et envoyée sur votre stockage cloud sécurisé.",
    category: "ops",
    categoryLabel: "Ops / IT",
    icon: <DatabaseIcon className="size-5 text-white" />,
    iconBg: "bg-gray-700",
    trigger: "Planification : chaque jour à 02h00",
    actions: [
      "Exporter la base de données",
      "Compresser et chiffrer le fichier",
      "Uploader sur le stockage cloud"
    ],
    estimatedTime: "3 min"
  },
  {
    id: "tpl-9",
    name: "Absence employé → Notification",
    description:
      "Quand un employé déclare une absence, son manager direct et l'équipe RH sont automatiquement notifiés et le calendrier partagé est mis à jour.",
    category: "rh",
    categoryLabel: "RH",
    icon: <CalendarIcon className="size-5 text-white" />,
    iconBg: "bg-teal-500",
    trigger: "Déclaration d'absence soumise",
    actions: [
      "Notifier le manager direct",
      "Mettre à jour le calendrier partagé",
      "Informer l'équipe RH"
    ],
    estimatedTime: "2 min"
  },
  {
    id: "tpl-10",
    name: "Alerte sécurité → Verrouillage",
    description:
      "En cas de tentative de connexion suspecte (IP inconnue, brute-force), le compte est verrouillé temporairement et l'admin est alerté immédiatement.",
    category: "ops",
    categoryLabel: "Ops / IT",
    icon: <ShieldIcon className="size-5 text-white" />,
    iconBg: "bg-red-600",
    trigger: "Tentative de connexion suspecte détectée",
    actions: [
      "Verrouiller le compte temporairement",
      "Envoyer une alerte à l'administrateur",
      "Logger l'incident dans le journal de sécurité"
    ],
    estimatedTime: "2 min"
  },
  {
    id: "tpl-11",
    name: "Seuil stock bas → Alerte + Commande",
    description:
      "Lorsque le stock d'un produit descend sous le seuil configuré, une alerte est envoyée et une commande fournisseur peut être générée automatiquement.",
    category: "commercial",
    categoryLabel: "Commercial",
    icon: <BellIcon className="size-5 text-white" />,
    iconBg: "bg-amber-500",
    trigger: "Stock produit < seuil minimum",
    actions: [
      "Envoyer une alerte à l'équipe logistique",
      "Générer un bon de commande fournisseur",
      "Mettre à jour le tableau de bord stock"
    ],
    estimatedTime: "4 min"
  },
  {
    id: "tpl-12",
    name: "Paiement reçu → Remerciement + Facture",
    description:
      "À la réception d'un paiement, un email de remerciement est envoyé avec la facture acquittée en PDF et le CRM est mis à jour.",
    category: "finance",
    categoryLabel: "Finance",
    icon: <CheckIcon className="size-5 text-white" />,
    iconBg: "bg-green-600",
    trigger: "Paiement reçu confirmé",
    actions: [
      "Générer la facture acquittée en PDF",
      "Envoyer l'email de remerciement avec la facture",
      "Mettre à jour le statut dans le CRM"
    ],
    estimatedTime: "3 min"
  }
];

// --- Execution Logs ---

const logStatusFilters: { id: LogFilter; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "success", label: "Succès" },
  { id: "error", label: "Erreurs" },
  { id: "running", label: "En cours" }
];

const executionLogs: ExecutionLog[] = [
  {
    id: "log-1",
    workflowName: "Nouveau lead → CRM + Slack",
    status: "success",
    startedAt: "03/03/2026 14:32",
    duration: "1.2s",
    trigger: "Webhook (formulaire contact)",
    service: "n8n",
    input: '{ "email": "jean.dupont@acme.fr", "source": "site_web" }',
    output: '{ "crm_id": "ct_48291", "slack_sent": true }',
    steps: [
      { id: "s1-1", name: "Réception webhook", type: "trigger", status: "success", duration: "12ms", input: '{ "email": "jean.dupont@acme.fr", "source": "site_web", "name": "Jean Dupont", "company": "ACME Corp" }', output: '{ "parsed": true, "fields": 4 }' },
      { id: "s1-2", name: "Source = Site web", type: "condition", status: "success", duration: "3ms", input: '{ "field": "source", "value": "site_web" }', output: '{ "result": true, "evaluated": "site_web = site_web" }' },
      { id: "s1-3", name: "Ajouter au CRM", type: "action", status: "success", duration: "847ms", input: '{ "name": "Jean Dupont", "email": "jean.dupont@acme.fr", "company": "ACME Corp" }', output: '{ "crm_id": "ct_48291", "created": true, "pipeline": "new_leads" }' },
      { id: "s1-4", name: "Notifier Slack #commercial", type: "action", status: "success", duration: "320ms", input: '{ "channel": "#commercial", "text": "Nouveau lead : Jean Dupont (ACME Corp)" }', output: '{ "message_id": "msg_x8k2", "sent": true }' }
    ]
  },
  {
    id: "log-2",
    workflowName: "Facture en retard → Relance auto",
    status: "success",
    startedAt: "03/03/2026 14:15",
    duration: "2.8s",
    trigger: "Planification (cron)",
    service: "n8n",
    input: '{ "facture_id": "INV-2026-0087", "client": "SAS Dupont" }',
    output: '{ "email_sent": true, "relance_num": 2 }',
    steps: [
      { id: "s2-1", name: "Cron planifié", type: "trigger", status: "success", duration: "5ms", input: '{ "schedule": "*/6 * * *", "triggered_at": "2026-03-03T14:15:00Z" }', output: '{ "factures_overdue": 1 }' },
      { id: "s2-2", name: "Montant > 500€", type: "condition", status: "success", duration: "4ms", input: '{ "field": "amount", "value": 2400 }', output: '{ "result": true, "evaluated": "2400 > 500" }' },
      { id: "s2-3", name: "Retard > 30 jours", type: "condition", status: "success", duration: "2ms", input: '{ "field": "days_overdue", "value": 42 }', output: '{ "result": true, "evaluated": "42 > 30" }' },
      { id: "s2-4", name: "Envoyer email relance", type: "action", status: "success", duration: "1.8s", input: '{ "to": "comptabilite@dupont-sas.fr", "template": "relance_30j", "facture": "INV-2026-0087" }', output: '{ "email_sent": true, "relance_num": 2, "message_id": "em_r4k9" }' },
      { id: "s2-5", name: "Mettre à jour statut facture", type: "action", status: "success", duration: "180ms", input: '{ "facture_id": "INV-2026-0087", "new_status": "relance_2" }', output: '{ "updated": true, "next_relance": "2026-03-17" }' }
    ]
  },
  {
    id: "log-3",
    workflowName: "Commande → Stock + Confirmation",
    status: "error",
    startedAt: "03/03/2026 13:58",
    duration: "4.1s",
    trigger: "API (e-commerce)",
    service: "n8n",
    errorMessage: "Erreur API stock : timeout après 3000ms sur PUT /api/inventory/sku/PRD-4421. Le serveur d'inventaire n'a pas répondu dans le délai imparti.",
    input: '{ "order_id": "ORD-9914", "sku": "PRD-4421", "qty": 2 }',
    output: '{ "stock_updated": false, "email_sent": false }',
    steps: [
      { id: "s3-1", name: "Réception commande API", type: "trigger", status: "success", duration: "18ms", input: '{ "order_id": "ORD-9914", "sku": "PRD-4421", "qty": 2, "customer": "claire.martin@email.fr" }', output: '{ "order_valid": true, "product_found": true }' },
      { id: "s3-2", name: "Stock disponible", type: "condition", status: "success", duration: "45ms", input: '{ "sku": "PRD-4421", "requested": 2, "available": 14 }', output: '{ "result": true, "evaluated": "14 >= 2" }' },
      { id: "s3-3", name: "Décrémenter stock", type: "action", status: "error", duration: "3.0s", input: '{ "sku": "PRD-4421", "decrement": 2, "endpoint": "PUT /api/inventory/sku/PRD-4421" }', errorMessage: "Timeout après 3000ms — le serveur d'inventaire (inventory.internal:8080) n'a pas répondu. Vérifiez la connexion réseau ou l'état du service." },
      { id: "s3-4", name: "Envoyer confirmation client", type: "action", status: "skipped", duration: "—", input: '{ "to": "claire.martin@email.fr", "template": "order_confirmed" }' }
    ]
  },
  {
    id: "log-4",
    workflowName: "Ticket support → Attribution auto",
    status: "success",
    startedAt: "03/03/2026 13:45",
    duration: "0.9s",
    trigger: "Webhook (helpdesk)",
    service: "n8n",
    input: '{ "ticket_id": "TK-1192", "category": "facturation" }',
    output: '{ "assigned_to": "marie.leblanc@jaido.fr" }',
    steps: [
      { id: "s4-1", name: "Réception ticket helpdesk", type: "trigger", status: "success", duration: "8ms", input: '{ "ticket_id": "TK-1192", "category": "facturation", "priority": "medium", "subject": "Erreur sur ma facture" }', output: '{ "ticket_valid": true }' },
      { id: "s4-2", name: "Catégorie = Facturation", type: "condition", status: "success", duration: "2ms", input: '{ "field": "category", "value": "facturation" }', output: '{ "result": true, "team": "finance" }' },
      { id: "s4-3", name: "Attribuer à l\'équipe Finance", type: "action", status: "success", duration: "620ms", input: '{ "ticket_id": "TK-1192", "team": "finance", "auto_assign": true }', output: '{ "assigned_to": "marie.leblanc@jaido.fr", "response_sla": "4h" }' },
      { id: "s4-4", name: "Notifier Slack #support", type: "action", status: "success", duration: "250ms", input: '{ "channel": "#support", "text": "TK-1192 attribué à Marie Leblanc (Finance)" }', output: '{ "sent": true }' }
    ]
  },
  {
    id: "log-5",
    workflowName: "Rapport hebdo → Génération + Envoi",
    status: "running",
    startedAt: "03/03/2026 13:30",
    duration: "en cours...",
    trigger: "Planification (cron lundi 9h)",
    service: "n8n",
    input: '{ "week": "2026-W09", "team": "commercial" }',
    steps: [
      { id: "s5-1", name: "Cron lundi 9h", type: "trigger", status: "success", duration: "4ms", input: '{ "schedule": "0 9 * * 1", "triggered_at": "2026-03-03T09:00:00Z" }', output: '{ "triggered": true }' },
      { id: "s5-2", name: "Collecter données semaine", type: "action", status: "success", duration: "3.2s", input: '{ "week": "2026-W09", "team": "commercial", "metrics": ["revenue", "leads", "deals"] }', output: '{ "rows": 847, "data_size": "2.1MB" }' },
      { id: "s5-3", name: "Générer rapport PDF", type: "action", status: "running", duration: "en cours...", input: '{ "template": "weekly_report_v3", "format": "pdf", "charts": true }' }
    ]
  },
  {
    id: "log-6",
    workflowName: "Sauvegarde BDD → Cloud quotidien",
    status: "success",
    startedAt: "03/03/2026 02:00",
    duration: "45.2s",
    trigger: "Planification (cron 02h00)",
    service: "n8n",
    input: '{ "db": "jaido_production", "format": "pg_dump" }',
    output: '{ "size_mb": 128, "uploaded_to": "s3://backups/2026-03-03.sql.gz" }',
    steps: [
      { id: "s6-1", name: "Cron quotidien 02h00", type: "trigger", status: "success", duration: "3ms", input: '{ "schedule": "0 2 * * *" }', output: '{ "triggered": true }' },
      { id: "s6-2", name: "Dump PostgreSQL", type: "action", status: "success", duration: "32.4s", input: '{ "db": "jaido_production", "format": "pg_dump", "compression": "gzip" }', output: '{ "file": "/tmp/jaido_production_2026-03-03.sql.gz", "size_mb": 128, "tables": 42 }' },
      { id: "s6-3", name: "Upload vers S3", type: "action", status: "success", duration: "11.8s", input: '{ "source": "/tmp/jaido_production_2026-03-03.sql.gz", "bucket": "s3://backups/" }', output: '{ "uploaded_to": "s3://backups/2026-03-03.sql.gz", "etag": "a1b2c3d4" }' },
      { id: "s6-4", name: "Nettoyage fichier temporaire", type: "action", status: "success", duration: "12ms", input: '{ "file": "/tmp/jaido_production_2026-03-03.sql.gz" }', output: '{ "deleted": true }' }
    ]
  }
];

// --- Monitoring Data ---

const dailyExecutions = [
  { day: "24 Fév", success: 12, error: 1, total: 13 },
  { day: "25 Fév", success: 18, error: 2, total: 20 },
  { day: "26 Fév", success: 15, error: 0, total: 15 },
  { day: "27 Fév", success: 22, error: 3, total: 25 },
  { day: "28 Fév", success: 19, error: 1, total: 20 },
  { day: "01 Mar", success: 25, error: 2, total: 27 },
  { day: "02 Mar", success: 28, error: 1, total: 29 },
  { day: "03 Mar", success: 14, error: 1, total: 15 }
];

const chartConfig = {
  success: {
    label: "Succès",
    color: "var(--chart-1)"
  },
  error: {
    label: "Erreurs",
    color: "var(--chart-3)"
  }
} satisfies ChartConfig;

const topWorkflows = [
  { name: "Nouveau lead → CRM + Slack", executions: 142, successRate: 98, avgTime: "1.1s" },
  { name: "Sauvegarde BDD → Cloud quotidien", executions: 89, successRate: 100, avgTime: "42s" },
  { name: "Facture en retard → Relance auto", executions: 76, successRate: 95, avgTime: "2.5s" },
  { name: "Ticket support → Attribution auto", executions: 64, successRate: 97, avgTime: "0.8s" },
  { name: "Rapport hebdo → Génération + Envoi", executions: 31, successRate: 91, avgTime: "12s" }
];

const errorWorkflows = [
  {
    name: "Commande → Stock + Confirmation",
    lastError: "Timeout API stock (PUT /api/inventory)",
    errorCount: 7,
    lastOccurrence: "Il y a 2h",
    severity: "high" as const
  },
  {
    name: "Email marketing → Segment + Envoi",
    lastError: "Quota SMTP dépassé (550 rate limit)",
    errorCount: 3,
    lastOccurrence: "Il y a 6h",
    severity: "medium" as const
  },
  {
    name: "Rapport hebdo → Génération + Envoi",
    lastError: "Timeout génération PDF (> 30s)",
    errorCount: 2,
    lastOccurrence: "Il y a 1j",
    severity: "low" as const
  }
];

// --- Workflows List (n8n-style) ---

type WorkflowStatus = "active" | "inactive" | "error";

interface WorkflowItem {
  id: string;
  name: string;
  status: WorkflowStatus;
  lastUpdated: string;
  createdAt: string;
  tags: string[];
}

const workflowItems: WorkflowItem[] = [
  { id: "wf-1", name: "AI HR Engineer Recruitment", status: "active", lastUpdated: "Il y a 2 jours", createdAt: "12 Février", tags: [] },
  { id: "wf-2", name: "Marketing Automation", status: "active", lastUpdated: "Il y a 3 jours", createdAt: "3 Mars", tags: [] },
  { id: "wf-3", name: "My workflow 2", status: "inactive", lastUpdated: "Il y a 4 jours", createdAt: "3 Mars", tags: [] },
  { id: "wf-4", name: "Shubham's MASTER AGENT", status: "active", lastUpdated: "Il y a 2 semaines", createdAt: "21 Février", tags: ["agent"] },
  { id: "wf-5", name: "Telegram_Agent", status: "inactive", lastUpdated: "Il y a 2 semaines", createdAt: "21 Février", tags: [] },
  { id: "wf-6", name: "Lead Qualification System", status: "active", lastUpdated: "Il y a 2 semaines", createdAt: "16 Février", tags: [] },
  { id: "wf-7", name: "Nouveau lead → CRM + Slack", status: "active", lastUpdated: "Il y a 3 semaines", createdAt: "10 Février", tags: ["commercial"] },
  { id: "wf-8", name: "Facture en retard → Relance auto", status: "active", lastUpdated: "Il y a 3 semaines", createdAt: "8 Février", tags: ["finance"] },
  { id: "wf-9", name: "Ticket support → Attribution auto", status: "active", lastUpdated: "Il y a 3 semaines", createdAt: "5 Février", tags: ["support"] },
  { id: "wf-10", name: "Sauvegarde BDD → Cloud quotidien", status: "active", lastUpdated: "Il y a 1 mois", createdAt: "1 Février", tags: ["ops"] },
  { id: "wf-11", name: "Rapport hebdo → Génération + Envoi", status: "error", lastUpdated: "Il y a 1 mois", createdAt: "28 Janvier", tags: [] },
  { id: "wf-12", name: "Commande → Stock + Confirmation", status: "error", lastUpdated: "Il y a 1 mois", createdAt: "25 Janvier", tags: [] },
  { id: "wf-13", name: "Onboarding Client Automatisé", status: "active", lastUpdated: "Il y a 1 mois", createdAt: "20 Janvier", tags: [] },
  { id: "wf-14", name: "Email Drip Campaign", status: "active", lastUpdated: "Il y a 1 mois", createdAt: "18 Janvier", tags: ["marketing"] },
  { id: "wf-15", name: "Slack Daily Standup Reminder", status: "active", lastUpdated: "Il y a 1 mois", createdAt: "15 Janvier", tags: [] },
  { id: "wf-16", name: "Google Sheets → CRM Sync", status: "inactive", lastUpdated: "Il y a 2 mois", createdAt: "10 Janvier", tags: [] },
  { id: "wf-17", name: "Alerte stock bas → Notification", status: "active", lastUpdated: "Il y a 2 mois", createdAt: "5 Janvier", tags: [] },
  { id: "wf-18", name: "Invoice PDF Generator", status: "active", lastUpdated: "Il y a 2 mois", createdAt: "2 Janvier", tags: [] },
  { id: "wf-19", name: "My workflow", status: "inactive", lastUpdated: "Il y a 3 mois", createdAt: "15 Décembre", tags: [] },
];

// --- Cloud providers ---

const cloudProviders: {
  id: CloudProvider;
  name: string;
  iconBg: string;
  iconContent: React.ReactNode;
  url: string;
}[] = [
  {
    id: "n8n",
    name: "n8n (Cloud)",
    iconBg: "bg-gradient-to-br from-orange-400 to-red-500",
    iconContent: <LinkIcon className="size-4 text-white" />,
    url: "https://app.n8n.cloud"
  },
  {
    id: "make",
    name: "Make (ex-Integromat)",
    iconBg: "bg-purple-600",
    iconContent: <span className="text-white text-xs font-bold">M</span>,
    url: "https://eu1.make.com"
  },
  {
    id: "zapier",
    name: "Zapier",
    iconBg: "bg-orange-500",
    iconContent: <ZapIcon className="size-4 text-white" />,
    url: "https://zapier.com"
  }
];

// --- Rule Builder Options ---

const triggerEvents = [
  { value: "new_contact", label: "Nouveau contact créé" },
  { value: "invoice_overdue", label: "Facture en retard" },
  { value: "new_ticket", label: "Nouveau ticket support" },
  { value: "new_order", label: "Nouvelle commande passée" },
  { value: "payment_received", label: "Paiement reçu" },
  { value: "absence_declared", label: "Absence déclarée" },
  { value: "stock_low", label: "Stock sous le seuil" },
  { value: "suspicious_login", label: "Connexion suspecte détectée" }
];

const conditionFields = [
  { value: "source", label: "Source" },
  { value: "amount", label: "Montant" },
  { value: "category", label: "Catégorie" },
  { value: "priority", label: "Priorité" },
  { value: "country", label: "Pays" },
  { value: "segment", label: "Segment" }
];

const conditionOperators = [
  { value: "equals", label: "=" },
  { value: "not_equals", label: "≠" },
  { value: "greater", label: ">" },
  { value: "less", label: "<" },
  { value: "contains", label: "contient" }
];

const conditionValueOptions: Record<string, string[]> = {
  source: ["Site web", "API", "Import CSV", "Manuel", "Formulaire"],
  amount: ["100€", "500€", "1 000€", "5 000€", "10 000€"],
  category: ["Facturation", "Technique", "Commercial", "RH", "Logistique"],
  priority: ["Basse", "Moyenne", "Haute", "Urgente"],
  country: ["France", "Belgique", "Suisse", "Canada", "Luxembourg"],
  segment: ["Prospects", "Clients actifs", "VIP", "Inactifs", "À relancer"]
};

const actionTypes = [
  { value: "send_email", label: "Envoyer un email" },
  { value: "slack_notify", label: "Notifier sur Slack" },
  { value: "add_to_crm", label: "Ajouter au CRM" },
  { value: "add_to_segment", label: "Ajouter au segment" },
  { value: "create_task", label: "Créer une tâche" },
  { value: "update_status", label: "Mettre à jour le statut" },
  { value: "webhook", label: "Appeler un webhook" },
  { value: "assign_agent", label: "Assigner à un agent" }
];

const actionTargetOptions: Record<string, string[]> = {
  send_email: ["Client", "Manager", "Équipe commerciale", "Équipe support", "RH"],
  slack_notify: ["#general", "#commercial", "#support", "#alerts", "#rh"],
  add_to_crm: ["HubSpot", "Salesforce", "Pipedrive"],
  add_to_segment: ["Prospects", "Clients actifs", "VIP", "À relancer"],
  create_task: ["Équipe commerciale", "Support", "Dev", "Marketing"],
  update_status: ["En cours", "Résolu", "En attente", "Fermé"],
  webhook: ["Endpoint principal", "Endpoint secondaire"],
  assign_agent: ["Agent disponible", "Agent spécialisé", "Manager"]
};

// Icon & color maps for visual flow
const triggerIconMap: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  new_contact: { icon: UserPlusIcon, color: "text-blue-600", bg: "bg-blue-100 dark:bg-blue-900/40" },
  invoice_overdue: { icon: FileTextIcon, color: "text-red-500", bg: "bg-red-100 dark:bg-red-900/40" },
  new_ticket: { icon: HeadphonesIcon, color: "text-purple-500", bg: "bg-purple-100 dark:bg-purple-900/40" },
  new_order: { icon: ShoppingCartIcon, color: "text-emerald-500", bg: "bg-emerald-100 dark:bg-emerald-900/40" },
  payment_received: { icon: CheckIcon, color: "text-green-600", bg: "bg-green-100 dark:bg-green-900/40" },
  absence_declared: { icon: CalendarIcon, color: "text-orange-500", bg: "bg-orange-100 dark:bg-orange-900/40" },
  stock_low: { icon: DatabaseIcon, color: "text-amber-600", bg: "bg-amber-100 dark:bg-amber-900/40" },
  suspicious_login: { icon: ShieldIcon, color: "text-rose-600", bg: "bg-rose-100 dark:bg-rose-900/40" },
};

const actionIconMap: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  send_email: { icon: MailIcon, color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/40" },
  slack_notify: { icon: MessageCircleIcon, color: "text-violet-500", bg: "bg-violet-100 dark:bg-violet-900/40" },
  add_to_crm: { icon: DatabaseIcon, color: "text-teal-500", bg: "bg-teal-100 dark:bg-teal-900/40" },
  add_to_segment: { icon: UsersIcon, color: "text-indigo-500", bg: "bg-indigo-100 dark:bg-indigo-900/40" },
  create_task: { icon: FileTextIcon, color: "text-orange-500", bg: "bg-orange-100 dark:bg-orange-900/40" },
  update_status: { icon: RefreshCwIcon, color: "text-cyan-500", bg: "bg-cyan-100 dark:bg-cyan-900/40" },
  webhook: { icon: GlobeIcon, color: "text-gray-600", bg: "bg-gray-100 dark:bg-gray-800/60" },
  assign_agent: { icon: CircleUserRoundIcon, color: "text-pink-500", bg: "bg-pink-100 dark:bg-pink-900/40" },
};

const conditionIconMap: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  source: { icon: GlobeIcon, color: "text-sky-500", bg: "bg-sky-100 dark:bg-sky-900/40" },
  amount: { icon: BarChart3Icon, color: "text-emerald-500", bg: "bg-emerald-100 dark:bg-emerald-900/40" },
  category: { icon: FileTextIcon, color: "text-amber-500", bg: "bg-amber-100 dark:bg-amber-900/40" },
  priority: { icon: AlertCircleIcon, color: "text-red-500", bg: "bg-red-100 dark:bg-red-900/40" },
  country: { icon: GlobeIcon, color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/40" },
  segment: { icon: UsersIcon, color: "text-violet-500", bg: "bg-violet-100 dark:bg-violet-900/40" },
};

const initialSavedRules: SavedRule[] = [
  {
    id: "rule-1",
    name: "Lead site web → CRM + Email",
    trigger: "new_contact",
    triggerLabel: "Nouveau contact créé",
    conditions: [{ field: "source", operator: "equals", value: "Site web" }],
    actions: [
      { type: "send_email", target: "Client" },
      { type: "add_to_segment", target: "Prospects" }
    ],
    active: true,
    createdAt: "28/02/2026"
  },
  {
    id: "rule-2",
    name: "Facture impayée → Relance manager",
    trigger: "invoice_overdue",
    triggerLabel: "Facture en retard",
    conditions: [{ field: "amount", operator: "greater", value: "1 000€" }],
    actions: [
      { type: "send_email", target: "Client" },
      { type: "slack_notify", target: "#commercial" }
    ],
    active: true,
    createdAt: "01/03/2026"
  },
  {
    id: "rule-3",
    name: "Ticket urgent → Assignation auto",
    trigger: "new_ticket",
    triggerLabel: "Nouveau ticket support",
    conditions: [{ field: "priority", operator: "equals", value: "Urgente" }],
    actions: [
      { type: "assign_agent", target: "Agent spécialisé" },
      { type: "slack_notify", target: "#alerts" }
    ],
    active: false,
    createdAt: "02/03/2026"
  }
];

// ─── Workflow Live Studio ──────────────────────────────────────────────────────

const wfNodeMap: Record<string, { nodes: { id: string; label: string; type: "trigger" | "condition" | "action"; icon: string; color: string }[]; edges: [string, string][] }> = {
  "AI HR Engineer Recruitment": {
    nodes: [
      { id: "n1", label: "Webhook CV reçu", type: "trigger", icon: "🔗", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
      { id: "n2", label: "Parser le CV (PDF)", type: "action", icon: "{}", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
      { id: "n3", label: "Extraire infos candidat", type: "action", icon: "✏️", color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400" },
      { id: "n4", label: "Vérifier compétences", type: "condition", icon: "◇", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
      { id: "n5", label: "Notifier RH Manager", type: "action", icon: "✉", color: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400" },
      { id: "n6", label: "Ajouter Review Sheet", type: "action", icon: "📊", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
      { id: "n7", label: "Fusionner branches", type: "action", icon: "⇌", color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400" },
      { id: "n8", label: "Pause Before Next", type: "action", icon: "⏸", color: "bg-gray-100 text-gray-600 dark:bg-gray-800/30 dark:text-gray-400" },
    ],
    edges: [["n1","n2"],["n2","n3"],["n3","n4"],["n4","n5"],["n4","n6"],["n5","n7"],["n6","n7"],["n7","n8"]]
  },
  "Marketing Automation": {
    nodes: [
      { id: "n1", label: "Cron quotidien", type: "trigger", icon: "⏰", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
      { id: "n2", label: "Récupérer leads", type: "action", icon: "🌐", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
      { id: "n3", label: "Score > 70 ?", type: "condition", icon: "◇", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
      { id: "n4", label: "Email campagne A", type: "action", icon: "✉", color: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400" },
      { id: "n5", label: "Email campagne B", type: "action", icon: "✉", color: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400" },
      { id: "n6", label: "Update CRM", type: "action", icon: "📊", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
    ],
    edges: [["n1","n2"],["n2","n3"],["n3","n4"],["n3","n5"],["n4","n6"],["n5","n6"]]
  },
  default: {
    nodes: [
      { id: "n1", label: "Déclencheur", type: "trigger", icon: "▶", color: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400" },
      { id: "n2", label: "Traiter données", type: "action", icon: "{}", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
      { id: "n3", label: "Condition", type: "condition", icon: "◇", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
      { id: "n4", label: "Action principale", type: "action", icon: "✉", color: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400" },
      { id: "n5", label: "Notification", type: "action", icon: "💬", color: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400" },
    ],
    edges: [["n1","n2"],["n2","n3"],["n3","n4"],["n3","n5"]]
  }
};

function getWorkflowNodes(name: string) {
  return wfNodeMap[name] ?? wfNodeMap["default"];
}

function WorkflowLiveStudio({
  workflow,
  n8nBaseUrl,
  onClose,
}: {
  workflow: WorkflowItem;
  n8nBaseUrl: string;
  onClose: () => void;
}) {
  const n8nId = workflow.id.replace("wf-", "");
  const iframeUrl = `${n8nBaseUrl}/workflow/${n8nId}`;

  const [iframeStatus, setIframeStatus] = useState<"loading" | "ok" | "blocked">("loading");
  const [viewMode, setViewMode] = useState<"embed" | "viz">("viz");
  const [sideTab, setSideTab] = useState<"executions" | "console">("executions");
  const [runStatus, setRunStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [doneNodeIds, setDoneNodeIds] = useState<Set<string>>(new Set());
  const [consoleLines, setConsoleLines] = useState<{ text: string; type: "info" | "success" | "error" | "dim" }[]>([]);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const consoleEndRef = useRef<HTMLDivElement>(null);
  const { nodes, edges } = getWorkflowNodes(workflow.name);

  // Related execution logs
  const relatedLogs = executionLogs.filter((l) =>
    workflow.name.toLowerCase().includes(l.workflowName.split(" →")[0].toLowerCase()) ||
    l.workflowName.toLowerCase().includes(workflow.name.split(" →")[0].toLowerCase())
  );

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const doc = iframeRef.current?.contentDocument;
        if (doc) setIframeStatus("ok");
        else setIframeStatus("blocked");
      } catch {
        setIframeStatus("blocked");
      }
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [consoleLines]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  function addConsoleLine(text: string, type: "info" | "success" | "error" | "dim" = "info") {
    setConsoleLines((prev) => [...prev, { text, type }]);
  }

  function runWorkflow() {
    if (runStatus === "running") return;
    setRunStatus("running");
    setDoneNodeIds(new Set());
    setActiveNodeId(null);
    setConsoleLines([]);
    setSideTab("console");

    const ts = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    addConsoleLine(`[${ts}] ▶ Démarrage de l'exécution...`, "dim");
    addConsoleLine(`[${ts}] 🔗 Connexion à n8n (${n8nBaseUrl})`, "dim");

    let delay = 600;
    nodes.forEach((node, i) => {
      setTimeout(() => {
        setActiveNodeId(node.id);
        const t2 = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        addConsoleLine(`[${t2}] ⚡ ${node.label}...`, "info");
      }, delay);

      delay += 800 + Math.random() * 400;

      setTimeout(() => {
        setDoneNodeIds((prev) => new Set([...prev, node.id]));
        const t3 = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        const isLast = i === nodes.length - 1;
        const hasFail = workflow.status === "error" && i === nodes.length - 2;
        if (hasFail) {
          addConsoleLine(`[${t3}] ✗ Erreur : timeout API (3000ms)`, "error");
          setRunStatus("error");
          setActiveNodeId(null);
        } else {
          addConsoleLine(`[${t3}] ✓ ${node.label} — ${(Math.random() * 900 + 50).toFixed(0)}ms`, "success");
          if (isLast) {
            const t4 = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
            setTimeout(() => {
              addConsoleLine(`[${t4}] ✅ Exécution terminée avec succès`, "success");
              setRunStatus("done");
              setActiveNodeId(null);
            }, 300);
          }
        }
      }, delay + 200);

      delay += 200;
    });
  }

  const statusColors = {
    active: "bg-green-500",
    inactive: "bg-gray-400",
    error: "bg-red-500",
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background animate-in fade-in duration-200">
      {/* ── Header ── */}
      <div className="flex items-center gap-3 border-b border-border/60 bg-card px-5 py-3">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="flex h-6 w-6 items-center justify-center rounded bg-gradient-to-br from-orange-400 to-red-500">
            <span className="text-[10px] font-bold text-white">n8</span>
          </div>
          <ChevronRightIcon className="size-3.5" />
          <span className="font-medium text-foreground truncate max-w-[280px]">{workflow.name}</span>
        </div>

        {/* Status dot */}
        <div className="flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${statusColors[workflow.status]} ${workflow.status === "active" ? "animate-pulse" : ""}`} />
          <span className="text-xs text-muted-foreground capitalize">
            {workflow.status === "active" ? "Actif" : workflow.status === "inactive" ? "Inactif" : "Erreur"}
          </span>
        </div>

        {/* View mode toggle */}
        <div className="ml-4 flex items-center gap-0.5 rounded-lg border border-border/60 bg-muted/30 p-0.5">
          {iframeStatus === "ok" && (
            <button
              onClick={() => setViewMode("embed")}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${viewMode === "embed" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <ExternalLinkIcon className="size-3" />
              n8n Live
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
            </button>
          )}
          <button
            onClick={() => setViewMode("viz")}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${viewMode === "viz" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <WorkflowIcon className="size-3" />
            Visualisation
          </button>
        </div>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-2">
          {/* Run button */}
          <Button
            size="sm"
            className={`h-8 rounded-full px-4 text-xs font-semibold shadow-sm ${
              runStatus === "running" ? "bg-amber-500 hover:bg-amber-600" :
              runStatus === "done" ? "bg-green-500 hover:bg-green-600" :
              runStatus === "error" ? "bg-red-500 hover:bg-red-600" :
              ""
            }`}
            onClick={runWorkflow}
            disabled={runStatus === "running"}
          >
            {runStatus === "running" ? (
              <><Loader2Icon className="mr-1.5 size-3 animate-spin" />Exécution...</>
            ) : runStatus === "done" ? (
              <><CircleCheckIcon className="mr-1.5 size-3" />Terminé</>
            ) : runStatus === "error" ? (
              <><AlertCircleIcon className="mr-1.5 size-3" />Erreur</>
            ) : (
              <><PlayIcon className="mr-1.5 size-3" />Exécuter</>
            )}
          </Button>

          {/* Open in n8n */}
          <Button
            variant="outline"
            size="sm"
            className="h-8 rounded-full px-3 text-xs border-border/60"
            onClick={() => window.open(iframeUrl, "_blank")}
          >
            <ExternalLinkIcon className="mr-1.5 size-3" />
            Ouvrir n8n
          </Button>

          {/* Close */}
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <XIcon className="size-4" />
          </button>
        </div>
      </div>

      {/* ── Main content ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Left: iframe / viz ── */}
        <div className="relative flex-1 overflow-hidden bg-muted/10">

          {/* iframe view */}
          {viewMode === "embed" && (
            <div className="relative h-full w-full">
              {iframeStatus === "loading" && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/80 backdrop-blur-sm">
                  <div className="relative">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-red-500 shadow-lg">
                      <span className="text-2xl font-black text-white">n8</span>
                    </div>
                    <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-orange-400/30 to-red-500/30 animate-pulse" />
                  </div>
                  <p className="text-sm font-medium">Connexion à n8n...</p>
                  <p className="text-xs text-muted-foreground">{iframeUrl}</p>
                  <div className="flex gap-1 mt-1">
                    {[0,1,2].map(i => (
                      <div key={i} className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              )}

              <iframe
                ref={iframeRef}
                src={iframeUrl}
                className="h-full w-full border-0"
                onLoad={() => {
                  try {
                    const doc = iframeRef.current?.contentDocument;
                    setIframeStatus(doc ? "ok" : "blocked");
                  } catch {
                    setIframeStatus("blocked");
                  }
                }}
                onError={() => setIframeStatus("blocked")}
                sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
                title={`n8n workflow: ${workflow.name}`}
              />
            </div>
          )}

          {/* Native visualization */}
          {viewMode === "viz" && (
            <div className="h-full overflow-auto p-8">
              <div className="mb-4 flex items-center gap-2">
                <WorkflowIcon className="size-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Visualisation du workflow</span>
                <Badge variant="outline" className="ml-1 text-[10px]">{nodes.length} nœuds</Badge>
                {runStatus === "running" && (
                  <Badge className="ml-1 animate-pulse bg-amber-500 text-[10px]">Exécution en cours...</Badge>
                )}
                {runStatus === "done" && (
                  <Badge className="ml-1 bg-green-500 text-[10px]">Exécution réussie</Badge>
                )}
              </div>

              {/* Flow graph — horizontal scroll */}
              <div className="relative flex min-w-max items-start gap-0 py-12">
                {nodes.map((node, i) => {
                  const isActive = activeNodeId === node.id;
                  const isDone = doneNodeIds.has(node.id);
                  const hasEdgeToNext = edges.some(([from]) => from === node.id);

                  return (
                    <div key={node.id} className="flex items-center">
                      <div className="flex flex-col items-center gap-2">
                        {/* Node */}
                        <div
                          className={`relative flex h-16 w-44 flex-col items-center justify-center gap-1 rounded-xl border-2 px-3 text-center transition-all duration-300 ${
                            isActive
                              ? "border-primary bg-primary/10 shadow-lg shadow-primary/20 scale-105"
                              : isDone
                                ? "border-green-400/60 bg-green-50/60 dark:bg-green-950/20"
                                : "border-border/50 bg-card"
                          }`}
                        >
                          {/* Status icon overlay */}
                          {isActive && (
                            <div className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary ring-2 ring-background">
                              <Loader2Icon className="size-3 animate-spin text-primary-foreground" />
                            </div>
                          )}
                          {isDone && !isActive && (
                            <div className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-green-500 ring-2 ring-background">
                              <CheckIcon className="size-2.5 text-white" />
                            </div>
                          )}

                          <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-base ${node.color}`}>
                            {node.icon}
                          </div>
                          <p className="text-[11px] font-medium leading-tight">{node.label}</p>
                          <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                            node.type === "trigger" ? "bg-rose-100 text-rose-600 dark:bg-rose-900/30" :
                            node.type === "condition" ? "bg-green-100 text-green-700 dark:bg-green-900/30" :
                            "bg-blue-100 text-blue-600 dark:bg-blue-900/30"
                          }`}>{node.type}</span>
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground/50">{node.id}</span>
                      </div>

                      {/* Edge arrow */}
                      {hasEdgeToNext && i < nodes.length - 1 && (
                        <div className="mx-2 flex items-center">
                          <div className={`h-px w-8 transition-colors duration-500 ${isDone ? "bg-green-400" : "bg-border/60"}`} />
                          <div className={`h-0 w-0 border-y-[4px] border-l-[6px] border-y-transparent transition-colors duration-500 ${isDone ? "border-l-green-400" : "border-l-border/60"}`} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* n8n badge */}
              <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
                <div className="flex h-5 w-5 items-center justify-center rounded bg-gradient-to-br from-orange-400 to-red-500">
                  <span className="text-[8px] font-black text-white">n8</span>
                </div>
                <span>Workflow géré par n8n · ID: {n8nId} · URL: {iframeUrl}</span>
              </div>
            </div>
          )}
        </div>

        {/* ── Right sidebar ── */}
        <div className="flex w-80 shrink-0 flex-col border-l border-border/60 bg-card">
          {/* Sidebar tabs */}
          <div className="flex border-b border-border/60">
            {(["executions", "console"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSideTab(tab)}
                className={`flex-1 py-3 text-xs font-medium transition-colors ${sideTab === tab ? "border-b-2 border-primary text-primary" : "text-muted-foreground hover:text-foreground"}`}
              >
                {tab === "executions" ? "Exécutions" : "Console"}
                {tab === "console" && consoleLines.length > 0 && (
                  <span className="ml-1.5 rounded-full bg-primary/20 px-1.5 py-0.5 text-[9px] text-primary">{consoleLines.length}</span>
                )}
              </button>
            ))}
          </div>

          {/* Executions tab */}
          {sideTab === "executions" && (
            <div className="flex-1 overflow-y-auto">
              {/* Stats row */}
              <div className="grid grid-cols-3 gap-0 border-b border-border/60">
                {[
                  { label: "Succès", value: relatedLogs.filter(l => l.status === "success").length, color: "text-green-600" },
                  { label: "Erreurs", value: relatedLogs.filter(l => l.status === "error").length, color: "text-red-500" },
                  { label: "En cours", value: relatedLogs.filter(l => l.status === "running").length, color: "text-amber-500" },
                ].map((s, i) => (
                  <div key={s.label} className={`flex flex-col items-center py-3 ${i < 2 ? "border-r border-border/60" : ""}`}>
                    <span className={`text-lg font-bold ${s.color}`}>{s.value}</span>
                    <span className="text-[10px] text-muted-foreground">{s.label}</span>
                  </div>
                ))}
              </div>

              {/* Execution list */}
              <div className="p-3 space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-1">Historique récent</p>
                {relatedLogs.length === 0 ? (
                  <div className="flex flex-col items-center py-8 text-center">
                    <HistoryIcon className="mb-2 size-8 text-muted-foreground/20" />
                    <p className="text-xs text-muted-foreground">Aucune exécution trouvée</p>
                  </div>
                ) : (
                  relatedLogs.slice(0, 5).map((log) => (
                    <div key={log.id} className="rounded-xl border border-border/50 bg-background p-3 space-y-1.5 hover:border-primary/20 transition-colors">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {log.status === "success" && <CircleCheckIcon className="size-3.5 text-green-500" />}
                          {log.status === "error" && <CircleXIcon className="size-3.5 text-red-500" />}
                          {log.status === "running" && <Loader2Icon className="size-3.5 animate-spin text-amber-500" />}
                          <span className={`text-[11px] font-semibold ${log.status === "success" ? "text-green-600" : log.status === "error" ? "text-red-500" : "text-amber-500"}`}>
                            {log.status === "success" ? "Succès" : log.status === "error" ? "Erreur" : "En cours"}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-muted-foreground">{log.duration}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">{log.startedAt}</p>
                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                        <TimerIcon className="size-3" />
                        {log.trigger}
                      </div>
                      {log.errorMessage && (
                        <p className="rounded-lg bg-red-50 p-2 text-[10px] text-red-600 dark:bg-red-950/20 dark:text-red-400 line-clamp-2">{log.errorMessage}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Console tab */}
          {sideTab === "console" && (
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <div className="h-2 w-2 rounded-full bg-red-400" />
                  <div className="h-2 w-2 rounded-full bg-amber-400" />
                  <div className="h-2 w-2 rounded-full bg-green-400" />
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">execution log</span>
                {consoleLines.length > 0 && (
                  <button onClick={() => setConsoleLines([])} className="text-[10px] text-muted-foreground hover:text-foreground">
                    Effacer
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto bg-zinc-950 p-3 font-mono text-[11px]">
                {consoleLines.length === 0 ? (
                  <p className="text-zinc-500">Cliquez sur &quot;Exécuter&quot; pour démarrer...</p>
                ) : (
                  consoleLines.map((line, i) => (
                    <div key={i} className={`mb-0.5 ${
                      line.type === "success" ? "text-green-400" :
                      line.type === "error" ? "text-red-400" :
                      line.type === "dim" ? "text-zinc-500" :
                      "text-zinc-200"
                    }`}>
                      {line.text}
                    </div>
                  ))
                )}
                {runStatus === "running" && (
                  <div className="flex items-center gap-1 text-primary">
                    <span className="animate-pulse">█</span>
                  </div>
                )}
                <div ref={consoleEndRef} />
              </div>
            </div>
          )}

          {/* Footer actions */}
          <div className="border-t border-border/60 p-3 space-y-2">
            <Button
              className="w-full rounded-full text-xs h-8 shadow-sm"
              onClick={runWorkflow}
              disabled={runStatus === "running"}
            >
              <PlayIcon className="mr-1.5 size-3.5" />
              {runStatus === "running" ? "Exécution en cours..." : "Exécuter maintenant"}
            </Button>
            <div className="grid grid-cols-2 gap-1.5">
              <Button variant="outline" size="sm" className="h-7 rounded-full text-xs border-border/60" onClick={() => window.open(iframeUrl, "_blank")}>
                <ExternalLinkIcon className="mr-1 size-3" />
                Ouvrir n8n
              </Button>
              <Button variant="outline" size="sm" className="h-7 rounded-full text-xs border-border/60" onClick={() => toast.info("Duplication...")}>
                <CopyPlusIcon className="mr-1 size-3" />
                Dupliquer
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Status bar ── */}
      <div className="flex items-center gap-4 border-t border-border/60 bg-muted/20 px-5 py-1.5 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className={`h-1.5 w-1.5 rounded-full ${statusColors[workflow.status]}`} />
          {workflow.name}
        </span>
        <span>·</span>
        <span>Mis à jour {workflow.lastUpdated}</span>
        <span>·</span>
        <span>Créé {workflow.createdAt}</span>
        <span>·</span>
        <span>n8n ID: {n8nId}</span>
        <span className="ml-auto flex items-center gap-1">
          <span className={`h-1.5 w-1.5 rounded-full ${iframeStatus === "ok" ? "bg-green-500" : iframeStatus === "blocked" ? "bg-amber-500" : "bg-gray-400 animate-pulse"}`} />
          {iframeStatus === "ok" ? "n8n connecté" : iframeStatus === "blocked" ? "Mode visualisation" : "Connexion..."}
        </span>
      </div>
    </div>
  );
}

// --- Component ---

export default function AutomatisationPage() {
  const [step, setStep] = useState<Step>("checking");
  const [services] = useState(initialServices);

  // Templates
  const [activeCategory, setActiveCategory] = useState<TemplateCategory>("all");
  const [selectedTemplate, setSelectedTemplate] = useState<WorkflowTemplate | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);

  const filteredTemplates =
    activeCategory === "all"
      ? workflowTemplates
      : workflowTemplates.filter((t) => t.category === activeCategory);

  function handleActivateTemplate(template: WorkflowTemplate) {
    setActivatingId(template.id);
    setTimeout(() => {
      setActivatingId(null);
      setSelectedTemplate(null);
      toast.success(`Workflow "${template.name}" activé avec succès`);
    }, 1500);
  }

  // Logs
  const [logFilter, setLogFilter] = useState<LogFilter>("all");
  const [logSearch, setLogSearch] = useState("");
  const [selectedLog, setSelectedLog] = useState<ExecutionLog | null>(null);
  const [expandedSteps, setExpandedSteps] = useState<Set<string>>(new Set());

  const filteredLogs = executionLogs.filter((log) => {
    const matchesStatus = logFilter === "all" || log.status === logFilter;
    const matchesSearch =
      !logSearch || log.workflowName.toLowerCase().includes(logSearch.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const successCount = executionLogs.filter((l) => l.status === "success").length;
  const errorCount = executionLogs.filter((l) => l.status === "error").length;
  const successRate = Math.round((successCount / executionLogs.length) * 100);

  // Rule builder
  const [savedRules, setSavedRules] = useState<SavedRule[]>(initialSavedRules);
  const [showBuilder, setShowBuilder] = useState(false);
  const [builderName, setBuilderName] = useState("");
  const [builderTrigger, setBuilderTrigger] = useState("");
  const [builderConditions, setBuilderConditions] = useState<RuleCondition[]>([
    { id: "cond-1", field: "", operator: "equals", value: "" }
  ]);
  const [builderActions, setBuilderActions] = useState<RuleAction[]>([
    { id: "act-1", type: "", target: "" }
  ]);
  const [isSavingRule, setIsSavingRule] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);

  // Rule test simulation
  type TestStepStatus = "pending" | "running" | "success" | "error";
  interface TestStep {
    label: string;
    detail: string;
    status: TestStepStatus;
    duration?: number;
  }
  const [isTestingRule, setIsTestingRule] = useState(false);
  const [testSteps, setTestSteps] = useState<TestStep[]>([]);
  const [testResult, setTestResult] = useState<"idle" | "running" | "success" | "error">("idle");
  const testTimeoutRefs = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Chat builder state
  const [builderMode, setBuilderMode] = useState<"chat" | "manual">("chat");
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [ruleReady, setRuleReady] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const pendingQuestionsRef = useRef<ChatMsg[]>([]);
  const [customInput, setCustomInput] = useState("");
  const [showFlowVisual, setShowFlowVisual] = useState(false);

  // n8n import viewer
  const [n8nImportedWorkflow, setN8nImportedWorkflow] = useState<N8nWorkflow | null>(null);
  const [showN8nViewer, setShowN8nViewer] = useState(false);
  const [n8nViewerZoom, setN8nViewerZoom] = useState(0.8);
  const [n8nViewerOffset, setN8nViewerOffset] = useState({ x: 0, y: 0 });
  const [n8nPanning, setN8nPanning] = useState(false);
  const n8nPanStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const n8nFileInputRef = useRef<HTMLInputElement>(null);

  function handleN8nFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target?.result as string);
        if (!json.nodes || !json.connections) {
          toast.error("Fichier invalide — ce n'est pas un workflow n8n");
          return;
        }
        setN8nImportedWorkflow(json as N8nWorkflow);
        setShowN8nViewer(true);
        setN8nViewerZoom(0.8);
        setN8nViewerOffset({ x: 0, y: 0 });
        toast.success(`Workflow "${json.name}" importé avec ${json.nodes.length} nœuds`);
      } catch {
        toast.error("Erreur de parsing JSON");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function getN8nBezierPath(fromPos: [number, number], toPos: [number, number]) {
    const nodeW = 160;
    const nodeH = 80;
    const fromX = fromPos[0] + nodeW;
    const fromY = fromPos[1] + nodeH / 2;
    const toX = toPos[0];
    const toY = toPos[1] + nodeH / 2;
    const dx = Math.abs(toX - fromX);
    const cp = Math.max(dx * 0.4, 50);
    return `M ${fromX} ${fromY} C ${fromX + cp} ${fromY}, ${toX - cp} ${toY}, ${toX} ${toY}`;
  }

  // Flow visual editor - selected node (uses ID for conditions/actions)
  type FlowNodeSelection =
    | { type: "trigger" }
    | { type: "condition"; id: string }
    | { type: "action"; id: string };
  const [selectedFlowNode, setSelectedFlowNode] = useState<FlowNodeSelection | null>(null);

  // Flow interactive editor state
  const [deleteConfirmNode, setDeleteConfirmNode] = useState<{ type: "condition" | "action"; id: string } | null>(null);
  const [recentlyAddedNodeId, setRecentlyAddedNodeId] = useState<string | null>(null);
  const [sidePanelWidth, setSidePanelWidth] = useState(380);
  const isResizingPanel = useRef(false);
  const [flowZoom, setFlowZoom] = useState(1);

  // Free-form canvas state (n8n-style)
  const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>({});
  const [canvasOffset, setCanvasOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 });
  const dragNodeRef = useRef<{ id: string; startX: number; startY: number; nodeStartX: number; nodeStartY: number } | null>(null);
  const didDragRef = useRef(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Flow Chat IA state
  const [flowChatOpen, setFlowChatOpen] = useState(false);
  const [flowChatMessages, setFlowChatMessages] = useState<FlowChatMsg[]>([]);
  const [flowChatInput, setFlowChatInput] = useState("");
  const [flowChatThinking, setFlowChatThinking] = useState(false);
  const [flowChatExpanded, setFlowChatExpanded] = useState(false);
  const flowChatScrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll flow chat
  useEffect(() => {
    if (flowChatScrollRef.current) {
      flowChatScrollRef.current.scrollTop = flowChatScrollRef.current.scrollHeight;
    }
  }, [flowChatMessages, flowChatThinking]);

  // Auto-layout: place new nodes on same horizontal line, after the last node
  useEffect(() => {
    const activeConditions = builderConditions.filter(c => c.field && c.value);
    const activeActions = builderActions.filter(a => a.type);
    const hGap = 260;
    const defaultStartX = Math.max(80, (typeof window !== "undefined" ? window.innerWidth * 0.25 : 300));
    const defaultBaseY = typeof window !== "undefined" ? window.innerHeight * 0.35 : 300;
    setNodePositions(prev => {
      const next = { ...prev };
      // Trigger always first
      if (!next["trigger"]) next["trigger"] = { x: defaultStartX, y: defaultBaseY };
      const triggerY = next["trigger"].y;
      // Build ordered list of all node IDs in flow order
      const orderedIds: string[] = ["trigger"];
      activeConditions.forEach(c => orderedIds.push(c.id));
      activeActions.forEach(a => orderedIds.push(a.id));
      // Place any NEW node right after the rightmost existing node, on the trigger's Y line
      orderedIds.forEach((id) => {
        if (id === "trigger") return;
        if (!next[id]) {
          // Find the rightmost x among all already-positioned nodes
          let maxX = next["trigger"].x;
          for (const oid of orderedIds) {
            if (next[oid]) maxX = Math.max(maxX, next[oid].x);
          }
          next[id] = { x: maxX + hGap, y: triggerY };
        }
      });
      return next;
    });
  }, [builderConditions, builderActions, builderTrigger]);

  // Bezier path helper (n8n-style)
  const NODE_W = 180;
  const NODE_H = 140;
  function getBezierPath(fromId: string, toId: string) {
    const from = nodePositions[fromId];
    const to = nodePositions[toId];
    if (!from || !to) return "";
    const fromX = from.x + NODE_W;
    const fromY = from.y + NODE_H / 2;
    const toX = to.x;
    const toY = to.y + NODE_H / 2;
    const dx = Math.abs(toX - fromX);
    const cp = Math.max(dx * 0.4, 60);
    return `M ${fromX} ${fromY} C ${fromX + cp} ${fromY}, ${toX - cp} ${toY}, ${toX} ${toY}`;
  }

  // Canvas mouse handlers for panning & node dragging
  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if (dragNodeRef.current) return;
    if (e.button === 1 || (e.button === 0 && e.target === e.currentTarget)) {
      setIsPanning(true);
      panStartRef.current = { x: e.clientX, y: e.clientY, offsetX: canvasOffset.x, offsetY: canvasOffset.y };
    }
  }, [canvasOffset]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setCanvasOffset({ x: panStartRef.current.offsetX + dx, y: panStartRef.current.offsetY + dy });
    }
    if (dragNodeRef.current) {
      const drag = dragNodeRef.current;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) didDragRef.current = true;
      const scale = flowZoom;
      setNodePositions(prev => ({
        ...prev,
        [drag.id]: {
          x: drag.nodeStartX + dx / scale,
          y: drag.nodeStartY + dy / scale,
        }
      }));
    }
  }, [isPanning, flowZoom]);

  const handleCanvasMouseUp = useCallback(() => {
    setIsPanning(false);
    dragNodeRef.current = null;
  }, []);

  function startNodeDrag(e: React.MouseEvent, nodeId: string) {
    e.stopPropagation();
    const pos = nodePositions[nodeId];
    if (!pos) return;
    didDragRef.current = false;
    dragNodeRef.current = { id: nodeId, startX: e.clientX, startY: e.clientY, nodeStartX: pos.x, nodeStartY: pos.y };
  }

  // Build connections list
  function getFlowConnections() {
    const activeConditions = builderConditions.filter(c => c.field && c.value);
    const activeActions = builderActions.filter(a => a.type);
    const allNodeIds: string[] = [];
    if (builderTrigger) allNodeIds.push("trigger");
    activeConditions.forEach(c => allNodeIds.push(c.id));
    activeActions.forEach(a => allNodeIds.push(a.id));
    const connections: Array<{ from: string; to: string; color: string }> = [];
    for (let i = 0; i < allNodeIds.length - 1; i++) {
      const fromId = allNodeIds[i];
      const toId = allNodeIds[i + 1];
      const isToAction = toId.startsWith("act-");
      connections.push({ from: fromId, to: toId, color: isToAction ? "#22c55e" : "#f59e0b" });
    }
    return connections;
  }

  // Welcome message when chat opens
  useEffect(() => {
    if (flowChatOpen && flowChatMessages.length === 0) {
      setFlowChatMessages([{
        id: "welcome",
        role: "assistant",
        content: "Bonjour ! Je peux créer et modifier votre workflow. Dites-moi ce que vous voulez faire !",
        timestamp: new Date(),
        suggestions: getSmartSuggestions(),
      }]);
    }
  }, [flowChatOpen]);

  // --- Flow Chat NLP Engine ---

  function normalizeText(text: string): string {
    return text.toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/['']/g, "'")
      .trim();
  }

  // Helper: extract condition field + value from text
  function extractConditionParams(n: string) {
    let field = "";
    let operator = "equals";
    let value = "";

    // Match field by label or value
    for (const cf of conditionFields) {
      if (n.includes(normalizeText(cf.label)) || n.includes(cf.value)) {
        field = cf.value;
        break;
      }
    }
    // Keyword fallbacks for field
    if (!field) {
      if (n.match(/(montant|amount|prix|cout)/)) field = "amount";
      else if (n.match(/(source|origine)/)) field = "source";
      else if (n.match(/(categorie|category)/)) field = "category";
      else if (n.match(/(priorite|priority|urgence)/)) field = "priority";
      else if (n.match(/(pays|country)/)) field = "country";
      else if (n.match(/(segment)/)) field = "segment";
    }

    // Operator
    if (n.match(/(superieur|plus grand|plus de|>|greater)/)) operator = "greater";
    else if (n.match(/(inferieur|moins de|moins que|<|less)/)) operator = "less";
    else if (n.match(/(different|pas egal|!=|≠|not_equals)/)) operator = "not_equals";
    else if (n.match(/(contient|contains)/)) operator = "contains";

    // Value from known options
    if (field && conditionValueOptions[field]) {
      for (const v of conditionValueOptions[field]) {
        if (n.includes(normalizeText(v))) { value = v; break; }
      }
    }
    // Also try all value options across all fields if field found but value not
    if (field && !value) {
      for (const [f, vals] of Object.entries(conditionValueOptions)) {
        if (f !== field) continue;
        for (const v of vals) {
          if (n.includes(normalizeText(v))) { value = v; break; }
        }
      }
    }
    // Numeric for amount
    if (field === "amount" && !value) {
      const numMatch = n.match(/(\d[\d\s]*)\s*€?/);
      if (numMatch) {
        const num = numMatch[1].replace(/\s/g, "");
        value = conditionValueOptions.amount.find(v => v.replace(/\s/g, "").replace("€", "") === num) || num + "€";
      }
    }
    return { field, operator, value };
  }

  // Helper: extract action type + target from text
  function extractActionParams(n: string) {
    let actionType = "";
    let target = "";

    if (n.match(/(email|mail)/)) actionType = "send_email";
    else if (n.match(/(slack)/)) actionType = "slack_notify";
    else if (n.match(/(crm)/)) actionType = "add_to_crm";
    else if (n.match(/(segment)/)) actionType = "add_to_segment";
    else if (n.match(/(tache|task)/)) actionType = "create_task";
    else if (n.match(/(statut|status)/)) actionType = "update_status";
    else if (n.match(/(webhook)/)) actionType = "webhook";
    else if (n.match(/(assigner|agent)/)) actionType = "assign_agent";

    if (actionType && actionTargetOptions[actionType]) {
      for (const t of actionTargetOptions[actionType]) {
        if (n.includes(normalizeText(t))) { target = t; break; }
      }
      if (!target) target = actionTargetOptions[actionType][0];
    }
    return { actionType, target };
  }

  // Helper: find trigger from text
  function extractTrigger(n: string): string | null {
    for (const te of triggerEvents) {
      if (n.includes(normalizeText(te.label)) || n.includes(te.value.replace(/_/g, " "))) return te.value;
    }
    if (n.match(/(facture|impaye|retard)/)) return "invoice_overdue";
    if (n.match(/(contact|lead|prospect)/)) return "new_contact";
    if (n.match(/(ticket|support)/)) return "new_ticket";
    if (n.match(/(commande|order)/)) return "new_order";
    if (n.match(/(paiement|payment|recu)/)) return "payment_received";
    if (n.match(/(absence)/)) return "absence_declared";
    if (n.match(/(stock)/)) return "stock_low";
    if (n.match(/(connexion|suspecte|securite|login)/)) return "suspicious_login";
    return null;
  }

  function parseFlowChatIntent(text: string): FlowChatIntent {
    const n = normalizeText(text);
    const isDelete = n.match(/(supprimer|enlever|retirer|delete|remove|supprime)/);
    const isModify = n.match(/(modifier|changer|mettre|remplacer|change|update|modifie)/);

    // --- TEMPLATES ---
    if (n.match(/relance.*facture|facture.*relance/) || n.match(/(creer|créer|generer).*(workflow|flow).*(relance|facture)/)) {
      return { intent: "apply_template", template: "relance_facture" };
    }
    if (n.match(/bienvenue.*client|client.*bienvenue/) || n.match(/(creer|créer|generer).*(workflow|flow).*(bienvenue|client)/)) {
      return { intent: "apply_template", template: "bienvenue_client" };
    }
    if (n.match(/alerte.*stock|stock.*alerte/) || n.match(/(creer|créer|generer).*(workflow|flow).*stock/)) {
      return { intent: "apply_template", template: "alerte_stock" };
    }
    if (n.match(/ticket.*urgent|urgent.*ticket/) || n.match(/(creer|créer|generer).*(workflow|flow).*ticket/)) {
      return { intent: "apply_template", template: "ticket_urgent" };
    }
    if (n.match(/(securite|connexion.*suspecte)/) || n.match(/(creer|créer|generer).*(workflow|flow).*securite/)) {
      return { intent: "apply_template", template: "securite" };
    }

    // --- RESET ---
    if (n.match(/(recommencer|reinitialiser|reset|vider|nettoyer)/) || n.match(/supprimer\s+tout|tout\s+supprimer/)) {
      return { intent: "reset_flow" };
    }

    // --- LIST / SUMMARY ---
    if (n.match(/(resume|résumé|montre|affiche|voir le|liste|show|etat du|status|recapitulatif)/)) {
      return { intent: "list_flow" };
    }

    // --- HELP ---
    if (n.match(/^(aide|help|comment|que peux|que puis|quoi faire|commandes|\?)$/)) {
      return { intent: "help" };
    }

    // --- DELETE (broad matching) ---
    if (isDelete) {
      // "supprimer si le priorite = basse" or "supprimer la condition priorite basse"
      // First check if it mentions a condition field/value
      const condParams = extractConditionParams(n);
      if (condParams.field) {
        // Find matching condition to delete
        const matchValue = condParams.value;
        if (matchValue) {
          // Delete condition matching field + value
          const match = builderConditions.find(c => c.field === condParams.field && normalizeText(c.value) === normalizeText(matchValue));
          if (match) return { intent: "delete_condition", which: match.id };
        }
        // Delete any condition matching field
        return { intent: "delete_condition", which: condParams.field };
      }

      // Check if it mentions an action type
      const actParams = extractActionParams(n);
      if (actParams.actionType) {
        const match = builderActions.find(a => a.type === actParams.actionType);
        if (match) return { intent: "delete_action", which: actParams.actionType };
      }

      // Generic delete
      if (n.match(/(condition|filtre)/)) {
        if (n.match(/(tout|toutes|all)/)) return { intent: "delete_condition", which: "all" };
        return { intent: "delete_condition", which: "last" };
      }
      if (n.match(/(action)/)) {
        if (n.match(/(tout|toutes|all)/)) return { intent: "delete_action", which: "all" };
        return { intent: "delete_action", which: "last" };
      }

      // "supprimer la derniere" — guess from context
      if (n.match(/(derniere|dernier|last)/)) {
        const filledActs = builderActions.filter(a => a.type);
        const filledConds = builderConditions.filter(c => c.field);
        if (filledActs.length > 0) return { intent: "delete_action", which: "last" };
        if (filledConds.length > 0) return { intent: "delete_condition", which: "last" };
      }

      // Fallback: try to match trigger keyword to delete something useful
      if (n.match(/(trigger|declencheur)/)) {
        return { intent: "reset_flow" };
      }
      return { intent: "delete_action", which: "last" };
    }

    // --- MODIFY ---
    if (isModify) {
      const trigger = extractTrigger(n);
      if (trigger || n.match(/(trigger|declencheur)/)) {
        if (trigger) return { intent: "modify_trigger", trigger };
        // Just open trigger panel
        return { intent: "modify_condition", condId: "__trigger__" };
      }
      // Modify condition → find the matching condition and open side panel
      const condParams = extractConditionParams(n);
      if (condParams.field || n.match(/(condition|filtre)/)) {
        if (condParams.field) {
          const match = builderConditions.find(c => c.field === condParams.field);
          if (match) {
            // If new value specified, update it directly
            if (condParams.value && condParams.value !== match.value) {
              setBuilderConditions(prev => prev.map(c => c.id === match.id ? { ...c, value: condParams.value, operator: condParams.operator } : c));
              const fLabel = conditionFields.find(f => f.value === match.field)?.label ?? match.field;
              return { intent: "modify_condition", condId: match.id, field: match.field, value: condParams.value };
            }
            return { intent: "modify_condition", condId: match.id };
          }
        }
        // No specific field found — show list of existing conditions to modify
        const filledConds = builderConditions.filter(c => c.field && c.value);
        if (filledConds.length > 0) {
          return { intent: "modify_condition", condId: filledConds[0].id };
        }
      }
      // Modify action → find the matching action and open side panel
      const actParams = extractActionParams(n);
      if (actParams.actionType || n.match(/(action)/)) {
        if (actParams.actionType) {
          const match = builderActions.find(a => a.type === actParams.actionType);
          if (match) {
            // If new target specified, update it
            if (actParams.target && actParams.target !== match.target) {
              setBuilderActions(prev => prev.map(a => a.id === match.id ? { ...a, target: actParams.target } : a));
              return { intent: "modify_action", actId: match.id, target: actParams.target };
            }
            return { intent: "modify_action", actId: match.id };
          }
        }
        // No specific action found — open the first one
        const filledActs = builderActions.filter(a => a.type);
        if (filledActs.length > 0) {
          return { intent: "modify_action", actId: filledActs[0].id };
        }
      }
    }

    // --- TRIGGER (add/set) ---
    if (n.match(/(trigger|declencheur|quand |lorsque |declencher)/)) {
      const trigger = extractTrigger(n);
      if (trigger) return { intent: isModify ? "modify_trigger" : "add_trigger", trigger };
      return { intent: "help" };
    }

    // --- CONDITION ---
    if (n.match(/(condition|filtre|si le|si la|si l)/)) {
      const { field, operator, value } = extractConditionParams(n);
      if (field) return { intent: "add_condition", field, operator, value };
      return { intent: "pick_condition" };
    }

    // --- ACTION ---
    if (n.match(/(action|envoyer|notifier|ajouter au|creer une tache|assigner|webhook|mettre a jour)/)) {
      const { actionType, target } = extractActionParams(n);
      if (actionType) return { intent: "add_action", actionType, target };
      return { intent: "pick_action" };
    }

    // --- FALLBACK: detect keywords without explicit intent verbs ---
    const trigger = extractTrigger(n);
    if (trigger) return { intent: "add_trigger", trigger };

    const { actionType } = extractActionParams(n);
    if (actionType) {
      const { target } = extractActionParams(n);
      return { intent: "add_action", actionType, target };
    }

    const condFallback = extractConditionParams(n);
    if (condFallback.field && condFallback.value) {
      return { intent: "add_condition", field: condFallback.field, operator: condFallback.operator, value: condFallback.value };
    }

    return { intent: "unknown" };
  }

  function executeFlowChatAction(parsed: FlowChatIntent): string {
    switch (parsed.intent) {
      case "add_trigger": {
        setBuilderTrigger(parsed.trigger);
        const label = triggerEvents.find(t => t.value === parsed.trigger)?.label ?? parsed.trigger;
        return `Le déclencheur a été défini : **${label}**`;
      }
      case "modify_trigger": {
        setBuilderTrigger(parsed.trigger);
        setSelectedFlowNode({ type: "trigger" });
        const label = triggerEvents.find(t => t.value === parsed.trigger)?.label ?? parsed.trigger;
        return `Déclencheur modifié : **${label}**`;
      }
      case "modify_condition": {
        if (parsed.condId === "__trigger__") {
          setSelectedFlowNode({ type: "trigger" });
          return "Le panneau du déclencheur est ouvert. Choisissez un nouveau déclencheur.";
        }
        const cond = builderConditions.find(c => c.id === parsed.condId);
        if (!cond) return "Condition non trouvée.";
        setSelectedFlowNode({ type: "condition", id: parsed.condId });
        const fLabel = conditionFields.find(f => f.value === cond.field)?.label ?? cond.field;
        if (parsed.value) {
          return `Condition **${fLabel}** modifiée → **${parsed.value}**`;
        }
        return `Condition **${fLabel}** ouverte pour modification. Changez les valeurs dans le panneau à droite.`;
      }
      case "modify_action": {
        const act = builderActions.find(a => a.id === parsed.actId);
        if (!act) return "Action non trouvée.";
        setSelectedFlowNode({ type: "action", id: parsed.actId });
        const aLabel = actionTypes.find(a => a.value === act.type)?.label ?? act.type;
        if (parsed.target) {
          return `Action **${aLabel}** modifiée → cible : **${parsed.target}**`;
        }
        return `Action **${aLabel}** ouverte pour modification. Changez les valeurs dans le panneau à droite.`;
      }
      case "add_condition": {
        const newId = `cond-${Date.now()}`;
        // Auto-fill default value if missing so the node appears on canvas
        let finalValue = parsed.value;
        if (!finalValue && parsed.field && conditionValueOptions[parsed.field]) {
          finalValue = conditionValueOptions[parsed.field][0];
        }
        setBuilderConditions(prev => [...prev, { id: newId, field: parsed.field, operator: parsed.operator, value: finalValue }]);
        setRecentlyAddedNodeId(newId);
        setTimeout(() => setSelectedFlowNode({ type: "condition", id: newId }), 150);
        const fieldLabel = conditionFields.find(f => f.value === parsed.field)?.label ?? parsed.field;
        const opLabel = conditionOperators.find(o => o.value === parsed.operator)?.label ?? parsed.operator;
        if (parsed.field && parsed.value) {
          return `Condition ajoutée : **${fieldLabel} ${opLabel} ${parsed.value}**`;
        } else if (parsed.field) {
          return `Condition ajoutée : **${fieldLabel} ${opLabel} ${finalValue}**\nVous pouvez modifier la valeur dans le panneau à droite.`;
        }
        return `Nouvelle condition ajoutée. Cliquez dessus dans le canvas pour la configurer.`;
      }
      case "add_action": {
        const newId = `act-${Date.now()}`;
        setBuilderActions(prev => [...prev, { id: newId, type: parsed.actionType, target: parsed.target }]);
        setRecentlyAddedNodeId(newId);
        const typeLabel = actionTypes.find(a => a.value === parsed.actionType)?.label ?? parsed.actionType;
        if (parsed.actionType && parsed.target) {
          return `Action ajoutée : **${typeLabel}** → ${parsed.target}`;
        } else if (parsed.actionType) {
          return `Action ajoutée : **${typeLabel}**. Cliquez dessus pour définir la cible.`;
        }
        return `Nouvelle action ajoutée. Cliquez dessus dans le canvas pour la configurer.`;
      }
      case "delete_condition": {
        if (parsed.which === "all") {
          setBuilderConditions([{ id: "cond-1", field: "", operator: "equals", value: "" }]);
          setSelectedFlowNode(null);
          return "Toutes les conditions ont été supprimées.";
        }
        if (parsed.which === "last") {
          const filled = builderConditions.filter(c => c.field);
          if (filled.length === 0) return "Aucune condition à supprimer.";
          const last = filled[filled.length - 1];
          const fLabel = conditionFields.find(f => f.value === last.field)?.label ?? last.field;
          removeCondition(last.id);
          if (selectedFlowNode?.type === "condition" && "id" in selectedFlowNode && selectedFlowNode.id === last.id) setSelectedFlowNode(null);
          return `Condition supprimée : **${fLabel}${last.value ? ` = ${last.value}` : ""}**`;
        }
        // Delete by ID (exact match)
        const byId = builderConditions.find(c => c.id === parsed.which);
        if (byId) {
          const fLabel = conditionFields.find(f => f.value === byId.field)?.label ?? byId.field;
          removeCondition(byId.id);
          if (selectedFlowNode?.type === "condition" && "id" in selectedFlowNode && selectedFlowNode.id === byId.id) setSelectedFlowNode(null);
          return `Condition supprimée : **${fLabel}${byId.value ? ` = ${byId.value}` : ""}**`;
        }
        // Delete by field name (first match)
        const byField = builderConditions.find(c => c.field === parsed.which);
        if (byField) {
          const fLabel = conditionFields.find(f => f.value === parsed.which)?.label ?? parsed.which;
          removeCondition(byField.id);
          if (selectedFlowNode?.type === "condition" && "id" in selectedFlowNode && selectedFlowNode.id === byField.id) setSelectedFlowNode(null);
          return `Condition supprimée : **${fLabel}${byField.value ? ` = ${byField.value}` : ""}**`;
        }
        return "Je n'ai pas trouvé cette condition.";
      }
      case "delete_action": {
        if (parsed.which === "all") {
          setBuilderActions([{ id: "act-1", type: "", target: "" }]);
          return "Toutes les actions ont été supprimées.";
        }
        if (parsed.which === "last") {
          const filled = builderActions.filter(a => a.type);
          if (filled.length === 0) return "Il n'y a aucune action à supprimer.";
          const lastId = filled[filled.length - 1].id;
          removeAction(lastId);
          return "La dernière action a été supprimée.";
        }
        const toDelete = builderActions.find(a => a.type === parsed.which);
        if (toDelete) {
          removeAction(toDelete.id);
          const typeLabel = actionTypes.find(a => a.value === parsed.which)?.label ?? parsed.which;
          return `L'action **${typeLabel}** a été supprimée.`;
        }
        return "Je n'ai pas trouvé cette action.";
      }
      case "list_flow": {
        const trigLabel = triggerEvents.find(t => t.value === builderTrigger)?.label;
        const filledConds = builderConditions.filter(c => c.field);
        const filledActs = builderActions.filter(a => a.type);

        let summary = "**Résumé du workflow :**\n\n";
        summary += trigLabel ? `🔵 Déclencheur : ${trigLabel}\n\n` : "🔵 Déclencheur : _Non défini_\n\n";

        if (filledConds.length > 0) {
          summary += "🟡 Conditions :\n";
          filledConds.forEach(c => {
            const fLabel = conditionFields.find(f => f.value === c.field)?.label ?? c.field;
            const oLabel = conditionOperators.find(o => o.value === c.operator)?.label ?? c.operator;
            summary += `  • ${fLabel} ${oLabel} ${c.value || "_non défini_"}\n`;
          });
          summary += "\n";
        } else {
          summary += "🟡 Conditions : _Aucune_\n\n";
        }

        if (filledActs.length > 0) {
          summary += "🟢 Actions :\n";
          filledActs.forEach(a => {
            const aLabel = actionTypes.find(at => at.value === a.type)?.label ?? a.type;
            summary += `  • ${aLabel}${a.target ? ` → ${a.target}` : ""}\n`;
          });
        } else {
          summary += "🟢 Actions : _Aucune_";
        }

        return summary;
      }
      case "reset_flow": {
        setBuilderTrigger("");
        setBuilderConditions([{ id: "cond-1", field: "", operator: "equals", value: "" }]);
        setBuilderActions([{ id: "act-1", type: "", target: "" }]);
        setSelectedFlowNode(null);
        return "Le workflow a été réinitialisé. Vous pouvez recommencer !";
      }
      case "apply_template": {
        const tpl = flowChatTemplates[parsed.template];
        if (!tpl) return "Template non trouvé.";
        setBuilderTrigger(tpl.trigger);
        setBuilderName(tpl.name);
        const newConds = tpl.conditions.map((c, i) => ({ id: `cond-tpl-${Date.now()}-${i}`, ...c }));
        const newActs = tpl.actions.map((a, i) => ({ id: `act-tpl-${Date.now()}-${i}`, ...a }));
        setBuilderConditions(newConds);
        setBuilderActions(newActs);
        setSelectedFlowNode(null);
        const trigLabel = triggerEvents.find(t => t.value === tpl.trigger)?.label ?? tpl.trigger;
        return `Le workflow **"${tpl.name}"** a été appliqué !\n\n🔵 Déclencheur : ${trigLabel}\n🟡 ${tpl.conditions.length} condition(s)\n🟢 ${tpl.actions.length} action(s)\n\nVous pouvez modifier chaque nœud en cliquant dessus.`;
      }
      case "help": {
        return `Voici ce que vous pouvez me dire :\n\n• **Quand** une facture est en retard\n• **Condition** montant > 1000€\n• **Envoyer** un email au client\n• **Supprimer** la condition priorité\n• **Résumé** du workflow\n• **Recommencer** pour tout effacer`;
      }
      case "pick_action":
        return "Quel type d'action voulez-vous ?";
      case "pick_condition":
        return "Sur quoi voulez-vous filtrer ?";
      case "unknown":
        return "Je n'ai pas compris. Cliquez sur une suggestion ou essayez :\n• \"Envoyer un email au client\"\n• \"Condition priorité = Urgente\"\n• \"Supprimer dernière action\"";
    }
  }

  function getSmartSuggestions(): string[] {
    const hasTrigger = !!builderTrigger;
    const filledConds = builderConditions.filter(c => c.field && c.value);
    const filledActs = builderActions.filter(a => a.type);
    const suggestions: string[] = [];

    if (!hasTrigger && filledConds.length === 0 && filledActs.length === 0) {
      // Empty workflow — suggest templates or starting
      return [
        "Workflow relance facture",
        "Workflow bienvenue client",
        "Workflow ticket urgent",
        "Aide",
      ];
    }

    if (!hasTrigger) {
      suggestions.push("Quand une facture est en retard");
      suggestions.push("Quand un nouveau contact arrive");
    }

    if (filledConds.length === 0) {
      suggestions.push("Condition sur le montant");
      suggestions.push("Condition sur la priorité");
    }

    if (filledActs.length === 0) {
      suggestions.push("Envoyer un email au client");
      suggestions.push("Notifier sur Slack");
    }

    // If workflow has content, offer management actions
    if (filledConds.length > 0 || filledActs.length > 0) {
      if (filledActs.length === 0) {
        suggestions.push("Envoyer un email au client");
      }
      if (filledConds.length > 0) {
        const lastCond = filledConds[filledConds.length - 1];
        const fLabel = conditionFields.find(f => f.value === lastCond.field)?.label ?? lastCond.field;
        suggestions.push(`Supprimer condition ${fLabel}`);
      }
      if (filledActs.length > 0) {
        suggestions.push("Supprimer dernière action");
      }
      suggestions.push("Résumé du workflow");
    }

    // Always cap at 4
    return suggestions.slice(0, 4);
  }

  function handleFlowChatSubmit(text?: string) {
    const msg = (text ?? flowChatInput).trim();
    if (!msg) return;

    // Add user message
    const userMsg: FlowChatMsg = {
      id: `fchat-${Date.now()}`,
      role: "user",
      content: msg,
      timestamp: new Date(),
    };
    setFlowChatMessages(prev => [...prev, userMsg]);
    setFlowChatInput("");
    setFlowChatThinking(true);

    // Simulate AI thinking delay
    setTimeout(() => {
      const parsed = parseFlowChatIntent(msg);
      const response = executeFlowChatAction(parsed);

      // Context-specific suggestions based on intent
      let suggestions: string[];
      if (parsed.intent === "pick_action") {
        suggestions = actionTypes.slice(0, 4).map(a => a.label);
      } else if (parsed.intent === "pick_condition") {
        suggestions = conditionFields.map(f => `Condition sur ${f.label}`);
      } else if (parsed.intent === "add_condition" && parsed.field && !parsed.value && conditionValueOptions[parsed.field]) {
        suggestions = conditionValueOptions[parsed.field].slice(0, 4).map(v => {
          const fieldLabel = conditionFields.find(f => f.value === parsed.field)?.label ?? parsed.field;
          return `Condition ${fieldLabel} = ${v}`;
        });
      } else if (parsed.intent === "modify_condition" && parsed.condId !== "__trigger__") {
        const cond = builderConditions.find(c => c.id === parsed.condId);
        if (cond && cond.field && conditionValueOptions[cond.field]) {
          const fLabel = conditionFields.find(f => f.value === cond.field)?.label ?? cond.field;
          suggestions = conditionValueOptions[cond.field].filter(v => v !== cond.value).slice(0, 3).map(v => `Modifier condition ${fLabel} = ${v}`);
          suggestions.push("Supprimer cette condition");
        } else {
          suggestions = getSmartSuggestions();
        }
      } else if (parsed.intent === "modify_action") {
        const act = builderActions.find(a => a.id === parsed.actId);
        if (act && act.type && actionTargetOptions[act.type]) {
          const aLabel = actionTypes.find(a => a.value === act.type)?.label ?? act.type;
          suggestions = actionTargetOptions[act.type].filter(t => t !== act.target).slice(0, 3).map(t => `Modifier ${aLabel} → ${t}`);
          suggestions.push("Supprimer cette action");
        } else {
          suggestions = getSmartSuggestions();
        }
      } else if (parsed.intent === "modify_trigger") {
        suggestions = triggerEvents.filter(t => t.value !== builderTrigger).slice(0, 4).map(t => `Changer trigger ${t.label}`);
      } else {
        suggestions = getSmartSuggestions();
      }

      const assistantMsg: FlowChatMsg = {
        id: `fchat-${Date.now() + 1}`,
        role: "assistant",
        content: response,
        timestamp: new Date(),
        suggestions,
      };
      setFlowChatMessages(prev => [...prev, assistantMsg]);
      setFlowChatThinking(false);
    }, 400 + Math.random() * 600);
  }

  // ===== SIMULATION MODE =====
  type SimNodeStatus = "idle" | "running" | "success" | "fail";
  interface SimLogEntry {
    id: string;
    nodeType: "trigger" | "condition" | "action";
    label: string;
    status: "success" | "fail" | "skipped";
    detail: string;
    timestamp: number;
    duration: string;
    input?: string;
    output?: string;
    errorMessage?: string;
  }

  const [isSimulating, setIsSimulating] = useState(false);
  const [simCurrentNode, setSimCurrentNode] = useState<string | null>(null); // "trigger" | cond-id | act-id
  const [simNodeStatuses, setSimNodeStatuses] = useState<Record<string, SimNodeStatus>>({});
  const [simLog, setSimLog] = useState<SimLogEntry[]>([]);
  const [simLogOpen, setSimLogOpen] = useState(false);
  const [simDone, setSimDone] = useState(false);
  const [expandedSimSteps, setExpandedSimSteps] = useState<Set<string>>(new Set());
  const [simPanelHeight, setSimPanelHeight] = useState(280);
  const simPanelResizing = useRef(false);
  const simPanelStartY = useRef(0);
  const simPanelStartH = useRef(0);
  const simTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Generate random test data for simulation
  function generateSimTestData() {
    const testData: Record<string, string> = {};
    // For each condition, generate a random test value
    const filledConds = builderConditions.filter(c => c.field && c.value);
    filledConds.forEach(c => {
      if (c.field === "amount") {
        // 70% chance to pass the condition
        const pass = Math.random() < 0.7;
        const condVal = parseInt(c.value.replace(/\s/g, "").replace("€", "")) || 1000;
        if (c.operator === "greater") {
          testData[c.id] = pass ? `${condVal + Math.floor(Math.random() * 5000)}€` : `${Math.floor(condVal * 0.5)}€`;
        } else if (c.operator === "less") {
          testData[c.id] = pass ? `${Math.floor(condVal * 0.5)}€` : `${condVal + 1000}€`;
        } else {
          testData[c.id] = pass ? c.value : "500€";
        }
      } else if (conditionValueOptions[c.field]) {
        const pass = Math.random() < 0.75;
        if (pass) {
          testData[c.id] = c.value;
        } else {
          const opts = conditionValueOptions[c.field].filter(v => v !== c.value);
          testData[c.id] = opts[Math.floor(Math.random() * opts.length)] ?? c.value;
        }
      }
    });
    return testData;
  }

  function evaluateCondition(c: { id: string; field: string; operator: string; value: string }, testVal: string): boolean {
    const cVal = c.value.replace(/\s/g, "").replace("€", "");
    const tVal = testVal.replace(/\s/g, "").replace("€", "");

    switch (c.operator) {
      case "equals": return tVal === cVal;
      case "not_equals": return tVal !== cVal;
      case "greater": return parseFloat(tVal) > parseFloat(cVal);
      case "less": return parseFloat(tVal) < parseFloat(cVal);
      case "contains": return tVal.toLowerCase().includes(cVal.toLowerCase());
      default: return tVal === cVal;
    }
  }

  function generateSimIO(node: { id: string; type: "trigger" | "condition" | "action"; label: string; condRef?: { id: string; field: string; operator: string; value: string } }, testData: Record<string, string>, passed: boolean) {
    const randomMs = () => `${Math.floor(Math.random() * 900 + 10)}ms`;
    if (node.type === "trigger") {
      const trigData: Record<string, string> = { event: node.label, timestamp: new Date().toISOString() };
      return {
        duration: `${Math.floor(Math.random() * 20 + 5)}ms`,
        input: JSON.stringify(trigData, null, 2),
        output: JSON.stringify({ received: true, fields: Math.floor(Math.random() * 5 + 2) }, null, 2),
      };
    }
    if (node.type === "condition" && node.condRef) {
      const testVal = testData[node.condRef.id] ?? node.condRef.value;
      return {
        duration: `${Math.floor(Math.random() * 8 + 1)}ms`,
        input: JSON.stringify({ field: node.condRef.field, operator: node.condRef.operator, expected: node.condRef.value, actual: testVal }, null, 2),
        output: JSON.stringify({ result: passed, evaluated: `${testVal} ${node.condRef.operator} ${node.condRef.value}` }, null, 2),
      };
    }
    // action
    if (passed) {
      return {
        duration: randomMs(),
        input: JSON.stringify({ action: node.label, auto: true }, null, 2),
        output: JSON.stringify({ executed: true, response_code: 200 }, null, 2),
      };
    }
    return { duration: "—" };
  }

  function startSimulation() {
    if (isSimulating) return;
    if (!builderTrigger) {
      toast.error("Ajoutez un déclencheur avant de simuler");
      return;
    }

    // Reset
    simTimeoutsRef.current.forEach(clearTimeout);
    simTimeoutsRef.current = [];
    setSimNodeStatuses({});
    setSimLog([]);
    setSimDone(false);
    setIsSimulating(true);
    setSimLogOpen(true);
    setSelectedFlowNode(null);
    setExpandedSimSteps(new Set());

    const testData = generateSimTestData();
    const filledConds = builderConditions.filter(c => c.field && c.value);
    const filledActs = builderActions.filter(a => a.type);
    const allNodes: { id: string; type: "trigger" | "condition" | "action"; label: string; detail: string; condRef?: typeof filledConds[0] }[] = [];

    // Build node sequence
    const trigLabel = triggerEvents.find(t => t.value === builderTrigger)?.label ?? builderTrigger;
    allNodes.push({ id: "trigger", type: "trigger", label: trigLabel, detail: "Événement déclenché" });

    filledConds.forEach(c => {
      const fLabel = conditionFields.find(f => f.value === c.field)?.label ?? c.field;
      const opLabel = conditionOperators.find(o => o.value === c.operator)?.label ?? c.operator;
      const testVal = testData[c.id] ?? c.value;
      allNodes.push({
        id: c.id,
        type: "condition",
        label: `${fLabel} ${opLabel} ${c.value}`,
        detail: `Valeur testée : ${testVal}`,
        condRef: c,
      });
    });

    filledActs.forEach(a => {
      const aLabel = actionTypes.find(t => t.value === a.type)?.label ?? a.type;
      allNodes.push({
        id: a.id,
        type: "action",
        label: `${aLabel}${a.target ? ` → ${a.target}` : ""}`,
        detail: "Exécution de l'action",
      });
    });

    // Animate through nodes sequentially
    let delay = 500;
    let hasFailed = false;

    allNodes.forEach((node, idx) => {
      // Set "running"
      const t1 = setTimeout(() => {
        setSimCurrentNode(node.id);
        setSimNodeStatuses(prev => ({ ...prev, [node.id]: "running" }));
      }, delay);
      simTimeoutsRef.current.push(t1);

      delay += 1200;

      // Set result
      const t2 = setTimeout(() => {
        let passed = true;
        let detail = node.detail;
        let isSkipped = false;

        if (node.type === "condition" && node.condRef) {
          const testVal = testData[node.condRef.id] ?? node.condRef.value;
          passed = evaluateCondition(node.condRef, testVal);
          detail = passed
            ? `✓ Valeur ${testVal} respecte la condition`
            : `✗ Valeur ${testVal} ne respecte pas la condition`;
        }

        if (hasFailed && node.type !== "trigger") {
          passed = false;
          isSkipped = true;
          detail = "Ignoré — condition précédente échouée";
        }

        if (!passed && node.type === "condition") {
          hasFailed = true;
        }

        const status = isSkipped ? "skipped" as const : passed ? "success" as const : "fail" as const;
        setSimNodeStatuses(prev => ({ ...prev, [node.id]: passed ? "success" : "fail" }));

        const io = generateSimIO(node, testData, passed);
        setSimLog(prev => [...prev, {
          id: `log-${Date.now()}-${idx}`,
          nodeType: node.type,
          label: node.label,
          status,
          detail,
          timestamp: Date.now(),
          duration: io.duration,
          input: io.input,
          output: io.output,
          errorMessage: (!passed && !isSkipped && node.type === "action") ? "L'action a échoué suite à une condition non remplie" : undefined,
        }]);

        if (idx === allNodes.length - 1) {
          setSimCurrentNode(null);
          setSimDone(true);
          setIsSimulating(false);
        }
      }, delay);
      simTimeoutsRef.current.push(t2);

      delay += 600;
    });
  }

  function stopSimulation() {
    simTimeoutsRef.current.forEach(clearTimeout);
    simTimeoutsRef.current = [];
    setIsSimulating(false);
    setSimCurrentNode(null);
    setSimNodeStatuses({});
    setSimDone(false);
  }

  // Clear recently added animation
  useEffect(() => {
    if (recentlyAddedNodeId) {
      const timer = setTimeout(() => setRecentlyAddedNodeId(null), 800);
      return () => clearTimeout(timer);
    }
  }, [recentlyAddedNodeId]);

  // Side panel resize
  const handlePanelResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isResizingPanel.current = true;
    const startX = e.clientX;
    const startWidth = sidePanelWidth;

    const onMouseMove = (ev: MouseEvent) => {
      if (!isResizingPanel.current) return;
      const delta = startX - ev.clientX;
      const newWidth = Math.min(700, Math.max(300, startWidth + delta));
      setSidePanelWidth(newWidth);
    };

    const onMouseUp = () => {
      isResizingPanel.current = false;
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  }, [sidePanelWidth]);

  function resetBuilder() {
    setBuilderName("");
    setBuilderTrigger("");
    setBuilderConditions([{ id: "cond-1", field: "", operator: "equals", value: "" }]);
    setBuilderActions([{ id: "act-1", type: "", target: "" }]);
    setEditingRuleId(null);
    resetTest();
    setBuilderMode("chat");
    setChatMessages([]);
    setChatInput("");
    setIsAiThinking(false);
    setRuleReady(false);
    pendingQuestionsRef.current = [];
    setCustomInput("");
    setShowBuilder(false);
  }

  function handleTestRule() {
    if (!builderTrigger) {
      toast.error("Veuillez choisir un déclencheur avant de tester");
      return;
    }

    // Clear previous test
    testTimeoutRefs.current.forEach(clearTimeout);
    testTimeoutRefs.current = [];

    const triggerLabel = triggerEvents.find((t) => t.value === builderTrigger)?.label ?? builderTrigger;
    const filledConditions = builderConditions.filter((c) => c.field && c.value);
    const filledActions = builderActions.filter((a) => a.type);

    // Build steps dynamically from the rule config
    const steps: TestStep[] = [
      {
        label: "Déclencheur détecté",
        detail: `Événement "${triggerLabel}" simulé avec données fictives`,
        status: "pending" as TestStepStatus,
      },
    ];

    if (filledConditions.length > 0) {
      filledConditions.forEach((c) => {
        const fieldLabel = conditionFields.find((f) => f.value === c.field)?.label ?? c.field;
        const opLabel = conditionOperators.find((o) => o.value === c.operator)?.label ?? c.operator;
        steps.push({
          label: `Condition : ${fieldLabel} ${opLabel} ${c.value}`,
          detail: `Valeur reçue : "${c.value}" → condition remplie`,
          status: "pending" as TestStepStatus,
        });
      });
    }

    filledActions.forEach((a) => {
      const actionLabel = actionTypes.find((t) => t.value === a.type)?.label ?? a.type;
      steps.push({
        label: `Action : ${actionLabel}${a.target ? ` → ${a.target}` : ""}`,
        detail: `Exécution simulée avec succès (mock)`,
        status: "pending" as TestStepStatus,
      });
    });

    steps.push({
      label: "Résultat final",
      detail: "Tous les steps ont été exécutés avec succès",
      status: "pending" as TestStepStatus,
    });

    setTestSteps(steps);
    setTestResult("running");
    setIsTestingRule(true);

    // Animate steps one by one
    steps.forEach((_, idx) => {
      // Set to running
      const runTimeout = setTimeout(() => {
        setTestSteps((prev) =>
          prev.map((s, i) => (i === idx ? { ...s, status: "running" as TestStepStatus } : s))
        );
      }, idx * 900);
      testTimeoutRefs.current.push(runTimeout);

      // Set to success
      const successTimeout = setTimeout(() => {
        const duration = Math.floor(Math.random() * 200) + 50;
        setTestSteps((prev) =>
          prev.map((s, i) => (i === idx ? { ...s, status: "success" as TestStepStatus, duration } : s))
        );
        // If last step, mark test as complete
        if (idx === steps.length - 1) {
          setTestResult("success");
        }
      }, idx * 900 + 700);
      testTimeoutRefs.current.push(successTimeout);
    });
  }

  function resetTest() {
    testTimeoutRefs.current.forEach(clearTimeout);
    testTimeoutRefs.current = [];
    setIsTestingRule(false);
    setTestSteps([]);
    setTestResult("idle");
  }

  // --- Chat builder logic ---

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatScrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isAiThinking]);

  // Initialize chat when dialog opens
  useEffect(() => {
    if (showBuilder && builderMode === "chat" && chatMessages.length === 0 && !editingRuleId) {
      setChatMessages([{
        id: "welcome",
        role: "assistant",
        content: "Décrivez l'automatisation que vous souhaitez créer, et je m'occupe du reste !",
        type: "suggestions",
        suggestions: builderPromptSuggestions,
      }]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showBuilder, builderMode]);

  function analyzeUserPrompt(text: string) {
    const lower = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    // Detect trigger
    let trigger = "";
    const triggerMap: [string, string[]][] = [
      ["new_contact", ["contact", "lead", "prospect", "inscription", "client arrive", "nouveau client"]],
      ["invoice_overdue", ["facture", "impaye", "retard", "relance", "echeance"]],
      ["new_ticket", ["ticket", "support", "reclamation", "incident"]],
      ["new_order", ["commande", "achat", "order", "vente"]],
      ["payment_received", ["paiement", "payment", "paye", "regle", "encaissement", "recu"]],
      ["absence_declared", ["absence", "conge", "maladie"]],
      ["stock_low", ["stock", "inventaire", "rupture", "seuil"]],
      ["suspicious_login", ["connexion suspecte", "login suspect", "securite", "intrusion"]],
    ];
    for (const [val, keywords] of triggerMap) {
      if (keywords.some(k => lower.includes(k))) { trigger = val; break; }
    }

    // Detect conditions
    const conditions: { field: string; operator: string; value: string }[] = [];
    if (lower.includes("site web") || lower.includes("website")) {
      conditions.push({ field: "source", operator: "equals", value: "Site web" });
    } else if (lower.includes(" api")) {
      conditions.push({ field: "source", operator: "equals", value: "API" });
    } else if (lower.includes("formulaire")) {
      conditions.push({ field: "source", operator: "equals", value: "Formulaire" });
    }
    if (lower.match(/10\s*000|10000/) && lower.includes("€")) {
      conditions.push({ field: "amount", operator: "greater", value: "10 000€" });
    } else if (lower.match(/5\s*000|5000/) && lower.includes("€")) {
      conditions.push({ field: "amount", operator: "greater", value: "5 000€" });
    } else if (lower.match(/1\s*000|1000/) && lower.includes("€")) {
      conditions.push({ field: "amount", operator: "greater", value: "1 000€" });
    } else if (lower.includes("500") && lower.includes("€")) {
      conditions.push({ field: "amount", operator: "greater", value: "500€" });
    }
    if (lower.includes("urgent")) {
      conditions.push({ field: "priority", operator: "equals", value: "Urgente" });
    } else if (lower.includes("haute priorite") || lower.includes("priorite haute")) {
      conditions.push({ field: "priority", operator: "equals", value: "Haute" });
    }
    if (lower.includes("vip")) {
      conditions.push({ field: "segment", operator: "equals", value: "VIP" });
    } else if (lower.includes("prospect")) {
      conditions.push({ field: "segment", operator: "equals", value: "Prospects" });
    }

    // Detect actions
    const actions: { type: string; target: string }[] = [];
    if (lower.includes("email") || lower.includes("mail") || (lower.includes("envoyer") && !lower.includes("slack"))) {
      let target = "Client";
      if (lower.includes("manager")) target = "Manager";
      else if (lower.includes("equipe commerciale") || lower.includes("commercial")) target = "Équipe commerciale";
      else if (lower.includes("equipe support")) target = "Équipe support";
      else if (lower.includes(" rh")) target = "RH";
      actions.push({ type: "send_email", target });
    }
    if (lower.includes("slack") || lower.includes("notif")) {
      let target = "#general";
      if (lower.includes("commercial")) target = "#commercial";
      else if (lower.includes("support")) target = "#support";
      else if (lower.includes("alert") || lower.includes("securite")) target = "#alerts";
      else if (lower.includes(" rh")) target = "#rh";
      actions.push({ type: "slack_notify", target });
    }
    if (lower.includes("crm") || lower.includes("hubspot") || lower.includes("salesforce") || lower.includes("pipedrive")) {
      const target = lower.includes("salesforce") ? "Salesforce" : lower.includes("pipedrive") ? "Pipedrive" : "HubSpot";
      actions.push({ type: "add_to_crm", target });
    }
    if (lower.includes("ajouter au segment") || (lower.includes("segment") && !lower.includes("crm"))) {
      actions.push({ type: "add_to_segment", target: "Prospects" });
    }
    if (lower.includes("tache") || lower.includes("task") || lower.includes("creer une tache")) {
      actions.push({ type: "create_task", target: "Support" });
    }
    if (lower.includes("assigner") || lower.includes("agent specialise")) {
      actions.push({ type: "assign_agent", target: "Agent spécialisé" });
    }
    if (lower.includes("statut") || lower.includes("mettre a jour")) {
      actions.push({ type: "update_status", target: "En cours" });
    }
    if (lower.includes("webhook")) {
      actions.push({ type: "webhook", target: "" });
    }

    return { trigger, conditions, actions };
  }

  function handlePromptSubmit(text: string) {
    if (!text.trim()) return;
    const content = text.trim();
    setChatInput("");
    setChatMessages(prev => [...prev, { id: `u-${Date.now()}`, role: "user", content, type: "text" }]);
    setIsAiThinking(true);

    setTimeout(() => {
      const analysis = analyzeUserPrompt(content);

      // Apply detected elements
      if (analysis.trigger) setBuilderTrigger(analysis.trigger);
      if (analysis.conditions.length > 0) {
        setBuilderConditions(analysis.conditions.map((c, i) => ({ id: `cond-${i}`, field: c.field, operator: c.operator, value: c.value })));
      }
      if (analysis.actions.length > 0) {
        setBuilderActions(analysis.actions.map((a, i) => ({ id: `act-${i}`, type: a.type, target: a.target })));
      }

      // Auto-generate name
      const tLabel = triggerEvents.find(t => t.value === analysis.trigger)?.label || "";
      const aLabels = analysis.actions.map(a => actionTypes.find(t => t.value === a.type)?.label || "").filter(Boolean);
      setBuilderName(tLabel && aLabels.length ? `${tLabel} → ${aLabels.join(" + ")}` : tLabel || content.slice(0, 50));

      const newMsgs: ChatMsg[] = [];

      // Build summary of what was detected
      const detected: string[] = [];
      if (analysis.trigger) detected.push(`**Déclencheur** : ${triggerEvents.find(t => t.value === analysis.trigger)?.label}`);
      if (analysis.conditions.length > 0) {
        detected.push(`**Conditions** : ${analysis.conditions.map(c => {
          const fl = conditionFields.find(f => f.value === c.field)?.label || c.field;
          const ol = conditionOperators.find(o => o.value === c.operator)?.label || c.operator;
          return `${fl} ${ol} ${c.value}`;
        }).join(", ")}`);
      }
      if (analysis.actions.length > 0) {
        detected.push(`**Actions** : ${analysis.actions.map(a => {
          const al = actionTypes.find(t => t.value === a.type)?.label || a.type;
          return a.target ? `${al} → ${a.target}` : al;
        }).join(", ")}`);
      }

      if (detected.length > 0) {
        newMsgs.push({
          id: `analysis-${Date.now()}`,
          role: "assistant",
          content: `J'ai analysé votre demande ! Voici ce que j'ai identifié :\n\n${detected.map(d => `• ${d}`).join("\n")}`,
          type: "text",
        });
      } else {
        newMsgs.push({
          id: `nodetect-${Date.now()}`,
          role: "assistant",
          content: "Je n'ai pas pu identifier tous les éléments de votre demande. Laissez-moi vous guider étape par étape.",
          type: "text",
        });
      }

      // --- Build guided question queue: QUAND → SI → ALORS ---
      const questions: ChatMsg[] = [];

      // 1. QUAND – Trigger
      if (!analysis.trigger) {
        questions.push({
          id: `qt-${Date.now()}`,
          role: "assistant",
          content: "**QUAND** — Quel événement doit déclencher cette automatisation ?",
          type: "question",
          questionKey: "trigger",
          options: triggerEvents.map(t => ({ label: t.label, value: t.value })),
          allowCustom: true,
          customPlaceholder: "Ou décrivez votre déclencheur...",
        });
      }

      // 2. SI – Conditions (user can add or skip)
      const usedCondFields = analysis.conditions.map(c => c.field);
      const remainingCondFields = conditionFields.filter(f => !usedCondFields.includes(f.value));
      if (remainingCondFields.length > 0) {
        questions.push({
          id: `qc-${Date.now()}`,
          role: "assistant",
          content: analysis.conditions.length > 0
            ? "**SI** — Souhaitez-vous ajouter une autre condition (ET) ?"
            : "**SI** — Souhaitez-vous ajouter des conditions pour affiner ?",
          type: "question",
          questionKey: "add-condition",
          options: [
            ...remainingCondFields.map(f => ({ label: f.label, value: f.value })),
            { label: "Non, passer aux actions →", value: "skip" },
          ],
        });
      }

      // 3. ALORS – Actions
      if (analysis.actions.length === 0) {
        questions.push({
          id: `qa-${Date.now() + 1}`,
          role: "assistant",
          content: "**ALORS** — Quelle action souhaitez-vous exécuter ?",
          type: "question",
          questionKey: "action",
          options: actionTypes.map(t => ({ label: t.label, value: t.value })),
          allowCustom: true,
          customPlaceholder: "Ou décrivez votre action...",
        });
      } else {
        // Actions detected – ask if user wants more
        questions.push({
          id: `qaa-${Date.now()}`,
          role: "assistant",
          content: "**ALORS** — Souhaitez-vous ajouter une autre action (ET) ?",
          type: "question",
          questionKey: "add-action",
          options: [
            { label: "Oui, ajouter une action", value: "yes" },
            { label: "Non, c'est tout ✓", value: "no" },
          ],
        });
      }

      pendingQuestionsRef.current = questions.slice(1);

      if (questions.length > 0) {
        newMsgs.push(questions[0]);
      } else {
        newMsgs.push({
          id: `ready-${Date.now()}`,
          role: "assistant",
          content: "Votre règle est prête ! Vous pouvez la tester avant de l'enregistrer.",
          type: "rule-preview",
        });
        setRuleReady(true);
      }

      setIsAiThinking(false);
      setChatMessages(prev => [...prev, ...newMsgs]);
    }, 1500);
  }

  function handleChatQuestionAnswer(key: string, value: string, label: string) {
    setChatMessages(prev => [...prev, { id: `ua-${Date.now()}`, role: "user", content: label, type: "text" as const }]);

    // Track current state locally to avoid stale closures
    let nextTrigger = builderTrigger;
    let nextActions = [...builderActions];
    let nextConditions = [...builderConditions];

    // --- QUAND ---
    if (key === "trigger") {
      nextTrigger = value;
      setBuilderTrigger(value);

    // --- SI: user picked a condition field ---
    } else if (key === "add-condition" && value !== "skip") {
      // Ask for the value of the chosen field
      const values = conditionValueOptions[value] || [];
      if (values.length > 0) {
        pendingQuestionsRef.current = [{
          id: `qcv-${Date.now()}`,
          role: "assistant" as const,
          content: `Quelle valeur pour **${conditionFields.find(f => f.value === value)?.label}** ?`,
          type: "question" as const,
          questionKey: `condition-value:${value}`,
          options: values.map(v => ({ label: v, value: v })),
          allowCustom: true,
          customPlaceholder: value === "amount" ? "Ex: 2 500€, 750€..." : value === "country" ? "Ex: Allemagne, Maroc..." : "Saisissez votre propre valeur...",
        }, ...pendingQuestionsRef.current];
      }

    // --- SI: user chose to skip conditions ---
    } else if (key === "add-condition" && value === "skip") {
      // Do nothing extra, just proceed to next in queue

    // --- SI: user picked the value for a condition ---
    } else if (key.startsWith("condition-value:")) {
      const field = key.split(":")[1];
      const op = field === "amount" ? "greater" : "equals";
      const newCond = { id: `cond-${Date.now()}`, field, operator: op, value };
      nextConditions = [...nextConditions.filter(c => c.field), newCond];
      setBuilderConditions(nextConditions);

      // Ask "ET another condition?" with remaining fields
      const usedFields = nextConditions.map(c => c.field);
      const remaining = conditionFields.filter(f => !usedFields.includes(f.value));
      if (remaining.length > 0) {
        pendingQuestionsRef.current = [{
          id: `qmc-${Date.now()}`,
          role: "assistant" as const,
          content: "**ET** — Ajouter une autre condition ?",
          type: "question" as const,
          questionKey: "add-condition",
          options: [
            ...remaining.map(f => ({ label: f.label, value: f.value })),
            { label: "Non, continuer →", value: "skip" },
          ],
        }, ...pendingQuestionsRef.current];
      }

    // --- ALORS: user picked an action type ---
    } else if (key === "action") {
      const newAct = { id: `act-${Date.now()}`, type: value, target: "" };
      nextActions = [...nextActions.filter(a => a.type), newAct];
      setBuilderActions(nextActions);
      // Queue target question
      const targets = actionTargetOptions[value] || [];
      if (targets.length > 0) {
        pendingQuestionsRef.current = [{
          id: `qat-${Date.now()}`,
          role: "assistant" as const,
          content: `Vers quelle cible pour **${actionTypes.find(t => t.value === value)?.label}** ?`,
          type: "question" as const,
          questionKey: `action-target:${value}`,
          options: targets.map(t => ({ label: t, value: t })),
          allowCustom: true,
          customPlaceholder: "Saisissez une cible personnalisée...",
        }, ...pendingQuestionsRef.current];
      }

    // --- ALORS: user picked a target ---
    } else if (key.startsWith("action-target:")) {
      const actionType = key.split(":")[1];
      nextActions = nextActions.map(a => a.type === actionType && !a.target ? { ...a, target: value } : a);
      setBuilderActions(nextActions);

    // --- ET: user wants to add another action ---
    } else if (key === "add-action") {
      if (value === "yes") {
        pendingQuestionsRef.current = [{
          id: `qa2-${Date.now()}`,
          role: "assistant" as const,
          content: "**ET** — Quelle autre action souhaitez-vous ajouter ?",
          type: "question" as const,
          questionKey: "action",
          options: actionTypes.map(t => ({ label: t.label, value: t.value })),
          allowCustom: true,
          customPlaceholder: "Ou décrivez votre action...",
        }, ...pendingQuestionsRef.current];
      }
    }

    setIsAiThinking(true);
    setTimeout(() => {
      setIsAiThinking(false);

      if (pendingQuestionsRef.current.length > 0) {
        const next = pendingQuestionsRef.current[0];
        pendingQuestionsRef.current = pendingQuestionsRef.current.slice(1);
        setChatMessages(prev => [...prev, next]);
      } else if (key.startsWith("action-target:")) {
        // Action fully configured → ask "ET another action?"
        setChatMessages(prev => [...prev, {
          id: `addmore-${Date.now()}`,
          role: "assistant" as const,
          content: "**ET** — Souhaitez-vous ajouter une autre action ?",
          type: "question" as const,
          questionKey: "add-action",
          options: [
            { label: "Oui, ajouter une action", value: "yes" },
            { label: "Non, c'est tout ✓", value: "no" },
          ],
        }]);
      } else {
        // Finalize → compute name and show preview
        const tLabel = triggerEvents.find(t => t.value === nextTrigger)?.label || "";
        const cLabels = nextConditions.filter(c => c.field).map(c => {
          const fl = conditionFields.find(f => f.value === c.field)?.label || c.field;
          return `${fl}`;
        });
        const aLabels = nextActions.filter(a => a.type).map(a => {
          const al = actionTypes.find(t => t.value === a.type)?.label || "";
          return a.target ? `${al}` : al;
        }).join(" + ");
        const nameParts = [tLabel, cLabels.length > 0 ? `(${cLabels.join(", ")})` : "", aLabels].filter(Boolean);
        setBuilderName(nameParts.join(" → ") || "Nouvelle règle");

        setChatMessages(prev => [...prev, {
          id: `ready-${Date.now()}`,
          role: "assistant" as const,
          content: "Votre règle est prête ! Vous pouvez la tester ou l'enregistrer.",
          type: "rule-preview" as const,
        }]);
        setRuleReady(true);
      }
    }, 800);
  }

  function handleCustomQuestionSubmit(questionKey: string) {
    const text = customInput.trim();
    if (!text) return;
    setCustomInput("");

    if (questionKey === "trigger") {
      // Fuzzy match to known triggers
      const lower = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const match = triggerEvents.find(t => {
        const tl = t.label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return tl.includes(lower) || lower.split(" ").some(w => w.length > 3 && tl.includes(w));
      });
      if (match) {
        handleChatQuestionAnswer(questionKey, match.value, match.label);
      } else {
        toast.error("Déclencheur non reconnu. Essayez avec d'autres mots ou choisissez une suggestion.");
      }
    } else if (questionKey === "action") {
      // Fuzzy match to known actions
      const lower = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const match = actionTypes.find(t => {
        const tl = t.label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return tl.includes(lower) || lower.split(" ").some(w => w.length > 3 && tl.includes(w));
      });
      if (match) {
        handleChatQuestionAnswer(questionKey, match.value, match.label);
      } else {
        toast.error("Action non reconnue. Essayez avec d'autres mots ou choisissez une suggestion.");
      }
    } else {
      // For condition-value and action-target: accept custom text directly
      handleChatQuestionAnswer(questionKey, text, text);
    }
  }

  function handleEditRule(rule: SavedRule) {
    setEditingRuleId(rule.id);
    setBuilderMode("manual");
    setBuilderName(rule.name);
    setBuilderTrigger(rule.trigger);
    setBuilderConditions(
      rule.conditions.length > 0
        ? rule.conditions.map((c, i) => ({ id: `cond-${i}`, field: c.field, operator: c.operator, value: c.value }))
        : [{ id: "cond-1", field: "", operator: "equals", value: "" }]
    );
    setBuilderActions(
      rule.actions.length > 0
        ? rule.actions.map((a, i) => ({ id: `act-${i}`, type: a.type, target: a.target }))
        : [{ id: "act-1", type: "", target: "" }]
    );
    setShowBuilder(true);
  }

  function handleViewRuleFlow(rule: SavedRule) {
    setBuilderName(rule.name);
    setBuilderTrigger(rule.trigger);
    setBuilderConditions(
      rule.conditions.length > 0
        ? rule.conditions.map((c, i) => ({ id: `cond-${i}`, field: c.field, operator: c.operator, value: c.value }))
        : [{ id: "cond-1", field: "", operator: "equals", value: "" }]
    );
    setBuilderActions(
      rule.actions.length > 0
        ? rule.actions.map((a, i) => ({ id: `act-${i}`, type: a.type, target: a.target }))
        : [{ id: "act-1", type: "", target: "" }]
    );
    setShowFlowVisual(true);
  }

  function addCondition() {
    setBuilderConditions((prev) => [
      ...prev,
      { id: `cond-${Date.now()}`, field: "", operator: "equals", value: "" }
    ]);
  }

  function removeCondition(id: string) {
    if (builderConditions.length <= 1) return;
    setBuilderConditions((prev) => prev.filter((c) => c.id !== id));
  }

  function updateCondition(id: string, key: keyof RuleCondition, value: string) {
    setBuilderConditions((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, [key]: value, ...(key === "field" ? { value: "" } : {}) }
          : c
      )
    );
  }

  function addAction() {
    setBuilderActions((prev) => [
      ...prev,
      { id: `act-${Date.now()}`, type: "", target: "" }
    ]);
  }

  function removeAction(id: string) {
    if (builderActions.length <= 1) return;
    setBuilderActions((prev) => prev.filter((a) => a.id !== id));
  }

  function updateAction(id: string, key: keyof RuleAction, value: string) {
    setBuilderActions((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, [key]: value, ...(key === "type" ? { target: "" } : {}) }
          : a
      )
    );
  }

  // --- Flow interactive helper functions ---

  function insertConditionAt(index: number) {
    const newId = `cond-${Date.now()}`;
    setBuilderConditions((prev) => {
      const next = [...prev];
      next.splice(index, 0, { id: newId, field: "", operator: "equals", value: "" });
      return next;
    });
    setRecentlyAddedNodeId(newId);
    setTimeout(() => {
      setSelectedFlowNode({ type: "condition", id: newId });
    }, 100);
  }

  function insertActionAt(index: number) {
    const newId = `act-${Date.now()}`;
    setBuilderActions((prev) => {
      const next = [...prev];
      next.splice(index, 0, { id: newId, type: "", target: "" });
      return next;
    });
    setRecentlyAddedNodeId(newId);
    setTimeout(() => {
      setSelectedFlowNode({ type: "action", id: newId });
    }, 100);
  }

  function duplicateCondition(id: string) {
    const source = builderConditions.find(c => c.id === id);
    if (!source) return;
    const realIndex = builderConditions.findIndex(c => c.id === id);
    const newId = `cond-${Date.now()}`;
    setBuilderConditions((prev) => {
      const next = [...prev];
      next.splice(realIndex + 1, 0, { ...source, id: newId });
      return next;
    });
    setRecentlyAddedNodeId(newId);
  }

  function duplicateAction(id: string) {
    const source = builderActions.find(a => a.id === id);
    if (!source) return;
    const realIndex = builderActions.findIndex(a => a.id === id);
    const newId = `act-${Date.now()}`;
    setBuilderActions((prev) => {
      const next = [...prev];
      next.splice(realIndex + 1, 0, { ...source, id: newId });
      return next;
    });
    setRecentlyAddedNodeId(newId);
  }

  function deleteConditionFromFlow(id: string) {
    if (selectedFlowNode?.type === "condition" && selectedFlowNode.id === id) {
      setSelectedFlowNode(null);
    }
    removeCondition(id);
    setDeleteConfirmNode(null);
  }

  function deleteActionFromFlow(id: string) {
    if (selectedFlowNode?.type === "action" && selectedFlowNode.id === id) {
      setSelectedFlowNode(null);
    }
    removeAction(id);
    setDeleteConfirmNode(null);
  }

  function handleSaveRule() {
    if (!builderTrigger || !builderName) {
      toast.error("Veuillez remplir le nom et le déclencheur");
      return;
    }
    setIsSavingRule(true);
    setTimeout(() => {
      const triggerLabel = triggerEvents.find((t) => t.value === builderTrigger)?.label ?? builderTrigger;
      const conditions = builderConditions
        .filter((c) => c.field)
        .map(({ field, operator, value }) => ({ field, operator, value }));
      const actions = builderActions
        .filter((a) => a.type)
        .map(({ type, target }) => ({ type, target }));

      if (editingRuleId) {
        setSavedRules((prev) =>
          prev.map((r) =>
            r.id === editingRuleId
              ? { ...r, name: builderName, trigger: builderTrigger, triggerLabel, conditions, actions }
              : r
          )
        );
        setIsSavingRule(false);
        resetBuilder();
        toast.success(`Règle "${builderName}" modifiée avec succès`);
      } else {
        const newRule: SavedRule = {
          id: `rule-${Date.now()}`,
          name: builderName,
          trigger: builderTrigger,
          triggerLabel,
          conditions,
          actions,
          active: true,
          createdAt: "03/03/2026"
        };
        setSavedRules((prev) => [newRule, ...prev]);
        setIsSavingRule(false);
        resetBuilder();
        toast.success(`Règle "${newRule.name}" créée avec succès`);
      }
    }, 1200);
  }

  function toggleRule(id: string) {
    setSavedRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    );
  }

  function deleteRule(id: string) {
    setSavedRules((prev) => prev.filter((r) => r.id !== id));
    toast.success("Règle supprimée");
  }

  // Sandbox
  const [showSandbox, setShowSandbox] = useState(false);
  const [sandboxWorkflowId, setSandboxWorkflowId] = useState<string | null>(null);
  const [sandboxInput, setSandboxInput] = useState("");
  const [sandboxSteps, setSandboxSteps] = useState<SandboxStep[]>([]);
  const [sandboxRunning, setSandboxRunning] = useState(false);
  const [sandboxDone, setSandboxDone] = useState(false);

  function openSandbox(workflowId: string) {
    const wf = sandboxWorkflows.find((w) => w.id === workflowId);
    if (!wf) return;
    setSandboxWorkflowId(workflowId);
    setSandboxInput(wf.sampleInput);
    setSandboxSteps(
      wf.steps.map((s) => ({ ...s, status: "pending" as SandboxStepStatus }))
    );
    setSandboxRunning(false);
    setSandboxDone(false);
    setShowSandbox(true);
  }

  function closeSandbox() {
    setShowSandbox(false);
    setSandboxWorkflowId(null);
    setSandboxSteps([]);
    setSandboxInput("");
    setSandboxRunning(false);
    setSandboxDone(false);
  }

  function runSandbox() {
    if (!sandboxWorkflowId) return;
    const results = sandboxStepResults[sandboxWorkflowId];
    if (!results) return;

    setSandboxRunning(true);
    setSandboxDone(false);

    // Reset all steps to pending
    setSandboxSteps((prev) =>
      prev.map((s) => ({ ...s, status: "pending" as SandboxStepStatus, duration: undefined, output: undefined }))
    );

    // Execute steps sequentially with delays
    sandboxSteps.forEach((_, idx) => {
      // Mark as running
      setTimeout(() => {
        setSandboxSteps((prev) =>
          prev.map((s, i) =>
            i === idx ? { ...s, status: "running" as SandboxStepStatus } : s
          )
        );
      }, idx * 800 + 200);

      // Mark as success with result
      setTimeout(() => {
        setSandboxSteps((prev) =>
          prev.map((s, i) =>
            i === idx
              ? {
                  ...s,
                  status: "success" as SandboxStepStatus,
                  duration: results[idx]?.duration,
                  output: results[idx]?.output
                }
              : s
          )
        );

        // If last step, mark sandbox as done
        if (idx === sandboxSteps.length - 1) {
          setTimeout(() => {
            setSandboxRunning(false);
            setSandboxDone(true);
            toast.success("Test sandbox terminé avec succès");
          }, 300);
        }
      }, idx * 800 + 700);
    });
  }

  // Export / Import
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importJson, setImportJson] = useState("");
  const [isImporting, setIsImporting] = useState(false);

  function handleExportRules() {
    const exportData = {
      version: "1.0",
      exportedAt: new Date().toISOString(),
      rules: savedRules.map(({ id, ...rest }) => ({ ...rest, id: undefined }))
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jaido-rules-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${savedRules.length} règle(s) exportée(s)`);
  }

  function handleExportSingleRule(rule: SavedRule) {
    const { id, ...rest } = rule;
    const exportData = {
      version: "1.0",
      exportedAt: new Date().toISOString(),
      rules: [{ ...rest, id: undefined }]
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jaido-rule-${rule.name.replace(/\s+/g, "-").toLowerCase()}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Règle "${rule.name}" exportée`);
  }

  function handleImportRules() {
    if (!importJson.trim()) {
      toast.error("Veuillez coller du JSON valide");
      return;
    }
    setIsImporting(true);
    setTimeout(() => {
      try {
        const data = JSON.parse(importJson);
        const rules = data.rules ?? data;
        const arr = Array.isArray(rules) ? rules : [rules];
        const imported: SavedRule[] = arr.map((r: Record<string, unknown>, i: number) => ({
          id: `rule-imp-${Date.now()}-${i}`,
          name: (r.name as string) ?? `Règle importée ${i + 1}`,
          trigger: (r.trigger as string) ?? "",
          triggerLabel: (r.triggerLabel as string) ?? "",
          conditions: (r.conditions as SavedRule["conditions"]) ?? [],
          actions: (r.actions as SavedRule["actions"]) ?? [],
          active: false,
          createdAt: "03/03/2026"
        }));
        setSavedRules((prev) => [...imported, ...prev]);
        toast.success(`${imported.length} règle(s) importée(s) (désactivées par défaut)`);
        setShowImportDialog(false);
        setImportJson("");
      } catch {
        toast.error("JSON invalide. Vérifiez le format.");
      }
      setIsImporting(false);
    }, 800);
  }

  // Collaboration
  const [sharedRules, setSharedRules] = useState<SharedRule[]>(initialSharedRules);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [shareRuleId, setShareRuleId] = useState<string | null>(null);
  const [shareMemberSearch, setShareMemberSearch] = useState("");
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [shareRole, setShareRole] = useState<"viewer" | "editor">("viewer");
  const [newComment, setNewComment] = useState("");

  function openShareDialog(ruleId: string) {
    setShareRuleId(ruleId);
    setShareMemberSearch("");
    setSelectedMember(null);
    setShowMemberDropdown(false);
    setShareRole("viewer");
    setNewComment("");
    setShowShareDialog(true);
  }

  // Filter team members: exclude already shared + owner + match search
  const shareableMembers = (() => {
    const shared = sharedRules.find(s => s.ruleId === shareRuleId);
    const alreadySharedNames = shared?.sharedWith.map(u => u.name) ?? [];
    const search = shareMemberSearch.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return teamMembers.filter(m => {
      const fullName = `${m.firstName} ${m.lastName}`;
      if (alreadySharedNames.includes(fullName)) return false;
      if (fullName === "Alice Martin") return false; // owner
      if (!search) return true;
      const normalized = fullName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return normalized.includes(search);
    });
  })();

  function handleSelectMember(member: TeamMember) {
    setSelectedMember(member);
    setShareMemberSearch(`${member.firstName} ${member.lastName}`);
    setShowMemberDropdown(false);
  }

  function handleShareRule() {
    if (!selectedMember || !shareRuleId) {
      toast.error("Veuillez sélectionner un membre");
      return;
    }
    const fullName = `${selectedMember.firstName} ${selectedMember.lastName}`;
    setSharedRules((prev) => {
      const existing = prev.find((s) => s.ruleId === shareRuleId);
      if (existing) {
        return prev.map((s) =>
          s.ruleId === shareRuleId
            ? { ...s, sharedWith: [...s.sharedWith, { name: fullName, avatar: selectedMember.avatar, role: shareRole }] }
            : s
        );
      }
      return [...prev, {
        ruleId: shareRuleId,
        owner: "Alice Martin",
        sharedWith: [{ name: fullName, avatar: selectedMember.avatar, role: shareRole }],
        comments: []
      }];
    });
    toast.success(`Règle partagée avec ${fullName}`);
    setShareMemberSearch("");
    setSelectedMember(null);
  }

  function handleAddComment() {
    if (!newComment.trim() || !shareRuleId) return;
    setSharedRules((prev) =>
      prev.map((s) =>
        s.ruleId === shareRuleId
          ? {
              ...s,
              comments: [
                ...s.comments,
                { id: `c-${Date.now()}`, author: "Vous", avatar: "VO", text: newComment, date: "À l'instant" }
              ]
            }
          : s
      )
    );
    setNewComment("");
    toast.success("Commentaire ajouté");
  }

  // Documentation
  const [showDocDialog, setShowDocDialog] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocGuide | null>(null);
  const [docFilter, setDocFilter] = useState<"all" | DocGuide["category"]>("all");

  const filteredDocs = docFilter === "all"
    ? docGuides
    : docGuides.filter((d) => d.category === docFilter);

  // Connection forms
  const [selectedCloud, setSelectedCloud] = useState<CloudProvider | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localUrl, setLocalUrl] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [mcpStatus, setMcpStatus] = useState<"idle" | "checking" | "ok" | "error">("idle");

  const connectedServices = services.filter((s) => s.connected);
  const hasConnected = connectedServices.length > 0;

  // Monitoring widgets drag-and-drop
  type MonitoringWidgetId = "stats" | "chart" | "top-workflows" | "error-workflows";

  const monitoringWidgetLabels: Record<MonitoringWidgetId, { label: string; icon: React.ReactNode }> = {
    stats: { label: "Statistiques", icon: <ActivityIcon className="size-3" /> },
    chart: { label: "Graphique", icon: <BarChart3Icon className="size-3" /> },
    "top-workflows": { label: "Top workflows", icon: <CrownIcon className="size-3" /> },
    "error-workflows": { label: "Erreurs", icon: <AlertCircleIcon className="size-3" /> }
  };

  const [widgetOrder, setWidgetOrder] = useState<MonitoringWidgetId[]>([
    "stats", "chart", "top-workflows", "error-workflows"
  ]);
  const [draggedWidget, setDraggedWidget] = useState<MonitoringWidgetId | null>(null);
  const [dragOverWidget, setDragOverWidget] = useState<MonitoringWidgetId | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [hiddenWidgets, setHiddenWidgets] = useState<MonitoringWidgetId[]>([]);

  function handleDragStart(widgetId: MonitoringWidgetId) {
    setDraggedWidget(widgetId);
  }

  function handleDragOver(e: React.DragEvent, widgetId: MonitoringWidgetId) {
    e.preventDefault();
    if (draggedWidget && draggedWidget !== widgetId) {
      setDragOverWidget(widgetId);
    }
  }

  function handleDrop(targetId: MonitoringWidgetId) {
    if (!draggedWidget || draggedWidget === targetId) {
      setDraggedWidget(null);
      setDragOverWidget(null);
      return;
    }
    setWidgetOrder((prev) => {
      const newOrder = [...prev];
      const fromIdx = newOrder.indexOf(draggedWidget);
      const toIdx = newOrder.indexOf(targetId);
      newOrder.splice(fromIdx, 1);
      newOrder.splice(toIdx, 0, draggedWidget);
      return newOrder;
    });
    setDraggedWidget(null);
    setDragOverWidget(null);
  }

  function handleDragEnd() {
    setDraggedWidget(null);
    setDragOverWidget(null);
  }

  function toggleWidgetVisibility(widgetId: MonitoringWidgetId) {
    setHiddenWidgets((prev) =>
      prev.includes(widgetId) ? prev.filter((id) => id !== widgetId) : [...prev, widgetId]
    );
  }

  function resetWidgetLayout() {
    setWidgetOrder(["stats", "chart", "top-workflows", "error-workflows"]);
    setHiddenWidgets([]);
    toast.success("Disposition réinitialisée");
  }

  // Section navigation
  const sectionNav = [
    { id: "monitoring", label: "Insights", icon: "activity" },
    { id: "workflows", label: "Workflows", icon: "workflow" },
    { id: "regles", label: "Rules", icon: "split" },
    { id: "historique", label: "Executions", icon: "history" },
  ];

  const [activeSection, setActiveSection] = useState("monitoring");
  const mainContentRef = useRef<HTMLDivElement>(null);

  // Workflows list state
  const [wfSearch, setWfSearch] = useState("");
  const [wfSort, setWfSort] = useState<"updated" | "name" | "created">("updated");
  const [wfStatusFilter, setWfStatusFilter] = useState<"all" | WorkflowStatus>("all");
  const [wfPage, setWfPage] = useState(1);
  const [wfPerPage, setWfPerPage] = useState(10);
  const [wfView, setWfView] = useState<"list" | "grid">("list");
  const [openedWorkflow, setOpenedWorkflow] = useState<WorkflowItem | null>(null);

  const filteredWorkflows = workflowItems
    .filter((wf) => {
      const matchesSearch = !wfSearch || wf.name.toLowerCase().includes(wfSearch.toLowerCase());
      const matchesStatus = wfStatusFilter === "all" || wf.status === wfStatusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (wfSort === "name") return a.name.localeCompare(b.name);
      return 0;
    });

  const wfTotalPages = Math.ceil(filteredWorkflows.length / wfPerPage);
  const paginatedWorkflows = filteredWorkflows.slice((wfPage - 1) * wfPerPage, wfPage * wfPerPage);

  const scrollToSection = useCallback((sectionId: string) => {
    setActiveSection(sectionId);
  }, []);

  // Step 1: Check settings on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      if (hasConnected) {
        setStep("dashboard");
      } else {
        setStep("select-account");
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [hasConnected]);

  function handleConnectN8nJaido() {
    setIsConnecting(true);
    setTimeout(() => {
      setIsConnecting(false);
      toast.success("Connexion au compte n8n Jaido réussie");
      setStep("dashboard");
    }, 1500);
  }

  function handleConnectCloud() {
    if (!selectedCloud || !loginEmail || !loginPassword) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }
    setIsConnecting(true);
    setTimeout(() => {
      setIsConnecting(false);
      toast.success(`Connexion à ${selectedCloud} réussie`);
      setStep("dashboard");
    }, 1500);
  }

  function handleVerifyMcp() {
    if (!localUrl) {
      toast.error("Veuillez saisir l'URL du serveur local");
      return;
    }
    setMcpStatus("checking");
    setTimeout(() => {
      setMcpStatus("ok");
      toast.success("Vérification MCP réussie");
    }, 2000);
  }

  function handleConnectLocal() {
    if (mcpStatus !== "ok") {
      toast.error("Veuillez d'abord vérifier la connexion MCP");
      return;
    }
    setIsConnecting(true);
    setTimeout(() => {
      setIsConnecting(false);
      toast.success("Connexion locale établie");
      setStep("dashboard");
    }, 1000);
  }

  // --- Render: Checking ---
  if (step === "checking") {
    return (
      <div className="mx-auto max-w-4xl py-16">
        <div className="flex flex-col items-center justify-center gap-4 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10">
            <ZapIcon className="size-8 text-primary animate-pulse" />
          </div>
          <h2 className="text-xl font-bold">Automatisation</h2>
          <p className="text-muted-foreground text-sm">
            Vérification de la configuration...
          </p>
          <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  // --- Render: Select Account Type ---
  if (step === "select-account") {
    return (
      <div className="mx-auto max-w-4xl py-10 space-y-8">
        <div className="text-center space-y-2">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10">
            <ZapIcon className="size-7 text-primary" />
          </div>
          <h2 className="text-2xl font-bold">Configurez votre automatisation</h2>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            Aucun compte d&apos;automatisation détecté. Choisissez comment vous souhaitez connecter vos workflows.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* Option 1: Compte n8n Jaido */}
          <Card
            className="cursor-pointer transition-all hover:border-primary/50 hover:shadow-md group"
            onClick={() => setStep("connect-n8n-jaido")}>
            <CardContent className="p-6 space-y-4 text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-red-500">
                <ServerIcon className="size-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold">Compte n8n Jaido</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Connexion directe avec vos identifiants Jaido. Aucune configuration supplémentaire nécessaire.
                </p>
              </div>
              <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-0">
                Recommandé
              </Badge>
              <div className="flex items-center justify-center gap-1 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                Configurer <ArrowRightIcon className="size-3" />
              </div>
            </CardContent>
          </Card>

          {/* Option 2: Compte cloud */}
          <Card
            className="cursor-pointer transition-all hover:border-primary/50 hover:shadow-md group"
            onClick={() => setStep("connect-cloud")}>
            <CardContent className="p-6 space-y-4 text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-blue-500">
                <CloudIcon className="size-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold">Compte cloud</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Connectez un service externe : n8n Cloud, Make ou Zapier via MCP.
                </p>
              </div>
              <Badge variant="outline" className="border-blue-200 text-blue-600">
                n8n · Make · Zapier
              </Badge>
              <div className="flex items-center justify-center gap-1 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                Configurer <ArrowRightIcon className="size-3" />
              </div>
            </CardContent>
          </Card>

          {/* Option 3: Logiciel local */}
          <Card
            className="cursor-pointer transition-all hover:border-primary/50 hover:shadow-md group"
            onClick={() => setStep("connect-local")}>
            <CardContent className="p-6 space-y-4 text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gray-700">
                <MonitorIcon className="size-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold">Logiciel local</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Connectez une instance locale via vérification MCP (skills).
                </p>
              </div>
              <Badge variant="outline" className="text-muted-foreground">
                Avancé
              </Badge>
              <div className="flex items-center justify-center gap-1 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                Configurer <ArrowRightIcon className="size-3" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="text-center">
          <Link
            href="/dashboard/apps/automatisation"
            className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors">
            <SettingsIcon className="size-3" />
            Gérer les services dans les paramètres
          </Link>
        </div>
      </div>
    );
  }

  // --- Render: Connect n8n Jaido ---
  if (step === "connect-n8n-jaido") {
    return (
      <div className="mx-auto max-w-lg py-10 space-y-6">
        <button
          onClick={() => setStep("select-account")}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeftIcon className="size-3.5" />
          Retour
        </button>

        <div className="space-y-2">
          <div className="flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-red-500">
            <ServerIcon className="size-5 text-white" />
          </div>
          <h2 className="text-xl font-bold">Compte n8n Jaido</h2>
          <p className="text-muted-foreground text-sm">
            Votre compte Jaido sera utilisé pour vous connecter automatiquement à l&apos;instance n8n intégrée. Aucun mot de passe supplémentaire requis.
          </p>
        </div>

        <Card className="border-green-200 bg-green-50/50 dark:bg-green-950/10 dark:border-green-900">
          <CardContent className="py-4 flex items-start gap-3">
            <CheckIcon className="size-5 text-green-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-green-800 dark:text-green-400">
                Même identifiants que votre compte Jaido
              </p>
              <p className="text-green-700/70 dark:text-green-500/70 text-xs mt-0.5">
                L&apos;authentification est gérée automatiquement via votre session active.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-red-500">
                <LinkIcon className="size-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold">n8n · Jaido Cloud</p>
                <p className="text-xs text-muted-foreground">https://n8n.jaido.cloud</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Button
          className="w-full"
          size="lg"
          onClick={handleConnectN8nJaido}
          disabled={isConnecting}>
          {isConnecting ? (
            <>
              <Loader2Icon className="size-4 animate-spin" />
              Connexion en cours...
            </>
          ) : (
            <>
              <ZapIcon className="size-4" />
              Se connecter avec mon compte Jaido
            </>
          )}
        </Button>
      </div>
    );
  }

  // --- Render: Connect Cloud ---
  if (step === "connect-cloud") {
    return (
      <div className="mx-auto max-w-lg py-10 space-y-6">
        <button
          onClick={() => {
            setSelectedCloud(null);
            setLoginEmail("");
            setLoginPassword("");
            setStep("select-account");
          }}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeftIcon className="size-3.5" />
          Retour
        </button>

        <div className="space-y-2">
          <div className="flex size-12 items-center justify-center rounded-xl bg-blue-500">
            <CloudIcon className="size-5 text-white" />
          </div>
          <h2 className="text-xl font-bold">Compte cloud (MCP)</h2>
          <p className="text-muted-foreground text-sm">
            Sélectionnez votre service cloud puis saisissez vos identifiants pour établir la connexion MCP.
          </p>
        </div>

        {/* Provider selection */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Service
          </label>
          <div className="grid grid-cols-3 gap-3">
            {cloudProviders.map((provider) => (
              <button
                key={provider.id}
                onClick={() => setSelectedCloud(provider.id)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl border p-4 transition-all",
                  selectedCloud === provider.id
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border hover:border-primary/30 hover:bg-muted/50"
                )}>
                <div
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl",
                    provider.iconBg
                  )}>
                  {provider.iconContent}
                </div>
                <span className="text-xs font-medium">{provider.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Login form */}
        {selectedCloud && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Email / Utilisateur</label>
              <Input
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="alice@example.com"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Mot de passe / Clé API</label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  {showPassword ? (
                    <EyeOffIcon className="size-4" />
                  ) : (
                    <EyeIcon className="size-4" />
                  )}
                </button>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <LockIcon className="size-3" />
                Connexion sécurisée via protocole MCP.
              </p>
            </div>

            <Button
              className="w-full"
              size="lg"
              onClick={handleConnectCloud}
              disabled={isConnecting}>
              {isConnecting ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  Connexion en cours...
                </>
              ) : (
                <>
                  <CloudIcon className="size-4" />
                  Connecter {cloudProviders.find((p) => p.id === selectedCloud)?.name}
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    );
  }

  // --- Render: Connect Local ---
  if (step === "connect-local") {
    return (
      <div className="mx-auto max-w-lg py-10 space-y-6">
        <button
          onClick={() => {
            setLocalUrl("");
            setMcpStatus("idle");
            setStep("select-account");
          }}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeftIcon className="size-3.5" />
          Retour
        </button>

        <div className="space-y-2">
          <div className="flex size-12 items-center justify-center rounded-xl bg-gray-700">
            <MonitorIcon className="size-5 text-white" />
          </div>
          <h2 className="text-xl font-bold">Logiciel local</h2>
          <p className="text-muted-foreground text-sm">
            Connectez une instance d&apos;automatisation locale. Une vérification MCP sera effectuée pour valider la compatibilité.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">URL du serveur local</label>
            <Input
              value={localUrl}
              onChange={(e) => setLocalUrl(e.target.value)}
              placeholder="http://localhost:5678"
            />
          </div>

          {/* MCP Verification */}
          <Card
            className={cn(
              mcpStatus === "ok" && "border-green-300 bg-green-50/50 dark:bg-green-950/10",
              mcpStatus === "error" && "border-red-300 bg-red-50/50 dark:bg-red-950/10"
            )}>
            <CardContent className="py-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <WorkflowIcon className="size-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Vérification MCP (skills)</span>
                </div>
                {mcpStatus === "ok" && (
                  <Badge className="bg-green-600 text-white">Vérifié</Badge>
                )}
                {mcpStatus === "error" && (
                  <Badge variant="destructive">Erreur</Badge>
                )}
              </div>

              {mcpStatus === "idle" && (
                <p className="text-xs text-muted-foreground">
                  Cliquez sur le bouton ci-dessous pour vérifier la compatibilité MCP du serveur local.
                </p>
              )}
              {mcpStatus === "checking" && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2Icon className="size-3.5 animate-spin" />
                  Vérification des skills MCP en cours...
                </div>
              )}
              {mcpStatus === "ok" && (
                <div className="flex items-center gap-2 text-xs text-green-700 dark:text-green-400">
                  <CheckIcon className="size-3.5" />
                  Serveur compatible MCP détecté. 12 skills disponibles.
                </div>
              )}
              {mcpStatus === "error" && (
                <div className="flex items-center gap-2 text-xs text-red-600">
                  <AlertCircleIcon className="size-3.5" />
                  Impossible de joindre le serveur. Vérifiez l&apos;URL et réessayez.
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={handleVerifyMcp}
                disabled={mcpStatus === "checking" || !localUrl}>
                {mcpStatus === "checking" ? (
                  <Loader2Icon className="size-3.5 animate-spin" />
                ) : (
                  <RefreshCwIcon className="size-3.5" />
                )}
                {mcpStatus === "ok" ? "Re-vérifier" : "Vérifier la connexion MCP"}
              </Button>
            </CardContent>
          </Card>

          <Button
            className="w-full"
            size="lg"
            onClick={handleConnectLocal}
            disabled={isConnecting || mcpStatus !== "ok"}>
            {isConnecting ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                Connexion en cours...
              </>
            ) : (
              <>
                <MonitorIcon className="size-4" />
                Connecter le serveur local
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  // --- Render: Dashboard (connected) ---
  return (
    <>
    <div className="mx-auto max-w-[1400px]">
      {/* n8n-style Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-2 pt-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Automatisation</h2>
          <p className="text-muted-foreground text-sm mt-0.5">
            Workflows, credentials and automations owned by you
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {connectedServices.length > 0 && (() => {
            const svc = connectedServices[0];
            return (
              <Link href="/dashboard/apps/automatisation">
                <Button variant="outline" size="sm" className="h-9 text-xs gap-2 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/20">
                  <div className={cn("flex size-5 items-center justify-center rounded shrink-0", svc.iconBg)}>
                    {svc.iconContent}
                  </div>
                  {svc.name} · {svc.details?.workflows} workflows
                  <Badge className="bg-green-600 hover:bg-green-700 text-white text-[9px] h-4 px-1">Connecté</Badge>
                </Button>
              </Link>
            );
          })()}

          {/* Raccourcis toujours visibles */}
          <Button
            variant="outline"
            size="sm"
            className="h-9 text-xs gap-2"
            onClick={() => n8nFileInputRef.current?.click()}>
            <FileJsonIcon className="size-4 text-orange-500" />
            Importer n8n
          </Button>
          <input ref={n8nFileInputRef} type="file" accept=".json" className="hidden" onChange={handleN8nFileImport} />

          <Button
            variant="outline"
            size="sm"
            className="h-9 text-xs gap-2"
            onClick={() => setShowBuilder(true)}>
            <PlusIcon className="size-4" />
            Nouvelle règle
          </Button>

        </div>
      </div>

      {/* n8n-style horizontal tabs */}
      <div className="border-b border-border/60 mb-6 overflow-x-auto">
        <nav className="flex items-center gap-0 -mb-px">
          {sectionNav.map((section) => (
            <button
              key={section.id}
              onClick={() => scrollToSection(section.id)}
              className={cn(
                "relative px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap",
                activeSection === section.id
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}>
              {section.label}
              {activeSection === section.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Main content — full width */}
      <div className="min-w-0" ref={mainContentRef}>

      {/* Dashboard de monitoring */}
      {activeSection === "monitoring" && <div id="section-monitoring" className="space-y-4 scroll-mt-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <ActivityIcon className="size-4 text-primary" />
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Monitoring
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-xs">
              Dernière mise à jour : il y a 5 min
            </Badge>
            <Button
              variant={isEditMode ? "default" : "outline"}
              size="sm"
              className="h-7 text-xs gap-1.5"
              onClick={() => setIsEditMode(!isEditMode)}>
              {isEditMode ? (
                <>
                  <CheckIcon className="size-3" />
                  Terminé
                </>
              ) : (
                <>
                  <GripVerticalIcon className="size-3" />
                  Personnaliser
                </>
              )}
            </Button>
            {isEditMode && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-muted-foreground"
                onClick={resetWidgetLayout}>
                <RotateCcwIcon className="size-3" />
                Réinitialiser
              </Button>
            )}
          </div>
        </div>

        {/* Edit mode: hidden widgets bar */}
        {isEditMode && hiddenWidgets.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap rounded-lg border border-dashed p-3 bg-muted/20">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mr-1">Masqués :</span>
            {hiddenWidgets.map((id) => (
              <button
                key={id}
                onClick={() => toggleWidgetVisibility(id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed px-2.5 py-1 text-[10px] text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all">
                {monitoringWidgetLabels[id].icon}
                {monitoringWidgetLabels[id].label}
                <PlusIcon className="size-2.5" />
              </button>
            ))}
          </div>
        )}

        {/* Draggable widgets */}
        {widgetOrder.filter((id) => !hiddenWidgets.includes(id)).map((widgetId) => (
          <div
            key={widgetId}
            draggable={isEditMode}
            onDragStart={() => handleDragStart(widgetId)}
            onDragOver={(e) => handleDragOver(e, widgetId)}
            onDrop={() => handleDrop(widgetId)}
            onDragEnd={handleDragEnd}
            className={cn(
              "transition-all rounded-xl",
              isEditMode && "ring-1 ring-dashed ring-muted-foreground/20 p-1",
              draggedWidget === widgetId && "opacity-40 scale-[0.98]",
              dragOverWidget === widgetId && draggedWidget !== widgetId && "ring-2 ring-primary/50 ring-solid bg-primary/5"
            )}>

            {/* Widget toolbar (edit mode) */}
            {isEditMode && (
              <div className="flex items-center justify-between px-2 py-1.5 mb-1">
                <div className="flex items-center gap-2 cursor-grab active:cursor-grabbing">
                  <GripVerticalIcon className="size-4 text-muted-foreground" />
                  <div className="flex items-center gap-1.5">
                    {monitoringWidgetLabels[widgetId].icon}
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                      {monitoringWidgetLabels[widgetId].label}
                    </span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="size-6 p-0 text-muted-foreground hover:text-red-500"
                  onClick={() => toggleWidgetVisibility(widgetId)}>
                  <EyeOffIcon className="size-3" />
                </Button>
              </div>
            )}

            {/* Widget: Stats */}
            {widgetId === "stats" && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="py-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">Total exécutions</p>
                      <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
                        <ActivityIcon className="size-3.5 text-primary" />
                      </div>
                    </div>
                    <p className="text-2xl font-bold">164</p>
                    <div className="flex items-center gap-1 text-xs text-green-600">
                      <TrendingUpIcon className="size-3" />
                      <span>+12% vs semaine dernière</span>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="py-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">Taux de succès</p>
                      <div className="flex size-8 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
                        <CircleCheckIcon className="size-3.5 text-green-600" />
                      </div>
                    </div>
                    <p className="text-2xl font-bold text-green-600">{successRate}%</p>
                    <div className="flex items-center gap-1 text-xs text-green-600">
                      <TrendingUpIcon className="size-3" />
                      <span>+2.3% vs semaine dernière</span>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="py-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">Erreurs (7j)</p>
                      <div className="flex size-8 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/30">
                        <CircleXIcon className="size-3.5 text-red-500" />
                      </div>
                    </div>
                    <p className="text-2xl font-bold text-red-500">11</p>
                    <div className="flex items-center gap-1 text-xs text-red-500">
                      <TrendingDownIcon className="size-3" />
                      <span>-4 vs semaine dernière</span>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="py-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">Temps moyen</p>
                      <div className="flex size-8 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                        <TimerIcon className="size-3.5 text-blue-500" />
                      </div>
                    </div>
                    <p className="text-2xl font-bold">2.1s</p>
                    <div className="flex items-center gap-1 text-xs text-green-600">
                      <TrendingDownIcon className="size-3" />
                      <span>-0.3s vs semaine dernière</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Widget: Chart */}
            {widgetId === "chart" && (
              <Card>
                <CardContent className="py-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">Exécutions par jour</p>
                      <p className="text-xs text-muted-foreground">Tendance sur les 8 derniers jours</p>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-[var(--chart-1)]" />
                        Succès
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-[var(--chart-3)]" />
                        Erreurs
                      </div>
                    </div>
                  </div>
                  <ChartContainer config={chartConfig} className="aspect-[4/1] w-full">
                    <AreaChart data={dailyExecutions} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
                      <defs>
                        <linearGradient id="fillSuccess" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="fillError" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} tick={{ fontSize: 11 }} />
                      <YAxis hide />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Area
                        type="monotone"
                        dataKey="success"
                        stroke="var(--chart-1)"
                        fill="url(#fillSuccess)"
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="error"
                        stroke="var(--chart-3)"
                        fill="url(#fillError)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ChartContainer>
                </CardContent>
              </Card>
            )}

            {/* Widget: Top workflows */}
            {widgetId === "top-workflows" && (
              <Card>
                <CardContent className="py-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <CrownIcon className="size-4 text-amber-500" />
                    <p className="text-sm font-semibold">Top 5 workflows</p>
                  </div>
                  <div className="space-y-2">
                    {topWorkflows.map((wf, idx) => (
                      <div key={idx} className="flex items-center gap-3">
                        <div className={cn(
                          "flex size-6 items-center justify-center rounded-full text-[10px] font-bold shrink-0",
                          idx === 0 ? "bg-amber-100 text-amber-700" :
                          idx === 1 ? "bg-gray-100 text-gray-600" :
                          idx === 2 ? "bg-orange-100 text-orange-600" :
                          "bg-muted text-muted-foreground"
                        )}>
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{wf.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-muted-foreground">{wf.executions} exec.</span>
                            <span className="text-[10px] text-green-600">{wf.successRate}%</span>
                            <span className="text-[10px] text-muted-foreground font-mono">{wf.avgTime}</span>
                          </div>
                        </div>
                        <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden shrink-0">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${(wf.executions / topWorkflows[0].executions) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Widget: Error workflows */}
            {widgetId === "error-workflows" && (
              <Card className="border-red-200/50">
                <CardContent className="py-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertCircleIcon className="size-4 text-red-500" />
                      <p className="text-sm font-semibold">Workflows en erreur</p>
                    </div>
                    <Badge variant="outline" className="text-[10px] text-red-500 border-red-200">
                      {errorWorkflows.length} workflow{errorWorkflows.length > 1 ? "s" : ""}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {errorWorkflows.map((ew, idx) => (
                      <div
                        key={idx}
                        className={cn(
                          "rounded-lg border p-3 space-y-2",
                          ew.severity === "high" ? "border-red-200 bg-red-50/50 dark:bg-red-950/10" :
                          ew.severity === "medium" ? "border-orange-200 bg-orange-50/50 dark:bg-orange-950/10" :
                          "border-yellow-200 bg-yellow-50/50 dark:bg-yellow-950/10"
                        )}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{ew.name}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{ew.lastError}</p>
                          </div>
                          <Badge
                            className={cn(
                              "text-[10px] shrink-0",
                              ew.severity === "high" ? "bg-red-500 text-white" :
                              ew.severity === "medium" ? "bg-orange-500 text-white" :
                              "bg-yellow-500 text-white"
                            )}>
                            {ew.errorCount} erreur{ew.errorCount > 1 ? "s" : ""}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-muted-foreground">{ew.lastOccurrence}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-6 text-[10px] px-2"
                            onClick={() => {
                              const matchingLog = executionLogs.find(
                                (l) => l.status === "error" && l.workflowName.includes(ew.name.split(" →")[0])
                              );
                              if (matchingLog) {
                                setSelectedLog(matchingLog);
                              } else {
                                toast.info(`Diagnostic en cours pour "${ew.name}"...`);
                              }
                            }}>
                            <StethoscopeIcon className="size-3" />
                            Diagnostiquer
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        ))}
      </div>}

      {/* Mes workflows (n8n-style list) */}
      {activeSection === "workflows" && <div id="section-workflows" className="space-y-0 scroll-mt-6">

        {/* Top bar: Search + Sort + Filter icon + View toggle */}
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1 max-w-xs">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <Input
              value={wfSearch}
              onChange={(e) => { setWfSearch(e.target.value); setWfPage(1); }}
              placeholder="Search"
              className="pl-9 h-9 text-sm bg-background border-border/60"
            />
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <Select value={wfSort} onValueChange={(v) => setWfSort(v as "updated" | "name" | "created")}>
              <SelectTrigger className="h-9 w-[200px] text-sm border-border/60">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updated">Sort by last updated</SelectItem>
                <SelectItem value="name">Sort by name</SelectItem>
                <SelectItem value="created">Sort by created</SelectItem>
              </SelectContent>
            </Select>

            {/* Filter button */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon" className={cn("h-9 w-9 border-border/60", wfStatusFilter !== "all" && "border-primary text-primary")}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" /></svg>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-48 p-2">
                <p className="text-xs font-semibold text-muted-foreground mb-2 px-1">Filtrer par statut</p>
                {(["all", "active", "inactive", "error"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => { setWfStatusFilter(s); setWfPage(1); }}
                    className={cn(
                      "flex items-center justify-between w-full rounded-md px-2 py-1.5 text-sm transition-colors",
                      wfStatusFilter === s ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted text-foreground"
                    )}>
                    <span>{s === "all" ? "Tous" : s === "active" ? "Actifs" : s === "inactive" ? "Inactifs" : "Erreurs"}</span>
                    {s !== "all" && <span className="text-xs text-muted-foreground">{workflowItems.filter((w) => w.status === s).length}</span>}
                    {wfStatusFilter === s && <CheckIcon className="size-3.5" />}
                  </button>
                ))}
              </PopoverContent>
            </Popover>

            {/* List / Grid view toggle */}
            <div className="flex border rounded-md border-border/60 overflow-hidden">
              <button
                onClick={() => setWfView("list")}
                className={cn("h-9 w-9 flex items-center justify-center transition-colors", wfView === "list" ? "bg-muted" : "hover:bg-muted/50")}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/></svg>
              </button>
              <button
                onClick={() => setWfView("grid")}
                className={cn("h-9 w-9 flex items-center justify-center transition-colors border-l border-border/60", wfView === "grid" ? "bg-muted" : "hover:bg-muted/50")}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
              </button>
            </div>
          </div>
        </div>

        {/* Workflow list — n8n style cards */}
        {paginatedWorkflows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/60 py-16 text-center">
            <WorkflowIcon className="size-10 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-sm text-muted-foreground">Aucun workflow trouvé.</p>
          </div>
        ) : wfView === "list" ? (
          <div className="space-y-0">
            {paginatedWorkflows.map((wf) => (
              <div
                key={wf.id}
                onClick={() => setOpenedWorkflow(wf)}
                className="group flex items-center border border-border/50 rounded-xl px-5 py-4 mb-2 bg-card hover:shadow-md hover:border-primary/30 transition-all cursor-pointer">
                {/* Left: name + meta */}
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-foreground truncate">{wf.name}</p>
                  <div className="flex items-center gap-0 mt-1 text-[13px] text-muted-foreground">
                    <span>Last updated {wf.lastUpdated}</span>
                    <span className="mx-2">|</span>
                    <span>Created {wf.createdAt}</span>
                    {wf.tags.length > 0 && wf.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="ml-3 text-[11px] h-5 px-2 font-normal border-border/60">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
                {/* Right: three dots menu */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => e.stopPropagation()}
                      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-48 p-1.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="flex items-center gap-2.5 w-full rounded-md px-2.5 py-2 text-sm hover:bg-muted transition-colors"
                      onClick={(e) => { e.stopPropagation(); setOpenedWorkflow(wf); }}>
                      <ExternalLinkIcon className="size-3.5" />
                      Ouvrir Studio
                    </button>
                    <button
                      className="flex items-center gap-2.5 w-full rounded-md px-2.5 py-2 text-sm hover:bg-muted transition-colors"
                      onClick={(e) => { e.stopPropagation(); toast.info(`Duplication de "${wf.name}"...`); }}>
                      <CopyPlusIcon className="size-3.5" />
                      Dupliquer
                    </button>
                    <button
                      className="flex items-center gap-2.5 w-full rounded-md px-2.5 py-2 text-sm hover:bg-muted transition-colors"
                      onClick={(e) => { e.stopPropagation(); toast.info(`Renommage de "${wf.name}"...`); }}>
                      <PencilIcon className="size-3.5" />
                      Renommer
                    </button>
                    <button
                      className="flex items-center gap-2.5 w-full rounded-md px-2.5 py-2 text-sm hover:bg-muted transition-colors"
                      onClick={(e) => {
                        e.stopPropagation();
                        const matchingLog = executionLogs.find(
                          (l) => l.workflowName.includes(wf.name.split(" →")[0])
                        );
                        if (matchingLog) {
                          setActiveSection("historique");
                          setSelectedLog(matchingLog);
                        } else {
                          setActiveSection("historique");
                        }
                      }}>
                      <HistoryIcon className="size-3.5" />
                      Historique
                    </button>
                    <button
                      className="flex items-center gap-2.5 w-full rounded-md px-2.5 py-2 text-sm hover:bg-muted transition-colors"
                      onClick={(e) => { e.stopPropagation(); toast.info(`Export de "${wf.name}"...`); }}>
                      <DownloadIcon className="size-3.5" />
                      Exporter
                    </button>
                    <button
                      className="flex items-center gap-2.5 w-full rounded-md px-2.5 py-2 text-sm hover:bg-muted transition-colors"
                      onClick={(e) => { e.stopPropagation(); const wfData = getWorkflowNodes(wf.name); exportWorkflowToPDF(wf, wfData.nodes, wfData.edges); }}>
                      <FileTextIcon className="size-3.5" />
                      Exporter en PDF
                    </button>
                    <Separator className="my-1" />
                    <button
                      className="flex items-center gap-2.5 w-full rounded-md px-2.5 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                      onClick={(e) => { e.stopPropagation(); toast.error(`Suppression de "${wf.name}" (simulé)`); }}>
                      <Trash2Icon className="size-3.5" />
                      Supprimer
                    </button>
                  </PopoverContent>
                </Popover>
              </div>
            ))}
          </div>
        ) : (
          /* Grid view */
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {paginatedWorkflows.map((wf) => (
              <div
                key={wf.id}
                className="group border border-border/50 rounded-xl p-4 bg-card hover:shadow-md hover:border-border transition-all cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div className={cn(
                    "flex size-9 items-center justify-center rounded-lg",
                    wf.status === "active" ? "bg-green-100 dark:bg-green-900/30" : wf.status === "error" ? "bg-red-100 dark:bg-red-900/30" : "bg-muted"
                  )}>
                    <WorkflowIcon className={cn("size-4", wf.status === "active" ? "text-green-600" : wf.status === "error" ? "text-red-500" : "text-muted-foreground")} />
                  </div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()} className="h-7 w-7 text-muted-foreground">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-44 p-1.5" onClick={(e) => e.stopPropagation()}>
                      <button className="flex items-center gap-2 w-full rounded-md px-2 py-1.5 text-xs hover:bg-muted" onClick={(e) => { e.stopPropagation(); setOpenedWorkflow(wf); }}><ExternalLinkIcon className="size-3" />Ouvrir</button>
                      <button className="flex items-center gap-2 w-full rounded-md px-2 py-1.5 text-xs hover:bg-muted" onClick={(e) => { e.stopPropagation(); toast.info(`Duplication de "${wf.name}"...`); }}><CopyPlusIcon className="size-3" />Dupliquer</button>
                      <button className="flex items-center gap-2 w-full rounded-md px-2 py-1.5 text-xs hover:bg-muted" onClick={(e) => { e.stopPropagation(); const wfData = getWorkflowNodes(wf.name); exportWorkflowToPDF(wf, wfData.nodes, wfData.edges); }}><FileTextIcon className="size-3" />Exporter PDF</button>
                      <Separator className="my-1" />
                      <button className="flex items-center gap-2 w-full rounded-md px-2 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20" onClick={(e) => { e.stopPropagation(); toast.error(`Suppression (simulé)`); }}><Trash2Icon className="size-3" />Supprimer</button>
                    </PopoverContent>
                  </Popover>
                </div>
                <p className="text-sm font-semibold truncate mb-1">{wf.name}</p>
                <p className="text-[11px] text-muted-foreground">Updated {wf.lastUpdated}</p>
                <p className="text-[11px] text-muted-foreground">Created {wf.createdAt}</p>
                {wf.tags.length > 0 && (
                  <div className="flex gap-1 mt-2">
                    {wf.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-[10px] h-4 px-1.5 font-normal">{tag}</Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pagination footer — n8n style */}
        <div className="flex items-center justify-end gap-3 pt-4 pb-2">
          <span className="text-sm text-muted-foreground">
            Total {filteredWorkflows.length}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 text-muted-foreground"
              disabled={wfPage <= 1}
              onClick={() => setWfPage((p) => Math.max(1, p - 1))}>
              <ChevronRightIcon className="size-4 rotate-180" />
            </Button>
            {Array.from({ length: wfTotalPages }, (_, i) => i + 1).map((p) => (
              <Button
                key={p}
                variant={p === wfPage ? "outline" : "ghost"}
                size="icon"
                className={cn("h-8 w-8 text-sm", p === wfPage && "border-primary text-primary font-semibold")}
                onClick={() => setWfPage(p)}>
                {p}
              </Button>
            ))}
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 text-muted-foreground"
              disabled={wfPage >= wfTotalPages}
              onClick={() => setWfPage((p) => Math.min(wfTotalPages, p + 1))}>
              <ChevronRightIcon className="size-4" />
            </Button>
          </div>
          <Select value={String(wfPerPage)} onValueChange={(v) => { setWfPerPage(Number(v)); setWfPage(1); }}>
            <SelectTrigger className="h-8 w-[100px] text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10/page</SelectItem>
              <SelectItem value="20">20/page</SelectItem>
              <SelectItem value="50">50/page</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>}

      {/* Historique / Logs récents */}
      {activeSection === "historique" && <div id="section-historique" className="space-y-4 scroll-mt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HistoryIcon className="size-4 text-primary" />
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Historique des exécutions
            </p>
          </div>
          <Badge variant="outline" className="text-xs">
            {executionLogs.length} récentes
          </Badge>
        </div>

        {/* Filters bar */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            {logStatusFilters.map((f) => (
              <button
                key={f.id}
                onClick={() => setLogFilter(f.id)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                  logFilter === f.id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                )}>
                {f.label}
                {f.id !== "all" && (
                  <span className="ml-1 opacity-60">
                    {executionLogs.filter((l) =>
                      f.id === "success" ? l.status === "success" :
                      f.id === "error" ? l.status === "error" :
                      l.status === "running"
                    ).length}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="relative flex-1 min-w-[200px]">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Rechercher un workflow..."
              className="pl-9 h-8 text-xs"
            />
          </div>
        </div>

        {/* Logs list */}
        <div className="space-y-2">
          {filteredLogs.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-sm text-muted-foreground">Aucune exécution trouvée.</p>
              </CardContent>
            </Card>
          ) : (
            filteredLogs.map((log) => (
              <Card
                key={log.id}
                className={cn(
                  "cursor-pointer transition-all hover:shadow-sm",
                  log.status === "error" && "border-red-200/50 hover:border-red-300",
                  log.status === "running" && "border-blue-200/50 hover:border-blue-300"
                )}
                onClick={() => setSelectedLog(log)}>
                <CardContent className="flex items-center justify-between py-3 px-5">
                  <div className="flex items-center gap-4">
                    <div
                      className={cn(
                        "flex size-8 items-center justify-center rounded-lg",
                        log.status === "success" && "bg-green-100 dark:bg-green-900/30",
                        log.status === "error" && "bg-red-100 dark:bg-red-900/30",
                        log.status === "running" && "bg-blue-100 dark:bg-blue-900/30"
                      )}>
                      {log.status === "success" && <CircleCheckIcon className="size-3.5 text-green-600" />}
                      {log.status === "error" && <CircleXIcon className="size-3.5 text-red-500" />}
                      {log.status === "running" && <Loader2Icon className="size-3.5 text-blue-500 animate-spin" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{log.workflowName}</p>
                      <p className="text-xs text-muted-foreground">
                        {log.trigger} · {log.startedAt}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground font-mono">{log.duration}</span>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px]",
                        log.status === "success" && "text-green-600 border-green-200",
                        log.status === "error" && "text-red-500 border-red-200",
                        log.status === "running" && "text-blue-500 border-blue-200"
                      )}>
                      {log.status === "success" && "Succès"}
                      {log.status === "error" && "Erreur"}
                      {log.status === "running" && "En cours"}
                    </Badge>
                    <ExternalLinkIcon className="size-3.5 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>}

      {/* Mode test / Sandbox — REMOVED */}
      {false && <div id="section-sandbox" className="space-y-4 scroll-mt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FlaskConicalIcon className="size-4 text-primary" />
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Mode test / Sandbox
            </p>
          </div>
          <Badge variant="outline" className="text-xs text-amber-600 border-amber-200 bg-amber-50">
            Données fictives
          </Badge>
        </div>

        <Card className="border-dashed border-amber-200/60 bg-amber-50/20 dark:bg-amber-950/5">
          <CardContent className="py-4 space-y-1.5">
            <div className="flex items-center gap-2">
              <TestTubeDiagonalIcon className="size-4 text-amber-600" />
              <p className="text-sm font-semibold">Testez vos workflows sans risque</p>
            </div>
            <p className="text-xs text-muted-foreground">
              Exécutez un workflow avec des données fictives pour vérifier chaque étape avant de l&apos;activer en production.
            </p>
          </CardContent>
        </Card>

        <div className="grid gap-3 md:grid-cols-2">
          {sandboxWorkflows.map((wf) => (
            <Card
              key={wf.id}
              className="cursor-pointer transition-all hover:shadow-md hover:border-primary/30 group"
              onClick={() => openSandbox(wf.id)}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
                    <FlaskConicalIcon className="size-4 text-amber-600" />
                  </div>
                  <Badge variant="outline" className="text-[10px] px-1.5">
                    {wf.steps.length} étapes
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-semibold group-hover:text-primary transition-colors">
                    {wf.name}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Déclencheur : {wf.trigger}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5">
                    {wf.steps.map((_, i) => (
                      <div key={i} className="size-1.5 rounded-full bg-muted-foreground/30" />
                    ))}
                  </div>
                  <span className="text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1">
                    Lancer le test <ChevronRightIcon className="size-3" />
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>}

      {/* Mes règles QUAND → SI → ALORS */}
      {activeSection === "regles" && <div id="section-regles" className="space-y-4 scroll-mt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SplitIcon className="size-4 text-primary" />
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Mes règles
            </p>
            <Badge variant="outline" className="text-xs">
              {savedRules.length} règle{savedRules.length > 1 ? "s" : ""}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
          </div>
        </div>

        {savedRules.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-8 text-center space-y-3">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10">
                <WandSparklesIcon className="size-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold">Aucune règle créée</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Créez votre première règle QUAND → SI → ALORS pour automatiser vos workflows sans code.
                </p>
              </div>
              <Button size="sm" onClick={() => setShowBuilder(true)}>
                <PlusIcon className="size-3.5" />
                Créer une règle
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {savedRules.map((rule) => (
              <Card
                key={rule.id}
                className={cn(
                  "transition-all",
                  !rule.active && "opacity-50"
                )}>
                <CardContent className="flex items-center justify-between py-3 px-5">
                  <div className="flex items-center gap-4">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
                      <SplitIcon className="size-3.5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{rule.name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <Badge variant="outline" className="text-[10px] px-1.5 bg-blue-50 text-blue-600 border-blue-200">
                          QUAND {rule.triggerLabel}
                        </Badge>
                        {rule.conditions.map((c, i) => (
                          <Badge key={i} variant="outline" className="text-[10px] px-1.5 bg-amber-50 text-amber-600 border-amber-200">
                            {conditionFields.find((f) => f.value === c.field)?.label ?? c.field} {c.operator === "equals" ? "=" : c.operator === "not_equals" ? "≠" : c.operator === "greater" ? ">" : c.operator === "less" ? "<" : c.operator} {c.value}
                          </Badge>
                        ))}
                        <ArrowRightIcon className="size-3 text-muted-foreground" />
                        {rule.actions.map((a, i) => (
                          <Badge key={i} variant="outline" className="text-[10px] px-1.5 bg-green-50 text-green-600 border-green-200">
                            {actionTypes.find((t) => t.value === a.type)?.label ?? a.type}{a.target ? ` → ${a.target}` : ""}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {/* Collaboration avatars */}
                    {(() => {
                      const shared = sharedRules.find((s) => s.ruleId === rule.id);
                      if (!shared || shared.sharedWith.length === 0) return null;
                      return (
                        <div className="flex items-center -space-x-1.5 mr-1">
                          {shared.sharedWith.slice(0, 3).map((u, i) => (
                            <div
                              key={i}
                              className="flex size-5 items-center justify-center rounded-full bg-primary/10 border-2 border-background text-[8px] font-bold text-primary"
                              title={`${u.name} (${u.role})`}>
                              {u.avatar}
                            </div>
                          ))}
                          {shared.comments.length > 0 && (
                            <div className="flex items-center gap-0.5 ml-2 text-[10px] text-muted-foreground">
                              <MessageCircleIcon className="size-3" />
                              {shared.comments.length}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                    <span className="text-[10px] text-muted-foreground">{rule.createdAt}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-muted-foreground hover:text-primary"
                      title="Visualiser le flux"
                      onClick={() => handleViewRuleFlow(rule)}>
                      <EyeIcon className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-muted-foreground hover:text-primary"
                      onClick={() => handleEditRule(rule)}>
                      <PencilIcon className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-muted-foreground hover:text-primary"
                      onClick={(e) => { e.stopPropagation(); openShareDialog(rule.id); }}>
                      <Share2Icon className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-muted-foreground hover:text-primary"
                      title="Exporter cette règle"
                      onClick={() => handleExportSingleRule(rule)}>
                      <DownloadIcon className="size-3.5" />
                    </Button>
                    <button
                      onClick={() => toggleRule(rule.id)}
                      className={cn(
                        "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                        rule.active ? "bg-primary" : "bg-muted"
                      )}>
                      <span
                        className={cn(
                          "inline-block size-3.5 rounded-full bg-white transition-transform shadow-sm",
                          rule.active ? "translate-x-[18px]" : "translate-x-[3px]"
                        )}
                      />
                    </button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-muted-foreground hover:text-red-500"
                      onClick={() => deleteRule(rule.id)}>
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}

            <button
              onClick={() => setShowBuilder(true)}
              className="flex items-center gap-2 rounded-lg border border-dashed px-4 py-3 text-xs text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all w-full justify-center">
              <CopyPlusIcon className="size-3.5" />
              Ajouter une règle
            </button>
          </div>
        )}
      </div>}

      {/* Log detail dialog — drill-down */}
      <Dialog
        open={!!selectedLog}
        onOpenChange={(open) => { if (!open) { setSelectedLog(null); setExpandedSteps(new Set()); } }}>
        {selectedLog && (
          <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl",
                    selectedLog.status === "success" && "bg-green-100 dark:bg-green-900/30",
                    selectedLog.status === "error" && "bg-red-100 dark:bg-red-900/30",
                    selectedLog.status === "running" && "bg-blue-100 dark:bg-blue-900/30"
                  )}>
                  {selectedLog.status === "success" && <CircleCheckIcon className="size-5 text-green-600" />}
                  {selectedLog.status === "error" && <CircleXIcon className="size-5 text-red-500" />}
                  {selectedLog.status === "running" && <Loader2Icon className="size-5 text-blue-500 animate-spin" />}
                </div>
                <div>
                  <DialogTitle>{selectedLog.workflowName}</DialogTitle>
                  <DialogDescription>
                    {selectedLog.startedAt} · Durée totale : {selectedLog.duration}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto space-y-4 pt-2 pr-1">
              {/* Status badges */}
              <div className="flex items-center gap-2 flex-wrap">
                <Badge
                  className={cn(
                    selectedLog.status === "success" && "bg-green-600 text-white",
                    selectedLog.status === "error" && "bg-red-500 text-white",
                    selectedLog.status === "running" && "bg-blue-500 text-white"
                  )}>
                  {selectedLog.status === "success" && "Succès"}
                  {selectedLog.status === "error" && "Erreur"}
                  {selectedLog.status === "running" && "En cours"}
                </Badge>
                <Badge variant="outline">{selectedLog.trigger}</Badge>
                <Badge variant="outline">{selectedLog.service}</Badge>
                {selectedLog.steps && (
                  <Badge variant="outline" className="text-muted-foreground">
                    {selectedLog.steps.length} étapes
                  </Badge>
                )}
              </div>

              {/* ── Step-by-step timeline ── */}
              {selectedLog.steps && selectedLog.steps.length > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Détail de l&apos;exécution
                    </p>
                    <button
                      onClick={() => {
                        if (expandedSteps.size === selectedLog.steps!.length) {
                          setExpandedSteps(new Set());
                        } else {
                          setExpandedSteps(new Set(selectedLog.steps!.map(s => s.id)));
                        }
                      }}
                      className="text-[10px] text-muted-foreground hover:text-foreground transition-colors">
                      {expandedSteps.size === selectedLog.steps.length ? "Tout réduire" : "Tout déplier"}
                    </button>
                  </div>

                  <div className="relative">
                    {selectedLog.steps.map((step, idx) => {
                      const isExpanded = expandedSteps.has(step.id);
                      const isLast = idx === selectedLog.steps!.length - 1;
                      const stepColor = step.status === "success" ? "text-green-600" :
                        step.status === "error" ? "text-red-500" :
                        step.status === "running" ? "text-blue-500" :
                        "text-gray-400";
                      const stepBg = step.status === "success" ? "bg-green-100 dark:bg-green-900/30" :
                        step.status === "error" ? "bg-red-100 dark:bg-red-900/30" :
                        step.status === "running" ? "bg-blue-100 dark:bg-blue-900/30" :
                        "bg-gray-100 dark:bg-gray-800/30";
                      const lineBg = step.status === "success" ? "bg-green-300 dark:bg-green-700" :
                        step.status === "error" ? "bg-red-300 dark:bg-red-700" :
                        step.status === "running" ? "bg-blue-300 dark:bg-blue-700" :
                        "bg-gray-200 dark:bg-gray-700";
                      const typeBadge = step.type === "trigger" ? { label: "QUAND", bg: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400" } :
                        step.type === "condition" ? { label: "SI", bg: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400" } :
                        { label: "ALORS", bg: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400" };

                      return (
                        <div key={step.id} className="relative flex gap-3">
                          {/* Timeline line */}
                          <div className="flex flex-col items-center">
                            <div className={cn("flex size-7 items-center justify-center rounded-full shrink-0", stepBg)}>
                              {step.status === "success" && <CheckIcon className={cn("size-3.5", stepColor)} />}
                              {step.status === "error" && <CircleXIcon className={cn("size-3.5", stepColor)} />}
                              {step.status === "running" && <Loader2Icon className={cn("size-3.5 animate-spin", stepColor)} />}
                              {step.status === "skipped" && <SkipForwardIcon className={cn("size-3.5", stepColor)} />}
                            </div>
                            {!isLast && <div className={cn("w-0.5 flex-1 min-h-[12px]", lineBg)} />}
                          </div>

                          {/* Step content */}
                          <div className={cn("flex-1 pb-3", !isLast && "pb-3")}>
                            <button
                              onClick={() => {
                                setExpandedSteps(prev => {
                                  const next = new Set(prev);
                                  if (next.has(step.id)) next.delete(step.id);
                                  else next.add(step.id);
                                  return next;
                                });
                              }}
                              className="w-full text-left group">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium group-hover:text-primary transition-colors">{step.name}</span>
                                <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded", typeBadge.bg)}>{typeBadge.label}</span>
                                <span className="text-[11px] text-muted-foreground font-mono ml-auto">{step.duration}</span>
                                {(step.input || step.output || step.errorMessage) && (
                                  <ChevronDownIcon className={cn("size-3.5 text-muted-foreground transition-transform", isExpanded && "rotate-180")} />
                                )}
                              </div>
                            </button>

                            {/* Error on step */}
                            {step.errorMessage && (
                              <div className="mt-2 rounded-lg border border-red-200 bg-red-50/50 dark:bg-red-950/10 p-3">
                                <div className="flex items-start gap-2">
                                  <AlertCircleIcon className="size-3.5 text-red-500 shrink-0 mt-0.5" />
                                  <p className="text-xs text-red-600 dark:text-red-400/80">{step.errorMessage}</p>
                                </div>
                              </div>
                            )}

                            {/* Skipped message */}
                            {step.status === "skipped" && (
                              <p className="text-xs text-muted-foreground italic mt-1">Ignoré — étape précédente en erreur</p>
                            )}

                            {/* Expanded Input / Output */}
                            {isExpanded && (step.input || step.output) && (
                              <div className="mt-2 space-y-2">
                                {step.input && (
                                  <div className="space-y-1">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Input</p>
                                    <pre className="rounded-lg border bg-muted/30 p-2.5 text-[11px] font-mono overflow-x-auto leading-relaxed">{step.input}</pre>
                                  </div>
                                )}
                                {step.output && (
                                  <div className="space-y-1">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Output</p>
                                    <pre className="rounded-lg border bg-muted/30 p-2.5 text-[11px] font-mono overflow-x-auto leading-relaxed">{step.output}</pre>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Global error (fallback if no steps) */}
              {selectedLog.errorMessage && (!selectedLog.steps || selectedLog.steps.length === 0) && (
                <div className="rounded-lg border border-red-200 bg-red-50/50 dark:bg-red-950/10 p-4">
                  <div className="flex items-start gap-2">
                    <AlertCircleIcon className="size-4 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-red-700 dark:text-red-400">Message d&apos;erreur</p>
                      <p className="text-xs text-red-600 dark:text-red-400/80 mt-1">{selectedLog.errorMessage}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer actions */}
            <div className="flex items-center gap-3 pt-3 border-t shrink-0">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => { setSelectedLog(null); setExpandedSteps(new Set()); }}>
                Fermer
              </Button>
              {selectedLog.status === "error" && (
                <Button
                  className="flex-1"
                  onClick={() => {
                    setSelectedLog(null);
                    setExpandedSteps(new Set());
                    toast.success("Workflow relancé");
                  }}>
                  <PlayIcon className="size-4" />
                  Relancer
                </Button>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* Templates section — HIDDEN */}
      {false && <div id="section-templates" className="space-y-4 scroll-mt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SparklesIcon className="size-4 text-primary" />
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Workflows prédéfinis
            </p>
          </div>
          <Badge variant="outline" className="text-xs">
            {workflowTemplates.length} templates
          </Badge>
        </div>

        {/* Category filter */}
        <div className="flex items-center gap-2 flex-wrap">
          {templateCategories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                activeCategory === cat.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              )}>
              {cat.label}
              {cat.id !== "all" && (
                <span className="ml-1 opacity-60">
                  {workflowTemplates.filter((t) => t.category === cat.id).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Templates grid */}
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map((tpl) => (
            <Card
              key={tpl.id}
              className="cursor-pointer transition-all hover:shadow-md hover:border-primary/30 group"
              onClick={() => setSelectedTemplate(tpl)}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div
                    className={cn(
                      "flex size-10 items-center justify-center rounded-xl",
                      tpl.iconBg
                    )}>
                    {tpl.icon}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {tpl.popular && (
                      <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0 text-[10px] px-1.5">
                        Populaire
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-[10px] px-1.5">
                      {tpl.categoryLabel}
                    </Badge>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-semibold group-hover:text-primary transition-colors">
                    {tpl.name}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {tpl.description}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <ClockIcon className="size-3" />
                    {tpl.estimatedTime}
                  </div>
                  <span className="text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1">
                    Voir le détail <ArrowRightIcon className="size-3" />
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>}

      {/* Documentation intégrée — HIDDEN */}
      {false && <div id="section-documentation" className="space-y-4 scroll-mt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpenIcon className="size-4 text-primary" />
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Documentation &amp; Guides
            </p>
          </div>
          <Badge variant="outline" className="text-xs">
            {docGuides.length} guides
          </Badge>
        </div>

        {/* Doc category filter */}
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { id: "all" as const, label: "Tous" },
            { id: "connexion" as const, label: "Connexion" },
            { id: "webhooks" as const, label: "Webhooks" },
            { id: "regles" as const, label: "Règles" },
            { id: "bonnes-pratiques" as const, label: "Bonnes pratiques" }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setDocFilter(cat.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                docFilter === cat.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              )}>
              {cat.label}
            </button>
          ))}
        </div>

        {/* Doc grid */}
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filteredDocs.map((doc) => (
            <Card
              key={doc.id}
              className="cursor-pointer transition-all hover:shadow-md hover:border-primary/30 group"
              onClick={() => { setSelectedDoc(doc); setShowDocDialog(true); }}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className={cn(
                    "flex size-9 items-center justify-center rounded-lg",
                    doc.category === "connexion" ? "bg-blue-100 dark:bg-blue-900/30" :
                    doc.category === "webhooks" ? "bg-purple-100 dark:bg-purple-900/30" :
                    doc.category === "regles" ? "bg-amber-100 dark:bg-amber-900/30" :
                    "bg-green-100 dark:bg-green-900/30"
                  )}>
                    {doc.category === "connexion" && <GlobeIcon className="size-4 text-blue-600" />}
                    {doc.category === "webhooks" && <LinkIcon className="size-4 text-purple-600" />}
                    {doc.category === "regles" && <SplitIcon className="size-4 text-amber-600" />}
                    {doc.category === "bonnes-pratiques" && <LightbulbIcon className="size-4 text-green-600" />}
                  </div>
                  <Badge variant="outline" className="text-[10px] px-1.5">
                    {doc.categoryLabel}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-semibold group-hover:text-primary transition-colors">
                    {doc.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {doc.description}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <ClockIcon className="size-3" />
                    {doc.readTime} de lecture
                  </div>
                  <span className="text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1">
                    Lire <ChevronRightIcon className="size-3" />
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>}

      {/* Template detail dialog */}
      <Dialog
        open={!!selectedTemplate}
        onOpenChange={(open) => !open && setSelectedTemplate(null)}>
        {selectedTemplate && (
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl",
                    selectedTemplate.iconBg
                  )}>
                  {selectedTemplate.icon}
                </div>
                <div>
                  <DialogTitle>{selectedTemplate.name}</DialogTitle>
                  <DialogDescription className="mt-0.5">
                    {selectedTemplate.categoryLabel} · {selectedTemplate.estimatedTime} de configuration
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              <p className="text-sm text-muted-foreground">
                {selectedTemplate.description}
              </p>

              <Separator />

              {/* Trigger */}
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Déclencheur
                </p>
                <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-4 py-3">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
                    <ZapIcon className="size-4 text-primary" />
                  </div>
                  <p className="text-sm font-medium">{selectedTemplate.trigger}</p>
                </div>
              </div>

              {/* Arrow */}
              <div className="flex justify-center">
                <ArrowDownIcon className="size-4 text-muted-foreground" />
              </div>

              {/* Actions */}
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Actions ({selectedTemplate.actions.length})
                </p>
                <div className="space-y-2">
                  {selectedTemplate.actions.map((action, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-lg border px-4 py-3">
                      <div className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary shrink-0">
                        {i + 1}
                      </div>
                      <p className="text-sm">{action}</p>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              <div className="flex items-center gap-3">
                <Button
                  className="flex-1"
                  onClick={() => handleActivateTemplate(selectedTemplate)}
                  disabled={activatingId === selectedTemplate.id}>
                  {activatingId === selectedTemplate.id ? (
                    <>
                      <Loader2Icon className="size-4 animate-spin" />
                      Activation en cours...
                    </>
                  ) : (
                    <>
                      <PlayIcon className="size-4" />
                      Activer ce workflow
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setSelectedTemplate(null)}>
                  Annuler
                </Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* Sandbox test dialog */}
      <Dialog open={showSandbox} onOpenChange={(open) => !open && closeSandbox()}>
        {sandboxWorkflowId && (() => {
          const wf = sandboxWorkflows.find((w) => w.id === sandboxWorkflowId);
          if (!wf) return null;
          const allSuccess = sandboxSteps.every((s) => s.status === "success");
          const totalDuration = sandboxSteps
            .filter((s) => s.duration)
            .reduce((acc, s) => acc + parseFloat(s.duration ?? "0"), 0);

          return (
            <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/30">
                    <FlaskConicalIcon className="size-5 text-amber-600" />
                  </div>
                  <div>
                    <DialogTitle>Sandbox : {wf.name}</DialogTitle>
                    <DialogDescription>
                      Test avec données fictives · {wf.steps.length} étapes
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-5 pt-2">
                {/* Sample input */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Données d&apos;entrée (fictives)
                    </p>
                    <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-200">
                      Modifiable
                    </Badge>
                  </div>
                  <textarea
                    value={sandboxInput}
                    onChange={(e) => setSandboxInput(e.target.value)}
                    rows={5}
                    className="w-full rounded-lg border bg-muted/30 p-3 text-xs font-mono resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    disabled={sandboxRunning}
                  />
                </div>

                <Separator />

                {/* Steps visualization */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Étapes d&apos;exécution
                  </p>
                  <div className="space-y-0">
                    {sandboxSteps.map((step, idx) => (
                      <div key={step.id}>
                        <div
                          className={cn(
                            "flex items-start gap-3 rounded-lg p-3 transition-all",
                            step.status === "running" && "bg-blue-50/50 dark:bg-blue-950/10",
                            step.status === "success" && "bg-green-50/30 dark:bg-green-950/5",
                            step.status === "error" && "bg-red-50/50 dark:bg-red-950/10"
                          )}>
                          {/* Step indicator */}
                          <div className="flex flex-col items-center gap-1 pt-0.5">
                            <div
                              className={cn(
                                "flex size-7 items-center justify-center rounded-full border-2 transition-all",
                                step.status === "pending" && "border-muted bg-muted/50",
                                step.status === "running" && "border-blue-400 bg-blue-100 dark:bg-blue-900/30",
                                step.status === "success" && "border-green-400 bg-green-100 dark:bg-green-900/30",
                                step.status === "error" && "border-red-400 bg-red-100 dark:bg-red-900/30"
                              )}>
                              {step.status === "pending" && (
                                <span className="text-[10px] font-bold text-muted-foreground">{idx + 1}</span>
                              )}
                              {step.status === "running" && (
                                <Loader2Icon className="size-3.5 text-blue-500 animate-spin" />
                              )}
                              {step.status === "success" && (
                                <CircleCheckIcon className="size-3.5 text-green-600" />
                              )}
                              {step.status === "error" && (
                                <CircleXIcon className="size-3.5 text-red-500" />
                              )}
                            </div>
                            {idx < sandboxSteps.length - 1 && (
                              <div
                                className={cn(
                                  "w-0.5 h-4 rounded-full transition-colors",
                                  step.status === "success" ? "bg-green-300" : "bg-muted"
                                )}
                              />
                            )}
                          </div>

                          {/* Step content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className={cn(
                                  "text-sm font-medium",
                                  step.status === "pending" && "text-muted-foreground",
                                  step.status === "running" && "text-blue-700 dark:text-blue-400",
                                  step.status === "success" && "text-green-700 dark:text-green-400"
                                )}>
                                {step.label}
                              </p>
                              {step.duration && (
                                <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                                  {step.duration}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {step.description}
                            </p>
                            {step.output && (
                              <div className="mt-1.5 rounded border bg-muted/30 px-2.5 py-1.5 text-[11px] font-mono text-green-700 dark:text-green-400">
                                {step.output}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Summary when done */}
                {sandboxDone && allSuccess && (
                  <>
                    <Separator />
                    <Card className="border-green-200 bg-green-50/50 dark:bg-green-950/10">
                      <CardContent className="py-3 flex items-center gap-3">
                        <CircleCheckIcon className="size-5 text-green-600 shrink-0" />
                        <div>
                          <p className="text-sm font-semibold text-green-800 dark:text-green-400">
                            Test réussi — toutes les étapes sont passées
                          </p>
                          <p className="text-xs text-green-700/70 dark:text-green-500/70 mt-0.5">
                            {sandboxSteps.length} étapes · Durée totale : {totalDuration.toFixed(0)}ms · Aucune erreur
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}

                <Separator />

                {/* Actions */}
                <div className="flex items-center gap-3">
                  {!sandboxDone ? (
                    <Button
                      className="flex-1"
                      onClick={runSandbox}
                      disabled={sandboxRunning}>
                      {sandboxRunning ? (
                        <>
                          <Loader2Icon className="size-4 animate-spin" />
                          Exécution en cours...
                        </>
                      ) : (
                        <>
                          <PlayIcon className="size-4" />
                          Lancer le test
                        </>
                      )}
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={runSandbox}>
                        <RotateCcwIcon className="size-4" />
                        Relancer
                      </Button>
                      <Button
                        className="flex-1"
                        onClick={() => {
                          closeSandbox();
                          toast.success("Workflow prêt à être activé en production");
                        }}>
                        <ZapIcon className="size-4" />
                        Activer en production
                      </Button>
                    </>
                  )}
                  <Button variant="outline" onClick={closeSandbox}>
                    Fermer
                  </Button>
                </div>
              </div>
            </DialogContent>
          );
        })()}
      </Dialog>

      {/* Import rules dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
                <UploadIcon className="size-5 text-primary" />
              </div>
              <div>
                <DialogTitle>Importer des règles</DialogTitle>
                <DialogDescription>
                  Collez le JSON exporté depuis Jaido ou un fichier compatible
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">JSON des règles</label>
              <textarea
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                rows={10}
                placeholder={'{\n  "version": "1.0",\n  "rules": [\n    {\n      "name": "Ma règle",\n      "trigger": "new_contact",\n      ...\n    }\n  ]\n}'}
                className="w-full rounded-lg border bg-muted/30 p-3 text-xs font-mono resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                disabled={isImporting}
              />
            </div>

            <Card className="bg-muted/30">
              <CardContent className="py-3 flex items-start gap-2">
                <FileJsonIcon className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                <div className="text-xs text-muted-foreground">
                  <p className="font-medium">Format accepté</p>
                  <p className="mt-0.5">
                    JSON exporté via le bouton &quot;Exporter&quot; de Jaido, ou un tableau de règles au format compatible.
                    Les règles importées seront <span className="font-semibold">désactivées par défaut</span>.
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center gap-3">
              <Button
                className="flex-1"
                onClick={handleImportRules}
                disabled={isImporting || !importJson.trim()}>
                {isImporting ? (
                  <>
                    <Loader2Icon className="size-4 animate-spin" />
                    Import en cours...
                  </>
                ) : (
                  <>
                    <UploadIcon className="size-4" />
                    Importer
                  </>
                )}
              </Button>
              <Button variant="outline" onClick={() => { setShowImportDialog(false); setImportJson(""); }}>
                Annuler
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share / Collaboration dialog */}
      <Dialog open={showShareDialog} onOpenChange={(open) => { if (!open) setShowShareDialog(false); }}>
        {shareRuleId && (() => {
          const rule = savedRules.find((r) => r.id === shareRuleId);
          const shared = sharedRules.find((s) => s.ruleId === shareRuleId);
          if (!rule) return null;

          return (
            <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
                    <Share2Icon className="size-5 text-primary" />
                  </div>
                  <div>
                    <DialogTitle>Partager &quot;{rule.name}&quot;</DialogTitle>
                    <DialogDescription>
                      Collaborez sur cette règle avec votre équipe
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-5 pt-2">
                {/* Owner */}
                <div className="flex items-center gap-3">
                  <div className="flex size-8 items-center justify-center rounded-full bg-primary text-white text-xs font-bold">
                    AM
                  </div>
                  <div>
                    <p className="text-sm font-medium">{shared?.owner ?? "Alice Martin"}</p>
                    <p className="text-[10px] text-muted-foreground">Propriétaire</p>
                  </div>
                </div>

                <Separator />

                {/* Add collaborator */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Ajouter un membre
                  </p>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
                      <Input
                        value={shareMemberSearch}
                        onChange={(e) => {
                          setShareMemberSearch(e.target.value);
                          setSelectedMember(null);
                          setShowMemberDropdown(true);
                        }}
                        onFocus={() => setShowMemberDropdown(true)}
                        placeholder="Rechercher un membre..."
                        className="h-8 text-xs pl-8"
                      />
                      {/* Member dropdown */}
                      {showMemberDropdown && !selectedMember && (
                        <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-background border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                          {shareableMembers.length > 0 ? (
                            shareableMembers.map((m) => (
                              <button
                                key={m.id}
                                onClick={() => handleSelectMember(m)}
                                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-muted/60 transition-colors text-left"
                              >
                                <div className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary shrink-0">
                                  {m.avatar}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-medium truncate">{m.firstName} {m.lastName}</p>
                                  <p className="text-[10px] text-muted-foreground">{m.role}</p>
                                </div>
                              </button>
                            ))
                          ) : (
                            <div className="px-3 py-4 text-center">
                              <p className="text-xs text-muted-foreground">Aucun membre trouvé</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <Select value={shareRole} onValueChange={(v) => setShareRole(v as "viewer" | "editor")}>
                      <SelectTrigger className="w-28 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="viewer">Lecteur</SelectItem>
                        <SelectItem value="editor">Éditeur</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button size="sm" className="h-8" onClick={handleShareRule} disabled={!selectedMember}>
                      <UserPlusIcon className="size-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Current collaborators */}
                {shared && shared.sharedWith.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Collaborateurs ({shared.sharedWith.length})
                    </p>
                    <div className="space-y-1.5">
                      {shared.sharedWith.map((user, i) => (
                        <div key={i} className="flex items-center justify-between rounded-lg border px-3 py-2">
                          <div className="flex items-center gap-2.5">
                            <div className="flex size-7 items-center justify-center rounded-full bg-muted text-[10px] font-bold">
                              {user.avatar}
                            </div>
                            <span className="text-xs font-medium">{user.name}</span>
                          </div>
                          <Badge variant="outline" className={cn(
                            "text-[10px]",
                            user.role === "editor" ? "text-blue-600 border-blue-200" : "text-muted-foreground"
                          )}>
                            {user.role === "editor" ? "Éditeur" : "Lecteur"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Separator />

                {/* Comments */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Commentaires {shared && shared.comments.length > 0 && `(${shared.comments.length})`}
                  </p>

                  {shared && shared.comments.length > 0 ? (
                    <div className="space-y-3 max-h-48 overflow-y-auto">
                      {shared.comments.map((comment) => (
                        <div key={comment.id} className="flex gap-2.5">
                          <div className="flex size-7 items-center justify-center rounded-full bg-muted text-[10px] font-bold shrink-0">
                            {comment.avatar}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium">{comment.author}</span>
                              <span className="text-[10px] text-muted-foreground">{comment.date}</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">{comment.text}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">Aucun commentaire pour le moment.</p>
                  )}

                  {/* New comment input */}
                  <div className="flex items-center gap-2">
                    <Input
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Ajouter un commentaire..."
                      className="flex-1 h-8 text-xs"
                      onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
                    />
                    <Button
                      size="sm"
                      className="h-8"
                      onClick={handleAddComment}
                      disabled={!newComment.trim()}>
                      <SendIcon className="size-3.5" />
                    </Button>
                  </div>
                </div>

                <Separator />

                <Button variant="outline" className="w-full" onClick={() => setShowShareDialog(false)}>
                  Fermer
                </Button>
              </div>
            </DialogContent>
          );
        })()}
      </Dialog>

      {/* Documentation detail dialog */}
      <Dialog open={showDocDialog} onOpenChange={(open) => { if (!open) { setShowDocDialog(false); setSelectedDoc(null); } }}>
        {selectedDoc && (
          <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className={cn(
                  "flex size-10 items-center justify-center rounded-xl",
                  selectedDoc.category === "connexion" ? "bg-blue-100 dark:bg-blue-900/30" :
                  selectedDoc.category === "webhooks" ? "bg-purple-100 dark:bg-purple-900/30" :
                  selectedDoc.category === "regles" ? "bg-amber-100 dark:bg-amber-900/30" :
                  "bg-green-100 dark:bg-green-900/30"
                )}>
                  {selectedDoc.category === "connexion" && <GlobeIcon className="size-5 text-blue-600" />}
                  {selectedDoc.category === "webhooks" && <LinkIcon className="size-5 text-purple-600" />}
                  {selectedDoc.category === "regles" && <SplitIcon className="size-5 text-amber-600" />}
                  {selectedDoc.category === "bonnes-pratiques" && <LightbulbIcon className="size-5 text-green-600" />}
                </div>
                <div>
                  <DialogTitle>{selectedDoc.title}</DialogTitle>
                  <DialogDescription>
                    {selectedDoc.categoryLabel} · {selectedDoc.readTime} de lecture
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-5 pt-2">
              <p className="text-sm text-muted-foreground">{selectedDoc.description}</p>

              <Separator />

              {/* Steps */}
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Étapes ({selectedDoc.steps.length})
                </p>
                <div className="space-y-2">
                  {selectedDoc.steps.map((step, i) => (
                    <div key={i} className="flex items-start gap-3 rounded-lg border px-4 py-3">
                      <div className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary shrink-0 mt-0.5">
                        {i + 1}
                      </div>
                      <p className="text-sm">{step}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tips */}
              {selectedDoc.tips.length > 0 && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <LightbulbIcon className="size-4 text-amber-500" />
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Astuces
                      </p>
                    </div>
                    <div className="space-y-2">
                      {selectedDoc.tips.map((tip, i) => (
                        <Card key={i} className="bg-amber-50/50 dark:bg-amber-950/10 border-amber-200/50">
                          <CardContent className="py-2.5 px-4 flex items-start gap-2">
                            <LightbulbIcon className="size-3.5 text-amber-500 shrink-0 mt-0.5" />
                            <p className="text-xs">{tip}</p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <Separator />

              <Button variant="outline" className="w-full" onClick={() => { setShowDocDialog(false); setSelectedDoc(null); }}>
                Fermer
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* Rule builder dialog */}
      <Dialog open={showBuilder} onOpenChange={(open) => !open && resetBuilder()}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
          <DialogHeader className="shrink-0">
            <div className="flex items-center gap-3">
              <div className={cn(
                "flex size-10 items-center justify-center rounded-xl",
                builderMode === "chat" ? "bg-gradient-to-br from-primary/20 to-violet-500/20" : "bg-primary/10"
              )}>
                {builderMode === "chat" ? <SparklesIcon className="size-5 text-primary" /> : <WandSparklesIcon className="size-5 text-primary" />}
              </div>
              <div>
                <DialogTitle>
                  {editingRuleId ? "Modifier la règle" : builderMode === "chat" ? "Constructeur intelligent" : "Constructeur de règle"}
                </DialogTitle>
                <DialogDescription>
                  {editingRuleId
                    ? "Modifiez les paramètres de votre règle"
                    : builderMode === "chat"
                      ? "Décrivez votre besoin en langage naturel, l'IA s'occupe du reste"
                      : "Créez une règle QUAND → SI → ALORS sans code"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* ===== CHAT MODE ===== */}
          {builderMode === "chat" ? (
            <div className="flex flex-col flex-1 min-h-0">
              {/* Chat messages area */}
              <div className="flex-1 overflow-y-auto space-y-4 py-3 min-h-[300px] px-1">
                {chatMessages.map((msg, msgIdx) => {
                  const isActiveQuestion = msg.type === "question"
                    && !chatMessages.slice(msgIdx + 1).some(m => m.role === "user")
                    && !ruleReady && !isAiThinking;
                  return (
                  <div key={msg.id}>
                    {msg.role === "assistant" ? (
                      <div className="flex items-start gap-2.5">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/15 to-violet-500/15 mt-0.5">
                          <SparklesIcon className="size-3.5 text-primary" />
                        </div>
                        <div className="space-y-2 flex-1 min-w-0">
                          {/* Text message */}
                          {msg.type === "text" && (
                            <div className="text-sm text-foreground leading-relaxed">
                              {msg.content.split("\n").map((line, i) => (
                                <p key={i} className={i > 0 ? "mt-1.5" : ""}>
                                  {line.split(/\*\*(.*?)\*\*/).map((part, j) =>
                                    j % 2 === 1 ? <span key={j} className="font-semibold text-foreground">{part}</span> : <span key={j} className="text-muted-foreground">{part}</span>
                                  )}
                                </p>
                              ))}
                            </div>
                          )}

                          {/* Suggestions (initial welcome) */}
                          {msg.type === "suggestions" && (
                            <div className="space-y-3">
                              <p className="text-sm text-foreground">{msg.content}</p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {msg.suggestions?.map((s, i) => (
                                  <button
                                    key={i}
                                    onClick={() => handlePromptSubmit(s)}
                                    className="text-left text-xs px-3 py-2.5 rounded-xl border bg-background hover:bg-primary/5 hover:border-primary/30 hover:shadow-sm transition-all text-muted-foreground hover:text-foreground leading-relaxed">
                                    <SparklesIcon className="size-3 text-primary/50 inline mr-1.5" />
                                    {s}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Question with options */}
                          {msg.type === "question" && (
                            <div className="space-y-2.5">
                              <p className="text-sm text-foreground">
                                {msg.content.split(/\*\*(.*?)\*\*/).map((part, j) =>
                                  j % 2 === 1 ? <span key={j} className="font-semibold">{part}</span> : <span key={j} className="text-muted-foreground">{part}</span>
                                )}
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {msg.options?.map((opt) => (
                                  <button
                                    key={opt.value}
                                    onClick={() => isActiveQuestion ? handleChatQuestionAnswer(msg.questionKey!, opt.value, opt.label) : undefined}
                                    disabled={!isActiveQuestion}
                                    className={cn(
                                      "text-xs px-3 py-1.5 rounded-full border transition-all",
                                      isActiveQuestion
                                        ? "bg-background hover:bg-primary hover:text-primary-foreground hover:border-primary text-muted-foreground cursor-pointer"
                                        : "bg-muted/30 text-muted-foreground/40 cursor-default border-transparent"
                                    )}>
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                              {msg.allowCustom && isActiveQuestion && (
                                <div className="flex gap-1.5 mt-1">
                                  <div className="relative flex-1">
                                    <Input
                                      value={customInput}
                                      onChange={(e) => setCustomInput(e.target.value)}
                                      placeholder={msg.customPlaceholder || "Saisissez votre propre valeur..."}
                                      onKeyDown={(e) => e.key === "Enter" && handleCustomQuestionSubmit(msg.questionKey!)}
                                      className="h-8 text-xs pr-8"
                                    />
                                    <button
                                      onClick={() => handleCustomQuestionSubmit(msg.questionKey!)}
                                      disabled={!customInput.trim()}
                                      className={cn(
                                        "absolute right-1 top-1/2 -translate-y-1/2 flex size-6 items-center justify-center rounded-md transition-all",
                                        customInput.trim()
                                          ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                          : "text-muted-foreground/30"
                                      )}>
                                      <SendIcon className="size-3" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Rule preview - visual flow */}
                          {msg.type === "rule-preview" && (
                            <div className="space-y-2.5">
                              <p className="text-sm text-foreground">{msg.content}</p>
                              <Card className="bg-gradient-to-r from-primary/5 via-violet-500/5 to-transparent border-primary/20">
                                <CardContent className="py-3 px-4 space-y-3">
                                  <div className="flex items-center justify-between">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Aperçu du workflow</p>
                                    <button
                                      onClick={() => setShowFlowVisual(true)}
                                      className="text-[10px] text-primary hover:text-primary/80 flex items-center gap-1 transition-colors"
                                    >
                                      <EyeIcon className="size-3" />
                                      Visualiser
                                    </button>
                                  </div>
                                  {/* Mini flow nodes */}
                                  <div className="flex items-center gap-2 overflow-x-auto py-1">
                                    {(() => {
                                      const tInfo = triggerIconMap[builderTrigger] ?? { icon: ZapIcon, color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/40" };
                                      const TIcon = tInfo.icon;
                                      return (
                                        <div className="flex flex-col items-center gap-1 shrink-0">
                                          <div className={cn("flex size-9 items-center justify-center rounded-lg shadow-sm border", tInfo.bg)}>
                                            <TIcon className={cn("size-4", tInfo.color)} />
                                          </div>
                                          <span className="text-[8px] text-muted-foreground max-w-[60px] text-center truncate">
                                            {triggerEvents.find(t => t.value === builderTrigger)?.label}
                                          </span>
                                        </div>
                                      );
                                    })()}
                                    {builderConditions.filter(c => c.field && c.value).map((c, ci) => {
                                      const cInfo = conditionIconMap[c.field] ?? { icon: AlertCircleIcon, color: "text-amber-500", bg: "bg-amber-100 dark:bg-amber-900/40" };
                                      const CIcon = cInfo.icon;
                                      return (
                                        <div key={ci} className="flex items-center gap-2 shrink-0">
                                          <div className="w-5 h-px bg-gradient-to-r from-blue-300 to-amber-300" />
                                          <div className="flex flex-col items-center gap-1">
                                            <div className={cn("flex size-9 items-center justify-center rounded-lg shadow-sm border", cInfo.bg)}>
                                              <CIcon className={cn("size-4", cInfo.color)} />
                                            </div>
                                            <span className="text-[8px] text-muted-foreground max-w-[60px] text-center truncate">
                                              {conditionFields.find(f => f.value === c.field)?.label}
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                    {builderActions.filter(a => a.type).map((a, ai) => {
                                      const aInfo = actionIconMap[a.type] ?? { icon: ZapIcon, color: "text-green-500", bg: "bg-green-100 dark:bg-green-900/40" };
                                      const AIcon = aInfo.icon;
                                      return (
                                        <div key={ai} className="flex items-center gap-2 shrink-0">
                                          <div className="w-5 h-px bg-gradient-to-r from-amber-300 to-green-300" />
                                          <div className="flex flex-col items-center gap-1">
                                            <div className={cn("flex size-9 items-center justify-center rounded-lg shadow-sm border", aInfo.bg)}>
                                              <AIcon className={cn("size-4", aInfo.color)} />
                                            </div>
                                            <span className="text-[8px] text-muted-foreground max-w-[60px] text-center truncate">
                                              {actionTypes.find(t => t.value === a.type)?.label}
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </CardContent>
                              </Card>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-end">
                        <div className="bg-primary text-primary-foreground rounded-2xl rounded-br-md px-4 py-2 max-w-[80%]">
                          <p className="text-sm">{msg.content}</p>
                        </div>
                      </div>
                    )}
                  </div>
                  );
                })}

                {/* AI typing indicator */}
                {isAiThinking && (
                  <div className="flex items-start gap-2.5">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/15 to-violet-500/15 mt-0.5">
                      <SparklesIcon className="size-3.5 text-primary" />
                    </div>
                    <div className="flex items-center gap-1.5 py-2 px-3 rounded-2xl bg-muted/50">
                      <span className="size-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="size-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="size-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                )}

                <div ref={chatScrollRef} />
              </div>

              {/* Test simulation panel (shared) */}
              {isTestingRule && (
                <div className="shrink-0 border-t pt-3 px-1 space-y-3 max-h-[200px] overflow-y-auto">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FlaskConicalIcon className="size-3.5 text-amber-500" />
                      <p className="text-xs font-semibold">Simulation</p>
                      {testResult === "running" && <Loader2Icon className="size-3 animate-spin text-primary" />}
                      {testResult === "success" && <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-200 text-[10px]">Succès</Badge>}
                    </div>
                    <Button variant="ghost" size="sm" className="h-6 text-[10px] text-muted-foreground" onClick={resetTest}>Fermer</Button>
                  </div>
                  <div className="space-y-1">
                    {testSteps.map((step, idx) => (
                      <div key={idx} className={cn("flex items-center gap-2 rounded-lg px-2 py-1 text-xs transition-all", step.status === "running" && "bg-primary/5", step.status === "success" && "bg-emerald-50/50", step.status === "pending" && "opacity-40")}>
                        {step.status === "pending" && <div className="size-3 rounded-full border-2 border-muted-foreground/30 shrink-0" />}
                        {step.status === "running" && <div className="size-3 rounded-full border-2 border-primary bg-primary/20 animate-pulse shrink-0" />}
                        {step.status === "success" && <div className="flex size-3 items-center justify-center rounded-full bg-emerald-500 shrink-0"><CheckIcon className="size-1.5 text-white" /></div>}
                        {step.status === "error" && <div className="flex size-3 items-center justify-center rounded-full bg-red-500 shrink-0"><CircleXIcon className="size-1.5 text-white" /></div>}
                        <span className={cn("flex-1", step.status === "success" && "text-emerald-700", step.status === "running" && "text-primary")}>{step.label}</span>
                        {step.duration != null && <span className="text-[10px] text-muted-foreground">{step.duration}ms</span>}
                      </div>
                    ))}
                  </div>
                  {testResult === "success" && (
                    <div className="flex items-center gap-2 rounded-lg bg-emerald-50/50 px-3 py-2">
                      <CircleCheckIcon className="size-3.5 text-emerald-500 shrink-0" />
                      <p className="text-[10px] text-emerald-700">Test réussi — Règle fonctionnelle</p>
                    </div>
                  )}
                </div>
              )}

              {/* Bottom bar */}
              <div className="shrink-0 border-t pt-3 space-y-3">
                <div className="flex gap-2">
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Décrivez votre automatisation..."
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handlePromptSubmit(chatInput)}
                    disabled={isAiThinking}
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    onClick={() => handlePromptSubmit(chatInput)}
                    disabled={!chatInput.trim() || isAiThinking}
                    className="px-3">
                    <SendIcon className="size-4" />
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setBuilderMode("manual")}
                    className="text-[10px] text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                    <SettingsIcon className="size-3" />
                    Mode avancé
                  </button>
                  {ruleReady && (
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="h-7 text-xs" onClick={handleTestRule} disabled={isTestingRule || isSavingRule}>
                        <FlaskConicalIcon className="size-3" />
                        Tester
                      </Button>
                      <Button size="sm" className="h-7 text-xs" onClick={handleSaveRule} disabled={isSavingRule}>
                        {isSavingRule ? <Loader2Icon className="size-3 animate-spin" /> : <CheckIcon className="size-3" />}
                        {isSavingRule ? "Enregistrement..." : "Enregistrer"}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* ===== MANUAL MODE ===== */
            <div className="flex-1 overflow-y-auto space-y-5 pt-2">
              {/* Switch back to chat */}
              {!editingRuleId && (
                <button
                  onClick={() => { setBuilderMode("chat"); setChatMessages([]); }}
                  className="text-[10px] text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                  <SparklesIcon className="size-3" />
                  Mode intelligent
                </button>
              )}

              {/* Rule name */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Nom de la règle</label>
                <Input
                  value={builderName}
                  onChange={(e) => setBuilderName(e.target.value)}
                  placeholder="Ex: Lead site web → CRM + Email"
                />
              </div>

              <Separator />

              {/* QUAND (Trigger) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Badge className="bg-blue-500 text-white text-xs px-2.5">QUAND</Badge>
                  <span className="text-xs text-muted-foreground">Quand cet événement se produit...</span>
                </div>
                <Select value={builderTrigger} onValueChange={setBuilderTrigger}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir un déclencheur..." />
                  </SelectTrigger>
                  <SelectContent>
                    {triggerEvents.map((evt) => (
                      <SelectItem key={evt.value} value={evt.value}>
                        {evt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* SI (Conditions) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 text-xs px-2.5">SI</Badge>
                  <span className="text-xs text-muted-foreground">Si ces conditions sont remplies...</span>
                </div>
                <div className="space-y-2">
                  {builderConditions.map((cond, idx) => (
                    <div key={cond.id} className="flex items-center gap-2">
                      {idx > 0 && (
                        <span className="text-[10px] font-semibold text-amber-500 shrink-0 w-6 text-center">ET</span>
                      )}
                      {idx === 0 && <span className="w-6 shrink-0" />}
                      <Select
                        value={cond.field}
                        onValueChange={(v) => updateCondition(cond.id, "field", v)}>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Champ..." />
                        </SelectTrigger>
                        <SelectContent>
                          {conditionFields.map((f) => (
                            <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select
                        value={cond.operator}
                        onValueChange={(v) => updateCondition(cond.id, "operator", v)}>
                        <SelectTrigger className="w-20">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {conditionOperators.map((op) => (
                            <SelectItem key={op.value} value={op.value}>{op.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="relative flex-1">
                        <Input
                          value={cond.value}
                          onChange={(e) => updateCondition(cond.id, "value", e.target.value)}
                          placeholder="Valeur..."
                          list={`cond-values-${cond.id}`}
                          className="h-9"
                        />
                        <datalist id={`cond-values-${cond.id}`}>
                          {(conditionValueOptions[cond.field] ?? []).map((val) => (
                            <option key={val} value={val} />
                          ))}
                        </datalist>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="size-7 p-0 text-muted-foreground hover:text-red-500 shrink-0"
                        disabled={builderConditions.length <= 1}
                        onClick={() => removeCondition(cond.id)}>
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={addCondition}
                  className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors">
                  <PlusIcon className="size-3" />
                  Ajouter une condition
                </button>
              </div>

              {/* Arrow */}
              <div className="flex justify-center">
                <ArrowDownIcon className="size-4 text-muted-foreground" />
              </div>

              {/* ALORS (Actions) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-500 text-white text-xs px-2.5">ALORS</Badge>
                  <span className="text-xs text-muted-foreground">Exécuter ces actions...</span>
                </div>
                <div className="space-y-2">
                  {builderActions.map((act, idx) => (
                    <div key={act.id} className="flex items-center gap-2">
                      {idx > 0 && (
                        <span className="text-[10px] font-semibold text-green-500 shrink-0 w-6 text-center">ET</span>
                      )}
                      {idx === 0 && <span className="w-6 shrink-0" />}
                      <Select
                        value={act.type}
                        onValueChange={(v) => updateAction(act.id, "type", v)}>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Action..." />
                        </SelectTrigger>
                        <SelectContent>
                          {actionTypes.map((a) => (
                            <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="relative flex-1">
                        <Input
                          value={act.target}
                          onChange={(e) => updateAction(act.id, "target", e.target.value)}
                          placeholder="Cible..."
                          list={`act-targets-${act.id}`}
                          className="h-9"
                        />
                        <datalist id={`act-targets-${act.id}`}>
                          {(actionTargetOptions[act.type] ?? []).map((val) => (
                            <option key={val} value={val} />
                          ))}
                        </datalist>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="size-7 p-0 text-muted-foreground hover:text-red-500 shrink-0"
                        disabled={builderActions.length <= 1}
                        onClick={() => removeAction(act.id)}>
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={addAction}
                  className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors">
                  <PlusIcon className="size-3" />
                  Ajouter une action
                </button>
              </div>

              {/* Visual Flow Preview */}
              {builderTrigger && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Aperçu du workflow
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/5"
                        onClick={() => setShowFlowVisual(true)}
                      >
                        <EyeIcon className="size-3" />
                        Visualiser
                      </Button>
                    </div>
                    {/* Mini flow preview */}
                    <div className="flex items-center gap-2 overflow-x-auto py-2 px-1">
                      {/* Trigger node */}
                      {(() => {
                        const tInfo = triggerIconMap[builderTrigger] ?? { icon: ZapIcon, color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/40" };
                        const TIcon = tInfo.icon;
                        return (
                          <div className="flex flex-col items-center gap-1 shrink-0 group">
                            <div className={cn("flex size-10 items-center justify-center rounded-xl shadow-sm border transition-transform group-hover:scale-110", tInfo.bg)}>
                              <TIcon className={cn("size-5", tInfo.color)} />
                            </div>
                            <span className="text-[9px] font-medium text-muted-foreground max-w-[70px] text-center truncate">
                              {triggerEvents.find(t => t.value === builderTrigger)?.label}
                            </span>
                          </div>
                        );
                      })()}
                      {/* Conditions */}
                      {builderConditions.filter(c => c.field && c.value).map((c, i) => {
                        const cInfo = conditionIconMap[c.field] ?? { icon: AlertCircleIcon, color: "text-amber-500", bg: "bg-amber-100 dark:bg-amber-900/40" };
                        const CIcon = cInfo.icon;
                        return (
                          <div key={i} className="flex items-center gap-2 shrink-0">
                            <div className="w-6 h-px bg-gradient-to-r from-blue-300 to-amber-300 relative">
                              <div className="absolute -right-1 top-1/2 -translate-y-1/2 size-1.5 rounded-full bg-amber-400" />
                            </div>
                            <div className="flex flex-col items-center gap-1 group">
                              <div className={cn("flex size-10 items-center justify-center rounded-xl shadow-sm border transition-transform group-hover:scale-110", cInfo.bg)}>
                                <CIcon className={cn("size-5", cInfo.color)} />
                              </div>
                              <span className="text-[9px] font-medium text-muted-foreground max-w-[70px] text-center truncate">
                                {conditionFields.find(f => f.value === c.field)?.label} {conditionOperators.find(o => o.value === c.operator)?.label} {c.value}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                      {/* Actions */}
                      {builderActions.filter(a => a.type).map((a, i) => {
                        const aInfo = actionIconMap[a.type] ?? { icon: ZapIcon, color: "text-green-500", bg: "bg-green-100 dark:bg-green-900/40" };
                        const AIcon = aInfo.icon;
                        return (
                          <div key={i} className="flex items-center gap-2 shrink-0">
                            <div className={cn("w-6 h-px relative", i === 0 && builderConditions.filter(c => c.field && c.value).length === 0 ? "bg-gradient-to-r from-blue-300 to-green-300" : "bg-gradient-to-r from-amber-300 to-green-300")}>
                              <div className="absolute -right-1 top-1/2 -translate-y-1/2 size-1.5 rounded-full bg-green-400" />
                            </div>
                            <div className="flex flex-col items-center gap-1 group">
                              <div className={cn("flex size-10 items-center justify-center rounded-xl shadow-sm border transition-transform group-hover:scale-110", aInfo.bg)}>
                                <AIcon className={cn("size-5", aInfo.color)} />
                              </div>
                              <span className="text-[9px] font-medium text-muted-foreground max-w-[70px] text-center truncate">
                                {actionTypes.find(t => t.value === a.type)?.label}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              <Separator />

              {/* Test simulation panel */}
              {isTestingRule ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex size-7 items-center justify-center rounded-lg bg-amber-500/10">
                        <FlaskConicalIcon className="size-3.5 text-amber-500" />
                      </div>
                      <p className="text-xs font-semibold">Simulation en cours</p>
                      {testResult === "running" && (
                        <Loader2Icon className="size-3 animate-spin text-primary" />
                      )}
                      {testResult === "success" && (
                        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-200 text-[10px]">
                          Succès
                        </Badge>
                      )}
                    </div>
                    <Button variant="ghost" size="sm" className="h-6 text-[10px] text-muted-foreground" onClick={resetTest}>
                      Fermer
                    </Button>
                  </div>

                  <div className="relative pl-4">
                    <div className="absolute left-[9px] top-2 bottom-2 w-px bg-border" />
                    <div className="space-y-1">
                      {testSteps.map((step, idx) => (
                        <div
                          key={idx}
                          className={cn(
                            "relative flex items-start gap-3 rounded-lg px-3 py-2 transition-all duration-500",
                            step.status === "running" && "bg-primary/5",
                            step.status === "success" && "bg-emerald-50/50 dark:bg-emerald-950/20",
                            step.status === "pending" && "opacity-40"
                          )}>
                          <div className="relative z-10 mt-0.5 shrink-0">
                            {step.status === "pending" && <div className="size-3.5 rounded-full border-2 border-muted-foreground/30 bg-background" />}
                            {step.status === "running" && <div className="size-3.5 rounded-full border-2 border-primary bg-primary/20 animate-pulse" />}
                            {step.status === "success" && <div className="flex size-3.5 items-center justify-center rounded-full bg-emerald-500"><CheckIcon className="size-2 text-white" /></div>}
                            {step.status === "error" && <div className="flex size-3.5 items-center justify-center rounded-full bg-red-500"><CircleXIcon className="size-2 text-white" /></div>}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className={cn("text-xs font-medium", step.status === "success" && "text-emerald-700 dark:text-emerald-400", step.status === "running" && "text-primary")}>
                                {step.label}
                              </p>
                              {step.duration != null && <span className="text-[10px] text-muted-foreground shrink-0 ml-2">{step.duration}ms</span>}
                            </div>
                            {step.status !== "pending" && <p className="text-[10px] text-muted-foreground mt-0.5">{step.detail}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {testResult === "success" && (
                    <Card className="bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/50">
                      <CardContent className="py-2.5 px-4 flex items-center gap-2">
                        <CircleCheckIcon className="size-4 text-emerald-500 shrink-0" />
                        <div>
                          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Test réussi — La règle fonctionne correctement</p>
                          <p className="text-[10px] text-emerald-600/70 dark:text-emerald-500/70">Toutes les étapes ont été exécutées avec des données fictives.</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : null}

              <div className="flex items-center gap-3">
                <Button variant="outline" onClick={handleTestRule} disabled={!builderTrigger || isTestingRule || isSavingRule} className="gap-1.5">
                  <FlaskConicalIcon className="size-4" />
                  Tester
                </Button>
                <Button className="flex-1" onClick={handleSaveRule} disabled={isSavingRule}>
                  {isSavingRule ? (
                    <><Loader2Icon className="size-4 animate-spin" />Enregistrement...</>
                  ) : (
                    <><CheckIcon className="size-4" />{editingRuleId ? "Sauvegarder les modifications" : "Enregistrer la règle"}</>
                  )}
                </Button>
                <Button variant="outline" onClick={resetBuilder}>Annuler</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ===== FLOW VISUALIZATION DIALOG ===== */}
      <Dialog open={showFlowVisual} onOpenChange={(open) => { setShowFlowVisual(open); if (!open) setSelectedFlowNode(null); }}>
        <DialogContent className="sm:!max-w-[98vw] !max-w-[98vw] !w-[98vw] !h-[90vh] !p-0 !gap-0 overflow-hidden">
          <div className="relative flex flex-col h-full w-full overflow-hidden">
            {/* Header */}
            <div className="relative px-8 py-5 border-b bg-gradient-to-r from-primary/5 via-violet-500/5 to-transparent z-10">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-violet-500/20">
                    <WorkflowIcon className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-lg font-semibold">{builderName || "Workflow"}</p>
                    <p className="text-xs font-normal text-muted-foreground mt-0.5">Cliquez sur un nœud pour le modifier</p>
                  </div>
                </DialogTitle>
                <DialogDescription className="sr-only">Visualisation du workflow</DialogDescription>
              </DialogHeader>
              {/* Simulate button in header */}
              <div className="absolute right-16 top-1/2 -translate-y-1/2 flex items-center gap-2 z-20">
                {isSimulating ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={stopSimulation}
                    className="h-8 text-xs gap-1.5 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <CircleXIcon className="size-3.5" />
                    Arrêter
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={startSimulation}
                    disabled={!builderTrigger}
                    className="h-8 text-xs gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white border-0 shadow-md shadow-emerald-500/20"
                  >
                    <PlayIcon className="size-3.5" />
                    Simuler
                  </Button>
                )}
              </div>
            </div>

            {/* Canvas + Side panel */}
            <div className="flex flex-1 min-h-0 overflow-hidden w-full max-w-full">

              {/* Flow canvas */}
              <div
                className={cn(
                  "relative bg-[radial-gradient(circle_at_1px_1px,_rgba(0,0,0,0.04)_1px,_transparent_0)] bg-[size:28px_28px] overflow-hidden transition-all duration-300 min-w-0 flex-1"
                )}
                onClick={(e) => { if (e.target === e.currentTarget) setSelectedFlowNode(null); }}
              >
                {/* Zoom controls */}
                <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5 bg-background/90 backdrop-blur-sm border rounded-xl px-2 py-1.5 shadow-sm">
                  <button
                    onClick={() => setFlowZoom(z => Math.max(0.25, +(z - 0.1).toFixed(2)))}
                    className="size-7 rounded-lg flex items-center justify-center hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                  >
                    <span className="text-sm font-bold">−</span>
                  </button>
                  <button
                    onClick={() => setFlowZoom(1)}
                    className="min-w-[44px] h-7 rounded-lg flex items-center justify-center hover:bg-muted transition-colors text-xs font-medium tabular-nums"
                  >
                    {Math.round(flowZoom * 100)}%
                  </button>
                  <button
                    onClick={() => setFlowZoom(z => Math.min(1.5, +(z + 0.1).toFixed(2)))}
                    className="size-7 rounded-lg flex items-center justify-center hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                  >
                    <span className="text-sm font-bold">+</span>
                  </button>
                </div>

                {/* ===== AI Chat Floating Panel ===== */}
                {!flowChatOpen && (
                  <button
                    onClick={() => setFlowChatOpen(true)}
                    className="absolute bottom-4 right-4 z-20 flex items-center gap-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white px-4 py-2.5 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 group"
                    style={{ animation: "chatFabPulse 3s ease-in-out infinite" }}
                  >
                    <SparklesIcon className="size-4 group-hover:rotate-12 transition-transform" />
                    <span className="text-sm font-medium">Assistant IA</span>
                  </button>
                )}

                {flowChatOpen && (
                  <div
                    className={cn(
                      "absolute bottom-4 right-4 z-30 flex flex-col border rounded-2xl shadow-2xl overflow-hidden",
                      "bg-white/95 dark:bg-gray-950/95 backdrop-blur-xl",
                      flowChatExpanded ? "w-[500px] h-[600px]" : "w-[400px] h-[480px]"
                    )}
                    style={{ animation: "chatSlideUp 0.3s ease-out" }}
                  >
                    {/* Chat Header */}
                    <div className="flex items-center justify-between px-4 py-3 border-b bg-gradient-to-r from-violet-600 to-purple-600 text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-8 items-center justify-center rounded-xl bg-white/20">
                          <BotIcon className="size-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Assistant Workflow</p>
                          <p className="text-[10px] text-white/70">Contrôlez votre workflow par commandes</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setFlowChatExpanded(e => !e)}
                          className="size-7 rounded-lg flex items-center justify-center hover:bg-white/20 transition-colors"
                        >
                          {flowChatExpanded ? <Minimize2Icon className="size-3.5" /> : <Maximize2Icon className="size-3.5" />}
                        </button>
                        <button
                          onClick={() => setFlowChatOpen(false)}
                          className="size-7 rounded-lg flex items-center justify-center hover:bg-white/20 transition-colors"
                        >
                          <ChevronDownIcon className="size-4" />
                        </button>
                      </div>
                    </div>

                    {/* Chat Messages */}
                    <div
                      ref={flowChatScrollRef}
                      className="flex-1 overflow-y-auto px-4 py-3 space-y-3"
                    >
                      {flowChatMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className={cn(
                            "flex gap-2.5",
                            msg.role === "user" ? "justify-end" : "justify-start"
                          )}
                          style={{ animation: "chatMsgIn 0.3s ease-out" }}
                        >
                          {msg.role === "assistant" && (
                            <div className="shrink-0 size-7 rounded-full bg-gradient-to-br from-violet-100 to-purple-100 dark:from-violet-900/40 dark:to-purple-900/40 flex items-center justify-center mt-0.5">
                              <BotIcon className="size-3.5 text-violet-600 dark:text-violet-400" />
                            </div>
                          )}
                          <div className={cn(
                            "max-w-[80%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                            msg.role === "user"
                              ? "bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-br-md"
                              : "bg-gray-100 dark:bg-gray-800/80 text-foreground rounded-bl-md"
                          )}>
                            {msg.content.split("\n").map((line, i) => {
                              // Simple markdown-like bold parsing
                              const parts = line.split(/(\*\*[^*]+\*\*)/g);
                              return (
                                <p key={i} className={i > 0 ? "mt-1" : ""}>
                                  {parts.map((part, j) => {
                                    if (part.startsWith("**") && part.endsWith("**")) {
                                      return <strong key={j} className="font-semibold">{part.slice(2, -2)}</strong>;
                                    }
                                    if (part.startsWith("_") && part.endsWith("_")) {
                                      return <em key={j} className="italic opacity-70">{part.slice(1, -1)}</em>;
                                    }
                                    return <span key={j}>{part}</span>;
                                  })}
                                </p>
                              );
                            })}
                          </div>
                          {msg.role === "user" && (
                            <div className="shrink-0 size-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center mt-0.5">
                              <CircleUserRoundIcon className="size-3.5 text-white" />
                            </div>
                          )}
                        </div>
                      ))}

                      {/* Typing indicator */}
                      {flowChatThinking && (
                        <div className="flex gap-2.5" style={{ animation: "chatMsgIn 0.3s ease-out" }}>
                          <div className="shrink-0 size-7 rounded-full bg-gradient-to-br from-violet-100 to-purple-100 dark:from-violet-900/40 dark:to-purple-900/40 flex items-center justify-center">
                            <BotIcon className="size-3.5 text-violet-600 dark:text-violet-400" />
                          </div>
                          <div className="bg-gray-100 dark:bg-gray-800/80 rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-1.5">
                            {[0, 1, 2].map(i => (
                              <div
                                key={i}
                                className="size-2 rounded-full bg-violet-400 dark:bg-violet-500"
                                style={{
                                  animation: "typingBounce 1.2s ease-in-out infinite",
                                  animationDelay: `${i * 0.15}s`,
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Suggestions chips (show on last assistant message) */}
                      {!flowChatThinking && flowChatMessages.length > 0 && flowChatMessages[flowChatMessages.length - 1].role === "assistant" && flowChatMessages[flowChatMessages.length - 1].suggestions && (
                        <div className="flex flex-wrap gap-1.5 pl-9">
                          {flowChatMessages[flowChatMessages.length - 1].suggestions!.map((s, i) => (
                            <button
                              key={i}
                              onClick={() => handleFlowChatSubmit(s)}
                              className="text-[11px] px-3 py-1.5 rounded-full border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-900/30 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition-all duration-200 hover:scale-105"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Chat Input */}
                    <div className="border-t px-3 py-3 bg-gray-50/50 dark:bg-gray-900/50">
                      <div className="flex items-center gap-2">
                        <Input
                          value={flowChatInput}
                          onChange={(e) => setFlowChatInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleFlowChatSubmit();
                            }
                          }}
                          placeholder="Ex: Ajouter un trigger facture en retard..."
                          className="flex-1 h-9 text-sm rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 focus-visible:ring-violet-500"
                          disabled={flowChatThinking}
                        />
                        <Button
                          size="sm"
                          onClick={() => handleFlowChatSubmit()}
                          disabled={!flowChatInput.trim() || flowChatThinking}
                          className="h-9 w-9 p-0 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 shrink-0"
                        >
                          <SendIcon className="size-4" />
                        </Button>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1.5 px-1">
                        Tapez une commande ou cliquez sur une suggestion
                      </p>
                    </div>
                  </div>
                )}

                <div
                  ref={canvasRef}
                  style={{ transform: `translate(${canvasOffset.x}px, ${canvasOffset.y}px) scale(${flowZoom})`, transformOrigin: "center center", width: "100%", height: "100%" }}
                  className="transition-[transform] duration-100 relative"
                  onMouseDown={handleCanvasMouseDown}
                  onMouseMove={handleCanvasMouseMove}
                  onMouseUp={handleCanvasMouseUp}
                  onMouseLeave={handleCanvasMouseUp}
                >

                {/* ── SVG Bezier Connections (n8n-style) ── */}
                <svg className="absolute pointer-events-none" style={{ left: 0, top: 0, width: "200%", height: "200%", overflow: "visible" }}>
                  <defs>
                    <marker id="arrowGreen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                      <path d="M0 0 L8 4 L0 8 Z" fill="#22c55e" />
                    </marker>
                    <marker id="arrowAmber" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                      <path d="M0 0 L8 4 L0 8 Z" fill="#f59e0b" />
                    </marker>
                    <marker id="arrowBlue" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                      <path d="M0 0 L8 4 L0 8 Z" fill="#3b82f6" />
                    </marker>
                  </defs>
                  {getFlowConnections().map(({ from, to, color }) => {
                    const path = getBezierPath(from, to);
                    if (!path) return null;
                    const markerId = color === "#22c55e" ? "arrowGreen" : color === "#f59e0b" ? "arrowAmber" : "arrowBlue";
                    return (
                      <g key={`${from}-${to}`}>
                        <path d={path} stroke={color} strokeWidth="2.5" fill="none" strokeLinecap="round" markerEnd={`url(#${markerId})`} opacity={0.6} />
                        <path d={path} stroke={color} strokeWidth="2.5" fill="none" strokeLinecap="round" markerEnd={`url(#${markerId})`} strokeDasharray="8 6" className="animate-[dashFlow_1.5s_linear_infinite]" opacity={0.9} />
                        <circle r="4" fill={color} opacity="0.8">
                          <animateMotion dur="2s" repeatCount="indefinite" path={path} />
                        </circle>
                      </g>
                    );
                  })}
                </svg>

                <div className="relative" style={{ width: "100%", height: "100%" }}>

                  {/* ── TRIGGER NODE ── */}
                  {(() => {
                    const tInfo = triggerIconMap[builderTrigger] ?? { icon: ZapIcon, color: "text-blue-500", bg: "bg-blue-100" };
                    const TIcon = tInfo.icon;
                    const label = triggerEvents.find(t => t.value === builderTrigger)?.label ?? builderTrigger;
                    const isSelected = selectedFlowNode?.type === "trigger";
                    const simStatus = simNodeStatuses["trigger"] as SimNodeStatus | undefined;
                    return (
                      <div className="absolute animate-[fadeSlideIn_0.6s_ease_forwards] opacity-0" style={{ animationDelay: "0.1s", left: nodePositions["trigger"]?.x ?? 100, top: nodePositions["trigger"]?.y ?? 250, width: NODE_W }}>
                        <div
                          className="relative group cursor-pointer"
                          onMouseDown={(e) => { if (e.button === 0) startNodeDrag(e, "trigger"); }}
                          onClick={() => { if (didDragRef.current) return; !isSimulating && setSelectedFlowNode(isSelected ? null : { type: "trigger" }); }}
                        >
                          <div className={cn("absolute -inset-3 rounded-3xl blur-2xl transition-opacity duration-500",
                            simStatus === "running" ? "bg-blue-400/50 opacity-100" :
                            simStatus === "success" ? "bg-emerald-400/40 opacity-100" :
                            simStatus === "fail" ? "bg-red-400/40 opacity-100" :
                            isSelected ? "bg-blue-400/30 opacity-100" : "bg-blue-400/20 opacity-0 group-hover:opacity-100"
                          )} />
                          <div className={cn(
                            "relative bg-background border-2 rounded-2xl px-6 py-5 shadow-lg transition-all duration-300 min-w-[180px]",
                            simStatus === "running" ? "border-blue-500 shadow-blue-400/50 shadow-2xl -translate-y-2 animate-[simRunning_1.5s_ease-in-out_infinite]" :
                            simStatus === "success" ? "border-emerald-500 shadow-emerald-400/40 shadow-xl animate-[simSuccess_1s_ease_forwards]" :
                            simStatus === "fail" ? "border-red-500 shadow-red-400/40 shadow-xl animate-[simFail_1s_ease_forwards]" :
                            isSelected ? "border-blue-500 shadow-blue-200/50 shadow-xl -translate-y-2 ring-2 ring-blue-500/20" : "border-blue-200 dark:border-blue-800 hover:shadow-2xl hover:-translate-y-1.5"
                          )}>
                            <div className="flex flex-col items-center gap-4">
                              <div className={cn("flex size-16 items-center justify-center rounded-2xl shadow-inner ring-1 ring-black/5", tInfo.bg)}>
                                <TIcon className={cn("size-8", tInfo.color)} />
                              </div>
                              <div className="text-center space-y-1.5">
                                <Badge className="bg-blue-500 text-white text-[10px] px-2.5 py-0.5">QUAND</Badge>
                                <p className="text-sm font-semibold leading-tight">{label}</p>
                              </div>
                            </div>
                            {/* Sim status icon overlay */}
                            {simStatus === "success" && (
                              <div className="absolute -bottom-2 -right-2 size-7 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg ring-2 ring-background z-10">
                                <CheckIcon className="size-4 text-white" />
                              </div>
                            )}
                            {simStatus === "fail" && (
                              <div className="absolute -bottom-2 -right-2 size-7 rounded-full bg-red-500 flex items-center justify-center shadow-lg ring-2 ring-background z-10">
                                <XIcon className="size-4 text-white" />
                              </div>
                            )}
                            {simStatus === "running" && (
                              <div className="absolute -bottom-2 -right-2 size-7 rounded-full bg-blue-500 flex items-center justify-center shadow-lg ring-2 ring-background z-10">
                                <Loader2Icon className="size-4 text-white animate-spin" />
                              </div>
                            )}
                            {!simStatus && (
                              <>
                                <div className="absolute -top-1.5 -right-1.5 size-4 rounded-full bg-blue-500 animate-ping opacity-25" />
                                <div className="absolute -top-1.5 -right-1.5 size-4 rounded-full bg-blue-500 shadow-md" />
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* ── GHOST ONBOARDING (when no conditions/actions) ── */}
                  {builderConditions.filter(c => c.field && c.value).length === 0 &&
                   builderActions.filter(a => a.type).length === 0 && (
                    <>
                      {/* Ghost condition */}
                      <div className="absolute animate-[ghostBreathe_3s_ease-in-out_infinite]" style={{ left: (nodePositions["trigger"]?.x ?? 100) + 300, top: (nodePositions["trigger"]?.y ?? 250), width: NODE_W }}>
                        <div
                          className="bg-background/60 border-2 border-dashed border-amber-300 dark:border-amber-700 rounded-2xl px-6 py-5 cursor-pointer hover:border-amber-400 hover:bg-amber-50/50 dark:hover:bg-amber-950/20 transition-all duration-300 group/ghost"
                          onClick={() => insertConditionAt(builderConditions.length)}
                        >
                          <div className="flex flex-col items-center gap-3">
                            <div className="flex size-14 items-center justify-center rounded-2xl bg-amber-100/50 dark:bg-amber-900/20">
                              <PlusIcon className="size-7 text-amber-400 group-hover/ghost:rotate-90 transition-transform duration-300" />
                            </div>
                            <div className="text-center space-y-1">
                              <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-amber-300 text-amber-500">CONDITION</Badge>
                              <p className="text-xs text-muted-foreground">Ajouter une condition</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      {/* Ghost action */}
                      <div className="absolute animate-[ghostBreathe_3s_ease-in-out_infinite]" style={{ animationDelay: "1.5s", left: (nodePositions["trigger"]?.x ?? 100) + 600, top: (nodePositions["trigger"]?.y ?? 250), width: NODE_W }}>
                        <div
                          className="bg-background/60 border-2 border-dashed border-green-300 dark:border-green-700 rounded-2xl px-6 py-5 cursor-pointer hover:border-green-400 hover:bg-green-50/50 dark:hover:bg-green-950/20 transition-all duration-300 group/ghost"
                          onClick={() => insertActionAt(builderActions.length)}
                        >
                          <div className="flex flex-col items-center gap-3">
                            <div className="flex size-14 items-center justify-center rounded-2xl bg-green-100/50 dark:bg-green-900/20">
                              <PlusIcon className="size-7 text-green-400 group-hover/ghost:rotate-90 transition-transform duration-300" />
                            </div>
                            <div className="text-center space-y-1">
                              <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-green-300 text-green-500">ACTION</Badge>
                              <p className="text-xs text-muted-foreground">Ajouter une action</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* ── ADD BUTTON (floating, positioned on canvas) ── */}
                  {(builderConditions.some(c => c.field && c.value) || builderActions.some(a => a.type)) && (
                    <div className="absolute z-10" style={{ left: (nodePositions["trigger"]?.x ?? 100) + NODE_W + 10, top: (nodePositions["trigger"]?.y ?? 250) + NODE_H / 2 - 16 }}>
                      <Popover>
                        <PopoverTrigger asChild>
                          <button className="group/plus flex size-9 items-center justify-center rounded-full bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 text-violet-500 hover:bg-violet-500 hover:text-white hover:border-violet-500 hover:shadow-md hover:shadow-violet-500/25 transition-all duration-200 hover:scale-105">
                            <PlusIcon className="size-4 transition-transform duration-200 group-hover/plus:rotate-90" />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent side="bottom" align="center" className="w-56 p-2 rounded-xl shadow-2xl border-violet-200 dark:border-violet-800">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2 py-1">Ajouter un nœud</p>
                          <button onClick={() => insertConditionAt(0)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/80 transition-colors text-left">
                            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500"><SplitIcon className="size-4 text-white" /></div>
                            <span className="text-sm font-medium">Condition</span>
                          </button>
                          <button onClick={() => insertActionAt(0)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/80 transition-colors text-left">
                            <div className="flex size-8 items-center justify-center rounded-lg bg-green-500"><ZapIcon className="size-4 text-white" /></div>
                            <span className="text-sm font-medium">Action</span>
                          </button>
                        </PopoverContent>
                      </Popover>
                    </div>
                  )}

                  {/* ── CONDITION NODES (Free-form) ── */}
                  {builderConditions.filter(c => c.field && c.value).map((c, i) => {
                    const cInfo = conditionIconMap[c.field] ?? { icon: AlertCircleIcon, color: "text-amber-500", bg: "bg-amber-100" };
                    const CIcon = cInfo.icon;
                    const fieldLabel = conditionFields.find(f => f.value === c.field)?.label ?? c.field;
                    const opLabel = conditionOperators.find(o => o.value === c.operator)?.label ?? c.operator;
                    const isSelected = selectedFlowNode?.type === "condition" && selectedFlowNode.id === c.id;
                    const isRecentlyAdded = recentlyAddedNodeId === c.id;
                    const condSimStatus = simNodeStatuses[c.id] as SimNodeStatus | undefined;
                    const cPos = nodePositions[c.id];
                    return (
                          <div
                            key={c.id}
                            className={cn(
                              "absolute",
                              isRecentlyAdded ? "animate-[nodePopIn_0.5s_ease_forwards]" : "animate-[fadeSlideIn_0.6s_ease_forwards] opacity-0"
                            )}
                            style={{ animationDelay: isRecentlyAdded ? "0s" : `${0.3 + i * 0.2}s`, left: cPos?.x ?? 0, top: cPos?.y ?? 0, width: NODE_W }}
                          >
                            {/* Node with context menu */}
                            <ContextMenu>
                              <ContextMenuTrigger asChild>
                                <div
                                  className="relative group cursor-pointer"
                                  onMouseDown={(e) => { if (e.button === 0) startNodeDrag(e, c.id); }}
                                  onClick={() => { if (didDragRef.current) return; setSelectedFlowNode(isSelected ? null : { type: "condition", id: c.id }); }}
                                >
                                  {/* Drag handle */}
                                  <div
                                    className="absolute -top-2 -left-2 size-6 rounded-full bg-background border shadow-sm flex items-center justify-center cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity z-20 hover:bg-muted"
                                  >
                                    <GripVerticalIcon className="size-3 text-muted-foreground" />
                                  </div>
                                  {/* Quick actions toolbar */}
                                  <div className="absolute -top-3 right-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0 z-20">
                                    <button
                                      onClick={(e) => { e.stopPropagation(); setSelectedFlowNode({ type: "condition", id: c.id }); }}
                                      className="size-6 rounded-md bg-background border shadow-sm flex items-center justify-center hover:bg-blue-50 hover:border-blue-300 dark:hover:bg-blue-950/40 transition-colors"
                                      title="Modifier"
                                    >
                                      <PencilIcon className="size-2.5 text-muted-foreground" />
                                    </button>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); duplicateCondition(c.id); }}
                                      className="size-6 rounded-md bg-background border shadow-sm flex items-center justify-center hover:bg-violet-50 hover:border-violet-300 dark:hover:bg-violet-950/40 transition-colors"
                                      title="Dupliquer"
                                    >
                                      <CopyPlusIcon className="size-2.5 text-muted-foreground" />
                                    </button>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); setDeleteConfirmNode({ type: "condition", id: c.id }); }}
                                      className="size-6 rounded-md bg-background border shadow-sm flex items-center justify-center hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/40 transition-colors"
                                      title="Supprimer"
                                    >
                                      <Trash2Icon className="size-2.5 text-red-400" />
                                    </button>
                                  </div>
                                  {/* Delete confirmation popup */}
                                  {deleteConfirmNode?.type === "condition" && deleteConfirmNode.id === c.id && (
                                    <div className="absolute -top-14 left-1/2 -translate-x-1/2 z-50 bg-red-50 dark:bg-red-950/80 border border-red-200 dark:border-red-800 rounded-xl px-4 py-2 shadow-xl flex items-center gap-2 animate-[nodePopIn_0.3s_ease_forwards] whitespace-nowrap">
                                      <span className="text-xs font-medium text-red-700 dark:text-red-300">Supprimer ?</span>
                                      <button onClick={(e) => { e.stopPropagation(); deleteConditionFromFlow(c.id); }} className="text-xs bg-red-500 text-white px-2 py-1 rounded-md hover:bg-red-600 transition-colors">Oui</button>
                                      <button onClick={(e) => { e.stopPropagation(); setDeleteConfirmNode(null); }} className="text-xs bg-background border px-2 py-1 rounded-md hover:bg-muted transition-colors">Non</button>
                                    </div>
                                  )}
                                  <div className={cn("absolute -inset-3 rounded-3xl blur-2xl transition-opacity duration-500",
                                    condSimStatus === "running" ? "bg-blue-400/50 opacity-100" :
                                    condSimStatus === "success" ? "bg-emerald-400/40 opacity-100" :
                                    condSimStatus === "fail" ? "bg-red-400/40 opacity-100" :
                                    isSelected ? "bg-amber-400/30 opacity-100" : "bg-amber-400/20 opacity-0 group-hover:opacity-100"
                                  )} />
                                  <div className={cn(
                                    "relative bg-background border-2 rounded-2xl px-6 py-5 shadow-lg transition-all duration-300 min-w-[180px]",
                                    condSimStatus === "running" ? "border-blue-500 shadow-blue-400/50 shadow-2xl -translate-y-2 animate-[simRunning_1.5s_ease-in-out_infinite]" :
                                    condSimStatus === "success" ? "border-emerald-500 shadow-emerald-400/40 shadow-xl animate-[simSuccess_1s_ease_forwards]" :
                                    condSimStatus === "fail" ? "border-red-500 shadow-red-400/40 shadow-xl animate-[simFail_1s_ease_forwards]" :
                                    isSelected ? "border-amber-500 shadow-amber-200/50 shadow-xl -translate-y-2 ring-2 ring-amber-500/20" : "border-amber-200 dark:border-amber-800 hover:shadow-2xl hover:-translate-y-1.5"
                                  )}>
                                    <div className="flex flex-col items-center gap-4">
                                      <div className={cn("flex size-16 items-center justify-center rounded-2xl shadow-inner ring-1 ring-black/5", cInfo.bg)}>
                                        <CIcon className={cn("size-8", cInfo.color)} />
                                      </div>
                                      <div className="text-center space-y-1.5">
                                        <Badge className="bg-amber-500 text-white text-[10px] px-2.5 py-0.5">SI</Badge>
                                        <p className="text-sm font-semibold">{fieldLabel}</p>
                                        <p className="text-xs text-muted-foreground">{opLabel} {c.value}</p>
                                      </div>
                                    </div>
                                    {/* Sim status icon */}
                                    {condSimStatus === "success" && (
                                      <div className="absolute -bottom-2 -right-2 size-7 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg ring-2 ring-background z-10">
                                        <CheckIcon className="size-4 text-white" />
                                      </div>
                                    )}
                                    {condSimStatus === "fail" && (
                                      <div className="absolute -bottom-2 -right-2 size-7 rounded-full bg-red-500 flex items-center justify-center shadow-lg ring-2 ring-background z-10">
                                        <XIcon className="size-4 text-white" />
                                      </div>
                                    )}
                                    {condSimStatus === "running" && (
                                      <div className="absolute -bottom-2 -right-2 size-7 rounded-full bg-blue-500 flex items-center justify-center shadow-lg ring-2 ring-background z-10">
                                        <Loader2Icon className="size-4 text-white animate-spin" />
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </ContextMenuTrigger>
                              <ContextMenuContent className="w-48">
                                <ContextMenuItem onClick={() => setSelectedFlowNode({ type: "condition", id: c.id })} className="gap-2">
                                  <PencilIcon className="size-4" /> Modifier
                                </ContextMenuItem>
                                <ContextMenuItem onClick={() => duplicateCondition(c.id)} className="gap-2">
                                  <CopyPlusIcon className="size-4" /> Dupliquer
                                </ContextMenuItem>
                                <ContextMenuSeparator />
                                <ContextMenuItem onClick={() => setDeleteConfirmNode({ type: "condition", id: c.id })} className="gap-2 text-red-600 focus:text-red-600">
                                  <Trash2Icon className="size-4" /> Supprimer
                                </ContextMenuItem>
                              </ContextMenuContent>
                            </ContextMenu>
                          </div>
                    );
                  })}

                  {/* ── ACTION NODES (Free-form) ── */}
                  {builderActions.filter(a => a.type).map((a, i) => {
                    const aInfo = actionIconMap[a.type] ?? { icon: ZapIcon, color: "text-green-500", bg: "bg-green-100" };
                    const AIcon = aInfo.icon;
                    const label = actionTypes.find(t => t.value === a.type)?.label ?? a.type;
                    const hasConditions = builderConditions.some(c => c.field && c.value);
                    const delay = 0.3 + (hasConditions ? builderConditions.filter(c => c.field && c.value).length * 0.2 : 0) + i * 0.2;
                    const isSelected = selectedFlowNode?.type === "action" && selectedFlowNode.id === a.id;
                    const isRecentlyAdded = recentlyAddedNodeId === a.id;
                    const actSimStatus = simNodeStatuses[a.id] as SimNodeStatus | undefined;
                    const aPos = nodePositions[a.id];
                    return (
                          <div
                            key={a.id}
                            className={cn(
                              "absolute",
                              isRecentlyAdded ? "animate-[nodePopIn_0.5s_ease_forwards]" : "animate-[fadeSlideIn_0.6s_ease_forwards] opacity-0"
                            )}
                            style={{ animationDelay: isRecentlyAdded ? "0s" : `${delay}s`, left: aPos?.x ?? 0, top: aPos?.y ?? 0, width: NODE_W }}
                          >
                            {/* Node with context menu */}
                            <ContextMenu>
                              <ContextMenuTrigger asChild>
                                <div
                                  className="relative group cursor-pointer"
                                  onMouseDown={(e) => { if (e.button === 0) startNodeDrag(e, a.id); }}
                                  onClick={() => { if (didDragRef.current) return; setSelectedFlowNode(isSelected ? null : { type: "action", id: a.id }); }}
                                >
                                  {/* Drag handle */}
                                  <div
                                    className="absolute -top-2 -left-2 size-6 rounded-full bg-background border shadow-sm flex items-center justify-center cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity z-20 hover:bg-muted"
                                  >
                                    <GripVerticalIcon className="size-3 text-muted-foreground" />
                                  </div>
                                  {/* Quick actions toolbar */}
                                  <div className="absolute -top-3 right-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0 z-20">
                                    <button
                                      onClick={(e) => { e.stopPropagation(); setSelectedFlowNode({ type: "action", id: a.id }); }}
                                      className="size-6 rounded-md bg-background border shadow-sm flex items-center justify-center hover:bg-blue-50 hover:border-blue-300 dark:hover:bg-blue-950/40 transition-colors"
                                      title="Modifier"
                                    >
                                      <PencilIcon className="size-2.5 text-muted-foreground" />
                                    </button>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); duplicateAction(a.id); }}
                                      className="size-6 rounded-md bg-background border shadow-sm flex items-center justify-center hover:bg-violet-50 hover:border-violet-300 dark:hover:bg-violet-950/40 transition-colors"
                                      title="Dupliquer"
                                    >
                                      <CopyPlusIcon className="size-2.5 text-muted-foreground" />
                                    </button>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); setDeleteConfirmNode({ type: "action", id: a.id }); }}
                                      className="size-6 rounded-md bg-background border shadow-sm flex items-center justify-center hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/40 transition-colors"
                                      title="Supprimer"
                                    >
                                      <Trash2Icon className="size-2.5 text-red-400" />
                                    </button>
                                  </div>
                                  {/* Delete confirmation popup */}
                                  {deleteConfirmNode?.type === "action" && deleteConfirmNode.id === a.id && (
                                    <div className="absolute -top-14 left-1/2 -translate-x-1/2 z-50 bg-red-50 dark:bg-red-950/80 border border-red-200 dark:border-red-800 rounded-xl px-4 py-2 shadow-xl flex items-center gap-2 animate-[nodePopIn_0.3s_ease_forwards] whitespace-nowrap">
                                      <span className="text-xs font-medium text-red-700 dark:text-red-300">Supprimer ?</span>
                                      <button onClick={(e) => { e.stopPropagation(); deleteActionFromFlow(a.id); }} className="text-xs bg-red-500 text-white px-2 py-1 rounded-md hover:bg-red-600 transition-colors">Oui</button>
                                      <button onClick={(e) => { e.stopPropagation(); setDeleteConfirmNode(null); }} className="text-xs bg-background border px-2 py-1 rounded-md hover:bg-muted transition-colors">Non</button>
                                    </div>
                                  )}
                                  <div className={cn("absolute -inset-3 rounded-3xl blur-2xl transition-opacity duration-500",
                                    actSimStatus === "running" ? "bg-blue-400/50 opacity-100" :
                                    actSimStatus === "success" ? "bg-emerald-400/40 opacity-100" :
                                    actSimStatus === "fail" ? "bg-red-400/40 opacity-100" :
                                    isSelected ? "bg-green-400/30 opacity-100" : "bg-green-400/20 opacity-0 group-hover:opacity-100"
                                  )} />
                                  <div className={cn(
                                    "relative bg-background border-2 rounded-2xl px-6 py-5 shadow-lg transition-all duration-300 min-w-[180px]",
                                    actSimStatus === "running" ? "border-blue-500 shadow-blue-400/50 shadow-2xl -translate-y-2 animate-[simRunning_1.5s_ease-in-out_infinite]" :
                                    actSimStatus === "success" ? "border-emerald-500 shadow-emerald-400/40 shadow-xl animate-[simSuccess_1s_ease_forwards]" :
                                    actSimStatus === "fail" ? "border-red-500 shadow-red-400/40 shadow-xl animate-[simFail_1s_ease_forwards]" :
                                    isSelected ? "border-green-500 shadow-green-200/50 shadow-xl -translate-y-2 ring-2 ring-green-500/20" : "border-green-200 dark:border-green-800 hover:shadow-2xl hover:-translate-y-1.5"
                                  )}>
                                    <div className="flex flex-col items-center gap-4">
                                      <div className={cn("flex size-16 items-center justify-center rounded-2xl shadow-inner ring-1 ring-black/5", aInfo.bg)}>
                                        <AIcon className={cn("size-8", aInfo.color)} />
                                      </div>
                                      <div className="text-center space-y-1.5">
                                        <Badge className="bg-green-500 text-white text-[10px] px-2.5 py-0.5">{i === 0 ? "ALORS" : "ET"}</Badge>
                                        <p className="text-sm font-semibold leading-tight">{label}</p>
                                        {a.target && <p className="text-xs text-muted-foreground">{a.target}</p>}
                                      </div>
                                    </div>
                                    {/* Sim status icon OR completion checkmark */}
                                    {actSimStatus === "success" ? (
                                      <div className="absolute -bottom-2 -right-2 size-7 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg ring-2 ring-background z-10">
                                        <CheckIcon className="size-4 text-white" />
                                      </div>
                                    ) : actSimStatus === "fail" ? (
                                      <div className="absolute -bottom-2 -right-2 size-7 rounded-full bg-red-500 flex items-center justify-center shadow-lg ring-2 ring-background z-10">
                                        <XIcon className="size-4 text-white" />
                                      </div>
                                    ) : actSimStatus === "running" ? (
                                      <div className="absolute -bottom-2 -right-2 size-7 rounded-full bg-blue-500 flex items-center justify-center shadow-lg ring-2 ring-background z-10">
                                        <Loader2Icon className="size-4 text-white animate-spin" />
                                      </div>
                                    ) : i === builderActions.filter(aa => aa.type).length - 1 ? (
                                      <div className="absolute -bottom-1.5 -right-1.5 size-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg ring-2 ring-background">
                                        <CheckIcon className="size-3.5 text-white" />
                                      </div>
                                    ) : null}
                                  </div>
                                </div>
                              </ContextMenuTrigger>
                              <ContextMenuContent className="w-48">
                                <ContextMenuItem onClick={() => setSelectedFlowNode({ type: "action", id: a.id })} className="gap-2">
                                  <PencilIcon className="size-4" /> Modifier
                                </ContextMenuItem>
                                <ContextMenuItem onClick={() => duplicateAction(a.id)} className="gap-2">
                                  <CopyPlusIcon className="size-4" /> Dupliquer
                                </ContextMenuItem>
                                <ContextMenuSeparator />
                                <ContextMenuItem onClick={() => setDeleteConfirmNode({ type: "action", id: a.id })} className="gap-2 text-red-600 focus:text-red-600">
                                  <Trash2Icon className="size-4" /> Supprimer
                                </ContextMenuItem>
                              </ContextMenuContent>
                            </ContextMenu>
                          </div>
                    );
                  })}

                  {/* ── ADD BUTTON at the end (floating) ── */}
                  {builderActions.some(a => a.type) && (() => {
                    const lastActId = builderActions.filter(aa => aa.type).slice(-1)[0]?.id;
                    const lastPos = lastActId ? nodePositions[lastActId] : undefined;
                    return (
                      <div className="absolute z-10" style={{ left: (lastPos?.x ?? 400) + NODE_W + 10, top: (lastPos?.y ?? 250) + NODE_H / 2 - 18 }}>
                        <Popover>
                          <PopoverTrigger asChild>
                            <button className="group/plus flex size-9 items-center justify-center rounded-full bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 text-violet-500 hover:bg-violet-500 hover:text-white hover:border-violet-500 hover:shadow-md hover:shadow-violet-500/25 transition-all duration-200 hover:scale-105">
                              <PlusIcon className="size-4 transition-transform duration-200 group-hover/plus:rotate-90" />
                            </button>
                          </PopoverTrigger>
                          <PopoverContent side="bottom" align="center" className="w-56 p-2 rounded-xl shadow-2xl border-violet-200 dark:border-violet-800">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2 py-1">Ajouter à la fin</p>
                            <button onClick={() => insertActionAt(builderActions.length)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/80 transition-colors text-left">
                              <div className="flex size-8 items-center justify-center rounded-lg bg-green-500"><ZapIcon className="size-4 text-white" /></div>
                              <span className="text-sm font-medium">Action</span>
                            </button>
                            <button onClick={() => insertConditionAt(builderConditions.length)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/80 transition-colors text-left">
                              <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500"><SplitIcon className="size-4 text-white" /></div>
                              <span className="text-sm font-medium">Condition</span>
                            </button>
                          </PopoverContent>
                        </Popover>
                      </div>
                    );
                  })()}

                </div>
                </div>
              </div>

              {/* ── SIDE PANEL EDITOR ── */}
              <div
                className={cn(
                  "relative bg-background overflow-y-auto overflow-x-hidden shrink-0 border-l",
                  selectedFlowNode ? "opacity-100" : "!w-0 !min-w-0 opacity-0 border-l-0"
                )}
                style={selectedFlowNode ? { width: sidePanelWidth, minWidth: 300, maxWidth: '40vw' } : undefined}
              >
                {/* Resize handle */}
                {selectedFlowNode && (
                  <div
                    onMouseDown={handlePanelResizeStart}
                    className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize z-30 group/resize hover:bg-primary/20 active:bg-primary/30 transition-colors"
                  >
                    <div className="absolute left-0.5 top-1/2 -translate-y-1/2 w-0.5 h-8 rounded-full bg-border group-hover/resize:bg-primary/50 transition-colors" />
                  </div>
                )}
                {selectedFlowNode && (
                  <div className="p-6 space-y-6 animate-[panelSlideIn_0.3s_ease_forwards]">

                    {/* ─── TRIGGER EDITOR ─── */}
                    {selectedFlowNode.type === "trigger" && (() => {
                      const tInfo = triggerIconMap[builderTrigger] ?? { icon: ZapIcon, color: "text-blue-500", bg: "bg-blue-100" };
                      const TIcon = tInfo.icon;
                      return (
                        <div className="space-y-5">
                          {/* Panel header */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={cn("flex size-10 items-center justify-center rounded-xl", tInfo.bg)}>
                                <TIcon className={cn("size-5", tInfo.color)} />
                              </div>
                              <div>
                                <p className="text-sm font-semibold">Déclencheur</p>
                                <p className="text-[10px] text-muted-foreground">Modifier l&apos;événement</p>
                              </div>
                            </div>
                            <button onClick={() => setSelectedFlowNode(null)} className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-md hover:bg-muted">
                              <CircleXIcon className="size-4" />
                            </button>
                          </div>

                          <Separator />

                          <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground">Événement déclencheur</label>
                            <div className="space-y-1.5">
                              {triggerEvents.map((evt) => {
                                const evtInfo = triggerIconMap[evt.value] ?? { icon: ZapIcon, color: "text-gray-500", bg: "bg-gray-100" };
                                const EvtIcon = evtInfo.icon;
                                return (
                                  <button
                                    key={evt.value}
                                    onClick={() => setBuilderTrigger(evt.value)}
                                    className={cn(
                                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all text-left",
                                      builderTrigger === evt.value
                                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30 shadow-sm"
                                        : "border-transparent hover:bg-muted/60 hover:border-border"
                                    )}
                                  >
                                    <div className={cn("flex size-8 items-center justify-center rounded-lg shrink-0", evtInfo.bg)}>
                                      <EvtIcon className={cn("size-4", evtInfo.color)} />
                                    </div>
                                    <span className={cn("text-xs", builderTrigger === evt.value ? "font-semibold" : "font-medium")}>{evt.label}</span>
                                    {builderTrigger === evt.value && <CheckIcon className="size-4 text-blue-500 ml-auto shrink-0" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* ─── CONDITION EDITOR ─── */}
                    {selectedFlowNode.type === "condition" && (() => {
                      const cond = builderConditions.find(c => c.id === selectedFlowNode.id);
                      if (!cond) return null;
                      const realIdx = builderConditions.findIndex(c => c.id === cond.id);
                      const cInfo = conditionIconMap[cond.field] ?? { icon: AlertCircleIcon, color: "text-amber-500", bg: "bg-amber-100" };
                      const CIcon = cInfo.icon;
                      return (
                        <div className="space-y-5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={cn("flex size-10 items-center justify-center rounded-xl", cInfo.bg)}>
                                <CIcon className={cn("size-5", cInfo.color)} />
                              </div>
                              <div>
                                <p className="text-sm font-semibold">Condition</p>
                                <p className="text-[10px] text-muted-foreground">Modifier cette condition</p>
                              </div>
                            </div>
                            <button onClick={() => setSelectedFlowNode(null)} className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-md hover:bg-muted">
                              <CircleXIcon className="size-4" />
                            </button>
                          </div>

                          <Separator />

                          <div className="space-y-4">
                            <div className="space-y-2">
                              <label className="text-xs font-medium text-muted-foreground">Champ</label>
                              <div className="grid grid-cols-2 gap-1.5">
                                {conditionFields.map((f) => {
                                  const fInfo = conditionIconMap[f.value] ?? { icon: AlertCircleIcon, color: "text-gray-500", bg: "bg-gray-100" };
                                  const FIcon = fInfo.icon;
                                  return (
                                    <button
                                      key={f.value}
                                      onClick={() => updateCondition(cond.id, "field", f.value)}
                                      className={cn(
                                        "flex items-center gap-2 px-3 py-2 rounded-lg border transition-all text-left",
                                        cond.field === f.value
                                          ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30 shadow-sm"
                                          : "border-transparent hover:bg-muted/60 hover:border-border"
                                      )}
                                    >
                                      <FIcon className={cn("size-3.5 shrink-0", fInfo.color)} />
                                      <span className={cn("text-xs", cond.field === f.value ? "font-semibold" : "font-medium")}>{f.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="space-y-2">
                              <label className="text-xs font-medium text-muted-foreground">Opérateur</label>
                              <div className="flex gap-1.5">
                                {conditionOperators.map((op) => (
                                  <button
                                    key={op.value}
                                    onClick={() => updateCondition(cond.id, "operator", op.value)}
                                    className={cn(
                                      "flex-1 text-center py-2 rounded-lg border text-xs font-mono transition-all",
                                      cond.operator === op.value
                                        ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30 font-bold"
                                        : "border-transparent hover:bg-muted/60 hover:border-border"
                                    )}
                                  >
                                    {op.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-2">
                              <label className="text-xs font-medium text-muted-foreground">Valeur</label>
                              <Input
                                value={cond.value}
                                onChange={(e) => updateCondition(cond.id, "value", e.target.value)}
                                placeholder="Saisissez une valeur..."
                                list={`flow-cond-val-${realIdx}`}
                                className="h-9"
                              />
                              <datalist id={`flow-cond-val-${realIdx}`}>
                                {(conditionValueOptions[cond.field] ?? []).map((v) => (
                                  <option key={v} value={v} />
                                ))}
                              </datalist>
                              {(conditionValueOptions[cond.field] ?? []).length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {(conditionValueOptions[cond.field] ?? []).map((v) => (
                                    <button
                                      key={v}
                                      onClick={() => updateCondition(cond.id, "value", v)}
                                      className={cn(
                                        "text-[10px] px-2 py-1 rounded-md border transition-all",
                                        cond.value === v ? "border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-700 font-medium" : "border-border hover:bg-muted/60"
                                      )}
                                    >
                                      {v}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <Separator />

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 h-8 text-xs gap-1.5"
                              onClick={() => duplicateCondition(cond.id)}
                            >
                              <CopyPlusIcon className="size-3" />
                              Dupliquer
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs gap-1.5 text-red-500 hover:bg-red-50 hover:text-red-600 border-red-200"
                              onClick={() => { deleteConditionFromFlow(cond.id); }}
                            >
                              <Trash2Icon className="size-3" />
                              Supprimer
                            </Button>
                          </div>
                        </div>
                      );
                    })()}

                    {/* ─── ACTION EDITOR ─── */}
                    {selectedFlowNode.type === "action" && (() => {
                      const act = builderActions.find(a => a.id === selectedFlowNode.id);
                      if (!act) return null;
                      const aInfo = actionIconMap[act.type] ?? { icon: ZapIcon, color: "text-green-500", bg: "bg-green-100" };
                      const AIcon = aInfo.icon;
                      return (
                        <div className="space-y-5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={cn("flex size-10 items-center justify-center rounded-xl", aInfo.bg)}>
                                <AIcon className={cn("size-5", aInfo.color)} />
                              </div>
                              <div>
                                <p className="text-sm font-semibold">Action</p>
                                <p className="text-[10px] text-muted-foreground">Modifier cette action</p>
                              </div>
                            </div>
                            <button onClick={() => setSelectedFlowNode(null)} className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-md hover:bg-muted">
                              <CircleXIcon className="size-4" />
                            </button>
                          </div>

                          <Separator />

                          <div className="space-y-4">
                            <div className="space-y-2">
                              <label className="text-xs font-medium text-muted-foreground">Type d&apos;action</label>
                              <div className="space-y-1.5">
                                {actionTypes.map((at) => {
                                  const atInfo = actionIconMap[at.value] ?? { icon: ZapIcon, color: "text-gray-500", bg: "bg-gray-100" };
                                  const AtIcon = atInfo.icon;
                                  return (
                                    <button
                                      key={at.value}
                                      onClick={() => updateAction(act.id, "type", at.value)}
                                      className={cn(
                                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all text-left",
                                        act.type === at.value
                                          ? "border-green-500 bg-green-50 dark:bg-green-950/30 shadow-sm"
                                          : "border-transparent hover:bg-muted/60 hover:border-border"
                                      )}
                                    >
                                      <div className={cn("flex size-8 items-center justify-center rounded-lg shrink-0", atInfo.bg)}>
                                        <AtIcon className={cn("size-4", atInfo.color)} />
                                      </div>
                                      <span className={cn("text-xs", act.type === at.value ? "font-semibold" : "font-medium")}>{at.label}</span>
                                      {act.type === at.value && <CheckIcon className="size-4 text-green-500 ml-auto shrink-0" />}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="space-y-2">
                              <label className="text-xs font-medium text-muted-foreground">Cible</label>
                              <Input
                                value={act.target}
                                onChange={(e) => updateAction(act.id, "target", e.target.value)}
                                placeholder="Saisissez une cible..."
                                list={`flow-act-target-${act.id}`}
                                className="h-9"
                              />
                              <datalist id={`flow-act-target-${act.id}`}>
                                {(actionTargetOptions[act.type] ?? []).map((v) => (
                                  <option key={v} value={v} />
                                ))}
                              </datalist>
                              {(actionTargetOptions[act.type] ?? []).length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {(actionTargetOptions[act.type] ?? []).map((v) => (
                                    <button
                                      key={v}
                                      onClick={() => updateAction(act.id, "target", v)}
                                      className={cn(
                                        "text-[10px] px-2 py-1 rounded-md border transition-all",
                                        act.target === v ? "border-green-400 bg-green-50 dark:bg-green-950/30 text-green-700 font-medium" : "border-border hover:bg-muted/60"
                                      )}
                                    >
                                      {v}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <Separator />

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 h-8 text-xs gap-1.5"
                              onClick={() => duplicateAction(act.id)}
                            >
                              <CopyPlusIcon className="size-3" />
                              Dupliquer
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs gap-1.5 text-red-500 hover:bg-red-50 hover:text-red-600 border-red-200"
                              onClick={() => { deleteActionFromFlow(act.id); }}
                            >
                              <Trash2Icon className="size-3" />
                              Supprimer
                            </Button>
                          </div>
                        </div>
                      );
                    })()}

                  </div>
                )}
              </div>

            </div>

            {/* Simulation Log Panel — Drill-down */}
            {simLogOpen && simLog.length > 0 && (
              <div className="border-t bg-gray-950 text-white shrink-0 animate-[chatSlideUp_0.3s_ease] flex flex-col" style={{ height: simPanelHeight }}>
                {/* Resize handle */}
                <div
                  className="h-1.5 cursor-ns-resize flex items-center justify-center hover:bg-white/10 transition-colors group shrink-0"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    simPanelResizing.current = true;
                    simPanelStartY.current = e.clientY;
                    simPanelStartH.current = simPanelHeight;
                    const onMove = (ev: MouseEvent) => {
                      if (!simPanelResizing.current) return;
                      const dy = simPanelStartY.current - ev.clientY;
                      setSimPanelHeight(Math.max(120, Math.min(600, simPanelStartH.current + dy)));
                    };
                    const onUp = () => {
                      simPanelResizing.current = false;
                      document.removeEventListener("mousemove", onMove);
                      document.removeEventListener("mouseup", onUp);
                    };
                    document.addEventListener("mousemove", onMove);
                    document.addEventListener("mouseup", onUp);
                  }}>
                  <div className="w-10 h-0.5 rounded-full bg-white/20 group-hover:bg-white/40 transition-colors" />
                </div>
                <div className="flex items-center justify-between px-6 py-2.5 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <div className={cn("size-2 rounded-full", simDone ? (simLog.every(l => l.status === "success") ? "bg-emerald-400" : "bg-red-400") : "bg-blue-400 animate-pulse")} />
                      <span className="text-xs font-semibold text-white/90">
                        {simDone
                          ? (simLog.every(l => l.status === "success") ? "Simulation réussie" : "Simulation terminée avec erreurs")
                          : "Simulation en cours..."}
                      </span>
                    </div>
                    {simDone && (
                      <div className="flex items-center gap-3 text-[10px] text-white/50">
                        <span className="flex items-center gap-1"><CircleCheckIcon className="size-3 text-emerald-400" />{simLog.filter(l => l.status === "success").length} OK</span>
                        <span className="flex items-center gap-1"><CircleXIcon className="size-3 text-red-400" />{simLog.filter(l => l.status !== "success").length} échoué</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {simDone && (
                      <button
                        onClick={() => {
                          if (expandedSimSteps.size === simLog.length) setExpandedSimSteps(new Set());
                          else setExpandedSimSteps(new Set(simLog.map(s => s.id)));
                        }}
                        className="text-[10px] text-white/50 hover:text-white/80 transition-colors mr-2">
                        {expandedSimSteps.size === simLog.length ? "Tout réduire" : "Tout déplier"}
                      </button>
                    )}
                    {simDone && (
                      <Button size="sm" variant="ghost" onClick={() => { stopSimulation(); setTimeout(startSimulation, 50); }} className="h-7 text-xs text-white/70 hover:text-white hover:bg-white/10 gap-1.5 px-3">
                        <RotateCcwIcon className="size-3.5" />
                        Relancer
                      </Button>
                    )}
                    <button onClick={() => { setSimLogOpen(false); if (simDone) stopSimulation(); }} className="size-6 rounded-md flex items-center justify-center hover:bg-white/10 transition-colors">
                      <XIcon className="size-3.5 text-white/60" />
                    </button>
                  </div>
                </div>
                <div className="overflow-y-auto px-6 py-3 flex-1 min-h-0">
                  <div className="relative">
                    {simLog.map((entry, idx) => {
                      const isExpanded = expandedSimSteps.has(entry.id);
                      const isLast = idx === simLog.length - 1;
                      const lineColor = entry.status === "success" ? "bg-emerald-500/40" : entry.status === "skipped" ? "bg-white/10" : "bg-red-500/40";
                      const iconBg = entry.status === "success" ? "bg-emerald-500/20" : entry.status === "skipped" ? "bg-white/10" : "bg-red-500/20";
                      const typeBadgeColor = entry.nodeType === "trigger" ? "text-blue-300 border-blue-500/30" : entry.nodeType === "condition" ? "text-amber-300 border-amber-500/30" : "text-emerald-300 border-emerald-500/30";

                      return (
                        <div key={entry.id} className="flex gap-3 animate-[simLogSlide_0.3s_ease]">
                          {/* Timeline */}
                          <div className="flex flex-col items-center">
                            <div className={cn("size-6 rounded-full flex items-center justify-center shrink-0", iconBg)}>
                              {entry.status === "success" && <CheckIcon className="size-3 text-emerald-400" />}
                              {entry.status === "fail" && <XIcon className="size-3 text-red-400" />}
                              {entry.status === "skipped" && <SkipForwardIcon className="size-3 text-white/40" />}
                            </div>
                            {!isLast && <div className={cn("w-0.5 flex-1 min-h-[8px]", lineColor)} />}
                          </div>

                          {/* Content */}
                          <div className={cn("flex-1 min-w-0", !isLast && "pb-2")}>
                            <button
                              onClick={() => {
                                if (!entry.input && !entry.output) return;
                                setExpandedSimSteps(prev => {
                                  const next = new Set(prev);
                                  if (next.has(entry.id)) next.delete(entry.id);
                                  else next.add(entry.id);
                                  return next;
                                });
                              }}
                              className="w-full text-left group">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className={cn("text-[8px] px-1.5 py-0 border-white/20", typeBadgeColor)}>
                                  {entry.nodeType === "trigger" ? "QUAND" : entry.nodeType === "condition" ? "SI" : "ALORS"}
                                </Badge>
                                <span className="text-xs font-medium text-white/90 truncate group-hover:text-white transition-colors">{entry.label}</span>
                                <span className="text-[10px] text-white/40 font-mono ml-auto shrink-0">{entry.duration}</span>
                                {(entry.input || entry.output) && (
                                  <ChevronDownIcon className={cn("size-3 text-white/30 transition-transform shrink-0", isExpanded && "rotate-180")} />
                                )}
                              </div>
                            </button>
                            <p className="text-[10px] text-white/50 mt-0.5">{entry.detail}</p>

                            {/* Error message */}
                            {entry.errorMessage && (
                              <div className="mt-1.5 rounded-md bg-red-500/10 border border-red-500/20 px-3 py-1.5">
                                <p className="text-[10px] text-red-400">{entry.errorMessage}</p>
                              </div>
                            )}

                            {/* Expanded Input/Output */}
                            {isExpanded && (entry.input || entry.output) && (
                              <div className="mt-2 space-y-2">
                                {entry.input && (
                                  <div className="space-y-1">
                                    <p className="text-[9px] font-semibold uppercase tracking-wider text-white/40">Input</p>
                                    <pre className="rounded-md bg-white/5 border border-white/10 p-2 text-[10px] font-mono text-white/70 overflow-x-auto leading-relaxed">{entry.input}</pre>
                                  </div>
                                )}
                                {entry.output && (
                                  <div className="space-y-1">
                                    <p className="text-[9px] font-semibold uppercase tracking-wider text-white/40">Output</p>
                                    <pre className="rounded-md bg-white/5 border border-white/10 p-2 text-[10px] font-mono text-white/70 overflow-x-auto leading-relaxed">{entry.output}</pre>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="px-8 py-4 border-t bg-muted/30 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-6 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <div className="size-2.5 rounded-full bg-blue-500" />
                  <span>{1} déclencheur</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="size-2.5 rotate-45 bg-amber-500 rounded-sm" />
                  <span>{builderConditions.filter(c => c.field && c.value).length} condition{builderConditions.filter(c => c.field && c.value).length !== 1 ? "s" : ""}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="size-2.5 rounded-full bg-green-500" />
                  <span>{builderActions.filter(a => a.type).length} action{builderActions.filter(a => a.type).length !== 1 ? "s" : ""}</span>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={() => setShowFlowVisual(false)} className="h-8 text-xs px-4">
                Fermer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* n8n Workflow Viewer (read-only) */}
      {showN8nViewer && n8nImportedWorkflow && (
        <div className="fixed inset-0 z-50 bg-background flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-3 border-b bg-background shrink-0">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-red-500">
                <WorkflowIcon className="size-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">{n8nImportedWorkflow.name}</h3>
                <p className="text-xs text-muted-foreground">
                  Workflow n8n importé · {n8nImportedWorkflow.nodes.length} nœuds · Lecture seule
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 dark:bg-orange-950/20">
                <FileJsonIcon className="size-3 mr-1" />
                n8n
              </Badge>
              <Badge variant="outline" className="text-muted-foreground">
                Visualisation seule
              </Badge>
              <Button variant="outline" size="sm" onClick={() => setShowN8nViewer(false)}>
                <XIcon className="size-3.5" />
                Fermer
              </Button>
            </div>
          </div>

          {/* Canvas */}
          <div className="flex-1 relative overflow-hidden bg-[radial-gradient(circle_at_1px_1px,_rgba(0,0,0,0.04)_1px,_transparent_0)] bg-[size:28px_28px]">
            <div
              style={{
                transform: `translate(${n8nViewerOffset.x}px, ${n8nViewerOffset.y}px) scale(${n8nViewerZoom})`,
                transformOrigin: "0 0",
                width: "3000px",
                height: "2000px",
              }}
              className="relative"
              onMouseDown={(e) => {
                if (e.button === 0 && e.target === e.currentTarget) {
                  setN8nPanning(true);
                  n8nPanStart.current = { x: e.clientX, y: e.clientY, ox: n8nViewerOffset.x, oy: n8nViewerOffset.y };
                }
              }}
              onMouseMove={(e) => {
                if (n8nPanning) {
                  setN8nViewerOffset({
                    x: n8nPanStart.current.ox + (e.clientX - n8nPanStart.current.x),
                    y: n8nPanStart.current.oy + (e.clientY - n8nPanStart.current.y),
                  });
                }
              }}
              onMouseUp={() => setN8nPanning(false)}
              onMouseLeave={() => setN8nPanning(false)}>

              {/* SVG Connections */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
                <defs>
                  <marker id="n8n-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
                  </marker>
                </defs>
                {Object.entries(n8nImportedWorkflow.connections).map(([fromName, conn]) => {
                  const fromNode = n8nImportedWorkflow.nodes.find(n => n.name === fromName);
                  if (!fromNode || !conn.main) return null;
                  return conn.main.flatMap((outputs, outputIdx) =>
                    outputs.map((target) => {
                      const toNode = n8nImportedWorkflow.nodes.find(n => n.name === target.node);
                      if (!toNode) return null;
                      const path = getN8nBezierPath(fromNode.position, toNode.position);
                      const colors = ["#94a3b8", "#f59e0b", "#ef4444"];
                      const color = colors[outputIdx] ?? "#94a3b8";
                      return (
                        <g key={`${fromName}-${target.node}-${outputIdx}`}>
                          <path d={path} stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" markerEnd="url(#n8n-arrow)" opacity={0.6} />
                          {outputIdx > 0 && (
                            <text>
                              {(() => {
                                const mx = (fromNode.position[0] + 160 + toNode.position[0]) / 2;
                                const my = (fromNode.position[1] + 40 + toNode.position[1] + 40) / 2 - 8;
                                return (
                                  <tspan x={mx} y={my} textAnchor="middle" fontSize="10" fill={color} fontWeight="600">
                                    {outputIdx === 0 ? "true" : "false"}
                                  </tspan>
                                );
                              })()}
                            </text>
                          )}
                        </g>
                      );
                    })
                  );
                })}
              </svg>

              {/* Nodes */}
              {n8nImportedWorkflow.nodes.map((node) => {
                const style = getN8nNodeStyle(node.type);
                const isTrigger = node.type.includes("Trigger") || node.type.includes("trigger");
                const isIf = node.type.includes(".if") || node.type.includes(".switch");
                const shortType = node.type.replace("n8n-nodes-base.", "");
                return (
                  <div
                    key={node.id}
                    className="absolute group"
                    style={{ left: node.position[0], top: node.position[1], width: 160 }}>
                    <div className={cn(
                      "rounded-xl border-2 bg-background p-3 shadow-sm transition-all hover:shadow-md",
                      isTrigger ? "border-rose-200 dark:border-rose-800" :
                      isIf ? "border-green-200 dark:border-green-800" :
                      "border-border"
                    )}>
                      <div className="flex flex-col items-center gap-2 text-center">
                        <div className={cn("flex size-10 items-center justify-center rounded-xl text-lg", style.bg)}>
                          <span>{style.icon}</span>
                        </div>
                        <div>
                          <p className="text-xs font-semibold leading-tight">{node.name}</p>
                          <p className="text-[9px] text-muted-foreground mt-0.5">{shortType}</p>
                        </div>
                      </div>
                    </div>
                    {/* Connection dots */}
                    <div className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 size-2.5 rounded-full border-2 border-border bg-background" />
                    <div className="absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 size-2.5 rounded-full border-2 border-border bg-background" />
                  </div>
                );
              })}
            </div>

            {/* Zoom controls */}
            <div className="absolute bottom-4 left-4 flex items-center gap-1 bg-background rounded-lg border shadow-sm px-2 py-1">
              <Button variant="ghost" size="sm" className="size-7 p-0" onClick={() => setN8nViewerZoom(z => Math.max(0.3, z - 0.1))}>
                <span className="text-sm">−</span>
              </Button>
              <span className="text-xs font-mono w-10 text-center">{Math.round(n8nViewerZoom * 100)}%</span>
              <Button variant="ghost" size="sm" className="size-7 p-0" onClick={() => setN8nViewerZoom(z => Math.min(2, z + 0.1))}>
                <span className="text-sm">+</span>
              </Button>
            </div>

            {/* Info panel */}
            <div className="absolute top-4 right-4 w-56 bg-background rounded-xl border shadow-lg p-4 space-y-3">
              <div className="flex items-center gap-2">
                <WorkflowIcon className="size-4 text-primary" />
                <p className="text-xs font-semibold">Détails du workflow</p>
              </div>
              <Separator />
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Nœuds</span>
                  <span className="font-medium">{n8nImportedWorkflow.nodes.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Connexions</span>
                  <span className="font-medium">{Object.keys(n8nImportedWorkflow.connections).length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Statut</span>
                  <Badge variant="outline" className="text-[10px] h-5">
                    {n8nImportedWorkflow.active ? "Actif" : "Inactif"}
                  </Badge>
                </div>
              </div>
              <Separator />
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Nœuds</p>
                {n8nImportedWorkflow.nodes.map((node) => {
                  const s = getN8nNodeStyle(node.type);
                  return (
                    <div key={node.id} className="flex items-center gap-2 text-xs">
                      <span className={cn("flex size-5 items-center justify-center rounded text-[10px]", s.bg)}>{s.icon}</span>
                      <span className="truncate">{node.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CSS keyframes for flow animations */}
      <style jsx global>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(16px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes dashFlow {
          from { stroke-dashoffset: 20; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes panelSlideIn {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes nodePopIn {
          0% { opacity: 0; transform: scale(0.3) translateY(20px); }
          50% { opacity: 1; transform: scale(1.08) translateY(-4px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
@keyframes ghostBreathe {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.7; }
        }
        @keyframes chatSlideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes chatMsgIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes typingBounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-4px); }
        }
        @keyframes chatFabPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(124,58,237,0.4); }
          50% { box-shadow: 0 0 0 12px rgba(124,58,237,0); }
        }
        @keyframes simRunning {
          0% { box-shadow: 0 0 0 0 rgba(59,130,246,0.5), 0 0 20px rgba(59,130,246,0.3); }
          50% { box-shadow: 0 0 0 12px rgba(59,130,246,0), 0 0 40px rgba(59,130,246,0.1); }
          100% { box-shadow: 0 0 0 0 rgba(59,130,246,0.5), 0 0 20px rgba(59,130,246,0.3); }
        }
        @keyframes simSuccess {
          0% { box-shadow: 0 0 0 0 rgba(34,197,94,0.6); }
          50% { box-shadow: 0 0 0 16px rgba(34,197,94,0); }
          100% { box-shadow: 0 0 0 0 rgba(34,197,94,0); }
        }
        @keyframes simFail {
          0% { box-shadow: 0 0 0 0 rgba(239,68,68,0.6); }
          50% { box-shadow: 0 0 0 16px rgba(239,68,68,0); }
          100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); }
        }
        @keyframes simPulseOrb {
          0%, 100% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.4); opacity: 0.3; }
        }
        @keyframes simLogSlide {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

        </div>
    </div>

    {/* ── Workflow Live Studio ── */}
    {openedWorkflow && (
      <WorkflowLiveStudio
        workflow={openedWorkflow}
        n8nBaseUrl={localUrl || "http://localhost:5678"}
        onClose={() => setOpenedWorkflow(null)}
      />
    )}
    </>
  );
}
