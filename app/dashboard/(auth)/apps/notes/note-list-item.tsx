"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { UserIcon, CalendarIcon, Edit2, Trash2, FolderInput } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Note } from "@/app/dashboard/(auth)/apps/notes/types";
import { useNotesStore } from "@/app/dashboard/(auth)/apps/notes/use-notes";
import { Checkbox } from "@/components/ui/checkbox";
import { AddNoteModal } from "@/app/dashboard/(auth)/apps/notes/add-note-modal";
import { DeleteConfirm } from "@/components/ui/delete-confirm";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function NoteListItem({ note }: { note: Note }) {
  const { labels: noteLabels, folders, deleteNote, moveNoteToFolder } = useNotesStore();
  const [editOpen, setEditOpen] = useState(false);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: note.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };
  const buildCheckedMap = (items?: { checked: boolean }[]) => {
    const map: Record<number, boolean> = {};
    items?.forEach((item, index) => { map[index] = item.checked; });
    return map;
  };

  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>(() =>
    buildCheckedMap(note.items)
  );

  useEffect(() => {
    setCheckedItems(buildCheckedMap(note.items));
  }, [note.items]);

  const handleCheckChange = (index: number, checked: boolean) => {
    setCheckedItems((prev) => ({
      ...prev,
      [index]: checked
    }));
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
    <Card
      className={cn(
        "relative mb-3 block cursor-grab break-inside-avoid gap-0 overflow-hidden rounded-md transition-shadow group-data-[view-mode=list]:py-0 hover:shadow-lg md:group-data-[view-mode=list]:flex md:group-data-[view-mode=list]:flex-row",
        note.color && note.color,
        note.color && "text-white border-transparent"
      )}
      onClick={() => setEditOpen(true)}>
      {note.type === "image" && note.image && (
        <figure className="top-0 h-full shrink-0 md:group-data-[view-mode=list]:w-62">
          <Image
            width={200}
            height={150}
            src={note.image}
            className="aspect-square h-full w-full object-cover group-data-[view-mode=list]:md:absolute md:group-data-[view-mode=list]:w-62"
            alt="shadcn/ui"
            unoptimized
          />
        </figure>
      )}
      <CardContent className="p-3 group-data-[view-mode=list]:pb-3">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold leading-tight flex-1">{note.title}</h3>
            <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className={cn("rounded p-1 transition-colors", note.color ? "hover:bg-white/20 text-white/70" : "hover:bg-muted text-muted-foreground")}
                onClick={() => setEditOpen(true)}>
                <Edit2 className="size-3" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className={cn("rounded p-1 transition-colors", note.color ? "hover:bg-white/20 text-white/70" : "hover:bg-muted text-muted-foreground")}>
                    <FolderInput className="size-3" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {folders
                    .filter((f) => f.id !== note.folder)
                    .map((f) => (
                      <DropdownMenuItem key={f.id} onClick={() => moveNoteToFolder(note.id, f.id)}>
                        {f.title}
                      </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <DeleteConfirm onConfirm={() => deleteNote(note.id)}>
                <button
                  type="button"
                  className={cn("rounded p-1 transition-colors", note.color ? "hover:bg-white/20 text-white/70" : "hover:bg-muted text-red-500")}>
                  <Trash2 className="size-3" />
                </button>
              </DeleteConfirm>
            </div>
          </div>
          {note.type === "checklist" && note.items && (
            <ul className="space-y-1.5">
              {note.items.map((item, key) => {
                const isChecked = checkedItems[key] ?? false;
                return (
                  <li key={key} className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      id={`checklist_${note.id}_${key}`}
                      checked={isChecked}
                      onCheckedChange={(checked) => handleCheckChange(key, checked === true)}
                      className="size-3.5"
                    />
                    <label
                      htmlFor={`checklist_${note.id}_${key}`}
                      className={cn(
                        "text-xs leading-none cursor-pointer flex-1",
                        isChecked && (note.color ? "text-white/50 line-through" : "text-muted-foreground line-through")
                      )}>
                      {item.text}
                    </label>
                    {(item.assignee || item.deadline) && (
                      <div className="flex items-center gap-1.5 text-[10px]">
                        {item.assignee && (
                          <span className={cn("flex items-center gap-0.5", note.color ? "text-white/70" : "text-violet-500")}>
                            <UserIcon className="size-2.5" />
                            {item.assignee}
                          </span>
                        )}
                        {item.deadline && (
                          <span className={cn("flex items-center gap-0.5", note.color ? "text-white/70" : "text-amber-500")}>
                            <CalendarIcon className="size-2.5" />
                            {item.deadline}
                          </span>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {note.content && (
            <div
              className={cn(
                "prose-xs prose-p:m-0 prose-ul:m-0 prose-ol:m-0 line-clamp-3 text-xs",
                note.color ? "text-white/80" : "text-muted-foreground"
              )}
              dangerouslySetInnerHTML={{ __html: note.content }}
            />
          )}
          <div className="flex flex-wrap gap-1">
            {note.labels.map((id, key) => {
              const label = noteLabels.find((e) => e.id === id);
              if (label)
                return (
                  <Badge key={key} variant="outline" className={cn("text-[10px] px-1.5 py-0", note.color && "border-white/30 text-white")}>
                    <span className={cn("me-0.5 size-1.5 shrink-0 rounded-full", label.color)}></span>
                    {label.title}
                  </Badge>
                );
            })}
          </div>
          {(note.assignee || note.deadline) && (
            <div className="flex items-center gap-2 text-[10px]">
              {note.assignee && (
                <span className={cn("flex items-center gap-0.5", note.color ? "text-white/70" : "text-violet-500")}>
                  <UserIcon className="size-2.5" />
                  {note.assignee}
                </span>
              )}
              {note.deadline && (
                <span className={cn("flex items-center gap-0.5", note.color ? "text-white/70" : "text-amber-500")}>
                  <CalendarIcon className="size-2.5" />
                  {note.deadline.split("T")[0]}
                </span>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
    <AddNoteModal editNote={note} open={editOpen} onOpenChange={setEditOpen} />
    </div>
  );
}
