"use client";

import { useCallback, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";

const COOKIE_NAME = "PREFERRED_LANG";
const TRANSLATABLE_LOCALES = ["fr", "en"];
const EVENT_NAME = "preferred-lang-change";

export const allLanguages = [
  { code: "fr", label: "Français", country: "fr" },
  { code: "en", label: "English", country: "gb" },
  { code: "de", label: "Deutsch", country: "de" },
  { code: "es", label: "Español", country: "es" },
  { code: "it", label: "Italiano", country: "it" },
  { code: "pt", label: "Português", country: "pt" },
  { code: "nl", label: "Nederlands", country: "nl" },
  { code: "pl", label: "Polski", country: "pl" },
  { code: "ro", label: "Română", country: "ro" },
  { code: "sv", label: "Svenska", country: "se" },
  { code: "da", label: "Dansk", country: "dk" },
  { code: "fi", label: "Suomi", country: "fi" },
  { code: "el", label: "Ελληνικά", country: "gr" },
  { code: "cs", label: "Čeština", country: "cz" },
  { code: "hu", label: "Magyar", country: "hu" },
  { code: "bg", label: "Български", country: "bg" },
  { code: "hr", label: "Hrvatski", country: "hr" },
  { code: "sk", label: "Slovenčina", country: "sk" },
  { code: "sl", label: "Slovenščina", country: "si" },
  { code: "et", label: "Eesti", country: "ee" },
  { code: "lv", label: "Latviešu", country: "lv" },
  { code: "lt", label: "Lietuvių", country: "lt" },
  { code: "ga", label: "Gaeilge", country: "ie" },
  { code: "mt", label: "Malti", country: "mt" },
  { code: "lu", label: "Lëtzebuergesch", country: "lu" },
];

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`;
}

// Shared mutable store so all hook instances stay in sync
let currentLangCache: string | null = null;

function getLangFromCookie(): string {
  if (currentLangCache) return currentLangCache;
  const v = getCookie(COOKIE_NAME);
  if (v) currentLangCache = v;
  return v || "fr";
}

function subscribe(callback: () => void) {
  const handler = () => callback();
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}

function getSnapshot(): string {
  return getLangFromCookie();
}

function getServerSnapshot(): string {
  return "fr";
}

export function usePreferredLanguage() {
  const pathname = usePathname();
  const router = useRouter();

  // useSyncExternalStore keeps ALL instances of this hook in sync
  const language = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const currentLang = allLanguages.find((l) => l.code === language) ?? allLanguages[0];

  const setLanguage = useCallback((code: string) => {
    setCookie(COOKIE_NAME, code);
    currentLangCache = code;

    // Notify all instances
    window.dispatchEvent(new Event(EVENT_NAME));

    // If the language has a translation, also switch the URL locale
    if (TRANSLATABLE_LOCALES.includes(code)) {
      const strippedPath = pathname.replace(/^\/(fr|en)/, "");
      router.push(`/${code}${strippedPath || "/"}`);
    }
  }, [pathname, router]);

  return { language, currentLang, setLanguage, allLanguages };
}
