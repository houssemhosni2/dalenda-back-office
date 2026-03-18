"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

interface PrivacySetting {
  id: string;
  label: string;
  description: string;
  defaultValue: boolean;
}

const privacySettings: PrivacySetting[] = [
  {
    id: "analytics",
    label: "settings_privacy.analytics",
    description: "settings_privacy.analytics_desc",
    defaultValue: true
  },
  {
    id: "marketing",
    label: "settings_privacy.marketing",
    description: "settings_privacy.marketing_desc",
    defaultValue: false
  },
  {
    id: "third-party",
    label: "settings_privacy.third_party",
    description: "settings_privacy.third_party_desc",
    defaultValue: false
  },
  {
    id: "cookies",
    label: "settings_privacy.cookies",
    description: "settings_privacy.cookies_desc",
    defaultValue: true
  }
];

export default function Page() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(privacySettings.map((s) => [s.id, s.defaultValue]))
  );

  function toggleSetting(id: string) {
    setSettings((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">{t("settings_privacy.title")}</h3>
        <p className="text-muted-foreground text-sm">
          {t("settings_privacy.subtitle")}
        </p>
      </div>

      <div className="space-y-3">
        {privacySettings.map((setting) => (
          <Card key={setting.id}>
            <CardContent className="flex items-center justify-between py-4">
              <div>
                <p className="text-sm font-medium">{t(setting.label)}</p>
                <p className="text-muted-foreground text-sm">{t(setting.description)}</p>
              </div>
              <Switch
                checked={settings[setting.id]}
                onCheckedChange={() => toggleSetting(setting.id)}
              />
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardContent className="py-4">
            <p className="text-sm font-medium">{t("settings_privacy.gdpr_rights")}</p>
            <p className="text-muted-foreground text-sm mt-1">
              {t("settings_privacy.gdpr_desc")}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
