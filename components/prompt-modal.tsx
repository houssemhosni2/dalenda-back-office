"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Loader2Icon, MessageSquareIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/**
 * Modal that asks the admin for a free-text reason / note, then calls back
 * with the trimmed string. Used for actions where the backend accepts an
 * optional `{reason}` body (reject post, ban user, archive idea, …).
 *
 * Pass `required: true` to block submit until the textarea is non-empty.
 */

export interface PromptModalProps {
  open: boolean;
  title: string;
  description?: string;
  /** Label displayed above the textarea. */
  inputLabel?: string;
  placeholder?: string;
  /** Force the user to provide a reason before submitting. */
  required?: boolean;
  /** Default value pre-filled in the textarea (e.g. when editing). */
  defaultValue?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Drives the icon + button color. */
  tone?: "rose" | "amber" | "violet";
  submitting?: boolean;
  onSubmit: (reason: string) => void | Promise<void>;
  onClose: () => void;
}

const TONE_CLASS: Record<
  NonNullable<PromptModalProps["tone"]>,
  { bg: string; text: string; btn: string }
> = {
  rose:   { bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400", btn: "bg-rose-500 hover:bg-rose-600" },
  amber:  { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400", btn: "bg-amber-500 hover:bg-amber-600" },
  violet: { bg: "bg-violet-500/10", text: "text-violet-600 dark:text-violet-400", btn: "bg-violet-500 hover:bg-violet-600" },
};

export function PromptModal({
  open,
  title,
  description,
  inputLabel = "Raison",
  placeholder = "Ex: spam, contenu hors-sujet, doublon…",
  required = false,
  defaultValue = "",
  confirmLabel = "Envoyer",
  cancelLabel = "Annuler",
  tone = "violet",
  submitting = false,
  onSubmit,
  onClose,
}: PromptModalProps) {
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState<string | null>(null);

  // Reset value + clear error when the modal re-opens (typical pattern when
  // the parent re-uses the same modal instance for different actions).
  useEffect(() => {
    if (open) {
      setValue(defaultValue);
      setError(null);
    }
  }, [open, defaultValue]);

  // Lock scroll + Escape to close + Cmd/Ctrl+Enter to submit.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !submitting) {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, submitting, value]);

  if (!open) return null;

  const accent = TONE_CLASS[tone];

  function handleSubmit() {
    const trimmed = value.trim();
    if (required && !trimmed) {
      setError("Une raison est requise pour cette action.");
      return;
    }
    onSubmit(trimmed);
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
        className="w-full max-w-md rounded-2xl border bg-background p-6 shadow-2xl"
      >
        <div className="flex items-start gap-4">
          <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", accent.bg, accent.text)}>
            <MessageSquareIcon className="h-5 w-5" />
          </div>
          <div className="flex-1 space-y-1.5">
            <h3 className="font-bold tracking-tight">{title}</h3>
            {description && <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>}
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          <Label className="flex items-center gap-1">
            {inputLabel}
            {required && <span className="text-rose-500">*</span>}
          </Label>
          <Textarea
            autoFocus
            value={value}
            onChange={(e) => { setValue(e.target.value); if (error) setError(null); }}
            placeholder={placeholder}
            rows={3}
            className={cn(error && "border-rose-500 ring-2 ring-rose-500/20 focus-visible:ring-rose-500/30")}
          />
          {error && <p className="text-xs text-rose-500">{error}</p>}
          <p className="text-[10px] text-muted-foreground">
            <kbd className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">⌘</kbd>+<kbd className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">↵</kbd> pour envoyer
          </p>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            {cancelLabel}
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting}
            className={cn("text-white gap-2", accent.btn)}
          >
            {submitting && <Loader2Icon className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
