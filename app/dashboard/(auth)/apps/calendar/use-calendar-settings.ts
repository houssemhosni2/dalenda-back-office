import { create } from "zustand";

interface CalendarSettingsStore {
  startHour: number;
  endHour: number;
  setRange: (startHour: number, endHour: number) => void;
}

export const useCalendarSettings = create<CalendarSettingsStore>((set) => ({
  startHour: 7,
  endHour: 22,
  setRange: (startHour, endHour) => set({ startHour, endHour }),
}));
