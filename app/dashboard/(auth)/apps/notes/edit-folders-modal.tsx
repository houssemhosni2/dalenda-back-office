"use client";

import React, { useState, useRef } from "react";
import { Trash2, Edit2, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNotesStore } from "@/app/dashboard/(auth)/apps/notes/use-notes";
import { PlusIcon } from "@radix-ui/react-icons";

interface Props {
  children: React.ReactNode;
}

const SYSTEM_FOLDER_IDS = ["notes", "archive"];

export function EditFoldersModal({ children }: Props) {
  const { folders, notes, addFolder, updateFolder, deleteFolder } = useNotesStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const { t } = useTranslation();

  const getFolderCount = (folderId: string) =>
    notes.filter((n) => n.folder === folderId).length;

  const handleSaveEdit = () => {
    if (editingId === null) return;
    const name = editInputRef.current?.value.trim();
    if (name) {
      updateFolder(editingId, { title: name });
    }
    setEditingId(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  const handleAddFolder = () => {
    if (!newFolderName.trim()) return;
    addFolder({ title: newFolderName.trim() });
    setNewFolderName("");
  };

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-screen max-w-96 overflow-y-scroll lg:overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("notes.edit_folders")}</DialogTitle>
        </DialogHeader>

        <div>
          <div className="space-y-1">
            {folders.map((folder) => {
              const isSystem = SYSTEM_FOLDER_IDS.includes(folder.id);
              return (
                <div key={folder.id} className="flex items-center justify-between rounded-md py-1">
                  {editingId === folder.id ? (
                    <div className="flex flex-1 items-center gap-2">
                      <Input
                        ref={editInputRef}
                        defaultValue={folder.title}
                        className="h-8 flex-1"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveEdit();
                          if (e.key === "Escape") handleCancelEdit();
                        }}
                      />
                      <Button size="icon" variant="ghost" onClick={handleSaveEdit}>
                        <Check />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={handleCancelEdit}>
                        <X />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <span>{folder.title}</span>
                        <span className="text-muted-foreground text-xs">{getFolderCount(folder.id)}</span>
                        {isSystem && (
                          <span className="text-muted-foreground text-[10px]">{t("notes.system")}</span>
                        )}
                      </div>
                      <div className="flex items-center">
                        {!isSystem && (
                          <>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => setEditingId(folder.id)}>
                              <Edit2 />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => deleteFolder(folder.id)}>
                              <Trash2 className="text-red-500" />
                            </Button>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border-t pt-6">
            <h4 className="mb-2 text-sm font-medium">{t("notes.add_new_folder")}</h4>
            <div className="flex items-center gap-2">
              <Input
                placeholder={t("notes.folder_name")}
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAddFolder();
                }}
                className="flex-1"
              />
              <Button size="icon" disabled={!newFolderName.trim()} onClick={handleAddFolder}>
                <PlusIcon />
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
