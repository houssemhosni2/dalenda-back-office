"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Flag, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { adminIdeasService, getCurrentAdminUuid } from "@/lib/services/admin-ideas-service";
import type { AdaptedIdea } from "./adapt-idea";

interface ReportIdeaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  idea: AdaptedIdea | null;
  /** Fired after a successful POST so callers can refresh moderation views. */
  onReported?: () => void;
}

const COMMON_REASONS = [
  "Contenu inapproprié",
  "Spam ou publicité",
  "Doublon d'une idée existante",
  "Hors-sujet",
  "Discours haineux",
  "Autre",
];

// Backend accepts both hyphenated and bare 32-hex forms.
const UUID_RE = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
const isValidUuid = (v: string) => UUID_RE.test(v.trim());

export function ReportIdeaDialog({ open, onOpenChange, idea, onReported }: ReportIdeaDialogProps) {
  const [reason, setReason] = useState(COMMON_REASONS[0]);
  const [description, setDescription] = useState("");
  const [reporterId, setReporterId] = useState("");
  const [saving, setSaving] = useState(false);

  // Reset + auto-fill the reporter from the current admin's JWT each time
  // the dialog opens. We only pre-fill if the JWT `sub` is actually a UUID —
  // our auth system stores numeric user IDs there, so most of the time the
  // field stays empty and the admin pastes one (e.g. an author_id).
  useEffect(() => {
    if (open) {
      setReason(COMMON_REASONS[0]);
      setDescription("");
      const fromJwt = getCurrentAdminUuid();
      setReporterId(fromJwt && isValidUuid(fromJwt) ? fromJwt : "");
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!idea) return;
    const trimmedReason = reason.trim();
    if (!trimmedReason) { toast.error("La raison est requise"); return; }
    const trimmedReporter = reporterId.trim();
    if (!trimmedReporter) { toast.error("L'ID du rapporteur est requis"); return; }
    if (!isValidUuid(trimmedReporter)) {
      toast.error("L'ID du rapporteur doit être un UUID valide (ex. 3fa85f64-5717-4562-b3fc-2c963f66afa6)");
      return;
    }

    setSaving(true);
    try {
      await adminIdeasService.reportIdea(idea.id, trimmedReporter, {
        reason: trimmedReason,
        ...(description.trim() && { description: description.trim() }),
      });
      toast.success("Signalement enregistré");
      onReported?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec du signalement");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-red-500" />
            Signaler l&apos;idée{idea?.ideaCode ? ` · ${idea.ideaCode}` : ""}
          </DialogTitle>
          <DialogDescription>
            Le signalement sera transmis aux modérateurs. Indique la raison et, si possible, des détails.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="report-reason">Raison <span className="text-destructive">*</span></Label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={saving}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              {COMMON_REASONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="report-desc">Détails <span className="font-normal text-muted-foreground/60">(optionnel)</span></Label>
            <Textarea
              id="report-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Précise pourquoi cette idée pose problème…"
              disabled={saving}
              rows={3}
              className="resize-none"
              maxLength={500}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="report-reporter">ID du rapporteur <span className="text-destructive">*</span></Label>
            <Input
              id="report-reporter"
              value={reporterId}
              onChange={(e) => setReporterId(e.target.value)}
              placeholder="Colle un UUID ici…"
              disabled={saving}
              className={`font-mono text-xs ${reporterId && !isValidUuid(reporterId) ? "border-amber-500 focus-visible:ring-amber-500" : ""}`}
            />
            {reporterId && !isValidUuid(reporterId) ? (
              <div className="flex items-start gap-1.5 rounded-md border border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20 p-2">
                <AlertTriangle className="h-3 w-3 text-amber-600 mt-0.5 shrink-0" />
                <p className="text-[10px] text-amber-700 dark:text-amber-400 leading-snug">
                  Cette valeur n&apos;est pas un UUID. L&apos;API ideas-box exige un identifiant au format
                  <code className="mx-1 font-mono">xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx</code>.
                  Ton token d&apos;auth utilise un ID numérique — colle un UUID manuellement (par ex. l&apos;<code className="mx-1 font-mono">author_id</code> d&apos;une idée existante).
                </p>
              </div>
            ) : !reporterId ? (
              <p className="text-[10px] text-muted-foreground">
                Le champ est vide. Pré-remplissage JWT impossible (ton token utilise un ID numérique, pas un UUID). Colle un UUID valide ci-dessus.
              </p>
            ) : (
              <p className="text-[10px] text-muted-foreground">
                UUID valide. Change-le si tu signales au nom de quelqu&apos;un d&apos;autre.
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={saving} className="gap-1.5">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Flag className="h-3.5 w-3.5" />}
            Signaler
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
