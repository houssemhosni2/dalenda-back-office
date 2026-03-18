"use client";

import { usePathname } from "next/navigation";

const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];

export function useLocale(): Locale {
  const pathname = usePathname();
  const match = pathname.match(/^\/(fr|en)(\/|$)/);
  return (match?.[1] as Locale) || "fr";
}

/** Prepend locale to a path, e.g. "/dashboard" → "/fr/dashboard" */
export function useLocalePath() {
  const locale = useLocale();
  return (path: string) => {
    // Already has locale prefix
    if (/^\/(fr|en)(\/|$)/.test(path)) return path;
    return `/${locale}${path.startsWith("/") ? "" : "/"}${path}`;
  };
}
