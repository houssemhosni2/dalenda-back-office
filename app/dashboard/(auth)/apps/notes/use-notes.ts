import { create } from "zustand";
import { arrayMove } from "@dnd-kit/sortable";
import { Note, NoteLabel, NoteFolder } from "./types";
import { notes as initialNotes, noteLabels as initialLabels } from "./data";

const systemFolders: NoteFolder[] = [
  { id: "notes", title: "Notes" },
  { id: "archive", title: "Archive" },
];

type NotesStore = {
  notes: Note[];
  labels: NoteLabel[];
  folders: NoteFolder[];
  activeView: string;
  activeLabels: number[];
  setActiveView: (view: string) => void;
  toggleLabel: (labelId: number) => void;
  addNote: (note: Omit<Note, "id" | "folder">) => void;
  updateNote: (id: number, updates: Partial<Note>) => void;
  deleteNote: (id: number) => void;
  archiveNote: (id: number) => void;
  moveNoteToFolder: (id: number, folder: string) => void;
  addLabel: (label: Omit<NoteLabel, "id">) => void;
  updateLabel: (id: number, updates: Partial<NoteLabel>) => void;
  deleteLabel: (id: number) => void;
  reorderNotes: (activeId: number, overId: number) => void;
  addFolder: (folder: Omit<NoteFolder, "id">) => void;
  updateFolder: (id: string, updates: Partial<Pick<NoteFolder, "title">>) => void;
  deleteFolder: (id: string) => void;
};

export const useNotesStore = create<NotesStore>((set) => ({
  notes: initialNotes,
  labels: initialLabels,
  folders: systemFolders,
  activeView: "notes",
  activeLabels: [],
  setActiveView: (view) => set({ activeView: view }),
  toggleLabel: (labelId) =>
    set((state) => ({
      activeLabels: state.activeLabels.includes(labelId)
        ? state.activeLabels.filter((id) => id !== labelId)
        : [...state.activeLabels, labelId],
    })),

  addNote: (note) =>
    set((state) => {
      const maxId = state.notes.reduce((max, n) => Math.max(max, n.id), 0);
      return {
        notes: [{ ...note, id: maxId + 1, folder: "notes" }, ...state.notes],
      };
    }),

  updateNote: (id, updates) =>
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...updates } : n)),
    })),

  deleteNote: (id) =>
    set((state) => ({
      notes: state.notes.filter((n) => n.id !== id),
    })),

  archiveNote: (id) =>
    set((state) => ({
      notes: state.notes.map((n) =>
        n.id === id ? { ...n, folder: n.folder === "archive" ? "notes" : "archive" } : n
      ),
    })),

  moveNoteToFolder: (id, folder) =>
    set((state) => ({
      notes: state.notes.map((n) =>
        n.id === id ? { ...n, folder } : n
      ),
    })),

  addLabel: (label) =>
    set((state) => {
      const maxId = state.labels.reduce((max, l) => Math.max(max, l.id), 0);
      return {
        labels: [...state.labels, { ...label, id: maxId + 1 }],
      };
    }),

  updateLabel: (id, updates) =>
    set((state) => ({
      labels: state.labels.map((l) => (l.id === id ? { ...l, ...updates } : l)),
    })),

  deleteLabel: (id) =>
    set((state) => ({
      labels: state.labels.filter((l) => l.id !== id),
      notes: state.notes.map((n) => ({
        ...n,
        labels: n.labels.filter((lid) => lid !== id),
      })),
    })),

  reorderNotes: (activeId, overId) =>
    set((state) => {
      const oldIndex = state.notes.findIndex((n) => n.id === activeId);
      const newIndex = state.notes.findIndex((n) => n.id === overId);
      if (oldIndex === -1 || newIndex === -1) return state;
      return { notes: arrayMove(state.notes, oldIndex, newIndex) };
    }),

  addFolder: (folder) =>
    set((state) => {
      const id = folder.title.toLowerCase().replace(/\s+/g, "-");
      return {
        folders: [...state.folders, { ...folder, id }],
      };
    }),

  updateFolder: (id, updates) =>
    set((state) => {
      const newId = updates.title ? updates.title.toLowerCase().replace(/\s+/g, "-") : id;
      return {
        folders: state.folders.map((f) =>
          f.id === id ? { ...f, ...updates, id: newId } : f
        ),
        notes: newId !== id
          ? state.notes.map((n) => (n.folder === id ? { ...n, folder: newId } : n))
          : state.notes,
        activeView: state.activeView === id ? newId : state.activeView,
      };
    }),

  deleteFolder: (id) =>
    set((state) => ({
      folders: state.folders.filter((f) => f.id !== id),
      notes: state.notes.map((n) => (n.folder === id ? { ...n, folder: "notes" } : n)),
      activeView: state.activeView === id ? "notes" : state.activeView,
    })),
}));
