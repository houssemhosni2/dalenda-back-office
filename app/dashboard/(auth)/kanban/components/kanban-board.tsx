"use client";

import * as React from "react";
import {
  GripVertical,
  Paperclip,
  MessageSquare,
  PlusCircleIcon,
  CheckIcon,
  SlidersHorizontalIcon,
  SearchIcon,
  Download,
  MoreHorizontal,
  Trash2,
  Pencil,
  Languages,
  Loader2,
  ArrowUpIcon,
  ArrowDownIcon,
  ChevronsUpDownIcon,
} from "lucide-react";
import Image from "next/image";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type DragOverEvent,
  DragOverlay,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { ImportTasksDialog } from "./import-tasks-dialog";
import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import * as Kanban from "@/components/ui/kanban";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useTranslation } from "react-i18next";
import AddAssigne from "./add-assigne";
import { AddTaskModal, type TaskData, type AttachmentData } from "./add-task";
import { useNotesStore } from "@/app/dashboard/(auth)/notes/use-notes";
import { useBoardMembers } from "../use-board-members";
import { useKanbanBoards, type Task } from "../use-kanban-boards";
import { Can } from "@/components/permission-gate";
import { usePermissions } from "@/hooks/use-permissions";


const BOARD_TARGET_DEFS = [
  { id: "local", label: "Kanban & Gestion de projet", shortLabel: "Local", descKey: "boards_desc_local" },
  { id: "trello", label: "Trello", shortLabel: "Trello", descKey: "boards_desc_trello", badge: "Connecteur" },
  { id: "jira", label: "Jira", shortLabel: "Jira", descKey: "boards_desc_jira", badge: "Connecteur" },
  { id: "linear", label: "Linear", shortLabel: "Linear", descKey: "boards_desc_linear", badge: "Connecteur" },
  { id: "asana", label: "Asana", shortLabel: "Asana", descKey: "boards_desc_asana", badge: "Connecteur" },
  { id: "clickup", label: "ClickUp", shortLabel: "ClickUp", descKey: "boards_desc_clickup", badge: "Connecteur" },
  { id: "monday", label: "Monday.com", shortLabel: "Monday", descKey: "boards_desc_monday", badge: "Connecteur" },
  { id: "basecamp", label: "Basecamp", shortLabel: "Basecamp", descKey: "boards_desc_basecamp", badge: "Connecteur" },
  { id: "shortcut", label: "Shortcut", shortLabel: "Shortcut", descKey: "boards_desc_shortcut", badge: "Connecteur" },
];

// ─── List view: sortable row ─────────────────────────────────────────────────

function SortableListRow({
  task,
  onClick,
  noteLabels,
}: {
  task: Task;
  onClick: () => void;
  noteLabels: { id: number; title: string; color: string }[];
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50 cursor-pointer transition-colors"
      onClick={onClick}
    >
      {/* Drag handle */}
      <button
        type="button"
        className="cursor-grab text-muted-foreground hover:text-foreground touch-none shrink-0"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="size-4" />
      </button>

      {/* Color dot */}
      <span className={cn("size-2.5 shrink-0 rounded-full", task.color || "bg-muted")} />

      {/* Title + description */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{task.title}</p>
        {task.description && (
          <p className="text-xs text-muted-foreground truncate">
            {task.description.replace(/<[^>]*>/g, "")}
          </p>
        )}
      </div>

      {/* Labels */}
      {task.labels && task.labels.length > 0 && (
        <div className="hidden md:flex flex-wrap gap-1 shrink-0">
          {task.labels.slice(0, 2).map((labelId) => {
            const label = noteLabels.find((l) => String(l.id) === labelId);
            if (!label) return null;
            return (
              <Badge key={labelId} variant="outline" className="text-[10px] px-1.5 py-0">
                <span className={cn("me-0.5 size-1.5 shrink-0 rounded-full", label.color)} />
                {label.title}
              </Badge>
            );
          })}
        </div>
      )}

      {/* Priority */}
      <Badge className="capitalize shrink-0 hidden sm:inline-flex" variant="outline">
        {task.priority}
      </Badge>

      {/* Progress */}
      <div className="flex items-center gap-1.5 shrink-0 text-xs text-muted-foreground">
        <div className="relative size-4">
          <svg className="size-full -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="16" fill="none" className="stroke-current text-gray-200 dark:text-neutral-700" strokeWidth="2" />
            <circle
              cx="18" cy="18" r="16" fill="none"
              className={cn("stroke-current", {
                "text-green-600!": task.progress === 100,
                "text-orange-500!": task.progress > 50 && task.progress < 100,
              })}
              strokeWidth="2"
              strokeDasharray={2 * Math.PI * 16}
              strokeDashoffset={2 * Math.PI * 16 - (2 * Math.PI * 16 * task.progress) / 100}
              strokeLinecap="round"
            />
          </svg>
        </div>
        <span>{task.progress}%</span>
      </div>

      {/* Assignees */}
      <div className="flex -space-x-1.5 shrink-0">
        {task.users.slice(0, 3).map((user, i) => (
          <Avatar key={i} className="size-6 border-background border-2">
            <AvatarImage src={user.src || "/placeholder.svg"} alt={user.alt} />
            <AvatarFallback className="text-[9px]">{user.fallback}</AvatarFallback>
          </Avatar>
        ))}
        {task.users.length > 3 && (
          <span className="flex size-6 items-center justify-center rounded-full border-2 border-background bg-muted text-[9px] font-medium">
            +{task.users.length - 3}
          </span>
        )}
      </div>

      {/* Attachments + comments */}
      <div className="hidden lg:flex items-center gap-3 text-xs text-muted-foreground shrink-0">
        {(task.attachments ?? 0) > 0 && (
          <span className="flex items-center gap-0.5">
            <Paperclip className="size-3" />
            {task.attachments}
          </span>
        )}
        {(task.comments ?? 0) > 0 && (
          <span className="flex items-center gap-0.5">
            <MessageSquare className="size-3" />
            {task.comments}
          </span>
        )}
      </div>
    </div>
  );
}

// ─── List view: droppable column section ─────────────────────────────────────

function DroppableColumnSection({
  colId,
  children,
}: {
  colId: string;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `list-col-${colId}` });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "rounded-lg border divide-y transition-colors",
        isOver && "border-primary/50 bg-primary/5"
      )}
    >
      {children}
    </div>
  );
}

function ColumnHeader({
  columnValue,
  title,
  taskCount,
  boards,
  onRename,
  onDelete,
  onAddTask,
  onBoardsChange,
}: {
  columnValue: string;
  title: string;
  taskCount: number;
  boards: string[];
  onRename: (newTitle: string) => void;
  onDelete: () => void;
  onAddTask: (task: TaskData) => void;
  onBoardsChange: (boards: string[]) => void;
}) {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = React.useState(false);
  const [editValue, setEditValue] = React.useState(title);
  const [boardsOpen, setBoardsOpen] = React.useState(false);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isEditing ? (
            <Input
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={() => {
                if (editValue.trim()) onRename(editValue.trim());
                setIsEditing(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && editValue.trim()) {
                  onRename(editValue.trim());
                  setIsEditing(false);
                }
                if (e.key === "Escape") {
                  setEditValue(title);
                  setIsEditing(false);
                }
              }}
              className="h-7 w-32 text-sm font-semibold"
              autoFocus
            />
          ) : (
            <span className="text-sm font-semibold">{title}</span>
          )}
          <Badge variant="outline">{taskCount}</Badge>
        </div>
        <div className="flex">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <Can resource="kanban" action="edit">
                <DropdownMenuItem onClick={() => { setEditValue(title); setIsEditing(true); }}>
                  <Pencil className="mr-2 h-4 w-4" />
                  {t("kanban.rename")}
                </DropdownMenuItem>
              </Can>
              <DropdownMenuItem onClick={() => setBoardsOpen(true)}>
                <SlidersHorizontalIcon className="mr-2 h-4 w-4" />
                {t("kanban.write_to")}...
              </DropdownMenuItem>
              <Can resource="kanban" action="delete">
                <DropdownMenuItem className="text-destructive" onClick={onDelete}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t("kanban.delete")}
                </DropdownMenuItem>
              </Can>
            </DropdownMenuContent>
          </DropdownMenu>
          <Kanban.ColumnHandle asChild>
            <Button variant="ghost" size="icon">
              <GripVertical className="h-4 w-4" />
            </Button>
          </Kanban.ColumnHandle>
          <Can resource="kanban" action="create"><AddTaskModal columnId={columnValue} onAddTask={onAddTask} /></Can>
        </div>
      </div>
      {/* Board target badges */}
      <div className="flex flex-wrap gap-1">
        {boards.map((id) => {
          const def = BOARD_TARGET_DEFS.find((bt) => bt.id === id);
          return <Badge key={id} variant="secondary" className="text-[10px] px-1.5 py-0">{def?.shortLabel ?? id}</Badge>;
        })}
      </div>
      {/* Edit boards popover */}
      {boardsOpen && (
        <div className="rounded-md border bg-popover p-3 shadow-md space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("kanban.write_to")}</p>
          <div className="space-y-1 max-h-[240px] overflow-y-auto">
            {BOARD_TARGET_DEFS.map((opt) => {
              const selected = boards.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const next = selected ? boards.filter((b) => b !== opt.id) : [...boards, opt.id];
                    onBoardsChange(next.length > 0 ? next : ["local"]);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-md border p-2 text-left transition-colors",
                    selected ? "border-primary bg-primary/5" : "border-transparent hover:bg-accent"
                  )}>
                  <div className="flex size-8 items-center justify-center rounded-md bg-muted font-semibold text-xs">
                    {opt.shortLabel[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{opt.label}</span>
                      {opt.badge && <Badge variant="outline" className="text-[9px] px-1 py-0">{opt.badge}</Badge>}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{t(`kanban.${opt.descKey}`)}</p>
                  </div>
                  {selected && <CheckIcon className="size-4 text-primary shrink-0" />}
                </button>
              );
            })}
          </div>
          <Button size="sm" variant="outline" className="w-full text-xs" onClick={() => setBoardsOpen(false)}>
            {t("kanban.done")}
          </Button>
        </div>
      )}
    </div>
  );
}

export default function KanbanBoard() {
  const { t } = useTranslation();
  const { labels: noteLabels } = useNotesStore();
  const { members: boardMembers } = useBoardMembers();
  const { boards: kanbanBoards } = useKanbanBoards();
  const { hasPermission } = usePermissions();
  const canEdit = hasPermission("kanban", "edit");
  const [columns, setColumns] = React.useState<Record<string, Task[]>>(kanbanBoards[0].columns);
  const [columnTitles, setColumnTitles] = React.useState<Record<string, string>>(kanbanBoards[0].columnTitles);
  const [translatingTaskId, setTranslatingTaskId] = React.useState<string | null>(null);
  const [translatedTaskIds, setTranslatedTaskIds] = React.useState<Set<string>>(new Set());

  const [columnBoards, setColumnBoards] = React.useState<Record<string, string[]>>({
    backlog: ["local"],
    inProgress: ["local"],
    done: ["local"],
  });

  const [filteredColumns, setFilteredColumns] = React.useState(columns);

  const [filterStatus, setFilterStatus] = React.useState<string | null>(null);
  const [filterPriority, setFilterPriority] = React.useState<string | null>(null);
  const [filterUser, setFilterUser] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);

  const [isNewColumnModalOpen, setIsNewColumnModalOpen] = React.useState(false);
  const [newColumnTitle, setNewColumnTitle] = React.useState("");
  const [newColumnBoards, setNewColumnBoards] = React.useState<string[]>(["local"]);

  const [editingTask, setEditingTask] = React.useState<{ task: Task; columnId: string } | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);

  const getActiveFilters = () => {
    const filters = [];
    if (filterStatus) filters.push(filterStatus);
    if (filterPriority) filters.push(filterPriority);
    if (filterUser) filters.push(filterUser);
    return filters;
  };

  const [searchQuery, setSearchQuery] = React.useState("");

  const filterTasks = React.useCallback(() => {
    const filtered: Record<string, Task[]> = { ...columns };

    Object.keys(filtered).forEach((columnKey) => {
      filtered[columnKey] = columns[columnKey].filter((task) => {
        const searchMatch =
          searchQuery === "" ||
          task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (task.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
          task.assignee?.toLowerCase().includes(searchQuery.toLowerCase());

        const statusMatch =
          !filterStatus ||
          (filterStatus === "completed"
            ? task.progress === 100
            : filterStatus === "inProgress"
              ? task.progress > 0 && task.progress < 100
              : filterStatus === "notStarted"
                ? task.progress === 0
                : true);

        const priorityMatch = !filterPriority || task.priority === filterPriority;

        const userMatch = !filterUser || task.users.some((user) => user.name === filterUser);

        return searchMatch && statusMatch && priorityMatch && userMatch;
      });
    });

    setFilteredColumns(filtered);
  }, [columns, searchQuery, filterStatus, filterPriority, filterUser]);

  React.useEffect(() => {
    filterTasks();
  }, [filterTasks]);

  const toggleTaskTranslation = async (taskId: string) => {
    if (translatedTaskIds.has(taskId)) {
      setTranslatedTaskIds((prev) => { const next = new Set(prev); next.delete(taskId); return next; });
      return;
    }
    setTranslatingTaskId(taskId);
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 400));
    setTranslatingTaskId(null);
    setTranslatedTaskIds((prev) => new Set(prev).add(taskId));
  };

  const FilterDropdown = () => {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline">
            <SlidersHorizontalIcon />
            <span className="hidden lg:inline">
              {getActiveFilters().length > 0
                ? t("kanban.filters_count", { count: getActiveFilters().length })
                : t("kanban.filters")}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[240px] p-0" align="end">
          <Command>
            <CommandInput placeholder={t("kanban.search_filters")} />
            <CommandList>
              <CommandEmpty>{t("kanban.no_results")}</CommandEmpty>

              {/* Status Filters */}
              <CommandGroup heading={t("kanban.status")}>
                <CommandItem onSelect={() => { setFilterStatus("completed"); setOpen(false); }}>
                  <span>{t("kanban.completed")}</span>
                </CommandItem>
                <CommandItem onSelect={() => { setFilterStatus("inProgress"); setOpen(false); }}>
                  <span>{t("kanban.in_progress")}</span>
                </CommandItem>
                <CommandItem onSelect={() => { setFilterStatus("notStarted"); setOpen(false); }}>
                  <span>{t("kanban.not_started")}</span>
                </CommandItem>
              </CommandGroup>

              <CommandSeparator />

              {/* Priority Filters */}
              <CommandGroup heading={t("kanban.priority")}>
                <CommandItem onSelect={() => { setFilterPriority("high"); setOpen(false); }}>
                  <span>{t("kanban.high")}</span>
                </CommandItem>
                <CommandItem onSelect={() => { setFilterPriority("medium"); setOpen(false); }}>
                  <span>{t("kanban.medium")}</span>
                </CommandItem>
                <CommandItem onSelect={() => { setFilterPriority("low"); setOpen(false); }}>
                  <span>{t("kanban.low")}</span>
                </CommandItem>
              </CommandGroup>

              <CommandSeparator />

              {/* User Filters */}
              <CommandGroup heading={t("kanban.assigned_to")}>
                {Array.from(
                  new Set(
                    Object.values(columns).flatMap((tasks) =>
                      tasks.flatMap((task) => task.users.map((user) => user.name))
                    )
                  )
                ).map((userName) => (
                  <CommandItem
                    key={userName}
                    onSelect={() => { setFilterUser(userName); setOpen(false); }}>
                    <Avatar className="mr-2 h-5 w-5">
                      <AvatarImage
                        src={
                          Object.values(columns).flat()
                            .find((task) => task.users.some((user) => user.name === userName))
                            ?.users.find((user) => user.name === userName)?.src
                        }
                        alt={userName}
                      />
                      <AvatarFallback>{userName[0]}</AvatarFallback>
                    </Avatar>
                    <span>{userName}</span>
                  </CommandItem>
                ))}
              </CommandGroup>

              <CommandSeparator />

              {/* Clear Filters */}
              <CommandGroup>
                <CommandItem
                  onSelect={() => { setFilterStatus(null); setFilterPriority(null); setFilterUser(null); setOpen(false); }}
                  className="justify-center text-center">
                  {t("kanban.clear_filters")}
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    );
  };

  function addTask(columnId: string, taskData: TaskData) {
    const newTask: Task = {
      id: taskData.id,
      title: taskData.title,
      description: taskData.description,
      priority: taskData.priority,
      assignee: taskData.assignee,
      dueDate: taskData.dueDate,
      progress: taskData.progress,
      attachments: taskData.attachments,
      comments: 0,
      users: taskData.users,
      checklistItems: taskData.checklistItems,
      color: taskData.color,
      labels: taskData.labels,
      attachmentFiles: taskData.attachmentFiles,
      coverImage: taskData.coverImage,
    };
    setColumns((prev) => ({
      ...prev,
      [columnId]: [...(prev[columnId] ?? []), newTask],
    }));
  }

  function updateTask(columnId: string, taskData: TaskData) {
    const updatedTask: Task = {
      id: taskData.id,
      title: taskData.title,
      description: taskData.description,
      priority: taskData.priority,
      assignee: taskData.assignee,
      dueDate: taskData.dueDate,
      progress: taskData.progress,
      attachments: taskData.attachments,
      comments: taskData.comments ?? 0,
      users: taskData.users,
      checklistItems: taskData.checklistItems,
      color: taskData.color,
      labels: taskData.labels,
      attachmentFiles: taskData.attachmentFiles,
      coverImage: taskData.coverImage,
    };
    setColumns((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((key) => {
        updated[key] = updated[key].filter((t) => t.id !== taskData.id);
      });
      updated[columnId] = [...(updated[columnId] ?? []), updatedTask];
      return updated;
    });
  }

  function addColumn(title: string, targets: string[]) {
    const id = `col-${Date.now()}`;
    setColumns((prev) => ({ ...prev, [id]: [] }));
    setColumnTitles((prev) => ({ ...prev, [id]: title }));
    setColumnBoards((prev) => ({ ...prev, [id]: targets.length > 0 ? targets : ["local"] }));
    setNewColumnTitle("");
    setNewColumnBoards(["local"]);
    setIsNewColumnModalOpen(false);
  }

  function deleteColumn(columnId: string) {
    setColumns((prev) => { const u = { ...prev }; delete u[columnId]; return u; });
    setColumnTitles((prev) => { const u = { ...prev }; delete u[columnId]; return u; });
    setColumnBoards((prev) => { const u = { ...prev }; delete u[columnId]; return u; });
  }

  function renameColumn(columnId: string, newTitle: string) {
    setColumnTitles((prev) => ({
      ...prev,
      [columnId]: newTitle
    }));
  }

  // ─── Table sort ─────────────────────────────────────────────────────────
  type SortKey = "title" | "status" | "priority" | "progress" | "dueDate";
  const [tableSortKey, setTableSortKey] = React.useState<SortKey | null>(null);
  const [tableSortDir, setTableSortDir] = React.useState<"asc" | "desc">("asc");

  const toggleSort = (key: SortKey) => {
    if (tableSortKey === key) {
      if (tableSortDir === "asc") setTableSortDir("desc");
      else { setTableSortKey(null); setTableSortDir("asc"); } // third click clears sort
    } else {
      setTableSortKey(key);
      setTableSortDir("asc");
    }
  };

  const sortIcon = (key: SortKey) => {
    if (tableSortKey !== key) return <ChevronsUpDownIcon className="size-3 text-muted-foreground/50" />;
    return tableSortDir === "asc"
      ? <ArrowUpIcon className="size-3" />
      : <ArrowDownIcon className="size-3" />;
  };

  const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

  const sortedTableRows = React.useMemo(() => {
    const rows = Object.entries(filteredColumns).flatMap(([colId, tasks]) =>
      tasks.map((task) => ({ task, colId }))
    );
    if (!tableSortKey) return rows;
    return [...rows].sort((a, b) => {
      let cmp = 0;
      switch (tableSortKey) {
        case "title": cmp = a.task.title.localeCompare(b.task.title); break;
        case "status": cmp = (columnTitles[a.colId] ?? "").localeCompare(columnTitles[b.colId] ?? ""); break;
        case "priority": cmp = (PRIORITY_ORDER[a.task.priority] ?? 1) - (PRIORITY_ORDER[b.task.priority] ?? 1); break;
        case "progress": cmp = a.task.progress - b.task.progress; break;
        case "dueDate": cmp = (a.task.dueDate ?? "").localeCompare(b.task.dueDate ?? ""); break;
      }
      return tableSortDir === "asc" ? cmp : -cmp;
    });
  }, [filteredColumns, tableSortKey, tableSortDir, columnTitles]);

  // ─── List view drag & drop ───────────────────────────────────────────────
  const [listActiveTask, setListActiveTask] = React.useState<Task | null>(null);

  const listSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

  // Find which column a task belongs to
  function findColumnForTask(taskId: string): string | null {
    for (const [colId, tasks] of Object.entries(columns)) {
      if (tasks.some((t) => t.id === taskId)) return colId;
    }
    return null;
  }

  function handleListDragStart(event: DragStartEvent) {
    const taskId = String(event.active.id);
    for (const tasks of Object.values(columns)) {
      const found = tasks.find((t) => t.id === taskId);
      if (found) { setListActiveTask(found); break; }
    }
  }

  function handleListDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const sourceCol = findColumnForTask(activeId);
    if (!sourceCol) return;

    // Determine target column: either from a droppable column area or from the task's column
    let targetCol: string | null = null;
    if (overId.startsWith("list-col-")) {
      targetCol = overId.replace("list-col-", "");
    } else {
      targetCol = findColumnForTask(overId);
    }
    if (!targetCol || sourceCol === targetCol) return;

    // Move task between columns
    setColumns((prev) => {
      const sourceTasks = [...(prev[sourceCol] ?? [])];
      const targetTasks = [...(prev[targetCol!] ?? [])];
      const taskIdx = sourceTasks.findIndex((t) => t.id === activeId);
      if (taskIdx === -1) return prev;

      const [task] = sourceTasks.splice(taskIdx, 1);
      const overIdx = targetTasks.findIndex((t) => t.id === overId);
      if (overIdx >= 0) {
        targetTasks.splice(overIdx, 0, task);
      } else {
        targetTasks.push(task);
      }

      return { ...prev, [sourceCol]: sourceTasks, [targetCol!]: targetTasks };
    });
  }

  function handleListDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setListActiveTask(null);
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const colId = findColumnForTask(activeId);
    if (!colId) return;

    // Reorder within same column
    const overCol = overId.startsWith("list-col-") ? overId.replace("list-col-", "") : findColumnForTask(overId);
    if (overCol !== colId) return; // cross-column already handled in dragOver

    setColumns((prev) => {
      const tasks = [...(prev[colId] ?? [])];
      const oldIdx = tasks.findIndex((t) => t.id === activeId);
      const newIdx = tasks.findIndex((t) => t.id === overId);
      if (oldIdx === -1 || newIdx === -1) return prev;
      const [task] = tasks.splice(oldIdx, 1);
      tasks.splice(newIdx, 0, task);
      return { ...prev, [colId]: tasks };
    });
  }

  return (
    <div className="space-y-4">
      <Tabs defaultValue="board" className="w-full">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="board">{t("kanban.board")}</TabsTrigger>
            <Can resource="kanban" action="list-table">
              <TabsTrigger value="list">{t("kanban.list")}</TabsTrigger>
              <TabsTrigger value="table">{t("kanban.table")}</TabsTrigger>
            </Can>
          </TabsList>

          <div className="flex items-center gap-2">
            <div className="flex -space-x-2 overflow-hidden">
              {boardMembers.slice(0, 3).map((member) => (
                <Tooltip key={member.username}>
                  <TooltipTrigger asChild>
                    <Avatar className="border-background border-2">
                      <AvatarImage src={member.avatar} alt={member.name} />
                      <AvatarFallback>
                        {member.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                  </TooltipTrigger>
                  <TooltipContent>{member.name}</TooltipContent>
                </Tooltip>
              ))}
              {boardMembers.length > 3 && (
                <Avatar className="border-background border-2">
                  <AvatarFallback className="text-xs">+{boardMembers.length - 3}</AvatarFallback>
                </Avatar>
              )}
            </div>
            <AddAssigne />
          </div>

          <div className="flex gap-2">
            <div className="relative hidden w-auto lg:block">
              <SearchIcon className="absolute top-2.5 left-3 size-4 opacity-50" />
              <Input
                placeholder={t("kanban.search_tasks")}
                className="ps-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="none lg:hidden">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline">
                    <SearchIcon />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[240px] p-0" align="end">
                  <Input
                    placeholder={t("kanban.search_tasks")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <FilterDropdown />

            <ImportTasksDialog>
              <Button variant="outline">
                <Download />
                <span className="hidden lg:inline">{t("kanban.import")}</span>
              </Button>
            </ImportTasksDialog>

            <Can resource="kanban" action="create">
            <Dialog open={isNewColumnModalOpen} onOpenChange={setIsNewColumnModalOpen}>
              <DialogTrigger asChild>
                <Button>
                  <PlusCircleIcon/>
                  <span className="hidden lg:inline">{t("kanban.add_column")}</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>{t("kanban.add_new_column")}</DialogTitle>
                </DialogHeader>
                <div className="mt-4 space-y-4">
                  <Input
                    value={newColumnTitle}
                    onChange={(e) => setNewColumnTitle(e.target.value)}
                    placeholder={t("kanban.column_name_placeholder")}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newColumnTitle.trim()) {
                        addColumn(newColumnTitle.trim(), newColumnBoards);
                      }
                    }}
                  />
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("kanban.write_to")}</span>
                    <div className="space-y-1 max-h-[240px] overflow-y-auto">
                      {BOARD_TARGET_DEFS.map((opt) => {
                        const selected = newColumnBoards.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setNewColumnBoards((prev) =>
                              selected ? prev.filter((b) => b !== opt.id) : [...prev, opt.id]
                            )}
                            className={cn(
                              "flex w-full items-center gap-3 rounded-md border p-2 text-left transition-colors",
                              selected ? "border-primary bg-primary/5" : "border-transparent hover:bg-accent"
                            )}>
                            <div className="flex size-8 items-center justify-center rounded-md bg-muted font-semibold text-xs">
                              {opt.shortLabel[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">{opt.label}</span>
                                {opt.badge && <Badge variant="outline" className="text-[9px] px-1 py-0">{opt.badge}</Badge>}
                              </div>
                              <p className="text-[11px] text-muted-foreground truncate">{t(`kanban.${opt.descKey}`)}</p>
                            </div>
                            {selected && <CheckIcon className="size-4 text-primary shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <Button
                    className="w-full"
                    disabled={!newColumnTitle.trim()}
                    onClick={() => addColumn(newColumnTitle.trim(), newColumnBoards)}>
                    {t("kanban.create")}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            </Can>
          </div>
        </div>
        <TabsContent value="board">
          <Kanban.Root
            value={filteredColumns}
            onValueChange={setColumns}
            getItemValue={(item) => item.id}>
            <Kanban.Board className="flex w-full gap-4 overflow-x-auto pb-4">
              {Object.entries(filteredColumns).map(([columnValue, tasks]) => (
                <Kanban.Column
                  key={columnValue}
                  value={columnValue}
                  className="min-w-[350px] flex-1">
                  <ColumnHeader
                    columnValue={columnValue}
                    title={columnTitles[columnValue]}
                    taskCount={tasks.length}
                    boards={columnBoards[columnValue] ?? ["Local"]}
                    onRename={(newTitle) => renameColumn(columnValue, newTitle)}
                    onDelete={() => deleteColumn(columnValue)}
                    onAddTask={(task) => addTask(columnValue, task)}
                    onBoardsChange={(targets) => setColumnBoards((prev) => ({ ...prev, [columnValue]: targets }))}
                  />
                  {tasks.length > 0 ? (
                    <div className="flex flex-col gap-2 p-0.5">
                      {tasks.map((task) => {
                        const isTranslating = translatingTaskId === task.id;
                        const isTranslated = translatedTaskIds.has(task.id);
                        const hasTranslation = !!task.translations?.fr;
                        const displayTitle = isTranslated && task.translations?.fr?.title
                          ? task.translations.fr.title
                          : task.title;
                        const displayDescription = isTranslated && task.translations?.fr?.description
                          ? task.translations.fr.description
                          : task.description;
                        return (
                        <Kanban.Item key={task.id} value={task.id} asChild>
                          <Card
                            className="border-0 cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 hover:border hover:border-primary/20 overflow-hidden"
                            onClick={() => {
                              setEditingTask({ task, columnId: columnValue });
                              setIsEditModalOpen(true);
                            }}>
                            {/* Color bar */}
                            {task.color && (
                              <div className={cn("h-2 w-full", task.color)} />
                            )}
                            {/* Cover image */}
                            {task.coverImage && (
                              <Image
                                src={task.coverImage}
                                width={340}
                                height={140}
                                alt="Cover"
                                className="w-full h-[120px] object-cover"
                                unoptimized
                              />
                            )}
                            <CardHeader className="flex flex-row items-start gap-2">
                              <Kanban.ItemHandle asChild>
                                <button type="button" className="mt-1 cursor-grab text-muted-foreground hover:text-foreground touch-none" onClick={(e) => e.stopPropagation()}>
                                  <GripVertical className="size-4" />
                                </button>
                              </Kanban.ItemHandle>
                              <div className="flex-1 min-w-0">
                                <CardTitle className="text-base font-semibold">
                                  {displayTitle}
                                </CardTitle>
                                <CardDescription className="line-clamp-2">
                                  {displayDescription
                                    ? displayDescription.replace(/<[^>]*>/g, "")
                                    : ""}
                                </CardDescription>
                              </div>
                            </CardHeader>
                            {/* Labels */}
                            {task.labels && task.labels.length > 0 && (
                              <div className="flex flex-wrap gap-1 px-6 -mt-2 pb-2">
                                {task.labels.map((labelId) => {
                                  const label = noteLabels.find((l) => String(l.id) === labelId);
                                  if (!label) return null;
                                  return (
                                    <Badge key={labelId} variant="outline" className="text-[10px] px-1.5 py-0">
                                      <span className={cn("me-0.5 size-1.5 shrink-0 rounded-full", label.color)} />
                                      {label.title}
                                    </Badge>
                                  );
                                })}
                              </div>
                            )}
                            <CardContent className="space-y-4">
                              <div className="text-muted-foreground flex items-center justify-between text-sm">
                                <div className="flex -space-x-2 overflow-hidden">
                                  {task.users.map((user, index) => (
                                    <Tooltip key={index}>
                                      <TooltipTrigger asChild>
                                        <Avatar className="border-background border-2">
                                          <AvatarImage
                                            src={user.src || "/placeholder.svg"}
                                            alt={user.alt}
                                          />
                                          <AvatarFallback>{user.fallback}</AvatarFallback>
                                        </Avatar>
                                      </TooltipTrigger>
                                      <TooltipContent side="bottom" className="text-xs">
                                        {user.name}
                                      </TooltipContent>
                                    </Tooltip>
                                  ))}
                                </div>
                                <div className="flex items-center gap-2 rounded-lg border p-1">
                                  <div className="relative size-4">
                                    <svg
                                      className="size-full -rotate-90"
                                      viewBox="0 0 36 36"
                                      xmlns="http://www.w3.org/2000/svg">
                                      <circle
                                        cx="18"
                                        cy="18"
                                        r="16"
                                        fill="none"
                                        className="stroke-current text-gray-200 dark:text-neutral-700"
                                        strokeWidth="2"></circle>
                                      <circle
                                        cx="18"
                                        cy="18"
                                        r="16"
                                        fill="none"
                                        className={cn("stroke-current", {
                                          "text-green-600!": task.progress === 100,
                                          "text-orange-500!":
                                            task.progress > 50 && task.progress < 100
                                        })}
                                        strokeWidth="2"
                                        strokeDasharray={2 * Math.PI * 16}
                                        strokeDashoffset={
                                          2 * Math.PI * 16 -
                                          (2 * Math.PI * 16 * task.progress) / 100
                                        }
                                        strokeLinecap="round"></circle>
                                    </svg>
                                  </div>
                                  {`${task.progress}%`}
                                </div>
                              </div>
                              <Separator />
                              <div className="text-muted-foreground flex items-center justify-between text-sm">
                                <Badge className="capitalize" variant="outline">
                                  {task.priority}
                                </Badge>
                                <div className="flex items-center gap-3">
                                  {hasTranslation && (
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); toggleTaskTranslation(task.id); }}
                                      className={cn(
                                        "flex items-center gap-1 text-xs transition-colors",
                                        isTranslated ? "text-primary" : "text-muted-foreground hover:text-primary"
                                      )}>
                                      {isTranslating
                                        ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        : <Languages className="h-3.5 w-3.5" />}
                                      <span>{isTranslated ? t("kanban.original") : t("kanban.show_translation")}</span>
                                    </button>
                                  )}
                                  <div className="flex items-center gap-1">
                                    <Paperclip className="h-4 w-4" />
                                    <span>{task.attachments}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <MessageSquare className="h-4 w-4" />
                                    <span>{task.comments}</span>
                                  </div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </Kanban.Item>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col justify-center gap-4 pt-4">
                      <div className="text-muted-foreground text-sm">{t("kanban.no_tasks")}</div>
                      <Button variant="outline">{t("kanban.add_task")}</Button>
                    </div>
                  )}
                </Kanban.Column>
              ))}
            </Kanban.Board>
            <Kanban.Overlay>
              <div className="bg-primary/10 size-full rounded-md" />
            </Kanban.Overlay>
          </Kanban.Root>
        </TabsContent>
        <TabsContent value="list">
          <DndContext
            sensors={listSensors}
            collisionDetection={closestCenter}
            onDragStart={handleListDragStart}
            onDragOver={handleListDragOver}
            onDragEnd={handleListDragEnd}
          >
            <div className="space-y-6">
              {Object.entries(filteredColumns).map(([colId, tasks]) => (
                <div key={colId} className="space-y-2">
                  {/* Column header */}
                  <div className="flex items-center gap-2 px-1">
                    <h3 className="text-sm font-semibold">{columnTitles[colId] ?? colId}</h3>
                    <Badge variant="secondary" className="text-xs">{tasks.length}</Badge>
                  </div>

                  <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                    <DroppableColumnSection colId={colId}>
                      {tasks.length === 0 ? (
                        <p className="text-muted-foreground text-sm px-4 py-3">{t("kanban.no_tasks")}</p>
                      ) : (
                        tasks.map((task) => (
                          <SortableListRow
                            key={task.id}
                            task={task}
                            noteLabels={noteLabels}
                            onClick={() => {
                              setEditingTask({ task, columnId: colId });
                              setIsEditModalOpen(true);
                            }}
                          />
                        ))
                      )}
                    </DroppableColumnSection>
                  </SortableContext>
                </div>
              ))}
            </div>
            <DragOverlay>
              {listActiveTask && (
                <div className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3 shadow-lg">
                  <GripVertical className="size-4 text-muted-foreground" />
                  <span className={cn("size-2.5 shrink-0 rounded-full", listActiveTask.color || "bg-muted")} />
                  <p className="text-sm font-medium">{listActiveTask.title}</p>
                  <Badge className="capitalize" variant="outline">{listActiveTask.priority}</Badge>
                </div>
              )}
            </DragOverlay>
          </DndContext>
        </TabsContent>
        <TabsContent value="table">
          <div className="rounded-lg border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left font-medium px-4 py-2.5 cursor-pointer select-none hover:bg-muted transition-colors" onClick={() => toggleSort("title")}>
                    <span className="inline-flex items-center gap-1">{t("kanban.task_name", "Task")} {sortIcon("title")}</span>
                  </th>
                  <th className="text-left font-medium px-4 py-2.5 cursor-pointer select-none hover:bg-muted transition-colors" onClick={() => toggleSort("status")}>
                    <span className="inline-flex items-center gap-1">{t("kanban.column_label", "Status")} {sortIcon("status")}</span>
                  </th>
                  <th className="text-left font-medium px-4 py-2.5 hidden sm:table-cell cursor-pointer select-none hover:bg-muted transition-colors" onClick={() => toggleSort("priority")}>
                    <span className="inline-flex items-center gap-1">{t("kanban.priority_label", "Priority")} {sortIcon("priority")}</span>
                  </th>
                  <th className="text-left font-medium px-4 py-2.5 hidden md:table-cell cursor-pointer select-none hover:bg-muted transition-colors" onClick={() => toggleSort("progress")}>
                    <span className="inline-flex items-center gap-1">{t("kanban.progress_label", "Progress")} {sortIcon("progress")}</span>
                  </th>
                  <th className="text-left font-medium px-4 py-2.5 hidden md:table-cell">{t("kanban.assignees_label", "Assignees")}</th>
                  <th className="text-left font-medium px-4 py-2.5 hidden lg:table-cell">{t("kanban.labels_col", "Labels")}</th>
                  <th className="text-left font-medium px-4 py-2.5 hidden lg:table-cell cursor-pointer select-none hover:bg-muted transition-colors" onClick={() => toggleSort("dueDate")}>
                    <span className="inline-flex items-center gap-1">{t("kanban.due_date_label", "Due date")} {sortIcon("dueDate")}</span>
                  </th>
                  <th className="text-right font-medium px-4 py-2.5 hidden xl:table-cell">{t("kanban.extras_label", "Details")}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {sortedTableRows.map(({ task, colId }) => {
                    const isTranslated = translatedTaskIds.has(task.id);
                    const displayTitle = isTranslated && task.translations?.fr?.title
                      ? task.translations.fr.title
                      : task.title;
                    const displayDescription = isTranslated && task.translations?.fr?.description
                      ? task.translations.fr.description
                      : task.description;

                    return (
                      <tr
                        key={task.id}
                        className="hover:bg-muted/50 cursor-pointer transition-colors"
                        onClick={() => {
                          setEditingTask({ task, columnId: colId });
                          setIsEditModalOpen(true);
                        }}
                      >
                        {/* Task name */}
                        <td className="px-4 py-2.5 max-w-[250px]">
                          <div className="flex items-center gap-2">
                            {task.color && <span className={cn("size-2 shrink-0 rounded-full", task.color)} />}
                            <div className="min-w-0">
                              <p className="font-medium truncate">{displayTitle}</p>
                              {displayDescription && (
                                <p className="text-xs text-muted-foreground truncate">
                                  {displayDescription.replace(/<[^>]*>/g, "")}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Column / Status */}
                        <td className="px-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                          <Select
                            value={colId}
                            onValueChange={(newColId) => {
                              if (newColId === colId) return;
                              setColumns((prev) => {
                                const sourceTasks = [...(prev[colId] ?? [])];
                                const targetTasks = [...(prev[newColId] ?? [])];
                                const idx = sourceTasks.findIndex((t) => t.id === task.id);
                                if (idx === -1) return prev;
                                const [moved] = sourceTasks.splice(idx, 1);
                                targetTasks.push(moved);
                                return { ...prev, [colId]: sourceTasks, [newColId]: targetTasks };
                              });
                            }}
                          >
                            <SelectTrigger className="h-7 w-auto min-w-[100px] text-xs border-0 bg-secondary/50 hover:bg-secondary px-2 gap-1 [&>svg]:size-3">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(columnTitles).map(([id, title]) => (
                                <SelectItem key={id} value={id} className="text-xs">
                                  {title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>

                        {/* Priority */}
                        <td className="px-4 py-2.5 hidden sm:table-cell" onClick={(e) => e.stopPropagation()}>
                          <Select
                            value={task.priority}
                            onValueChange={(newPriority: "low" | "medium" | "high") => {
                              setColumns((prev) => ({
                                ...prev,
                                [colId]: prev[colId].map((t) =>
                                  t.id === task.id ? { ...t, priority: newPriority } : t
                                ),
                              }));
                            }}
                          >
                            <SelectTrigger
                              className={cn(
                                "h-7 w-auto min-w-[80px] text-xs border px-2 gap-1 capitalize [&>svg]:size-3",
                                {
                                  "border-red-200 text-red-700 dark:border-red-800 dark:text-red-400": task.priority === "high",
                                  "border-orange-200 text-orange-700 dark:border-orange-800 dark:text-orange-400": task.priority === "medium",
                                  "border-green-200 text-green-700 dark:border-green-800 dark:text-green-400": task.priority === "low",
                                }
                              )}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="high" className="text-xs text-red-600 capitalize">high</SelectItem>
                              <SelectItem value="medium" className="text-xs text-orange-600 capitalize">medium</SelectItem>
                              <SelectItem value="low" className="text-xs text-green-600 capitalize">low</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>

                        {/* Progress */}
                        <td className="px-4 py-2.5 hidden md:table-cell">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                              <div
                                className={cn("h-full rounded-full transition-all", {
                                  "bg-green-500": task.progress === 100,
                                  "bg-orange-500": task.progress > 50 && task.progress < 100,
                                  "bg-primary": task.progress <= 50,
                                })}
                                style={{ width: `${task.progress}%` }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground w-8">{task.progress}%</span>
                          </div>
                        </td>

                        {/* Assignees */}
                        <td className="px-4 py-2.5 hidden md:table-cell">
                          <div className="flex -space-x-1.5">
                            {task.users.slice(0, 3).map((user, i) => (
                              <Avatar key={i} className="size-6 border-background border-2">
                                <AvatarImage src={user.src || "/placeholder.svg"} alt={user.alt} />
                                <AvatarFallback className="text-[9px]">{user.fallback}</AvatarFallback>
                              </Avatar>
                            ))}
                            {task.users.length > 3 && (
                              <span className="flex size-6 items-center justify-center rounded-full border-2 border-background bg-muted text-[9px] font-medium">
                                +{task.users.length - 3}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Labels */}
                        <td className="px-4 py-2.5 hidden lg:table-cell">
                          {task.labels && task.labels.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {task.labels.slice(0, 2).map((labelId) => {
                                const label = noteLabels.find((l) => String(l.id) === labelId);
                                if (!label) return null;
                                return (
                                  <Badge key={labelId} variant="outline" className="text-[10px] px-1.5 py-0">
                                    <span className={cn("me-0.5 size-1.5 shrink-0 rounded-full", label.color)} />
                                    {label.title}
                                  </Badge>
                                );
                              })}
                              {task.labels.length > 2 && (
                                <span className="text-[10px] text-muted-foreground">+{task.labels.length - 2}</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>

                        {/* Due date */}
                        <td className="px-4 py-2.5 hidden lg:table-cell">
                          <span className="text-xs text-muted-foreground">
                            {task.dueDate || "—"}
                          </span>
                        </td>

                        {/* Attachments + comments */}
                        <td className="px-4 py-2.5 hidden xl:table-cell">
                          <div className="flex items-center justify-end gap-3 text-xs text-muted-foreground">
                            {(task.attachments ?? 0) > 0 && (
                              <span className="flex items-center gap-0.5">
                                <Paperclip className="size-3" />
                                {task.attachments}
                              </span>
                            )}
                            {(task.comments ?? 0) > 0 && (
                              <span className="flex items-center gap-0.5">
                                <MessageSquare className="size-3" />
                                {task.comments}
                              </span>
                            )}
                            {!(task.attachments ?? 0) && !(task.comments ?? 0) && "—"}
                          </div>
                        </td>
                      </tr>
                    );
                })}
                {Object.values(filteredColumns).every((tasks) => tasks.length === 0) && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                      {t("kanban.no_tasks")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit task modal */}
      {editingTask && (
        <AddTaskModal
          open={isEditModalOpen}
          onOpenChange={(v) => {
            setIsEditModalOpen(v);
            if (!v) setEditingTask(null);
          }}
          editTask={{
            id: editingTask.task.id,
            title: editingTask.task.title,
            description: editingTask.task.description,
            priority: editingTask.task.priority,
            assignee: editingTask.task.assignee,
            dueDate: editingTask.task.dueDate,
            progress: editingTask.task.progress,
            attachments: editingTask.task.attachments,
            comments: editingTask.task.comments,
            users: editingTask.task.users,
            checklistItems: editingTask.task.checklistItems,
            color: editingTask.task.color,
            labels: editingTask.task.labels,
            attachmentFiles: editingTask.task.attachmentFiles,
            coverImage: editingTask.task.coverImage,
          }}
          onUpdateTask={canEdit ? (task) => {
            updateTask(editingTask.columnId, task);
            setIsEditModalOpen(false);
            setEditingTask(null);
          } : undefined}
          readOnly={!canEdit}
        />
      )}
    </div>
  );
}
