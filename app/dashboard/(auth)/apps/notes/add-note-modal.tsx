"use client";

import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import {
  ImageIcon,
  PenSquare,
  Check,
  Plus,
  X,
  CalendarIcon,
  UserIcon,
  CheckSquare,
  FileText,
  GripVertical,
  Settings,
  Mic,
  MicOff,
  Trash,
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
import { RichTextEditorDemo } from "@/components/ui/custom/tiptap/rich-text-editor";
import { Content } from "@tiptap/react";
import { useTranslation } from "react-i18next";

import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Note, NoteLabel } from "@/app/dashboard/(auth)/apps/notes/types";
import { useNotesStore } from "@/app/dashboard/(auth)/apps/notes/use-notes";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { fr, enUS } from "date-fns/locale";
import { useVoiceToText } from "@/app/dashboard/(auth)/apps/mail/use-voice-to-text";

type NoteType = "text" | "checklist" | "image";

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

function SortableChecklistItem({
  id,
  item,
  onToggle,
  onRemove,
  onUpdate,
  assignPlaceholder,
}: {
  id: string;
  item: { text: string; checked: boolean; assignee?: string; deadline?: string };
  onToggle: () => void;
  onRemove: () => void;
  onUpdate: (updates: { assignee?: string; deadline?: string }) => void;
  assignPlaceholder: string;
}) {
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
    <div ref={setNodeRef} style={style} className="rounded-lg border p-3 space-y-2">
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
            placeholder={assignPlaceholder}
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

interface AddNoteModalProps {
  editNote?: Note;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AddNoteModal({ editNote, open: controlledOpen, onOpenChange }: AddNoteModalProps = {}) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? (v: boolean) => onOpenChange?.(v) : setInternalOpen;

  const [imagePreview, setImagePreview] = React.useState<string | null>(null);
  const [value, setValue] = React.useState<Content>("");
  const [selectedTags, setSelectedTags] = React.useState<NoteLabel[]>([]);
  const [noteType, setNoteType] = React.useState<NoteType>("text");
  const [title, setTitle] = React.useState("");
  const nextIdRef = React.useRef(0);
  const [checklistItems, setChecklistItems] = React.useState<{ id: string; text: string; checked: boolean; assignee?: string; deadline?: string }[]>([]);
  const [newItem, setNewItem] = React.useState("");
  const [assignee, setAssignee] = React.useState("");
  const [deadline, setDeadline] = React.useState<Date | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = React.useState(false);
  const [noteColor, setNoteColor] = React.useState(0);
  const { addNote, updateNote, labels: noteLabels } = useNotesStore();
  const { t, i18n } = useTranslation();

  const dateLocale = i18n.language === "fr" ? fr : enUS;

  const { isListening, isSupported, interim, start, stop } = useVoiceToText({
    lang: "fr-FR",
    onResult: (transcript) => {
      setValue((prev) => {
        const current = typeof prev === "string" ? prev : "";
        return current ? current + " " + transcript : transcript;
      });
    },
  });

  const toggleVoice = () => {
    if (isListening) stop();
    else start();
  };

  const isEditing = !!editNote;

  React.useEffect(() => {
    if (open && editNote) {
      setTitle(editNote.title);
      setNoteType(editNote.type);
      setValue(editNote.content ?? "");
      setChecklistItems((editNote.items ?? []).map((item, i) => ({ ...item, id: `edit-${i}` })));
      nextIdRef.current = (editNote.items ?? []).length;
      setImagePreview(editNote.image ?? null);
      setAssignee(editNote.assignee ?? "");
      setDeadline(editNote.deadline ? new Date(editNote.deadline) : undefined);
      setNoteColor(editNote.color ? noteColorDisplay.indexOf(editNote.color) : 0);
      setSelectedTags(noteLabels.filter((l) => editNote.labels.includes(l.id)));
    }
  }, [open, editNote]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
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

  const resetForm = () => {
    setTitle("");
    setValue("");
    setImagePreview(null);
    setSelectedTags([]);
    setNoteType("text");
    setChecklistItems([]);
    setNewItem("");
    setAssignee("");
    setDeadline(undefined);
    setNoteColor(0);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
      {!isEditing && (
        <DialogTrigger asChild>
          <Button className="w-full">
            <PenSquare />
            <span className="hidden md:block">{t("notes.add_note")}</span>
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[90vh] max-w-(--breakpoint-sm) overflow-y-auto p-0">
        {imagePreview && (
          <figure className="relative">
            <Image
              src={imagePreview}
              width={200}
              height={200}
              alt="Preview"
              className="aspect-video w-full rounded-tl-md rounded-tr-md object-cover"
              unoptimized
            />
            <button
              type="button"
              className="absolute bottom-2 right-2 rounded-full bg-black/50 p-1 text-white hover:bg-black/70"
              onClick={() => setImagePreview(null)}>
              <Trash className="size-4" />
            </button>
          </figure>
        )}
        <VisuallyHidden>
          <DialogTitle>{isEditing ? t("notes.edit_note") : t("notes.add_note")}</DialogTitle>
        </VisuallyHidden>

        <form
          className={cn("space-y-4", { "p-6": !imagePreview, "p-6 pt-0": imagePreview })}
          onSubmit={(e) => e.preventDefault()}>
          {/* Title */}
          <Input
            placeholder={t("notes.title_placeholder")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-none border-0 px-0 text-2xl! shadow-none bg-transparent! focus-visible:ring-0"
          />

          {/* Content type tabs */}
          <div className="flex gap-1 rounded-lg border p-1">
            {([
              { type: "text" as NoteType, label: t("notes.text"), icon: FileText },
              { type: "checklist" as NoteType, label: t("notes.checklist"), icon: CheckSquare },
              { type: "image" as NoteType, label: t("notes.image"), icon: ImageIcon },
            ]).map((tab) => (
              <button
                key={tab.type}
                type="button"
                className={cn(
                  "flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  noteType === tab.type
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted"
                )}
                onClick={() => setNoteType(tab.type)}>
                <tab.icon className="size-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content area based on type */}
          {noteType === "text" && (
            <div className="relative">
              <RichTextEditorDemo
                value={value as string}
                onChange={(v) => setValue(v as Content)}
                className="w-full"
                editorContentClassName="p-4 pb-10"
                output="html"
                placeholder={t("notes.description_placeholder")}
                autofocus={true}
                editable={true}
              />
              {isSupported && (
                <div className="absolute right-2 bottom-2 flex items-center gap-2">
                  {isListening && interim && (
                    <span className="max-w-48 truncate text-xs text-muted-foreground italic">{interim}</span>
                  )}
                  <button
                    type="button"
                    onClick={toggleVoice}
                    className={cn(
                      "rounded-sm p-2 transition-colors",
                      isListening
                        ? "bg-red-500 text-white animate-pulse"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}>
                    {isListening ? <Mic className="size-4" /> : <Mic className="size-4" />}
                  </button>
                </div>
              )}
            </div>
          )}

          {noteType === "checklist" && (
            <div className="space-y-2 rounded-lg border p-4">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                onDragEnd={handleDragEnd}>
                <SortableContext items={checklistItems.map((item) => item.id)} strategy={verticalListSortingStrategy}>
                  {checklistItems.map((item) => (
                    <SortableChecklistItem
                      key={item.id}
                      id={item.id}
                      item={item}
                      onToggle={() => toggleChecklistItem(item.id)}
                      onRemove={() => removeChecklistItem(item.id)}
                      onUpdate={(updates) => updateChecklistItem(item.id, updates)}
                      assignPlaceholder={t("notes.assign_placeholder")}
                    />
                  ))}
                </SortableContext>
              </DndContext>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={addChecklistItem}
                  className="text-muted-foreground hover:text-primary transition-colors">
                  <Plus className="size-4" />
                </button>
                <Input
                  placeholder={t("notes.add_item_placeholder")}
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
          )}

          {noteType === "image" && (
            <div className="space-y-3">
              {!imagePreview && (
                <label
                  htmlFor="note-image"
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-muted-foreground hover:border-primary hover:text-primary transition-colors">
                  <ImageIcon className="size-8" />
                  <span className="text-sm">{t("notes.click_to_add_image")}</span>
                  <Input
                    id="note-image"
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileChange}
                  />
                </label>
              )}
              <RichTextEditorDemo
                value={value as string}
                onChange={(v) => setValue(v as Content)}
                className="w-full"
                editorContentClassName="p-4"
                output="html"
                placeholder={t("notes.image_caption_placeholder")}
                autofocus={false}
                editable={true}
              />
              {isSupported && (
                <div className="absolute right-6 bottom-6 flex items-center gap-2">
                  {isListening && interim && (
                    <span className="max-w-48 truncate text-xs text-muted-foreground italic">{interim}</span>
                  )}
                  <button
                    type="button"
                    onClick={toggleVoice}
                    className={cn(
                      "rounded-sm p-2 transition-colors",
                      isListening
                        ? "bg-red-500 text-white animate-pulse"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}>
                    {isListening ? <Mic className="size-4" /> : <Mic className="size-4" />}
                  </button>
                </div>
              )}
            </div>
          )}

          <Separator />

          {/* Attribuer a & Deadline */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <UserIcon className="size-3.5" />
                {t("notes.assign_to")}
              </Label>
              <Input
                placeholder={t("notes.name_or_email")}
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="h-9"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <CalendarIcon className="size-3.5" />
                {t("notes.deadline")}
              </Label>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "h-9 w-full justify-start text-left font-normal",
                      !deadline && "text-muted-foreground"
                    )}>
                    {deadline ? format(deadline, "dd MMM yyyy", { locale: dateLocale }) : t("notes.choose_date")}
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
          </div>

          <Separator />

          {/* Labels */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">{t("notes.labels")}</Label>
            <div className="flex flex-wrap gap-2">
              {noteLabels.map((label) => {
                const isSelected = selectedTags.some((t) => t.id === label.id);
                return (
                  <button
                    key={label.id}
                    type="button"
                    onClick={() => toggleTag(label)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "hover:bg-muted"
                    )}>
                    <span className={cn("size-2.5 rounded-full", label.color)} />
                    {label.title}
                    {isSelected && <Check className="size-3" />}
                  </button>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Couleur */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">{t("notes.color")}</Label>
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

          <Separator />

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => { setOpen(false); resetForm(); }}>
              {t("notes.cancel")}
            </Button>
            <Button
              type="button"
              disabled={!title.trim()}
              onClick={() => {
                const noteData = {
                  title: title.trim(),
                  type: noteType,
                  labels: selectedTags.map((t) => t.id),
                  content: typeof value === "string" ? value : undefined,
                  items: noteType === "checklist" ? checklistItems.map(({ text, checked, assignee: a, deadline: d }) => ({ text, checked, ...(a ? { assignee: a } : {}), ...(d ? { deadline: d } : {}) })) : undefined,
                  image: noteType === "image" ? imagePreview ?? undefined : undefined,
                  color: noteColor > 0 ? noteColorDisplay[noteColor] : undefined,
                  assignee: assignee.trim() || undefined,
                  deadline: deadline ? deadline.toISOString() : undefined,
                };
                if (isEditing) {
                  updateNote(editNote.id, noteData);
                } else {
                  addNote(noteData);
                }
                setOpen(false);
                resetForm();
              }}>
              {isEditing ? t("notes.save") : t("notes.add_note_btn")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
