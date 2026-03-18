"use client";

import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  MessageSquareIcon,
  FileTextIcon,
  KanbanIcon,
  UsersIcon,
  CalendarIcon,
  GlobeIcon,
  DownloadIcon,
  CloudIcon
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ExportCategory {
  label: string;
  icon: React.ReactNode;
}

const exportCategories: { labelKey: string; icon: React.ReactNode }[] = [
  { labelKey: "settings_export.conversations", icon: <MessageSquareIcon className="size-5 text-muted-foreground" /> },
  { labelKey: "settings_export.notes_files", icon: <FileTextIcon className="size-5 text-muted-foreground" /> },
  { labelKey: "settings_export.tasks_kanban", icon: <KanbanIcon className="size-5 text-muted-foreground" /> },
  { labelKey: "settings_export.contacts_profile", icon: <UsersIcon className="size-5 text-muted-foreground" /> },
  { labelKey: "settings_export.calendar_events", icon: <CalendarIcon className="size-5 text-muted-foreground" /> },
  { labelKey: "settings_export.all_data", icon: <GlobeIcon className="size-5 text-muted-foreground" /> }
];

export default function Page() {
  const { t } = useTranslation();

  function handleExport(category: string, type: "local" | "mcp") {
    toast.success(
      type === "local"
        ? t("settings_export.local_export_started", { category })
        : t("settings_export.mcp_export_started", { category })
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">{t("settings_export.title")}</h3>
        <p className="text-muted-foreground text-sm">
          {t("settings_export.subtitle")}
        </p>
      </div>

      <div className="space-y-3">
        {exportCategories.map((category) => (
          <Card key={category.labelKey}>
            <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                {category.icon}
                <span className="text-sm font-medium">{t(category.labelKey)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport(t(category.labelKey), "local")}>
                  <DownloadIcon className="size-3.5" />
                  {t("settings_export.local")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport(t(category.labelKey), "mcp")}>
                  <CloudIcon className="size-3.5" />
                  {t("settings_export.mcp")}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
