"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  Search,
  Download,
  Plus,
  Calendar,
  Play,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Repeat,
  Pencil,
  Trash2,
  Sparkles,
  GripVertical,
  Copy,
  Pause,
  X,
  Filter,
  Users,
  Bell,
  Mail,
  MessageSquare,
  Check,
  Plug,
  Settings2,
  RotateCcw,
  Clock,
  Activity,
} from "lucide-react";
import { toast } from "sonner";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import type { UnitTask, RecurringTask } from "../data/schema";

interface PlannedTasksPageProps {
  unitTasks: UnitTask[];
  recurringTasks: RecurringTask[];
}

const USERS = ["Sophie B.", "Thomas R.", "Alice M.", "Marc L.", "Julie D."];

const USER_COLORS: Record<string, string> = {
  "Sophie B.": "bg-pink-500",
  "Thomas R.": "bg-blue-500",
  "Alice M.": "bg-emerald-500",
  "Marc L.": "bg-amber-500",
  "Julie D.": "bg-violet-500",
};

function getInitials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

function UserAvatar({ name }: { name: string }) {
  const color = USER_COLORS[name] ?? "bg-gray-500";
  return (
    <div className="flex items-center gap-2">
      <Avatar className="size-7">
        <AvatarFallback className={`${color} text-white text-[10px] font-semibold`}>
          {getInitials(name)}
        </AvatarFallback>
      </Avatar>
      <span className="text-sm">{name}</span>
    </div>
  );
}

function AISummary({
  unitTasks,
  recurringTasks,
}: {
  unitTasks: UnitTask[];
  recurringTasks: RecurringTask[];
}) {
  const { t } = useTranslation();
  const upcoming = [
    ...unitTasks.filter((task) => task.status === "planifiee"),
    ...recurringTasks.filter((task) => task.status === "actif"),
  ];
  const errors = [
    ...unitTasks.filter((task) => task.status === "erreur"),
    ...recurringTasks.filter((task) => task.status === "erreur"),
  ];

  const parts: string[] = [];
  if (upcoming.length > 0) {
    parts.push(`${upcoming.length} tâche${upcoming.length > 1 ? "s" : ""} active${upcoming.length > 1 ? "s" : ""} cette semaine`);
  }
  if (errors.length > 0) {
    const names = errors.map((e) => e.name).join(", ");
    parts.push(`${errors.length} en erreur (${names}) — action recommandée`);
  }
  const done = [
    ...unitTasks.filter((task) => task.status === "terminee"),
    ...recurringTasks.filter((task) => task.status === "terminee"),
  ];
  if (done.length > 0) {
    parts.push(`${done.length} terminée${done.length > 1 ? "s" : ""}`);
  }

  if (parts.length === 0) return null;

  return (
    <div className="flex items-start gap-3 rounded-xl border border-violet-200 bg-violet-50/50 px-5 py-4 dark:border-violet-800 dark:bg-violet-950/20">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-900/50">
        <Sparkles className="size-4 text-violet-600 dark:text-violet-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-violet-900 dark:text-violet-200">
          {t("planned.ai_summary")}
        </p>
        <p className="text-sm text-violet-700 dark:text-violet-300 mt-0.5">
          {parts.join(" · ")}
        </p>
      </div>
    </div>
  );
}

// --- MCP Integrations ---
interface McpItem {
  name: string;
  desc: string;
  color: string;
  defaultConnected?: boolean;
}

const MCP_SECTIONS: { title: string; items: McpItem[] }[] = [
  {
    title: "Gestion de projet",
    items: [
      { name: "Asana", desc: "Projets, tâches et sous-tâches", color: "bg-red-500", defaultConnected: true },
      { name: "Linear", desc: "Issues, cycles et projets", color: "bg-violet-600" },
      { name: "Jira", desc: "Tâches, epics et sprints Agile", color: "bg-blue-600", defaultConnected: true },
      { name: "ClickUp", desc: "Tâches, listes et espaces", color: "bg-violet-500" },
      { name: "Monday.com", desc: "Boards, items et automatisations", color: "bg-red-600" },
      { name: "Basecamp", desc: "To-dos, hill charts et campfires", color: "bg-emerald-600" },
    ],
  },
  {
    title: "Productivité & to-do",
    items: [
      { name: "Todoist", desc: "Tâches, projets et filtres", color: "bg-red-500" },
      { name: "Notion", desc: "Notes, bases de données, wikis", color: "bg-gray-900 dark:bg-gray-100", defaultConnected: true },
      { name: "TickTick", desc: "Tâches, habitudes et pomodoro", color: "bg-blue-500" },
      { name: "Things 3", desc: "Tâches GTD — macOS / iOS", color: "bg-blue-400" },
      { name: "Obsidian Tasks", desc: "Tâches dans les notes markdown", color: "bg-violet-700" },
    ],
  },
  {
    title: "Automatisation & DevOps",
    items: [
      { name: "GitHub Issues", desc: "Issues, milestones et projets", color: "bg-gray-800 dark:bg-gray-200", defaultConnected: true },
      { name: "GitLab Issues", desc: "Issues, boards et epics", color: "bg-orange-600" },
      { name: "Créer un workflow n8n", desc: "Construire et activer un workflow d'automatisation", color: "bg-red-500" },
      { name: "Zapier", desc: "Zaps et actions déclenchées", color: "bg-orange-500" },
      { name: "Make (Integromat)", desc: "Scénarios et modules planifiés", color: "bg-violet-600" },
    ],
  },
];

const FREQUENCIES = [
  "Quotidien à 2h",
  "Toutes les 6h",
  "Tous les dimanches",
  "Tous les lundis 8h",
  "1er du mois",
  "Tous les 3 mois",
];

const getUnitStatuses = (t: (key: string) => string) => [
  { value: "planifiee", label: t("planned.status_planned") },
  { value: "terminee", label: t("planned.status_completed") },
  { value: "erreur", label: t("planned.status_error") },
  { value: "annulee", label: t("planned.status_canceled") },
];

const getRecurringStatuses = (t: (key: string) => string) => [
  { value: "actif", label: t("planned.status_active") },
  { value: "erreur", label: t("planned.status_error") },
  { value: "pause", label: t("planned.status_paused") },
  { value: "terminee", label: t("planned.status_completed") },
];

// --- Status Badge ---
function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  switch (status) {
    case "planifiee":
      return (
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
          {t("planned.status_planned")}
        </span>
      );
    case "terminee":
      return (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
          {t("planned.status_completed")}
        </span>
      );
    case "actif":
      return (
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
          {t("planned.status_active")}
        </span>
      );
    case "erreur":
      return (
        <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-400">
          {t("planned.status_error")}
        </span>
      );
    case "pause":
      return (
        <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
          {t("planned.status_paused")}
        </span>
      );
    case "annulee":
      return (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-500">
          {t("planned.status_canceled")}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
          {status}
        </span>
      );
  }
}

// --- Filter type ---
type StatusFilter = "all" | "active" | "error" | "done";
type TypeFilter = "all" | "unitaire" | "recurrente";

// --- Sparkline (mini SVG line chart) ---
function Sparkline({
  data,
  color,
  width = 64,
  height = 20,
}: {
  data: number[];
  color: string;
  width?: number;
  height?: number;
}) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((v - min) / range) * (height - 2) - 1;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={color}
      />
    </svg>
  );
}

// --- Stats Card ---
function StatCard({
  icon: Icon,
  value,
  label,
  iconBg,
  iconColor,
  active,
  onClick,
  sparkData,
  sparkColor,
}: {
  icon: React.ElementType;
  value: number;
  label: string;
  iconBg: string;
  iconColor: string;
  active: boolean;
  onClick: () => void;
  sparkData?: number[];
  sparkColor?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 rounded-xl border bg-card px-5 py-4 text-left transition-all duration-200 cursor-pointer hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] ${
        active
          ? "ring-2 ring-violet-500 border-violet-500 shadow-md"
          : "hover:border-muted-foreground/30"
      }`}
    >
      <div
        className={`flex size-10 items-center justify-center rounded-lg transition-transform duration-200 ${
          active ? "scale-110" : ""
        } ${iconBg}`}
      >
        <Icon className={`size-5 ${iconColor}`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-end justify-between gap-2">
          <p className="text-2xl font-bold">{value}</p>
          {sparkData && sparkColor && (
            <Sparkline data={sparkData} color={sparkColor} />
          )}
        </div>
        <p className="text-muted-foreground text-sm">{label}</p>
      </div>
    </button>
  );
}

// --- Urgency Badge ---
function UrgencyBadge({ nextExecution }: { nextExecution: string | null }) {
  const { t } = useTranslation();
  if (!nextExecution) return null;

  // Parse dates in dd/mm or dd/mm/yyyy format
  const parts = nextExecution.split("/");
  if (parts.length < 2) return null;

  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parts[2] ? parseInt(parts[2], 10) : new Date().getFullYear();
  const execDate = new Date(year, month, day);
  const now = new Date();
  const diffMs = execDate.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffHours <= 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-400 animate-pulse">
        <Clock className="size-2.5" />
        {t("planned.overdue")}
      </span>
    );
  }
  if (diffHours <= 24) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-400">
        <Clock className="size-2.5" />
        {t("planned.soon")}
      </span>
    );
  }
  if (diffHours <= 72) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
        <Clock className="size-2.5" />
        &lt;3j
      </span>
    );
  }
  return null;
}

// --- Health Ring (SVG circular progress) ---
function HealthRing({
  successRate,
  size = 48,
}: {
  successRate: number;
  size?: number;
}) {
  const strokeWidth = 5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (successRate / 100) * circumference;
  const color =
    successRate >= 80
      ? "text-emerald-500"
      : successRate >= 50
        ? "text-amber-500"
        : "text-red-500";

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/30"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${color} transition-all duration-700 ease-out`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">
        {successRate}%
      </span>
    </div>
  );
}

// --- Sortable Table Row (DnD wrapper) ---
function SortableTableRow({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <TableRow
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
      }}
      className={isDragging ? "bg-muted/30 relative z-10" : ""}
    >
      <TableCell className="pl-3 w-10">
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing p-1 text-muted-foreground/40 hover:text-muted-foreground transition-colors"
        >
          <GripVertical className="size-4" />
        </button>
      </TableCell>
      {children}
    </TableRow>
  );
}

// --- Execute Popover ---

function ExecutePopover({
  taskName,
  onExecuteNow,
  onSchedule,
}: {
  taskName: string;
  onExecuteNow: () => void;
  onSchedule: (date: string, time: string) => void;
}) {
  const { t } = useTranslation();
  const [mode, setMode] = React.useState<"menu" | "schedule">("menu");
  const [date, setDate] = React.useState("");
  const [time, setTime] = React.useState("");
  const [open, setOpen] = React.useState(false);

  const resetAndClose = () => {
    setMode("menu");
    setDate("");
    setTime("");
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setMode("menu"); setDate(""); setTime(""); } }}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:hover:bg-emerald-950/50 dark:border-emerald-800"
          title={t("planned.execute")}
        >
          <Play className="size-3" />
          {t("planned.execute")}
        </Button>
      </PopoverTrigger>
      <PopoverContent side="left" align="start" className="w-72 p-0 rounded-2xl shadow-xl">
        {mode === "menu" ? (
          <div className="p-2 space-y-1">
            {/* Header */}
            <div className="px-3 py-2.5 border-b border-border/50 -mx-2 -mt-2 mb-1 rounded-t-2xl bg-muted/30">
              <p className="text-xs font-semibold text-foreground">{t("planned.execute_task")}</p>
              <p className="text-[10px] text-muted-foreground truncate mt-0.5">{taskName}</p>
            </div>

            {/* Execute now */}
            <button
              onClick={() => { onExecuteNow(); resetAndClose(); }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all hover:bg-emerald-50 dark:hover:bg-emerald-950/30 group"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/30 group-hover:bg-emerald-200 dark:group-hover:bg-emerald-900/50 transition-colors">
                <Play className="size-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">{t("planned.execute_now")}</p>
                <p className="text-[10px] text-muted-foreground">{t("planned.execute_now_desc")}</p>
              </div>
            </button>

            {/* Schedule */}
            <button
              onClick={() => setMode("schedule")}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all hover:bg-blue-50 dark:hover:bg-blue-950/30 group"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/30 group-hover:bg-blue-200 dark:group-hover:bg-blue-900/50 transition-colors">
                <Calendar className="size-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">{t("planned.schedule_execution")}</p>
                <p className="text-[10px] text-muted-foreground">{t("planned.schedule_execution_desc")}</p>
              </div>
            </button>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {/* Header */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMode("menu")}
                className="flex size-7 items-center justify-center rounded-lg hover:bg-muted transition-colors"
              >
                <ChevronRight className="size-4 rotate-180" />
              </button>
              <div>
                <p className="text-sm font-semibold">{t("planned.schedule_execution")}</p>
                <p className="text-[10px] text-muted-foreground truncate max-w-[180px]">{taskName}</p>
              </div>
            </div>

            {/* Date input */}
            <div className="space-y-1.5">
              <Label className="text-xs">{t("planned.date")}</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-9 text-sm"
                min={new Date().toISOString().split("T")[0]}
              />
            </div>

            {/* Time input */}
            <div className="space-y-1.5">
              <Label className="text-xs">{t("planned.time")}</Label>
              <Input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="h-9 text-sm"
              />
            </div>

            {/* Confirm */}
            <Button
              size="sm"
              className="w-full gap-2 bg-blue-600 hover:bg-blue-700 text-white"
              disabled={!date || !time}
              onClick={() => {
                onSchedule(date, time);
                resetAndClose();
              }}
            >
              <Calendar className="size-3.5" />
              {t("planned.confirm_schedule")}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

// --- Main Component ---
export function PlannedTasksPage({
  unitTasks: initialUnitTasks,
  recurringTasks: initialRecurringTasks,
}: PlannedTasksPageProps) {
  const { t } = useTranslation();
  const [unitTasks, setUnitTasks] = React.useState(initialUnitTasks);
  const [recurringTasks, setRecurringTasks] = React.useState(
    initialRecurringTasks
  );
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [unitOpen, setUnitOpen] = React.useState(false);
  const [recurringOpen, setRecurringOpen] = React.useState(false);

  // --- Advanced filter state ---
  const [filterUser, setFilterUser] = React.useState("");
  const [filterType, setFilterType] = React.useState<TypeFilter>("all");

  // --- Import dialog state ---
  const [importOpen, setImportOpen] = React.useState(false);

  // --- Create dialog state ---
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [taskType, setTaskType] = React.useState<"unitaire" | "recurrente">(
    "unitaire"
  );
  const [taskName, setTaskName] = React.useState("");
  const [taskPrompt, setTaskPrompt] = React.useState("");
  const [taskUser, setTaskUser] = React.useState("");
  const [taskDate, setTaskDate] = React.useState("");
  const [taskTime, setTaskTime] = React.useState("");
  const [taskFrequency, setTaskFrequency] = React.useState("");

  // --- Edit dialog state ---
  const [editOpen, setEditOpen] = React.useState(false);
  const [editKind, setEditKind] = React.useState<"unit" | "recurring">("unit");
  const [editId, setEditId] = React.useState("");
  const [editName, setEditName] = React.useState("");
  const [editUser, setEditUser] = React.useState("");
  const [editStatus, setEditStatus] = React.useState("");
  const [editScheduledDate, setEditScheduledDate] = React.useState("");
  const [editNextExecution, setEditNextExecution] = React.useState("");
  const [editFrequency, setEditFrequency] = React.useState("");

  // --- Delete confirmation state ---
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<{
    id: string;
    name: string;
    kind: "unit" | "recurring";
  } | null>(null);

  // --- MCP connection state ---
  const [mcpConnections, setMcpConnections] = React.useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const section of MCP_SECTIONS) {
      for (const item of section.items) {
        if (item.defaultConnected) initial[item.name] = true;
      }
    }
    return initial;
  });

  function toggleMcpConnection(name: string) {
    const wasConnected = mcpConnections[name] ?? false;
    setMcpConnections((prev) => ({ ...prev, [name]: !wasConnected }));
    toast.success(
      wasConnected ? t("planned.integration_disconnected") : t("planned.integration_connected"),
      { description: name }
    );
  }

  const connectedCount = Object.values(mcpConnections).filter(Boolean).length;

  // --- Notifications / Webhooks state ---
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [notifEmailFailure, setNotifEmailFailure] = React.useState(true);
  const [notifEmailSuccess, setNotifEmailSuccess] = React.useState(false);
  const [notifSlackFailure, setNotifSlackFailure] = React.useState(true);
  const [notifSlackSuccess, setNotifSlackSuccess] = React.useState(false);
  const [notifWebhookUrl, setNotifWebhookUrl] = React.useState("");
  const [notifWebhookEnabled, setNotifWebhookEnabled] = React.useState(false);

  // --- DnD sensors ---
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  // --- DnD handlers ---
  function handleDragEndUnit(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setUnitTasks((prev) => {
        const oldIndex = prev.findIndex((t) => t.id === active.id);
        const newIndex = prev.findIndex((t) => t.id === over.id);
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  }

  function handleDragEndRecurring(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setRecurringTasks((prev) => {
        const oldIndex = prev.findIndex((t) => t.id === active.id);
        const newIndex = prev.findIndex((t) => t.id === over.id);
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  }

  // --- Delete helpers ---
  function requestDelete(id: string, name: string, kind: "unit" | "recurring") {
    setPendingDelete({ id, name, kind });
    setDeleteConfirmOpen(true);
  }

  function confirmDelete() {
    if (!pendingDelete) return;
    if (pendingDelete.kind === "unit") {
      const deletedTask = unitTasks.find((t) => t.id === pendingDelete.id);
      setUnitTasks((prev) => prev.filter((t) => t.id !== pendingDelete.id));
      toast.success(t("planned.task_deleted"), {
        description: pendingDelete.name,
        action: {
          label: t("planned.undo"),
          onClick: () => {
            if (deletedTask) {
              setUnitTasks((prev) => [...prev, deletedTask]);
            }
          },
        },
      });
    } else {
      const deletedTask = recurringTasks.find((t) => t.id === pendingDelete.id);
      setRecurringTasks((prev) => prev.filter((t) => t.id !== pendingDelete.id));
      toast.success(t("planned.task_deleted"), {
        description: pendingDelete.name,
        action: {
          label: t("planned.undo"),
          onClick: () => {
            if (deletedTask) {
              setRecurringTasks((prev) => [...prev, deletedTask]);
            }
          },
        },
      });
    }
    setDeleteConfirmOpen(false);
    setPendingDelete(null);
  }

  // --- Create form helpers ---
  function resetForm() {
    setTaskType("unitaire");
    setTaskName("");
    setTaskPrompt("");
    setTaskUser("");
    setTaskDate("");
    setTaskTime("");
    setTaskFrequency("");
  }

  function handleCreate() {
    if (!taskName || !taskUser) return;

    if (taskType === "unitaire") {
      const dateStr = taskDate
        ? `${taskDate.split("-").reverse().join("/")}${taskTime ? ` ${taskTime}` : ""}`
        : "";
      const nextExec = taskDate
        ? taskDate.split("-").reverse().slice(0, 2).join("/")
        : null;

      const newTask: UnitTask = {
        id: `ut-${Date.now()}`,
        name: taskName,
        user: taskUser,
        scheduledDate: dateStr,
        lastExecution: null,
        nextExecution: nextExec,
        status: "planifiee",
      };
      setUnitTasks((prev) => [...prev, newTask]);
      setUnitOpen(true);
      toast.success(t("planned.task_created"), {
        description: taskName,
        action: {
          label: t("planned.undo"),
          onClick: () => {
            setUnitTasks((prev) => prev.filter((t) => t.id !== newTask.id));
          },
        },
      });
    } else {
      const newTask: RecurringTask = {
        id: `rt-${Date.now()}`,
        name: taskName,
        user: taskUser,
        frequency: taskFrequency,
        lastExecution: null,
        nextExecution: null,
        status: "actif",
      };
      setRecurringTasks((prev) => [...prev, newTask]);
      setRecurringOpen(true);
      toast.success(t("planned.task_created"), {
        description: taskName,
        action: {
          label: t("planned.undo"),
          onClick: () => {
            setRecurringTasks((prev) => prev.filter((t) => t.id !== newTask.id));
          },
        },
      });
    }

    resetForm();
    setDialogOpen(false);
  }

  // --- Edit helpers ---
  function openEditUnit(task: UnitTask) {
    setEditKind("unit");
    setEditId(task.id);
    setEditName(task.name);
    setEditUser(task.user);
    setEditStatus(task.status);
    setEditScheduledDate(task.scheduledDate);
    setEditNextExecution(task.nextExecution ?? "");
    setEditFrequency("");
    setEditOpen(true);
  }

  function openEditRecurring(task: RecurringTask) {
    setEditKind("recurring");
    setEditId(task.id);
    setEditName(task.name);
    setEditUser(task.user);
    setEditStatus(task.status);
    setEditScheduledDate("");
    setEditNextExecution(task.nextExecution ?? "");
    setEditFrequency(task.frequency);
    setEditOpen(true);
  }

  function handleSaveEdit() {
    if (editKind === "unit") {
      const oldTask = unitTasks.find((t) => t.id === editId);
      setUnitTasks((prev) =>
        prev.map((t) =>
          t.id === editId
            ? {
                ...t,
                user: editUser,
                status: editStatus as UnitTask["status"],
                scheduledDate: editScheduledDate,
                nextExecution: editNextExecution || null,
              }
            : t
        )
      );
      toast.success(t("planned.task_modified"), {
        description: editName,
        action: {
          label: t("planned.undo"),
          onClick: () => {
            if (oldTask) {
              setUnitTasks((prev) =>
                prev.map((t) => (t.id === editId ? oldTask : t))
              );
            }
          },
        },
      });
    } else {
      const oldTask = recurringTasks.find((t) => t.id === editId);
      setRecurringTasks((prev) =>
        prev.map((t) =>
          t.id === editId
            ? {
                ...t,
                user: editUser,
                status: editStatus as RecurringTask["status"],
                frequency: editFrequency,
                nextExecution: editNextExecution || null,
              }
            : t
        )
      );
      toast.success(t("planned.task_modified"), {
        description: editName,
        action: {
          label: t("planned.undo"),
          onClick: () => {
            if (oldTask) {
              setRecurringTasks((prev) =>
                prev.map((t) => (t.id === editId ? oldTask : t))
              );
            }
          },
        },
      });
    }
    setEditOpen(false);
  }

  function handleDeleteFromEdit() {
    requestDelete(editId, editName, editKind);
    setEditOpen(false);
  }

  function handleDeleteUnit(task: UnitTask) {
    requestDelete(task.id, task.name, "unit");
  }

  function handleDeleteRecurring(task: RecurringTask) {
    requestDelete(task.id, task.name, "recurring");
  }

  // --- Duplicate helpers ---
  function handleDuplicateUnit(task: UnitTask) {
    const copy: UnitTask = {
      ...task,
      id: `ut-${Date.now()}`,
      name: `${task.name} ${t("planned.copy_suffix")}`,
      status: "planifiee",
      lastExecution: null,
    };
    setUnitTasks((prev) => [...prev, copy]);
    toast.success(t("planned.task_duplicated"), {
      description: copy.name,
      action: {
        label: t("planned.undo"),
        onClick: () => {
          setUnitTasks((prev) => prev.filter((t) => t.id !== copy.id));
        },
      },
    });
  }

  function handleDuplicateRecurring(task: RecurringTask) {
    const copy: RecurringTask = {
      ...task,
      id: `rt-${Date.now()}`,
      name: `${task.name} ${t("planned.copy_suffix")}`,
      status: "actif",
      lastExecution: null,
    };
    setRecurringTasks((prev) => [...prev, copy]);
    toast.success(t("planned.task_duplicated"), {
      description: copy.name,
      action: {
        label: t("planned.undo"),
        onClick: () => {
          setRecurringTasks((prev) => prev.filter((t) => t.id !== copy.id));
        },
      },
    });
  }

  // --- Pause / Resume toggle for recurring tasks ---
  function handleTogglePause(task: RecurringTask) {
    const newStatus: RecurringTask["status"] =
      task.status === "pause" ? "actif" : "pause";
    const prevStatus = task.status;
    setRecurringTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t))
    );
    toast.success(
      newStatus === "pause" ? t("planned.task_paused") : t("planned.task_reactivated"),
      {
        description: task.name,
        action: {
          label: t("planned.undo"),
          onClick: () => {
            setRecurringTasks((prev) =>
              prev.map((t) =>
                t.id === task.id ? { ...t, status: prevStatus } : t
              )
            );
          },
        },
      }
    );
  }

  // --- Retry (auto-retry with Jaido) ---
  function handleRetryUnit(task: UnitTask) {
    const prevStatus = task.status;
    setUnitTasks((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, status: "planifiee" as const, lastExecution: null } : t
      )
    );
    toast.success(t("planned.retry_in_progress"), {
      description: t("planned.jaido_adapting", { name: task.name }),
      icon: <Sparkles className="size-4 text-violet-500" />,
      action: {
        label: t("planned.undo"),
        onClick: () => {
          setUnitTasks((prev) =>
            prev.map((t) =>
              t.id === task.id ? { ...t, status: prevStatus } : t
            )
          );
        },
      },
    });
  }

  function handleRetryRecurring(task: RecurringTask) {
    const prevStatus = task.status;
    setRecurringTasks((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, status: "actif" as const, lastExecution: null } : t
      )
    );
    toast.success(t("planned.retry_in_progress"), {
      description: t("planned.jaido_adapting", { name: task.name }),
      icon: <Sparkles className="size-4 text-violet-500" />,
      action: {
        label: t("planned.undo"),
        onClick: () => {
          setRecurringTasks((prev) =>
            prev.map((t) =>
              t.id === task.id ? { ...t, status: prevStatus } : t
            )
          );
        },
      },
    });
  }

  // --- Execute now (manual run) ---
  function handleExecuteNowUnit(task: UnitTask) {
    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}`;
    setUnitTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? { ...t, status: "terminee" as const, lastExecution: dateStr }
          : t
      )
    );
    toast.success(t("planned.execution_started"), {
      description: task.name,
      icon: <Play className="size-4 text-emerald-500" />,
    });
  }

  function handleExecuteNowRecurring(task: RecurringTask) {
    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}`;
    setRecurringTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? { ...t, lastExecution: dateStr }
          : t
      )
    );
    toast.success(t("planned.execution_started"), {
      description: task.name,
      icon: <Play className="size-4 text-emerald-500" />,
    });
  }

  // --- Schedule execution (run at specific time) ---
  function handleScheduleExecuteUnit(task: UnitTask, date: string, time: string) {
    setUnitTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              status: "planifiee" as const,
              scheduledDate: `${date} ${time}`,
              nextExecution: date.split("-").reverse().slice(0, 2).join("/"),
            }
          : t
      )
    );
    toast.success(t("planned.execution_scheduled"), {
      description: `${task.name} — ${date} ${t("planned.at")} ${time}`,
      icon: <Calendar className="size-4 text-blue-500" />,
    });
  }

  function handleScheduleExecuteRecurring(task: RecurringTask, date: string, time: string) {
    setRecurringTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              nextExecution: date.split("-").reverse().slice(0, 2).join("/"),
            }
          : t
      )
    );
    toast.success(t("planned.execution_scheduled"), {
      description: `${task.name} — ${date} ${t("planned.at")} ${time}`,
      icon: <Calendar className="size-4 text-blue-500" />,
    });
  }

  // --- Clear all filters ---
  function clearAllFilters() {
    setSearch("");
    setStatusFilter("all");
    setFilterUser("");
    setFilterType("all");
  }

  const hasActiveFilters =
    filterUser !== "" || filterType !== "all" || statusFilter !== "all";

  // --- Computed values ---
  const totalTasks = unitTasks.length + recurringTasks.length;
  const activeTasks =
    unitTasks.filter((t) => t.status === "planifiee").length +
    recurringTasks.filter((t) => t.status === "actif").length;
  const errorTasks =
    unitTasks.filter((t) => t.status === "erreur").length +
    recurringTasks.filter((t) => t.status === "erreur").length;
  const doneTasks =
    unitTasks.filter((t) => t.status === "terminee").length +
    recurringTasks.filter((t) => t.status === "terminee").length;

  const unitPlanned = unitTasks.filter(
    (t) => t.status === "planifiee"
  ).length;
  const unitDone = unitTasks.filter((t) => t.status === "terminee").length;
  const recurringActive = recurringTasks.filter(
    (t) => t.status === "actif"
  ).length;
  const recurringError = recurringTasks.filter(
    (t) => t.status === "erreur"
  ).length;

  // Sparkline data (simulated 7-day trend based on current values)
  const sparkTotal = React.useMemo(() => {
    const base = Math.max(totalTasks - 3, 1);
    return [base, base + 1, base, base + 2, base + 1, base + 2, totalTasks];
  }, [totalTasks]);

  const sparkActive = React.useMemo(() => {
    const base = Math.max(activeTasks - 2, 0);
    return [base, base + 1, base + 2, base + 1, base + 2, base + 1, activeTasks];
  }, [activeTasks]);

  const sparkError = React.useMemo(() => {
    const base = Math.max(errorTasks + 1, 1);
    return [base, base - 1, base, errorTasks + 2, errorTasks + 1, errorTasks, errorTasks];
  }, [errorTasks]);

  const sparkDone = React.useMemo(() => {
    const base = Math.max(doneTasks - 4, 0);
    return [base, base + 1, base + 1, base + 2, base + 3, base + 3, doneTasks];
  }, [doneTasks]);

  // Health / success rate
  const successRate =
    totalTasks > 0
      ? Math.round(((doneTasks + activeTasks) / totalTasks) * 100)
      : 100;

  // Apply search + status + user + type filters
  const filteredUnit = unitTasks.filter((t) => {
    const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (filterUser && t.user !== filterUser) return false;
    switch (statusFilter) {
      case "active":
        return t.status === "planifiee";
      case "error":
        return t.status === "erreur";
      case "done":
        return t.status === "terminee";
      default:
        return true;
    }
  });
  const filteredRecurring = recurringTasks.filter((t) => {
    const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (filterUser && t.user !== filterUser) return false;
    switch (statusFilter) {
      case "active":
        return t.status === "actif";
      case "error":
        return t.status === "erreur";
      case "done":
        return t.status === "terminee";
      default:
        return true;
    }
  });

  const showUnitSection = filterType === "all" || filterType === "unitaire";
  const showRecurringSection = filterType === "all" || filterType === "recurrente";

  const canCreate =
    taskName.trim() !== "" &&
    taskUser !== "" &&
    (taskType === "unitaire" || taskFrequency !== "");

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight">
          {t("planned.title")}
        </h1>
      </div>

      {/* AI Summary */}
      <AISummary unitTasks={unitTasks} recurringTasks={recurringTasks} />

      {/* Search + Filters + Actions */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 flex-1">
            <div className="relative w-full sm:max-w-xs">
              <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
              <Input
                placeholder={t("planned.search_task")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Filter Popover */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={`gap-1.5 ${
                    hasActiveFilters
                      ? "border-violet-500 text-violet-600 dark:text-violet-400"
                      : ""
                  }`}
                >
                  <Filter className="size-4" />
                  {t("planned.filters")}
                  {hasActiveFilters && (
                    <span className="flex size-5 items-center justify-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-700 dark:bg-violet-900 dark:text-violet-300">
                      {[filterUser, filterType !== "all", statusFilter !== "all"].filter(Boolean).length}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-72 p-4">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("planned.user")}
                    </Label>
                    <Select value={filterUser || "all_users"} onValueChange={(v) => setFilterUser(v === "all_users" ? "" : v)}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t("planned.all_users")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all_users">{t("planned.all_users")}</SelectItem>
                        {USERS.map((user) => (
                          <SelectItem key={user} value={user}>
                            {user}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("planned.task_type")}
                    </Label>
                    <Select value={filterType} onValueChange={(v) => setFilterType(v as TypeFilter)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t("planned.all_types")}</SelectItem>
                        <SelectItem value="unitaire">{t("planned.unit_type")}</SelectItem>
                        <SelectItem value="recurrente">{t("planned.recurring_type")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {hasActiveFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-muted-foreground"
                      onClick={clearAllFilters}
                    >
                      {t("planned.reset_filters")}
                    </Button>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setNotifOpen(true)}
            >
              <Bell className="mr-1.5 size-4" />
              {t("planned.alerts")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setImportOpen(true)}
            >
              <Download className="mr-1.5 size-4" />
              {t("planned.import")}
              {connectedCount > 0 && (
                <span className="ml-1.5 flex size-5 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
                  {connectedCount}
                </span>
              )}
            </Button>
            <Button
              size="sm"
              className="bg-violet-600 hover:bg-violet-700 text-white"
              onClick={() => {
                resetForm();
                setDialogOpen(true);
              }}
            >
              <Plus className="mr-1.5 size-4" />
              {t("planned.new_task")}
            </Button>
          </div>
        </div>

        {/* Active filter chips */}
        {(filterUser || filterType !== "all") && (
          <div className="flex flex-wrap items-center gap-2">
            {filterUser && (
              <Badge
                variant="secondary"
                className="gap-1.5 pr-1 pl-2 py-1 text-xs"
              >
                <Users className="size-3" />
                {filterUser}
                <button
                  onClick={() => setFilterUser("")}
                  className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20 transition-colors"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            )}
            {filterType !== "all" && (
              <Badge
                variant="secondary"
                className="gap-1.5 pr-1 pl-2 py-1 text-xs"
              >
                {filterType === "unitaire" ? (
                  <Calendar className="size-3" />
                ) : (
                  <Repeat className="size-3" />
                )}
                {filterType === "unitaire" ? t("planned.unit_type") : t("planned.recurring_type")}
                <button
                  onClick={() => setFilterType("all")}
                  className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20 transition-colors"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            )}
            <button
              onClick={() => {
                setFilterUser("");
                setFilterType("all");
              }}
              className="text-muted-foreground hover:text-foreground text-xs transition-colors"
            >
              {t("planned.clear_all")}
            </button>
          </div>
        )}
      </div>

      {/* Stats Cards + Health Ring */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] items-center">
        <StatCard
          icon={Calendar}
          value={totalTasks}
          label={t("planned.total")}
          iconBg="bg-blue-50 dark:bg-blue-950/50"
          iconColor="text-blue-600 dark:text-blue-400"
          active={statusFilter === "all"}
          onClick={() => {
            setStatusFilter("all");
          }}
          sparkData={sparkTotal}
          sparkColor="text-blue-400"
        />
        <StatCard
          icon={Play}
          value={activeTasks}
          label={t("planned.active_label")}
          iconBg="bg-emerald-50 dark:bg-emerald-950/50"
          iconColor="text-emerald-600 dark:text-emerald-400"
          active={statusFilter === "active"}
          onClick={() => {
            const next = statusFilter === "active" ? "all" : "active";
            setStatusFilter(next);
            if (next !== "all") { setUnitOpen(true); setRecurringOpen(true); }
          }}
          sparkData={sparkActive}
          sparkColor="text-emerald-400"
        />
        <StatCard
          icon={AlertTriangle}
          value={errorTasks}
          label={t("planned.in_error")}
          iconBg="bg-red-50 dark:bg-red-950/50"
          iconColor="text-red-500 dark:text-red-400"
          active={statusFilter === "error"}
          onClick={() => {
            const next = statusFilter === "error" ? "all" : "error";
            setStatusFilter(next);
            if (next !== "all") { setUnitOpen(true); setRecurringOpen(true); }
          }}
          sparkData={sparkError}
          sparkColor="text-red-400"
        />
        <StatCard
          icon={CheckCircle2}
          value={doneTasks}
          label={t("planned.completed_label")}
          iconBg="bg-violet-50 dark:bg-violet-950/50"
          iconColor="text-violet-600 dark:text-violet-400"
          active={statusFilter === "done"}
          onClick={() => {
            const next = statusFilter === "done" ? "all" : "done";
            setStatusFilter(next);
            if (next !== "all") { setUnitOpen(true); setRecurringOpen(true); }
          }}
          sparkData={sparkDone}
          sparkColor="text-violet-400"
        />

        {/* Health Ring */}
        <div className="hidden lg:flex flex-col items-center gap-1 rounded-xl border bg-card px-4 py-3">
          <HealthRing successRate={successRate} />
          <div className="flex items-center gap-1 text-muted-foreground">
            <Activity className="size-3" />
            <span className="text-[10px] font-medium">{t("planned.health")}</span>
          </div>
        </div>
      </div>

      {/* Tâches unitaires */}
      {showUnitSection && (
        <Collapsible open={unitOpen} onOpenChange={setUnitOpen}>
          <div className="rounded-xl border bg-card">
            <CollapsibleTrigger asChild>
              <button className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-muted/50 transition-colors rounded-xl">
                <div className="flex items-center gap-3">
                  <ChevronRight
                    className={`size-4 text-muted-foreground transition-transform duration-200 ${
                      unitOpen ? "rotate-90" : ""
                    }`}
                  />
                  <span className="size-2.5 rounded-full bg-orange-400" />
                  <span className="font-semibold">{t("planned.unit_tasks")}</span>
                  <Badge
                    variant="secondary"
                    className="rounded-full px-2 py-0 text-xs font-medium"
                  >
                    {filteredUnit.length}
                  </Badge>
                </div>
                <span className="text-muted-foreground text-sm">
                  {unitPlanned} {t("planned.status_planned")} · {unitDone} {t("planned.status_completed")}
                </span>
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="border-t">
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  modifiers={[restrictToVerticalAxis]}
                  onDragEnd={handleDragEndUnit}
                >
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="w-10" />
                        <TableHead className="pl-1 font-semibold text-xs uppercase tracking-wider">
                          {t("planned.task_col")}
                        </TableHead>
                        <TableHead className="font-semibold text-xs uppercase tracking-wider">
                          {t("planned.user_col")}
                        </TableHead>
                        <TableHead className="font-semibold text-xs uppercase tracking-wider">
                          {t("planned.scheduling")}
                        </TableHead>
                        <TableHead className="font-semibold text-xs uppercase tracking-wider">
                          {t("planned.last_exec")}
                        </TableHead>
                        <TableHead className="font-semibold text-xs uppercase tracking-wider">
                          {t("planned.next_exec")}
                        </TableHead>
                        <TableHead className="font-semibold text-xs uppercase tracking-wider">
                          {t("planned.status_col")}
                        </TableHead>
                        <TableHead className="pr-5"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredUnit.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={8}
                            className="h-16 text-center text-muted-foreground"
                          >
                            {t("planned.no_task_found")}
                          </TableCell>
                        </TableRow>
                      ) : (
                        <SortableContext
                          items={filteredUnit.map((t) => t.id)}
                          strategy={verticalListSortingStrategy}
                        >
                          {filteredUnit.map((task) => (
                            <SortableTableRow key={task.id} id={task.id}>
                              <TableCell className="pl-1">
                                <div className="flex items-center gap-2">
                                  <span className="size-1.5 rounded-full bg-orange-400" />
                                  <span className="font-medium">{task.name}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <UserAvatar name={task.user} />
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                {task.scheduledDate}
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                {task.lastExecution ?? "—"}
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                <div className="flex items-center gap-1.5">
                                  <span>{task.nextExecution ?? "—"}</span>
                                  {task.status !== "terminee" && task.status !== "annulee" && (
                                    <UrgencyBadge nextExecution={task.nextExecution} />
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <StatusBadge status={task.status} />
                              </TableCell>
                              <TableCell className="pr-5">
                                <div className="flex items-center gap-1">
                                  {task.status !== "terminee" && task.status !== "annulee" && (
                                    <ExecutePopover
                                      taskName={task.name}
                                      onExecuteNow={() => handleExecuteNowUnit(task)}
                                      onSchedule={(date, time) => handleScheduleExecuteUnit(task, date, time)}
                                    />
                                  )}
                                  {task.status === "erreur" && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-7 gap-1 text-xs text-violet-600 hover:text-violet-700 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-950/50"
                                      onClick={() => handleRetryUnit(task)}
                                      title={t("planned.retry_with_jaido")}
                                    >
                                      <RotateCcw className="size-3" />
                                      <Sparkles className="size-2.5" />
                                    </Button>
                                  )}
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 gap-1 text-xs"
                                    onClick={() => openEditUnit(task)}
                                  >
                                    <Pencil className="size-3" />
                                    {t("planned.edit_btn")}
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 gap-1 text-xs"
                                    onClick={() => handleDuplicateUnit(task)}
                                    title={t("planned.duplicate")}
                                  >
                                    <Copy className="size-3" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 gap-1 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                                    onClick={() => handleDeleteUnit(task)}
                                    title={t("planned.delete_btn")}
                                  >
                                    <Trash2 className="size-3" />
                                  </Button>
                                </div>
                              </TableCell>
                            </SortableTableRow>
                          ))}
                        </SortableContext>
                      )}
                    </TableBody>
                  </Table>
                </DndContext>
              </div>
            </CollapsibleContent>
          </div>
        </Collapsible>
      )}

      {/* Tâches récurrentes */}
      {showRecurringSection && (
        <Collapsible open={recurringOpen} onOpenChange={setRecurringOpen}>
          <div className="rounded-xl border bg-card">
            <CollapsibleTrigger asChild>
              <button className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-muted/50 transition-colors rounded-xl">
                <div className="flex items-center gap-3">
                  <ChevronRight
                    className={`size-4 text-muted-foreground transition-transform duration-200 ${
                      recurringOpen ? "rotate-90" : ""
                    }`}
                  />
                  <span className="size-2.5 rounded-full bg-blue-500" />
                  <span className="font-semibold">{t("planned.recurring_tasks")}</span>
                  <Badge
                    variant="secondary"
                    className="rounded-full px-2 py-0 text-xs font-medium"
                  >
                    {filteredRecurring.length}
                  </Badge>
                </div>
                <span className="text-muted-foreground text-sm">
                  {recurringActive} {t("planned.status_active")} · {recurringError} {t("planned.in_error")}
                </span>
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="border-t">
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  modifiers={[restrictToVerticalAxis]}
                  onDragEnd={handleDragEndRecurring}
                >
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="w-10" />
                        <TableHead className="pl-1 font-semibold text-xs uppercase tracking-wider">
                          {t("planned.task_col")}
                        </TableHead>
                        <TableHead className="font-semibold text-xs uppercase tracking-wider">
                          {t("planned.user_col")}
                        </TableHead>
                        <TableHead className="font-semibold text-xs uppercase tracking-wider">
                          {t("planned.frequency")}
                        </TableHead>
                        <TableHead className="font-semibold text-xs uppercase tracking-wider">
                          {t("planned.last_exec")}
                        </TableHead>
                        <TableHead className="font-semibold text-xs uppercase tracking-wider">
                          {t("planned.next_exec")}
                        </TableHead>
                        <TableHead className="font-semibold text-xs uppercase tracking-wider">
                          {t("planned.status_col")}
                        </TableHead>
                        <TableHead className="pr-5"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRecurring.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={8}
                            className="h-16 text-center text-muted-foreground"
                          >
                            {t("planned.no_task_found")}
                          </TableCell>
                        </TableRow>
                      ) : (
                        <SortableContext
                          items={filteredRecurring.map((t) => t.id)}
                          strategy={verticalListSortingStrategy}
                        >
                          {filteredRecurring.map((task) => (
                            <SortableTableRow key={task.id} id={task.id}>
                              <TableCell className="pl-1">
                                <div className="flex items-center gap-2">
                                  <span className="size-1.5 rounded-full bg-blue-500" />
                                  <span className="font-medium">{task.name}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <UserAvatar name={task.user} />
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1.5 text-muted-foreground">
                                  <Repeat className="size-3.5" />
                                  <span>{task.frequency}</span>
                                </div>
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                {task.lastExecution ?? "—"}
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                <div className="flex items-center gap-1.5">
                                  <span>{task.nextExecution ?? "—"}</span>
                                  {task.status !== "terminee" && (
                                    <UrgencyBadge nextExecution={task.nextExecution} />
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <StatusBadge status={task.status} />
                              </TableCell>
                              <TableCell className="pr-5">
                                <div className="flex items-center gap-1">
                                  {task.status !== "terminee" && task.status !== "erreur" && (
                                    <ExecutePopover
                                      taskName={task.name}
                                      onExecuteNow={() => handleExecuteNowRecurring(task)}
                                      onSchedule={(date, time) => handleScheduleExecuteRecurring(task, date, time)}
                                    />
                                  )}
                                  {task.status === "erreur" && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-7 gap-1 text-xs text-violet-600 hover:text-violet-700 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-950/50"
                                      onClick={() => handleRetryRecurring(task)}
                                      title={t("planned.retry_with_jaido")}
                                    >
                                      <RotateCcw className="size-3" />
                                      <Sparkles className="size-2.5" />
                                    </Button>
                                  )}
                                  {(task.status === "actif" || task.status === "pause") && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className={`h-7 gap-1 text-xs ${
                                        task.status === "actif"
                                          ? "text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/50"
                                          : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                                      }`}
                                      onClick={() => handleTogglePause(task)}
                                      title={task.status === "actif" ? t("planned.pause_task") : t("planned.reactivate_task")}
                                    >
                                      {task.status === "actif" ? (
                                        <Pause className="size-3" />
                                      ) : (
                                        <Play className="size-3" />
                                      )}
                                      {task.status === "actif" ? t("planned.pause_btn") : t("planned.activate_btn")}
                                    </Button>
                                  )}
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 gap-1 text-xs"
                                    onClick={() => openEditRecurring(task)}
                                  >
                                    <Pencil className="size-3" />
                                    {t("planned.edit_btn")}
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 gap-1 text-xs"
                                    onClick={() => handleDuplicateRecurring(task)}
                                    title={t("planned.duplicate")}
                                  >
                                    <Copy className="size-3" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 gap-1 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                                    onClick={() => handleDeleteRecurring(task)}
                                    title={t("planned.delete_btn")}
                                  >
                                    <Trash2 className="size-3" />
                                  </Button>
                                </div>
                              </TableCell>
                            </SortableTableRow>
                          ))}
                        </SortableContext>
                      )}
                    </TableBody>
                  </Table>
                </DndContext>
              </div>
            </CollapsibleContent>
          </div>
        </Collapsible>
      )}

      {/* ---- Dialog Nouvelle tâche ---- */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl">{t("planned.new_task_dialog")}</DialogTitle>
            <DialogDescription>
              {t("planned.plan_task_desc")}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-5 py-2">
            {/* Nom */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="task-name">{t("planned.task_name")}</Label>
              <Input
                id="task-name"
                placeholder={t("planned.task_name_placeholder")}
                value={taskName}
                onChange={(e) => setTaskName(e.target.value)}
              />
            </div>

            {/* Prompt / Description */}
            <div className="flex flex-col gap-1.5">
              <Label>
                {t("planned.how_can_help")}{" "}
                <span className="text-muted-foreground font-normal">
                  {t("planned.request_prompt")}
                </span>
              </Label>
              <div className="relative">
                <Sparkles className="text-amber-500 absolute left-3 top-3 size-4" />
                <Textarea
                  placeholder={t("planned.prompt_placeholder")}
                  value={taskPrompt}
                  onChange={(e) => setTaskPrompt(e.target.value)}
                  className="min-h-24 pl-9"
                />
              </div>
              <p className="text-muted-foreground flex items-center gap-1 text-xs">
                <Sparkles className="size-3" />
                {t("planned.jaido_interpret")}
              </p>
            </div>

            {/* Type selector */}
            <div className="flex flex-col gap-1.5">
              <Label>{t("planned.type_label")}</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTaskType("unitaire")}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-4 py-4 transition-colors ${
                    taskType === "unitaire"
                      ? "border-amber-400 bg-amber-50/50 dark:border-amber-500 dark:bg-amber-950/20"
                      : "border-border hover:border-muted-foreground/30"
                  }`}
                >
                  <Calendar
                    className={`size-5 ${
                      taskType === "unitaire"
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-muted-foreground"
                    }`}
                  />
                  <span className="text-sm font-medium">{t("planned.unit_type")}</span>
                  <span className="text-muted-foreground text-xs">
                    {t("planned.unit_desc")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setTaskType("recurrente")}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-4 py-4 transition-colors ${
                    taskType === "recurrente"
                      ? "border-blue-400 bg-blue-50/50 dark:border-blue-500 dark:bg-blue-950/20"
                      : "border-border hover:border-muted-foreground/30"
                  }`}
                >
                  <Repeat
                    className={`size-5 ${
                      taskType === "recurrente"
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-muted-foreground"
                    }`}
                  />
                  <span className="text-sm font-medium">{t("planned.recurring_type")}</span>
                  <span className="text-muted-foreground text-xs">
                    {t("planned.recurring_desc")}
                  </span>
                </button>
              </div>
            </div>

            {/* Assigné à */}
            <div className="flex flex-col gap-1.5">
              <Label>{t("planned.assigned_to")}</Label>
              <Select value={taskUser} onValueChange={setTaskUser}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("planned.select_user")} />
                </SelectTrigger>
                <SelectContent>
                  {USERS.map((user) => (
                    <SelectItem key={user} value={user}>
                      {user}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Conditional fields */}
            {taskType === "unitaire" ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="task-date">{t("planned.date")}</Label>
                  <Input
                    id="task-date"
                    type="date"
                    value={taskDate}
                    onChange={(e) => setTaskDate(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="task-time">{t("planned.time")}</Label>
                  <Input
                    id="task-time"
                    type="time"
                    value={taskTime}
                    onChange={(e) => setTaskTime(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <Label>{t("planned.frequency_label")}</Label>
                <Select
                  value={taskFrequency}
                  onValueChange={setTaskFrequency}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("planned.select_frequency")} />
                  </SelectTrigger>
                  <SelectContent>
                    {FREQUENCIES.map((freq) => (
                      <SelectItem key={freq} value={freq}>
                        <div className="flex items-center gap-2">
                          <Repeat className="size-3.5" />
                          {freq}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                resetForm();
                setDialogOpen(false);
              }}
            >
              {t("planned.cancel")}
            </Button>
            <Button
              onClick={handleCreate}
              disabled={!canCreate}
              className="bg-violet-600 hover:bg-violet-700 text-white"
            >
              <Plus className="mr-1.5 size-4" />
              {t("planned.create_task")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ---- Dialog Éditer tâche ---- */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent showCloseIcon className="sm:max-w-md gap-0 p-0">
          <DialogTitle className="sr-only">{editName}</DialogTitle>
          {/* Header with task name + type badge */}
          <div className="flex items-center gap-3 border-b px-6 py-5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800">
              {editKind === "unit" ? (
                <Calendar className="size-4 text-muted-foreground" />
              ) : (
                <Repeat className="size-4 text-muted-foreground" />
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-semibold text-base">{editName}</span>
              <Badge
                variant="warning"
                className="rounded-full text-xs font-medium"
              >
                {editKind === "unit" ? t("planned.unit") : t("planned.recurring")}
              </Badge>
            </div>
          </div>

          {/* Fields */}
          <div className="flex flex-col gap-5 px-6 py-5">
            {/* Row 1: Assigné à + Statut */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider font-semibold">
                  {t("planned.assigned_to")}
                </Label>
                <Select value={editUser} onValueChange={setEditUser}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {USERS.map((user) => (
                      <SelectItem key={user} value={user}>
                        {user}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider font-semibold">
                  {t("planned.status_col")}
                </Label>
                <Select value={editStatus} onValueChange={setEditStatus}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(editKind === "unit"
                      ? getUnitStatuses(t)
                      : getRecurringStatuses(t)
                    ).map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Row 2: Planification/Fréquence + Prochaine exéc. */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider font-semibold">
                  {editKind === "unit" ? t("planned.scheduling_label") : t("planned.frequency_label")}
                </Label>
                {editKind === "unit" ? (
                  <Input
                    value={editScheduledDate}
                    onChange={(e) => setEditScheduledDate(e.target.value)}
                    placeholder={t("planned.date_placeholder")}
                  />
                ) : (
                  <Select
                    value={editFrequency}
                    onValueChange={setEditFrequency}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FREQUENCIES.map((freq) => (
                        <SelectItem key={freq} value={freq}>
                          {freq}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider font-semibold">
                  {t("planned.next_execution")}
                </Label>
                <Input
                  value={editNextExecution}
                  onChange={(e) => setEditNextExecution(e.target.value)}
                  placeholder={t("planned.date_short_placeholder")}
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t px-6 py-4">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:border-red-800 dark:hover:bg-red-950/50"
              onClick={handleDeleteFromEdit}
            >
              <Trash2 className="size-3.5" />
              {t("planned.delete_btn")}
            </Button>
            <div className="flex items-center gap-3">
              <Button
                size="sm"
                onClick={handleSaveEdit}
                className="bg-violet-600 hover:bg-violet-700 text-white"
              >
                {t("planned.save")}
              </Button>
              <button
                className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                onClick={() => setEditOpen(false)}
              >
                {t("planned.close")}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ---- Dialog Importer des tâches ---- */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-md max-h-[85vh] gap-0 p-0 flex flex-col">
          <DialogTitle className="sr-only">{t("planned.import_tasks")}</DialogTitle>
          {/* Header */}
          <div className="px-6 pt-6 pb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{t("planned.import_tasks")}</h2>
              {connectedCount > 0 && (
                <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 gap-1">
                  <Plug className="size-3" />
                  {t("planned.connected_count", { count: connectedCount })}
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground text-sm mt-1">
              {t("planned.sync_desc")}
            </p>
          </div>

          {/* Scrollable list */}
          <div className="flex-1 overflow-y-auto px-6 pb-2">
            {MCP_SECTIONS.map((section) => (
              <div key={section.title} className="mb-5">
                <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wider mb-3">
                  {section.title}
                </p>
                <div className="flex flex-col gap-1">
                  {section.items.map((item) => {
                    const isConnected = mcpConnections[item.name] ?? false;
                    return (
                      <button
                        key={item.name}
                        onClick={() => toggleMcpConnection(item.name)}
                        className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors group ${
                          isConnected
                            ? "bg-emerald-50/50 hover:bg-emerald-50 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/30"
                            : "hover:bg-muted/60"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="relative">
                            <span
                              className={`flex size-8 items-center justify-center rounded-md text-white text-xs font-bold ${item.color}`}
                            >
                              {item.name.charAt(0)}
                            </span>
                            {isConnected && (
                              <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-background">
                                <Check className="size-2.5 text-white" />
                              </span>
                            )}
                          </span>
                          <div>
                            <p className="text-sm font-medium">{item.name}</p>
                            <p className="text-muted-foreground text-xs">
                              {item.desc}
                            </p>
                          </div>
                        </div>
                        {isConnected ? (
                          <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 text-xs gap-1">
                            <Check className="size-3" />
                            {t("planned.connected")}
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                          >
                            {t("planned.connect")}
                          </Badge>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="border-t px-6 py-4 flex items-center justify-between">
            <p className="text-muted-foreground text-xs">
              {t("planned.click_to_toggle")}
            </p>
            <button
              className="text-muted-foreground hover:text-foreground text-sm transition-colors"
              onClick={() => setImportOpen(false)}
            >
              {t("planned.close")}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ---- Dialog Notifications / Webhooks ---- */}
      <Dialog open={notifOpen} onOpenChange={setNotifOpen}>
        <DialogContent className="sm:max-w-md gap-0 p-0">
          <DialogTitle className="sr-only">{t("planned.alerts_notifications")}</DialogTitle>
          {/* Header */}
          <div className="flex items-center gap-3 border-b px-6 py-5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-900/50">
              <Bell className="size-4 text-violet-600 dark:text-violet-400" />
            </div>
            <div>
              <h2 className="font-semibold text-base">{t("planned.alerts_notifications")}</h2>
              <p className="text-muted-foreground text-xs mt-0.5">
                {t("planned.alerts_desc")}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-0 divide-y">
            {/* Email section */}
            <div className="px-6 py-4">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex size-7 items-center justify-center rounded-md bg-blue-50 dark:bg-blue-950/50">
                  <Mail className="size-3.5 text-blue-600 dark:text-blue-400" />
                </div>
                <span className="text-sm font-semibold">Email</span>
              </div>
              <div className="flex flex-col gap-3 pl-9">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm">{t("planned.task_failure")}</p>
                    <p className="text-muted-foreground text-xs">
                      {t("planned.email_failure_desc")}
                    </p>
                  </div>
                  <Switch
                    checked={notifEmailFailure}
                    onCheckedChange={setNotifEmailFailure}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm">{t("planned.task_completed_notif")}</p>
                    <p className="text-muted-foreground text-xs">
                      {t("planned.email_success_desc")}
                    </p>
                  </div>
                  <Switch
                    checked={notifEmailSuccess}
                    onCheckedChange={setNotifEmailSuccess}
                  />
                </div>
              </div>
            </div>

            {/* Slack section */}
            <div className="px-6 py-4">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex size-7 items-center justify-center rounded-md bg-violet-50 dark:bg-violet-950/50">
                  <MessageSquare className="size-3.5 text-violet-600 dark:text-violet-400" />
                </div>
                <span className="text-sm font-semibold">Slack</span>
              </div>
              <div className="flex flex-col gap-3 pl-9">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm">{t("planned.task_failure")}</p>
                    <p className="text-muted-foreground text-xs">
                      {t("planned.slack_failure_desc")}
                    </p>
                  </div>
                  <Switch
                    checked={notifSlackFailure}
                    onCheckedChange={setNotifSlackFailure}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm">{t("planned.task_completed_notif")}</p>
                    <p className="text-muted-foreground text-xs">
                      {t("planned.slack_success_desc")}
                    </p>
                  </div>
                  <Switch
                    checked={notifSlackSuccess}
                    onCheckedChange={setNotifSlackSuccess}
                  />
                </div>
              </div>
            </div>

            {/* Webhook section */}
            <div className="px-6 py-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-7 items-center justify-center rounded-md bg-amber-50 dark:bg-amber-950/50">
                    <Settings2 className="size-3.5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <span className="text-sm font-semibold">{t("planned.custom_webhook")}</span>
                </div>
                <Switch
                  checked={notifWebhookEnabled}
                  onCheckedChange={setNotifWebhookEnabled}
                />
              </div>
              {notifWebhookEnabled && (
                <div className="pl-9">
                  <Input
                    value={notifWebhookUrl}
                    onChange={(e) => setNotifWebhookUrl(e.target.value)}
                    placeholder="https://example.com/webhook"
                    className="text-sm"
                  />
                  <p className="text-muted-foreground text-xs mt-1.5">
                    {t("planned.webhook_desc")}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t px-6 py-4">
            <p className="text-muted-foreground text-xs flex items-center gap-1.5">
              <Bell className="size-3" />
              {t("planned.alerts_count", { count: [notifEmailFailure, notifEmailSuccess, notifSlackFailure, notifSlackSuccess, notifWebhookEnabled].filter(Boolean).length })}
            </p>
            <div className="flex items-center gap-3">
              <Button
                size="sm"
                className="bg-violet-600 hover:bg-violet-700 text-white"
                onClick={() => {
                  setNotifOpen(false);
                  toast.success(t("planned.alerts_saved"), {
                    description: t("planned.alerts_saved_desc"),
                  });
                }}
              >
                {t("planned.save")}
              </Button>
              <button
                className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                onClick={() => setNotifOpen(false)}
              >
                {t("planned.close")}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ---- Delete Confirmation ---- */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent className="sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("planned.delete_task_confirm")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("planned.delete_task_desc", { name: pendingDelete?.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPendingDelete(null)}>
              {t("planned.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <Trash2 className="mr-1.5 size-4" />
              {t("planned.delete_btn")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
