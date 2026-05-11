export const DEFAULT_THEME = {
  preset: "default",
  radius: "lg",
  scale: "none",
  contentLayout: "full" as "full" | "centered",
};

export type ThemeType = typeof DEFAULT_THEME;

// Mirror of Achref's catalogue — same `value`s as the data-theme-preset
// selectors in app/themes.css. `nameKey` points at the i18n string under
// the `theme.*` namespace so the picker is fully translatable.
export const THEMES = [
  { name: "Default",         nameKey: "theme.default",          value: "default",         colors: ["#6366f1"] },
  { name: "Underground",     nameKey: "theme.underground",      value: "underground",     colors: ["#4a9a6e", "#c27ba0"] },
  { name: "Rose Garden",     nameKey: "theme.rose_garden",      value: "rose-garden",     colors: ["#e44d6e", "#f5a0b0"] },
  { name: "Lake View",       nameKey: "theme.lake_view",        value: "lake-view",       colors: ["#5cc5a0", "#3d9cb5"] },
  { name: "Sunset Glow",     nameKey: "theme.sunset_glow",      value: "sunset-glow",     colors: ["#d4532a", "#f5a040"] },
  { name: "Forest Whisper",  nameKey: "theme.forest_whisper",   value: "forest-whisper",  colors: ["#2d9a8a", "#6b93c5"] },
  { name: "Ocean Breeze",    nameKey: "theme.ocean_breeze",     value: "ocean-breeze",    colors: ["#4060d0", "#6050cc"] },
  { name: "Lavender Dream",  nameKey: "theme.lavender_dream",   value: "lavender-dream",  colors: ["#9050d0", "#60b0b0"] },
];
