"use client";

import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import {
  Check,
  Plus,
  X,
  CalendarIcon,
  UsersIcon,
  CheckSquare,
  GripVertical,
  Settings,
  Paperclip,
  PlusCircleIcon,
  Circle,
  AlignLeft,
  Trash2,
  EyeOff,
  ExternalLink,
  MoreHorizontal,
  FileIcon,
  ChevronLeft,
  ChevronRight,
  Mic,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis, restrictToParentElement } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { useVoiceToText } from "@/hooks/use-voice-to-text";
import { useCalendarEvents } from "@/app/dashboard/(auth)/calendar/use-calendar-events";
import { VoiceWaveform } from "@/components/ui/voice-waveform";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Note, NoteLabel } from "@/app/dashboard/(auth)/notes/types";
import { useNotesStore } from "@/app/dashboard/(auth)/notes/use-notes";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { format } from "date-fns";
import { timePattern } from "@/lib/time-format";
import { usePreferences } from "@/hooks/use-preferences";
import { fr } from "date-fns/locale";
import { RichTextEditorDemo } from "@/components/ui/custom/tiptap/rich-text-editor";
import { useTranslation } from "react-i18next";
import { useBoardMembers, type BoardMember } from "../use-board-members";

function SortableChecklistItem({
  id,
  item,
  onToggle,
  onRemove,
  onUpdate,
}: {
  id: string;
  item: { text: string; checked: boolean; assignee?: string; deadline?: string };
  onToggle: () => void;
  onRemove: () => void;
  onUpdate: (updates: { assignee?: string; deadline?: string }) => void;
}) {
  const { t } = useTranslation();
  const [showDetails, setShowDetails] = React.useState(
    !!(item.assignee || item.deadline)
  );
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="space-y-2 border-b py-2 last:border-b-0">
      <div className="flex items-center gap-3">
        <button type="button" className="cursor-grab text-muted-foreground hover:text-foreground touch-none" {...attributes} {...listeners}>
          <GripVertical className="size-3.5" />
        </button>
        <Checkbox checked={item.checked} onCheckedChange={onToggle} />
        <span className={cn("flex-1 text-sm", item.checked && "text-muted-foreground line-through")}>
          {item.text}
        </span>
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className={cn("text-muted-foreground hover:text-foreground transition-colors", showDetails && "text-primary")}>
          <Settings className="size-3.5" />
        </button>
        <button type="button" onClick={onRemove} className="text-muted-foreground hover:text-destructive">
          <X className="size-3.5" />
        </button>
      </div>
      {showDetails && (
        <div className="grid grid-cols-2 gap-2 ps-9">
          <Input
            placeholder={t("kanban.assigned_to_placeholder")}
            value={item.assignee ?? ""}
            onChange={(e) => onUpdate({ assignee: e.target.value || undefined })}
            className="h-8 text-xs"
          />
          <Input
            type="date"
            value={item.deadline ?? ""}
            onChange={(e) => onUpdate({ deadline: e.target.value || undefined })}
            className="h-8 text-xs"
          />
        </div>
      )}
    </div>
  );
}

export interface AttachmentData {
  id: string;
  name: string;
  preview: string | null;
  addedAt: string;
}

export interface TaskData {
  id: string;
  title: string;
  description?: string;
  priority: "low" | "medium" | "high";
  assignee?: string;
  dueDate?: string;
  progress: number;
  attachments?: number;
  comments?: number;
  users: { name: string; src: string; alt?: string; fallback?: string }[];
  checklistItems?: { text: string; checked: boolean; assignee?: string; deadline?: string }[];
  color?: string;
  labels?: string[];
  attachmentFiles?: AttachmentData[];
  coverImage?: string;
}

interface AddNoteModalProps {
  editNote?: Note;
  editTask?: TaskData;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onAddTask?: (task: TaskData) => void;
  onUpdateTask?: (task: TaskData) => void;
  columnId?: string;
  readOnly?: boolean;
}

export function AddTaskModal({ editNote, editTask, open: controlledOpen, onOpenChange, onAddTask, onUpdateTask, columnId, readOnly }: AddNoteModalProps = {}) {
  const { t } = useTranslation();
  const { timeFormat, dateFnsDatePattern } = usePreferences();
  const [internalOpen, setInternalOpen] = React.useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? (v: boolean) => onOpenChange?.(v) : setInternalOpen;

  const [attachments, setAttachments] = React.useState<{ id: string; name: string; preview: string | null; addedAt: Date; file?: File }[]>([]);
  const [description, setDescription] = React.useState("");
  const [selectedTags, setSelectedTags] = React.useState<NoteLabel[]>([]);
  const [title, setTitle] = React.useState("");
  const nextIdRef = React.useRef(0);
  const [checklistItems, setChecklistItems] = React.useState<{ id: string; text: string; checked: boolean; assignee?: string; deadline?: string }[]>([]);
  const [newItem, setNewItem] = React.useState("");
  const [selectedMembers, setSelectedMembers] = React.useState<BoardMember[]>([]);
  const [membersOpen, setMembersOpen] = React.useState(false);
  const [deadline, setDeadline] = React.useState<Date | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = React.useState(false);
  const [priority, setPriority] = React.useState<"low" | "medium" | "high">("medium");
  const [noteColor, setNoteColor] = React.useState(0);
  const [coverIndex, setCoverIndex] = React.useState(0);
  const [showChecklist, setShowChecklist] = React.useState(true);
  const [hideChecked, setHideChecked] = React.useState(false);
  const [showDates, setShowDates] = React.useState(false);
  const [showMembers, setShowMembers] = React.useState(false);
  const [showDescription, setShowDescription] = React.useState(false);
  const { addNote, updateNote, labels: noteLabels, addLabel, deleteLabel } = useNotesStore();
  const { addEvent: addCalendarEvent } = useCalendarEvents();
  const [newLabelOpen, setNewLabelOpen] = React.useState(false);
  const [newLabelTitle, setNewLabelTitle] = React.useState("");
  const [newLabelColor, setNewLabelColor] = React.useState("bg-blue-500");
  const { members: boardMembers } = useBoardMembers();

  const isEditing = !!editNote || !!editTask;

  const noteColorDisplay = [
    "bg-white dark:bg-zinc-700 border",
    "bg-red-400",
    "bg-orange-400",
    "bg-amber-400",
    "bg-lime-400",
    "bg-green-400",
    "bg-teal-400",
    "bg-cyan-400",
    "bg-blue-400",
    "bg-indigo-400",
    "bg-purple-400",
    "bg-pink-400",
  ];

  React.useEffect(() => {
    if (open && editNote) {
      setTitle(editNote.title);
      setDescription(editNote.content ?? "");
      setChecklistItems((editNote.items ?? []).map((item, i) => ({ ...item, id: `edit-${i}` })));
      nextIdRef.current = (editNote.items ?? []).length;
      // attachments loaded from editNote not supported yet
      if (editNote.assignee) {
        const found = boardMembers.find((u) => u.name === editNote.assignee);
        setSelectedMembers(found ? [found] : []);
      } else {
        setSelectedMembers([]);
      }
      setDeadline(editNote.deadline ? new Date(editNote.deadline) : undefined);
      setNoteColor(editNote.color ? noteColorDisplay.indexOf(editNote.color) : 0);
      setSelectedTags(noteLabels.filter((l) => editNote.labels.includes(l.id)));
      if (editNote.items && editNote.items.length > 0) setShowChecklist(true);
      if (editNote.assignee) setShowMembers(true);
      if (editNote.deadline) setShowDates(true);
    }
  }, [open, editNote]);

  React.useEffect(() => {
    if (open && editTask) {
      setTitle(editTask.title);
      setDescription(editTask.description ?? "");
      setChecklistItems((editTask.checklistItems ?? []).map((item, i) => ({ ...item, id: `edit-${i}` })));
      nextIdRef.current = (editTask.checklistItems ?? []).length;
      setSelectedMembers(
        (editTask.users ?? [])
          .map((u) => boardMembers.find((au) => au.name === u.name))
          .filter(Boolean) as BoardMember[]
      );
      setDeadline(editTask.dueDate ? new Date(editTask.dueDate) : undefined);
      setPriority(editTask.priority ?? "medium");
      setNoteColor(editTask.color ? noteColorDisplay.indexOf(editTask.color) : 0);
      setAttachments((editTask.attachmentFiles ?? []).map((att) => ({
        id: att.id,
        name: att.name,
        preview: att.preview,
        addedAt: new Date(att.addedAt),
      })));
      if (editTask.coverImage) {
        const imgs = (editTask.attachmentFiles ?? []).filter((a) => a.preview);
        const idx = imgs.findIndex((a) => a.preview === editTask.coverImage);
        setCoverIndex(idx >= 0 ? idx : 0);
      } else {
        setCoverIndex(0);
      }
      if (editTask.checklistItems && editTask.checklistItems.length > 0) setShowChecklist(true);
      if (editTask.users && editTask.users.length > 0) setShowMembers(true);
      if (editTask.dueDate) setShowDates(true);
    }
  }, [open, editTask]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachments((prev) => [
          ...prev,
          {
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            preview: file.type.startsWith("image/") ? (reader.result as string) : null,
            addedAt: new Date(),
            file,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    event.target.value = "";
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const toggleTag = (label: NoteLabel) => {
    setSelectedTags((prev) =>
      prev.some((t) => t.id === label.id)
        ? prev.filter((t) => t.id !== label.id)
        : [...prev, label]
    );
  };

  const addChecklistItem = () => {
    if (!newItem.trim()) return;
    const id = `cl-${nextIdRef.current++}`;
    setChecklistItems((prev) => [...prev, { id, text: newItem.trim(), checked: false }]);
    setNewItem("");
  };

  const { isListening, isSupported, interim, analyser, start, stop } = useVoiceToText({
    lang: "fr-FR",
    onResult: (transcript) => {
      setDescription((prev) => (prev ? prev + " " + transcript : transcript));
    },
  });

  const toggleVoice = () => {
    if (isListening) {
      stop();
    } else {
      start();
    }
  };

  const toggleChecklistItem = (id: string) => {
    setChecklistItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  };

  const removeChecklistItem = (id: string) => {
    setChecklistItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateChecklistItem = (id: string, updates: { assignee?: string; deadline?: string }) => {
    setChecklistItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setChecklistItems((prev) => {
        const oldIndex = prev.findIndex((item) => item.id === active.id);
        const newIndex = prev.findIndex((item) => item.id === over.id);
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  };

  const checklistProgress = checklistItems.length > 0
    ? Math.round((checklistItems.filter((i) => i.checked).length / checklistItems.length) * 100)
    : 0;

  const displayedChecklistItems = hideChecked
    ? checklistItems.filter((item) => !item.checked)
    : checklistItems;

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setAttachments([]);
    setSelectedTags([]);
    setChecklistItems([]);
    setNewItem("");
    setSelectedMembers([]);
    setDeadline(undefined);
    setPriority("medium");
    setNoteColor(0);
    setCoverIndex(0);
    setShowChecklist(true);
    setHideChecked(false);
    setShowDates(false);
    setShowMembers(false);
    setShowDescription(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
      {!isEditing && (
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon">
            <PlusCircleIcon className="h-4 w-4" />
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto p-0">
        <VisuallyHidden>
          <DialogTitle>{isEditing ? t("kanban.edit_task") : t("kanban.new_task")}</DialogTitle>
        </VisuallyHidden>

        <form
          className="space-y-0"
          onSubmit={(e) => e.preventDefault()}>

          {/* Cover image with switcher */}
          {(() => {
            const imageAttachments = attachments.filter((a) => a.preview);
            if (imageAttachments.length === 0) return null;
            const safeIndex = Math.min(coverIndex, imageAttachments.length - 1);
            return (
              <figure className="relative">
                <Image
                  src={imageAttachments[safeIndex].preview!}
                  width={200}
                  height={200}
                  alt="Cover"
                  className="aspect-video w-full rounded-tl-md rounded-tr-md object-cover"
                  unoptimized
                />
                {imageAttachments.length > 1 && (
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 bg-black/30 py-1.5">
                    <button
                      type="button"
                      onClick={() => setCoverIndex((i) => (i - 1 + imageAttachments.length) % imageAttachments.length)}
                      className="rounded-full bg-white/20 p-1 text-white hover:bg-white/40 transition-colors">
                      <ChevronLeft className="size-4" />
                    </button>
                    <span className="text-xs text-white font-medium">
                      {safeIndex + 1} / {imageAttachments.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCoverIndex((i) => (i + 1) % imageAttachments.length)}
                      className="rounded-full bg-white/20 p-1 text-white hover:bg-white/40 transition-colors">
                      <ChevronRight className="size-4" />
                    </button>
                  </div>
                )}
              </figure>
            );
          })()}

          <div className="p-6 space-y-6">
            {/* Title */}
            <div className="flex items-center gap-3">
              <Circle className="size-5 text-muted-foreground shrink-0" />
              <Input
                placeholder={t("kanban.task_title_placeholder")}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="rounded-none border-0 px-0 text-2xl! font-semibold shadow-none bg-transparent! focus-visible:ring-0"
              />
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowDates((v) => !v)}
                className={cn(showDates && "border-primary text-primary")}>
                <CalendarIcon className="size-4 mr-1.5" />
                {t("kanban.dates")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowChecklist((v) => !v)}
                className={cn(showChecklist && "border-primary text-primary")}>
                <CheckSquare className="size-4 mr-1.5" />
                {t("kanban.checklist")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowMembers((v) => !v)}
                className={cn(showMembers && "border-primary text-primary")}>
                <UsersIcon className="size-4 mr-1.5" />
                {t("kanban.members")}
              </Button>
              <label htmlFor="task-image-upload">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  asChild>
                  <span>
                    <Paperclip className="size-4 mr-1.5" />
                    {t("kanban.attachment")}
                  </span>
                </Button>
                <Input
                  id="task-image-upload"
                  type="file"
                  className="hidden"
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
                  multiple
                  onChange={handleFileChange}
                />
              </label>
            </div>

            {/* Labels */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("kanban.labels")}</Label>
              <div className="flex flex-wrap items-center gap-2">
                {noteLabels.map((label) => {
                  const isSelected = selectedTags.some((t) => t.id === label.id);
                  return (
                    <div key={label.id} className="relative group">
                      <button
                        type="button"
                        onClick={() => toggleTag(label)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors",
                          isSelected
                            ? cn(label.color, "text-white")
                            : "hover:opacity-80",
                          !isSelected && label.color,
                          !isSelected && "opacity-40"
                        )}>
                        {label.title}
                        {isSelected && <Check className="size-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTags((prev) => prev.filter((t) => t.id !== label.id));
                          deleteLabel(label.id);
                        }}
                        className="absolute -top-1.5 -right-1.5 hidden group-hover:flex items-center justify-center size-4 rounded-full bg-destructive text-destructive-foreground">
                        <X className="size-2.5" />
                      </button>
                    </div>
                  );
                })}
                <Popover open={newLabelOpen} onOpenChange={setNewLabelOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex items-center justify-center size-8 rounded-sm bg-muted hover:bg-muted/80 transition-colors">
                      <Plus className="size-4" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64 p-3 space-y-3" align="start">
                    <p className="text-sm font-medium">{t("kanban.new_label")}</p>
                    <Input
                      placeholder={t("kanban.label_name")}
                      value={newLabelTitle}
                      onChange={(e) => setNewLabelTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (newLabelTitle.trim()) {
                            addLabel({ title: newLabelTitle.trim(), color: newLabelColor });
                            setNewLabelTitle("");
                            setNewLabelOpen(false);
                          }
                        }
                      }}
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {["bg-blue-500", "bg-green-500", "bg-red-500", "bg-yellow-500", "bg-purple-500", "bg-pink-500", "bg-orange-500", "bg-teal-500"].map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setNewLabelColor(color)}
                          className={cn("size-6 rounded-full transition-all", color, newLabelColor === color && "ring-2 ring-offset-2 ring-primary")}
                        />
                      ))}
                    </div>
                    <Button
                      size="sm"
                      className="w-full"
                      disabled={!newLabelTitle.trim()}
                      onClick={() => {
                        addLabel({ title: newLabelTitle.trim(), color: newLabelColor });
                        setNewLabelTitle("");
                        setNewLabelOpen(false);
                      }}>
                      {t("kanban.add")}
                    </Button>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Dates section */}
            {showDates && (
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <CalendarIcon className="size-3.5" />
                  {t("kanban.dates")}
                </Label>
                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "h-9 w-full max-w-xs justify-start text-left font-normal",
                        !deadline && "text-muted-foreground"
                      )}>
                      {deadline ? format(deadline, dateFnsDatePattern, { locale: fr }) : t("kanban.pick_date")}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={deadline}
                      onSelect={(date) => {
                        setDeadline(date);
                        setCalendarOpen(false);
                      }}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}

            {/* Members section */}
            {showMembers && (
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <UsersIcon className="size-3.5" />
                  {t("kanban.members")}
                </Label>
                {selectedMembers.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {selectedMembers.map((user) => (
                      <div key={user.email} className="flex items-center gap-2 rounded-full border bg-muted/50 py-1 pl-1 pr-3">
                        <Avatar className="size-6">
                          <AvatarImage src={user.avatar} alt={user.name} />
                          <AvatarFallback>{user.name[0]}</AvatarFallback>
                        </Avatar>
                        <span className="text-xs font-medium">{user.name}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedMembers((prev) => prev.filter((u) => u.email !== user.email))}
                          className="text-muted-foreground hover:text-destructive transition-colors">
                          <X className="size-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <Popover open={membersOpen} onOpenChange={setMembersOpen}>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="outline" size="sm" className="h-8 text-xs">
                      <Plus className="size-3.5 mr-1" />
                      Add member
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[260px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search user..." />
                      <CommandList>
                        <CommandEmpty>No users found.</CommandEmpty>
                        <CommandGroup>
                          {boardMembers.map((user) => {
                            const isSelected = selectedMembers.some((m) => m.email === user.email);
                            return (
                              <CommandItem
                                key={user.email}
                                onSelect={() => {
                                  setSelectedMembers((prev) =>
                                    isSelected
                                      ? prev.filter((u) => u.email !== user.email)
                                      : [...prev, user]
                                  );
                                }}
                                className="flex items-center gap-2 p-2">
                                <Avatar className="size-7">
                                  <AvatarImage src={user.avatar} alt={user.name} />
                                  <AvatarFallback>{user.name[0]}</AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium truncate">{user.name}</p>
                                  <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                                </div>
                                {isSelected && <Check className="size-4 text-primary shrink-0" />}
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            )}

            {/* Priority */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {t("kanban.priority_label", "Priority")}
              </Label>
              <div className="flex gap-2">
                {([
                  { value: "low" as const, label: t("kanban.priority_low", "Low"), color: "border-green-300 bg-green-50 text-green-700 dark:border-green-700 dark:bg-green-950/30 dark:text-green-400" },
                  { value: "medium" as const, label: t("kanban.priority_medium", "Medium"), color: "border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-700 dark:bg-orange-950/30 dark:text-orange-400" },
                  { value: "high" as const, label: t("kanban.priority_high", "High"), color: "border-red-300 bg-red-50 text-red-700 dark:border-red-700 dark:bg-red-950/30 dark:text-red-400" },
                ]).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPriority(opt.value)}
                    className={cn(
                      "flex-1 rounded-lg border-2 px-3 py-2 text-sm font-medium transition-all capitalize",
                      priority === opt.value
                        ? opt.color
                        : "border-border text-muted-foreground hover:border-muted-foreground/30"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <AlignLeft className="size-3.5" />
                Description
              </Label>
              {showDescription ? (
                <div className="relative">
                  <RichTextEditorDemo
                    value={description}
                    onChange={(v) => setDescription(v as string)}
                    className="w-full rounded-md"
                    editorContentClassName="p-4"
                    output="html"
                    placeholder="Add a more detailed description..."
                    autofocus={true}
                    editable={true}
                  />
                  {isSupported && (
                    <div className="absolute right-2 bottom-2 flex items-center gap-2">
                      {isListening && <VoiceWaveform analyser={analyser} />}
                      {isListening && interim && (
                        <span className="max-w-36 truncate text-xs text-muted-foreground italic">{interim}</span>
                      )}
                      <button
                        type="button"
                        onClick={toggleVoice}
                        className={cn(
                          "rounded-full p-2 transition-colors",
                          isListening
                            ? "bg-red-500 text-white"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}>
                        <Mic className="size-4" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowDescription(true)}
                  className="w-full rounded-md border border-input bg-muted/50 px-3 py-3 text-left text-sm text-muted-foreground hover:bg-muted transition-colors">
                  {description && description !== "<p></p>" ? (
                    <div
                      className="line-clamp-2 text-foreground prose prose-sm max-w-none [&>*]:m-0"
                      dangerouslySetInnerHTML={{ __html: description }}
                    />
                  ) : (
                    "Add a more detailed description..."
                  )}
                </button>
              )}
            </div>

            {/* Attachments */}
            {attachments.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Paperclip className="size-3.5" />
                    Attachments
                  </Label>
                  <label htmlFor="task-add-more-files">
                    <Button type="button" variant="outline" size="sm" className="text-xs h-7" asChild>
                      <span>Add</span>
                    </Button>
                    <Input
                      id="task-add-more-files"
                      type="file"
                      className="hidden"
                      accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
                      multiple
                      onChange={handleFileChange}
                    />
                  </label>
                </div>
                <div className="text-xs font-medium text-muted-foreground">Files</div>
                <div className="space-y-2">
                  {attachments.map((att) => (
                    <div key={att.id} className="flex items-center gap-3 rounded-md border p-2">
                      {att.preview ? (
                        <Image
                          src={att.preview}
                          width={48}
                          height={48}
                          alt={att.name}
                          className="size-12 rounded object-cover shrink-0"
                          unoptimized
                        />
                      ) : (
                        <div className="flex size-12 items-center justify-center rounded bg-muted shrink-0">
                          <FileIcon className="size-5 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{att.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Added {format(att.addedAt, `${dateFnsDatePattern}, ${timePattern(timeFormat)}`, { locale: fr })}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => {
                            if (att.file) {
                              const url = URL.createObjectURL(att.file);
                              window.open(url, "_blank");
                            } else if (att.preview) {
                              window.open(att.preview, "_blank");
                            }
                          }}>
                          <ExternalLink className="size-3.5" />
                        </Button>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button type="button" variant="ghost" size="icon" className="size-7">
                              <MoreHorizontal className="size-3.5" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-32 p-1" align="end">
                            <button
                              type="button"
                              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-xs text-destructive hover:bg-destructive/10"
                              onClick={() => removeAttachment(att.id)}>
                              <Trash2 className="size-3" />
                              Delete
                            </button>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Checklist */}
            {showChecklist && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <CheckSquare className="size-3.5" />
                    Checklist
                  </Label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setHideChecked((v) => !v)}
                      className={cn("text-xs h-7", hideChecked && "border-primary text-primary")}>
                      <EyeOff className="size-3 mr-1" />
                      Hide checked items
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setChecklistItems([]);
                        setShowChecklist(false);
                      }}
                      className="text-xs h-7">
                      <Trash2 className="size-3 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>

                {/* Progress bar */}
                {checklistItems.length > 0 && (
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-8">{checklistProgress}%</span>
                    <Progress value={checklistProgress} className="h-2 flex-1" />
                  </div>
                )}

                {/* Checklist items */}
                <div>
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                    onDragEnd={handleDragEnd}>
                    <SortableContext items={displayedChecklistItems.map((item) => item.id)} strategy={verticalListSortingStrategy}>
                      {displayedChecklistItems.map((item) => (
                        <SortableChecklistItem
                          key={item.id}
                          id={item.id}
                          item={item}
                          onToggle={() => toggleChecklistItem(item.id)}
                          onRemove={() => removeChecklistItem(item.id)}
                          onUpdate={(updates) => updateChecklistItem(item.id, updates)}
                        />
                      ))}
                    </SortableContext>
                  </DndContext>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={addChecklistItem}
                      className="text-muted-foreground hover:text-primary transition-colors">
                      <Plus className="size-4" />
                    </button>
                    <Input
                      placeholder="Ajouter un élément..."
                      value={newItem}
                      onChange={(e) => setNewItem(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addChecklistItem();
                        }
                      }}
                      className="h-8 border-0 px-0 shadow-none focus-visible:ring-0"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Couleur */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Couleur</Label>
              <div className="flex flex-wrap gap-2">
                {noteColorDisplay.map((color, index) => (
                  <button
                    key={index}
                    type="button"
                    className={cn(
                      "size-7 rounded-full transition-all",
                      color,
                      noteColor === index
                        ? "ring-2 ring-primary ring-offset-2"
                        : "hover:scale-110"
                    )}
                    onClick={() => setNoteColor(index)}>
                    {noteColor === index && (
                      <Check className={cn("mx-auto size-3.5", index === 0 ? "text-foreground" : "text-white")} />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => { setOpen(false); resetForm(); }}>
                Annuler
              </Button>
              {!readOnly && <Button
                type="button"
                disabled={!title.trim()}
                onClick={() => {
                  if (onAddTask || onUpdateTask) {
                    const taskData: TaskData = {
                      id: editTask?.id ?? `task-${Date.now()}`,
                      title: title.trim(),
                      description: description.trim() || undefined,
                      priority,
                      assignee: selectedMembers[0]?.name || undefined,
                      dueDate: deadline ? deadline.toISOString().split("T")[0] : undefined,
                      progress: checklistItems.length > 0
                        ? Math.round((checklistItems.filter((i) => i.checked).length / checklistItems.length) * 100)
                        : 0,
                      attachments: attachments.length || undefined,
                      users: selectedMembers.map((u) => ({
                        name: u.name,
                        src: u.avatar,
                        alt: u.name,
                        fallback: u.name.split(" ").map((n) => n[0]).join("").toUpperCase(),
                      })),
                      checklistItems: checklistItems.map(({ text, checked, assignee: a, deadline: d }) => ({ text, checked, ...(a ? { assignee: a } : {}), ...(d ? { deadline: d } : {}) })),
                      color: noteColor > 0 ? noteColorDisplay[noteColor] : undefined,
                      labels: selectedTags.map((t) => String(t.id)),
                      attachmentFiles: attachments.map((att) => ({
                        id: att.id,
                        name: att.name,
                        preview: att.preview,
                        addedAt: att.addedAt.toISOString(),
                      })),
                      coverImage: (() => {
                        const imgs = attachments.filter((a) => a.preview);
                        if (imgs.length === 0) return undefined;
                        return imgs[Math.min(coverIndex, imgs.length - 1)].preview!;
                      })(),
                    };
                    if (editTask && onUpdateTask) {
                      onUpdateTask(taskData);
                    } else if (onAddTask) {
                      onAddTask(taskData);
                    }
                    // Create calendar event if due date is set
                    if (deadline) {
                      const start = new Date(deadline);
                      start.setHours(9, 0, 0, 0);
                      const end = new Date(deadline);
                      end.setHours(10, 0, 0, 0);
                      addCalendarEvent({
                        id: `kanban-${Date.now()}`,
                        title: title.trim(),
                        description: description.replace(/<[^>]*>/g, "").slice(0, 200) || undefined,
                        start,
                        end,
                        color: "sky",
                      });
                    }
                  } else {
                    const noteData = {
                      title: title.trim(),
                      type: "checklist" as const,
                      labels: selectedTags.map((t) => t.id),
                      content: description.trim() || undefined,
                      items: checklistItems.map(({ text, checked, assignee: a, deadline: d }) => ({ text, checked, ...(a ? { assignee: a } : {}), ...(d ? { deadline: d } : {}) })),
                      image: attachments.find((a) => a.preview)?.preview ?? undefined,
                      color: noteColor > 0 ? noteColorDisplay[noteColor] : undefined,
                      assignee: selectedMembers[0]?.name || undefined,
                      deadline: deadline ? deadline.toISOString() : undefined,
                      folder: "notes",
                    };
                    if (isEditing && editNote) {
                      updateNote(editNote.id, noteData);
                    } else {
                      addNote(noteData);
                    }
                  }
                  setOpen(false);
                  resetForm();
                }}>
                {isEditing ? "Enregistrer" : "Ajouter la tâche"}
              </Button>}
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
