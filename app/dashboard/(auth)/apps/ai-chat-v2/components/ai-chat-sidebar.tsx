"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Minus,
  Search,
  Folder,
  FolderOpen,
  ChevronRight,
  Pencil,
  Trash2,
  FolderPlus,
  Download,
  Zap,
  FilePlus,
  MoreHorizontal,
  Settings2,
  Menu,
  X,
  House,
  Check,
  Ghost,
  Timer,
  Flame,
  ShieldOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  useAIChatV2Store,
  type Folder as FolderType,
  type SubFolder,
} from "../useAIChatV2Store";
import { FolderPromptModal } from "./folder-prompt-modal";
import { ExportModal } from "./export-modal";
import { getLLMIcon } from "../llm-icons";

// ── Reusable name dialog ──────────────────────────────────────────────────

interface NameDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  defaultValue?: string;
  placeholder?: string;
  onSubmit: (name: string) => void;
}

function NameDialog({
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
      onSubmit(value.trim());
      onOpenChange(false);
    }
  };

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

// ── "Déplacer vers" dropdown ──────────────────────────────────────────────
// Reused by both the arrow button and potentially future contexts

function MoveToDropdown({ convId }: { convId: string }) {
  const { t } = useTranslation();
  const { folders, moveConversation } = useAIChatV2Store();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0 ml-1",
            "rounded p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted/60"
          )}
          onClick={(e) => e.stopPropagation()}
          title={t("ai_chat.move_to")}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent side="right" align="start" className="w-52 py-1">
        <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-3 py-1.5">
          {t("ai_chat.move_to")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {/* Root */}
        <DropdownMenuItem
          className="gap-2"
          onClick={() => moveConversation(convId, null, null)}
        >
          <House className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          {t("ai_chat.root")}
        </DropdownMenuItem>

        {/* Folders + their subfolders */}
        {folders.map((folder) => (
          <React.Fragment key={folder.id}>
            <DropdownMenuItem
              className="gap-2"
              onClick={() => moveConversation(convId, folder.id, null)}
            >
              <Folder className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="truncate">{folder.name}</span>
            </DropdownMenuItem>

            {folder.subFolders.map((sf) => (
              <DropdownMenuItem
                key={sf.id}
                className="gap-2 pl-7"
                onClick={() => moveConversation(convId, folder.id, sf.id)}
              >
                <Folder className="h-3 w-3 text-muted-foreground shrink-0" />
                <span className="truncate text-muted-foreground">{sf.name}</span>
              </DropdownMenuItem>
            ))}
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ── Conversation row ──────────────────────────────────────────────────────

interface ConvItemProps {
  id: string;
  title: string;
  isActive: boolean;
  depth?: number;
  modelId?: string;
  expiresAt?: number;
  onClick: () => void;
}

/** Tiny hook to get a live countdown string for a single expiration timestamp. */
function useConvCountdown(expiresAt?: number, expiredLabel = "Expired") {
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
function TimerRing({ fraction, size = 28, stroke = 2.5 }: { fraction: number; size?: number; stroke?: number }) {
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

/** Time adjustment options for the ephemeral popover */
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

function ConvItem({ id, title, isActive, depth = 0, modelId, expiresAt, onClick }: ConvItemProps) {
  const { t } = useTranslation();
  const paddingLeft =
    depth === 0 ? "px-3" : depth === 1 ? "pl-4 pr-1" : "pl-6 pr-1";
  const isEphemeral = expiresAt != null;
  const countdown = useConvCountdown(expiresAt, t("ai_chat.expired"));

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.15 }}
    >
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("convId", id);
          e.dataTransfer.setData("convTitle", title);
          e.dataTransfer.effectAllowed = "move";
        }}
        className={cn(
          "group flex w-full items-center gap-1.5 rounded-lg py-1.5 text-sm cursor-grab active:cursor-grabbing transition-all duration-150",
          paddingLeft,
          "hover:bg-muted/70",
          isActive && "bg-muted font-medium text-foreground",
          isEphemeral && "relative overflow-hidden"
        )}
      >
        {/* Ephemeral shimmer border */}
        {isEphemeral && (
          <div className="absolute inset-0 rounded-lg border border-violet-300/40 dark:border-violet-700/30 pointer-events-none">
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

        <button onClick={onClick} className="flex-1 truncate min-w-0 text-left">
          {title}
        </button>

        {/* Ephemeral countdown badge — clickable to adjust time */}
        {isEphemeral && countdown && expiresAt && (
          <EphemeralTimePopover convId={id} expiresAt={expiresAt} countdown={countdown} />
        )}

        {/* → arrow opens "Déplacer vers" dropdown */}
        {!isEphemeral && <MoveToDropdown convId={id} />}
      </div>
    </motion.div>
  );
}

// ── Sub-folder row ────────────────────────────────────────────────────────

interface SubFolderItemProps {
  subfolder: SubFolder;
  parentId: string;
}

function SubFolderItem({ subfolder, parentId }: SubFolderItemProps) {
  const { t } = useTranslation();
  const {
    toggleSubFolder,
    renameSubFolder,
    deleteSubFolder,
    addConversation,
    moveConversation,
    activeConversationId,
    setActiveConversation,
  } = useAIChatV2Store();
  const router = useRouter();
  const [renameDialog, setRenameDialog] = useState(false);
  const [dragDepth, setDragDepth]       = useState(0);

  const isDragOver = dragDepth > 0;

  return (
    <div>
      {/* Header */}
      <div
        className={cn(
          "group flex items-center gap-0.5 rounded-lg pl-4 pr-1 py-1.5 transition-colors",
          isDragOver
            ? "bg-primary/8 border border-primary/30 border-dashed"
            : "hover:bg-muted/60"
        )}
        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }}
        onDragEnter={() => setDragDepth((d) => d + 1)}
        onDragLeave={() => setDragDepth((d) => Math.max(0, d - 1))}
        onDrop={(e) => {
          e.preventDefault();
          const convId = e.dataTransfer.getData("convId");
          if (convId) moveConversation(convId, parentId, subfolder.id);
          setDragDepth(0);
        }}
      >
        <button
          className="flex flex-1 items-center gap-1.5 min-w-0"
          onClick={() => toggleSubFolder(parentId, subfolder.id)}
        >
          <motion.span
            animate={{ rotate: subfolder.isOpen ? 90 : 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="shrink-0"
          >
            <ChevronRight className="h-3 w-3 text-muted-foreground" />
          </motion.span>
          {subfolder.isOpen ? (
            <FolderOpen className="h-3.5 w-3.5 text-primary shrink-0" />
          ) : (
            <Folder className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          )}
          <span className="truncate text-sm flex-1 text-left">
            {subfolder.name}
          </span>
          <span className="text-[11px] text-muted-foreground mr-1 shrink-0">
            {subfolder.conversations.length}
          </span>
        </button>

        <div className="flex items-center gap-0.5 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5"
            onClick={() => {
              if (!subfolder.isOpen) toggleSubFolder(parentId, subfolder.id);
              const id = addConversation(t("ai_chat.new_conversation"), parentId, subfolder.id);
              setActiveConversation(id);
              router.push(`/dashboard/apps/ai-chat-v2/${id}`);
            }}
          >
            <Plus className="h-3 w-3" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-5 w-5">
                <MoreHorizontal className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem
                onClick={() => {
                  if (!subfolder.isOpen) toggleSubFolder(parentId, subfolder.id);
                  const id = addConversation(t("ai_chat.new_conversation"), parentId, subfolder.id);
                  setActiveConversation(id);
                  router.push(`/dashboard/apps/ai-chat-v2/${id}`);
                }}
              >
                <FilePlus className="h-3.5 w-3.5 mr-2" />
                {t("ai_chat.add_conv")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setRenameDialog(true)}>
                <Pencil className="h-3.5 w-3.5 mr-2" />
                {t("ai_chat.rename")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => deleteSubFolder(parentId, subfolder.id)}
              >
                <Trash2 className="h-3.5 w-3.5 mr-2" />
                {t("ai_chat.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Children */}
      <AnimatePresence initial={false}>
        {subfolder.isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="ml-7 pl-2 space-y-0.5 border-l border-border/40">
              {subfolder.conversations.map((conv) => (
                <ConvItem
                  key={conv.id}
                  id={conv.id}
                  title={conv.title}
                  depth={2}
                  modelId={conv.modelId}
                  expiresAt={conv.expiresAt}
                  isActive={activeConversationId === conv.id}
                  onClick={() => {
                    setActiveConversation(conv.id);
                    router.push(`/dashboard/apps/ai-chat-v2/${conv.id}`);
                  }}
                />
              ))}
              {subfolder.conversations.length === 0 && (
                <p className="pl-3 py-1 text-xs text-muted-foreground italic">
                  {isDragOver ? t("ai_chat.drop_here") : t("ai_chat.empty")}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <NameDialog
        open={renameDialog}
        onOpenChange={setRenameDialog}
        title={t("ai_chat.rename_subfolder")}
        defaultValue={subfolder.name}
        placeholder={t("ai_chat.subfolder_name")}
        onSubmit={(name) => renameSubFolder(parentId, subfolder.id, name)}
      />
    </div>
  );
}

// ── Folder row ────────────────────────────────────────────────────────────

interface FolderItemProps {
  folder: FolderType;
}

function FolderItem({ folder }: FolderItemProps) {
  const { t } = useTranslation();
  const {
    toggleFolder,
    renameFolder,
    deleteFolder,
    createSubFolder,
    addConversation,
    moveConversation,
    activeConversationId,
    setActiveConversation,
  } = useAIChatV2Store();
  const router = useRouter();

  const [promptModal,           setPromptModal]           = useState(false);
  const [renameDialog,          setRenameDialog]          = useState(false);
  const [newSubFolderDialog,    setNewSubFolderDialog]    = useState(false);
  const [dragDepth,             setDragDepth]             = useState(0);
  const [creatingSubFolder,     setCreatingSubFolder]     = useState(false);
  const [newSubFolderName,      setNewSubFolderName]      = useState("");

  const startCreateSubFolder = () => {
    if (!folder.isOpen) toggleFolder(folder.id);
    setCreatingSubFolder(true);
    setNewSubFolderName("");
  };

  const confirmCreateSubFolder = () => {
    if (newSubFolderName.trim()) {
      createSubFolder(folder.id, newSubFolderName.trim());
    }
    setCreatingSubFolder(false);
    setNewSubFolderName("");
  };

  const cancelCreateSubFolder = () => {
    setCreatingSubFolder(false);
    setNewSubFolderName("");
  };

  const isDragOver = dragDepth > 0;

  const totalCount =
    folder.conversations.length +
    folder.subFolders.reduce((acc, sf) => acc + sf.conversations.length, 0);

  return (
    <div>
      {/* Folder header */}
      <div
        className={cn(
          "group flex items-center gap-0.5 rounded-lg px-2 py-1.5 transition-colors",
          isDragOver
            ? "bg-primary/8 border border-primary/30 border-dashed"
            : "hover:bg-muted/60"
        )}
        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }}
        onDragEnter={() => setDragDepth((d) => d + 1)}
        onDragLeave={() => setDragDepth((d) => Math.max(0, d - 1))}
        onDrop={(e) => {
          e.preventDefault();
          const convId = e.dataTransfer.getData("convId");
          if (convId) moveConversation(convId, folder.id, null);
          setDragDepth(0);
        }}
      >
        <button
          className="flex flex-1 items-center gap-2 min-w-0"
          onClick={() => toggleFolder(folder.id)}
        >
          <motion.span
            animate={{ rotate: folder.isOpen ? 90 : 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="shrink-0"
          >
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          </motion.span>
          {folder.isOpen ? (
            <FolderOpen className="h-4 w-4 text-primary shrink-0" />
          ) : (
            <Folder className="h-4 w-4 text-primary shrink-0" />
          )}
          <span className="truncate text-sm font-medium flex-1 text-left">
            {folder.name}
          </span>
          <span className="text-xs text-muted-foreground mr-1 shrink-0">
            {totalCount}
          </span>
        </button>

        {/* [+] and [⚙] buttons */}
        <div className="flex items-center gap-0.5 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={(e) => {
              e.stopPropagation();
              if (!folder.isOpen) toggleFolder(folder.id);
              const id = addConversation(t("ai_chat.new_conversation"), folder.id);
              setActiveConversation(id);
              router.push(`/dashboard/apps/ai-chat-v2/${id}`);
            }}
          >
            <Plus className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={(e) => {
              e.stopPropagation();
              setPromptModal(true);
            }}
          >
            <Settings2 className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Folder children (animated) */}
      <AnimatePresence initial={false}>
        {folder.isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="ml-5 pl-2 space-y-0.5 border-l border-border/40">
              {folder.subFolders.map((sf) => (
                <SubFolderItem key={sf.id} subfolder={sf} parentId={folder.id} />
              ))}
              {folder.conversations.map((conv) => (
                <ConvItem
                  key={conv.id}
                  id={conv.id}
                  title={conv.title}
                  depth={1}
                  modelId={conv.modelId}
                  expiresAt={conv.expiresAt}
                  isActive={activeConversationId === conv.id}
                  onClick={() => {
                    setActiveConversation(conv.id);
                    router.push(`/dashboard/apps/ai-chat-v2/${conv.id}`);
                  }}
                />
              ))}
              {folder.conversations.length === 0 && folder.subFolders.length === 0 && !creatingSubFolder && (
                <p className="pl-3 py-1 text-xs text-muted-foreground italic">
                  {isDragOver ? t("ai_chat.drop_here") : t("ai_chat.empty_folder")}
                </p>
              )}

              {/* ── Inline sub-folder creation ── */}
              {creatingSubFolder ? (
                <div className="flex items-center gap-1 px-1 py-1">
                  <Input
                    value={newSubFolderName}
                    onChange={(e) => setNewSubFolderName(e.target.value)}
                    placeholder={t("ai_chat.subfolder_name")}
                    autoFocus
                    className="h-7 text-xs flex-1 min-w-0"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") confirmCreateSubFolder();
                      if (e.key === "Escape") cancelCreateSubFolder();
                    }}
                  />
                  <Button
                    size="icon"
                    className="h-7 w-7 shrink-0 rounded-md"
                    onClick={confirmCreateSubFolder}
                    disabled={!newSubFolderName.trim()}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground"
                    onClick={cancelCreateSubFolder}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <button
                  onClick={startCreateSubFolder}
                  className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                >
                  <FolderPlus className="h-3 w-3 shrink-0" />
                  {t("ai_chat.subfolder")}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Prompt modal */}
      <FolderPromptModal
        open={promptModal}
        onOpenChange={setPromptModal}
        folderId={folder.id}
        folderName={folder.name}
        onRename={() => setRenameDialog(true)}
        onDelete={() => deleteFolder(folder.id)}
        onAddSubFolder={() => setNewSubFolderDialog(true)}
        onAddConversation={() => {
          if (!folder.isOpen) toggleFolder(folder.id);
          const id = addConversation(t("ai_chat.new_conversation"), folder.id);
          setActiveConversation(id);
          router.push(`/dashboard/apps/ai-chat-v2/${id}`);
        }}
      />

      <NameDialog
        open={renameDialog}
        onOpenChange={setRenameDialog}
        title={t("ai_chat.rename_folder")}
        defaultValue={folder.name}
        placeholder={t("ai_chat.folder_name")}
        onSubmit={(name) => renameFolder(folder.id, name)}
      />

      <NameDialog
        open={newSubFolderDialog}
        onOpenChange={setNewSubFolderDialog}
        title={t("ai_chat.new_subfolder")}
        placeholder={t("ai_chat.subfolder_name")}
        onSubmit={(name) => {
          if (!folder.isOpen) toggleFolder(folder.id);
          createSubFolder(folder.id, name);
        }}
      />
    </div>
  );
}

// ── Search filtering helpers ──────────────────────────────────────────────

/**
 * Returns a filtered + auto-expanded version of a folder for a search query,
 * or null if nothing in the folder matches.
 *
 * Rules:
 *  - Folder name matches → return entire folder (all content) expanded.
 *  - Subfolder name matches → return that subfolder (all its convs) expanded.
 *  - Conversation title matches → return only that conversation.
 */
function applySearchToFolder(folder: FolderType, q: string): FolderType | null {
  // Folder name itself matches → show everything inside, expanded
  if (folder.name.toLowerCase().includes(q)) {
    return { ...folder, isOpen: true };
  }

  // Filter subfolders
  const matchedSubFolders = folder.subFolders
    .map((sf): SubFolder | null => {
      // Sub-folder name matches → show all its conversations, expanded
      if (sf.name.toLowerCase().includes(q)) return { ...sf, isOpen: true };
      // Filter individual conversations inside the sub-folder
      const matchedConvs = sf.conversations.filter((c) =>
        c.title.toLowerCase().includes(q)
      );
      if (matchedConvs.length > 0) return { ...sf, isOpen: true, conversations: matchedConvs };
      return null;
    })
    .filter((sf): sf is SubFolder => sf !== null);

  // Filter direct conversations
  const matchedConvs = folder.conversations.filter((c) =>
    c.title.toLowerCase().includes(q)
  );

  if (matchedConvs.length > 0 || matchedSubFolders.length > 0) {
    return {
      ...folder,
      isOpen: true,
      conversations: matchedConvs,
      subFolders: matchedSubFolders,
    };
  }

  return null;
}

// ── Ephemeral duration picker (H / M / S) ────────────────────────────────

/** Quick duration presets for the picker */
const DURATION_PRESETS = [
  { label: "5m", sec: 300 },
  { label: "15m", sec: 900 },
  { label: "30m", sec: 1800 },
  { label: "1h", sec: 3600 },
  { label: "2h", sec: 7200 },
];

export function EphemeralDurationPicker({
  totalSec,
  onChange,
  locked,
}: {
  totalSec: number;
  onChange: (sec: number) => void;
  locked: boolean;
}) {
  const { t } = useTranslation();
  const isSession = totalSec === 0;
  const [customMode, setCustomMode] = useState(!isSession && !DURATION_PRESETS.some((p) => p.sec === totalSec));

  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  const update = (nh: number, nm: number, ns: number) => {
    onChange(Math.max(0, nh * 3600 + nm * 60 + ns));
  };

  return (
    <div className="space-y-2.5">
      {/* Mode tabs: Session / Timer */}
      <div className="flex rounded-lg bg-white/40 dark:bg-black/20 p-0.5">
        <button
          onClick={() => { if (!locked) { onChange(0); setCustomMode(false); } }}
          disabled={locked}
          className={cn(
            "flex-1 flex items-center justify-center gap-1 rounded-md py-1.5 text-[10px] font-semibold transition-all",
            isSession
              ? "bg-white dark:bg-violet-900/60 text-violet-700 dark:text-violet-200 shadow-sm"
              : locked ? "text-violet-300 dark:text-violet-600 cursor-not-allowed" : "text-violet-500 hover:text-violet-700"
          )}
        >
          <ShieldOff className="h-3 w-3" />
          {t("ai_chat.session")}
        </button>
        <button
          onClick={() => { if (!locked && isSession) onChange(300); }}
          disabled={locked}
          className={cn(
            "flex-1 flex items-center justify-center gap-1 rounded-md py-1.5 text-[10px] font-semibold transition-all",
            !isSession
              ? "bg-white dark:bg-violet-900/60 text-violet-700 dark:text-violet-200 shadow-sm"
              : locked ? "text-violet-300 dark:text-violet-600 cursor-not-allowed" : "text-violet-500 hover:text-violet-700"
          )}
        >
          <Timer className="h-3 w-3" />
          {t("ai_chat.timer")}
        </button>
      </div>

      {/* Timer presets or custom input */}
      <AnimatePresence mode="wait">
        {!isSession && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            {!customMode ? (
              <div className="space-y-1.5">
                <div className="grid grid-cols-5 gap-1">
                  {DURATION_PRESETS.map((p) => (
                    <motion.button
                      key={p.label}
                      whileTap={locked ? {} : { scale: 0.92 }}
                      disabled={locked}
                      onClick={() => onChange(p.sec)}
                      className={cn(
                        "rounded-lg py-1.5 text-[10px] font-bold transition-all",
                        totalSec === p.sec
                          ? "bg-gradient-to-b from-violet-500 to-fuchsia-500 text-white shadow-md shadow-violet-500/25"
                          : locked
                            ? "bg-white/20 text-violet-300 cursor-not-allowed"
                            : "bg-white/60 dark:bg-white/5 text-violet-600 dark:text-violet-300 hover:bg-white dark:hover:bg-white/10"
                      )}
                    >
                      {p.label}
                    </motion.button>
                  ))}
                </div>
                {!locked && (
                  <button
                    onClick={() => setCustomMode(true)}
                    className="w-full text-center text-[9px] text-violet-400 hover:text-violet-600 font-medium py-0.5 transition-colors"
                  >
                    {t("ai_chat.customize_duration")}
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-center gap-1">
                  {[
                    { val: h, max: 23, label: "h", set: (v: number) => update(v, m, s) },
                    { val: m, max: 59, label: "m", set: (v: number) => update(h, v, s) },
                    { val: s, max: 59, label: "s", set: (v: number) => update(h, m, v) },
                  ].map((field, i) => (
                    <React.Fragment key={field.label}>
                      {i > 0 && <span className="text-violet-400 font-bold text-xs">:</span>}
                      <div className="flex flex-col items-center gap-0.5">
                        <input
                          type="number" min={0} max={field.max}
                          value={field.val} disabled={locked}
                          onChange={(e) => field.set(Math.min(field.max, Math.max(0, parseInt(e.target.value) || 0)))}
                          className={cn(
                            "w-11 h-8 rounded-lg text-center text-xs font-bold tabular-nums border-0 transition-all",
                            locked
                              ? "bg-white/20 text-violet-300 cursor-not-allowed"
                              : "bg-white/70 dark:bg-black/30 text-violet-700 dark:text-violet-200 focus:outline-none focus:ring-2 focus:ring-violet-400/50"
                          )}
                        />
                        <span className="text-[8px] text-violet-400 font-medium uppercase">{field.label}</span>
                      </div>
                    </React.Fragment>
                  ))}
                </div>
                {!locked && (
                  <button
                    onClick={() => setCustomMode(false)}
                    className="w-full text-center text-[9px] text-violet-400 hover:text-violet-600 font-medium py-0.5 transition-colors"
                  >
                    {t("ai_chat.quick_presets")}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main sidebar content ──────────────────────────────────────────────────

function SidebarContent() {
  const { t } = useTranslation();
  const {
    standaloneConversations,
    folders,
    ephemeralDurationSec,
    ephemeralDurationLocked,
    ephemeralSidebarVisible,
    setEphemeralMode,
    setEphemeralDuration,
    createFolder,
    addConversation,
    moveConversation,
    activeConversationId,
    setActiveConversation,
    startEphemeralChat,
    purgeExpiredConversations,
  } = useAIChatV2Store();

  const router = useRouter();
  const params = useParams<{ id: string }>();

  // Auto-purge expired ephemeral conversations every 5s
  useEffect(() => {
    const id = setInterval(purgeExpiredConversations, 5000);
    return () => clearInterval(id);
  }, [purgeExpiredConversations]);

  const [searchQuery,     setSearchQuery]     = useState("");
  const [newFolderDialog, setNewFolderDialog] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [rootDragDepth,   setRootDragDepth]   = useState(0);

  const isRootDragOver = rootDragDepth > 0;

  /* ── Filter logic ─────────────────────────────────────────────────── */
  const q = searchQuery.toLowerCase();

  const filteredStandalone = q
    ? standaloneConversations.filter((c) => c.title.toLowerCase().includes(q))
    : standaloneConversations;

  const filteredFolders: FolderType[] = q
    ? folders.flatMap((f) => {
        const result = applySearchToFolder(f, q);
        return result ? [result] : [];
      })
    : folders;

  const noResults =
    q && filteredStandalone.length === 0 && filteredFolders.length === 0;

  /* ── Handlers ─────────────────────────────────────────────────────── */
  const handleNewConversation = () => {
    if (ephemeralSidebarVisible) {
      const id = startEphemeralChat();
      router.push(`/dashboard/apps/ai-chat-v2/${id}`);
    } else {
      const id = addConversation(t("ai_chat.new_conversation"));
      setActiveConversation(id);
      router.push(`/dashboard/apps/ai-chat-v2/${id}`);
    }
  };

  const handleEnterEphemeral = () => {
    setEphemeralMode(true);
    const id = startEphemeralChat();
    router.push(`/dashboard/apps/ai-chat-v2/${id}`);
  };

  const handleExitEphemeral = () => {
    setEphemeralMode(false);
  };

  /* ── Render ───────────────────────────────────────────────────────── */
  return (
    <div className="flex h-full w-72 flex-col border-e bg-background overflow-hidden">
      {/* ── Top: New conv + Ephemeral toggle ────────────────────────── */}
      <div className="flex shrink-0 flex-col gap-1.5 p-3 pb-2 max-h-[45%] overflow-y-auto">
        {!ephemeralSidebarVisible ? (
          <>
            <Button
              onClick={handleNewConversation}
              className="w-full justify-center gap-2 font-medium shadow-sm"
            >
              <Plus className="h-4 w-4" />
              {t("ai_chat.new_conversation")}
            </Button>

            <button
              onClick={handleEnterEphemeral}
              className="group/eph relative flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium text-violet-600 dark:text-violet-400 hover:text-white transition-all duration-300 overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-fuchsia-500 opacity-0 group-hover/eph:opacity-100 transition-opacity duration-300 rounded-xl" />
              <Ghost className="relative h-3.5 w-3.5" />
              <span className="relative">{t("ai_chat.ephemeral_mode")}</span>
            </button>
          </>
        ) : (
          /* ── Ephemeral immersive panel — redesigned ──────────── */
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative rounded-2xl overflow-hidden"
          >
            {/* Background gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600" />
            {/* Animated orbs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <motion.div
                animate={{ x: [0, 20, 0], y: [0, -15, 0], scale: [1, 1.2, 1] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-4 -left-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"
              />
              <motion.div
                animate={{ x: [0, -15, 0], y: [0, 20, 0], scale: [1, 1.3, 1] }}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 2 }}
                className="absolute -bottom-6 -right-6 h-28 w-28 rounded-full bg-fuchsia-400/15 blur-2xl"
              />
              <motion.div
                animate={{ opacity: [0.05, 0.15, 0.05] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-16 w-16 rounded-full bg-white/10 blur-xl"
              />
            </div>

            <div className="relative p-3.5 space-y-3">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <motion.div
                    animate={{ rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm"
                  >
                    <Ghost className="h-4.5 w-4.5 text-white" />
                  </motion.div>
                  <div>
                    <p className="text-[11px] font-bold text-white leading-tight">{t("ai_chat.ephemeral_mode")}</p>
                    <p className="text-[9px] text-white/50 leading-tight mt-0.5">{t("ai_chat.private_conversation")}</p>
                  </div>
                </div>
                <button
                  onClick={handleExitEphemeral}
                  className="rounded-lg p-1.5 text-white/40 hover:text-white hover:bg-white/10 transition-all"
                  title={t("ai_chat.exit")}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Duration picker */}
              <EphemeralDurationPicker
                totalSec={ephemeralDurationSec}
                onChange={setEphemeralDuration}
                locked={ephemeralDurationLocked}
              />

              {/* Info badges */}
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 rounded-full bg-white/10 backdrop-blur-sm px-2 py-1 text-[9px] font-medium text-white/70">
                  <ShieldOff className="h-2.5 w-2.5" />
                  {t("ai_chat.private")}
                </span>
                <span className="flex items-center gap-1 rounded-full bg-white/10 backdrop-blur-sm px-2 py-1 text-[9px] font-medium text-white/70">
                  <Flame className="h-2.5 w-2.5" />
                  {t("ai_chat.auto_deletion")}
                </span>
              </div>

              {/* CTA */}
              <motion.div whileTap={{ scale: 0.97 }}>
                <Button
                  onClick={() => { const id = startEphemeralChat(); router.push(`/dashboard/apps/ai-chat-v2/${id}`); }}
                  size="sm"
                  className="w-full bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white border border-white/20 gap-1.5 text-[11px] font-semibold shadow-lg shadow-black/10 rounded-xl"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t("ai_chat.new_conversation")}
                </Button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </div>

      {/* ── Search ─────────────────────────────────────────────────── */}
      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={t("ai_chat.search_placeholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-8 text-sm bg-muted/40 border-transparent focus-visible:bg-background transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Conversations + Folders ─────────────────────────────────── */}
      <ScrollArea className="flex-1 min-h-0 px-2">
        {/* Root drop zone for standalone conversations */}
        <div
          className={cn(
            "space-y-0.5 py-1 rounded-lg transition-colors",
            isRootDragOver && "bg-primary/5 border border-primary/20 border-dashed"
          )}
          onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }}
          onDragEnter={() => setRootDragDepth((d) => d + 1)}
          onDragLeave={() => setRootDragDepth((d) => Math.max(0, d - 1))}
          onDrop={(e) => {
            e.preventDefault();
            const convId = e.dataTransfer.getData("convId");
            if (convId) moveConversation(convId, null, null);
            setRootDragDepth(0);
          }}
        >
          {isRootDragOver && (
            <p className="px-3 py-1 text-xs text-primary italic">
              {t("ai_chat.drop_to_root")}
            </p>
          )}

          {/* Standalone conversations */}
          <AnimatePresence initial={false}>
            {filteredStandalone.map((conv) => (
              <ConvItem
                key={conv.id}
                id={conv.id}
                title={conv.title}
                depth={0}
                modelId={conv.modelId}
                expiresAt={conv.expiresAt}
                isActive={
                  activeConversationId === conv.id || params.id === conv.id
                }
                onClick={() => {
                  setActiveConversation(conv.id);
                  router.push(`/dashboard/apps/ai-chat-v2/${conv.id}`);
                }}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* Folders */}
        {filteredFolders.length > 0 && (
          <div className="pt-2 space-y-0.5">
            {filteredFolders.map((folder) => (
              <FolderItem key={folder.id} folder={folder} />
            ))}
          </div>
        )}

        {/* Empty search */}
        {noResults && (
          <div className="py-10 text-center text-sm text-muted-foreground">
            {t("ai_chat.no_results_for")} «&nbsp;{searchQuery}&nbsp;»
          </div>
        )}

        {/* New folder link */}
        <div className="pb-2 pt-1">
          <button
            onClick={() => setNewFolderDialog(true)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          >
            <FolderPlus className="h-4 w-4 shrink-0" />
            {t("ai_chat.new_folder")}
          </button>
        </div>
      </ScrollArea>

      {/* ── Footer ─────────────────────────────────────────────────── */}
      <div className="shrink-0 border-t p-3 space-y-2">
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start gap-2 text-sm font-normal"
          onClick={() => setExportModalOpen(true)}
        >
          <Download className="h-3.5 w-3.5" />
          {t("ai_chat.export")}
        </Button>

      </div>

      {/* Dialogs */}
      <NameDialog
        open={newFolderDialog}
        onOpenChange={setNewFolderDialog}
        title={t("ai_chat.new_folder")}
        placeholder={t("ai_chat.folder_name")}
        onSubmit={(name) => createFolder(name)}
      />

      <ExportModal open={exportModalOpen} onOpenChange={setExportModalOpen} />
    </div>
  );
}

// ── Exported component ────────────────────────────────────────────────────

export default function AIChatSidebar() {
  const { sidebarOpen } = useAIChatV2Store();

  return (
    <>
      {/* Desktop — animated collapse */}
      <motion.div
        className="hidden md:flex overflow-hidden shrink-0"
        animate={{ width: sidebarOpen ? 288 : 0 }}
        initial={false}
        transition={{ duration: 0.25, ease: "easeInOut" }}
      >
        {/* Keep content mounted so state isn't lost, just hide overflow */}
        <div className="w-72 h-full shrink-0">
          <SidebarContent />
        </div>
      </motion.div>

    </>
  );
}

// Exported so AIChatTopBar can render the trigger
export function MobileSidebarSheet() {
  const { t } = useTranslation();
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 md:hidden"
        >
          <Menu className="h-4 w-4" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-72 h-full overflow-hidden">
        <SidebarContent />
      </SheetContent>
    </Sheet>
  );
}
