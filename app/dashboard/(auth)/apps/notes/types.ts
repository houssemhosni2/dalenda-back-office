export type Note = {
  id: number;
  title: string;
  content?: string;
  labels: number[];
  folder: string;
  type: "text" | "checklist" | "image";
  items?: { text: string; checked: boolean; assignee?: string; deadline?: string }[];
  image?: string;
  color?: string;
  assignee?: string;
  deadline?: string;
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
