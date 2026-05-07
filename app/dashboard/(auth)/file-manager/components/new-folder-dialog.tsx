"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { FolderPlus, Loader2 } from "lucide-react";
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
import { Can } from "@/components/permission-gate";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCloudProviders } from "./cloud-providers";

export interface CreatedFolderEntry {
  id: string;
  name: string;
  provider: string;
  accountLabel: string;
  sourceName: string;
}

interface NewFolderDialogProps {
  onFolderCreated?: (entries: CreatedFolderEntry[]) => void;
}

export function NewFolderDialog({ onFolderCreated }: NewFolderDialogProps) {
  const { t } = useTranslation();
  const { providers, isLoading: isProvidersLoading } = useCloudProviders();
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState(t("fm.default_folder"));
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = React.useState(false);

  // Default selection: first non-Dalenda provider (Dalenda often doesn't expose a real folder tree).
  React.useEffect(() => {
    if (!open) return;
    if (selectedIds.size > 0) return;
    const preferred = providers.find((p) => p.providerId !== "cloud_dalenda") ?? providers[0];
    if (preferred) setSelectedIds(new Set([preferred.id]));
  }, [open, providers, selectedIds.size]);

  const toggleProvider = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handleClose = () => {
    if (submitting) return;
    setOpen(false);
    setName(t("fm.default_folder"));
    setSelectedIds(new Set());
  };

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed || selectedIds.size === 0 || submitting) return;

    const targets = providers.filter((p) => selectedIds.has(p.id));
    if (targets.length === 0) return;

    setSubmitting(true);
    const created: CreatedFolderEntry[] = [];
    let unauthorized = false;
    let failed = 0;

    for (const p of targets) {
      try {
        const res = await fetch(`/api/rag/rag/cloud/folders/create`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            provider: p.providerId,
            account_label: p.accountLabel || "default",
            folder_name: trimmed,
            parent_folder_id: null,
          }),
        });
        if (res.status === 401) { unauthorized = true; break; }
        if (!res.ok) { failed++; continue; }
        const json = await res.json();
        created.push({
          id: String(json?.data?.id ?? ""),
          name: String(json?.data?.name ?? trimmed),
          provider: p.providerId,
          accountLabel: p.accountLabel || "default",
          sourceName: p.sourceName,
        });
      } catch {
        failed++;
      }
    }

    setSubmitting(false);

    if (unauthorized) {
      window.location.href = "/dashboard/login";
      return;
    }

    if (created.length > 0) {
      onFolderCreated?.(created);
      const sources = created.map((c) => c.sourceName).join(", ");
      toast.success(t("fm.folder_created", { name: trimmed, sources }));
    }
    if (failed > 0) {
      toast.error(t("fm.folder_create_error", { defaultValue: "Échec de la création du dossier" }));
    }
    if (created.length > 0) handleClose();
  };

  const disabled = !name.trim() || selectedIds.size === 0 || submitting;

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
            <div className="space-y-2">
              <Label htmlFor="folder-name">{t("fm.folder_name")}</Label>
              <Input
                id="folder-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") void handleCreate(); }}
                autoFocus
                onFocus={(e) => e.target.select()}
                disabled={submitting}
              />
            </div>

            <div className="space-y-2">
              <Label>{t("fm.destination")}</Label>
              {isProvidersLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{t("fm.loading", { defaultValue: "Chargement..." })}</span>
                </div>
              ) : providers.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("fm.no_providers", { defaultValue: "Aucun fournisseur connecté" })}
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {providers.map((p) => {
                    const active = selectedIds.has(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleProvider(p.id)}
                        disabled={submitting}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm transition-colors",
                          active ? "border-primary bg-primary/10" : "border-border hover:bg-muted",
                          submitting && "opacity-60"
                        )}
                      >
                        <span className="shrink-0">{p.icon}</span>
                        <span className={cn("min-w-0 truncate font-medium", active ? "text-primary" : "")}>
                          {p.providerId === "cloud_dalenda" ? p.label : `${p.label} · ${p.accountLabel}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleClose} disabled={submitting}>
              {t("fm.cancel")}
            </Button>
            <Can resource="file-manager" action="create">
              <Button onClick={handleCreate} disabled={disabled}>
                {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
                {t("fm.create")}
              </Button>
            </Can>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
