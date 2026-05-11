"use client";

import { Label } from "@/components/ui/label";
import { useThemeConfig } from "@/components/active-theme";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { BanIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

export function ThemeRadiusSelector() {
  const { t } = useTranslation();
  const { theme, setTheme } = useThemeConfig();

  const handleChange = (value: string) => {
    if (!value) return;
    setTheme({ ...theme, radius: value });
  };

  return (
    <div className="flex flex-col gap-4">
      <Label htmlFor="theme-radius">{t("theme_customizer.radius")}</Label>
      <ToggleGroup
        id="theme-radius"
        value={theme.radius}
        type="single"
        onValueChange={handleChange}
        className="*:border-input w-full gap-3 *:rounded-md *:border">
        <ToggleGroupItem variant="outline" value="none">
          <BanIcon />
        </ToggleGroupItem>
        <ToggleGroupItem
          variant="outline"
          value="sm"
          className="text-xs data-[variant=outline]:border-l-1">
          SM
        </ToggleGroupItem>
        <ToggleGroupItem
          variant="outline"
          value="md"
          className="text-xs data-[variant=outline]:border-l-1">
          MD
        </ToggleGroupItem>
        <ToggleGroupItem
          variant="outline"
          value="lg"
          className="text-xs data-[variant=outline]:border-l-1">
          LG
        </ToggleGroupItem>
        <ToggleGroupItem
          variant="outline"
          value="xl"
          className="text-xs data-[variant=outline]:border-l-1">
          XL
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}
