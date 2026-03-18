"use client";

import { useTranslation } from "react-i18next";

interface ActivityEntry {
  date: string;
  action: string;
  actionColor: string;
  ip: string;
  device: string;
}

const activityLog: ActivityEntry[] = [
  {
    date: "2026-02-25 09:12",
    action: "Connexion",
    actionColor: "text-blue-600",
    ip: "92.184.xxx.xxx",
    device: "Chrome / macOS"
  },
  {
    date: "2026-02-24 18:30",
    action: "Modification profil",
    actionColor: "text-orange-600",
    ip: "92.184.xxx.xxx",
    device: "Chrome / macOS"
  },
  {
    date: "2026-02-24 14:05",
    action: "Connexion",
    actionColor: "text-blue-600",
    ip: "176.132.xxx.xxx",
    device: "Safari / iOS"
  }
];

export default function Page() {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">{t("settings_activity.title")}</h3>
        <p className="text-muted-foreground text-sm">
          {t("settings_activity.subtitle")}
        </p>
      </div>

      <div>
        {/* Desktop Header */}
        <div className="hidden sm:grid grid-cols-4 gap-4 px-2 pb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <span>{t("settings_activity.date")}</span>
          <span>{t("settings_activity.action")}</span>
          <span>{t("settings_activity.ip")}</span>
          <span>{t("settings_activity.device")}</span>
        </div>

        {/* Rows */}
        {activityLog.map((entry, i) => (
          <div key={i}>
            {/* Desktop row */}
            <div className="hidden sm:grid grid-cols-4 gap-4 border-t px-2 py-3 items-center">
              <span className="text-sm text-muted-foreground font-mono">{entry.date}</span>
              <span className={`text-sm font-medium ${entry.actionColor}`}>{entry.action}</span>
              <span className="text-sm text-muted-foreground font-mono">{entry.ip}</span>
              <span className="text-sm text-muted-foreground">{entry.device}</span>
            </div>
            {/* Mobile card */}
            <div className="sm:hidden border-t px-2 py-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className={`text-sm font-medium ${entry.actionColor}`}>{entry.action}</span>
                <span className="text-xs text-muted-foreground font-mono">{entry.date}</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="font-mono">{entry.ip}</span>
                <span>&middot;</span>
                <span>{entry.device}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
