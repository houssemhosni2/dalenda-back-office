"use client";

import React, { useState, useRef } from "react";
import { Trash2, Edit2, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNotesStore } from "@/app/dashboard/(auth)/apps/notes/use-notes";
import { PlusIcon } from "@radix-ui/react-icons";

interface Props {
  children: React.ReactNode;
}

export function EditLabelsModal({ children }: Props) {
  const { labels: noteLabels, notes, addLabel, updateLabel, deleteLabel } = useNotesStore();
  const [editingLabelId, setEditingLabelId] = useState<number | null>(null);
  const [editingColor, setEditingColor] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState("bg-red-500");
  const { t } = useTranslation();

  const availableColors = [
    "bg-red-500",
    "bg-orange-500",
    "bg-amber-500",
    "bg-yellow-500",
    "bg-lime-500",
    "bg-green-500",
    "bg-emerald-500",
    "bg-teal-500",
    "bg-cyan-500",
    "bg-blue-500",
    "bg-indigo-500"
  ];

  const getLabelCount = (labelId: number) =>
    notes.filter((n) => n.labels.includes(labelId)).length;

  const handleSaveEdit = () => {
    if (editingLabelId === null) return;
    const name = editInputRef.current?.value.trim();
    if (name) {
      updateLabel(editingLabelId, {
        title: name,
        ...(editingColor ? { color: editingColor } : {}),
      });
    }
    setEditingLabelId(null);
    setEditingColor(null);
  };

  const handleCancelEdit = () => {
    setEditingLabelId(null);
    setEditingColor(null);
  };

  const handleAddLabel = () => {
    if (!newLabelName.trim()) return;
    addLabel({ title: newLabelName.trim(), color: newLabelColor });
    setNewLabelName("");
  };

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-screen max-w-96 overflow-y-scroll lg:overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("notes.edit_labels")}</DialogTitle>
        </DialogHeader>

        <div>
          {/* Existing labels */}
          <div className="space-y-1">
            {noteLabels.map((label) => (
              <div key={label.id} className="flex items-center justify-between rounded-md py-1">
                {editingLabelId === label.id ? (
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="flex items-center">
                      <div className={`me-2 size-3 shrink-0 rounded-full ${editingColor ?? label.color}`} />
                      <Input
                        ref={editInputRef}
                        defaultValue={label.title}
                        className="me-2 h-8"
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
                    <div className="flex flex-wrap gap-1.5 ps-5">
                      {availableColors.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className={`size-4 rounded-full ${color} ${
                            (editingColor ?? label.color) === color ? "ring-primary ring-2 ring-offset-1" : ""
                          }`}
                          onClick={() => setEditingColor(color)}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <div className={`size-3 shrink-0 rounded-full ${label.color}`} />
                      <span>{label.title}</span>
                      <span className="text-muted-foreground text-xs">{getLabelCount(label.id)}</span>
                    </div>
                    <div className="flex items-center">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingLabelId(label.id);
                          setEditingColor(null);
                        }}>
                        <Edit2 />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteLabel(label.id)}>
                        <Trash2 className="text-red-500" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Add new label */}
          <div className="border-t pt-6">
            <h4 className="mb-2 text-sm font-medium">{t("notes.add_new_label")}</h4>
            <div className="relative flex items-center gap-2">
              <div className="absolute start-3 shrink-0">
                <div className={`size-3 rounded-full ${newLabelColor}`} />
              </div>
              <Input
                placeholder={t("notes.new_label_name")}
                value={newLabelName}
                onChange={(e) => setNewLabelName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAddLabel();
                }}
                className="flex-1 ps-9"
              />
              <Button size="icon" disabled={!newLabelName.trim()} onClick={handleAddLabel}>
                <PlusIcon />
              </Button>
            </div>

            {/* Color picker */}
            <div className="mt-4 flex items-center gap-2">
              <Label className="text-muted-foreground block text-xs">{t("notes.select_color")}</Label>
              <div className="flex flex-wrap gap-2">
                {availableColors.map((color) => (
                  <button
                    key={color}
                    className={`size-5 rounded-full ${color} ${
                      newLabelColor === color ? "ring-primary ring-2 ring-offset-2" : ""
                    }`}
                    onClick={() => setNewLabelColor(color)}
                    type="button"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
