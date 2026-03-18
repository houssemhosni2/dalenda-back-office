"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LinkIcon,
  PenLineIcon,
  CopyIcon,
  RefreshCwIcon,
  ZapIcon,
  CheckIcon,
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// --- Data ---

interface AutomationService {
  id: string;
  name: string;
  url: string;
  iconBg: string;
  iconContent: React.ReactNode;
  connected: boolean;
  details?: {
    user: string;
    lastSync: string;
    workflows: number;
    apiKey: string;
  };
}

const initialServices: AutomationService[] = [
  {
    id: "n8n",
    name: "n8n",
    url: "https://n8n.jaido.cloud",
    iconBg: "bg-gradient-to-br from-orange-400 to-red-500",
    iconContent: <LinkIcon className="size-4 text-white" />,
    connected: true,
    details: {
      user: "alice@jaido.fr",
      lastSync: "Il y a 2h",
      workflows: 8,
      apiKey: "••••••••••••••••••••••"
    }
  },
  {
    id: "make",
    name: "Make (ex-Integromat)",
    url: "https://eu1.make.com",
    iconBg: "bg-purple-600",
    iconContent: <span className="text-white text-xs font-bold">M</span>,
    connected: false
  },
  {
    id: "zapier",
    name: "Zapier",
    url: "https://zapier.com",
    iconBg: "bg-orange-500",
    iconContent: <ZapIcon className="size-4 text-white" />,
    connected: false
  },
  {
    id: "power-automate",
    name: "Power Automate",
    url: "https://flow.microsoft.com",
    iconBg: "bg-blue-600",
    iconContent: <span className="text-white text-xs font-bold">PA</span>,
    connected: false
  },
  {
    id: "ifttt",
    name: "IFTTT",
    url: "https://ifttt.com",
    iconBg: "bg-gray-800",
    iconContent: <span className="text-white text-xs font-bold">IF</span>,
    connected: false
  }
];

const CALLBACK_URL = "https://api.jaido.fr/webhooks/automation/cb_xR7w9kL2";

export default function Page() {
  const { t } = useTranslation();
  const [services, setServices] = useState(initialServices);
  const [defaultService, setDefaultService] = useState("n8n");
  const [callbackUrl, setCallbackUrl] = useState(CALLBACK_URL);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUrl, setEditUrl] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editApiKey, setEditApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);

  const connectedServices = services.filter((s) => s.connected);
  const activeService = connectedServices[0] ?? null;
  const hasConnected = connectedServices.length > 0;

  function startEditing(service: AutomationService) {
    setEditingId(service.id);
    setEditUrl(service.url);
    setEditEmail(service.details?.user ?? "");
    setEditApiKey(service.details?.apiKey ?? "");
    setShowApiKey(false);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditUrl("");
    setEditEmail("");
    setEditApiKey("");
    setShowApiKey(false);
  }

  function handleSave() {
    if (!editingId) return;
    setServices((prev) =>
      prev.map((s) =>
        s.id === editingId
          ? {
              ...s,
              connected: true,
              url: editUrl,
              details: {
                user: editEmail,
                lastSync: t("settings_automation.just_now"),
                workflows: s.details?.workflows ?? 0,
                apiKey: "••••••••••••••••••••••"
              }
            }
          : s
      )
    );
    toast.success(t("settings_automation.connection_saved"));
    cancelEditing();
  }

  function handleTestConnection() {
    toast.success(t("settings_automation.connection_tested"));
  }

  function handleDisconnect(id: string) {
    setServices((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, connected: false, details: undefined }
          : s
      )
    );
    if (defaultService === id) setDefaultService("");
    cancelEditing();
    toast.success(t("settings_automation.service_disconnected"));
  }

  function handleCopyUrl() {
    navigator.clipboard.writeText(callbackUrl);
    toast.success(t("settings_automation.url_copied"));
  }

  function handleRegenerateUrl() {
    const newId = Math.random().toString(36).substring(2, 12);
    setCallbackUrl(`https://api.jaido.fr/webhooks/automation/cb_${newId}`);
    toast.success(t("settings_automation.url_regenerated"));
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">{t("settings_automation.title")}</h3>
        <p className="text-muted-foreground text-sm">
          {t("settings_automation.subtitle")}
        </p>
      </div>

      {/* Active account banner OR no-account warning */}
      {hasConnected && activeService ? (
        <Card className="border-green-300 bg-green-50/50 dark:bg-green-950/10 dark:border-green-900">
          <CardContent className="flex items-center justify-between py-4">
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  "flex size-10 items-center justify-center rounded-xl",
                  activeService.iconBg
                )}>
                {activeService.iconContent}
              </div>
              <div>
                <p className="text-sm font-semibold">
                  {t("settings_automation.active_account")} {activeService.name}
                </p>
                <p className="text-muted-foreground text-xs">
                  {activeService.details?.user} · {t("settings_automation.last_sync")} {activeService.details?.lastSync} · {activeService.details?.workflows} {t("settings_automation.workflows")}
                </p>
              </div>
            </div>
            <Badge className="bg-green-600 hover:bg-green-700 text-white">
              {t("settings_automation.connected")}
            </Badge>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-orange-300 bg-orange-50/50 dark:bg-orange-950/10 dark:border-orange-900">
          <CardContent className="flex items-center gap-3 py-4">
            <AlertCircleIcon className="size-5 text-orange-500 shrink-0" />
            <p className="text-sm text-orange-700 dark:text-orange-400">
              {t("settings_automation.no_account")}
            </p>
          </CardContent>
        </Card>
      )}

      {/* SERVICES DISPONIBLES */}
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {t("settings_automation.available_services")}
      </p>

      <div className="space-y-3">
        {services.map((service) => (
          <Card
            key={service.id}
            className={cn(
              service.connected && "border-primary/30 bg-primary/[0.02]"
            )}>
            <CardContent className="p-0">
              {/* Main row */}
              <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl",
                      service.iconBg
                    )}>
                    {service.iconContent}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{service.name}</p>
                    <p className="text-muted-foreground text-xs truncate">{service.url}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {service.connected ? (
                    <>
                      <Badge
                        variant="outline"
                        className="text-green-600 border-green-200 bg-green-50">
                        <span className="mr-1.5 size-1.5 rounded-full bg-green-500 inline-block" />
                        {t("settings_automation.connected")}
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startEditing(service)}>
                        <PenLineIcon className="size-3.5" />
                        {t("settings_automation.edit")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => handleDisconnect(service.id)}>
                        {t("settings_automation.disconnect")}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Badge variant="outline" className="text-muted-foreground">
                        {t("settings_automation.not_connected")}
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startEditing(service)}>
                        <PenLineIcon className="size-3.5" />
                        {t("settings_automation.edit")}
                      </Button>
                      <Button size="sm" onClick={() => startEditing(service)}>
                        {t("settings_automation.connect")}
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {/* Edit form */}
              {editingId === service.id && (
                <div className="border-t px-5 py-4 space-y-4">
                  <p className="text-sm font-semibold">{t("settings_automation.edit_connection")}</p>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs text-muted-foreground">
                        {t("settings_automation.server_url")}
                      </label>
                      <Input
                        value={editUrl}
                        onChange={(e) => setEditUrl(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-muted-foreground">
                        {t("settings_automation.email_user")}
                      </label>
                      <Input
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        placeholder="alice@jaido.fr"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">
                      {t("settings_automation.api_key_token")}
                    </label>
                    <div className="relative">
                      <Input
                        type={showApiKey ? "text" : "password"}
                        value={editApiKey}
                        onChange={(e) => setEditApiKey(e.target.value)}
                        placeholder="sk-..."
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                        {showApiKey ? (
                          <EyeOffIcon className="size-4" />
                        ) : (
                          <EyeIcon className="size-4" />
                        )}
                      </button>
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <LockIcon className="size-3" />
                      {t("settings_automation.key_encrypted")}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-1">
                    <Button variant="outline" onClick={cancelEditing}>
                      {t("settings_automation.cancel")}
                    </Button>
                    <Button onClick={handleSave}>
                      {t("settings_automation.save")}
                    </Button>
                    <Button variant="outline" onClick={handleTestConnection}>
                      <RefreshCwIcon className="size-3.5" />
                      {t("settings_automation.test_connection")}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Compte par défaut */}
      <Card className="border-primary/20 bg-primary/[0.02]">
        <CardContent className="py-5 space-y-3">
          <div className="flex items-center gap-2">
            <ZapIcon className="size-4 text-primary" />
            <h4 className="font-semibold text-sm">
              {t("settings_automation.default_account")}
            </h4>
          </div>
          <p className="text-muted-foreground text-sm">
            {t("settings_automation.default_account_desc")}
          </p>

          {hasConnected ? (
            <div className="flex items-center gap-2">
              {connectedServices.map((service) => (
                <button
                  key={service.id}
                  onClick={() => setDefaultService(service.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
                    defaultService === service.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-muted"
                  )}>
                  <LinkIcon className="size-3.5" />
                  {service.name}
                  {defaultService === service.id && (
                    <CheckIcon className="size-3.5" />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm italic text-muted-foreground">
              {t("settings_automation.no_connected_account")}
            </p>
          )}
        </CardContent>
      </Card>

      {/* URL de callback */}
      <Card>
        <CardContent className="py-5 space-y-3">
          <div className="flex items-center gap-2">
            <LinkIcon className="size-4 text-muted-foreground" />
            <h4 className="font-semibold text-sm">{t("settings_automation.callback_url")}</h4>
          </div>
          <p className="text-muted-foreground text-sm">
            {t("settings_automation.callback_desc")}
          </p>

          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={callbackUrl}
              className="font-mono text-sm bg-muted/50"
            />
            <Button variant="outline" size="sm" onClick={handleCopyUrl}>
              <CopyIcon className="size-3.5" />
              {t("settings_automation.copy")}
            </Button>
            <Button variant="outline" size="sm" onClick={handleRegenerateUrl}>
              <RefreshCwIcon className="size-3.5" />
              {t("settings_automation.regenerate")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
