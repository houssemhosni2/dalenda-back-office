"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  XIcon,
  Loader2Icon,
  SparklesIcon,
  AlertCircleIcon,
  FileTextIcon,
  Building2Icon,
  HashIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  createPromoted,
  type PromotedType,
  type PromotedContent,
} from "@/lib/api/community/promoted";

/**
 * Modal that creates a new promoted entry. Three required fields plus a
 * promotion window (start/end dates). Defaults the window to "now → +7 days"
 * so the admin only has to type a title and content_id in the common case.
 */

export interface PromotedFormModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (created: PromotedContent) => void;
}

const TYPE_OPTIONS: { id: PromotedType; label: string; icon: typeof FileTextIcon; tone: string }[] = [
  { id: "post",      label: "Post",       icon: FileTextIcon,  tone: "border-blue-500 bg-blue-500/10 text-blue-600" },
  { id: "community", label: "Communauté", icon: Building2Icon, tone: "border-emerald-500 bg-emerald-500/10 text-emerald-600" },
  { id: "topic",     label: "Topic",      icon: HashIcon,      tone: "border-amber-500 bg-amber-500/10 text-amber-600" },
];

/** Format a Date to the `<input type="datetime-local">` value format. */
function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PromotedFormModal({ open, onClose, onCreated }: PromotedFormModalProps) {
  const [contentId, setContentId] = useState("");
  const [contentType, setContentType] = useState<PromotedType>("post");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState(toLocalInput(new Date()));
  const [endDate, setEndDate] = useState(toLocalInput(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset all fields when the modal opens — typical pattern for "Create" flows.
  useEffect(() => {
    if (open) {
      setContentId("");
      setContentType("post");
      setTitle("");
      setDescription("");
      setStartDate(toLocalInput(new Date()));
      setEndDate(toLocalInput(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)));
      setError(null);
    }
  }, [open]);

  // Lock body scroll + Escape to close.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, submitting, onClose]);

  if (!open) return null;

  async function handleSubmit() {
    setError(null);
    const trimmedId = contentId.trim();
    const trimmedTitle = title.trim();
    if (!trimmedId) { setError("L'ID de contenu est requis."); return; }
    if (!trimmedTitle) { setError("Le titre est requis."); return; }
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setError("Dates invalides."); return;
    }
    if (end <= start) { setError("La date de fin doit être après la date de début."); return; }

    setSubmitting(true);
    try {
      const created = await createPromoted({
        content_id: trimmedId,
        content_type: contentType,
        title: trimmedTitle,
        description: description.trim() || undefined,
        start_date: start.toISOString(),
        end_date: end.toISOString(),
      });
      onCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la création de la promotion");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !submitting && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl border bg-background shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b bg-muted/20 px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md">
              <SparklesIcon className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Nouvelle promotion</h2>
              <p className="text-[11px] text-muted-foreground">Mettre en avant un post, une communauté ou un topic</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-muted transition-colors disabled:opacity-50"
            aria-label="Fermer"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">
          {/* Content type pills */}
          <div className="space-y-1.5">
            <Label>Type de contenu</Label>
            <div className="grid grid-cols-3 gap-2">
              {TYPE_OPTIONS.map(opt => {
                const active = contentType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setContentType(opt.id)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-lg border p-2.5 text-xs font-medium transition-all",
                      active ? cn(opt.tone, "shadow-sm") : "border-border hover:border-foreground/30",
                    )}
                  >
                    <opt.icon className="h-3.5 w-3.5" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content ID */}
          <div className="space-y-1.5">
            <Label htmlFor="promo-id">ID du contenu *</Label>
            <Input
              id="promo-id"
              value={contentId}
              onChange={(e) => setContentId(e.target.value)}
              placeholder="UUID du post / communauté / topic"
              autoFocus
            />
            <p className="text-[10px] text-muted-foreground">
              Copie l&apos;UUID depuis l&apos;onglet correspondant (Modération, Communautés, Tendances).
            </p>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="promo-title">Titre affiché *</Label>
            <Input
              id="promo-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Tutoriel React 19 Server Components"
              maxLength={120}
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="promo-desc">Description (optionnelle)</Label>
            <Textarea
              id="promo-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Une phrase visible sous le titre dans la sidebar promotionnelle"
              rows={2}
              maxLength={240}
            />
          </div>

          {/* Window */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="promo-start">Début *</Label>
              <Input
                id="promo-start"
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="promo-end">Fin *</Label>
              <Input
                id="promo-end"
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 flex items-start gap-2">
              <AlertCircleIcon className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t bg-muted/20 px-5 py-3">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Annuler
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting}
            className="gap-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:opacity-90"
          >
            {submitting && <Loader2Icon className="h-4 w-4 animate-spin" />}
            Créer la promotion
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
