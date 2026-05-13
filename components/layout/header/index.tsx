"use client";

import { PanelLeftIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import Notifications from "@/components/layout/header/notifications";
import Search from "@/components/layout/header/search";
import ThemeSwitch from "@/components/layout/header/theme-switch";
import { SpaceSwitcher } from "@/components/layout/header/space-switcher";
import { ThemeCustomizerPanel } from "@/components/theme-customizer";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { navItems } from "@/components/layout/sidebar/nav-main";
import { useSupervision } from "@/components/layout/header/supervision-context";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useTranslation } from "react-i18next";

// Regex shared between the title resolver and the chat-ai detector below —
// must mirror the list in nav-main.tsx and `proxy.ts` so a locale prefix
// `/fr/dashboard/...` is treated the same as `/dashboard/...`.
const LOCALE_PREFIX = /^\/(fr|en|de|es|it|pt|nl|pl|ro|sv|da|fi|el|cs|hu|bg|hr|sk|sl|et|lv|lt|ga|mt|lu)(\/|$)/;

function usePageTitle() {
  const pathname = usePathname();
  const { t } = useTranslation();

  const cleanPath = pathname.replace(LOCALE_PREFIX, "/");

  for (const group of navItems) {
    for (const item of group.items) {
      if (cleanPath === item.href || cleanPath.startsWith(item.href + "/")) {
        return item.titleKey ? t(item.titleKey) : item.title;
      }
      if (item.items) {
        for (const sub of item.items) {
          if (cleanPath === sub.href || cleanPath.startsWith(sub.href + "/")) {
            return sub.titleKey ? t(sub.titleKey) : sub.title;
          }
        }
      }
    }
  }

  // Settings pages aren't in navItems but still need a title.
  if (cleanPath.startsWith("/dashboard/settings")) {
    return t("settings.title");
  }

  return null;
}

export function SiteHeader() {
  const { toggleSidebar } = useSidebar();
  const pageTitle = usePageTitle();
  const { activeWorkspace } = useSupervision();
  const pathname = usePathname();
  const cleanPath = pathname.replace(LOCALE_PREFIX, "/");
  const isChatAi =
    cleanPath === "/dashboard/ai-chat" || cleanPath.startsWith("/dashboard/ai-chat/");

  return (
    <header className="bg-background/40 sticky top-0 z-50 shrink-0 border-b backdrop-blur-md transition-[width,height] ease-linear md:rounded-tl-xl md:rounded-tr-xl">
      {/* Row 1: sidebar toggle + page title + actions (desktop: single row) */}
      <div className="flex h-(--header-height) items-center gap-1 px-2 md:gap-2 md:px-4">
        <Button onClick={toggleSidebar} size="icon" variant="ghost" className="shrink-0">
          <PanelLeftIcon />
        </Button>
        <Separator orientation="vertical" className="mx-1 hidden md:block data-[orientation=vertical]:h-4" />
        {pageTitle && (
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold md:text-base">{pageTitle}</h1>
            {isChatAi && activeWorkspace?.specialized && activeWorkspace?.domain && (
              <Badge variant="secondary" className="text-[11px]">
                {activeWorkspace.domain}
              </Badge>
            )}
          </div>
        )}

        {/* Desktop: all actions inline */}
        <div className="ml-auto hidden items-center gap-2 md:flex">
          <Search />
          <SpaceSwitcher />
          <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
          <Notifications />
          <ThemeSwitch />
          <ThemeCustomizerPanel />
          <LanguageSwitcher />
        </div>

        {/* Mobile: minimal action set in row 1 */}
        <div className="ml-auto flex items-center gap-1 md:hidden">
          <Search />
          <ThemeSwitch />
          <Notifications />
        </div>
      </div>

      {/* Row 2: mobile only — remaining actions */}
      <div className="flex items-center justify-between border-t px-2 py-1.5 md:hidden">
        <SpaceSwitcher />
        <div className="flex items-center gap-1">
          <ThemeSwitch />
          <ThemeCustomizerPanel />
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
