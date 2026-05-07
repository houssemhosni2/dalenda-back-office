"use client";

export interface Preferences {
  date_format: string;
  language: string;
  time_format: "12h" | "24h";
  timezone: string;
}

const DEFAULTS: Preferences = {
  date_format: "DD MMM YYYY",
  language: "fr",
  time_format: "24h",
  timezone: "UTC",
};

export const settingsService = {
  async getPreferences(): Promise<{ data: Preferences }> {
    return { data: DEFAULTS };
  },

  async setPreferences(patch: Partial<Preferences>): Promise<{ data: Preferences }> {
    return { data: { ...DEFAULTS, ...patch } };
  },
};
