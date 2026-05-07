"use client";

import { create } from "zustand";
import type { Note, NoteLabel } from "./types";

interface NotesStore {
  notes: Note[];
  labels: NoteLabel[];
  /** Add a note — id is auto-generated. */
  addNote: (note: Omit<Note, "id">) => void;
  /** Update by id with a partial payload. */
  updateNote: (id: number, patch: Partial<Note>) => void;
  deleteNote: (id: number) => void;
  /** Add a label — id is auto-generated. */
  addLabel: (label: Omit<NoteLabel, "id">) => void;
  updateLabel: (id: number, patch: Partial<NoteLabel>) => void;
  deleteLabel: (id: number) => void;
}

const DEFAULT_LABELS: NoteLabel[] = [
  { id: 1, title: "Tasks",    color: "bg-purple-500" },
  { id: 2, title: "Family",   color: "bg-pink-500"   },
  { id: 3, title: "Personal", color: "bg-emerald-500"},
  { id: 4, title: "Work",     color: "bg-blue-500"   },
];

let nextNoteId = 1;
let nextLabelId = DEFAULT_LABELS.length + 1;

export const useNotesStore = create<NotesStore>((set) => ({
  notes: [],
  labels: DEFAULT_LABELS,

  addNote: (note) =>
    set((s) => ({ notes: [...s.notes, { ...note, id: nextNoteId++ } as Note] })),
  updateNote: (id, patch) =>
    set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)) })),
  deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

  addLabel: (label) =>
    set((s) => ({ labels: [...s.labels, { ...label, id: nextLabelId++ }] })),
  updateLabel: (id, patch) =>
    set((s) => ({ labels: s.labels.map((l) => (l.id === id ? { ...l, ...patch } : l)) })),
  deleteLabel: (id) => set((s) => ({ labels: s.labels.filter((l) => l.id !== id) })),
}));
