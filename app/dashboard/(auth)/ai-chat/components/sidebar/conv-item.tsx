"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Plus,
  Minus,
  Ghost,
  MoreHorizontal,
  Pencil,
  Trash2,
  SaveIcon,
  CloudIcon,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { useAIChatV2Store } from "../../useAIChatV2Store";
import { getLLMIcon } from "../../llm-icons";
import { NameDialog } from "./name-dialog";
import { NewConversationDialog } from "./name-dialog";
import { MoveToDropdown } from "./move-to-dropdown";
import { usePermissions } from "@/hooks/use-permissions";

// ── Drag signal ──────────────────────────────────────────────────────────
// Module-level state holding the currently-dragging conv id. Needed because
// dataTransfer.getData is empty during `dragover` per the HTML5 spec — we
// must know the source id to decide whether to show a "reorder" drop line.
let draggingConvId: string | null = null;

// ── Hooks & utilities ────────────────────────────────────────────────────

/** Tiny hook to get a live countdown string for a single expiration timestamp. */
export function useConvCountdown(expiresAt?: number, expiredLabel = "Expired") {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!expiresAt) { setText(""); return; }
    const tick = () => {
      const diff = Math.max(0, expiresAt - Date.now());
      if (diff <= 0) { setText(expiredLabel); return; }
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setText(m > 0 ? `${m}m${s.toString().padStart(2, "0")}s` : `${s}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt, expiredLabel]);
  return text;
}

/** Animated SVG ring that fills based on remaining fraction. */
export function TimerRing({ fraction, size = 28, stroke = 2.5 }: { fraction: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(1, Math.max(0, fraction)));
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-violet-200/40 dark:text-violet-800/30" />
      <motion.circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke="url(#eph-grad)" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={circ}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      />
      <defs>
        <linearGradient id="eph-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#d946ef" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Tiny ring for the conv row badge. */
function MiniTimerRing({ fraction, size = 16 }: { fraction: number; size?: number }) {
  const stroke = 2;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(1, Math.max(0, fraction)));
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-violet-200/30 dark:text-violet-800/20" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#8b5cf6" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset} className="transition-all duration-1000 ease-linear" />
    </svg>
  );
}

// ── Ephemeral time popover ───────────────────────────────────────────────

const TIME_ADD = [
  { label: "+1m", sec: 60 },
  { label: "+5m", sec: 300 },
  { label: "+15m", sec: 900 },
  { label: "+1h", sec: 3600 },
];
const TIME_SUB = [
  { label: "-1m", sec: -60 },
  { label: "-5m", sec: -300 },
  { label: "-15m", sec: -900 },
  { label: "-30m", sec: -1800 },
];

function EphemeralTimePopover({ convId, expiresAt, countdown }: { convId: string; expiresAt: number; countdown: string }) {
  const { t } = useTranslation();
  const { adjustConversationExpiry, ephemeralDurationSec } = useAIChatV2Store();
  const [open, setOpen] = useState(false);
  const [flash, setFlash] = useState<"add" | "sub" | null>(null);

  const remaining = Math.max(0, expiresAt - Date.now());
  const total = ephemeralDurationSec > 0 ? ephemeralDurationSec * 1000 : remaining;
  const fraction = total > 0 ? remaining / total : 0;
  const remainM = Math.floor(remaining / 60000);
  const remainS = Math.floor((remaining % 60000) / 1000);

  const adjust = (sec: number) => {
    setFlash(sec > 0 ? "add" : "sub");
    adjustConversationExpiry(convId, sec);
    setTimeout(() => setFlash(null), 400);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          onClick={(e) => e.stopPropagation()}
          className="shrink-0 flex items-center gap-1 cursor-pointer group/badge"
          title={t("ai_chat.adjust_duration")}
        >
          <MiniTimerRing fraction={fraction} />
          <span className="text-[10px] font-mono font-semibold tabular-nums text-violet-500 group-hover/badge:text-violet-700 dark:group-hover/badge:text-violet-300 transition-colors">
            {countdown}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="center"
        sideOffset={8}
        className="w-52 p-0 rounded-2xl border-violet-200/50 dark:border-violet-800/40 shadow-2xl shadow-violet-500/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Animated header with ring */}
        <div className="relative bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 px-4 py-4 text-center overflow-hidden">
          {/* Animated glow orbs */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <motion.div animate={{ x: [0, 15, 0], y: [0, -10, 0], opacity: [0.3, 0.6, 0.3] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} className="absolute top-2 left-4 h-12 w-12 rounded-full bg-white/10 blur-xl" />
            <motion.div animate={{ x: [0, -10, 0], y: [0, 12, 0], opacity: [0.2, 0.5, 0.2] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }} className="absolute bottom-0 right-4 h-10 w-10 rounded-full bg-fuchsia-300/20 blur-xl" />
          </div>
          <div className="relative flex flex-col items-center gap-2">
            <div className="relative">
              <TimerRing fraction={fraction} size={56} stroke={3} />
              <div className="absolute inset-0 flex items-center justify-center">
                <Ghost className="h-5 w-5 text-white/90" />
              </div>
            </div>
            <motion.p
              key={countdown}
              initial={{ scale: 1.1, opacity: 0.7 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-lg font-bold text-white tabular-nums tracking-wide"
            >
              {remainM > 0 ? `${remainM}m ${remainS.toString().padStart(2, "0")}s` : `${remainS}s`}
            </motion.p>
            <p className="text-[10px] text-white/60 font-medium">{t("ai_chat.time_remaining")}</p>
          </div>
        </div>

        {/* Buttons */}
        <div className={cn(
          "p-3 space-y-2.5 transition-colors duration-300",
          flash === "add" && "bg-emerald-50/50 dark:bg-emerald-950/10",
          flash === "sub" && "bg-red-50/50 dark:bg-red-950/10",
        )}>
          <div className="grid grid-cols-4 gap-1.5">
            {TIME_ADD.map((a) => (
              <motion.button
                key={a.label}
                whileTap={{ scale: 0.9 }}
                onClick={() => adjust(a.sec)}
                className="flex flex-col items-center gap-0.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-800/30 px-1 py-2 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
              >
                <Plus className="h-3 w-3 text-emerald-500" />
                <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400">{a.label.slice(1)}</span>
              </motion.button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {TIME_SUB.map((a) => (
              <motion.button
                key={a.label}
                whileTap={{ scale: 0.9 }}
                onClick={() => adjust(a.sec)}
                className="flex flex-col items-center gap-0.5 rounded-xl bg-red-50/70 dark:bg-red-950/20 border border-red-200/40 dark:border-red-800/20 px-1 py-2 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
              >
                <Minus className="h-3 w-3 text-red-400" />
                <span className="text-[9px] font-bold text-red-500 dark:text-red-400">{a.label.slice(1)}</span>
              </motion.button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ── Conversation row ─────────────────────────────────────────────────────

export interface ConvItemProps {
  id: string;
  title: string;
  isActive: boolean;
  depth?: number;
  modelId?: string;
  expiresAt?: number;
  ephemeral?: boolean;
  cloudSharing?: boolean;
  onClick: () => void;
}

export function ConvItem({ id, title, isActive, depth = 0, modelId, expiresAt, ephemeral, cloudSharing, onClick }: ConvItemProps) {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const perms = can("ai-chat");
  const { updateConversation, deleteConversation, moveConversation, reorderConversation, getConversationFolder, folders } = useAIChatV2Store();
  const router = useRouter();
  const [renameDialog, setRenameDialog] = useState(false);
  const [keepDialog, setKeepDialog] = useState(false);
  // Drop-line indicator: 'top' = insert before this row, 'bottom' = insert after, null = no indicator.
  const [dropEdge, setDropEdge] = useState<"top" | "bottom" | null>(null);
  const paddingLeft =
    depth === 0 ? "px-3" : depth === 1 ? "pl-4 pr-2" : "pl-6 pr-2";
  const isEphemeral = ephemeral === true || expiresAt != null;
  const displayTitle = title === "@@ephemeral@@" ? t("ai_chat.ephemeral_conversation") : title;
  const maxChars = depth === 0 ? 20 : depth >= 2 ? 12 : 15;
  const countdown = useConvCountdown(expiresAt, t("ai_chat.expired"));

  const handleDelete = () => {
    deleteConversation(id);
    const API = process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain";
    fetch(`${API}/sessions/soft/${id}`, { method: "DELETE" })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
      })
      .catch((err: unknown) => {
        const code = Number((err as { code?: number })?.code);
        if (code === 401) {
          window.location.href = "/dashboard/login";
          return;
        }
        if (code === 403) toast.error(t("api_errors.access_denied"));
        else if (code === 429) toast.error(t("api_errors.rate_limited"));
        else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
        else toast.error(t("api_errors.session_delete_failed"));
      });
    router.push("/dashboard/ai-chat", { scroll: false });
  };

  const handleKeep = (name: string, folderId?: string, subFolderId?: string) => {
    updateConversation(id, { title: name, expiresAt: null, ephemeral: null });
    if (folderId) {
      moveConversation(id, folderId, subFolderId ?? null);
    }
    // Remove from ephemeral localStorage
    try {
      const stored: { id: string; expiresAt: number }[] = JSON.parse(localStorage.getItem("ephemeralSessions") || "[]");
      localStorage.setItem("ephemeralSessions", JSON.stringify(stored.filter((s) => s.id !== id)));
    } catch {}
    // Convert ephemeral to permanent on the backend
    const API = process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain";
    fetch(`${API}/sessions/${id}/save`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: name,
        ...(folderId ? { repo_id: Number(folderId) } : {}),
        ...(subFolderId ? { subfolder_id: Number(subFolderId) } : {}),
      }),
    })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
      })
      .catch((err: unknown) => {
        const code = Number((err as { code?: number })?.code);
        if (code === 401) {
          window.location.href = "/dashboard/login";
          return;
        }
        if (code === 403) toast.error(t("api_errors.access_denied"));
        else if (code === 429) toast.error(t("api_errors.rate_limited"));
        else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
        else toast.error(t("api_errors.session_save_failed"));
      });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.15 }}
      className="min-w-0 w-full"
    >
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("convId", id);
          e.dataTransfer.setData("convTitle", title);
          e.dataTransfer.effectAllowed = "move";
          draggingConvId = id;
        }}
        onDragEnd={() => {
          draggingConvId = null;
          setDropEdge(null);
        }}
        onDragOver={(e) => {
          const sourceId = draggingConvId;
          if (!sourceId || sourceId === id) return;
          // Same-container check — only show the drop line if reordering, not if moving
          // across containers (in which case the parent folder/root drop zone handles it).
          const srcLoc = getConversationFolder(sourceId);
          const tgtLoc = getConversationFolder(id);
          const srcKey = `${srcLoc?.folderId ?? ""}::${srcLoc?.subFolderId ?? ""}`;
          const tgtKey = `${tgtLoc?.folderId ?? ""}::${tgtLoc?.subFolderId ?? ""}`;
          if (srcKey !== tgtKey) return;
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = "move";
          const rect = e.currentTarget.getBoundingClientRect();
          const isTop = e.clientY - rect.top < rect.height / 2;
          setDropEdge(isTop ? "top" : "bottom");
        }}
        onDragLeave={(e) => {
          // Only clear when actually leaving the row, not when crossing onto a child element.
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropEdge(null);
        }}
        onDrop={(e) => {
          const sourceId = e.dataTransfer.getData("convId") || draggingConvId;
          draggingConvId = null;
          if (!sourceId || sourceId === id) { setDropEdge(null); return; }
          const srcLoc = getConversationFolder(sourceId);
          const tgtLoc = getConversationFolder(id);
          const srcKey = `${srcLoc?.folderId ?? ""}::${srcLoc?.subFolderId ?? ""}`;
          const tgtKey = `${tgtLoc?.folderId ?? ""}::${tgtLoc?.subFolderId ?? ""}`;
          if (srcKey !== tgtKey) { setDropEdge(null); return; }
          e.preventDefault();
          e.stopPropagation();
          const edge = dropEdge ?? (e.clientY - e.currentTarget.getBoundingClientRect().top < e.currentTarget.getBoundingClientRect().height / 2 ? "top" : "bottom");
          reorderConversation(sourceId, id, edge === "top" ? "before" : "after");
          setDropEdge(null);
        }}
        className={cn(
          "group relative flex w-full min-w-0 items-center gap-1.5 rounded-lg py-1.5 text-sm cursor-grab active:cursor-grabbing transition-all duration-150",
          paddingLeft,
          "hover:bg-primary/10",
          isActive && "bg-primary/15 font-medium text-primary",
          isEphemeral && "relative"
        )}
      >
        {/* Drop-line indicator (reorder within same container) */}
        {dropEdge === "top" && (
          <span aria-hidden className="pointer-events-none absolute inset-x-1 -top-px h-0.5 rounded-full bg-primary" />
        )}
        {dropEdge === "bottom" && (
          <span aria-hidden className="pointer-events-none absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-primary" />
        )}
        {/* Ephemeral shimmer border */}
        {isEphemeral && (
          <div className="absolute inset-0 overflow-hidden rounded-lg border border-violet-300/40 dark:border-violet-700/30 pointer-events-none">
            <motion.div
              animate={{ x: ["-100%", "200%"] }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear", repeatDelay: 2 }}
              className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-violet-400/10 to-transparent"
            />
          </div>
        )}

        {/* Icon */}
        {isEphemeral ? (
          <div className="relative shrink-0">
            <Ghost className="h-3.5 w-3.5 text-violet-500" />
            <motion.div animate={{ scale: [1, 1.8, 1], opacity: [0.5, 0, 0.5] }} transition={{ duration: 2, repeat: Infinity }} className="absolute inset-0 rounded-full bg-violet-400/30" />
          </div>
        ) : modelId ? (
          <span className="shrink-0 flex items-center opacity-80">
            {getLLMIcon(modelId, 12)}
          </span>
        ) : null}

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onClick}
              className="min-w-0 flex-1 truncate text-left"
            >
              {displayTitle.length > maxChars ? displayTitle.slice(0, maxChars) + "…" : displayTitle}
            </button>
          </TooltipTrigger>
          {displayTitle.length > maxChars && (
            <TooltipContent side="top" className="max-w-[200px] text-xs">
              {displayTitle}
            </TooltipContent>
          )}
        </Tooltip>
        {cloudSharing && <CloudIcon className="h-3 w-3 shrink-0 text-blue-400" />}

        {isEphemeral ? (
          <div className="flex shrink-0 items-center gap-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={(e) => { e.stopPropagation(); setKeepDialog(true); }}
                  className="shrink-0 rounded p-0.5 text-violet-500 hover:bg-violet-100 dark:hover:bg-violet-900/30 transition-colors"
                >
                  <SaveIcon className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">{t("ai_chat.keep_conversation")}</TooltipContent>
            </Tooltip>
            {countdown && expiresAt && (
              <EphemeralTimePopover convId={id} expiresAt={expiresAt} countdown={countdown} />
            )}
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-0.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="shrink-0 rounded p-0.5 text-primary/60 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer">
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                {perms.update && (
                  <DropdownMenuItem onClick={() => setRenameDialog(true)}>
                    <Pencil className="h-3.5 w-3.5 mr-2" />
                    {t("ai_chat.rename")}
                  </DropdownMenuItem>
                )}
                {perms.update && perms.delete && <DropdownMenuSeparator />}
                {perms.delete && (
                  <DropdownMenuItem onClick={handleDelete} className="text-destructive focus:text-destructive">
                    <Trash2 className="h-3.5 w-3.5 mr-2" />
                    {t("ai_chat.delete")}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <MoveToDropdown convId={id} />
          </div>
        )}
      </div>

      {/* Rename dialog */}
      <NameDialog
        open={renameDialog}
        onOpenChange={setRenameDialog}
        title={t("ai_chat.rename_conversation")}
        defaultValue={title}
        onSubmit={(name) => {
          updateConversation(id, { title: name });
          const API = process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain";
          fetch(`${API}/sessions/${id}/title?title=${encodeURIComponent(name)}`, { method: "PATCH" })
            .then((r) => {
              if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
            })
            .catch((err: unknown) => {
              const code = Number((err as { code?: number })?.code);
              if (code === 401) {
                window.location.href = "/dashboard/login";
                return;
              }
              if (code === 403) toast.error(t("api_errors.access_denied"));
              else if (code === 429) toast.error(t("api_errors.rate_limited"));
              else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
              else toast.error(t("api_errors.session_rename_failed"));
            });
        }}
      />

      {/* Keep ephemeral dialog */}
      {isEphemeral && (
        <NewConversationDialog
          open={keepDialog}
          onOpenChange={setKeepDialog}
          onSubmit={(name, folderId, subFolderId) => handleKeep(name, folderId, subFolderId)}
        />
      )}
    </motion.div>
  );
}
