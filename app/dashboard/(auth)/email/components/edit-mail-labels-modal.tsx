"use client";

import React, { useState, useRef, useEffect } from "react";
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
import { useMailStore } from "@/app/dashboard/(auth)/email/use-mail";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";
import { PlusIcon } from "@radix-ui/react-icons";

interface Props {
  children: React.ReactNode;
}

const availableHexColors = [
  "#f87171",
  "#fb923c",
  "#fbbf24",
  "#a3e635",
  "#4ade80",
  "#2dd4bf",
  "#22d3ee",
  "#60a5fa",
  "#818cf8",
  "#6366f1",
  "#f472b6",
];

type MergedLabel =
  | { key: string; name: string; color?: string; source: "api"; apiId: number }
  | { key: string; name: string; color?: string; source: "imap"; imapName: string };

export function EditMailLabelsModal({ children }: Props) {
  const { t } = useTranslation();
  const { apiLabels, fetchLabels, createLabel, updateLabel, deleteLabel, imapLabels, renameImapLabel, deleteImapLabel, selectedLabels, clearLabels } = useMailStore();
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingColor, setEditingColor] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState("#60a5fa");
  const [open, setOpen] = useState(false);

  // Exclude standard folder names (already shown as nav folders)
  const standardFolders = new Set(["INBOX", "Sent", "Drafts", "Junk", "Trash", "Archive", "Spam"]);
  const filteredImapLabels = imapLabels.filter((l) => {
    if (!l.displayName?.trim()) return false;
    if (standardFolders.has(l.name)) return false;
    const nameLower = l.name.toLowerCase();
    if (nameLower === "inbox" || nameLower.includes("boîte de réception") || nameLower.includes("boite de reception")) return false;
    // Exclude IMAP labels that already have a matching API label (avoid duplicates)
    return !apiLabels.some((al) => al.name === l.name);
  });

  // Merge API labels and IMAP-only labels into a single list
  const mergedLabels: MergedLabel[] = [
    ...apiLabels.map((l): MergedLabel => ({ key: `api-${l.id}`, name: l.name, color: l.color, source: "api", apiId: l.id })),
    ...filteredImapLabels.map((l): MergedLabel => ({ key: `imap-${l.name}`, name: l.displayName, color: l.color, source: "imap", imapName: l.name })),
  ];

  useEffect(() => {
    if (open && userId && tenantId) {
      fetchLabels(userId, tenantId);
    }
  }, [open, userId, tenantId]);

  const handleSaveEdit = (label: MergedLabel) => {
    const name = editInputRef.current?.value.trim();
    if (!name || !userId || !tenantId) { setEditingKey(null); setEditingColor(null); return; }

    if (label.source === "api") {
      const original = apiLabels.find((l) => l.id === label.apiId);
      updateLabel(label.apiId, name, editingColor ?? original?.color ?? "#60a5fa", userId, tenantId);
      // Also rename the IMAP label on the server if the name changed
      if (original && name !== original.name) {
        renameImapLabel(original.name, name, userId, tenantId);
      }
    } else {
      if (name !== label.imapName) {
        renameImapLabel(label.imapName, name, userId, tenantId);
      }
    }
    setEditingKey(null);
    setEditingColor(null);
  };

  const handleCancelEdit = () => {
    setEditingKey(null);
    setEditingColor(null);
  };

  const handleDelete = (label: MergedLabel) => {
    if (!userId || !tenantId) return;
    const labelName = label.source === "api" ? label.name : label.imapName;
    if (label.source === "api") {
      deleteLabel(label.apiId, userId, tenantId);
      // Also delete from IMAP if it exists there
      if (imapLabels.some((il) => il.name === label.name)) {
        deleteImapLabel(label.name, userId, tenantId);
      }
    } else {
      deleteImapLabel(label.imapName, userId, tenantId);
    }
    // Clear label filter if the deleted label was active
    if (selectedLabels.has(labelName)) {
      clearLabels();
    }
  };

  const handleAddLabel = () => {
    if (!newLabelName.trim() || !userId || !tenantId) return;
    createLabel(newLabelName.trim(), newLabelColor, userId, tenantId);
    setNewLabelName("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-screen max-w-96 overflow-y-scroll lg:overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("mail.edit_labels_title")}</DialogTitle>
        </DialogHeader>

        <div>
          {/* All labels (API + IMAP merged) */}
          <div className="space-y-1">
            {mergedLabels.map((label) => (
              <div key={label.key} className="flex items-center justify-between rounded-md py-1">
                {editingKey === label.key ? (
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="flex items-center">
                      <div
                        className="me-2 size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: editingColor ?? label.color ?? "#94a3b8" }}
                      />
                      <Input
                        ref={editInputRef}
                        defaultValue={label.name}
                        className="me-2 h-8"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveEdit(label);
                          if (e.key === "Escape") handleCancelEdit();
                        }}
                      />
                      <Button size="icon" variant="ghost" onClick={() => handleSaveEdit(label)}>
                        <Check />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={handleCancelEdit}>
                        <X />
                      </Button>
                    </div>
                    {label.source === "api" && (
                      <div className="flex flex-wrap gap-1.5 ps-5">
                        {availableHexColors.map((color) => (
                          <button
                            key={color}
                            type="button"
                            className={`size-4 rounded-full ${
                              (editingColor ?? label.color) === color ? "ring-primary ring-2 ring-offset-1" : ""
                            }`}
                            style={{ backgroundColor: color }}
                            onClick={() => setEditingColor(color)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <div
                        className="size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: label.color ?? "#94a3b8" }}
                      />
                      <span>{label.name}</span>
                    </div>
                    <div className="flex items-center">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingKey(label.key);
                          setEditingColor(null);
                        }}>
                        <Edit2 />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(label)}>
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
                <div
                  className="size-3 rounded-full"
                  style={{ backgroundColor: newLabelColor }}
                />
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
                {availableHexColors.map((color) => (
                  <button
                    key={color}
                    className={`size-5 rounded-full ${
                      newLabelColor === color ? "ring-primary ring-2 ring-offset-2" : ""
                    }`}
                    style={{ backgroundColor: color }}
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
