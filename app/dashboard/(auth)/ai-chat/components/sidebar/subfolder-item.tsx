"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  ChevronRight,
  Folder,
  FolderOpen,
  Pencil,
  Trash2,
  FilePlus,
  MoreHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  useAIChatV2Store,
  type SubFolder,
} from "../../useAIChatV2Store";
import { ConvItem } from "./conv-item";
import { NameDialog } from "./name-dialog";

// Module-level drag signal for subfolder reordering. Keyed by parent so two
// subfolders in different parents can never reorder against each other.
let draggingSubFolder: { parentId: string; subId: string } | null = null;

interface SubFolderItemProps {
  subfolder: SubFolder;
  parentId: string;
}

export function SubFolderItem({ subfolder, parentId }: SubFolderItemProps) {
  const { t } = useTranslation();
  const {
    toggleSubFolder,
    renameSubFolder,
    deleteSubFolder,
    addConversation,
    moveConversation,
    reorderSubFolder,
    activeConversationId,
    setActiveConversation,
    defaultModelId,
  } = useAIChatV2Store();
  const router = useRouter();
  const [renameDialog, setRenameDialog] = useState(false);
  const [dragDepth, setDragDepth]       = useState(0);
  const [reorderEdge, setReorderEdge]   = useState<"top" | "bottom" | null>(null);

  // When a drop is handled by a child (e.g. ConvItem reorder calls stopPropagation),
  // this subfolder never sees a balancing dragleave. Reset on global dragend.
  useEffect(() => {
    const onDragEnd = () => { setDragDepth(0); setReorderEdge(null); };
    window.addEventListener("dragend", onDragEnd);
    return () => window.removeEventListener("dragend", onDragEnd);
  }, []);

  const isDragOver = dragDepth > 0;

  return (
    <div>
      {/* Header */}
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("subFolderId", subfolder.id);
          e.dataTransfer.setData("subFolderParentId", parentId);
          e.dataTransfer.effectAllowed = "move";
          draggingSubFolder = { parentId, subId: subfolder.id };
        }}
        onDragEnd={() => {
          draggingSubFolder = null;
          setReorderEdge(null);
        }}
        className={cn(
          "group relative flex items-center gap-0.5 rounded-lg pl-4 pr-1 py-1.5 transition-colors cursor-pointer",
          isDragOver
            ? "bg-primary/10 border border-primary/30 border-dashed"
            : "hover:bg-primary/10"
        )}
        onDragOver={(e) => {
          // Subfolder reorder (only within the same parent).
          if (
            draggingSubFolder &&
            draggingSubFolder.parentId === parentId &&
            draggingSubFolder.subId !== subfolder.id
          ) {
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = "move";
            const rect = e.currentTarget.getBoundingClientRect();
            const isTop = e.clientY - rect.top < rect.height / 2;
            setReorderEdge(isTop ? "top" : "bottom");
            return;
          }
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
        }}
        onDragEnter={() => {
          if (draggingSubFolder && draggingSubFolder.parentId === parentId) return;
          setDragDepth((d) => d + 1);
        }}
        onDragLeave={(e) => {
          if (draggingSubFolder && draggingSubFolder.parentId === parentId) {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setReorderEdge(null);
            return;
          }
          setDragDepth((d) => Math.max(0, d - 1));
        }}
        onDrop={(e) => {
          if (
            draggingSubFolder &&
            draggingSubFolder.parentId === parentId &&
            draggingSubFolder.subId !== subfolder.id
          ) {
            e.preventDefault();
            e.stopPropagation();
            const edge = reorderEdge ?? (e.clientY - e.currentTarget.getBoundingClientRect().top < e.currentTarget.getBoundingClientRect().height / 2 ? "top" : "bottom");
            reorderSubFolder(parentId, draggingSubFolder.subId, subfolder.id, edge === "top" ? "before" : "after");
            draggingSubFolder = null;
            setReorderEdge(null);
            return;
          }
          e.preventDefault();
          const convId = e.dataTransfer.getData("convId");
          if (convId) moveConversation(convId, parentId, subfolder.id);
          setDragDepth(0);
        }}
      >
        {/* Drop-line indicator (subfolder reorder) */}
        {reorderEdge === "top" && (
          <span aria-hidden className="pointer-events-none absolute inset-x-1 -top-px h-0.5 rounded-full bg-primary" />
        )}
        {reorderEdge === "bottom" && (
          <span aria-hidden className="pointer-events-none absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-primary" />
        )}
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
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="truncate text-sm flex-1 text-left">
                {subfolder.name.length > 17 ? subfolder.name.slice(0, 17) + "…" : subfolder.name}
              </span>
            </TooltipTrigger>
            {subfolder.name.length > 17 && (
              <TooltipContent side="top" className="max-w-[200px] text-xs">
                {subfolder.name}
              </TooltipContent>
            )}
          </Tooltip>
          <span className="text-[11px] text-muted-foreground mr-1 shrink-0">
            {subfolder.sessionCount ?? subfolder.conversations.length}
          </span>
        </button>

        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5"
            onClick={async () => {
              if (!subfolder.isOpen) toggleSubFolder(parentId, subfolder.id);
              const id = await addConversation(t("ai_chat.new_conversation"), parentId, subfolder.id, defaultModelId);
              setActiveConversation(id);
              router.replace(`/dashboard/ai-chat/${id}`, { scroll: false });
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
                onClick={async () => {
                  if (!subfolder.isOpen) toggleSubFolder(parentId, subfolder.id);
                  const id = await addConversation(t("ai_chat.new_conversation"), parentId, subfolder.id, defaultModelId);
                  setActiveConversation(id);
                  router.replace(`/dashboard/ai-chat/${id}`, { scroll: false });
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
            initial={{ height: 0, opacity: 0, overflow: "hidden" }}
            animate={{ height: "auto", opacity: 1, overflow: "visible" }}
            exit={{ height: 0, opacity: 0, overflow: "hidden" }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
          >
            <div className="ml-4 pl-2 space-y-0.5 border-l border-border/40">
              {subfolder.conversations.map((conv) => (
                <ConvItem
                  key={conv.id}
                  id={conv.id}
                  title={conv.title}
                  depth={2}
                  modelId={conv.modelId}
                  expiresAt={conv.expiresAt}
                  ephemeral={conv.ephemeral}
                  cloudSharing={conv.cloudSharing}
                  isActive={activeConversationId === conv.id}
                  onClick={() => {
                    setActiveConversation(conv.id);
                    router.replace(`/dashboard/ai-chat/${conv.id}`, { scroll: false });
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
