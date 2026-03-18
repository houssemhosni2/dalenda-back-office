import { create } from "zustand";
import { Mail, MailFolder, mails as initialMails, autoLabel } from "./data";
import { toast } from "sonner";

let mailIdCounter = 0;
function uniqueMailId(prefix: string) {
  return `${prefix}-${Date.now()}-${++mailIdCounter}`;
}

export type MailLabel = {
  id: string;
  title: string;
  color: string;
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
  label: string;
  email: string;
  provider: "gmail" | "outlook" | "imap";
  readOnly: boolean
};

const initialAccounts: MailAccount[] = [
  { label: "Alicia Koch", email: "test@example.com", provider: "gmail", readOnly: false },
  { label: "Tboy Belhome", email: "toby@gmail.com", provider: "gmail", readOnly: false },
  { label: "Alice Math", email: "alice@apple.com", provider: "imap", readOnly: true }
];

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
  setSelectedMail: (mail: Mail | null) => void;
  setActiveFolder: (folder: MailFolder) => void;
  archiveMail: (mailId: string) => void;
  trashMail: (mailId: string) => void;
  junkMail: (mailId: string) => void;
  markAsUnread: (mailId: string) => void;
  markAsRead: (mailId: string) => void;
  sendReply: (originalMail: Mail, text: string, cc?: string[], bcc?: string[]) => void;
  composeMail: (to: string, subject: string, body: string, cc?: string[], bcc?: string[]) => void;
  saveDraft: (to: string, subject: string, body: string, cc?: string[], bcc?: string[]) => void;
  updateDraft: (draftId: string, updates: Partial<Pick<Mail, "name" | "email" | "subject" | "text" | "cc" | "bcc">>) => void;
  deleteDraft: (draftId: string) => void;
  sendDraft: (draftId: string) => void;
  selectedLabels: Set<string>;
  toggleLabel: (label: string) => void;
  clearLabels: () => void;
  mailLabels: MailLabel[];
  addMailLabel: (label: Omit<MailLabel, "id">) => void;
  updateMailLabel: (id: string, updates: Partial<Pick<MailLabel, "title" | "color">>) => void;
  deleteMailLabel: (id: string) => void;
  getMailsByFolder: (folder: MailFolder) => Mail[];
  getFolderCount: (folder: MailFolder) => number;
  // Multi-select
  selectedMailIds: Set<string>;
  toggleMailSelection: (mailId: string) => void;
  selectAllMails: (mailIds: string[]) => void;
  clearMailSelection: () => void;
  archiveSelected: () => void;
  trashSelected: () => void;
  junkSelected: () => void;
  markSelectedAsRead: () => void;
  markSelectedAsUnread: () => void;
  getSelectedMails: () => Mail[];
};

export const useMailStore = create<MailStore>((set, get) => ({
  mails: initialMails,
  selectedMail: null,
  activeFolder: "inbox",
  accounts: initialAccounts,
  selectedAccount: initialAccounts[0].email,
  readOnly:false,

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

  setSelectedMail: (mail) => {
    set((state) => ({
      selectedMail: mail,
      mails: mail
        ? state.mails.map((m) => (m.id === mail.id ? { ...m, read: true } : m))
        : state.mails
    }));
  },

  setActiveFolder: (folder) => set({ activeFolder: folder, selectedMail: null }),

  archiveMail: (mailId) => {
    const previousFolder = get().mails.find((m) => m.id === mailId)?.folder;
    set((state) => ({
      mails: state.mails.map((m) => (m.id === mailId ? { ...m, folder: "archive" as MailFolder } : m)),
      selectedMail: state.selectedMail?.id === mailId ? null : state.selectedMail
    }));
    toast.success("Mail moved to archive", {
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

  trashMail: (mailId) => {
    const previousFolder = get().mails.find((m) => m.id === mailId)?.folder;
    set((state) => ({
      mails: state.mails.map((m) => (m.id === mailId ? { ...m, folder: "trash" as MailFolder } : m)),
      selectedMail: state.selectedMail?.id === mailId ? null : state.selectedMail
    }));
    toast.success("Mail moved to trash", {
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

  junkMail: (mailId) => {
    const previousFolder = get().mails.find((m) => m.id === mailId)?.folder;
    set((state) => ({
      mails: state.mails.map((m) => (m.id === mailId ? { ...m, folder: "junk" as MailFolder } : m)),
      selectedMail: state.selectedMail?.id === mailId ? null : state.selectedMail
    }));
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

  markAsUnread: (mailId) => {
    set((state) => ({
      mails: state.mails.map((m) => (m.id === mailId ? { ...m, read: false } : m)),
      selectedMail:
        state.selectedMail?.id === mailId
          ? { ...state.selectedMail, read: false }
          : state.selectedMail
    }));
    toast.success("Marked as unread");
  },

  markAsRead: (mailId) => {
    set((state) => ({
      mails: state.mails.map((m) => (m.id === mailId ? { ...m, read: true } : m)),
      selectedMail:
        state.selectedMail?.id === mailId
          ? { ...state.selectedMail, read: true }
          : state.selectedMail
    }));
  },

  sendReply: (originalMail, text, cc, bcc) => {
    const newMail: Mail = {
      id: uniqueMailId("sent"),
      name: originalMail.name,
      avatar: originalMail.avatar,
      email: originalMail.email,
      subject: `Re: ${originalMail.subject.replace(/^Re:\s*/i, "")}`,
      text,
      date: new Date().toISOString(),
      read: true,
      labels: autoLabel(`Re: ${originalMail.subject}`, text),
      folder: "sent" as MailFolder,
      account: get().selectedAccount,
      ...(cc && cc.length > 0 ? { cc } : {}),
      ...(bcc && bcc.length > 0 ? { bcc } : {})
    };
    set((state) => ({
      mails: [newMail, ...state.mails]
    }));
    toast.success(`Reply sent to ${originalMail.name}`);
  },

  composeMail: (to, subject, body, cc, bcc) => {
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
      account: get().selectedAccount,
      ...(cc && cc.length > 0 ? { cc } : {}),
      ...(bcc && bcc.length > 0 ? { bcc } : {})
    };
    set((state) => ({
      mails: [newMail, ...state.mails]
    }));
    toast.success(`Mail sent to ${to}`);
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
    const { mails, selectedAccount } = get();
    if (selectedAccount === "all") {
      return mails.filter((m) => m.folder === folder);
    }
    return mails.filter((m) => m.folder === folder && m.account === selectedAccount);
  },

  selectedLabels: new Set<string>(),

  toggleLabel: (label) => {
    set((state) => {
      const next = new Set(state.selectedLabels);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return { selectedLabels: next };
    });
  },

  clearLabels: () => set({ selectedLabels: new Set<string>() }),

  mailLabels: initialLabels,

  addMailLabel: (label) => {
    const id = label.title.toLowerCase().replace(/\s+/g, "-");
    set((state) => ({
      mailLabels: [...state.mailLabels, { ...label, id }]
    }));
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

  getFolderCount: (folder) => {
    const { mails, selectedAccount } = get();
    if (selectedAccount === "all") {
      return mails.filter((m) => m.folder === folder).length;
    }
    return mails.filter((m) => m.folder === folder && m.account === selectedAccount).length;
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

  archiveSelected: () => {
    const { selectedMailIds, mails } = get();
    if (selectedMailIds.size === 0) return;
    const previousFolders = new Map<string, MailFolder>();
    mails.forEach((m) => {
      if (selectedMailIds.has(m.id)) previousFolders.set(m.id, m.folder);
    });
    set((state) => ({
      mails: state.mails.map((m) =>
        selectedMailIds.has(m.id) ? { ...m, folder: "archive" as MailFolder } : m
      ),
      selectedMail: state.selectedMail && selectedMailIds.has(state.selectedMail.id) ? null : state.selectedMail,
      selectedMailIds: new Set<string>()
    }));
    toast.success(`${selectedMailIds.size} mail(s) archived`, {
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
  },

  trashSelected: () => {
    const { selectedMailIds, mails } = get();
    if (selectedMailIds.size === 0) return;
    const previousFolders = new Map<string, MailFolder>();
    mails.forEach((m) => {
      if (selectedMailIds.has(m.id)) previousFolders.set(m.id, m.folder);
    });
    set((state) => ({
      mails: state.mails.map((m) =>
        selectedMailIds.has(m.id) ? { ...m, folder: "trash" as MailFolder } : m
      ),
      selectedMail: state.selectedMail && selectedMailIds.has(state.selectedMail.id) ? null : state.selectedMail,
      selectedMailIds: new Set<string>()
    }));
    toast.success(`${selectedMailIds.size} mail(s) deleted`, {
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
  },

  junkSelected: () => {
    const { selectedMailIds, mails } = get();
    if (selectedMailIds.size === 0) return;
    const previousFolders = new Map<string, MailFolder>();
    mails.forEach((m) => {
      if (selectedMailIds.has(m.id)) previousFolders.set(m.id, m.folder);
    });
    set((state) => ({
      mails: state.mails.map((m) =>
        selectedMailIds.has(m.id) ? { ...m, folder: "junk" as MailFolder } : m
      ),
      selectedMail: state.selectedMail && selectedMailIds.has(state.selectedMail.id) ? null : state.selectedMail,
      selectedMailIds: new Set<string>()
    }));
    toast.success(`${selectedMailIds.size} mail(s) marked as junk`, {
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
  },

  markSelectedAsRead: () => {
    const { selectedMailIds } = get();
    if (selectedMailIds.size === 0) return;
    set((state) => ({
      mails: state.mails.map((m) =>
        selectedMailIds.has(m.id) ? { ...m, read: true } : m
      ),
      selectedMailIds: new Set<string>()
    }));
    toast.success(`${selectedMailIds.size} mail(s) marked as read`);
  },

  markSelectedAsUnread: () => {
    const { selectedMailIds } = get();
    if (selectedMailIds.size === 0) return;
    set((state) => ({
      mails: state.mails.map((m) =>
        selectedMailIds.has(m.id) ? { ...m, read: false } : m
      ),
      selectedMailIds: new Set<string>()
    }));
    toast.success(`${selectedMailIds.size} mail(s) marked as unread`);
  },

  getSelectedMails: () => {
    const { selectedMailIds, mails } = get();
    return mails.filter((m) => selectedMailIds.has(m.id));
  }
}));
