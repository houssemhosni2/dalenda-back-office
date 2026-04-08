"use client";

import { PanelLeftIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import Notifications from "@/components/layout/header/notifications";
import Search from "@/components/layout/header/search";
import ThemeSwitch from "@/components/layout/header/theme-switch";
import UserMenu from "@/components/layout/header/user-menu";
import { SpaceSwitcher } from "@/components/layout/header/space-switcher";
import { ThemeCustomizerPanel } from "@/components/theme-customizer";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { navItems } from "@/components/layout/sidebar/nav-main";
import { useSupervision } from "@/components/layout/header/supervision-context";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useTranslation } from "react-i18next";

function usePageTitle() {
  const pathname = usePathname();
  const { t } = useTranslation();
  for (const group of navItems) {
    for (const item of group.items) {
      if (item.href === pathname) return item.titleKey ? t(item.titleKey) : item.title;
      if (item.items) {
        for (const sub of item.items) {
          if (sub.href === pathname) return sub.titleKey ? t(sub.titleKey) : sub.title;
        }
      }
    }
  }
  return null;
}

export function SiteHeader() {
  const { toggleSidebar } = useSidebar();
  const pageTitle = usePageTitle();
  const { activeWorkspace } = useSupervision();

  return (
    <header className="bg-background/40 sticky top-0 z-50 flex h-(--header-height) shrink-0 items-center gap-2 border-b backdrop-blur-md transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) md:rounded-tl-xl md:rounded-tr-xl">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2">
        <Button onClick={toggleSidebar} size="icon" variant="ghost">
          <PanelLeftIcon />
        </Button>
        <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
        {pageTitle && (
          <div className="flex items-center gap-2">
            <h1 className="text-base font-semibold">{pageTitle}</h1>
            {activeWorkspace.specialized && activeWorkspace.domain && (
              <Badge variant="secondary" className="text-[11px]">
                {activeWorkspace.domain}
              </Badge>
            )}
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          <Search />
          <SpaceSwitcher />
          <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
          <Notifications />
          <ThemeSwitch />
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>
          <div className="hidden sm:block">
            <ThemeCustomizerPanel />
          </div>
        </div>
      </div>
    </header>
  );
}
