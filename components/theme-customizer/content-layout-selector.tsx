"use client";

import { Label } from "@/components/ui/label";
import { useThemeConfig } from "@/components/active-theme";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTranslation } from "react-i18next";

export function ContentLayoutSelector() {
  const { t } = useTranslation();
  const { theme, setTheme } = useThemeConfig();

  const handleChange = (value: string) => {
    if (!value) return;
    setTheme({ ...theme, contentLayout: value as "full" | "centered" });
  };

  return (
    <div className="hidden flex-col gap-4 lg:flex">
      <Label>{t("theme_customizer.content_layout")}</Label>
      <ToggleGroup
        value={theme.contentLayout}
        type="single"
        onValueChange={handleChange}
        className="*:border-input w-full gap-4 *:rounded-md *:border">
        <ToggleGroupItem variant="outline" value="full">
          {t("theme_customizer.full")}
        </ToggleGroupItem>
        <ToggleGroupItem
          variant="outline"
          value="centered"
          className="data-[variant=outline]:border-l-1">
          {t("theme_customizer.centered")}
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}
