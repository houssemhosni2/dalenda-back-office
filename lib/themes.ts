export const DEFAULT_THEME = {
  preset: "default",
  radius: "default",
  scale: "none",
  contentLayout: "full"
} as const;

export type ThemeType = typeof DEFAULT_THEME;

export const THEMES = [
  {
    name: "Classique",
    value: "default",
    colors: ["#6366f1"]
  },
  {
    name: "Océan",
    value: "ocean",
    colors: ["#0891b2"]
  },
  {
    name: "Forêt",
    value: "forest",
    colors: ["#16a34a"]
  },
  {
    name: "Coucher de soleil",
    value: "sunset",
    colors: ["#ea580c"]
  },
  {
    name: "Royal",
    value: "royal",
    colors: ["#7c3aed"]
  },
  {
    name: "Sombre",
    value: "dark",
    colors: ["#818cf8"]
  },
  {
    name: "🧘 Coach calme",
    value: "coach",
    colors: ["#7187E2"]
  },
  {
    name: "⚙️ Opérateur efficace",
    value: "operator",
    colors: ["#1F24FA"]
  },
  {
    name: "👔 Exécutif premium",
    value: "executive",
    colors: ["#7187E2"]
  },
  {
    name: "🤝 Familial humain",
    value: "family",
    colors: ["#7187E2"]
  },
  {
    name: "🏢 Corporate",
    value: "corporate",
    colors: ["#7187E2"]
  }
];
