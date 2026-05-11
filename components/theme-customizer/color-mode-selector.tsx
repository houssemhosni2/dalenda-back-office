"use client";

import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTheme } from "next-themes";
import { useTranslation } from "react-i18next";

export function ColorModeSelector() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex flex-col gap-4">
      <Label htmlFor="color-mode">{t("theme_customizer.color_mode")}</Label>
      <ToggleGroup
        id="color-mode"
        value={theme}
        type="single"
        onValueChange={(value) => value && setTheme(value)}
        className="*:border-input w-full gap-4 *:rounded-md *:border">
        <ToggleGroupItem variant="outline" value="light">
          {t("theme_customizer.light")}
        </ToggleGroupItem>
        <ToggleGroupItem
          variant="outline"
          value="dark"
          className="data-[variant=outline]:border-l-1">
          {t("theme_customizer.dark")}
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}
