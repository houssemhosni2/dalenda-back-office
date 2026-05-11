"use client";

import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useSidebar } from "@/components/ui/sidebar";
import { useTranslation } from "react-i18next";

export function SidebarModeSelector() {
  const { t } = useTranslation();
  const { toggleSidebar } = useSidebar();

  return (
    <div className="hidden flex-col gap-4 lg:flex">
      <Label>{t("theme_customizer.sidebar_mode")}</Label>
      <ToggleGroup
        type="single"
        onValueChange={() => toggleSidebar()}
        className="*:border-input w-full gap-4 *:rounded-md *:border">
        <ToggleGroupItem variant="outline" value="full">
          {t("theme_customizer.default_mode")}
        </ToggleGroupItem>
        <ToggleGroupItem
          variant="outline"
          value="centered"
          className="data-[variant=outline]:border-l-1">
          {t("theme_customizer.icon_mode")}
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}
