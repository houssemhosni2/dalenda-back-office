"use client";

import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  ChevronRight,
  Search,
  Ghost,
  Settings2,
  Menu,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { usePermissions } from "@/hooks/use-permissions";
import { useThemeConfig } from "@/components/active-theme";

const SIDEBAR_WIDTH_BY_SCALE: Record<string, number> = {
  sm: 250,
  none: 270,
  lg: 298,
};

import {
  useAIChatV2Store,
  type Folder as FolderType,
} from "../useAIChatV2Store";
import { SidebarContent } from "./sidebar/sidebar-content";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId, selectWorkspaceId } from "@/store/slices/userWorkspaceSlice";

// Re-export EphemeralDurationPicker for external consumers
export { EphemeralDurationPicker } from "./sidebar/ephemeral-duration-picker";

// ── Exported component ────────────────────────────────────────────────────

export default function AIChatSidebar() {
  const {
    sidebarOpen,
    toggleSidebar,
    standaloneConversations,
    folders,
    activeConversationId,
    addConversation,
    startEphemeralChat,
    ephemeralSidebarVisible,
    setEphemeralMode,
    defaultModelId,
    apiFoldersLoaded,
    setApiFolders,
    apiSessionsLoaded,
    setApiSessions,
  } = useAIChatV2Store();
  const { t } = useTranslation();
  const { can } = usePermissions();
  const perms = can("ai-chat");
  const router = useRouter();
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const workspaceId = useAppSelector(selectWorkspaceId);
  const { theme } = useThemeConfig();
  const sidebarWidth = SIDEBAR_WIDTH_BY_SCALE[theme.scale] ?? SIDEBAR_WIDTH_BY_SCALE.none;

  // Reset loaded flags when workspace or user changes so data is re-fetched
  useEffect(() => {
    useAIChatV2Store.setState({
      apiFoldersLoaded: false,
      apiSessionsLoaded: false,
      folders: [],
      standaloneConversations: [],
      activeConversationId: null,
      ephemeralMode: false,
      ephemeralSidebarVisible: false,
      ephemeralStartedAt: null,
      ephemeralDurationLocked: false,
    });
    localStorage.setItem("ephemeralMode", "false");
    localStorage.setItem("ephemeralSidebarVisible", "false");
    router.replace("/dashboard/ai-chat", { scroll: false });
  }, [workspaceId, userId, tenantId]);

  // Fetch folders from API — workspace/user/tenant derived from JWT on the backend
  useEffect(() => {
    if (apiFoldersLoaded) return;
    fetch(`/api/brain/repos/?workspace_id=${workspaceId}`)
      .then((r) => {
        if (r.status === 401) {
          window.location.href = "/dashboard/login";
          throw Object.assign(new Error("Unauthorized"), { code: 401 });
        }
        return r.json();
      })
      .then((json) => {
        const data = json?.data ?? [];
        const mapped: FolderType[] = data.map((r: any) => ({
          id: String(r.id),
          name: r.name,
          isOpen: false,
          subFolders: [],
          conversations: [],
          sessionCount: r.session_count ?? r.total_count,
        }));
        setApiFolders(mapped);
        // Capture each folder's tone/confidence straight from the /repos/ response so
        // sessions without their own tone can inherit the folder's tone — no extra API call.
        const folderConfigUpdates: Record<string, { type: string | number | null; confidence: number }> = {};
        data.forEach((r: any) => {
          const folderId = String(r.id);
          const toneId = r.tone_id ?? r.preferences?.tone_id ?? r.preset_name ?? null;
          const confidence = typeof r.confidence_index === "number" ? r.confidence_index : 3;
          if (toneId != null) {
            folderConfigUpdates[folderId] = { type: toneId, confidence };
          }
        });
        if (Object.keys(folderConfigUpdates).length > 0) {
          useAIChatV2Store.setState((st) => ({
            folderPromptConfigs: {
              ...st.folderPromptConfigs,
              ...Object.fromEntries(
                Object.entries(folderConfigUpdates).map(([fid, cfg]) => [
                  fid,
                  { ...(st.folderPromptConfigs[fid] ?? {}), ...cfg },
                ])
              ),
            },
          }));
        }
        // Fetch session counts for each folder
        mapped.forEach((folder) => {
          fetch(`/api/brain/sessions/by-filter/list?repo_id=${folder.id}&no_repo=false&workspace_id=${workspaceId}`)
            .then((res) => {
              if (res.status === 401) {
                window.location.href = "/dashboard/login";
                throw Object.assign(new Error("Unauthorized"), { code: 401 });
              }
              return res.json();
            })
            .then((json) => {
              const count = json?.data?.total_count ?? json?.total_count;
              if (count != null) {
                useAIChatV2Store.setState((st) => ({
                  folders: st.folders.map((f) =>
                    f.id === folder.id ? { ...f, sessionCount: count } : f
                  ),
                }));
              }
            })
            .catch(() => {});
        });
      })
      .catch(() => setApiFolders([]));
  }, [apiFoldersLoaded, setApiFolders]);

  // Fetch standalone sessions (no repo) — workspace/user/tenant derived from JWT on the backend
  useEffect(() => {
    if (apiSessionsLoaded) return;
    fetch(`/api/brain/sessions/by-filter/list?no_repo=true&workspace_id=${workspaceId}`)
      .then((r) => {
        if (r.status === 401) {
          window.location.href = "/dashboard/login";
          throw Object.assign(new Error("Unauthorized"), { code: 401 });
        }
        return r.json();
      })
      .then((json) => {
        const sessions = json?.data?.sessions ?? json?.data ?? [];
        const convs = sessions.map((s: any) => ({
          id: String(s.session_id ?? s.id),
          title: s.title || s.name || `Session ${s.session_id ?? s.id}`,
          modelId: s.model_preference || "dalenda-ia",
          isEmpty: s.is_empty ?? (s.message_count === 0),
          cloudSharing: s.session_metadata?.save_data ?? true, tones: s.tone_id != null ? [String(s.tone_id)] : undefined,
        }));
        setApiSessions(convs);
      })
      .catch(() => setApiSessions([]));
  }, [apiSessionsLoaded, setApiSessions]);

  const allConvs = [
    ...standaloneConversations,
    ...folders.flatMap((f) => [...f.conversations, ...f.subFolders.flatMap((sf) => sf.conversations)]),
  ];
  const recentConvs = allConvs.slice(0, 5);

  const handleNewConv = async () => {
    if (ephemeralSidebarVisible) {
      const id = await startEphemeralChat();
      router.replace(`/dashboard/ai-chat/${id}`, { scroll: false });
    } else {
      const id = await addConversation(t("ai_chat.new_conversation"), undefined, undefined, defaultModelId);
      router.replace(`/dashboard/ai-chat/${id}`, { scroll: false });
    }
  };

  return (
    <>
      {/* Desktop */}
      <div className="hidden md:flex relative shrink-0 h-full">
        {/* Full sidebar */}
        <motion.div
          className="overflow-hidden"
          animate={{ width: sidebarOpen ? sidebarWidth : 0 }}
          initial={false}
          transition={{ duration: 0.25, ease: "easeInOut" }}
        >
          <div className="h-full shrink-0" style={{ width: sidebarWidth }}>
            <SidebarContent />
          </div>
        </motion.div>

        {/* Collapsed icon strip */}
        <AnimatePresence>
          {!sidebarOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 48, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="flex flex-col items-center border-e border-e-primary/20 bg-background py-3 gap-2 h-full overflow-hidden shrink-0"
            >
              {/* Expand */}
              <button
                onClick={toggleSidebar}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                title={t("ai_chat.open_panel", "Ouvrir le panneau")}
              >
                <ChevronRight className="size-4" />
              </button>

              {/* New conversation */}
              {perms.create && (
                <button
                  onClick={handleNewConv}
                  className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                  title={t("ai_chat.new_conversation", "Nouvelle conversation")}
                >
                  <Plus className="size-4" />
                </button>
              )}

              {/* Ephemeral */}
              <button
                onClick={async () => {
                  setEphemeralMode(true);
                  const id = await startEphemeralChat();
                  router.replace(`/dashboard/ai-chat/${id}`, { scroll: false });
                }}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-violet-100 hover:text-violet-600 dark:hover:bg-violet-900/30 dark:hover:text-violet-400 transition-colors"
                title={t("ai_chat.ephemeral_mode", "Mode éphémère")}
              >
                <Ghost className="size-4" />
              </button>

              {/* Search */}
              <button
                onClick={toggleSidebar}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                title={t("ai_chat.search", "Rechercher")}
              >
                <Search className="size-4" /> 
              </button>

              <div className="mx-2 my-1 h-px bg-primary/20 w-6" />

              {/* Recent conversations */}
              {recentConvs.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => {
                    router.replace(`/dashboard/ai-chat/${conv.id}`, { scroll: false });
                  }}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-lg text-[10px] font-bold transition-colors",
                    activeConversationId === conv.id
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                  title={conv.title}
                >
                  {conv.title.slice(0, 2).toUpperCase()}
                </button>
              ))}

              <div className="flex-1" />

              {/* Settings / Export */}
              <button
                onClick={toggleSidebar}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                title={t("ai_chat.settings", "Paramètres")}
              >
                <Settings2 className="size-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Toggle button on expanded sidebar edge */}
        {sidebarOpen && (
          <button
            onClick={toggleSidebar}
            className="absolute top-3 right-[-12px] z-10 flex h-6 w-6 items-center justify-center rounded-full border border-primary/20 bg-background shadow-sm text-primary/60 hover:text-primary hover:bg-primary/10 transition-all cursor-pointer"
          >
            <ChevronRight className="size-3 rotate-180" />
          </button>
        )}
      </div>
    </>
  );
}

// Exported so AIChatTopBar can render the trigger
export function MobileSidebarSheet() {
  const { t } = useTranslation();
  const { theme } = useThemeConfig();
  const sidebarWidth = SIDEBAR_WIDTH_BY_SCALE[theme.scale] ?? SIDEBAR_WIDTH_BY_SCALE.none;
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
      <SheetContent side="left" className="p-0 h-full overflow-hidden" style={{ width: sidebarWidth }}>
        <SidebarContent />
      </SheetContent>
    </Sheet>
  );
}
