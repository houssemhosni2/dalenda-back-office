"use client";

import { create } from "zustand";

export interface Conversation {
  id: string;
  title: string;
  modelId?: string;
  /** If set, the conversation will auto-delete at this timestamp (ms). */
  expiresAt?: number;
}

export interface SubFolder {
  id: string;
  name: string;
  parentId: string;
  conversations: Conversation[];
  isOpen: boolean;
}

export interface Folder {
  id: string;
  name: string;
  conversations: Conversation[];
  subFolders: SubFolder[];
  isOpen: boolean;
}

export interface PersonnaliserConfig {
  ton: string[];
  style: string[];
  preuves: string[];
  format: string[];
  langue: string;
  perspectives: string[];
  motsClesObligatoires: string;
  termesInterdits: string;
}

export interface FolderPromptConfig {
  type: string | null;  // e.g. "marketing", "email-pro", etc.
  confidence: number;   // 1–5, default 3
  personnaliser?: PersonnaliserConfig;
}

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

/** Format a duration in seconds to a human-readable label, e.g. "1h 30m 5s" */
export function formatDurationLabel(totalSec: number): string {
  if (totalSec <= 0) return "Session";
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (s > 0) parts.push(`${s}s`);
  return parts.join(" ") || "0s";
}

interface AIChatV2State {
  standaloneConversations: Conversation[];
  folders: Folder[];
  ephemeralMode: boolean;
  /** Duration in seconds for ephemeral auto-delete (0 = session only) */
  ephemeralDurationSec: number;
  /** Timestamp (ms) when ephemeral countdown actually started (on first message send) — null if not yet */
  ephemeralStartedAt: number | null;
  /** Incremented each time the user starts a new ephemeral chat — lets the interface reset without remounting. */
  ephemeralNonce: number;
  /** True once the first message is sent in an ephemeral chat — locks the duration selector. */
  ephemeralDurationLocked: boolean;
  /** Whether the ephemeral sidebar panel is visible (hidden after first message). */
  ephemeralSidebarVisible: boolean;
  activeConversationId: string | null;
  sidebarOpen: boolean;
  /** Default model ID set from Settings > Configuration Chat IA */
  defaultModelId: string;

  setActiveConversation: (id: string | null) => void;
  setDefaultModelId: (id: string) => void;
  setEphemeralMode: (on: boolean) => void;
  setEphemeralDuration: (seconds: number) => void;
  toggleEphemeralMode: () => void;
  toggleSidebar: () => void;
  /** Start a fresh ephemeral session — creates a real conversation with expiresAt so it shows in the sidebar. Returns the new conversation ID. */
  startEphemeralChat: () => string;
  /** Lock the ephemeral duration, start the countdown, hide sidebar panel (called on first message send). */
  lockEphemeralDuration: () => void;
  /** Adjust the expiresAt of an ephemeral conversation by a delta in seconds (+/-). */
  adjustConversationExpiry: (convId: string, deltaSec: number) => void;
  /** Delete a conversation by ID from anywhere in the tree. */
  deleteConversation: (convId: string) => void;
  /** Remove all conversations whose expiresAt has passed. */
  purgeExpiredConversations: () => void;

  // Folder CRUD
  createFolder: (name: string) => void;
  renameFolder: (id: string, name: string) => void;
  deleteFolder: (id: string) => void;
  toggleFolder: (id: string) => void;

  // SubFolder CRUD
  createSubFolder: (parentId: string, name: string) => void;
  renameSubFolder: (parentId: string, subId: string, name: string) => void;
  deleteSubFolder: (parentId: string, subId: string) => void;
  toggleSubFolder: (parentId: string, subId: string) => void;

  // Conversations
  addConversation: (title: string, folderId?: string, subFolderId?: string, modelId?: string) => string;
  moveConversation: (convId: string, toFolderId: string | null, toSubFolderId: string | null) => void;
  updateConversation: (convId: string, updates: { title?: string; modelId?: string }) => void;

  // Folder prompt configs
  folderPromptConfigs: Record<string, FolderPromptConfig>;
  setFolderPromptConfig: (folderId: string, type: string | null, confidence: number, personnaliser?: PersonnaliserConfig) => void;
  resetFolderPromptConfig: (folderId: string) => void;
}

export const useAIChatV2Store = create<AIChatV2State>()((set) => ({
  standaloneConversations: [
    { id: "conv-1", title: "Analyse rapport Q4" },
    { id: "conv-2", title: "Rédaction email de suivi" },
  ],
  folders: [
    {
      id: "folder-marketing",
      name: "Marketing",
      isOpen: false,
      subFolders: [],
      conversations: [
        { id: "conv-m1", title: "Stratégie Q1" },
        { id: "conv-m2", title: "Campagne réseaux sociaux" },
        { id: "conv-m3", title: "Analyse concurrence" },
        { id: "conv-m4", title: "Budget annuel" },
      ],
    },
    {
      id: "folder-dev",
      name: "Développement",
      isOpen: false,
      subFolders: [],
      conversations: [
        { id: "conv-d1", title: "Architecture API" },
        { id: "conv-d2", title: "Migration base de données" },
        { id: "conv-d3", title: "Code review sprint" },
      ],
    },
    {
      id: "folder-design",
      name: "Design",
      isOpen: false,
      subFolders: [],
      conversations: [{ id: "conv-ds1", title: "Charte graphique" }],
    },
  ],
  ephemeralMode: false,
  ephemeralDurationSec: 0,
  ephemeralStartedAt: null,
  ephemeralNonce: 0,
  ephemeralDurationLocked: false,
  ephemeralSidebarVisible: false,
  activeConversationId: null,
  sidebarOpen: true,
  defaultModelId: "jaido-ia",
  folderPromptConfigs: {},

  setActiveConversation: (id) => set({ activeConversationId: id }),

  setDefaultModelId: (id) => set({ defaultModelId: id }),

  setEphemeralMode: (on) =>
    set({ ephemeralMode: on, ephemeralStartedAt: null, ephemeralSidebarVisible: on }),

  setEphemeralDuration: (seconds) =>
    set((state) => {
      if (state.ephemeralDurationLocked) return state;
      return { ephemeralDurationSec: seconds };
    }),

  toggleEphemeralMode: () =>
    set((state) => ({
      ephemeralMode: !state.ephemeralMode,
      ephemeralStartedAt: null,
      ephemeralSidebarVisible: !state.ephemeralMode,
    })),

  toggleSidebar: () =>
    set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  startEphemeralChat: () => {
    const id = genId();
    set((state) => {
      // Don't set expiresAt or ephemeralStartedAt yet — countdown starts on first message send
      const conv: Conversation = { id, title: "Conversation éphémère" };
      return {
        ephemeralNonce: state.ephemeralNonce + 1,
        ephemeralDurationLocked: false,
        activeConversationId: id,
        ephemeralStartedAt: null,
        ephemeralSidebarVisible: true,
        standaloneConversations: [...state.standaloneConversations, conv],
      };
    });
    return id;
  },

  lockEphemeralDuration: () =>
    set((state) => {
      const now = Date.now();
      const expiresAt = state.ephemeralDurationSec > 0
        ? now + state.ephemeralDurationSec * 1000
        : undefined;
      const aid = state.activeConversationId;
      const patch = (c: Conversation) =>
        c.id === aid ? { ...c, expiresAt } : c;

      return {
        ephemeralDurationLocked: true,
        ephemeralStartedAt: now,
        ephemeralSidebarVisible: false,
        standaloneConversations: aid ? state.standaloneConversations.map(patch) : state.standaloneConversations,
        folders: aid
          ? state.folders.map((f) => ({
              ...f,
              conversations: f.conversations.map(patch),
              subFolders: f.subFolders.map((sf) => ({ ...sf, conversations: sf.conversations.map(patch) })),
            }))
          : state.folders,
      };
    }),

  createFolder: (name) =>
    set((state) => ({
      folders: [
        ...state.folders,
        { id: genId(), name, conversations: [], subFolders: [], isOpen: false },
      ],
    })),

  renameFolder: (id, name) =>
    set((state) => ({
      folders: state.folders.map((f) => (f.id === id ? { ...f, name } : f)),
    })),

  deleteFolder: (id) =>
    set((state) => ({
      folders: state.folders.filter((f) => f.id !== id),
    })),

  toggleFolder: (id) =>
    set((state) => ({
      folders: state.folders.map((f) =>
        f.id === id ? { ...f, isOpen: !f.isOpen } : f
      ),
    })),

  createSubFolder: (parentId, name) =>
    set((state) => ({
      folders: state.folders.map((f) =>
        f.id === parentId
          ? {
              ...f,
              isOpen: true,
              subFolders: [
                ...f.subFolders,
                {
                  id: genId(),
                  name,
                  parentId,
                  conversations: [],
                  isOpen: false,
                },
              ],
            }
          : f
      ),
    })),

  renameSubFolder: (parentId, subId, name) =>
    set((state) => ({
      folders: state.folders.map((f) =>
        f.id === parentId
          ? {
              ...f,
              subFolders: f.subFolders.map((sf) =>
                sf.id === subId ? { ...sf, name } : sf
              ),
            }
          : f
      ),
    })),

  deleteSubFolder: (parentId, subId) =>
    set((state) => ({
      folders: state.folders.map((f) =>
        f.id === parentId
          ? { ...f, subFolders: f.subFolders.filter((sf) => sf.id !== subId) }
          : f
      ),
    })),

  toggleSubFolder: (parentId, subId) =>
    set((state) => ({
      folders: state.folders.map((f) =>
        f.id === parentId
          ? {
              ...f,
              subFolders: f.subFolders.map((sf) =>
                sf.id === subId ? { ...sf, isOpen: !sf.isOpen } : sf
              ),
            }
          : f
      ),
    })),

  setFolderPromptConfig: (folderId, type, confidence, personnaliser) =>
    set((state) => ({
      folderPromptConfigs: {
        ...state.folderPromptConfigs,
        [folderId]: { type, confidence, personnaliser },
      },
    })),

  resetFolderPromptConfig: (folderId) =>
    set((state) => {
      const { [folderId]: _, ...rest } = state.folderPromptConfigs;
      return { folderPromptConfigs: rest };
    }),

  adjustConversationExpiry: (convId, deltaSec) =>
    set((state) => {
      const deltaMs = deltaSec * 1000;
      const now = Date.now();
      const patch = (c: Conversation) => {
        if (c.id !== convId || !c.expiresAt) return c;
        const newExpiry = Math.max(now + 10_000, c.expiresAt + deltaMs);
        return { ...c, expiresAt: newExpiry };
      };
      return {
        standaloneConversations: state.standaloneConversations.map(patch),
        folders: state.folders.map((f) => ({
          ...f,
          conversations: f.conversations.map(patch),
          subFolders: f.subFolders.map((sf) => ({ ...sf, conversations: sf.conversations.map(patch) })),
        })),
      };
    }),

  deleteConversation: (convId) =>
    set((state) => ({
      standaloneConversations: state.standaloneConversations.filter((c) => c.id !== convId),
      folders: state.folders.map((f) => ({
        ...f,
        conversations: f.conversations.filter((c) => c.id !== convId),
        subFolders: f.subFolders.map((sf) => ({
          ...sf,
          conversations: sf.conversations.filter((c) => c.id !== convId),
        })),
      })),
      activeConversationId: state.activeConversationId === convId ? null : state.activeConversationId,
    })),

  purgeExpiredConversations: () =>
    set((state) => {
      const now = Date.now();
      const keep = (c: Conversation) => !c.expiresAt || c.expiresAt > now;

      // Collect expired IDs to check active conversation
      const allConvs = [
        ...state.standaloneConversations,
        ...state.folders.flatMap((f) => [...f.conversations, ...f.subFolders.flatMap((sf) => sf.conversations)]),
      ];
      const expiredIds = new Set(allConvs.filter((c) => !keep(c)).map((c) => c.id));
      if (expiredIds.size === 0) return state;

      return {
        standaloneConversations: state.standaloneConversations.filter(keep),
        folders: state.folders.map((f) => ({
          ...f,
          conversations: f.conversations.filter(keep),
          subFolders: f.subFolders.map((sf) => ({
            ...sf,
            conversations: sf.conversations.filter(keep),
          })),
        })),
        activeConversationId: state.activeConversationId && expiredIds.has(state.activeConversationId)
          ? null
          : state.activeConversationId,
      };
    }),

  moveConversation: (convId, toFolderId, toSubFolderId) =>
    set((state) => {
      // Find the conversation anywhere in the tree
      let conv: Conversation | undefined;
      for (const c of state.standaloneConversations) { if (c.id === convId) { conv = c; break; } }
      if (!conv) {
        outer: for (const f of state.folders) {
          for (const c of f.conversations) { if (c.id === convId) { conv = c; break outer; } }
          for (const sf of f.subFolders) { for (const c of sf.conversations) { if (c.id === convId) { conv = c; break outer; } } }
        }
      }
      if (!conv) return state;

      // Remove from every location
      const newStandalone = state.standaloneConversations.filter((c) => c.id !== convId);
      const stripped = state.folders.map((f) => ({
        ...f,
        conversations: f.conversations.filter((c) => c.id !== convId),
        subFolders: f.subFolders.map((sf) => ({
          ...sf,
          conversations: sf.conversations.filter((c) => c.id !== convId),
        })),
      }));

      // Place in new location
      if (!toFolderId) {
        return { standaloneConversations: [...newStandalone, conv], folders: stripped };
      } else if (toSubFolderId) {
        return {
          standaloneConversations: newStandalone,
          folders: stripped.map((f) =>
            f.id === toFolderId
              ? { ...f, isOpen: true, subFolders: f.subFolders.map((sf) => sf.id === toSubFolderId ? { ...sf, isOpen: true, conversations: [...sf.conversations, conv!] } : sf) }
              : f
          ),
        };
      } else {
        return {
          standaloneConversations: newStandalone,
          folders: stripped.map((f) =>
            f.id === toFolderId ? { ...f, isOpen: true, conversations: [...f.conversations, conv!] } : f
          ),
        };
      }
    }),

  updateConversation: (convId, updates) =>
    set((state) => {
      const patch = (c: Conversation) => c.id === convId ? { ...c, ...updates } : c;
      return {
        standaloneConversations: state.standaloneConversations.map(patch),
        folders: state.folders.map((f) => ({
          ...f,
          conversations: f.conversations.map(patch),
          subFolders: f.subFolders.map((sf) => ({
            ...sf,
            conversations: sf.conversations.map(patch),
          })),
        })),
      };
    }),

  addConversation: (title, folderId, subFolderId, modelId) => {
    const id = genId();
    set((state) => {
      const conv: Conversation = { id, title, ...(modelId ? { modelId } : {}) };
      if (folderId && subFolderId) {
        return {
          folders: state.folders.map((f) =>
            f.id === folderId
              ? {
                  ...f,
                  isOpen: true,
                  subFolders: f.subFolders.map((sf) =>
                    sf.id === subFolderId
                      ? { ...sf, isOpen: true, conversations: [...sf.conversations, conv] }
                      : sf
                  ),
                }
              : f
          ),
        };
      } else if (folderId) {
        return {
          folders: state.folders.map((f) =>
            f.id === folderId
              ? { ...f, isOpen: true, conversations: [...f.conversations, conv] }
              : f
          ),
        };
      }
      return {
        standaloneConversations: [...state.standaloneConversations, conv],
      };
    });
    return id;
  },
}));
