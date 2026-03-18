import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { FileSearchIcon, LayoutGridIcon, ListIcon, MenuIcon, Search } from "lucide-react";
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, DragEndEvent } from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy } from "@dnd-kit/sortable";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AddNoteModal } from "@/app/dashboard/(auth)/apps/notes/add-note-modal";
import { Note } from "@/app/dashboard/(auth)/apps/notes/types";
import NoteListItem from "@/app/dashboard/(auth)/apps/notes/note-list-item";
import { useNotesStore } from "@/app/dashboard/(auth)/apps/notes/use-notes";
import { NoteMobileSidebar } from "@/app/dashboard/(auth)/apps/notes/note-sidebar";

export default function NoteContent() {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"masonry" | "list">("masonry");
  const { notes, activeView, activeLabels, reorderNotes } = useNotesStore();
  const { t } = useTranslation();

  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor)
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      reorderNotes(active.id as number, over.id as number);
    }
  };

  const filteredNotes = notes.filter((note: Note) => {
    if (!note.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    const inView = note.folder === activeView;
    if (!inView) return false;
    if (activeLabels.length === 0) return true;
    return activeLabels.every((id) => note.labels.includes(id));
  });

  return (
    <div className="flex-1">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="relative flex max-w-md flex-1 space-x-3 xl:space-x-0">
          <NoteMobileSidebar>
            <Button variant="outline" size="icon" className="flex shrink-0 xl:hidden">
              <MenuIcon />
            </Button>
          </NoteMobileSidebar>
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
            <Input
              className="w-full pl-10"
              placeholder={t("notes.search_notes")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="flex">
          <div className="hidden overflow-hidden rounded-md border xl:flex">
            <Button
              variant={viewMode === "masonry" ? "default" : "ghost"}
              size="sm"
              className="rounded-none"
              onClick={() => setViewMode("masonry")}>
              <LayoutGridIcon className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "ghost"}
              size="sm"
              className="rounded-none"
              onClick={() => setViewMode("list")}>
              <ListIcon className="h-4 w-4" />
            </Button>
          </div>
          <div className="block xl:hidden">
            <AddNoteModal />
          </div>
        </div>
      </div>

      {searchQuery && filteredNotes.length === 0 && (
        <div className="flex flex-col items-center justify-center p-4 text-center">
          <div className="bg-muted/30 mb-4 rounded-full p-6">
            <FileSearchIcon className="text-muted-foreground h-12 w-12" />
          </div>
          <h3 className="mb-2 text-xl font-medium">{t("notes.no_notes_found")}</h3>
          <p className="text-muted-foreground max-w-md">
            {t("notes.no_notes_matching", { query: searchQuery })}
          </p>
          {searchQuery && (
            <Button variant="outline" className="mt-4">
              {t("notes.clear_filters")}
            </Button>
          )}
        </div>
      )}

      <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={filteredNotes.map((n) => n.id)} strategy={rectSortingStrategy}>
          <div
            data-view-mode={viewMode}
            className={cn("group", {
              "box-border columns-1 gap-4 [column-fill:_balance] sm:columns-2 lg:columns-3":
                viewMode === "masonry"
            })}>
            {filteredNotes.map((note: Note) => (
              <NoteListItem key={note.id} note={note} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
