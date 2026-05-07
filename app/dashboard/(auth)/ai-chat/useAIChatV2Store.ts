"use client";

import { create } from "zustand";
import { toast } from "sonner";
import i18n from "@/i18n";
import { store as reduxStore } from "@/store/store";
import { DEFAULT_MODEL_ID } from "./ai-models";

// Shared HTTP error handler for store fetches.
// Reads the translation imperatively since Zustand runs outside React.
function handleStoreApiError(err: unknown, fallbackKey: string): void {
  const code = Number((err as { code?: number })?.code);
  if (code === 401) {
    if (typeof window !== "undefined") window.location.href = "/dashboard/login";
    return;
  }
  const t = i18n.t.bind(i18n);
  if (code === 403) toast.error(t("api_errors.access_denied"));
  else if (code === 429) toast.error(t("api_errors.rate_limited"));
  else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
  else toast.error(t(fallbackKey));
}

/** Read current user/tenant/workspace IDs from the Redux store (singleton). */
const getIds = () => reduxStore.getState().userWorkspace;

// ─── Conversation order persistence (client-only) ─────────────────────────
// Until the backend supports session ordering, the user's manual order is
// kept in localStorage as a per-container array of conversation IDs.

const ORDER_STORAGE_KEY = "convOrderHint.v1";

type ConvOrderHint = Record<string, string[]>;

function loadOrderHint(): ConvOrderHint {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(ORDER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ConvOrderHint) : {};
  } catch { return {}; }
}

function saveOrderHint(hint: ConvOrderHint): void {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(hint)); } catch {}
}

function applyOrderHint<T extends { id: string }>(list: T[], orderedIds: string[] | undefined): T[] {
  if (!orderedIds || orderedIds.length === 0) return list;
  const indexOf = new Map<string, number>();
  orderedIds.forEach((id, i) => indexOf.set(id, i));
  // Stable sort: known ids by saved index; unknown ids keep their relative API order at the tail.
  return list
    .map((item, i) => ({ item, i, hint: indexOf.get(item.id) }))
    .sort((a, b) => {
      if (a.hint == null && b.hint == null) return a.i - b.i;
      if (a.hint == null) return 1;
      if (b.hint == null) return -1;
      return a.hint - b.hint;
    })
    .map((x) => x.item);
}

const ORDER_KEY = {
  standalone: () => "standalone",
  folder: (folderId: string) => `folder:${folderId}`,
  subfolder: (folderId: string, subId: string) => `folder:${folderId}:sub:${subId}`,
  rootFolders: () => "root-folders",
  folderSubs: (folderId: string) => `folder:${folderId}:subs`,
};

export interface Conversation {
  id: string;
  title: string;
  modelId?: string;
  /** If set, the conversation will auto-delete at this timestamp (ms). */
  expiresAt?: number;
  /** Marks this conversation as ephemeral (even before timer starts). */
  ephemeral?: boolean;
  /** Custom tones/styles for this conversation. */
  tones?: string[];
  /** Whether documents in this conversation are shared to the cloud. */
  cloudSharing?: boolean;
  /** True when the session has no messages yet. */
  isEmpty?: boolean;
}

export interface ApiTonePreferences {
  tone_id?: number | null;
  style_id?: number | null;
  format_id?: number | null;
  language_id?: number | null;
  evidence_ids?: number[];
  forbidden_terms?: string[];
  perspectives_ids?: number[];
  mandatory_keywords?: string[];
}

export interface ToneDefinition {
  id: string;
  icon: string;
  title: string;
  description: string;
  isCustom?: boolean;
  /** For built-in tones, i18n keys are used instead of title/description */
  titleKey?: string;
  descKey?: string;
  /** API preferences (used to pre-fill PersonnaliserView) */
  apiPreferences?: ApiTonePreferences;
}

// ─── Preference options (loaded from API) ────────────────────────────────

export interface PreferenceOption {
  id: number;
  category: "tone" | "style" | "format" | "language" | "evidence" | "perspective";
  name: string;
  label: string;
}

// Mutable cache — populated by setPreferenceOptions()
let _prefOptions: PreferenceOption[] = [];
let _prefOptionsLang: string | null = null;

export function setPreferenceOptions(opts: PreferenceOption[], lang: string | null = null) {
  _prefOptions = opts;
  _prefOptionsLang = lang;
}
export function getPreferenceOptions() { return _prefOptions; }
export function getPreferenceOptionsLang() { return _prefOptionsLang; }

function optsByCategory(cat: string): PreferenceOption[] {
  return _prefOptions.filter((o) => o.category === cat);
}
function idToLabel(id: number | null | undefined): string | undefined {
  if (id == null) return undefined;
  return _prefOptions.find((o) => o.id === id)?.label;
}
function labelToId(label: string, cat: string): number | null {
  return _prefOptions.find((o) => o.category === cat && o.label === label)?.id ?? null;
}

export function apiPreferencesToPersonnaliser(prefs: ApiTonePreferences): PersonnaliserConfig {
  return {
    ton: prefs.tone_id != null ? [idToLabel(prefs.tone_id)].filter(Boolean) as string[] : [],
    style: prefs.style_id != null ? [idToLabel(prefs.style_id)].filter(Boolean) as string[] : [],
    format: prefs.format_id != null ? [idToLabel(prefs.format_id)].filter(Boolean) as string[] : [],
    preuves: (prefs.evidence_ids ?? []).map((id) => idToLabel(id)).filter(Boolean) as string[],
    perspectives: (prefs.perspectives_ids ?? []).map((id) => idToLabel(id)).filter(Boolean) as string[],
    langue: "fr",
    motsClesObligatoires: (prefs.mandatory_keywords ?? []).join(", "),
    termesInterdits: (prefs.forbidden_terms ?? []).join(", "),
  };
}

export function personnaliserToApiPreferences(cfg: PersonnaliserConfig): ApiTonePreferences {
  return {
    tone_id: cfg.ton[0] ? labelToId(cfg.ton[0], "tone") : null,
    style_id: cfg.style[0] ? labelToId(cfg.style[0], "style") : null,
    format_id: cfg.format[0] ? labelToId(cfg.format[0], "format") : null,
    language_id: null,
    evidence_ids: cfg.preuves.map((v) => labelToId(v, "evidence")).filter((id) => id != null) as number[],
    perspectives_ids: cfg.perspectives.map((v) => labelToId(v, "perspective")).filter((id) => id != null) as number[],
    mandatory_keywords: cfg.motsClesObligatoires ? cfg.motsClesObligatoires.split(",").map((s) => s.trim()).filter(Boolean) : [],
    forbidden_terms: cfg.termesInterdits ? cfg.termesInterdits.split(",").map((s) => s.trim()).filter(Boolean) : [],
  };
}

/** Helper to get options for PersonnaliserView by category */
export function getOptionsByCategory(cat: string): { value: string; label: string }[] {
  return optsByCategory(cat).map((o) => ({ value: o.label, label: o.label }));
}

export const DEFAULT_TONES: ToneDefinition[] = [
  { id: "professional-email", icon: "✉️", title: "Email professionnel", description: "Concis, diplomatique, structuré", titleKey: "ai_chat.tone_professional_email", descKey: "ai_chat.tone_professional_email_desc", apiPreferences: { tone_id: 1 } },
  { id: "creative", icon: "🎨", title: "Créatif", description: "Inspirant, narratif, libre", titleKey: "ai_chat.tone_creative", descKey: "ai_chat.tone_creative_desc", apiPreferences: { tone_id: 2 } },
  { id: "technical", icon: "⚙️", title: "Technique", description: "Précis, direct, factuel", titleKey: "ai_chat.tone_technical", descKey: "ai_chat.tone_technical_desc", apiPreferences: { tone_id: 3 } },
  { id: "pedagogical", icon: "📚", title: "Pédagogique", description: "Clair, accessible, exemples", titleKey: "ai_chat.tone_pedagogical", descKey: "ai_chat.tone_pedagogical_desc", apiPreferences: { tone_id: 4 } },
  { id: "marketing", icon: "🔥", title: "Marketing", description: "Percutant, engageant, call-to-action", titleKey: "ai_chat.tone_marketing", descKey: "ai_chat.tone_marketing_desc", apiPreferences: { tone_id: 5 } },
  { id: "analysis", icon: "📊", title: "Analyse", description: "Approfondi, chiffré, multi-angle", titleKey: "ai_chat.tone_analysis", descKey: "ai_chat.tone_analysis_desc", apiPreferences: { tone_id: 6 } },
  { id: "conversational", icon: "💬", title: "Conversationnel", description: "Naturel, détendu, humain", titleKey: "ai_chat.tone_conversational", descKey: "ai_chat.tone_conversational_desc", apiPreferences: { tone_id: 7 } },
  { id: "legal", icon: "⚖️", title: "Juridique", description: "Formel, précis, sourcé", titleKey: "ai_chat.tone_legal", descKey: "ai_chat.tone_legal_desc", apiPreferences: { tone_id: 8 } },
];

export interface SubFolder {
  id: string;
  name: string;
  parentId: string;
  conversations: Conversation[];
  isOpen: boolean;
  sessionCount?: number;
}

export interface Folder {
  id: string;
  name: string;
  conversations: Conversation[];
  subFolders: SubFolder[];
  isOpen: boolean;
  isLoading?: boolean;
  sessionCount?: number;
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
  type: string | number | null;  // e.g. 1, "custom-abc", etc.
  confidence: number;   // 1–5, default 3
  personnaliser?: PersonnaliserConfig;
  typePersonnaliserConfigs?: Record<string, PersonnaliserConfig>;
}

export interface PromptTypePreferences {
  tone_id: number | null;
  style_id: number | null;
  format_id: number | null;
  language_id: number | null;
  evidence_ids: number[];
  forbidden_terms: string[];
  perspectives_ids: number[];
  mandatory_keywords: string[];
}

export interface CustomPromptType {
  id: number | string;
  name: string;
  label: string;
  description: string;
  icon: string;
  default_confidence: number;
  preferences: PromptTypePreferences;
  is_system: boolean;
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

  /** Pending prompt to send when navigating to ai-chat from another page */
  pendingPrompt: string | null;
  setPendingPrompt: (prompt: string | null) => void;
  consumePendingPrompt: () => string | null;

  hydrateFromStorage: () => void;
  setActiveConversation: (id: string | null) => void;
  setDefaultModelId: (id: string) => void;
  setEphemeralMode: (on: boolean) => void;
  setEphemeralDuration: (seconds: number) => void;
  toggleEphemeralMode: () => void;
  toggleSidebar: () => void;
  /** Start a fresh ephemeral session — calls /sessions/init and returns the real session ID. */
  startEphemeralChat: () => Promise<string>;
  /** Lock the ephemeral duration, start the countdown, hide sidebar panel (called on first message send). */
  lockEphemeralDuration: () => void;
  /** Adjust the expiresAt of an ephemeral conversation by a delta in seconds (+/-). */
  adjustConversationExpiry: (convId: string, deltaSec: number) => void;
  /** Delete a conversation by ID from anywhere in the tree. */
  deleteConversation: (convId: string) => void;
  /** Remove all conversations whose expiresAt has passed. */
  purgeExpiredConversations: () => void;

  // API standalone sessions
  apiSessionsLoaded: boolean;
  setApiSessions: (conversations: Conversation[]) => void;

  // API folders
  apiFoldersLoaded: boolean;
  setApiFolders: (folders: Folder[]) => void;

  // Folder CRUD
  createFolder: (name: string) => void;
  renameFolder: (id: string, name: string) => void;
  deleteFolder: (id: string) => void;
  toggleFolder: (id: string) => void;
  /** Reorder a top-level folder relative to another. Persists order via localStorage. */
  reorderFolder: (folderId: string, targetFolderId: string, position: "before" | "after") => void;

  // SubFolder CRUD
  createSubFolder: (parentId: string, name: string) => void;
  renameSubFolder: (parentId: string, subId: string, name: string) => void;
  deleteSubFolder: (parentId: string, subId: string) => void;
  toggleSubFolder: (parentId: string, subId: string) => void;
  /** Reorder a subfolder relative to another within the same parent. Persists order via localStorage. */
  reorderSubFolder: (parentId: string, subId: string, targetSubId: string, position: "before" | "after") => void;

  // Conversations
  addConversation: (title: string, folderId?: string, subFolderId?: string, modelId?: string, cloudSharing?: boolean) => Promise<string>;
  moveConversation: (convId: string, toFolderId: string | null, toSubFolderId: string | null) => void;
  /** Reorder a conversation relative to another within the sidebar. If they live in different containers, the source is moved into the target's container first. Persists order via localStorage. */
  reorderConversation: (convId: string, targetConvId: string, position: "before" | "after") => void;
  updateConversation: (convId: string, updates: { title?: string; modelId?: string; tones?: string[]; cloudSharing?: boolean; expiresAt?: number | null; ephemeral?: boolean | null; isEmpty?: boolean }) => void;
  /** Find the folder (and optional subfolder) a conversation belongs to. */
  getConversationFolder: (convId: string) => { folderId: string; subFolderId?: string } | null;

  // API tones (loaded from backend)
  apiTones: ToneDefinition[];
  apiTonesLoaded: boolean;
  setApiTones: (tones: ToneDefinition[]) => void;

  // Custom tones
  customTones: ToneDefinition[];
  addCustomTone: (tone: Omit<ToneDefinition, "id" | "isCustom">) => void;
  updateCustomTone: (id: string, updates: Partial<Pick<ToneDefinition, "icon" | "title" | "description">>) => void;
  deleteCustomTone: (id: string) => void;

  // Per-tone personnaliser configs (keyed by tone ID)
  tonePersonnaliserConfigs: Record<string, PersonnaliserConfig>;
  setTonePersonnaliserConfig: (toneId: string, config: PersonnaliserConfig) => void;
  resetTonePersonnaliserConfig: (toneId: string) => void;

  // Folder prompt configs
  folderPromptConfigs: Record<string, FolderPromptConfig>;
  setFolderPromptConfig: (folderId: string, type: string | number | null, confidence: number, personnaliser?: PersonnaliserConfig, typePersonnaliserConfigs?: Record<string, PersonnaliserConfig>) => void;
  resetFolderPromptConfig: (folderId: string) => void;

  // API prompt types (loaded from backend)
  apiPromptTypes: CustomPromptType[];
  apiPromptTypesLoaded: boolean;
  apiPromptTypesLang: string | null;
  setApiPromptTypes: (types: CustomPromptType[], lang?: string | null) => void;

  // Custom prompt types
  customPromptTypes: CustomPromptType[];
  addCustomPromptType: (type: Omit<CustomPromptType, "id"> & { id?: string | number }) => void;
  updateCustomPromptType: (id: string | number, updates: Partial<Omit<CustomPromptType, "id">>) => void;
  deleteCustomPromptType: (id: string | number) => void;
}

export const useAIChatV2Store = create<AIChatV2State>()((set, get) => ({
  standaloneConversations: [],
  folders: [],
  apiSessionsLoaded: false,
  setApiSessions: (conversations) => set((state) => {
    const apiIds = new Set(conversations.map((c) => c.id));
    // Keep any ephemeral conversations already in the store (even if not yet in localStorage)
    const storeEphemeral = state.standaloneConversations.filter((c) => c.ephemeral && !apiIds.has(c.id));
    // Also check localStorage for persisted ephemeral sessions
    let ephemeralConvs: Conversation[] = storeEphemeral;
    try {
      const stored: { id: string; expiresAt: number }[] = JSON.parse(localStorage.getItem("ephemeralSessions") || "[]");
      const now = Date.now();
      const existingIds = new Set(storeEphemeral.map((c) => c.id));
      const fromStorage = stored
        .filter((s) => s.expiresAt > now && !apiIds.has(s.id) && !existingIds.has(s.id))
        .map((s): Conversation => ({ id: s.id, title: "@@ephemeral@@", ephemeral: true, expiresAt: s.expiresAt }));
      ephemeralConvs = [...storeEphemeral, ...fromStorage];
    } catch {}
    const hint = loadOrderHint();
    const ordered = applyOrderHint(conversations, hint[ORDER_KEY.standalone()]);
    return { standaloneConversations: [...ordered, ...ephemeralConvs], apiSessionsLoaded: true };
  }),
  apiFoldersLoaded: false,
  setApiFolders: (folders) => set(() => {
    const hint = loadOrderHint();
    const ordered = applyOrderHint(folders, hint[ORDER_KEY.rootFolders()]).map((f) => ({
      ...f,
      conversations: applyOrderHint(f.conversations, hint[ORDER_KEY.folder(f.id)]),
      subFolders: applyOrderHint(f.subFolders, hint[ORDER_KEY.folderSubs(f.id)]).map((sf) => ({
        ...sf,
        conversations: applyOrderHint(sf.conversations, hint[ORDER_KEY.subfolder(f.id, sf.id)]),
      })),
    }));
    return { folders: ordered, apiFoldersLoaded: true };
  }),
  ephemeralMode: false,
  ephemeralDurationSec: 0,
  ephemeralStartedAt: null,
  ephemeralNonce: 0,
  ephemeralDurationLocked: false,
  ephemeralSidebarVisible: false,
  activeConversationId: null,
  sidebarOpen: true,
  defaultModelId: DEFAULT_MODEL_ID,
  pendingPrompt: null,
  setPendingPrompt: (prompt) => set({ pendingPrompt: prompt }),
  consumePendingPrompt: () => {
    const p = get().pendingPrompt;
    if (p) set({ pendingPrompt: null });
    return p;
  },
  apiTones: [],
  apiTonesLoaded: false,
  setApiTones: (tones) => set({ apiTones: tones, apiTonesLoaded: true }),
  customTones: [],
  tonePersonnaliserConfigs: {},
  folderPromptConfigs: {},
  apiPromptTypes: [],
  apiPromptTypesLoaded: false,
  apiPromptTypesLang: null,
  setApiPromptTypes: (types, lang = null) => set({ apiPromptTypes: types, apiPromptTypesLoaded: true, apiPromptTypesLang: lang }),
  customPromptTypes: [],

  hydrateFromStorage: () => {
    const state = get();
    // Only hydrate once — skip if already hydrated (ephemeral mode active or conversations loaded)
    if (state.ephemeralMode || state.ephemeralSidebarVisible || state.apiSessionsLoaded) return;
    try {
      const ephemeralMode = localStorage.getItem("ephemeralMode") === "true";
      const ephemeralDurationSec = Number(localStorage.getItem("ephemeralDurationSec") || 0);
      const ephemeralStartedAt = Number(localStorage.getItem("ephemeralStartedAt") || 0) || null;
      const ephemeralDurationLocked = localStorage.getItem("ephemeralDurationLocked") === "true";
      const ephemeralSidebarVisible = localStorage.getItem("ephemeralSidebarVisible") === "true";
      const activeConversationId = localStorage.getItem("activeConversationId");

      // Restore ephemeral conversations
      const stored: { id: string; expiresAt: number }[] = JSON.parse(localStorage.getItem("ephemeralSessions") || "[]");
      const now = Date.now();
      const existingIds = new Set(state.standaloneConversations.map((c) => c.id));
      const ephemeralConvs: Conversation[] = stored
        .filter((s) => s.expiresAt > now && !existingIds.has(s.id))
        .map((s) => ({ id: s.id, title: "@@ephemeral@@", ephemeral: true, expiresAt: s.expiresAt }));

      set((st) => ({
        ephemeralMode,
        ephemeralDurationSec,
        ephemeralStartedAt,
        ephemeralDurationLocked,
        ephemeralSidebarVisible,
        activeConversationId,
        standaloneConversations: [...st.standaloneConversations, ...ephemeralConvs],
      }));
    } catch {}
  },

  setActiveConversation: (id) => set((state) => {
    if (id) localStorage.setItem("activeConversationId", id);
    else localStorage.removeItem("activeConversationId");
    if (!id) return { activeConversationId: id, ephemeralSidebarVisible: false };
    const allConvs = [
      ...state.standaloneConversations,
      ...state.folders.flatMap(f => [...f.conversations, ...f.subFolders.flatMap(sf => sf.conversations)])
    ];
    const conv = allConvs.find(c => c.id === id);
    return { activeConversationId: id, ephemeralSidebarVisible: conv?.ephemeral === true };
  }),

  setDefaultModelId: (id) => set({ defaultModelId: id }),

  setEphemeralMode: (on) => {
    localStorage.setItem("ephemeralMode", String(on));
    localStorage.setItem("ephemeralSidebarVisible", String(on));
    localStorage.setItem("ephemeralStartedAt", "0");
    localStorage.setItem("ephemeralDurationLocked", "false");
    set({ ephemeralMode: on, ephemeralStartedAt: null, ephemeralSidebarVisible: on, ephemeralDurationLocked: false });
  },

  setEphemeralDuration: (seconds) =>
    set((state) => {
      if (state.ephemeralDurationLocked) return state;
      localStorage.setItem("ephemeralDurationSec", String(seconds));
      return { ephemeralDurationSec: seconds };
    }),

  toggleEphemeralMode: () =>
    set((state) => {
      const next = !state.ephemeralMode;
      localStorage.setItem("ephemeralMode", String(next));
      localStorage.setItem("ephemeralSidebarVisible", String(next));
      localStorage.setItem("ephemeralStartedAt", "0");
      localStorage.setItem("ephemeralDurationLocked", "false");
      return { ephemeralMode: next, ephemeralStartedAt: null, ephemeralSidebarVisible: next, ephemeralDurationLocked: false };
    }),

  toggleSidebar: () =>
    set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  startEphemeralChat: async () => {
    // Call init first to get the real session ID
    let realId: string;
    try {
      const r = await fetch(`/api/brain/sessions/init`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo_id: 0, ephemeral: true }),
      });
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
      const json = await r.json();
      realId = String(json?.data?.session_id ?? genId());
    } catch (err) {
      handleStoreApiError(err, "api_errors.session_init_failed");
      realId = genId();
    }

    // Save to localStorage
    localStorage.setItem("ephemeralSidebarVisible", "true");
    localStorage.setItem("activeConversationId", realId);
    localStorage.setItem("ephemeralMode", "true");

    set((state) => {
      const conv: Conversation = { id: realId, title: "@@ephemeral@@", ephemeral: true };
      return {
        ephemeralNonce: state.ephemeralNonce + 1,
        ephemeralDurationLocked: false,
        activeConversationId: realId,
        ephemeralStartedAt: null,
        ephemeralSidebarVisible: true,
        standaloneConversations: [...state.standaloneConversations, conv],
      };
    });
    return realId;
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

      // Persist ephemeral state to localStorage for survival across page reloads
      localStorage.setItem("ephemeralStartedAt", String(now));
      localStorage.setItem("ephemeralDurationLocked", "true");
      localStorage.setItem("ephemeralSidebarVisible", "false");
      if (aid && expiresAt) {
        try {
          const stored: { id: string; expiresAt: number }[] = JSON.parse(localStorage.getItem("ephemeralSessions") || "[]");
          // Replace existing entry or add new one — avoid duplicates
          const filtered = stored.filter((s) => s.id !== aid);
          filtered.push({ id: aid, expiresAt });
          localStorage.setItem("ephemeralSessions", JSON.stringify(filtered));
        } catch {}
      }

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

  createFolder: (name) => {
    const tempId = genId();
    set((state) => ({
      folders: [
        ...state.folders,
        { id: tempId, name, conversations: [], subFolders: [], isOpen: false },
      ],
    }));
    fetch(`/api/brain/repos/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        workspace_id: getIds().workspaceId,
        name,
        description: name,
      }),
    })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
        return r.json();
      })
      .then((json) => {
        const created = json?.data ?? json;
        if (created?.id) {
          set((state) => ({
            folders: state.folders.map((f) => f.id === tempId ? { ...f, id: String(created.id) } : f),
          }));
        }
      })
      .catch((err) => handleStoreApiError(err, "api_errors.folder_create_failed"));
  },

  renameFolder: (id, name) => {
    fetch(`/api/brain/repos/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ name, description: "" }),
    })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
      })
      .catch((err) => handleStoreApiError(err, "api_errors.folder_update_failed"));
    set((state) => ({ folders: state.folders.map((f) => (f.id === id ? { ...f, name } : f)) }));
  },

  deleteFolder: (id) => {
    fetch(`/api/brain/repos/soft/${id}`, { method: "DELETE", headers: { Accept: "application/json" } })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
      })
      .catch((err) => handleStoreApiError(err, "api_errors.folder_delete_failed"));
    set((state) => ({ folders: state.folders.filter((f) => f.id !== id) }));
  },

  toggleFolder: (id) => {
    const state = get();
    const folder = state.folders.find((f) => f.id === id);
    const isOpening = folder && !folder.isOpen;
    const needsFetch = isOpening && folder && folder.conversations.length === 0;
    set({
      folders: state.folders.map((f) =>
        f.id === id ? { ...f, isOpen: !f.isOpen, ...(needsFetch ? { isLoading: true } : {}) } : f
      ),
    });
    // Fetch sessions and subfolders when opening a folder with no conversations
    if (needsFetch) {
      const clearLoading = () => set((st) => ({
        folders: st.folders.map((f) => f.id === id ? { ...f, isLoading: false } : f),
      }));
      const guard = (r: Response) => {
        if (r.status === 401) {
          if (typeof window !== "undefined") window.location.href = "/dashboard/login";
          throw Object.assign(new Error("Unauthorized"), { code: 401 });
        }
        return r.json();
      };
      Promise.all([
        fetch(`/api/brain/sessions/by-filter/list?repo_id=${id}&no_repo=false&workspace_id=${getIds().workspaceId}`).then(guard),
        fetch(`/api/brain/subfolders/?repo_id=${id}&workspace_id=${getIds().workspaceId}`).then(guard),
      ])
        .then(([sessionsJson, subfoldersJson]) => {
          const sessions = sessionsJson?.data?.sessions ?? sessionsJson?.data ?? [];
          const totalCount = sessionsJson?.data?.total_count ?? sessionsJson?.total_count;
          const subsRaw = subfoldersJson?.data;
          const subs = Array.isArray(subsRaw) ? subsRaw : [];

          // Only root-level sessions (no subfolder) go in the folder
          const convs: Conversation[] = sessions.filter((s: any) => !s.subfolder_id).map((s: any) => ({
            id: String(s.session_id ?? s.id),
            title: s.title || s.name || `Session ${s.session_id ?? s.id}`,
            modelId: s.model_preference || "dalenda-ia",
            isEmpty: s.is_empty ?? (s.message_count === 0),
            cloudSharing: s.session_metadata?.save_data ?? true, tones: s.tone_id != null ? [String(s.tone_id)] : undefined,
          }));

          const mapped: SubFolder[] = subs.map((sf: any) => ({
            id: String(sf.id),
            name: sf.name,
            parentId: id,
            conversations: [],
            isOpen: false,
            sessionCount: sf.session_count ?? 0,
          }));

          set((st) => ({
            folders: st.folders.map((f) =>
              f.id === id ? { ...f, conversations: convs, subFolders: mapped, ...(totalCount != null ? { sessionCount: totalCount } : {}) } : f
            ),
          }));
        })
        .catch((err) => console.error("toggleFolder fetch error:", err))
        .finally(clearLoading);
    }
  },

  createSubFolder: (parentId, name) => {
    const tempId = genId();
    set((state) => ({
      folders: state.folders.map((f) =>
        f.id === parentId
          ? {
              ...f,
              isOpen: true,
              subFolders: [
                ...f.subFolders,
                { id: tempId, name, parentId, conversations: [], isOpen: false },
              ],
            }
          : f
      ),
    }));
    fetch(`/api/brain/subfolders/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ name, repo_id: Number(parentId), color: "", order_index: 0 }),
    })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
        return r.json();
      })
      .then((json) => {
        const created = json?.data ?? json;
        const realId = created.id ?? created.subfolder_id;
        if (realId) {
          set((st) => ({
            folders: st.folders.map((f) =>
              f.id === parentId
                ? { ...f, subFolders: f.subFolders.map((sf) => sf.id === tempId ? { ...sf, id: String(realId) } : sf) }
                : f
            ),
          }));
        }
      })
      .catch((err) => handleStoreApiError(err, "api_errors.subfolder_create_failed"));
  },

  renameSubFolder: (parentId, subId, name) => {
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
    }));
    fetch(`/api/brain/subfolders/${subId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, color: "", order_index: 0 }),
    })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
      })
      .catch((err) => handleStoreApiError(err, "api_errors.subfolder_update_failed"));
  },

  deleteSubFolder: (parentId, subId) => {
    set((state) => ({
      folders: state.folders.map((f) =>
        f.id === parentId
          ? { ...f, subFolders: f.subFolders.filter((sf) => sf.id !== subId) }
          : f
      ),
    }));
    fetch(`/api/brain/subfolders/${subId}`, { method: "DELETE" })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
      })
      .catch((err) => handleStoreApiError(err, "api_errors.subfolder_delete_failed"));
  },

  toggleSubFolder: (parentId, subId) => {
    const state = get();
    const folder = state.folders.find((f) => f.id === parentId);
    const sub = folder?.subFolders.find((sf) => sf.id === subId);
    const isOpening = sub && !sub.isOpen;
    set({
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
    });
    // Fetch sessions when opening a subfolder with no conversations
    if (isOpening && sub && sub.conversations.length === 0) {
      fetch(`/api/brain/sessions/by-filter/list?subfolder_id=${subId}&no_repo=false&workspace_id=${getIds().workspaceId}`)
        .then((r) => {
          if (r.status === 401) {
            if (typeof window !== "undefined") window.location.href = "/dashboard/login";
            throw Object.assign(new Error("Unauthorized"), { code: 401 });
          }
          return r.json();
        })
        .then((json) => {
          const sessions = json?.data?.sessions ?? json?.data ?? [];
          const convs: Conversation[] = sessions.map((s: any) => ({
            id: String(s.session_id ?? s.id),
            title: s.title || s.name || `Session ${s.session_id ?? s.id}`,
            modelId: s.model_preference || "dalenda-ia",
            isEmpty: s.is_empty ?? (s.message_count === 0),
            cloudSharing: s.session_metadata?.save_data ?? true, tones: s.tone_id != null ? [String(s.tone_id)] : undefined,
          }));
          set((st) => ({
            folders: st.folders.map((f) =>
              f.id === parentId
                ? {
                    ...f,
                    subFolders: f.subFolders.map((sf) =>
                      sf.id === subId ? { ...sf, conversations: convs } : sf
                    ),
                  }
                : f
            ),
          }));
        })
        .catch(() => {});
    }
  },

  reorderFolder: (folderId, targetFolderId, position) => {
    if (folderId === targetFolderId) return;
    set((st) => {
      const sourceIdx = st.folders.findIndex((f) => f.id === folderId);
      const targetIdx = st.folders.findIndex((f) => f.id === targetFolderId);
      if (sourceIdx === -1 || targetIdx === -1) return st;
      const next = st.folders.slice();
      const [src] = next.splice(sourceIdx, 1);
      const newTargetIdx = next.findIndex((f) => f.id === targetFolderId);
      const insertAt = position === "before" ? newTargetIdx : newTargetIdx + 1;
      next.splice(insertAt, 0, src);
      const hint = loadOrderHint();
      hint[ORDER_KEY.rootFolders()] = next.map((f) => f.id);
      saveOrderHint(hint);
      return { folders: next };
    });
  },

  reorderSubFolder: (parentId, subId, targetSubId, position) => {
    if (subId === targetSubId) return;
    set((st) => {
      let mutated = false;
      const folders = st.folders.map((f) => {
        if (f.id !== parentId) return f;
        const sourceIdx = f.subFolders.findIndex((sf) => sf.id === subId);
        const targetIdx = f.subFolders.findIndex((sf) => sf.id === targetSubId);
        if (sourceIdx === -1 || targetIdx === -1) return f;
        const next = f.subFolders.slice();
        const [src] = next.splice(sourceIdx, 1);
        const newTargetIdx = next.findIndex((sf) => sf.id === targetSubId);
        const insertAt = position === "before" ? newTargetIdx : newTargetIdx + 1;
        next.splice(insertAt, 0, src);
        const hint = loadOrderHint();
        hint[ORDER_KEY.folderSubs(parentId)] = next.map((sf) => sf.id);
        saveOrderHint(hint);
        mutated = true;
        return { ...f, subFolders: next };
      });
      return mutated ? { folders } : st;
    });
  },

  setFolderPromptConfig: (folderId, type, confidence, personnaliser, typePersonnaliserConfigs) =>
    set((state) => ({
      folderPromptConfigs: {
        ...state.folderPromptConfigs,
        [folderId]: { type, confidence, personnaliser, typePersonnaliserConfigs },
      },
    })),

  resetFolderPromptConfig: (folderId) =>
    set((state) => {
      const { [folderId]: _, ...rest } = state.folderPromptConfigs;
      return { folderPromptConfigs: rest };
    }),

  getConversationFolder: (convId): { folderId: string; subFolderId?: string } | null => {
    const state = useAIChatV2Store.getState();
    for (const f of state.folders) {
      if (f.conversations.some((c) => c.id === convId)) return { folderId: f.id };
      for (const sf of f.subFolders) {
        if (sf.conversations.some((c) => c.id === convId)) return { folderId: f.id, subFolderId: sf.id };
      }
    }
    return null;
  },

  addCustomTone: (tone) =>
    set((state) => ({
      customTones: [...state.customTones, { ...tone, id: `custom-${genId()}`, isCustom: true }],
    })),

  updateCustomTone: (id, updates) =>
    set((state) => ({
      customTones: state.customTones.map((t) => t.id === id ? { ...t, ...updates } : t),
    })),

  deleteCustomTone: (id) =>
    set((state) => ({
      customTones: state.customTones.filter((t) => t.id !== id),
    })),

  setTonePersonnaliserConfig: (toneId, config) =>
    set((state) => ({
      tonePersonnaliserConfigs: { ...state.tonePersonnaliserConfigs, [toneId]: config },
    })),

  resetTonePersonnaliserConfig: (toneId) =>
    set((state) => {
      const { [toneId]: _, ...rest } = state.tonePersonnaliserConfigs;
      return { tonePersonnaliserConfigs: rest };
    }),

  addCustomPromptType: (type) =>
    set((state) => ({
      customPromptTypes: [...state.customPromptTypes, { ...type, id: type.id ?? `cpt-${genId()}` } as CustomPromptType],
    })),

  updateCustomPromptType: (id, updates) =>
    set((state) => ({
      customPromptTypes: state.customPromptTypes.map((t) => t.id === id ? { ...t, ...updates } : t),
      apiPromptTypes: state.apiPromptTypes.map((t) => t.id === id ? { ...t, ...updates } : t),
    })),

  deleteCustomPromptType: (id) =>
    set((state) => ({
      customPromptTypes: state.customPromptTypes.filter((t) => t.id !== id),
      apiPromptTypes: state.apiPromptTypes.filter((t) => t.id !== id),
    })),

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

  purgeExpiredConversations: () => {
    // Also purge expired ephemeral sessions from localStorage
    try {
      const now = Date.now();
      const stored: { id: string; expiresAt: number }[] = JSON.parse(localStorage.getItem("ephemeralSessions") || "[]");
      const expiredFromStorage = stored.filter((s) => s.expiresAt <= now);
      expiredFromStorage.forEach((s) => {
        fetch(`/api/brain/sessions/soft/${s.id}`, { method: "DELETE" })
          .then((r) => {
            if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
          })
          .catch((err) => {
            const code = Number((err as { code?: number })?.code);
            // Only redirect on 401; this purge is a background cleanup, suppress toasts for other errors.
            if (code === 401 && typeof window !== "undefined") window.location.href = "/dashboard/login";
          });
      });
      const remaining = stored.filter((s) => s.expiresAt > now);
      localStorage.setItem("ephemeralSessions", JSON.stringify(remaining));
    } catch {}

    set((state) => {
      const now = Date.now();
      const keep = (c: Conversation) => !c.expiresAt || c.expiresAt > now;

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
    });
  },

  moveConversation: (convId, toFolderId, toSubFolderId) => {
    const state = get();

    // Find source folder id for count decrement
    let sourceFolderId: string | null = null;
    for (const f of state.folders) {
      if (f.conversations.some((c) => c.id === convId)) { sourceFolderId = f.id; break; }
      for (const sf of f.subFolders) {
        if (sf.conversations.some((c) => c.id === convId)) { sourceFolderId = f.id; break; }
      }
      if (sourceFolderId) break;
    }

    set((st) => {
      // Find the conversation anywhere in the tree
      let conv: Conversation | undefined;
      for (const c of st.standaloneConversations) { if (c.id === convId) { conv = c; break; } }
      if (!conv) {
        outer: for (const f of st.folders) {
          for (const c of f.conversations) { if (c.id === convId) { conv = c; break outer; } }
          for (const sf of f.subFolders) { for (const c of sf.conversations) { if (c.id === convId) { conv = c; break outer; } } }
        }
      }
      if (!conv) return st;

      // Remove from every location
      const newStandalone = st.standaloneConversations.filter((c) => c.id !== convId);
      const stripped = st.folders.map((f) => {
        const updated = {
          ...f,
          conversations: f.conversations.filter((c) => c.id !== convId),
          subFolders: f.subFolders.map((sf) => ({
            ...sf,
            conversations: sf.conversations.filter((c) => c.id !== convId),
          })),
        };
        // Decrement source folder count
        if (f.id === sourceFolderId && updated.sessionCount != null) {
          updated.sessionCount = Math.max(0, (updated.sessionCount ?? 0) - 1);
        }
        return updated;
      });

      // Place in new location + increment target count + open folder
      if (!toFolderId) {
        return { standaloneConversations: [...newStandalone, conv], folders: stripped };
      } else if (toSubFolderId) {
        return {
          standaloneConversations: newStandalone,
          folders: stripped.map((f) =>
            f.id === toFolderId
              ? {
                  ...f,
                  isOpen: true,
                  sessionCount: (f.sessionCount ?? 0) + 1,
                  subFolders: f.subFolders.map((sf) =>
                    sf.id === toSubFolderId ? { ...sf, isOpen: true, conversations: [...sf.conversations, conv!] } : sf
                  ),
                }
              : f
          ),
        };
      } else {
        return {
          standaloneConversations: newStandalone,
          folders: stripped.map((f) =>
            f.id === toFolderId
              ? { ...f, isOpen: true, sessionCount: (f.sessionCount ?? 0) + 1, conversations: [...f.conversations, conv!] }
              : f
          ),
        };
      }
    });

    // Call API to move session
    const params = new URLSearchParams();
    if (toFolderId) params.set("repo_id", toFolderId);
    if (toSubFolderId) params.set("subfolder_id", toSubFolderId);
    fetch(`/api/brain/sessions/${convId}/move?${params.toString()}`, { method: "PATCH" })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
      })
      .then(() => {
        if (!toFolderId) return;

        const guard = (r: Response) => {
          if (r.status === 401) {
            if (typeof window !== "undefined") window.location.href = "/dashboard/login";
            throw Object.assign(new Error("Unauthorized"), { code: 401 });
          }
          return r.json();
        };

        // Build fetch list: folder sessions + subfolders, and optionally subfolder sessions
        const fetches: Promise<any>[] = [
          fetch(`/api/brain/sessions/by-filter/list?repo_id=${toFolderId}&no_repo=false&workspace_id=${getIds().workspaceId}`).then(guard),
          fetch(`/api/brain/subfolders/?repo_id=${toFolderId}&workspace_id=${getIds().workspaceId}`).then(guard),
        ];
        if (toSubFolderId) {
          fetches.push(
            fetch(`/api/brain/sessions/by-filter/list?subfolder_id=${toSubFolderId}&no_repo=false&workspace_id=${getIds().workspaceId}`).then(guard)
          );
        }

        Promise.all(fetches)
          .then(([sessionsJson, subfoldersJson, sfSessionsJson]) => {
            const sessions = sessionsJson?.data?.sessions ?? sessionsJson?.data ?? [];
            const totalCount = sessionsJson?.data?.total_count ?? sessionsJson?.total_count;
            const subsRaw = subfoldersJson?.data;
            const subs = Array.isArray(subsRaw) ? subsRaw : [];

            // Root-level sessions (no subfolder)
            const rootConvs: Conversation[] = sessions.filter((s: any) => !s.subfolder_id).map((s: any) => ({
              id: String(s.session_id ?? s.id),
              title: s.title || s.name || `Session ${s.session_id ?? s.id}`,
              modelId: s.model_preference || "dalenda-ia",
              isEmpty: s.is_empty ?? (s.message_count === 0),
              cloudSharing: s.session_metadata?.save_data ?? true, tones: s.tone_id != null ? [String(s.tone_id)] : undefined,
            }));

            // Subfolder sessions from dedicated fetch
            const sfConvs: Conversation[] = toSubFolderId && sfSessionsJson
              ? (sfSessionsJson?.data?.sessions ?? sfSessionsJson?.data ?? []).map((s: any) => ({
                  id: String(s.session_id ?? s.id),
                  title: s.title || s.name || `Session ${s.session_id ?? s.id}`,
                  modelId: s.model_preference || "dalenda-ia",
                  isEmpty: s.is_empty ?? (s.message_count === 0),
                  cloudSharing: s.session_metadata?.save_data ?? true, tones: s.tone_id != null ? [String(s.tone_id)] : undefined,
                }))
              : [];

            set((st) => ({
              folders: st.folders.map((f) => {
                if (f.id !== toFolderId) return f;
                const mappedSubs: SubFolder[] = subs.map((sf: any) => {
                  const sfId = String(sf.id);
                  const existing = f.subFolders.find((s) => s.id === sfId);
                  return {
                    id: sfId,
                    name: sf.name,
                    parentId: toFolderId!,
                    conversations: sfId === toSubFolderId ? sfConvs : existing?.conversations || [],
                    isOpen: existing?.isOpen || sfId === toSubFolderId,
                    sessionCount: sf.session_count ?? 0,
                  };
                });
                return {
                  ...f,
                  conversations: rootConvs,
                  subFolders: mappedSubs.length > 0 ? mappedSubs : f.subFolders,
                  ...(totalCount != null ? { sessionCount: totalCount } : {}),
                };
              }),
            }));
          })
          .catch(() => {});
      })
      .catch((err) => handleStoreApiError(err, "api_errors.session_move_failed"));
  },

  reorderConversation: (convId, targetConvId, position) => {
    if (convId === targetConvId) return;
    set((st) => {
      const reorder = (list: Conversation[]): Conversation[] => {
        const sourceIdx = list.findIndex((c) => c.id === convId);
        const targetIdx = list.findIndex((c) => c.id === targetConvId);
        if (sourceIdx === -1 || targetIdx === -1) return list;
        const next = list.slice();
        const [src] = next.splice(sourceIdx, 1);
        const newTargetIdx = next.findIndex((c) => c.id === targetConvId);
        const insertAt = position === "before" ? newTargetIdx : newTargetIdx + 1;
        next.splice(insertAt, 0, src);
        return next;
      };

      // Standalone (root)
      if (
        st.standaloneConversations.some((c) => c.id === convId) &&
        st.standaloneConversations.some((c) => c.id === targetConvId)
      ) {
        const next = reorder(st.standaloneConversations);
        const hint = loadOrderHint();
        // Persist non-ephemeral order only — ephemeral conversations are not part of the saved order.
        hint[ORDER_KEY.standalone()] = next.filter((c) => !c.ephemeral).map((c) => c.id);
        saveOrderHint(hint);
        return { standaloneConversations: next };
      }

      // Folder root or subfolder
      let touched = false;
      const folders = st.folders.map((f) => {
        if (
          f.conversations.some((c) => c.id === convId) &&
          f.conversations.some((c) => c.id === targetConvId)
        ) {
          touched = true;
          const next = reorder(f.conversations);
          const hint = loadOrderHint();
          hint[ORDER_KEY.folder(f.id)] = next.map((c) => c.id);
          saveOrderHint(hint);
          return { ...f, conversations: next };
        }
        let updatedSubs = false;
        const subFolders = f.subFolders.map((sf) => {
          if (
            sf.conversations.some((c) => c.id === convId) &&
            sf.conversations.some((c) => c.id === targetConvId)
          ) {
            touched = true;
            updatedSubs = true;
            const next = reorder(sf.conversations);
            const hint = loadOrderHint();
            hint[ORDER_KEY.subfolder(f.id, sf.id)] = next.map((c) => c.id);
            saveOrderHint(hint);
            return { ...sf, conversations: next };
          }
          return sf;
        });
        return updatedSubs ? { ...f, subFolders } : f;
      });

      // Source and target are in different containers — let the caller handle as a move.
      return touched ? { folders } : st;
    });
  },

  updateConversation: (convId, updates) =>
    set((state) => {
      const patch = (c: Conversation): Conversation => {
        if (c.id !== convId) return c;
        const { expiresAt, ephemeral, ...rest } = updates;
        const updated: Conversation = { ...c, ...rest };
        if (expiresAt === null) { delete updated.expiresAt; } else if (expiresAt !== undefined) { updated.expiresAt = expiresAt; }
        if (ephemeral === null) { delete updated.ephemeral; } else if (ephemeral !== undefined) { updated.ephemeral = ephemeral; }
        return updated;
      };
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

  addConversation: async (title, folderId, subFolderId, modelId, cloudSharing) => {
    const repoId = folderId ? Number(folderId) || 0 : 0;
    const subFolderIdNum = subFolderId ? Number(subFolderId) || 0 : 0;

    // Await real session ID from API before creating conversation in store
    let realId: string;
    try {
      const r = await fetch(`/api/brain/sessions/init`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace_id: getIds().workspaceId,
          repo_id: repoId,
          ...(subFolderIdNum ? { subfolder_id: subFolderIdNum } : {}),
          title,
          save_data: cloudSharing ?? true,
          ephemeral: false,
        }),
      });
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
      const json = await r.json();
      realId = String(json?.data?.id ?? json?.data?.session_id ?? genId());
    } catch (err) {
      handleStoreApiError(err, "api_errors.session_init_failed");
      realId = genId();
    }

    const currentState = get();
    const targetFolder = folderId ? currentState.folders.find((f) => f.id === folderId) : null;
    const folderNeedsFetch = targetFolder && targetFolder.conversations.length === 0 && !targetFolder.isOpen;

    set((state) => {
      const conv: Conversation = { id: realId, title, ...(modelId ? { modelId } : {}), ...(cloudSharing !== undefined ? { cloudSharing } : {}), isEmpty: true };
      if (folderId && subFolderId) {
        return {
          activeConversationId: realId,
          folders: state.folders.map((f) =>
            f.id === folderId
              ? {
                  ...f,
                  isOpen: true,
                  sessionCount: (f.sessionCount ?? 0) + 1,
                  subFolders: f.subFolders.map((sf) =>
                    sf.id === subFolderId
                      ? { ...sf, isOpen: true, sessionCount: (sf.sessionCount ?? 0) + 1, conversations: [...sf.conversations, conv] }
                      : sf
                  ),
                }
              : f
          ),
        };
      } else if (folderId) {
        return {
          activeConversationId: realId,
          folders: state.folders.map((f) =>
            f.id === folderId
              ? { ...f, isOpen: true, sessionCount: (f.sessionCount ?? 0) + 1, conversations: [...f.conversations, conv] }
              : f
          ),
        };
      }
      return {
        activeConversationId: realId,
        standaloneConversations: [...state.standaloneConversations, conv],
      };
    });

    // If the folder was never opened, fetch its existing conversations and subfolders in background
    if (folderNeedsFetch && folderId) {
      const guard = (r: Response) => {
        if (r.status === 401) {
          if (typeof window !== "undefined") window.location.href = "/dashboard/login";
          throw Object.assign(new Error("Unauthorized"), { code: 401 });
        }
        return r.json();
      };
      Promise.all([
        fetch(`/api/brain/sessions/by-filter/list?repo_id=${folderId}&no_repo=false&workspace_id=${getIds().workspaceId}`).then(guard),
        fetch(`/api/brain/subfolders/?repo_id=${folderId}&workspace_id=${getIds().workspaceId}`).then(guard),
      ])
        .then(([sessionsJson, subfoldersJson]) => {
          const sessions = sessionsJson?.data?.sessions ?? sessionsJson?.data ?? [];
          const totalCount = sessionsJson?.data?.total_count ?? sessionsJson?.total_count;
          const subsRaw = subfoldersJson?.data;
          const subs = Array.isArray(subsRaw) ? subsRaw : [];

          const apiConvs: Conversation[] = sessions.filter((s: any) => !s.subfolder_id).map((s: any) => ({
            id: String(s.session_id ?? s.id),
            title: s.title || s.name || `Session ${s.session_id ?? s.id}`,
            modelId: s.model_preference || "dalenda-ia",
            isEmpty: s.is_empty ?? (s.message_count === 0),
            cloudSharing: s.session_metadata?.save_data ?? true, tones: s.tone_id != null ? [String(s.tone_id)] : undefined,
          }));

          const mapped: SubFolder[] = subs.map((sf: any) => ({
            id: String(sf.id),
            name: sf.name,
            parentId: folderId,
            conversations: [],
            isOpen: false,
            sessionCount: sf.session_count ?? 0,
          }));

          set((st) => ({
            folders: st.folders.map((f) => {
              if (f.id !== folderId) return f;
              const existingIds = new Set(f.conversations.map((c) => c.id));
              const newFromApi = apiConvs.filter((c) => !existingIds.has(c.id));
              return {
                ...f,
                conversations: [...f.conversations, ...newFromApi],
                subFolders: mapped.length > 0 ? mapped : f.subFolders,
                ...(totalCount != null ? { sessionCount: totalCount } : {}),
              };
            }),
          }));
        })
        .catch((err) => console.error("[addConversation] Failed to fetch folder contents:", err));
    }

    return realId;
  },
}));
