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
  FolderPlus,
  Settings2,
  Check,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import {
  useAIChatV2Store,
  type Folder as FolderType,
} from "../../useAIChatV2Store";
import { FolderPromptModal } from "../folder-prompt-modal";
import { ConvItem } from "./conv-item";
import { SubFolderItem } from "./subfolder-item";
import { NameDialog } from "./name-dialog";
import { usePermissions } from "@/hooks/use-permissions";

// Module-level drag signal for folder reordering. Same rationale as ConvItem:
// dataTransfer.getData is empty during `dragover` per the HTML5 spec.
let draggingFolderId: string | null = null;

interface FolderItemProps {
  folder: FolderType;
}

export function FolderItem({ folder }: FolderItemProps) {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const perms = can("ai-chat");
  const {
    toggleFolder,
    renameFolder,
    deleteFolder,
    createSubFolder,
    addConversation,
    moveConversation,
    reorderFolder,
    activeConversationId,
    setActiveConversation,
    defaultModelId,
  } = useAIChatV2Store();
  const router = useRouter();

  const [promptModal,           setPromptModal]           = useState(false);
  const [renameDialog,          setRenameDialog]          = useState(false);
  const [newSubFolderDialog,    setNewSubFolderDialog]    = useState(false);
  const [dragDepth,             setDragDepth]             = useState(0);
  const [creatingSubFolder,     setCreatingSubFolder]     = useState(false);
  const [newSubFolderName,      setNewSubFolderName]      = useState("");
  // Drop-line indicator for folder reorder ('top' = before, 'bottom' = after).
  const [reorderEdge,           setReorderEdge]           = useState<"top" | "bottom" | null>(null);

  // When a drop is handled by a child (e.g. ConvItem reorder calls stopPropagation),
  // this folder never sees a balancing dragleave. Reset on global dragend.
  useEffect(() => {
    const onDragEnd = () => { setDragDepth(0); setReorderEdge(null); };
    window.addEventListener("dragend", onDragEnd);
    return () => window.removeEventListener("dragend", onDragEnd);
  }, []);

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

  const localCount =
    folder.conversations.length +
    folder.subFolders.reduce((acc, sf) => acc + sf.conversations.length, 0);
  const totalCount = folder.sessionCount ?? localCount;

  return (
    <div>
      {/* Folder header */}
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("folderId", folder.id);
          e.dataTransfer.effectAllowed = "move";
          draggingFolderId = folder.id;
        }}
        onDragEnd={() => {
          draggingFolderId = null;
          setReorderEdge(null);
        }}
        className={cn(
          "group relative flex items-center gap-0.5 rounded-lg px-2 py-1.5 transition-colors cursor-pointer",
          isDragOver
            ? "bg-primary/10 border border-primary/30 border-dashed"
            : "hover:bg-primary/10"
        )}
        onDragOver={(e) => {
          // Folder-on-folder reorder: show drop line, suppress conv-drop styling.
          if (draggingFolderId && draggingFolderId !== folder.id) {
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = "move";
            const rect = e.currentTarget.getBoundingClientRect();
            const isTop = e.clientY - rect.top < rect.height / 2;
            setReorderEdge(isTop ? "top" : "bottom");
            return;
          }
          // Default behavior — accept conv drops into this folder.
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
        }}
        onDragEnter={() => {
          if (draggingFolderId) return; // folder reorder uses its own indicator
          setDragDepth((d) => d + 1);
        }}
        onDragLeave={(e) => {
          if (draggingFolderId) {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setReorderEdge(null);
            return;
          }
          setDragDepth((d) => Math.max(0, d - 1));
        }}
        onDrop={(e) => {
          // Folder reorder takes precedence.
          const folderDragId = draggingFolderId || e.dataTransfer.getData("folderId");
          if (folderDragId && folderDragId !== folder.id) {
            e.preventDefault();
            e.stopPropagation();
            const edge = reorderEdge ?? (e.clientY - e.currentTarget.getBoundingClientRect().top < e.currentTarget.getBoundingClientRect().height / 2 ? "top" : "bottom");
            reorderFolder(folderDragId, folder.id, edge === "top" ? "before" : "after");
            draggingFolderId = null;
            setReorderEdge(null);
            return;
          }
          e.preventDefault();
          const convId = e.dataTransfer.getData("convId");
          if (convId) moveConversation(convId, folder.id, null);
          setDragDepth(0);
        }}
      >
        {/* Drop-line indicator (folder reorder) */}
        {reorderEdge === "top" && (
          <span aria-hidden className="pointer-events-none absolute inset-x-1 -top-px h-0.5 rounded-full bg-primary" />
        )}
        {reorderEdge === "bottom" && (
          <span aria-hidden className="pointer-events-none absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-primary" />
        )}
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
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="truncate text-sm font-medium flex-1 text-left">
                {folder.name.length > 18 ? folder.name.slice(0, 18) + "…" : folder.name}
              </span>
            </TooltipTrigger>
            {folder.name.length > 18 && (
              <TooltipContent side="top" className="max-w-[300px] text-xs">
                {folder.name}
              </TooltipContent>
            )}
          </Tooltip>
          <span className="text-xs text-muted-foreground mr-1 shrink-0">
            {totalCount}
          </span>
        </button>

        {/* [+] and [⚙] buttons */}
        <div className="flex items-center gap-0.5">
          {perms.create && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={async (e) => {
                e.stopPropagation();
                if (!folder.isOpen) toggleFolder(folder.id);
                const id = await addConversation(t("ai_chat.new_conversation"), folder.id, undefined, defaultModelId);
                setActiveConversation(id);
                router.replace(`/dashboard/ai-chat/${id}`, { scroll: false });
              }}
            >
              <Plus className="h-3 w-3" />
            </Button>
          )}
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
            initial={{ height: 0, opacity: 0, overflow: "hidden" }}
            animate={{ height: "auto", opacity: 1, overflow: "visible" }}
            exit={{ height: 0, opacity: 0, overflow: "hidden" }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
          >
            <div className="ml-5 pl-2 space-y-0.5 border-l border-border/40">
              {folder.isLoading && (
                <div className="space-y-2 px-3 py-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Skeleton className="h-3.5 w-3.5 rounded-full shrink-0" />
                      <Skeleton className="h-3.5 flex-1 rounded" />
                    </div>
                  ))}
                </div>
              )}
              {!folder.isLoading && folder.subFolders.map((sf) => (
                <SubFolderItem key={sf.id} subfolder={sf} parentId={folder.id} />
              ))}
              {!folder.isLoading && folder.conversations.map((conv) => (
                <ConvItem
                  key={conv.id}
                  id={conv.id}
                  title={conv.title}
                  depth={1}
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
              {!folder.isLoading && folder.conversations.length === 0 && folder.subFolders.length === 0 && !creatingSubFolder && (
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
                    className="h-7 w-7 shrink-0 rounded-md text-primary/60 hover:text-primary"
                    onClick={cancelCreateSubFolder}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <button
                  onClick={startCreateSubFolder}
                  className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-primary/70 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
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
        onRename={perms.update ? () => { setPromptModal(false); setTimeout(() => setRenameDialog(true), 200); } : undefined}
        onDelete={perms.delete ? () => { setPromptModal(false); deleteFolder(folder.id); } : undefined}
        onAddSubFolder={() => { setPromptModal(false); setTimeout(() => setNewSubFolderDialog(true), 200); }}
        onAddConversation={perms.create ? async () => {
          if (!folder.isOpen) toggleFolder(folder.id);
          const id = await addConversation(t("ai_chat.new_conversation"), folder.id, undefined, defaultModelId);
          setActiveConversation(id);
          router.replace(`/dashboard/ai-chat/${id}`, { scroll: false });
        } : undefined}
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
