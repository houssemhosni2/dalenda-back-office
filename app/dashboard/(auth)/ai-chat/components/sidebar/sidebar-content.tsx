"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  FolderPlus,
  X,
  Ghost,
  Flame,
  ShieldOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermissions } from "@/hooks/use-permissions";

import {
  useAIChatV2Store,
  type Folder as FolderType,
  type SubFolder,
} from "../../useAIChatV2Store";
import { ExportModal } from "../export-modal";
import { ConvItem } from "./conv-item";
import { FolderItem } from "./folder-item";
import { NewConversationDialog } from "./name-dialog";
import { EphemeralDurationPicker } from "./ephemeral-duration-picker";
import { CreateWorkspaceModal, writeWorkspaceMeta } from "../create-workspace-modal";

// ── Search filtering helpers ──────────────────────────────────────────────

function applySearchToFolder(folder: FolderType, q: string): FolderType | null {
  if (folder.name.toLowerCase().includes(q)) {
    return { ...folder, isOpen: true };
  }

  const matchedSubFolders = folder.subFolders
    .map((sf): SubFolder | null => {
      if (sf.name.toLowerCase().includes(q)) return { ...sf, isOpen: true };
      const matchedConvs = sf.conversations.filter((c) =>
        c.title.toLowerCase().includes(q)
      );
      if (matchedConvs.length > 0) return { ...sf, isOpen: true, conversations: matchedConvs };
      return null;
    })
    .filter((sf): sf is SubFolder => sf !== null);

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

// ── Main sidebar content ──────────────────────────────────────────────────

export function SidebarContent() {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const perms = can("ai-chat");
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
    defaultModelId,
    apiFoldersLoaded,
    apiSessionsLoaded,
    hydrateFromStorage,
  } = useAIChatV2Store();

  const router = useRouter();
  const params = useParams<{ id: string }>();

  const isActiveConvEphemeral = ephemeralSidebarVisible;

  // Hydrate from localStorage on mount (client-side only)
  useEffect(() => { hydrateFromStorage(); }, []);

  // Auto-purge expired ephemeral conversations every 5s
  useEffect(() => {
    const id = setInterval(purgeExpiredConversations, 5000);
    return () => clearInterval(id);
  }, [purgeExpiredConversations]);

  const [searchQuery,     setSearchQuery]     = useState("");
  const [newFolderDialog, setNewFolderDialog] = useState(false);
  const [newConvDialog,   setNewConvDialog]   = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [rootDragDepth,   setRootDragDepth]   = useState(0);

  // When a drop is handled by a child (e.g. ConvItem reorder calls stopPropagation),
  // the root never sees a balancing dragleave. Listen for dragend on window — it
  // bubbles from the drag source — and reset.
  useEffect(() => {
    const onDragEnd = () => setRootDragDepth(0);
    window.addEventListener("dragend", onDragEnd);
    return () => window.removeEventListener("dragend", onDragEnd);
  }, []);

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
      startEphemeralChat().then((id) => { setActiveConversation(id); router.replace(`/dashboard/ai-chat/${id}`, { scroll: false }); });
    } else {
      setNewConvDialog(true);
    }
  };

  const handleCreateConversation = async (name: string, folderId?: string, subFolderId?: string, cloudSharing?: boolean) => {
    const id = await addConversation(name, folderId, subFolderId, defaultModelId, cloudSharing);
    setActiveConversation(id);
    router.replace(`/dashboard/ai-chat/${id}`, { scroll: false });
  };

  const handleEnterEphemeral = () => {
    setEphemeralMode(true);
    startEphemeralChat().then((id) => { setActiveConversation(id); router.replace(`/dashboard/ai-chat/${id}`, { scroll: false }); });
  };

  const handleExitEphemeral = () => {
    setEphemeralMode(false);
  };

  /* ── Render ───────────────────────────────────────────────────────── */
  return (
    <div
      className="flex h-full w-full flex-col items-start overflow-hidden box-border bg-card border border-[#EED8FF] dark:border-violet-900/30 rounded-[12px] shadow-[0px_4px_22.3px_rgba(234,208,255,0.42)] dark:shadow-none"
      style={{
        padding: "24px 0px",
        gap: "14px",
      }}
    >
      {/* ── Top: New conv + Ephemeral toggle ────────────────────────── */}
      <div
        className="flex w-full shrink-0 flex-col items-start overflow-y-auto max-h-[45%]"
        style={{ padding: "12px 12px 8px", gap: "6px" }}
      >
        {!isActiveConvEphemeral ? (
          <>
            {perms.create && (
              <button
                onClick={handleNewConversation}
                className="flex w-full h-9 items-center justify-center gap-2 rounded-full bg-foreground text-background hover:bg-foreground/90 transition-colors"
                style={{
                  padding: "12px 24px",
                  fontFamily: "'Outfit', sans-serif",
                  fontWeight: 500,
                  fontSize: "14px",
                  lineHeight: "20px",
                }}
              >
                <Plus className="h-4 w-4" />
                {t("ai_chat.new_conversation")}
              </button>
            )}

            <button
              onClick={handleEnterEphemeral}
              className="flex w-full items-center justify-center gap-2 rounded-xl text-muted-foreground hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
              style={{
                padding: "6px 0",
                height: "29px",
                fontFamily: "'Outfit', sans-serif",
                fontWeight: 500,
                fontSize: "11px",
                lineHeight: "16px",
              }}
            >
              <Ghost className="h-3 w-3" />
              <span>{t("ai_chat.ephemeral_mode")}</span>
            </button>
          </>
        ) : (
          /* ── Ephemeral immersive panel ──────────── */
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full rounded-2xl overflow-hidden"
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
              {perms.create && (
                <motion.div whileTap={{ scale: 0.97 }}>
                  <Button
                    onClick={() => startEphemeralChat().then((id) => { setActiveConversation(id); router.replace(`/dashboard/ai-chat/${id}`, { scroll: false }); })}
                    size="sm"
                    className="w-full bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white border border-white/20 gap-1.5 text-[11px] font-semibold shadow-lg shadow-black/10 rounded-xl"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t("ai_chat.new_conversation")}
                  </Button>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* ── Search ─────────────────────────────────────────────────── */}
      <div className="flex flex-col items-start" style={{ padding: "0px 12px 8px" }}>
        <div className="relative h-8 w-full self-stretch">
          <input
            type="text"
            placeholder={t("ai_chat.search_placeholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8 w-full rounded-full border-0 outline-none placeholder:text-[#AD46FF] text-[#AD46FF] focus:outline-none focus:ring-0"
            style={{
              padding: "6px 12px 6px 32px",
              fontFamily: "'Outfit', sans-serif",
              fontWeight: 400,
              fontSize: "14px",
              lineHeight: "18px",
              backgroundImage:
                "linear-gradient(263.57deg, rgba(244, 230, 255, 0.4) 10.17%, rgba(211, 156, 255, 0.4) 60.22%, rgba(244, 230, 255, 0.4) 103.12%)",
              boxShadow:
                "0px 36.8581px 13.9806px rgba(211, 156, 255, 0.02), 0px 20.3355px 12.7097px rgba(211, 156, 255, 0.08), 0px 8.89677px 8.89677px rgba(211, 156, 255, 0.13), 0px 2.54194px 5.08387px rgba(211, 156, 255, 0.15)",
              backdropFilter: "blur(4.5px)",
              WebkitBackdropFilter: "blur(4.5px)",
            }}
          />
          <span
            aria-hidden="true"
            className="absolute pointer-events-none inline-block bg-current"
            style={{
              width: "14px",
              height: "14px",
              left: "10.27px",
              top: "calc(50% - 7px)",
              color: "#AD46FF",
              zIndex: 1,
              WebkitMaskImage: "url(/icons/search.svg)",
              maskImage: "url(/icons/search.svg)",
              WebkitMaskRepeat: "no-repeat",
              maskRepeat: "no-repeat",
              WebkitMaskPosition: "center",
              maskPosition: "center",
              WebkitMaskSize: "contain",
              maskSize: "contain",
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer hover:opacity-70"
              style={{ color: "#AD46FF", zIndex: 1 }}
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
            "space-y-0.5 py-1 rounded-lg transition-colors overflow-hidden",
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

          {/* Loading skeleton */}
          {(!apiFoldersLoaded || !apiSessionsLoaded) && (
            <div className="space-y-2 px-3 py-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <Skeleton className="h-3.5 w-3.5 rounded-full shrink-0" />
                  <Skeleton className="h-3.5 flex-1 rounded" />
                </div>
              ))}
              <div className="pt-2 space-y-2">
                {[1, 2].map((i) => (
                  <div key={`f-${i}`} className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4 rounded shrink-0" />
                    <Skeleton className="h-4 flex-1 rounded" />
                    <Skeleton className="h-3 w-5 rounded" />
                  </div>
                ))}
              </div>
            </div>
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
                  ephemeral={conv.ephemeral}
                  cloudSharing={conv.cloudSharing}
                isActive={
                  activeConversationId === conv.id || params.id === conv.id
                }
                onClick={() => {
                  setActiveConversation(conv.id);
                  router.replace(`/dashboard/ai-chat/${conv.id}`, { scroll: false });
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

        {/* New workspace link */}
        <div className="pb-2 pt-1">
          <button
            onClick={() => setNewFolderDialog(true)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-primary/70 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" />
            {t("workspace.new_workspace")}
          </button>
        </div>
      </ScrollArea>

      {/* ── Footer ─────────────────────────────────────────────────── */}
      <div className="flex w-full shrink-0 flex-col items-start" style={{ padding: "12px" }}>
        <button
          onClick={() => setExportModalOpen(true)}
          className="box-border flex w-full h-8 items-center justify-center gap-[3px] rounded-md bg-[#FAF4FF] dark:bg-violet-950/40 border border-[#A855F7] dark:border-violet-700 text-[#AD46FF] dark:text-violet-300 hover:bg-[#F3E8FF] dark:hover:bg-violet-900/40 transition-colors"
          style={{
            padding: "2px 6px",
            fontFamily: "'Outfit', sans-serif",
            fontWeight: 400,
            fontSize: "14px",
            lineHeight: "20px",
          }}
        >
          <img src="/icons/export.svg" alt="" aria-hidden="true" className="h-4 w-4" />
          {t("ai_chat.export")}
        </button>
      </div>

      {/* Dialogs */}
      <CreateWorkspaceModal
        open={newFolderDialog}
        onOpenChange={setNewFolderDialog}
        existingNames={folders.map((f) => f.name)}
        onSubmit={({ name, instruction, themeId, specialized }) => {
          // Optimistically create the workspace via the existing store action.
          // The store will POST /api/brain/repos/ and substitute the temp id
          // once the backend responds. We persist theme + instruction locally
          // — keyed by NAME for now, then migrated to the real id on the next
          // store sync (see folder-item.tsx for read).
          createFolder(name);
          writeWorkspaceMeta(name, { themeId, instruction, specialized });
        }}
      />

      <ExportModal open={exportModalOpen} onOpenChange={setExportModalOpen} />

      <NewConversationDialog
        open={newConvDialog}
        onOpenChange={setNewConvDialog}
        onSubmit={handleCreateConversation}
      />
    </div>
  );
}
