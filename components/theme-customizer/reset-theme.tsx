"use client";

import { useThemeConfig } from "@/components/active-theme";
import { Button } from "@/components/ui/button";
import { DEFAULT_THEME } from "@/lib/themes";
import { useTranslation } from "react-i18next";
import { useSupervision } from "@/components/layout/header/supervision-context";
import { usePathname } from "next/navigation";

export function ResetThemeButton() {
  const { t } = useTranslation();
  const { setTheme } = useThemeConfig();
  const { activeWorkspace, updateWorkspace } = useSupervision();
  const pathname = usePathname();
  const isChatAi = pathname?.includes("/dashboard/ai-chat") ?? false;

  const handleReset = () => {
    setTheme(DEFAULT_THEME);
    // Mirror the picked palette back into the workspace so the chat-ai
    // context-aware preset stays in sync.
    if (isChatAi && activeWorkspace) {
      updateWorkspace({ ...activeWorkspace, palette: DEFAULT_THEME.preset });
    }
  };

  // Hardcode the violet brand color here only — the shadcn default
  // `bg-primary` resolves to near-black via --base-950 in this app's globals,
  // and the user wants the reset button to stay on-brand (violet) regardless.
  // Doing the override locally (not in the global theme) keeps the rest of
  // the UI untouched.
  return (
    <Button
      className="mt-4 w-full bg-violet-500 hover:bg-violet-600 text-white"
      onClick={handleReset}
    >
      {t("theme_customizer.reset_to_default")}
    </Button>
  );
}
