"use client";

import { useTranslation } from "react-i18next";

export function SettingsTitle() {
  const { t } = useTranslation();
  return <h2 className="text-2xl font-bold tracking-tight">{t("settings.title")}</h2>;
}
