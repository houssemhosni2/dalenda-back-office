import React from "react";
import { Archive, Edit3, Download, PenSquare, FolderIcon } from "lucide-react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { useNotesStore } from "./use-notes";
import { AddNoteModal } from "./add-note-modal";
import { EditLabelsModal } from "./edit-labels-modal";
import { EditFoldersModal } from "./edit-folders-modal";
import { ImportNotesDialog } from "./import-notes-dialog";

const folderIcons: Record<string, typeof PenSquare> = {
  notes: PenSquare,
  archive: Archive,
};

export default function NoteSidebar() {
  return (
    <div className="sticky top-18 hidden space-y-4 xl:block">
      <AddNoteModal />
      <NoteSidebarContent />
    </div>
  );
}

export function NoteMobileSidebar({ children }: { children?: React.ReactNode }) {
  return (
    <Sheet>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className="px-0">
        <VisuallyHidden>
          <DialogHeader>
            <DialogTitle>Dialog</DialogTitle>
          </DialogHeader>
        </VisuallyHidden>
        <NoteSidebarContent />
      </SheetContent>
    </Sheet>
  );
}

export function NoteSidebarContent() {
  const { labels: noteLabels, folders, activeView, activeLabels, setActiveView, toggleLabel } = useNotesStore();
  const { t } = useTranslation();
  return (
    <div className="flex flex-col rounded-md p-2 xl:w-64 xl:border">
      <div className="space-y-1">
        {folders.map((folder) => {
          const Icon = folderIcons[folder.id] ?? FolderIcon;
          return (
            <Button
              key={folder.id}
              variant={activeView === folder.id ? "default" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveView(folder.id)}>
              <Icon />
              {folder.title}
            </Button>
          );
        })}
        <EditFoldersModal>
          <Button variant="ghost" className="w-full justify-start text-xs text-muted-foreground">
            <Edit3 />
            {t("notes.edit_folders")}
          </Button>
        </EditFoldersModal>
      </div>

      <Separator className="my-4" />

      <div className="flex-1 space-y-4">
        <div className="text-muted-foreground px-2 text-sm font-medium">{t("notes.labels")}</div>
        <nav>
          {noteLabels.map((label) => (
            <Button
              key={label.id}
              variant={activeLabels.includes(label.id) ? "default" : "ghost"}
              className="w-full h-8 justify-start font-normal mb-2"
              onClick={() => toggleLabel(label.id)}>
              <span className={`me-1 size-2 rounded-full ${label.color}`} />
              {label.title}
            </Button>
          ))}
        </nav>
      </div>
        <EditLabelsModal>
          <Button variant="ghost" className="w-full justify-start text-xs text-muted-foreground">
            <Edit3 />
            {t("notes.edit_labels")}
          </Button>
        </EditLabelsModal>
      <Separator className="my-4" />

      <ImportNotesDialog>
        <Button variant="ghost" className="w-full justify-start">
          <Download className="size-4" />
          {t("notes.import_notes")}
        </Button>
      </ImportNotesDialog>
    </div>
  );
}
