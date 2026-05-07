export type ReminderOption =
  | "none"
  | "5min"
  | "15min"
  | "30min"
  | "1hour"
  | "1day"
  | "1week";

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  start: string | Date;
  end?: string | Date;
  allDay?: boolean;
  color?: string;
  reminder?: ReminderOption;
  source?: string;
  category?: string;
}
