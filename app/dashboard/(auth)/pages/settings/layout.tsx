import { Metadata } from "next";
import { generateMeta } from "@/lib/utils";

import { SidebarNav } from "./components/sidebar-nav";
import { SettingsTitle } from "./components/settings-title";

export async function generateMetadata(): Promise<Metadata> {
  return generateMeta({
    title: "Paramètres",
    description: "Gérez vos paramètres de compte et vos préférences.",
    canonical: "/pages/settings"
  });
}

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-0">
      <div className="mb-4 lg:mb-6">
        <SettingsTitle />
      </div>
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
        <aside className="shrink-0 lg:sticky lg:top-4 lg:self-start lg:w-64">
          <SidebarNav />
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
