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
} from "lucide-react";
import Image from "next/image";
import { ImportTasksDialog } from "@/app/dashboard/(auth)/apps/todo-list-app/components/import-tasks-dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useTranslation } from "react-i18next";
import AddAssigne from "./add-assigne";
import { AddTaskModal, type TaskData, type AttachmentData } from "./add-task";
import { useNotesStore } from "@/app/dashboard/(auth)/apps/notes/use-notes";
import { useBoardMembers } from "../use-board-members";
import { useKanbanBoards, type Task } from "../use-kanban-boards";


const BOARD_TARGET_DEFS = [
  { id: "local", label: "Kanban & Gestion de projet", shortLabel: "Local", descKey: "boards_desc_local" },
  { id: "trello", label: "Trello", shortLabel: "Trello", descKey: "boards_desc_trello", badge: "MCP" },
  { id: "jira", label: "Jira", shortLabel: "Jira", descKey: "boards_desc_jira", badge: "MCP" },
  { id: "linear", label: "Linear", shortLabel: "Linear", descKey: "boards_desc_linear", badge: "MCP" },
  { id: "asana", label: "Asana", shortLabel: "Asana", descKey: "boards_desc_asana", badge: "MCP" },
  { id: "clickup", label: "ClickUp", shortLabel: "ClickUp", descKey: "boards_desc_clickup", badge: "MCP" },
  { id: "monday", label: "Monday.com", shortLabel: "Monday", descKey: "boards_desc_monday", badge: "MCP" },
  { id: "basecamp", label: "Basecamp", shortLabel: "Basecamp", descKey: "boards_desc_basecamp", badge: "MCP" },
  { id: "shortcut", label: "Shortcut", shortLabel: "Shortcut", descKey: "boards_desc_shortcut", badge: "MCP" },
];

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
              <DropdownMenuItem onClick={() => { setEditValue(title); setIsEditing(true); }}>
                <Pencil className="mr-2 h-4 w-4" />
                {t("kanban.rename")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setBoardsOpen(true)}>
                <SlidersHorizontalIcon className="mr-2 h-4 w-4" />
                {t("kanban.write_to")}...
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive" onClick={onDelete}>
                <Trash2 className="mr-2 h-4 w-4" />
                {t("kanban.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Kanban.ColumnHandle asChild>
            <Button variant="ghost" size="icon">
              <GripVertical className="h-4 w-4" />
            </Button>
          </Kanban.ColumnHandle>
          <AddTaskModal columnId={columnValue} onAddTask={onAddTask} />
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
    let filtered: Record<string, Task[]> = { ...columns };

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

  return (
    <div className="space-y-4">
      <div className="flex flex-row items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight lg:text-2xl"> </h1>
        <div className="flex items-center space-x-2">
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
      </div>
      <Tabs defaultValue="board" className="w-full">
        <div className="mb-2 flex justify-between gap-2">
          <TabsList>
            <TabsTrigger value="board">{t("kanban.board")}</TabsTrigger>
            <TabsTrigger value="list">{t("kanban.list")}</TabsTrigger>
            <TabsTrigger value="table">{t("kanban.table")}</TabsTrigger>
          </TabsList>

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
                  className="w-[340px] min-w-[340px]">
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
        <TabsContent value="list">{t("kanban.list")}...</TabsContent>
        <TabsContent value="table">{t("kanban.table")}...</TabsContent>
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
          onUpdateTask={(task) => {
            updateTask(editingTask.columnId, task);
            setIsEditModalOpen(false);
            setEditingTask(null);
          }}
        />
      )}
    </div>
  );
}
