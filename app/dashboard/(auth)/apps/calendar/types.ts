export type CalendarView = "month" | "week" | "day" | "agenda";

export type ReminderOption = "none" | "5min" | "10min" | "15min" | "30min" | "1h" | "2h" | "1d";

export type SaveTarget = "local" | "google" | "outlook" | "apple";

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  start: Date;
  end: Date;
  allDay?: boolean;
  color?: EventColor;
  location?: string;
  reminder?: ReminderOption;
  saveTargets?: SaveTarget[];
  mcpTargets?: string[];
}

export type EventColor = "sky" | "amber" | "violet" | "rose" | "emerald" | "orange";
