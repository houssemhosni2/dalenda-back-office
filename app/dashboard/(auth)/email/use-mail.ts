import { create } from "zustand";
import { Mail, MailFolder, ThreadEntry, autoLabel } from "./data";
import { toast } from "sonner";

const FOLDER_API_MAP: Record<MailFolder, string> = {
  inbox: "INBOX",
  sent: "Sent",
  drafts: "Drafts",
  junk: "Junk",
  trash: "Trash",
  archive: "Archive",
};

function toApiFolder(folder: MailFolder, apiFolderNames?: Record<string, string>): string {
  const mapped = FOLDER_API_MAP[folder] || "INBOX";
  // Use the real IMAP folder name if available (e.g. [Gmail]/Brouillons for Drafts)
  if (apiFolderNames && apiFolderNames[mapped]) {
    return apiFolderNames[mapped];
  }
  return mapped;
}


/**
 * Parse the labels field from the API response.
 * The API may return labels as:
 *   - An array of individual strings: ["Snapchat", "test"]
 *   - A single space-separated string: ["Snapchat Snapchat/test test"]
 * We match against known IMAP labels (longest first) to correctly split
 * compound strings like "Snapchat Snapchat/test test" → ["Snapchat", "Snapchat/test", "test"]
 */
function parseApiLabels(raw: unknown, knownLabels: string[]): string[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];

  // If each element is already a clean label, return as-is
  if (raw.length > 1 || (raw.length === 1 && !raw[0].includes(" "))) {
    return raw.map(String).filter(Boolean);
  }

  // Single space-separated string — greedily match known labels (longest first)
  const joined = String(raw[0]);
  const sorted = knownLabels.slice().sort((a, b) => b.length - a.length);
  const found: string[] = [];
  let remaining = joined;

  while (remaining.length > 0) {
    remaining = remaining.trimStart();
    const match = sorted.find((l) => remaining.startsWith(l));
    if (match) {
      found.push(match);
      remaining = remaining.slice(match.length);
    } else {
      // Skip to next space if no known label matches
      const spaceIdx = remaining.indexOf(" ");
      if (spaceIdx === -1) break;
      remaining = remaining.slice(spaceIdx + 1);
    }
  }

  return found;
}

/** Convert plain text to HTML — preserves line breaks as <br> and wraps in <p> */
function textToHtml(text: string): string {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .split(/\n{2,}/)
    .map((para) => `<p>${para.replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/** True when the string already contains HTML tags (from the rich-text editor). */
function looksLikeHtml(s: string): boolean {
  return /<\/?[a-z][\s\S]*?>/i.test(s);
}

/** Strip HTML tags for the text/plain alternative part of the email. */
function htmlToPlain(html: string): string {
  if (typeof document === "undefined") {
    return html.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
  }
  const tmp = document.createElement("div");
  tmp.innerHTML = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n");
  return (tmp.textContent || tmp.innerText || "").replace(/\n{3,}/g, "\n\n").trim();
}

/** Build the body_html / body_text pair from a value that may be plain text OR HTML. */
function buildBodyParts(value: string): { body_html: string; body_text: string } {
  if (looksLikeHtml(value)) {
    return { body_html: value, body_text: htmlToPlain(value) };
  }
  return { body_html: textToHtml(value), body_text: value };
}

/** Map Tailwind color classes → hex for the label API */
const TAILWIND_TO_HEX: Record<string, string> = {
  "bg-red-400 dark:bg-red-700": "#f87171",
  "bg-orange-400 dark:bg-orange-700": "#fb923c",
  "bg-amber-400 dark:bg-amber-700": "#fbbf24",
  "bg-lime-400 dark:bg-lime-700": "#a3e635",
  "bg-green-400 dark:bg-green-700": "#4ade80",
  "bg-teal-400 dark:bg-teal-700": "#2dd4bf",
  "bg-cyan-400 dark:bg-cyan-700": "#22d3ee",
  "bg-blue-400 dark:bg-blue-700": "#60a5fa",
  "bg-indigo-400 dark:bg-indigo-700": "#818cf8",
  "bg-pink-400 dark:bg-pink-700": "#f472b6",
};

let mailIdCounter = 0;
function uniqueMailId(prefix: string) {
  return `${prefix}-${Date.now()}-${++mailIdCounter}`;
}

export type MailLabel = {
  id: string;
  title: string;
  color: string;
  /** Account email this label belongs to. "all" or undefined = shared across all accounts. */
  account?: string;
};

const initialLabels: MailLabel[] = [
  { id: "work", title: "Work", color: "bg-indigo-400 dark:bg-indigo-700" },
  { id: "important", title: "Important", color: "bg-red-400 dark:bg-red-700" },
  { id: "meeting", title: "Meeting", color: "bg-teal-400 dark:bg-teal-700" },
  { id: "personal", title: "Personal", color: "bg-orange-400 dark:bg-orange-700" },
  { id: "budget", title: "Budget", color: "bg-lime-400 dark:bg-lime-700" },
  { id: "conference", title: "Conference", color: "bg-pink-400 dark:bg-pink-700" },
];

export type MailAccount = {
  accountId: number;
  label: string;
  email: string;
  provider: "gmail" | "outlook" | "imap";
  slug: string;
  readOnly: boolean
};

const initialAccounts: MailAccount[] = [];

type MailStore = {
  mails: Mail[];
  selectedMail: Mail | null;
  activeFolder: MailFolder;
  accounts: MailAccount[];
  selectedAccount: string;
  setSelectedAccount: (email: string) => void;
  addAccount: (account: MailAccount) => void;
  removeAccount: (account: string) => void;
  updateAccount: (email: string, updates: Partial<Pick<MailAccount, "label" | "provider" | "readOnly">>) => void;
  fetchAccounts: (userId: number, tenantId: number) => void;
  fetchMails: (userId: number, tenantId: number, lang?: string) => void;
  fetchMoreMails: (userId: number, tenantId: number, lang?: string) => void;
  loadingMore: boolean;
  hasMore: Record<string, boolean>;
  folderPages: Record<string, number>;
  mailsFetched: boolean;
  accountsFetched: boolean;
  loadingFolder: boolean;
  loadingBody: boolean;
  setSelectedMail: (mail: Mail | null, userId?: number, tenantId?: number, lang?: string) => void;
  refetchSelectedMailBody: (userId: number, tenantId: number, lang: string) => void;
  setActiveFolder: (folder: MailFolder, userId?: number, tenantId?: number, lang?: string) => void;
  fetchedFolders: Set<string>;
  archiveMail: (mailId: string, userId?: number, tenantId?: number) => void;
  deletingMailId: string | null;
  trashMail: (mailId: string, userId?: number, tenantId?: number) => void;
  junkMail: (mailId: string, userId?: number, tenantId?: number) => void;
  markAsUnread: (mailId: string, userId?: number, tenantId?: number) => void;
  markAsRead: (mailId: string, userId?: number, tenantId?: number) => void;
  sendReply: (originalMail: Mail, text: string, cc?: string[], bcc?: string[], labels?: string[], userId?: number, tenantId?: number, scheduledAt?: string) => void;
  scheduleEmailReminder: (mail: Mail, remindAt: Date, note?: string) => Promise<{ ok: true } | { ok: false; error: string; status?: number; body?: any }>;
  composeMail: (to: string, subject: string, body: string, cc?: string[], bcc?: string[], fromAccount?: string, userId?: number, tenantId?: number, scheduledAt?: string) => void;
  forwardMail: (originalMail: Mail, to: string, body: string, subject?: string, cc?: string[], bcc?: string[], userId?: number, tenantId?: number, scheduledAt?: string) => void;
  saveDraft: (to: string, subject: string, body: string, cc?: string[], bcc?: string[]) => void;
  updateDraft: (draftId: string, updates: Partial<Pick<Mail, "name" | "email" | "subject" | "text" | "cc" | "bcc">>) => void;
  deleteDraft: (draftId: string) => void;
  sendDraft: (draftId: string) => void;
  selectedLabels: Set<string>;
  toggleLabel: (label: string, userId?: number, tenantId?: number, lang?: string) => void;
  clearLabels: () => void;
  /** Tracks which label was fetched from API (for multi-select) */
  _fetchedLabel?: string;
  /** Label-filtered mails from API */
  labelMails: Mail[];
  labelTotal: number;
  labelPage: number;
  loadingLabel: boolean;
  loadingMoreLabel: boolean;
  fetchLabelMails: (label: string, userId: number, tenantId: number, lang?: string) => void;
  /** Unread-filtered mails from API */
  unreadMails: Mail[];
  unreadTotal: number;
  unreadPage: number;
  loadingUnread: boolean;
  loadingMoreUnread: boolean;
  fetchUnreadMails: (userId: number, tenantId: number, lang?: string) => void;
  fetchMoreUnreadMails: (userId: number, tenantId: number, lang?: string) => void;
  fetchMoreLabelMails: (userId: number, tenantId: number, lang?: string) => void;
  mailLabels: MailLabel[];
  /** Returns labels for the currently selected account (or all shared labels when "all") */
  getLabelsForAccount: () => MailLabel[];
  addMailLabel: (label: Omit<MailLabel, "id">) => void;
  /** Create a label via the API and add it to imapLabels */
  createLabel: (name: string, color: string, userId: number, tenantId: number) => Promise<void>;
  updateMailLabel: (id: string, updates: Partial<Pick<MailLabel, "title" | "color">>) => void;
  deleteMailLabel: (id: string) => void;
  toggleMailLabelOnMail: (mailId: string, label: string, userId?: number, tenantId?: number) => void;
  getMailsByFolder: (folder: MailFolder) => Mail[];
  getFolderCount: (folder: MailFolder) => number;
  folderCounts: Record<string, { total: number; unread: number }>;
  fetchFolderCounts: (userId: number, tenantId: number, lang?: string) => void;
  /** Maps accountId → { localFolder → real IMAP folder name } */
  apiFolderNames: Record<number, Record<string, string>>;
  // Gmail IMAP labels
  imapLabels: ImapLabel[];
  imapLabelsFetched: boolean;
  fetchImapLabels: (userId: number, tenantId: number, lang?: string) => void;
  renameImapLabel: (oldName: string, newName: string, userId: number, tenantId: number) => Promise<void>;
  deleteImapLabel: (labelName: string, userId: number, tenantId: number) => Promise<void>;
  // Labels from /emails/labels API
  apiLabels: ApiLabel[];
  labelColors: Record<string, string>;
  fetchLabels: (userId: number, tenantId: number) => Promise<void>;
  updateLabel: (labelId: number, name: string, color: string, userId: number, tenantId: number) => Promise<void>;
  deleteLabel: (labelId: number, userId: number, tenantId: number) => Promise<void>;
  // Multi-select
  selectedMailIds: Set<string>;
  toggleMailSelection: (mailId: string) => void;
  selectAllMails: (mailIds: string[]) => void;
  clearMailSelection: () => void;
  archiveSelected: (userId?: number, tenantId?: number) => void;
  deletingBatch: boolean;
  trashSelected: (userId?: number, tenantId?: number) => void;
  junkSelected: (userId?: number, tenantId?: number) => void;
  markSelectedAsRead: (userId?: number, tenantId?: number) => void;
  markSelectedAsUnread: (userId?: number, tenantId?: number) => void;
  getSelectedMails: () => Mail[];
  /** Filter by urgency / priority */
  priorityFilter: "all" | "urgent" | "priority";
  setPriorityFilter: (filter: "all" | "urgent" | "priority", userId?: number, tenantId?: number, lang?: string) => void;
  /** Priority-filtered mails from API */
  priorityMails: Mail[];
  priorityTotal: number;
  priorityPage: number;
  loadingPriority: boolean;
  loadingMorePriority: boolean;
  fetchPriorityMails: (type: "urgent" | "important", userId: number, tenantId: number, lang?: string) => void;
  fetchMorePriorityMails: (userId: number, tenantId: number, lang?: string) => void;
  /** Customizable urgent keywords */
  urgentKeywords: string[];
  setUrgentKeywords: (keywords: string[]) => void;
  /** Custom prompt for urgent filtering */
  urgentPrompt: string;
  setUrgentPrompt: (prompt: string) => void;
  /** Customizable priority labels/keywords */
  priorityLabels: string[];
  setPriorityLabels: (labels: string[]) => void;
  priorityPrompt: string;
  setPriorityPrompt: (prompt: string) => void;
  /** Fetch priority config (urgent + important keywords) from API, localized via `lang`. */
  fetchPriorityConfig: (userId: number, tenantId: number, lang?: string) => void;
  /** Language the last fetched priority config was localized in (null if never fetched). */
  priorityConfigLang: string | null;
  /** Update priority config via API */
  updatePriorityConfig: (type: "urgent" | "important", keywords: string[], descriptions: string[], userId: number, tenantId: number) => Promise<void>;
  /** Reset priority config to defaults via API */
  resetPriorityConfig: (type: "urgent" | "important", userId: number, tenantId: number) => Promise<void>;
  // Thread / conversation
  threadMessages: Mail[];
  loadingThread: boolean;
  fetchThreadMessages: (mail: Mail, userId: number, tenantId: number, lang?: string) => void;
  clearThread: () => void;
  // Tones (fetched from API)
  emailTones: EmailTone[];
  emailTonesFetched: boolean;
  emailTonesLang: string | null;
  loadingTones: boolean;
  fetchEmailTones: (userId: number, tenantId: number, lang?: string) => void;
  emailTypes: EmailType[];
  emailTypesFetched: boolean;
  emailTypesLang: string | null;
  fetchEmailTypes: (lang?: string) => void;
};

export type EmailTone = {
  id: number | string;
  name: string;
  label: string;
  icon: string;
  emoji: string;
  tone_id: number;
};

export type EmailType = {
  id: number;
  name: string;
  label: string;
  icon: string;
  description: string;
  prompt_hint: string;
};

export type ApiLabel = {
  id: number;
  name: string;
  color: string;
};

export type ImapLabel = {
  name: string;
  displayName: string;
  total: number;
  unread: number;
  color?: string;
};

const ICON_TO_EMOJI: Record<string, string> = {
  mail: "✉️", sparkles: "🎨", cpu: "⚙️", book: "📚", megaphone: "📣",
  chart: "📊", chat: "💬", scale: "⚖️", "file-text": "📄", lightbulb: "💡",
  heart: "❤️", zap: "⚡", globe: "🌍", code: "💻", briefcase: "💼",
  "graduation-cap": "🎓", "shield-check": "🛡️", users: "👥", palette: "🎨",
  settings: "⚙️", "book-open": "📖", "bar-chart-3": "📊", "message-circle": "💬",
  shield: "🛡️", star: "⭐", "alert-triangle": "⚠️", smile: "😊",
  minus: "😐", "user-tie": "🎩", wave: "👋", sunglasses: "😎", laugh: "😄",
};

export const useMailStore = create<MailStore>((set, get) => ({
  mails: [],
  selectedMail: null,
  activeFolder: "inbox",
  accounts: initialAccounts,
  selectedAccount: "all",
  readOnly:false,
  accountsFetched: false,
  mailsFetched: false,
  loadingFolder: false,
  loadingMore: false,
  hasMore: {},
  folderPages: {},
  fetchedFolders: new Set<string>(),
  folderCounts: {},
  apiFolderNames: {},
  loadingBody: false,
  deletingMailId: null,
  deletingBatch: false,
  priorityFilter: "all",
  priorityMails: [],
  priorityTotal: 0,
  priorityPage: 1,
  loadingPriority: false,
  loadingMorePriority: false,
  setPriorityFilter: (filter, userId, tenantId, lang) => {
    // Deselect labels when priority is selected
    set({ priorityFilter: filter, priorityMails: [], priorityTotal: 0, priorityPage: 1, selectedLabels: new Set<string>(), labelMails: [], labelTotal: 0, labelPage: 1 });
    if (filter !== "all" && userId && tenantId) {
      const type = filter === "urgent" ? "urgent" : "important";
      get().fetchPriorityMails(type, userId, tenantId, lang);
    }
  },
  urgentKeywords: ["urgent", "asap", "immediately", "critical", "crucial", "immédiatement", "immediatement", "impératif", "imperatif"],
  setUrgentKeywords: (keywords) => set({ urgentKeywords: keywords }),
  urgentPrompt: "",
  setUrgentPrompt: (prompt) => set({ urgentPrompt: prompt }),
  priorityLabels: ["important"],
  setPriorityLabels: (labels) => set({ priorityLabels: labels }),
  priorityPrompt: "",
  setPriorityPrompt: (prompt) => set({ priorityPrompt: prompt }),
  priorityConfigLang: null,
  fetchPriorityConfig: (userId, tenantId, lang) => {
    const normalizedLang = lang || null;
    // Skip only if we already fetched for this exact language.
    if (get().priorityConfigLang === normalizedLang && normalizedLang !== null) return;
    const RAG_API = "/api/brain";
    const params = new URLSearchParams({ user_id: String(userId), tenant_id: String(tenantId) });
    if (lang) params.set("lang", lang);
    fetch(`${RAG_API}/emails/priority/config?${params.toString()}`, {
      headers: { accept: "application/json" },
    })
      .then((r) => r.json())
      .then((json) => {
        const data = json?.data;
        if (!data) return;
        if (data.urgent?.keywords?.length) {
          set({ urgentKeywords: data.urgent.keywords });
        }
        if (data.urgent?.descriptions?.length) {
          set({ urgentPrompt: data.urgent.descriptions.join(" ") });
        }
        if (data.important?.keywords?.length) {
          set({ priorityLabels: data.important.keywords });
        }
        if (data.important?.descriptions?.length) {
          set({ priorityPrompt: data.important.descriptions.join(" ") });
        }
        set({ priorityConfigLang: normalizedLang });
      })
      .catch(() => set({ priorityConfigLang: normalizedLang }));
  },
  updatePriorityConfig: async (type, keywords, descriptions, userId, tenantId) => {
    const RAG_API = "/api/brain";
    try {
      const res = await fetch(`${RAG_API}/emails/priority/config/${type}?user_id=${userId}&tenant_id=${tenantId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({ keywords, descriptions }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Failed to update config");
      const data = json?.data;
      if (data) {
        if (type === "urgent") {
          set({ urgentKeywords: data.keywords ?? keywords, urgentPrompt: (data.descriptions ?? descriptions).join(" ") });
        } else {
          set({ priorityLabels: data.keywords ?? keywords, priorityPrompt: (data.descriptions ?? descriptions).join(" ") });
        }
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update priority config");
    }
  },
  resetPriorityConfig: async (type, userId, tenantId) => {
    const RAG_API = "/api/brain";
    try {
      const res = await fetch(`${RAG_API}/emails/priority/config/${type}/reset?user_id=${userId}&tenant_id=${tenantId}`, {
        method: "POST",
        headers: { accept: "application/json" },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Failed to reset config");
      const data = json?.data;
      if (data) {
        if (type === "urgent") {
          set({ urgentKeywords: data.keywords ?? [], urgentPrompt: (data.descriptions ?? []).join(" ") });
        } else {
          set({ priorityLabels: data.keywords ?? [], priorityPrompt: (data.descriptions ?? []).join(" ") });
        }
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to reset priority config");
    }
  },

  fetchPriorityMails: (type, userId, tenantId, lang) => {
    const PAGE_SIZE = 20;
    const RAG_API = "/api/brain";
    const { accounts, activeFolder } = get();
    if (accounts.length === 0) return;
    const account = accounts[0];
    const apiFolder = toApiFolder(activeFolder);

    set({ loadingPriority: true, priorityMails: [], priorityTotal: 0, priorityPage: 1 });

    fetch(`${RAG_API}/emails/priority/filter?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&priority_type=${type}&folder=${apiFolder}&page=1&limit=${PAGE_SIZE}${lang ? `&lang=${lang}` : ""}`, {
      headers: { accept: "application/json" },
    })
      .then((r) => r.json())
      .then((json) => {
        const messages = json?.data?.messages ?? [];
        const total = json?.data?.total ?? 0;
        const mails: Mail[] = messages.map((m: any): Mail => ({
          id: String(m.uid),
          name: m.from?.name || m.from?.email || "",
          email: m.from?.email || "",
          subject: m.subject || "(no subject)",
          text: m.snippet || m.subject || "",
          subtext: m.body_preview || m.snippet || "",
          subjectOriginal: m.subject_original || undefined,
          subtextOriginal: m.body_preview_original || undefined,
          date: m.date,
          read: m.is_read ?? false,
          labels: parseApiLabels(m.labels, get().imapLabels.map((l) => l.name)),
          folder: activeFolder,
          account: account.email,
          message_id: m.message_id || "",
          in_reply_to: m.in_reply_to || "",
          thread: m.thread || [],
        }));
        set({ priorityMails: mails, priorityTotal: total, priorityPage: 1, loadingPriority: false });
      })
      .catch(() => set({ loadingPriority: false }));
  },

  fetchMorePriorityMails: (userId, tenantId, lang) => {
    const PAGE_SIZE = 20;
    const { priorityFilter, priorityMails, priorityTotal, priorityPage, loadingMorePriority, accounts, activeFolder } = get();
    if (loadingMorePriority || priorityMails.length >= priorityTotal || accounts.length === 0 || priorityFilter === "all") return;
    const account = accounts[0];
    const type = priorityFilter === "urgent" ? "urgent" : "important";
    const apiFolder = toApiFolder(activeFolder);
    const nextPage = priorityPage + 1;

    set({ loadingMorePriority: true });

    const RAG_API = "/api/brain";
    fetch(`${RAG_API}/emails/priority/filter?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&priority_type=${type}&folder=${apiFolder}&page=${nextPage}&limit=${PAGE_SIZE}${lang ? `&lang=${lang}` : ""}`, {
      headers: { accept: "application/json" },
    })
      .then((r) => r.json())
      .then((json) => {
        const messages = json?.data?.messages ?? [];
        const newMails: Mail[] = messages.map((m: any): Mail => ({
          id: String(m.uid),
          name: m.from?.name || m.from?.email || "",
          email: m.from?.email || "",
          subject: m.subject || "(no subject)",
          text: m.snippet || m.subject || "",
          subtext: m.body_preview || m.snippet || "",
          subjectOriginal: m.subject_original || undefined,
          subtextOriginal: m.body_preview_original || undefined,
          date: m.date,
          read: m.is_read ?? false,
          labels: parseApiLabels(m.labels, get().imapLabels.map((l) => l.name)),
          folder: activeFolder,
          account: account.email,
          message_id: m.message_id || "",
          in_reply_to: m.in_reply_to || "",
          thread: m.thread || [],
        }));
        set((state) => ({
          priorityMails: [...state.priorityMails, ...newMails],
          priorityPage: nextPage,
          loadingMorePriority: false,
        }));
      })
      .catch(() => set({ loadingMorePriority: false }));
  },

  labelColors: {},
  apiLabels: [],

  setSelectedAccount: (email) => set({ selectedAccount: email, selectedMail: null }),

  addAccount: (account) => {
    set((state) => ({
      accounts: [...state.accounts, account]
    }));
    toast.success(`Compte ${account.email} ajouté`);
  },

  removeAccount: (mail) => {
    set((state) => ({
      accounts: state.accounts.filter(v=>v.email!=mail),
    }));
    set((state)=>({
      selectedAccount: state.accounts[0].email
    }))
    toast.success(`Compte ${mail} supprimé`);
  },

  updateAccount: (email, updates) => {
    set((state) => ({
      accounts: state.accounts.map((a) =>
        a.email === email ? { ...a, ...updates } : a
      )
    }));
    toast.success(`Compte ${email} mis à jour`);
  },

  fetchAccounts: (userId: number, tenantId: number) => {
    const RAG_API = "/api/brain";
    fetch(`${RAG_API}/emails/accounts?user_id=${userId}&tenant_id=${tenantId}`)
      .then((r) => r.json())
      .then((json) => {
        const accounts = json?.data?.accounts ?? [];
        const emailProviders = ["gmail", "outlook", "yahoo", "imap"];
        const slugMap: Record<string, string> = { gmail: "gmail", outlook: "microsoftoutlook", yahoo: "yahoo", imap: "imap" };
        const apiAccounts: MailAccount[] = accounts
          .filter((p: any) => emailProviders.includes(p.provider?.toLowerCase()) && p.is_connected)
          .map((p: any) => {
            const key = p.provider?.toLowerCase() || "imap";
            return {
              accountId: p.account_id,
              label: p.account_label || p.provider,
              email: p.email || p.email,
              provider: (key === "gmail" ? "gmail" : key === "outlook" ? "outlook" : "imap") as MailAccount["provider"],
              slug: slugMap[key] || key,
              readOnly: false,
            };
          });
        set({
          accounts: apiAccounts,
          accountsFetched: true,
          selectedAccount: "all",
        });
      })
      .catch((err) => {
        console.error("Failed to fetch email accounts:", err);
        set({ accountsFetched: true });
      });
  },

  fetchMails: (userId: number, tenantId: number, lang?: string) => {
    const PAGE_SIZE = 20;
    const RAG_API = "/api/brain";
    const { accounts } = get();
    if (accounts.length === 0) {
      set({ mailsFetched: true });
      return;
    }

    const fetches = accounts.map((account) =>
      fetch(
        `${RAG_API}/emails/messages?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=INBOX&page=1&limit=${PAGE_SIZE}${lang ? `&lang=${lang}` : ""}`
      )
        .then((r) => r.json())
        .then((json) => {
          if (json?.detail || json?.error) {
            const msg = json.detail || json.error;
            console.error(`API error for ${account.email}:`, msg);
            if (String(msg).toLowerCase().includes("authentication") || String(msg).toLowerCase().includes("credentials")) {
              toast.error(`${account.email}: account needs to be reconnected`);
            } else {
              toast.error(`${account.email}: ${String(msg).substring(0, 100)}`);
            }
            return [] as Mail[];
          }
          const messages = json?.data?.messages ?? [];
          return messages.map((m: any): Mail => ({
            id: String(m.uid),
            name: m.from?.name || m.from?.email || "",
            email: m.from?.email || "",
            subject: m.subject || "(no subject)",
            text: m.snippet || m.subject || "",
          subtext: m.body_preview || m.snippet || "",
          subjectOriginal: m.subject_original || undefined,
          subtextOriginal: m.body_preview_original || undefined,
            date: m.date,
            read: m.is_read ?? false,
            labels: parseApiLabels(m.labels, get().imapLabels.map((l) => l.name)),
            folder: "inbox" as MailFolder,
            account: account.email,
            message_id: m.message_id || "",
            in_reply_to: m.in_reply_to || "",
            thread: m.thread || [],
          }));
        })
        .catch((err) => {
          console.error(`Failed to fetch mails for ${account.email}:`, err);
          toast.error(`Failed to fetch mails for ${account.email}`);
          return [] as Mail[];
        })
    );

    Promise.all(fetches).then((results) => {
      const allMails = results.flat();
      const newFetched = new Set(get().fetchedFolders);
      // Only mark inbox as fetched if we actually got mails — allows retry on next folder switch
      if (allMails.length > 0) newFetched.add("inbox");
      set({
        mails: allMails,
        mailsFetched: true,
        fetchedFolders: newFetched,
        folderPages: { ...get().folderPages, inbox: 1 },
        hasMore: { ...get().hasMore, inbox: allMails.length >= PAGE_SIZE },
      });
    }).catch((err) => {
      console.error("Failed to fetch inbox mails:", err);
      set({ mailsFetched: true });
    });
  },

  fetchMoreMails: (userId: number, tenantId: number, lang?: string) => {
    const PAGE_SIZE = 20;
    const { activeFolder, accounts, loadingMore, hasMore, folderPages } = get();
    if (loadingMore || !hasMore[activeFolder] || accounts.length === 0) return;

    const nextPage = (folderPages[activeFolder] || 1) + 1;
    const RAG_API = "/api/brain";

    set({ loadingMore: true });

    const fetches = accounts.map((account) => {
      // Archive uses the dedicated /emails/archived endpoint
      const url = activeFolder === "archive"
        ? `${RAG_API}/emails/archived?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&page=${nextPage}&limit=${PAGE_SIZE}${lang ? `&lang=${lang}` : ""}`
        : `${RAG_API}/emails/messages?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${encodeURIComponent(toApiFolder(activeFolder))}&page=${nextPage}&limit=${PAGE_SIZE}${lang ? `&lang=${lang}` : ""}`;
      return fetch(url)
        .then((r) => r.json())
        .then((json) => {
          if (json?.detail || json?.error) return [] as Mail[];
          const messages = json?.data?.messages ?? [];
          return messages.map((m: any): Mail => ({
            id: String(m.uid),
            name: m.from?.name || m.from?.email || "",
            email: m.from?.email || "",
            subject: m.subject || "(no subject)",
            text: m.snippet || m.subject || "",
          subtext: m.body_preview || m.snippet || "",
          subjectOriginal: m.subject_original || undefined,
          subtextOriginal: m.body_preview_original || undefined,
            date: m.date,
            read: m.is_read ?? false,
            labels: parseApiLabels(m.labels, get().imapLabels.map((l) => l.name)),
            folder: activeFolder,
            account: account.email,
            message_id: m.message_id || "",
            in_reply_to: m.in_reply_to || "",
            thread: m.thread || [],
          }));
        })
        .catch((err) => {
          console.error(`Failed to fetch more ${activeFolder} mails for ${account.email}:`, err);
          return [] as Mail[];
        });
    });

    Promise.all(fetches).then((results) => {
      const newMails = results.flat();
      // Deduplicate by id
      const existingIds = new Set(get().mails.map((m) => m.id));
      const uniqueNew = newMails.filter((m) => !existingIds.has(m.id));
      set((state) => ({
        mails: [...state.mails, ...uniqueNew],
        loadingMore: false,
        folderPages: { ...state.folderPages, [activeFolder]: nextPage },
        hasMore: { ...state.hasMore, [activeFolder]: newMails.length >= PAGE_SIZE },
      }));
    }).catch((err) => {
      console.error(`Failed to fetch more ${activeFolder} mails:`, err);
      set({ loadingMore: false });
    });
  },

  setSelectedMail: (mail, userId, tenantId, lang) => {
    const wasUnread = mail && !mail.read;
    set((state) => {
      const newState: any = {
        selectedMail: mail,
        threadMessages: [],
        loadingThread: false,
        mails: mail
          ? state.mails.map((m) => (m.id === mail.id ? { ...m, read: true } : m))
          : state.mails,
      };
      // Decrease unread count when selecting an unread mail
      if (wasUnread && mail) {
        const apiFolder = toApiFolder(mail.folder);
        const current = state.folderCounts[apiFolder];
        if (current && current.unread > 0) {
          newState.folderCounts = {
            ...state.folderCounts,
            [apiFolder]: { ...current, unread: current.unread - 1 },
          };
        }
      }
      return newState;
    });

    if (!mail) return;

    // Mark as read on the server
    if (wasUnread && userId && tenantId) {
      const { accounts } = get();
      const account = accounts.find((a) => a.email === mail.account);
      if (account) {
        const RAG_API = "/api/brain";
        const apiFolder = toApiFolder(mail.folder);
        fetch(
          `${RAG_API}/emails/messages/${mail.id}/read?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}&read=true`,
          { method: "POST", headers: { accept: "application/json" } }
        ).catch((err) => console.error("Failed to mark as read:", err));
      }
    }

    // If body already fetched for this language, skip
    if (mail.bodyHtml || mail.text?.length > 300) return;

    const { accounts } = get();
    const account = accounts.find((a) => a.email === mail.account);
    if (!account) return;

    const RAG_API = "/api/brain";
    set({ loadingBody: true });

    const langParam = lang && lang !== "original" ? `&lang=${lang}` : "";
    const apiFolder = toApiFolder(mail.folder);
    fetch(`${RAG_API}/emails/messages/${mail.id}?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}${langParam}`)
      .then((r) => r.json())
      .then((json) => {
        const msg = json?.data;
        if (!msg) return;
        const original = msg.body_text_extracted || msg.body_text || mail.text;
        const translated = msg.body_text_translated;
        console.log("[setSelectedMail] API response", {
          mailId: mail.id,
          lang,
          hasBodyHtml: !!msg.body_html,
          hasBodyText: !!msg.body_text,
          hasBodyTextExtracted: !!msg.body_text_extracted,
          hasBodyTextTranslated: !!msg.body_text_translated,
          bodyTextTranslatedPreview: typeof translated === "string" ? translated.slice(0, 160) : translated,
          thread: msg.thread,
        });
        const updated: Partial<Mail> = {
          text: translated && translated.trim() ? translated : original,
          bodyTextTranslated: translated && translated.trim() ? translated : undefined,
          bodyTextOriginal: original,
          subject: msg.subject || mail.subject,
          subjectOriginal: msg.subject_original || msg.subject || mail.subject,
          bodyHtml: msg.body_html || undefined,
          cc: msg.cc?.map((c: any) => c.email).filter(Boolean) || mail.cc,
          message_id: msg.message_id || mail.message_id || "",
          in_reply_to: msg.in_reply_to || mail.in_reply_to || "",
          thread: msg.thread || mail.thread || [],
        };
        set((state) => ({
          selectedMail: state.selectedMail?.id === mail.id
            ? { ...state.selectedMail, ...updated }
            : state.selectedMail,
          mails: state.mails.map((m) =>
            m.id === mail.id ? { ...m, ...updated } : m
          ),
          loadingBody: false,
        }));
      })
      .catch((err) => {
        console.error("Failed to fetch message body:", err);
        set({ loadingBody: false });
      });
  },

  refetchSelectedMailBody: (userId, tenantId, lang) => {
    const { selectedMail, accounts } = get();
    if (!selectedMail) return;

    const account = accounts.find((a) => a.email === selectedMail.account);
    if (!account) return;

    const RAG_API = "/api/brain";
    set({ loadingBody: true });

    const langParam = lang && lang !== "original" ? `&lang=${lang}` : "";
    const apiFolder = toApiFolder(selectedMail.folder);
    fetch(`${RAG_API}/emails/messages/${selectedMail.id}?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}${langParam}`)
      .then((r) => r.json())
      .then((json) => {
        const msg = json?.data;
        if (!msg) return;
        const original = msg.body_text_extracted || msg.body_text || selectedMail.text;
        const translated = msg.body_text_translated;
        console.log("[refetchSelectedMailBody] API response", {
          mailId: selectedMail.id,
          lang,
          hasBodyTextTranslated: !!msg.body_text_translated,
          bodyTextTranslatedPreview: typeof translated === "string" ? translated.slice(0, 160) : translated,
        });
        const updated: Partial<Mail> = {
          text: translated && translated.trim() ? translated : original,
          bodyTextTranslated: translated && translated.trim() ? translated : undefined,
          bodyTextOriginal: original,
          subject: msg.subject || selectedMail.subject,
          subjectOriginal: msg.subject_original || msg.subject || selectedMail.subject,
          bodyHtml: msg.body_html || undefined,
          cc: msg.cc?.map((c: any) => c.email).filter(Boolean) || selectedMail.cc,
        };
        set((state) => ({
          selectedMail: state.selectedMail?.id === selectedMail.id
            ? { ...state.selectedMail, ...updated }
            : state.selectedMail,
          mails: state.mails.map((m) =>
            m.id === selectedMail.id ? { ...m, ...updated } : m
          ),
          loadingBody: false,
        }));
      })
      .catch((err) => {
        console.error("Failed to refetch message body:", err);
        set({ loadingBody: false });
      });
  },

  setActiveFolder: (folder, userId, tenantId, lang) => {
    set({ activeFolder: folder, selectedMail: null });

    // Fetch folder mails if not already fetched
    const { fetchedFolders, accounts } = get();
    if (fetchedFolders.has(folder) || !userId || !tenantId) return;

    set({ loadingFolder: true });

    const RAG_API = "/api/brain";

    const PAGE_SIZE = 20;
    const fetches = accounts.map((account) => {
      // Archive uses the dedicated /emails/archived endpoint
      const url = folder === "archive"
        ? `${RAG_API}/emails/archived?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&page=1&limit=${PAGE_SIZE}${lang ? `&lang=${lang}` : ""}`
        : `${RAG_API}/emails/messages?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${encodeURIComponent(toApiFolder(folder))}&page=1&limit=${PAGE_SIZE}${lang ? `&lang=${lang}` : ""}`;
      return fetch(url)
        .then((r) => r.json())
        .then((json) => {
          if (json?.detail || json?.error) {
            const msg = json.detail || json.error;
            if (String(msg).toLowerCase().includes("authentication") || String(msg).toLowerCase().includes("credentials")) {
              toast.error(`${account.email}: account needs to be reconnected`);
            }
            return [] as Mail[];
          }
          const messages = json?.data?.messages ?? [];
          return messages.map((m: any): Mail => ({
            id: String(m.uid),
            name: m.from?.name || m.from?.email || "",
            email: m.from?.email || "",
            subject: m.subject || "(no subject)",
            text: m.snippet || m.subject || "",
          subtext: m.body_preview || m.snippet || "",
          subjectOriginal: m.subject_original || undefined,
          subtextOriginal: m.body_preview_original || undefined,
            date: m.date,
            read: m.is_read ?? false,
            labels: parseApiLabels(m.labels, get().imapLabels.map((l) => l.name)),
            folder,
            account: account.email,
          }));
        })
        .catch((err) => {
          console.error(`Failed to fetch ${folder} mails for ${account.email}:`, err);
          return [] as Mail[];
        });
    });

    Promise.all(fetches).then((results) => {
      const folderMails = results.flat();
      const newFetched = new Set(get().fetchedFolders);
      // Only mark as fetched if we got results OR folder names are loaded
      // (prevents caching empty results from a race with fetchFolderCounts)
      const hasNames = Object.keys(get().apiFolderNames).length > 0;
      if (folderMails.length > 0 || hasNames) {
        newFetched.add(folder);
      }
      set((state) => ({
        mails: [...state.mails, ...folderMails],
        fetchedFolders: newFetched,
        loadingFolder: false,
        folderPages: { ...state.folderPages, [folder]: 1 },
        hasMore: { ...state.hasMore, [folder]: folderMails.length >= PAGE_SIZE },
      }));
    }).catch((err) => {
      console.error(`Failed to fetch ${folder} mails:`, err);
      set({ loadingFolder: false });
    });
  },

  archiveMail: (mailId, userId, tenantId) => {
    const mail = get().mails.find((m) => m.id === mailId);
    if (!mail) return;
    const previousFolder = mail.folder;
    const account = get().accounts.find((a) => a.email === mail.account);
    const srcApiFolder = toApiFolder(previousFolder);

    // Optimistic local update (mails + folder counts)
    set((state) => {
      const updatedCounts = { ...state.folderCounts };
      // Increase archive count
      if (updatedCounts["Archive"]) {
        updatedCounts["Archive"] = { ...updatedCounts["Archive"], total: updatedCounts["Archive"].total + 1 };
      }
      // Decrease source folder count
      if (updatedCounts[srcApiFolder]) {
        updatedCounts[srcApiFolder] = {
          total: Math.max(0, updatedCounts[srcApiFolder].total - 1),
          unread: !mail.read ? Math.max(0, updatedCounts[srcApiFolder].unread - 1) : updatedCounts[srcApiFolder].unread,
        };
      }
      return {
        mails: state.mails.map((m) => (m.id === mailId ? { ...m, folder: "archive" as MailFolder } : m)),
        selectedMail: state.selectedMail?.id === mailId ? null : state.selectedMail,
        folderCounts: updatedCounts,
      };
    });

    // Call API
    if (account && userId && tenantId) {
      const RAG_API = "/api/brain";
      const apiFolder = toApiFolder(previousFolder);
      fetch(`${RAG_API}/emails/messages/${mailId}/archive?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}`, {
        method: "POST",
        headers: { accept: "application/json" },
      }).catch(() => {
        // Revert on failure (mails + folder counts)
        set((state) => {
          const revertedCounts = { ...state.folderCounts };
          if (revertedCounts["Archive"]) {
            revertedCounts["Archive"] = { ...revertedCounts["Archive"], total: Math.max(0, revertedCounts["Archive"].total - 1) };
          }
          if (revertedCounts[srcApiFolder]) {
            revertedCounts[srcApiFolder] = {
              total: revertedCounts[srcApiFolder].total + 1,
              unread: !mail.read ? revertedCounts[srcApiFolder].unread + 1 : revertedCounts[srcApiFolder].unread,
            };
          }
          return {
            mails: state.mails.map((m) =>
              m.id === mailId ? { ...m, folder: previousFolder as MailFolder } : m
            ),
            folderCounts: revertedCounts,
          };
        });
        toast.error("Failed to archive mail");
      });
    }

    toast.success("Mail moved to archive", {
      action: {
        label: "Annuler",
        onClick: () => {
          set((state) => {
            const revertedCounts = { ...state.folderCounts };
            if (revertedCounts["Archive"]) {
              revertedCounts["Archive"] = { ...revertedCounts["Archive"], total: Math.max(0, revertedCounts["Archive"].total - 1) };
            }
            if (revertedCounts[srcApiFolder]) {
              revertedCounts[srcApiFolder] = {
                total: revertedCounts[srcApiFolder].total + 1,
                unread: !mail.read ? revertedCounts[srcApiFolder].unread + 1 : revertedCounts[srcApiFolder].unread,
              };
            }
            return {
              mails: state.mails.map((m) =>
                m.id === mailId ? { ...m, folder: (previousFolder || "inbox") as MailFolder } : m
              ),
              folderCounts: revertedCounts,
            };
          });
          toast.success("Action annulée");
        }
      }
    });
  },

  trashMail: (mailId, userId, tenantId) => {
    const mail = get().mails.find((m) => m.id === mailId);
    if (!mail || get().deletingMailId) return;
    const previousFolder = mail.folder;
    const srcApiFolder = toApiFolder(previousFolder);
    const account = get().accounts.find((a) => a.email === mail.account);

    // Helper to update folder counts when trashing
    const applyTrashCounts = (counts: Record<string, { total: number; unread: number }>, direction: 1 | -1) => {
      const updated = { ...counts };
      if (updated[srcApiFolder]) {
        updated[srcApiFolder] = {
          total: Math.max(0, updated[srcApiFolder].total - direction),
          unread: !mail.read ? Math.max(0, updated[srcApiFolder].unread - direction) : updated[srcApiFolder].unread,
        };
      }
      if (updated["Trash"]) {
        updated["Trash"] = { ...updated["Trash"], total: Math.max(0, updated["Trash"].total + direction) };
      }
      return updated;
    };

    if (account && userId && tenantId) {
      // Set loading state
      set({ deletingMailId: mailId });

      const RAG_API = "/api/brain";
      const apiFolder = toApiFolder(previousFolder);
      fetch(
        `${RAG_API}/emails/messages/${mailId}?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}`,
        { method: "DELETE", headers: { accept: "application/json" } }
      )
        .then((r) => r.json())
        .then((json) => {
          if (json?.detail || json?.error) {
            console.error("Delete API error:", json.detail || json.error);
            toast.error("Failed to delete mail");
            set({ deletingMailId: null });
          } else {
            // Remove from local state on success + update counts
            set((state) => ({
              mails: state.mails.filter((m) => m.id !== mailId),
              selectedMail: state.selectedMail?.id === mailId ? null : state.selectedMail,
              deletingMailId: null,
              folderCounts: applyTrashCounts(state.folderCounts, 1),
            }));
            toast.success("Mail deleted");
          }
        })
        .catch((err) => {
          console.error("Failed to delete mail via API:", err);
          toast.error("Failed to delete mail");
          set({ deletingMailId: null });
        });
    } else {
      // No API credentials — just remove locally + update counts
      set((state) => ({
        mails: state.mails.filter((m) => m.id !== mailId),
        selectedMail: state.selectedMail?.id === mailId ? null : state.selectedMail,
        folderCounts: applyTrashCounts(state.folderCounts, 1),
      }));
      toast.success("Mail deleted");
    }
  },

  junkMail: (mailId, userId, tenantId) => {
    const mail = get().mails.find((m) => m.id === mailId);
    if (!mail) return;
    const previousFolder = mail.folder;
    const account = get().accounts.find((a) => a.email === mail.account);

    // Optimistic local update
    set((state) => ({
      mails: state.mails.map((m) => (m.id === mailId ? { ...m, folder: "junk" as MailFolder } : m)),
      selectedMail: state.selectedMail?.id === mailId ? null : state.selectedMail
    }));

    // Call API
    if (account && userId && tenantId) {
      const RAG_API = "/api/brain";
      const fromFolder = toApiFolder(previousFolder);
      fetch(`${RAG_API}/emails/messages/${mailId}/move?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&from_folder=${fromFolder}&to_folder=${encodeURIComponent("[Gmail]/Spam")}`, {
        method: "POST",
        headers: { accept: "application/json" },
      }).catch(() => {
        set((state) => ({
          mails: state.mails.map((m) =>
            m.id === mailId ? { ...m, folder: previousFolder as MailFolder } : m
          )
        }));
        toast.error("Failed to move to junk");
      });
    }

    toast.success("Mail moved to junk", {
      action: {
        label: "Annuler",
        onClick: () => {
          set((state) => ({
            mails: state.mails.map((m) =>
              m.id === mailId ? { ...m, folder: (previousFolder || "inbox") as MailFolder } : m
            )
          }));
          toast.success("Action annulée");
        }
      }
    });
  },

  markAsUnread: (mailId, userId, tenantId) => {
    const wasRead = get().mails.find((m) => m.id === mailId)?.read ?? true;
    const mailFolder = get().mails.find((m) => m.id === mailId)?.folder;

    set((state) => {
      const newState: any = {
        mails: state.mails.map((m) => (m.id === mailId ? { ...m, read: false } : m)),
        selectedMail:
          state.selectedMail?.id === mailId
            ? { ...state.selectedMail, read: false }
            : state.selectedMail
      };
      // Increase unread count if the mail was previously read
      if (wasRead && mailFolder) {
        const apiFolder = toApiFolder(mailFolder);
        const current = state.folderCounts[apiFolder];
        if (current) {
          newState.folderCounts = {
            ...state.folderCounts,
            [apiFolder]: { ...current, unread: current.unread + 1 },
          };
        }
      }
      return newState;
    });
    toast.success("Marked as unread");

    const { accounts, mails } = get();
    const mail = mails.find((m) => m.id === mailId);
    if (!mail || !userId || !tenantId) return;
    const account = accounts.find((a) => a.email === mail.account);
    if (!account) return;

    const RAG_API = "/api/brain";
    const apiFolder = toApiFolder(mail.folder);
    fetch(
      `${RAG_API}/emails/messages/${mailId}/read?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}&read=false`,
      { method: "POST", headers: { accept: "application/json" } }
    ).catch((err) => console.error("Failed to mark as unread:", err));
  },

  markAsRead: (mailId, userId, tenantId) => {
    const wasUnread = !(get().mails.find((m) => m.id === mailId)?.read ?? true);
    const mailFolder = get().mails.find((m) => m.id === mailId)?.folder;

    set((state) => {
      const newState: any = {
        mails: state.mails.map((m) => (m.id === mailId ? { ...m, read: true } : m)),
        selectedMail:
          state.selectedMail?.id === mailId
            ? { ...state.selectedMail, read: true }
            : state.selectedMail
      };
      // Decrease unread count if the mail was previously unread
      if (wasUnread && mailFolder) {
        const apiFolder = toApiFolder(mailFolder);
        const current = state.folderCounts[apiFolder];
        if (current && current.unread > 0) {
          newState.folderCounts = {
            ...state.folderCounts,
            [apiFolder]: { ...current, unread: current.unread - 1 },
          };
        }
      }
      return newState;
    });

    const { accounts, mails } = get();
    const mail = mails.find((m) => m.id === mailId);
    if (!mail || !userId || !tenantId) return;
    const account = accounts.find((a) => a.email === mail.account);
    if (!account) return;

    const RAG_API = "/api/brain";
    const apiFolder = toApiFolder(mail.folder);
    fetch(
      `${RAG_API}/emails/messages/${mailId}/read?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}&read=true`,
      { method: "POST", headers: { accept: "application/json" } }
    ).catch((err) => console.error("Failed to mark as read:", err));
  },

  sendReply: (originalMail, text, cc, bcc, labels, userId, tenantId, scheduledAt) => {
    const { accounts, selectedAccount } = get();
    const accountEmail = originalMail.account || (selectedAccount !== "all" ? selectedAccount : accounts[0]?.email);
    const account = accounts.find((a) => a.email === accountEmail);

    const replySubject = `Re: ${originalMail.subject.replace(/^Re:\s*/i, "")}`;

    // Optimistic: add to local state immediately
    const newMail: Mail = {
      id: uniqueMailId("sent"),
      name: originalMail.name,
      avatar: originalMail.avatar,
      email: originalMail.email,
      subject: replySubject,
      text,
      date: new Date().toISOString(),
      read: true,
      labels: labels && labels.length > 0 ? labels : autoLabel(replySubject, text),
      folder: "sent" as MailFolder,
      account: accountEmail,
      ...(cc && cc.length > 0 ? { cc } : {}),
      ...(bcc && bcc.length > 0 ? { bcc } : {})
    };
    set((state) => ({
      mails: [newMail, ...state.mails]
    }));

    if (!account || !userId || !tenantId) {
      toast.success(`Reply sent to ${originalMail.name}`);
      return;
    }

    const RAG_API = "/api/brain";
    const apiFolder = toApiFolder(originalMail.folder);

    fetch(`${RAG_API}/emails/reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        account_id: account.accountId,
        user_id: userId,
        tenant_id: tenantId,
        original_uid: Number(originalMail.id),
        folder: apiFolder,
        ...buildBodyParts(text),
        reply_all: false,
        subject: replySubject,
        ...(cc && cc.length > 0 ? { cc } : {}),
        ...(bcc && bcc.length > 0 ? { bcc } : {}),
        ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
      }),
    })
      .then((r) => r.json())
      .then((json) => {
        if (json?.detail || json?.error) {
          toast.error(`Reply failed: ${json.detail || json.error}`);
          set((state) => ({ mails: state.mails.filter((m) => m.id !== newMail.id) }));
        } else {
          toast.success(scheduledAt ? `Reply scheduled` : `Reply sent to ${originalMail.name}`);
        }
      })
      .catch((err) => {
        console.error("Failed to send reply:", err);
        toast.error("Failed to send reply");
        set((state) => ({ mails: state.mails.filter((m) => m.id !== newMail.id) }));
      });
  },

  scheduleEmailReminder: async (mail, remindAt, note) => {
    const { accounts, selectedAccount } = get();
    const account =
      accounts.find((a) => a.email === mail.account) ||
      (selectedAccount !== "all" ? accounts.find((a) => a.email === selectedAccount) : undefined) ||
      accounts[0];

    if (!account) {
      return { ok: false, error: "No account selected" };
    }

    try {
      const res = await fetch("/api/brain/email-reminders/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email_id: mail.id,
          // toISOString() returns UTC with the trailing Z so the backend doesn't
          // mis-interpret the time as a local-zone value.
          remind_at: remindAt.toISOString(),
          account_id: account.accountId,
          email_subject: mail.subjectOriginal || mail.subject || "",
          note: note ?? "",
        }),
      });
      const json = await res.json().catch(() => ({} as any));
      if (!res.ok || json?.detail || json?.error) {
        return {
          ok: false,
          status: res.status,
          body: json,
          error: json?.detail || json?.error || `HTTP ${res.status}`,
        };
      }
      return { ok: true };
    } catch (err: any) {
      console.error("Failed to schedule reminder:", err);
      return { ok: false, error: err?.message || "Network error" };
    }
  },

  composeMail: (to, subject, body, cc, bcc, fromAccount, userId, tenantId, scheduledAt) => {
    const { accounts, selectedAccount } = get();
    const accountEmail = fromAccount || (selectedAccount !== "all" ? selectedAccount : accounts[0]?.email);
    const account = accounts.find((a) => a.email === accountEmail);

    if (!account) {
      toast.error("No account selected");
      return;
    }

    const RAG_API = "/api/brain";

    // Optimistic: add to local state immediately
    const newMail: Mail = {
      id: uniqueMailId("sent"),
      name: to,
      email: to,
      subject,
      text: body,
      date: new Date().toISOString(),
      read: true,
      labels: autoLabel(subject, body),
      folder: "sent" as MailFolder,
      account: accountEmail,
      ...(cc && cc.length > 0 ? { cc } : {}),
      ...(bcc && bcc.length > 0 ? { bcc } : {})
    };
    set((state) => ({
      mails: [newMail, ...state.mails]
    }));

    // Send via API
    fetch(`${RAG_API}/emails/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        account_id: account.accountId,
        user_id: userId,
        tenant_id: tenantId,
        to: [to],
        subject,
        ...buildBodyParts(body),
        ...(cc && cc.length > 0 ? { cc } : {}),
        ...(bcc && bcc.length > 0 ? { bcc } : {}),
        ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
      }),
    })
      .then((r) => r.json())
      .then((json) => {
        if (json?.detail || json?.error) {
          toast.error(`Send failed: ${json.detail || json.error}`);
          // Remove optimistic mail
          set((state) => ({ mails: state.mails.filter((m) => m.id !== newMail.id) }));
        } else {
          toast.success(scheduledAt ? `Mail scheduled` : `Mail sent to ${to}`);
        }
      })
      .catch((err) => {
        console.error("Failed to send email:", err);
        toast.error("Failed to send email");
        set((state) => ({ mails: state.mails.filter((m) => m.id !== newMail.id) }));
      });
  },

  forwardMail: (originalMail, to, body, subject, cc, bcc, userId, tenantId, scheduledAt) => {
    const { accounts, selectedAccount } = get();
    const accountEmail = originalMail.account || (selectedAccount !== "all" ? selectedAccount : accounts[0]?.email);
    const account = accounts.find((a) => a.email === accountEmail);

    const fwdSubject = subject || `Fwd: ${originalMail.subject.replace(/^Fwd:\s*/i, "")}`;

    // Optimistic: add to local state
    const newMail: Mail = {
      id: uniqueMailId("sent"),
      name: to,
      email: to,
      subject: fwdSubject,
      text: body,
      date: new Date().toISOString(),
      read: true,
      labels: autoLabel(fwdSubject, body),
      folder: "sent" as MailFolder,
      account: accountEmail,
      ...(cc && cc.length > 0 ? { cc } : {}),
      ...(bcc && bcc.length > 0 ? { bcc } : {}),
    };
    set((state) => ({ mails: [newMail, ...state.mails] }));

    if (!account || !userId || !tenantId) {
      toast.success(`Mail forwarded to ${to}`);
      return;
    }

    const RAG_API = "/api/brain";
    const apiFolder = toApiFolder(originalMail.folder);

    fetch(`${RAG_API}/emails/forward`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        account_id: account.accountId,
        user_id: userId,
        tenant_id: tenantId,
        original_uid: Number(originalMail.id),
        folder: apiFolder,
        to: [to],
        ...buildBodyParts(body),
        subject: fwdSubject,
        ...(cc && cc.length > 0 ? { cc } : {}),
        ...(bcc && bcc.length > 0 ? { bcc } : {}),
        ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
      }),
    })
      .then((r) => r.json())
      .then((json) => {
        if (json?.detail || json?.error) {
          toast.error(`Forward failed: ${json.detail || json.error}`);
          set((state) => ({ mails: state.mails.filter((m) => m.id !== newMail.id) }));
        } else {
          toast.success(scheduledAt ? `Forward scheduled` : `Mail forwarded to ${to}`);
        }
      })
      .catch((err) => {
        console.error("Failed to forward email:", err);
        toast.error("Failed to forward email");
        set((state) => ({ mails: state.mails.filter((m) => m.id !== newMail.id) }));
      });
  },

  saveDraft: (to, subject, body, cc, bcc) => {
    const draft: Mail = {
      id: uniqueMailId("draft"),
      name: to || "(pas de destinataire)",
      email: to,
      subject: subject || "(sans objet)",
      text: body,
      date: new Date().toISOString(),
      read: true,
      labels: autoLabel(subject, body),
      folder: "drafts" as MailFolder,
      account: get().selectedAccount,
      ...(cc && cc.length > 0 ? { cc } : {}),
      ...(bcc && bcc.length > 0 ? { bcc } : {})
    };
    set((state) => ({
      mails: [draft, ...state.mails]
    }));
    toast.success("Brouillon enregistré");
  },

  updateDraft: (draftId, updates) => {
    set((state) => ({
      mails: state.mails.map((m) =>
        m.id === draftId
          ? { ...m, ...updates, date: new Date().toISOString(), labels: autoLabel(updates.subject || m.subject, updates.text || m.text) }
          : m
      )
    }));
  },

  deleteDraft: (draftId) => {
    set((state) => ({
      mails: state.mails.filter((m) => m.id !== draftId),
      selectedMail: state.selectedMail?.id === draftId ? null : state.selectedMail
    }));
  },

  sendDraft: (draftId) => {
    const draft = get().mails.find((m) => m.id === draftId);
    if (!draft) return;
    set((state) => ({
      mails: state.mails.map((m) =>
        m.id === draftId
          ? { ...m, id: uniqueMailId("sent"), folder: "sent" as MailFolder }
          : m
      ),
      selectedMail: state.selectedMail?.id === draftId ? null : state.selectedMail
    }));
    toast.success(`Mail envoyé à ${draft.email}`);
  },

  getMailsByFolder: (folder) => {
    const { mails, selectedAccount, selectedLabels } = get();

    // When labels are selected, ignore folder filter — show all mails matching any selected label
    if (selectedLabels.size > 0) {
      const accountFiltered = selectedAccount === "all"
        ? mails
        : mails.filter((m) => m.account === selectedAccount);
      return accountFiltered.filter((m) =>
        m.labels.some((l) => selectedLabels.has(l))
      );
    }

    if (selectedAccount === "all") {
      return mails.filter((m) => m.folder === folder);
    }
    return mails.filter((m) => m.folder === folder && m.account === selectedAccount);
  },

  selectedLabels: new Set<string>(),

  labelMails: [],
  labelTotal: 0,
  labelPage: 1,
  loadingLabel: false,
  loadingMoreLabel: false,

  unreadMails: [],
  unreadTotal: 0,
  unreadPage: 1,
  loadingUnread: false,
  loadingMoreUnread: false,

  toggleLabel: (label, userId, tenantId, lang) => {
    const { selectedLabels, _fetchedLabel } = get();
    const next = new Set(selectedLabels);
    const wasEmpty = next.size === 0;
    const isRemoving = next.has(label);

    if (isRemoving) {
      next.delete(label);
    } else {
      next.add(label);
    }

    // Deselect priority filter when a label is selected
    set({ selectedLabels: next, priorityFilter: "all", priorityMails: [], priorityTotal: 0 });

    if (next.size === 0) {
      // All labels deselected — clear
      set({ labelMails: [], labelTotal: 0, labelPage: 1, _fetchedLabel: undefined });
    } else if ((wasEmpty || (isRemoving && label === _fetchedLabel)) && userId && tenantId) {
      // First label selected OR the fetched label was removed — re-fetch for the first remaining
      const selectedLabel = Array.from(next)[0];
      set({ _fetchedLabel: selectedLabel });
      get().fetchLabelMails(selectedLabel, userId, tenantId, lang);
    }
    // Additional labels toggled — filtering happens in filteredMails (mail.tsx)
  },

  clearLabels: () => set({ selectedLabels: new Set<string>(), labelMails: [], labelTotal: 0, labelPage: 1 }),

  fetchLabelMails: (label, userId, tenantId, lang) => {
    const PAGE_SIZE = 20;
    const RAG_API = "/api/brain";
    const { accounts } = get();
    if (accounts.length === 0) return;
    const account = accounts[0];

    set({ loadingLabel: true, labelMails: [], labelTotal: 0, labelPage: 1 });

    fetch(`${RAG_API}/emails/imap-labels/messages?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&label=${encodeURIComponent(label)}&page=1&limit=${PAGE_SIZE}${lang ? `&lang=${lang}` : ""}`, {
      headers: { accept: "application/json" },
    })
      .then((r) => r.json())
      .then((json) => {
        const messages = json?.data?.messages ?? [];
        const total = json?.data?.total ?? 0;
        const mails: Mail[] = messages.map((m: any): Mail => ({
          id: String(m.uid),
          name: m.from?.name || m.from?.email || "",
          email: m.from?.email || "",
          subject: m.subject || "(no subject)",
          text: m.snippet || m.subject || "",
          subtext: m.body_preview || m.snippet || "",
          subjectOriginal: m.subject_original || undefined,
          subtextOriginal: m.body_preview_original || undefined,
          date: m.date,
          read: m.is_read ?? false,
          labels: parseApiLabels(m.labels, get().imapLabels.map((l) => l.name)),
          folder: "inbox" as MailFolder,
          account: account.email,
          message_id: m.message_id || "",
          in_reply_to: m.in_reply_to || "",
          thread: m.thread || [],
        }));
        set({ labelMails: mails, labelTotal: total, labelPage: 1, loadingLabel: false });
      })
      .catch(() => set({ loadingLabel: false }));
  },

  fetchMoreLabelMails: (userId, tenantId, lang) => {
    const PAGE_SIZE = 20;
    const { selectedLabels, labelMails, labelTotal, labelPage, loadingMoreLabel, accounts } = get();
    if (loadingMoreLabel || labelMails.length >= labelTotal || accounts.length === 0 || selectedLabels.size === 0) return;
    const account = accounts[0];
    const label = Array.from(selectedLabels)[0];
    const nextPage = labelPage + 1;

    set({ loadingMoreLabel: true });

    const RAG_API = "/api/brain";
    fetch(`${RAG_API}/emails/imap-labels/messages?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&label=${encodeURIComponent(label)}&page=${nextPage}&limit=${PAGE_SIZE}${lang ? `&lang=${lang}` : ""}`, {
      headers: { accept: "application/json" },
    })
      .then((r) => r.json())
      .then((json) => {
        const messages = json?.data?.messages ?? [];
        const newMails: Mail[] = messages.map((m: any): Mail => ({
          id: String(m.uid),
          name: m.from?.name || m.from?.email || "",
          email: m.from?.email || "",
          subject: m.subject || "(no subject)",
          text: m.snippet || m.subject || "",
          subtext: m.body_preview || m.snippet || "",
          subjectOriginal: m.subject_original || undefined,
          subtextOriginal: m.body_preview_original || undefined,
          date: m.date,
          read: m.is_read ?? false,
          labels: parseApiLabels(m.labels, get().imapLabels.map((l) => l.name)),
          folder: "inbox" as MailFolder,
          account: account.email,
          message_id: m.message_id || "",
          in_reply_to: m.in_reply_to || "",
          thread: m.thread || [],
        }));
        set((state) => ({
          labelMails: [...state.labelMails, ...newMails],
          labelPage: nextPage,
          loadingMoreLabel: false,
        }));
      })
      .catch(() => set({ loadingMoreLabel: false }));
  },

  fetchUnreadMails: (userId, tenantId, lang) => {
    const PAGE_SIZE = 20;
    const RAG_API = "/api/brain";
    const { accounts, activeFolder } = get();
    if (accounts.length === 0) return;
    const account = accounts[0];
    const apiFolder = toApiFolder(activeFolder);

    set({ loadingUnread: true, unreadMails: [], unreadTotal: 0, unreadPage: 1 });

    fetch(`${RAG_API}/emails/unread?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}&page=1&limit=${PAGE_SIZE}${lang ? `&lang=${lang}` : ""}`, {
      headers: { accept: "application/json" },
    })
      .then((r) => r.json())
      .then((json) => {
        const messages = json?.data?.messages ?? [];
        const total = json?.data?.total ?? 0;
        const mails: Mail[] = messages.map((m: any): Mail => ({
          id: String(m.uid),
          name: m.from?.name || m.from?.email || "",
          email: m.from?.email || "",
          subject: m.subject || "(no subject)",
          text: m.snippet || m.subject || "",
          subtext: m.body_preview || m.snippet || "",
          subjectOriginal: m.subject_original || undefined,
          subtextOriginal: m.body_preview_original || undefined,
          date: m.date,
          read: m.is_read ?? false,
          labels: parseApiLabels(m.labels, get().imapLabels.map((l) => l.name)),
          folder: activeFolder,
          account: account.email,
          message_id: m.message_id || "",
          in_reply_to: m.in_reply_to || "",
          thread: m.thread || [],
        }));
        set({ unreadMails: mails, unreadTotal: total, unreadPage: 1, loadingUnread: false });
      })
      .catch(() => set({ loadingUnread: false }));
  },

  fetchMoreUnreadMails: (userId, tenantId, lang) => {
    const PAGE_SIZE = 20;
    const { unreadMails, unreadTotal, unreadPage, loadingMoreUnread, accounts, activeFolder } = get();
    if (loadingMoreUnread || unreadMails.length >= unreadTotal || accounts.length === 0) return;
    const account = accounts[0];
    const apiFolder = toApiFolder(activeFolder);
    const nextPage = unreadPage + 1;

    set({ loadingMoreUnread: true });

    const RAG_API = "/api/brain";
    fetch(`${RAG_API}/emails/unread?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}&page=${nextPage}&limit=${PAGE_SIZE}${lang ? `&lang=${lang}` : ""}`, {
      headers: { accept: "application/json" },
    })
      .then((r) => r.json())
      .then((json) => {
        const messages = json?.data?.messages ?? [];
        const newMails: Mail[] = messages.map((m: any): Mail => ({
          id: String(m.uid),
          name: m.from?.name || m.from?.email || "",
          email: m.from?.email || "",
          subject: m.subject || "(no subject)",
          text: m.snippet || m.subject || "",
          subtext: m.body_preview || m.snippet || "",
          subjectOriginal: m.subject_original || undefined,
          subtextOriginal: m.body_preview_original || undefined,
          date: m.date,
          read: m.is_read ?? false,
          labels: parseApiLabels(m.labels, get().imapLabels.map((l) => l.name)),
          folder: activeFolder,
          account: account.email,
          message_id: m.message_id || "",
          in_reply_to: m.in_reply_to || "",
          thread: m.thread || [],
        }));
        set((state) => ({
          unreadMails: [...state.unreadMails, ...newMails],
          unreadPage: nextPage,
          loadingMoreUnread: false,
        }));
      })
      .catch(() => set({ loadingMoreUnread: false }));
  },

  mailLabels: initialLabels,

  getLabelsForAccount: () => {
    const { mailLabels, selectedAccount } = get();
    if (selectedAccount === "all") return mailLabels;
    return mailLabels.filter((l) => !l.account || l.account === "all" || l.account === selectedAccount);
  },

  addMailLabel: (label) => {
    const id = label.title.toLowerCase().replace(/\s+/g, "-");
    const account = get().selectedAccount;
    set((state) => ({
      mailLabels: [...state.mailLabels, { ...label, id, account: account !== "all" ? account : undefined }]
    }));
  },

  createLabel: async (name, color, userId, tenantId) => {
    const RAG_API = "/api/brain";
    const { accounts } = get();
    const account = accounts[0];
    if (!account) return;

    const hexColor = TAILWIND_TO_HEX[color] || color;

    try {
      const res = await fetch(`${RAG_API}/emails/labels`, {
        method: "POST",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          account_id: account.accountId,
          user_id: userId,
          tenant_id: tenantId,
          name,
          color: hexColor,
          account_label: account.label || "default",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Failed to create label");

      // Add the new label to imapLabels and apiLabels so it shows immediately
      const created = json.data;
      if (created) {
        set((state) => ({
          imapLabels: [
            ...state.imapLabels,
            { name: created.name, displayName: created.name, total: 0, unread: 0, color: created.color || hexColor },
          ],
          apiLabels: [
            ...state.apiLabels,
            { id: created.id, name: created.name, color: created.color || hexColor },
          ],
          labelColors: { ...state.labelColors, [created.name]: created.color || hexColor },
        }));
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to create label");
    }
  },

  updateMailLabel: (id, updates) => {
    set((state) => {
      const oldLabel = state.mailLabels.find((l) => l.id === id);
      if (!oldLabel) return state;
      const newId = updates.title ? updates.title.toLowerCase().replace(/\s+/g, "-") : id;
      const updatedLabels = state.mailLabels.map((l) =>
        l.id === id ? { ...l, ...updates, id: newId } : l
      );
      // Rename label in all mails if id changed
      const updatedMails = newId !== id
        ? state.mails.map((m) => ({
            ...m,
            labels: m.labels.map((l) => (l === id ? newId : l))
          }))
        : state.mails;
      return { mailLabels: updatedLabels, mails: updatedMails };
    });
  },

  deleteMailLabel: (id) => {
    set((state) => ({
      mailLabels: state.mailLabels.filter((l) => l.id !== id),
      mails: state.mails.map((m) => ({
        ...m,
        labels: m.labels.filter((l) => l !== id)
      })),
      selectedLabels: (() => {
        const next = new Set(state.selectedLabels);
        next.delete(id);
        return next;
      })()
    }));
  },

  toggleMailLabelOnMail: (mailId, label, userId, tenantId) => {
    const { mails, accounts } = get();
    const mail = mails.find((m) => m.id === mailId);
    if (!mail) return;

    const isRemoving = mail.labels.includes(label);
    const delta = isRemoving ? -1 : 1;

    const newLabels = isRemoving
      ? mail.labels.filter((l) => l !== label)
      : [...mail.labels, label];

    // Optimistic local update (mails + imapLabel count)
    set((state) => ({
      mails: state.mails.map((m) =>
        m.id === mailId ? { ...m, labels: newLabels } : m
      ),
      imapLabels: state.imapLabels.map((il) =>
        il.name === label
          ? { ...il, total: Math.max(0, il.total + delta) }
          : il
      ),
    }));

    // Call the correct IMAP API: assign when adding, remove when removing
    const account = accounts.find((a) => a.email === mail.account);
    if (account && userId && tenantId) {
      const RAG_API = "/api/brain";
      const endpoint = isRemoving ? "remove" : "assign";
      fetch(`${RAG_API}/emails/imap-labels/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          account_id: account.accountId,
          user_id: userId,
          tenant_id: tenantId,
          uid: Number(mail.id),
          folder: toApiFolder(mail.folder),
          labels: [label],
        }),
      }).catch(() => {
        // Revert on failure (mails + imapLabel count)
        set((state) => ({
          mails: state.mails.map((m) =>
            m.id === mailId ? { ...m, labels: mail.labels } : m
          ),
          imapLabels: state.imapLabels.map((il) =>
            il.name === label
              ? { ...il, total: Math.max(0, il.total - delta) }
              : il
          ),
        }));
      });
    }
  },

  getFolderCount: (folder) => {
    const { folderCounts, mails, selectedAccount } = get();
    const apiFolder = toApiFolder(folder);
    // Use API counts if available
    if (folderCounts[apiFolder] !== undefined) {
      // Drafts & Trash: show total count (not read/unread semantics)
      if (folder === "drafts" || folder === "trash") return folderCounts[apiFolder].total;
      return folderCounts[apiFolder].unread;
    }
    // Fallback to local count
    if (selectedAccount === "all") {
      return mails.filter((m) => m.folder === folder).length;
    }
    return mails.filter((m) => m.folder === folder && m.account === selectedAccount).length;
  },

  fetchFolderCounts: (userId, tenantId, lang) => {
    const RAG_API = "/api/brain";
    const { accounts } = get();
    if (accounts.length === 0) return;

    // Fetch folder counts for each account and merge
    const fetches = accounts.map((account) =>
      fetch(
        `${RAG_API}/emails/folders?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}${lang ? `&lang=${lang}` : ""}`
      )
        .then((r) => r.json())
        .then((json) => {
          const folders = json?.data?.folders ?? [];
          return folders as { name: string; raw?: string; total?: number; unread?: number }[];
        })
        .catch(() => [] as { name: string; raw?: string; total?: number; unread?: number }[])
    );

    Promise.all(fetches).then((results) => {
      const counts: Record<string, { total: number; unread: number }> = {};
      const perAccountNames: Record<number, Record<string, string>> = {};

      results.forEach((folders, idx) => {
        const accountId = accounts[idx].accountId;
        const accountMap: Record<string, string> = {};

        for (const f of folders) {
          if (f.total === undefined) continue;

          // Detect folder type from raw flags first
          const raw = f.raw?.toLowerCase() || "";
          const nameLower = f.name?.toLowerCase() || "";
          let localFolder = f.name;

          if (nameLower === "inbox" || raw.includes("\\inbox")) localFolder = "INBOX";
          else if (raw.includes("\\drafts") || nameLower.includes("draft") || nameLower.includes("brouillon")) localFolder = "Drafts";
          else if (raw.includes("\\sent") || nameLower.includes("sent") || nameLower.includes("envoy")) localFolder = "Sent";
          else if (raw.includes("\\trash") || nameLower.includes("trash") || nameLower.includes("corbeille") || nameLower.includes("deleted")) localFolder = "Trash";
          else if (raw.includes("\\junk") || nameLower.includes("junk") || nameLower.includes("spam") || nameLower.includes("indésirable")) localFolder = "Junk";
          else if (raw.includes("\\all") || nameLower.includes("archive") || nameLower.includes("all mail")) localFolder = "Archive";

          // Accumulate across accounts
          if (counts[localFolder]) {
            counts[localFolder].total += f.total;
            counts[localFolder].unread += f.unread || 0;
          } else {
            counts[localFolder] = { total: f.total, unread: f.unread || 0 };
          }
          // Store real IMAP folder name per account
          accountMap[localFolder] = f.name;
        }

        perAccountNames[accountId] = accountMap;
      });

      // Archive = All Mail minus INBOX (archived emails don't have INBOX label)
      if (counts["Archive"] && counts["INBOX"]) {
        counts["Archive"] = {
          total: Math.max(0, counts["Archive"].total - counts["INBOX"].total),
          unread: Math.max(0, counts["Archive"].unread - counts["INBOX"].unread),
        };
      }

      // Apply counts to imapLabels so nav shows real total/unread.
      // Reset fetchedFolders (keep only inbox) so that folder switches
      // re-fetch with the now-correct IMAP folder names.
      set((state) => ({
        folderCounts: counts,
        apiFolderNames: perAccountNames,
        fetchedFolders: new Set(
          Array.from(state.fetchedFolders).filter((f) => f === "inbox")
        ),
        imapLabels: state.imapLabels.map((il) => {
          const c = counts[il.name];
          if (c) return { ...il, total: c.total, unread: c.unread };
          return il;
        }),
      }));
    }).catch((err) => {
      console.error("Failed to merge folder counts:", err);
    });
  },

  // Multi-select
  selectedMailIds: new Set<string>(),

  toggleMailSelection: (mailId) => {
    set((state) => {
      const next = new Set(state.selectedMailIds);
      if (next.has(mailId)) next.delete(mailId);
      else next.add(mailId);
      return { selectedMailIds: next };
    });
  },

  selectAllMails: (mailIds) => {
    set({ selectedMailIds: new Set(mailIds) });
  },

  clearMailSelection: () => set({ selectedMailIds: new Set<string>() }),

  archiveSelected: (userId, tenantId) => {
    const { selectedMailIds, mails, accounts, deletingBatch } = get();
    if (selectedMailIds.size === 0 || deletingBatch) return;
    const mailsToArchive = mails.filter((m) => selectedMailIds.has(m.id));
    const count = mailsToArchive.length;
    if (count === 0) return;

    const previousFolders = new Map<string, MailFolder>();
    mailsToArchive.forEach((m) => previousFolders.set(m.id, m.folder));

    // Helper: compute folder count deltas for a set of mails being archived
    const computeCountDeltas = (mailSet: Mail[]) => {
      const deltas: Record<string, { total: number; unread: number }> = {};
      for (const m of mailSet) {
        const src = toApiFolder(m.folder);
        if (!deltas[src]) deltas[src] = { total: 0, unread: 0 };
        deltas[src].total -= 1;
        if (!m.read) deltas[src].unread -= 1;
      }
      deltas["Archive"] = deltas["Archive"] || { total: 0, unread: 0 };
      deltas["Archive"].total += mailSet.length;
      deltas["Archive"].unread += mailSet.filter((m) => !m.read).length;
      return deltas;
    };

    const applyDeltas = (counts: Record<string, { total: number; unread: number }>, deltas: Record<string, { total: number; unread: number }>) => {
      const updated = { ...counts };
      for (const [key, d] of Object.entries(deltas)) {
        if (updated[key]) {
          updated[key] = {
            total: Math.max(0, updated[key].total + d.total),
            unread: Math.max(0, updated[key].unread + d.unread),
          };
        }
      }
      return updated;
    };

    const reverseDeltas = (deltas: Record<string, { total: number; unread: number }>) => {
      const reversed: Record<string, { total: number; unread: number }> = {};
      for (const [key, d] of Object.entries(deltas)) {
        reversed[key] = { total: -d.total, unread: -d.unread };
      }
      return reversed;
    };

    if (userId && tenantId) {
      set({ deletingBatch: true });
      const RAG_API = "/api/brain";

      const requests = mailsToArchive.map((mail) => {
        const account = accounts.find((a) => a.email === mail.account);
        if (!account) return Promise.resolve(false);
        const apiFolder = toApiFolder(mail.folder);
        return fetch(`${RAG_API}/emails/messages/${mail.id}/archive?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}`, {
          method: "POST",
          headers: { accept: "application/json" },
        })
          .then((r) => r.ok)
          .catch(() => false);
      });

      Promise.all(requests).then((results) => {
        const successIds = new Set<string>();
        mailsToArchive.forEach((m, i) => { if (results[i]) successIds.add(m.id); });
        const failCount = count - successIds.size;
        const successMails = mailsToArchive.filter((m) => successIds.has(m.id));
        const deltas = computeCountDeltas(successMails);
        set((state) => ({
          mails: state.mails.map((m) =>
            successIds.has(m.id) ? { ...m, folder: "archive" as MailFolder } : m
          ),
          selectedMail: state.selectedMail && successIds.has(state.selectedMail.id) ? null : state.selectedMail,
          selectedMailIds: new Set<string>(),
          deletingBatch: false,
          folderCounts: applyDeltas(state.folderCounts, deltas),
        }));
        if (successIds.size > 0) toast.success(`${successIds.size} mail(s) archived`, {
          action: {
            label: "Undo",
            onClick: () => {
              set((state) => ({
                mails: state.mails.map((m) =>
                  previousFolders.has(m.id) ? { ...m, folder: previousFolders.get(m.id)! } : m
                ),
                folderCounts: applyDeltas(state.folderCounts, reverseDeltas(deltas)),
              }));
            }
          }
        });
        if (failCount > 0) toast.error(`${failCount} mail(s) failed to archive`);
      });
    } else {
      const deltas = computeCountDeltas(mailsToArchive);
      set((state) => ({
        mails: state.mails.map((m) =>
          selectedMailIds.has(m.id) ? { ...m, folder: "archive" as MailFolder } : m
        ),
        selectedMail: state.selectedMail && selectedMailIds.has(state.selectedMail.id) ? null : state.selectedMail,
        selectedMailIds: new Set<string>(),
        folderCounts: applyDeltas(state.folderCounts, deltas),
      }));
      toast.success(`${count} mail(s) archived`);
    }
  },

  trashSelected: (userId, tenantId) => {
    const { selectedMailIds, mails, accounts, deletingBatch } = get();
    if (selectedMailIds.size === 0 || deletingBatch) return;

    const mailsToDelete = mails.filter((m) => selectedMailIds.has(m.id));
    const count = mailsToDelete.length;

    if (count === 0) return;

    // Compute count deltas for trash operations
    const computeTrashDeltas = (mailSet: Mail[]) => {
      const deltas: Record<string, { total: number; unread: number }> = {};
      for (const m of mailSet) {
        const src = toApiFolder(m.folder);
        if (!deltas[src]) deltas[src] = { total: 0, unread: 0 };
        deltas[src].total -= 1;
        if (!m.read) deltas[src].unread -= 1;
      }
      deltas["Trash"] = deltas["Trash"] || { total: 0, unread: 0 };
      deltas["Trash"].total += mailSet.length;
      return deltas;
    };

    const applyDeltas = (counts: Record<string, { total: number; unread: number }>, deltas: Record<string, { total: number; unread: number }>) => {
      const updated = { ...counts };
      for (const [key, d] of Object.entries(deltas)) {
        if (updated[key]) {
          updated[key] = {
            total: Math.max(0, updated[key].total + d.total),
            unread: Math.max(0, updated[key].unread + d.unread),
          };
        }
      }
      return updated;
    };

    const RAG_API = "/api/brain";

    if (userId && tenantId) {
      set({ deletingBatch: true });

      const deleteRequests = mailsToDelete.map((mail) => {
        const account = accounts.find((a) => a.email === mail.account);
        if (!account) return Promise.resolve(false);
        const apiFolder = toApiFolder(mail.folder);
        return fetch(
          `${RAG_API}/emails/messages/${mail.id}?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}`,
          { method: "DELETE", headers: { accept: "application/json" } }
        )
          .then((r) => r.json())
          .then((json) => !(json?.detail || json?.error))
          .catch(() => false);
      });

      Promise.all(deleteRequests).then((results) => {
        const successIds = new Set<string>();
        mailsToDelete.forEach((m, i) => {
          if (results[i]) successIds.add(m.id);
        });
        const failCount = count - successIds.size;
        const successMails = mailsToDelete.filter((m) => successIds.has(m.id));
        const deltas = computeTrashDeltas(successMails);
        set((state) => ({
          mails: state.mails.filter((m) => !successIds.has(m.id)),
          selectedMail: state.selectedMail && successIds.has(state.selectedMail.id) ? null : state.selectedMail,
          selectedMailIds: new Set<string>(),
          deletingBatch: false,
          folderCounts: applyDeltas(state.folderCounts, deltas),
        }));
        if (successIds.size > 0) toast.success(`${successIds.size} mail(s) deleted`);
        if (failCount > 0) toast.error(`${failCount} mail(s) failed to delete`);
      });
    } else {
      // No API credentials — just remove locally
      const deltas = computeTrashDeltas(mailsToDelete);
      set((state) => ({
        mails: state.mails.filter((m) => !selectedMailIds.has(m.id)),
        selectedMail: state.selectedMail && selectedMailIds.has(state.selectedMail.id) ? null : state.selectedMail,
        selectedMailIds: new Set<string>(),
        folderCounts: applyDeltas(state.folderCounts, deltas),
      }));
      toast.success(`${count} mail(s) deleted`);
    }
  },

  junkSelected: (userId, tenantId) => {
    const { selectedMailIds, mails, accounts, deletingBatch } = get();
    if (selectedMailIds.size === 0 || deletingBatch) return;
    const mailsToJunk = mails.filter((m) => selectedMailIds.has(m.id));
    const count = mailsToJunk.length;
    if (count === 0) return;

    const previousFolders = new Map<string, MailFolder>();
    mailsToJunk.forEach((m) => previousFolders.set(m.id, m.folder));

    if (userId && tenantId) {
      set({ deletingBatch: true });
      const RAG_API = "/api/brain";

      const requests = mailsToJunk.map((mail) => {
        const account = accounts.find((a) => a.email === mail.account);
        if (!account) return Promise.resolve(false);
        const fromFolder = toApiFolder(mail.folder);
        return fetch(`${RAG_API}/emails/messages/${mail.id}/move?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&from_folder=${fromFolder}&to_folder=${encodeURIComponent("[Gmail]/Spam")}`, {
          method: "POST",
          headers: { accept: "application/json" },
        })
          .then((r) => r.ok)
          .catch(() => false);
      });

      Promise.all(requests).then((results) => {
        const successIds = new Set<string>();
        mailsToJunk.forEach((m, i) => { if (results[i]) successIds.add(m.id); });
        const failCount = count - successIds.size;
        set((state) => ({
          mails: state.mails.map((m) =>
            successIds.has(m.id) ? { ...m, folder: "junk" as MailFolder } : m
          ),
          selectedMail: state.selectedMail && successIds.has(state.selectedMail.id) ? null : state.selectedMail,
          selectedMailIds: new Set<string>(),
          deletingBatch: false,
        }));
        if (successIds.size > 0) toast.success(`${successIds.size} mail(s) marked as junk`, {
          action: {
            label: "Undo",
            onClick: () => {
              set((state) => ({
                mails: state.mails.map((m) =>
                  previousFolders.has(m.id) ? { ...m, folder: previousFolders.get(m.id)! } : m
                )
              }));
            }
          }
        });
        if (failCount > 0) toast.error(`${failCount} mail(s) failed to move to junk`);
      });
    } else {
      set((state) => ({
        mails: state.mails.map((m) =>
          selectedMailIds.has(m.id) ? { ...m, folder: "junk" as MailFolder } : m
        ),
        selectedMail: state.selectedMail && selectedMailIds.has(state.selectedMail.id) ? null : state.selectedMail,
        selectedMailIds: new Set<string>()
      }));
      toast.success(`${count} mail(s) marked as junk`);
    }
  },

  markSelectedAsRead: (userId, tenantId) => {
    const { selectedMailIds, mails, accounts, deletingBatch } = get();
    if (selectedMailIds.size === 0 || deletingBatch) return;

    const selectedMails = mails.filter((m) => selectedMailIds.has(m.id) && !m.read);
    const count = selectedMailIds.size;

    if (userId && tenantId && selectedMails.length > 0) {
      set({ deletingBatch: true });
      const RAG_API = "/api/brain";

      const requests = selectedMails.map((mail) => {
        const account = accounts.find((a) => a.email === mail.account);
        if (!account) return Promise.resolve(false);
        const apiFolder = toApiFolder(mail.folder);
        return fetch(
          `${RAG_API}/emails/messages/${mail.id}/read?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}&read=true`,
          { method: "POST", headers: { accept: "application/json" } }
        )
          .then((r) => r.ok)
          .catch(() => false);
      });

      Promise.all(requests).then((results) => {
        const successIds = new Set<string>();
        selectedMails.forEach((m, i) => { if (results[i]) successIds.add(m.id); });
        const failCount = selectedMails.length - successIds.size;

        const unreadByFolder: Record<string, number> = {};
        selectedMails.filter((m) => successIds.has(m.id)).forEach((m) => {
          const apiFolder = toApiFolder(m.folder);
          unreadByFolder[apiFolder] = (unreadByFolder[apiFolder] || 0) + 1;
        });

        set((state) => {
          const newCounts = { ...state.folderCounts };
          for (const [folder, cnt] of Object.entries(unreadByFolder)) {
            if (newCounts[folder]) {
              newCounts[folder] = { ...newCounts[folder], unread: Math.max(0, newCounts[folder].unread - cnt) };
            }
          }
          return {
            mails: state.mails.map((m) => successIds.has(m.id) ? { ...m, read: true } : m),
            selectedMailIds: new Set<string>(),
            folderCounts: newCounts,
            deletingBatch: false,
          };
        });
        if (successIds.size > 0) toast.success(`${successIds.size} mail(s) marked as read`);
        if (failCount > 0) toast.error(`${failCount} mail(s) failed`);
      });
    } else {
      set((state) => ({
        mails: state.mails.map((m) => selectedMailIds.has(m.id) ? { ...m, read: true } : m),
        selectedMailIds: new Set<string>(),
      }));
      toast.success(`${count} mail(s) marked as read`);
    }
  },

  markSelectedAsUnread: (userId, tenantId) => {
    const { selectedMailIds, mails, accounts, deletingBatch } = get();
    if (selectedMailIds.size === 0 || deletingBatch) return;

    const selectedMails = mails.filter((m) => selectedMailIds.has(m.id) && m.read);
    const count = selectedMailIds.size;

    if (userId && tenantId && selectedMails.length > 0) {
      set({ deletingBatch: true });
      const RAG_API = "/api/brain";

      const requests = selectedMails.map((mail) => {
        const account = accounts.find((a) => a.email === mail.account);
        if (!account) return Promise.resolve(false);
        const apiFolder = toApiFolder(mail.folder);
        return fetch(
          `${RAG_API}/emails/messages/${mail.id}/read?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${apiFolder}&read=false`,
          { method: "POST", headers: { accept: "application/json" } }
        )
          .then((r) => r.ok)
          .catch(() => false);
      });

      Promise.all(requests).then((results) => {
        const successIds = new Set<string>();
        selectedMails.forEach((m, i) => { if (results[i]) successIds.add(m.id); });
        const failCount = selectedMails.length - successIds.size;

        const readByFolder: Record<string, number> = {};
        selectedMails.filter((m) => successIds.has(m.id)).forEach((m) => {
          const apiFolder = toApiFolder(m.folder);
          readByFolder[apiFolder] = (readByFolder[apiFolder] || 0) + 1;
        });

        set((state) => {
          const newCounts = { ...state.folderCounts };
          for (const [folder, cnt] of Object.entries(readByFolder)) {
            if (newCounts[folder]) {
              newCounts[folder] = { ...newCounts[folder], unread: newCounts[folder].unread + cnt };
            }
          }
          return {
            mails: state.mails.map((m) => successIds.has(m.id) ? { ...m, read: false } : m),
            selectedMailIds: new Set<string>(),
            folderCounts: newCounts,
            deletingBatch: false,
          };
        });
        if (successIds.size > 0) toast.success(`${successIds.size} mail(s) marked as unread`);
        if (failCount > 0) toast.error(`${failCount} mail(s) failed`);
      });
    } else {
      set((state) => ({
        mails: state.mails.map((m) => selectedMailIds.has(m.id) ? { ...m, read: false } : m),
        selectedMailIds: new Set<string>(),
      }));
      toast.success(`${count} mail(s) marked as unread`);
    }
  },

  getSelectedMails: () => {
    const { selectedMailIds, mails } = get();
    return mails.filter((m) => selectedMailIds.has(m.id));
  },

  // Thread / conversation
  threadMessages: [],
  loadingThread: false,
  clearThread: () => set({ threadMessages: [], loadingThread: false }),
  fetchThreadMessages: (mail, userId, tenantId, lang) => {
    const thread = mail.thread;
    console.log("[fetchThreadMessages] called for mail", mail.id, "thread=", thread);
    if (!thread || thread.length === 0) {
      console.log("[fetchThreadMessages] No thread data, clearing");
      set({ threadMessages: [], loadingThread: false });
      return;
    }

    const { accounts } = get();
    const account = accounts.find((a) => a.email === mail.account);
    console.log("[fetchThreadMessages] account=", account?.email, "mail.account=", mail.account);
    if (!account) {
      console.log("[fetchThreadMessages] No account found, clearing");
      set({ threadMessages: [], loadingThread: false });
      return;
    }

    const RAG_API = "/api/brain";
    const langParam = lang && lang !== "original" ? `&lang=${lang}` : "";
    const parentFolder = toApiFolder(mail.folder);

    set({ loadingThread: true });

    const fetches = thread.map((entry) => {
      // Use the folder from the thread entry, fall back to parent mail's folder
      const folder = entry.folder || parentFolder;
      const folderParam = encodeURIComponent(folder);
      return fetch(
        `${RAG_API}/emails/messages/${entry.uid}?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&folder=${folderParam}${langParam}`
      )
        .then((r) => r.json())
        .then((json) => {
          const msg = json?.data;
          if (!msg) return null;
          return {
            id: String(msg.uid ?? entry.uid),
            name: msg.from?.name || msg.from?.email || "",
            email: msg.from?.email || "",
            subject: msg.subject || "(no subject)",
            text: msg.body_text_translated || msg.body_text_extracted || msg.body_text || msg.snippet || "",
            bodyTextTranslated: typeof msg.body_text_translated === "string" && msg.body_text_translated.trim() ? msg.body_text_translated : undefined,
            bodyTextOriginal: msg.body_text_extracted || msg.body_text || "",
            bodyHtml: msg.body_html || undefined,
            date: msg.date,
            read: msg.is_read ?? true,
            labels: parseApiLabels(msg.labels, get().imapLabels.map((l) => l.name)),
            folder: mail.folder,
            account: mail.account,
            avatar: msg.from?.avatar,
            cc: msg.cc?.map((c: any) => c.email).filter(Boolean) || [],
            message_id: msg.message_id || "",
            in_reply_to: msg.in_reply_to || "",
            thread: msg.thread || [],
          } as Mail;
        })
        .catch((err) => {
          console.error(`Failed to fetch thread message uid=${entry.uid}:`, err);
          return null;
        });
    });

    Promise.all(fetches).then((results) => {
      console.log("[fetchThreadMessages] Raw results:", results);
      const messages = results.filter(Boolean) as Mail[];
      // Sort chronologically (oldest first)
      messages.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      console.log("[fetchThreadMessages] Final thread messages:", messages.length, messages.map(m => m.id));
      set({ threadMessages: messages, loadingThread: false });
    });
  },

  // Tones
  emailTones: [],
  emailTonesFetched: false,
  emailTonesLang: null,
  loadingTones: false,
  fetchEmailTones: (userId, tenantId, lang) => {
    const state = get();
    const currentLang = lang ?? null;
    if (state.emailTonesFetched && state.emailTonesLang === currentLang) return;
    set({ loadingTones: true });
    const RAG_API = "/api/brain";
    const langParam = lang ? `&lang=${lang}` : "";
    fetch(`${RAG_API}/emails/tones?user_id=${userId}&tenant_id=${tenantId}${langParam}`)
      .then((r) => r.json())
      .then((json) => {
        const raw = json?.data?.tones ?? json?.data ?? json?.tones ?? [];
        const list = Array.isArray(raw) ? raw : [];
        const tones: EmailTone[] = list.map((t: any) => ({
          id: t.id,
          name: t.name || t.label || "",
          label: t.label || t.name || "",
          icon: t.icon || "file-text",
          emoji: ICON_TO_EMOJI[t.icon] || t.icon || "📄",
          tone_id: t.preferences?.tone_id ?? t.id,
        }));
        set({ emailTones: tones, emailTonesFetched: true, emailTonesLang: currentLang, loadingTones: false });
      })
      .catch(() => set({ emailTonesFetched: true, emailTonesLang: currentLang, loadingTones: false }));
  },

  // Email types
  emailTypes: [],
  emailTypesFetched: false,
  emailTypesLang: null,
  fetchEmailTypes: (lang) => {
    const state = get();
    const currentLang = lang ?? null;
    if (state.emailTypesFetched && state.emailTypesLang === currentLang) return;
    const RAG_API = "/api/brain";
    const langParam = lang ? `?lang=${lang}` : "";
    fetch(`${RAG_API}/emails/types${langParam}`)
      .then((r) => r.json())
      .then((json) => {
        const types: EmailType[] = (json?.data?.types ?? []).map((t: any) => ({
          id: t.id,
          name: t.name || "",
          label: t.label || t.name || "",
          icon: t.icon || "📄",
          description: t.description || "",
          prompt_hint: t.prompt_hint || "",
        }));
        set({ emailTypes: types, emailTypesFetched: true, emailTypesLang: currentLang });
      })
      .catch(() => set({ emailTypesFetched: true, emailTypesLang: currentLang }));
  },

  fetchLabels: async (userId, tenantId) => {
    const RAG_API = "/api/brain";
    try {
      const res = await fetch(`${RAG_API}/emails/labels?user_id=${userId}&tenant_id=${tenantId}`, {
        headers: { accept: "application/json" },
      });
      const json = await res.json();
      if (!res.ok) return;
      const labels = json?.data?.labels ?? [];
      if (!Array.isArray(labels)) return;
      const colors: Record<string, string> = {};
      const apiLabels: ApiLabel[] = [];
      labels.forEach((l: any) => {
        if (l.name && l.color) colors[l.name] = l.color;
        if (l.id && l.name) apiLabels.push({ id: l.id, name: l.name, color: l.color || "" });
      });
      set({ labelColors: colors, apiLabels });
      // Apply colors to already-fetched imapLabels
      set((state) => ({
        imapLabels: state.imapLabels.map((il) => ({
          ...il,
          color: colors[il.name] || il.color,
        })),
      }));
    } catch {
      // silently fail
    }
  },

  updateLabel: async (labelId, name, color, userId, tenantId) => {
    const RAG_API = "/api/brain";
    try {
      const res = await fetch(`${RAG_API}/emails/labels/${labelId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({ name, color }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Failed to update label");
      const updated = json.data;
      if (updated) {
        set((state) => {
          const oldLabel = state.apiLabels.find((l) => l.id === labelId);
          const oldName = oldLabel?.name;
          const newColors = { ...state.labelColors };
          if (oldName && oldName !== updated.name) delete newColors[oldName];
          newColors[updated.name] = updated.color;
          return {
            apiLabels: state.apiLabels.map((l) =>
              l.id === labelId ? { id: updated.id, name: updated.name, color: updated.color } : l
            ),
            labelColors: newColors,
            imapLabels: state.imapLabels.map((il) =>
              il.name === oldName
                ? { ...il, name: updated.name, displayName: updated.name, color: updated.color }
                : il
            ),
          };
        });
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update label");
    }
  },

  deleteLabel: async (labelId, userId, tenantId) => {
    const RAG_API = "/api/brain";
    try {
      const res = await fetch(`${RAG_API}/emails/labels/${labelId}`, {
        method: "DELETE",
        headers: { accept: "application/json" },
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.message || "Failed to delete label");
      }
      set((state) => {
        const removed = state.apiLabels.find((l) => l.id === labelId);
        const newColors = { ...state.labelColors };
        if (removed?.name) delete newColors[removed.name];
        return {
          apiLabels: state.apiLabels.filter((l) => l.id !== labelId),
          labelColors: newColors,
          imapLabels: state.imapLabels.filter((il) => il.name !== removed?.name),
        };
      });
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete label");
    }
  },

  // IMAP labels
  imapLabels: [],
  imapLabelsFetched: false,
  fetchImapLabels: (userId, tenantId, lang) => {
    if (get().imapLabelsFetched) return;
    const { accounts } = get();
    if (accounts.length === 0) return;

    const RAG_API = "/api/brain";
    const langParam = lang ? `&lang=${lang}` : "";

    const fetches = accounts.map((account) =>
      fetch(`${RAG_API}/emails/imap-labels?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}${langParam}`)
        .then((r) => r.json())
        .then((json) => {
          const labels = json?.data?.labels ?? json?.data ?? [];
          if (!Array.isArray(labels)) return [] as ImapLabel[];
          return labels
            .map((l: any): ImapLabel => {
              // API may return plain strings or objects
              if (typeof l === "string") {
                return { name: l, displayName: l, total: 0, unread: 0 };
              }
              return {
                name: l.name || l.label || "",
                displayName: l.display_name || l.label || l.name || "",
                total: l.total ?? l.messages ?? 0,
                unread: l.unread ?? 0,
              };
            })
            .filter((l) => {
              // Exclude INBOX, [Gmail]/*, and empty names
              if (!l.name.trim()) return false;
              if (l.name.startsWith("[")) return false;
              if (l.name === "INBOX" || l.name.startsWith("INBOX.") || l.name.startsWith("INBOX/")) return false;
              return true;
            });
        })
        .catch(() => [] as ImapLabel[])
    );

    Promise.all(fetches).then((results) => {
      // Merge and deduplicate by name
      const map = new Map<string, ImapLabel>();
      const { labelColors } = get();
      results.flat().forEach((l) => {
        const existing = map.get(l.name);
        if (existing) {
          existing.total += l.total;
          existing.unread += l.unread;
        } else {
          map.set(l.name, { ...l, color: labelColors[l.name] || undefined });
        }
      });
      set({ imapLabels: Array.from(map.values()), imapLabelsFetched: true });
    });
  },

  renameImapLabel: async (oldName, newName, userId, tenantId) => {
    const RAG_API = "/api/brain";
    const { accounts } = get();
    const account = accounts[0];
    if (!account) return;

    // Optimistic update
    set((state) => ({
      imapLabels: state.imapLabels.map((il) =>
        il.name === oldName ? { ...il, name: newName, displayName: newName } : il
      ),
      mails: state.mails.map((m) =>
        m.labels.includes(oldName)
          ? { ...m, labels: m.labels.map((l) => (l === oldName ? newName : l)) }
          : m
      ),
    }));

    try {
      const res = await fetch(`${RAG_API}/emails/imap-labels/rename?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&old_name=${encodeURIComponent(oldName)}&new_name=${encodeURIComponent(newName)}`, {
        method: "PUT",
        headers: { accept: "application/json" },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Failed to rename label");
      toast.success(json?.message || `Label renamed: '${oldName}' → '${newName}'`);
    } catch (err: any) {
      // Revert on failure
      set((state) => ({
        imapLabels: state.imapLabels.map((il) =>
          il.name === newName ? { ...il, name: oldName, displayName: oldName } : il
        ),
        mails: state.mails.map((m) =>
          m.labels.includes(newName)
            ? { ...m, labels: m.labels.map((l) => (l === newName ? oldName : l)) }
            : m
        ),
      }));
      toast.error(err?.message || "Failed to rename label");
    }
  },

  deleteImapLabel: async (labelName, userId, tenantId) => {
    const RAG_API = "/api/brain";
    const { accounts } = get();
    const account = accounts[0];
    if (!account) return;

    // Save for revert
    const previousImapLabels = get().imapLabels;

    // Optimistic update — remove label from list and from mails
    set((state) => ({
      imapLabels: state.imapLabels.filter((il) => il.name !== labelName),
      mails: state.mails.map((m) =>
        m.labels.includes(labelName)
          ? { ...m, labels: m.labels.filter((l) => l !== labelName) }
          : m
      ),
      selectedLabels: new Set(Array.from(state.selectedLabels).filter((l) => l !== labelName)),
    }));

    try {
      const res = await fetch(`${RAG_API}/emails/imap-labels?account_id=${account.accountId}&user_id=${userId}&tenant_id=${tenantId}&label_name=${encodeURIComponent(labelName)}`, {
        method: "DELETE",
        headers: { accept: "application/json" },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Failed to delete label");
      toast.success(json?.message || `Label '${labelName}' deleted`);
    } catch (err: any) {
      // Revert on failure
      set({ imapLabels: previousImapLabels });
      toast.error(err?.message || "Failed to delete label");
    }
  },
}));
