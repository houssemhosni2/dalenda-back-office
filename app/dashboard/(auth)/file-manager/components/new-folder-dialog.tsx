"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { FolderPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Source { id: string; name: string; initial: string; color: string; }

const SECTIONS: { titleKey: string; sources: Source[] }[] = [
  {
    titleKey: "fm.cloud_storage",
    sources: [
      { id: "local",        name: "Local",         initial: "L", color: "bg-slate-600"  },
      { id: "cloud-jaido",  name: "Cloud Jaido",   initial: "J", color: "bg-blue-600"   },
      { id: "google-drive", name: "Google Drive",  initial: "G", color: "bg-blue-500"   },
      { id: "onedrive",     name: "OneDrive",      initial: "O", color: "bg-sky-500"    },
      { id: "dropbox",      name: "Dropbox",       initial: "D", color: "bg-blue-700"   },
      { id: "icloud",       name: "iCloud Drive",  initial: "i", color: "bg-gray-500"   },
    ],
  },
  {
    titleKey: "fm.productivity",
    sources: [
      { id: "notion",     name: "Notion",     initial: "N", color: "bg-black"       },
      { id: "confluence", name: "Confluence", initial: "C", color: "bg-blue-600"    },
      { id: "coda",       name: "Coda",       initial: "C", color: "bg-red-500"     },
      { id: "airtable",   name: "Airtable",   initial: "A", color: "bg-yellow-500"  },
    ],
  },
];

interface NewFolderDialogProps {
  onFolderCreated?: (entries: { name: string; source: string }[]) => void;
}

export function NewFolderDialog({ onFolderCreated }: NewFolderDialogProps) {
  const { t } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState(t("fm.default_folder"));
  const [sourceIds, setSourceIds] = React.useState<Set<string>>(new Set(["local"]));

  const toggleSource = (id: string) =>
    setSourceIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const handleClose = () => {
    setOpen(false);
    setName(t("fm.default_folder"));
    setSourceIds(new Set(["local"]));
  };

  const handleCreate = () => {
    if (!name.trim() || sourceIds.size === 0) return;
    const allSources = SECTIONS.flatMap((s) => s.sources);
    const selected = [...sourceIds].map((id) => ({ name: name.trim(), source: allSources.find((s) => s.id === id)?.name ?? id }));
    onFolderCreated?.(selected);
    const names = selected.map((e) => e.source).join(", ");
    toast.success(t("fm.folder_created", { name: name.trim(), sources: names }));
    handleClose();
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <FolderPlus className="size-4" />
        <span className="hidden sm:inline">{t("fm.folder")}</span>
      </Button>

      <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("fm.new_folder")}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="folder-name">{t("fm.folder_name")}</Label>
              <Input
                id="folder-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                autoFocus
                onFocus={(e) => e.target.select()}
              />
            </div>

            {/* Storage source */}
            <div className="space-y-3">
              {SECTIONS.map((section) => (
                <div key={section.titleKey} className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {t(section.titleKey)}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {section.sources.map((src) => {
                      const active = sourceIds.has(src.id);
                      return (
                        <button
                          key={src.id}
                          type="button"
                          onClick={() => toggleSource(src.id)}
                          className={cn(
                            "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm transition-colors",
                            active ? "border-primary bg-primary/10" : "border-border hover:bg-muted"
                          )}
                        >
                          <div className={cn("flex size-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white", src.color)}>
                            {src.initial}
                          </div>
                          <span className={cn("truncate font-medium", active ? "text-primary" : "")}>{src.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleClose}>{t("fm.cancel")}</Button>
            <Button onClick={handleCreate} disabled={!name.trim() || sourceIds.size === 0}>{t("fm.create")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
