import type { ReminderOption } from "@/app/dashboard/(auth)/calendar/types";

export type LinkedNote = {
  id: number;
  provider: string;
  accountLabel?: string;
  sourceNoteId?: string | null;
  title?: string;
  syncStatus?: string;
};

export type Note = {
  id: number;
  title: string;
  content?: string;
  labels: number[];
  folder: string;
  type: "text" | "checklist" | "image" | "voice";
  items?: { text: string; checked: boolean; assignee?: string; deadline?: string; reminder?: ReminderOption }[];
  image?: string;
  images?: string[];
  imageIds?: (string | null)[];
  audioUrl?: string;
  audioDuration?: number;
  color?: string;
  assignee?: string;
  deadline?: string;
  reminder?: ReminderOption;
  saveTargets?: string[];
  provider?: string;
  accountLabel?: string;
  providerOptions?: Record<string, Record<string, unknown>>;
  displayOrder?: number | null;
  positionX?: number | null;
  positionY?: number | null;
  sourceNoteId?: string | null;
  linkGroupId?: string | null;
  linkedNotes?: LinkedNote[];
};

export type NoteLabel = {
  id: number;
  title: string;
  color: string;
};

export type NoteFolder = {
  id: string;
  title: string;
  icon?: string;
};
