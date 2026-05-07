"use client";

import AIChatSidebar from "./components/ai-chat-sidebar";
import { AIChatTopBar } from "./components/ai-chat-topbar";
import { useThemeConfig } from "@/components/active-theme";

export default function AIChatLayout({ children }: { children: React.ReactNode }) {
  const { theme } = useThemeConfig();
  // Achref supports a "centered" content layout that the back-office theme
  // doesn't expose — safe-cast keeps the comparison valid; resolves to
  // false here, so the chat always takes the full width (fine for admin).
  const centered = (theme.contentLayout as string) === "centered";

  return (
    <div className={`relative w-[calc(100%+30px)] flex rounded-md -ml-[14px] -mr-4 sm:h-[calc(100vh-var(--header-height)-3rem)]  ${centered ? "mx-auto max-w-5xl" : ""}`}>
      <AIChatSidebar/>
      <div className="flex w-full grow flex-col overflow-hidden">
        <AIChatTopBar />
        {children}
      </div>
    </div>
  );
}
