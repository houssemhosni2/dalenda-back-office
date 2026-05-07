"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion } from "motion/react";
import { AlertTriangle, Info, Shield, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type {
  PermissionRequest,
  RiskLevel,
} from "@/hooks/use-agent-realtime";

// ─── Risk visuals ───────────────────────────────────────────────────

const RISK_STYLES: Record<RiskLevel, { badge: string; ring: string; Icon: typeof Shield }> = {
  HIGH: {
    badge:
      "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900",
    ring: "ring-red-200/60 dark:ring-red-900/60",
    Icon: AlertTriangle,
  },
  MEDIUM: {
    badge:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900",
    ring: "ring-amber-200/60 dark:ring-amber-900/60",
    Icon: Shield,
  },
  LOW: {
    badge:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900",
    ring: "ring-blue-200/60 dark:ring-blue-900/60",
    Icon: Info,
  },
};

// ─── Component ──────────────────────────────────────────────────────

export interface PermissionModalProps {
  permission: PermissionRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAllow: (agentId: string, commandId: string) => Promise<boolean>;
  onDeny: (agentId: string, commandId: string) => Promise<boolean>;
}

export function PermissionModal({
  permission,
  open,
  onOpenChange,
  onAllow,
  onDeny,
}: PermissionModalProps) {
  const { t } = useTranslation();
  const [pending, setPending] = useState<"allow" | "deny" | null>(null);

  if (!permission) return null;

  const risk = RISK_STYLES[permission.risk_level] ?? RISK_STYLES.LOW;
  const { Icon } = risk;

  const handle = async (kind: "allow" | "deny") => {
    if (pending) return;
    setPending(kind);
    const fn = kind === "allow" ? onAllow : onDeny;
    const ok = await fn(permission.agent_id, permission.command_id);
    setPending(null);
    if (ok) onOpenChange(false);
  };

  const riskLabel = t(
    `ai_chat.permission_risk_${permission.risk_level.toLowerCase()}`,
    permission.risk_level
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (pending) return;
        onOpenChange(v);
      }}
    >
      <DialogContent className="w-[95vw] max-w-[460px] p-0 overflow-hidden gap-0">
        <DialogHeader className="px-6 pt-6 pb-4">
          <div className="flex items-start gap-3">
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.18 }}
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ring-4",
                risk.badge,
                risk.ring
              )}
            >
              <Icon className="h-5 w-5" />
            </motion.div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                    risk.badge
                  )}
                >
                  {riskLabel}
                </span>
              </div>
              <DialogTitle className="mt-2 text-base font-semibold leading-snug">
                {t(
                  "ai_chat.permission_title",
                  "L'agent demande l'autorisation d'exécuter"
                ).replace(/\s*:\s*$/, "")}
              </DialogTitle>
              <DialogDescription className="sr-only">
                {t(
                  "ai_chat.permission_title",
                  "L'agent demande l'autorisation d'exécuter"
                ).replace(/\s*:\s*$/, "")}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {permission.risk_level === "HIGH" && (
          <div className="mx-6 mb-4 rounded-md border border-red-200 bg-red-50/50 px-3 py-2 text-[11px] text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {t(
              "ai_chat.permission_high_warning",
              "Action à risque élevé. Vérifiez avant d'autoriser."
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t bg-muted/30 px-6 py-3">
          <Button
            variant="outline"
            size="sm"
            disabled={pending !== null}
            onClick={() => handle("deny")}
            className="min-w-[92px]"
          >
            {pending === "deny" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              t("ai_chat.permission_deny", "Refuser")
            )}
          </Button>
          <Button
            size="sm"
            disabled={pending !== null}
            onClick={() => handle("allow")}
            className={cn(
              "min-w-[92px] font-semibold",
              permission.risk_level === "HIGH" &&
                "bg-red-600 hover:bg-red-700 text-white"
            )}
          >
            {pending === "allow" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              t("ai_chat.permission_allow", "Autoriser")
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Queue wrapper ──────────────────────────────────────────────────
// Shows the first pending permission; once answered or dismissed, the next
// one slides in automatically. Useful to plug directly after useAgentRealtime.

export function PermissionModalQueue({
  pendingPermissions,
  onAllow,
  onDeny,
  onDismiss,
}: {
  pendingPermissions: PermissionRequest[];
  onAllow: (agentId: string, commandId: string) => Promise<boolean>;
  onDeny: (agentId: string, commandId: string) => Promise<boolean>;
  onDismiss: (commandId: string) => void;
}) {
  const current = pendingPermissions[0] ?? null;

  return (
    <PermissionModal
      permission={current}
      open={current != null}
      onOpenChange={(open) => {
        if (!open && current) onDismiss(current.command_id);
      }}
      onAllow={onAllow}
      onDeny={onDeny}
    />
  );
}
