"use client";

import { ReactNode, SetStateAction, createContext, useCallback, useContext, useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { DEFAULT_THEME, ThemeType } from "@/lib/themes";

// ─── helpers ────────────────────────────────────────────────────────────────

function setThemeCookie(key: string, value: string | null) {
  if (typeof window === "undefined") return;
  if (!value) {
    document.cookie = `${key}=; path=/; max-age=0; SameSite=Lax; ${window.location.protocol === "https:" ? "Secure;" : ""}`;
  } else {
    document.cookie = `${key}=${value}; path=/; max-age=31536000; SameSite=Lax; ${window.location.protocol === "https:" ? "Secure;" : ""}`;
  }
}

/** Read a resolved CSS variable from document.body (picks up theme overrides). */
function cssVar(name: string): string {
  if (typeof window === "undefined") return "";
  return getComputedStyle(document.body).getPropertyValue(`--${name}`).trim();
}

// ─── context types ──────────────────────────────────────────────────────────

type ThemeContextType = {
  theme: ThemeType;
  setTheme: (theme: SetStateAction<ThemeType>) => void;
  /** true when the resolved color-scheme is dark */
  isDark: boolean;
  /** resolved value of --foreground */
  textColor: () => string;
  /** resolved value of --muted-foreground */
  textMuted: () => string;
  /** resolved value of --border */
  borderColor: () => string;
  /** resolved value of --card */
  cardBg: () => string;
  /** read any CSS variable by name, e.g. cssVar("primary") */
  cssVar: (name: string) => string;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// ─── provider ───────────────────────────────────────────────────────────────

export function ActiveThemeProvider({
  children,
  initialTheme
}: {
  children: ReactNode;
  initialTheme?: ThemeType;
}) {
  const [theme, setTheme] = useState<ThemeType>(() =>
    initialTheme ? initialTheme : DEFAULT_THEME
  );

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  useEffect(() => {
    const body = document.body;

    if (theme.radius != "default") {
      setThemeCookie("theme_radius", theme.radius);
      body.setAttribute("data-theme-radius", theme.radius);
    } else {
      setThemeCookie("theme_radius", null);
      body.removeAttribute("data-theme-radius");
    }

    if (theme.preset != "default") {
      setThemeCookie("theme_preset", theme.preset);
      body.setAttribute("data-theme-preset", theme.preset);
    } else {
      setThemeCookie("theme_preset", null);
      body.removeAttribute("data-theme-preset");
    }

    setThemeCookie("theme_content_layout", theme.contentLayout);
    body.setAttribute("data-theme-content-layout", theme.contentLayout);

    if (theme.scale != "none") {
      setThemeCookie("theme_scale", theme.scale);
      body.setAttribute("data-theme-scale", theme.scale);
    } else {
      setThemeCookie("theme_scale", null);
      body.removeAttribute("data-theme-scale");
    }
  }, [theme.preset, theme.radius, theme.scale, theme.contentLayout]);

  // Stable function references — they read live CSS vars at call-time
  const textColor   = useCallback(() => cssVar("foreground"), []);
  const textMuted   = useCallback(() => cssVar("muted-foreground"), []);
  const borderColor = useCallback(() => cssVar("border"), []);
  const cardBg      = useCallback(() => cssVar("card"), []);
  const readCssVar  = useCallback((name: string) => cssVar(name), []);

  return (
    <ThemeContext.Provider
      value={{ theme, setTheme, isDark, textColor, textMuted, borderColor, cardBg, cssVar: readCssVar }}>
      {children}
    </ThemeContext.Provider>
  );
}

// ─── hook ────────────────────────────────────────────────────────────────────

export function useThemeConfig() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useThemeConfig must be used within an ActiveThemeProvider");
  }
  return context;
}
