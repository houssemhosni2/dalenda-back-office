"use client";

import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import {
  Folder,
  House,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

import { useAIChatV2Store } from "../../useAIChatV2Store";

// ── Reusable name dialog ──────────────────────────────────────────────────

export interface NameDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  defaultValue?: string;
  placeholder?: string;
  onSubmit: (name: string) => void;
}

export function NameDialog({
  open,
  onOpenChange,
  title,
  defaultValue = "",
  placeholder = "Nom...",
  onSubmit,
}: NameDialogProps) {
  const { t } = useTranslation();
  const [value, setValue] = useState(defaultValue);

  React.useEffect(() => {
    if (open) setValue(defaultValue);
  }, [open, defaultValue]);

  const handleSubmit = () => {
    if (value.trim()) {
      const trimmed = value.trim();
      onOpenChange(false);
      onSubmit(trimmed);
    }
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="py-2 space-y-2">
          <Label className="text-sm font-medium">{t("ai_chat.name_label")}</Label>
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            autoFocus
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("ai_chat.cancel")}
          </Button>
          <Button onClick={handleSubmit} disabled={!value.trim()}>
            {t("ai_chat.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── New conversation dialog ──────────────────────────────────────────────

export interface NewConversationDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSubmit: (name: string, folderId?: string, subFolderId?: string, cloudSharing?: boolean) => void;
}

export function NewConversationDialog({ open, onOpenChange, onSubmit }: NewConversationDialogProps) {
  const { t } = useTranslation();
  const { folders } = useAIChatV2Store();
  const [name, setName] = useState("");
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [selectedSubFolder, setSelectedSubFolder] = useState<string | null>(null);
  const [cloudSharing, setCloudSharing] = useState(true);

  React.useEffect(() => {
    if (open) {
      setName("");
      setSelectedFolder(null);
      setSelectedSubFolder(null);
      setCloudSharing(true);
    }
  }, [open]);

  const handleSubmit = () => {
    const title = name.trim() || t("ai_chat.new_conversation");
    onSubmit(title, selectedFolder ?? undefined, selectedSubFolder ?? undefined, cloudSharing);
    onOpenChange(false);
  };

  const selectedFolderObj = folders.find((f) => f.id === selectedFolder);

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{t("ai_chat.new_conversation")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("ai_chat.conv_name")}</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("ai_chat.conv_name_placeholder")}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("ai_chat.conv_folder")}</Label>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => { setSelectedFolder(null); setSelectedSubFolder(null); }}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer",
                  !selectedFolder
                    ? "border-primary bg-primary/10 text-foreground font-medium"
                    : "border-border text-muted-foreground hover:border-foreground/30"
                )}>
                <House className="h-3 w-3" />
                {t("ai_chat.no_folder")}
              </button>
              {folders.map((folder) => (
                <button
                  key={folder.id}
                  onClick={() => { setSelectedFolder(folder.id); setSelectedSubFolder(null); }}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer",
                    selectedFolder === folder.id
                      ? "border-primary bg-primary/10 text-foreground font-medium"
                      : "border-border text-muted-foreground hover:border-foreground/30"
                  )}>
                  <Folder className="h-3 w-3" />
                  {folder.name}
                </button>
              ))}
            </div>
            {selectedFolderObj && selectedFolderObj.subFolders.length > 0 && (
              <div className="ml-4 flex flex-wrap gap-1.5">
                {selectedFolderObj.subFolders.map((sf) => (
                  <button
                    key={sf.id}
                    onClick={() => setSelectedSubFolder(selectedSubFolder === sf.id ? null : sf.id)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] transition-colors cursor-pointer",
                      selectedSubFolder === sf.id
                        ? "border-primary bg-primary/10 text-foreground font-medium"
                        : "border-border text-muted-foreground hover:border-foreground/30"
                    )}>
                    <Folder className="h-2.5 w-2.5" />
                    {sf.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 p-3">
            <div className="space-y-0.5">
              <Label className="text-sm font-medium">{t("ai_chat.cloud_sharing")}</Label>
              <p className="text-primary/70 text-xs">{t("ai_chat.cloud_sharing_desc")}</p>
            </div>
            <Switch checked={cloudSharing} onCheckedChange={setCloudSharing} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("ai_chat.cancel")}
          </Button>
          <Button onClick={handleSubmit}>
            {t("ai_chat.create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
