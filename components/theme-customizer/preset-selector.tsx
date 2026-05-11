"use client";

import { usePathname } from "next/navigation";
import { DEFAULT_THEME, THEMES } from "@/lib/themes";
import { useThemeConfig } from "@/components/active-theme";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useTranslation } from "react-i18next";
import { useSupervision } from "@/components/layout/header/supervision-context";

export function PresetSelector() {
  const { t } = useTranslation();
  const { theme, setTheme } = useThemeConfig();
  const { activeWorkspace, updateWorkspace } = useSupervision();
  const pathname = usePathname();
  const isChatAi = pathname?.includes("/dashboard/ai-chat") ?? false;

  const handlePreset = (value: string) => {
    // Picking a preset resets the dependent style knobs (radius/scale/layout)
    // to their defaults so the user gets the preset's intended look.
    setTheme({ ...theme, ...DEFAULT_THEME, preset: value });
    // In the AI chat context we persist the chosen preset on the workspace so
    // every chat session in this workspace keeps the same skin.
    if (isChatAi && activeWorkspace) {
      updateWorkspace({ ...activeWorkspace, palette: value });
    }
  };

  // In chat-ai mode we display the workspace's palette if defined, otherwise
  // we fall back to the global theme preset.
  const selectValue =
    isChatAi && activeWorkspace?.palette ? activeWorkspace.palette : theme.preset;

  return (
    <div className="flex flex-col gap-4">
      <Label>{t("theme_customizer.theme_preset")}</Label>
      <Select value={selectValue} onValueChange={handlePreset}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder={t("theme_customizer.select_theme")} />
        </SelectTrigger>
        <SelectContent align="end">
          {THEMES.map((th) => (
            <SelectItem key={th.value} value={th.value}>
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: th.colors[0] }}
              />
              {t(th.nameKey)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
