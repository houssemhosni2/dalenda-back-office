"use client";

import { motion } from "motion/react";
import { AlertTriangleIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useEffect } from "react";

/**
 * Branded confirmation modal — replaces native `window.confirm()` everywhere
 * we need user confirmation. Two tones cover all current admin flows:
 *
 *  - "rose"  : irreversible destructive (hard delete, AAA ban)
 *  - "amber" : reversible action with side-effects (archive, community ban)
 *
 * Self-contained: no Radix primitive needed, escape closes, click-outside
 * closes (unless `confirming` is true), body scroll locked while open.
 */

export interface ConfirmModalProps {
  open: boolean;
  /** Optional title override. Defaults to a sensible label per tone. */
  title?: string;
  /** Body content — accepts JSX so callers can highlight names / prices etc. */
  body: React.ReactNode;
  tone?: "rose" | "amber";
  confirmLabel?: string;
  cancelLabel?: string;
  /** Show a spinner + disable both buttons while the parent is submitting. */
  confirming?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export function ConfirmModal({
  open,
  title,
  body,
  tone = "rose",
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  confirming = false,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  // Lock body scroll + handle Escape while the modal is mounted.
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !confirming) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, confirming, onClose]);

  if (!open) return null;

  const accent =
    tone === "rose"
      ? { bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400", btn: "bg-rose-500 hover:bg-rose-600" }
      : { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400", btn: "bg-amber-500 hover:bg-amber-600" };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !confirming && onClose()}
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
        aria-labelledby="confirm-modal-title"
        className="w-full max-w-md rounded-2xl border bg-background p-6 shadow-2xl"
      >
        <div className="flex items-start gap-4">
          <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", accent.bg, accent.text)}>
            <AlertTriangleIcon className="h-5 w-5" />
          </div>
          <div className="flex-1 space-y-1.5">
            <h3 id="confirm-modal-title" className="font-bold tracking-tight">
              {title ?? (tone === "rose" ? "Confirmer la suppression ?" : "Confirmer l'action ?")}
            </h3>
            <div className="text-sm text-muted-foreground leading-relaxed">{body}</div>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={confirming}>
            {cancelLabel}
          </Button>
          <Button
            onClick={onConfirm}
            disabled={confirming}
            className={cn("text-white gap-2", accent.btn)}
          >
            {confirming && <Loader2Icon className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
