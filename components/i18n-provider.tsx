"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { I18nextProvider } from "react-i18next";
import { usePathname } from "next/navigation";
import i18n from "@/i18n";

// SSR-safe useLayoutEffect — avoids warnings on the server
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function I18nProvider({ children, locale }: { children: React.ReactNode; locale?: string }) {
  const pathname = usePathname();
  const initializedRef = useRef(false);

  // Set language before paint on first mount to avoid hydration mismatch.
  useIsomorphicLayoutEffect(() => {
    if (!initializedRef.current && locale && i18n.language !== locale) {
      i18n.changeLanguage(locale);
      initializedRef.current = true;
    }
  }, [locale]);

  // Keep language in sync with URL changes.
  useEffect(() => {
    const match = pathname.match(/^\/(fr|en)(\/|$)/);
    const urlLocale = match?.[1];
    if (urlLocale && urlLocale !== i18n.language) {
      i18n.changeLanguage(urlLocale);
    }
  }, [pathname]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
