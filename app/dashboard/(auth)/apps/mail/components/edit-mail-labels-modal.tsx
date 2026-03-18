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
import { useMailStore } from "@/app/dashboard/(auth)/apps/mail/use-mail";
import { PlusIcon } from "@radix-ui/react-icons";

interface Props {
  children: React.ReactNode;
}

const availableColors = [
  "bg-red-400 dark:bg-red-700",
  "bg-orange-400 dark:bg-orange-700",
  "bg-amber-400 dark:bg-amber-700",
  "bg-lime-400 dark:bg-lime-700",
  "bg-green-400 dark:bg-green-700",
  "bg-teal-400 dark:bg-teal-700",
  "bg-cyan-400 dark:bg-cyan-700",
  "bg-blue-400 dark:bg-blue-700",
  "bg-indigo-400 dark:bg-indigo-700",
  "bg-pink-400 dark:bg-pink-700",
];

export function EditMailLabelsModal({ children }: Props) {
  const { t } = useTranslation();
  const { mailLabels, mails, addMailLabel, updateMailLabel, deleteMailLabel } = useMailStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingColor, setEditingColor] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState("bg-blue-400 dark:bg-blue-700");

  const getLabelCount = (labelId: string) =>
    mails.filter((m) => m.labels.includes(labelId)).length;

  const handleSaveEdit = () => {
    if (editingId === null) return;
    const name = editInputRef.current?.value.trim();
    if (name) {
      updateMailLabel(editingId, {
        title: name,
        ...(editingColor ? { color: editingColor } : {}),
      });
    }
    setEditingId(null);
    setEditingColor(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingColor(null);
  };

  const handleAddLabel = () => {
    if (!newLabelName.trim()) return;
    addMailLabel({ title: newLabelName.trim(), color: newLabelColor });
    setNewLabelName("");
  };

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-screen max-w-96 overflow-y-scroll lg:overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("mail.edit_labels_title")}</DialogTitle>
        </DialogHeader>

        <div>
          {/* Existing labels */}
          <div className="space-y-1">
            {mailLabels.map((label) => (
              <div key={label.id} className="flex items-center justify-between rounded-md py-1">
                {editingId === label.id ? (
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
                          className={`size-4 rounded-full ${color.split(" ")[0]} ${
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
                          setEditingId(label.id);
                          setEditingColor(null);
                        }}>
                        <Edit2 />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteMailLabel(label.id)}>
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
            <h4 className="mb-2 text-sm font-medium">{t("mail.add_new_label")}</h4>
            <div className="relative flex items-center gap-2">
              <div className="absolute start-3 shrink-0">
                <div className={`size-3 rounded-full ${newLabelColor}`} />
              </div>
              <Input
                placeholder={t("mail.new_label_name")}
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
              <Label className="text-muted-foreground block text-xs">{t("mail.select_color")}</Label>
              <div className="flex flex-wrap gap-2">
                {availableColors.map((color) => (
                  <button
                    key={color}
                    className={`size-5 rounded-full ${color.split(" ")[0]} ${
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
