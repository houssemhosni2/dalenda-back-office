"use client";

export interface Preferences {
  date_format: string;
  language: string;
  time_format: "12h" | "24h";
  timezone: string;
}

// Appearance preferences match Achref's API shape so the sidebar code that
// reads `theme` / `font` keeps working without changes. We persist locally
// to localStorage instead of hitting a backend endpoint (Houssem-only path).
export interface Appearance {
  theme: string;
  font: string;
}

const DEFAULTS: Preferences = {
  date_format: "DD MMM YYYY",
  language: "fr",
  time_format: "24h",
  timezone: "UTC",
};

const APPEARANCE_DEFAULTS: Appearance = {
  theme: "default",
  font: "inter",
};

const APPEARANCE_KEY = "jaido:appearance:v1";

function readAppearance(): Appearance {
  if (typeof window === "undefined") return APPEARANCE_DEFAULTS;
  try {
    const raw = window.localStorage.getItem(APPEARANCE_KEY);
    if (!raw) return APPEARANCE_DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Appearance>;
    return { ...APPEARANCE_DEFAULTS, ...parsed };
  } catch {
    return APPEARANCE_DEFAULTS;
  }
}

function writeAppearance(next: Appearance) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(APPEARANCE_KEY, JSON.stringify(next));
  } catch {
    /* localStorage quota / privacy mode — ignore */
  }
}

export const settingsService = {
  async getPreferences(): Promise<{ data: Preferences }> {
    return { data: DEFAULTS };
  },

  async setPreferences(patch: Partial<Preferences>): Promise<{ data: Preferences }> {
    return { data: { ...DEFAULTS, ...patch } };
  },

  // Achref-compatible: returns the saved appearance (theme + font). Reads
  // from localStorage so the sidebar can restore the user's pick across
  // reloads without a backend.
  async getAppearance(): Promise<{ data: Appearance }> {
    return { data: readAppearance() };
  },

  // Achref-compatible: persists the appearance. Used by PresetSelector and
  // the sidebar's initial-sync useEffect.
  async updateAppearance(patch: Partial<Appearance>): Promise<{ data: Appearance }> {
    const next = { ...readAppearance(), ...patch };
    writeAppearance(next);
    return { data: next };
  },
};
