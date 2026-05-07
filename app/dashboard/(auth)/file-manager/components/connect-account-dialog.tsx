"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, CheckCircle2, CircleUser, Eye, EyeOff, Loader2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  CATEGORIES,
  connectCloudAccount,
  type ServiceDef,
} from "@/app/dashboard/(auth)/settings/connectivity/services-data";
import { BrandIcon } from "@/app/dashboard/(auth)/settings/connectivity/page";

type Step = "select" | "configure" | "connecting" | "done";

const cloudServices: ServiceDef[] =
  CATEGORIES.find((c) => c.id === "cloud")?.services ?? [];

interface ConnectAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnected?: (serviceId: string) => void;
}

export function ConnectAccountDialog({
  open,
  onOpenChange,
  onConnected,
}: ConnectAccountDialogProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>("select");
  const [svc, setSvc] = useState<ServiceDef | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [accountLabel, setAccountLabel] = useState("default");
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  // Google Drive OAuth state
  const [gdriveMode, setGdriveMode] = useState<"oauth" | "manual">("oauth");
  const [gdriveTokens, setGdriveTokens] = useState<{ access_token: string; refresh_token: string } | null>(null);
  const [gdriveOAuthLoading, setGdriveOAuthLoading] = useState(false);
  const [gdriveOAuthError, setGdriveOAuthError] = useState<string | null>(null);

  const reset = () => {
    setStep("select");
    setSvc(null);
    setValues({});
    setAccountLabel("default");
    setShowPasswords({});
    setError(null);
    setGdriveMode("oauth");
    setGdriveTokens(null);
    setGdriveOAuthLoading(false);
    setGdriveOAuthError(null);
  };

  const handleClose = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleSelect = (service: ServiceDef) => {
    setSvc(service);
    const initial: Record<string, string> = {};
    service.fields.forEach((f) => {
      if (f.defaultValue) initial[f.key] = f.defaultValue;
    });
    setValues(initial);
    setStep("configure");
  };

  const isGoogleDrive = svc?.id === "google_drive";

  const startGoogleOAuth = async () => {
    const clientId = values.client_id?.trim();
    const clientSecret = values.client_secret?.trim();
    if (!clientId || !clientSecret) {
      setGdriveOAuthError(t("fm.gdrive_creds_required", { defaultValue: "Client ID et Client Secret sont requis" }));
      return;
    }
    setGdriveOAuthError(null);
    setGdriveOAuthLoading(true);

    const redirectUri = `${window.location.origin}/google-oauth/callback`;
    const state = Math.random().toString(36).slice(2);
    const scope = "https://www.googleapis.com/auth/drive";
    const authUrl =
      "https://accounts.google.com/o/oauth2/v2/auth" +
      `?client_id=${encodeURIComponent(clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent(scope)}` +
      `&access_type=offline` +
      `&prompt=consent` +
      `&state=${state}`;

    const popup = window.open(authUrl, "gdrive_oauth", "width=500,height=650");
    if (!popup) {
      setGdriveOAuthLoading(false);
      setGdriveOAuthError(t("fm.popup_blocked", { defaultValue: "Impossible d'ouvrir la fenêtre OAuth (popup bloqué ?)" }));
      return;
    }

    const result = await new Promise<{ code?: string; error?: string }>((resolve) => {
      const handler = (e: MessageEvent) => {
        if (e.origin !== window.location.origin) return;
        if (e.data?.type !== "google_oauth_callback") return;
        if (e.data.state !== state) return;
        window.removeEventListener("message", handler);
        clearInterval(closedCheck);
        resolve({ code: e.data.code, error: e.data.error });
      };
      window.addEventListener("message", handler);

      const closedCheck = setInterval(() => {
        if (popup.closed) {
          clearInterval(closedCheck);
          window.removeEventListener("message", handler);
          resolve({ error: t("fm.oauth_window_closed", { defaultValue: "Fenêtre fermée avant la fin de l'authentification" }) });
        }
      }, 500);
    });

    if (result.error || !result.code) {
      setGdriveOAuthLoading(false);
      setGdriveOAuthError(result.error || t("fm.oauth_canceled", { defaultValue: "Authentification annulée" }));
      return;
    }

    try {
      const res = await fetch("/api/google-oauth/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: result.code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.access_token) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setGdriveTokens({
        access_token: data.access_token,
        refresh_token: data.refresh_token || "",
      });
      toast.success(t("fm.gauth_success", { defaultValue: "Authentification Google réussie" }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("fm.gauth_failed", { defaultValue: "Échec de l'authentification Google" });
      setGdriveOAuthError(msg);
      toast.error(msg);
    } finally {
      setGdriveOAuthLoading(false);
    }
  };

  const canSubmit = (() => {
    if (!svc) return false;
    if (isGoogleDrive) {
      const hasClient = !!values.client_id?.trim() && !!values.client_secret?.trim();
      if (gdriveMode === "oauth") {
        return hasClient && !!gdriveTokens?.access_token;
      }
      return (
        hasClient &&
        !!values.access_token?.trim() &&
        !!values.refresh_token?.trim()
      );
    }
    return svc.fields.every((f) => values[f.key]?.trim());
  })();

  const handleConnect = async () => {
    if (!svc || !canSubmit) return;
    setStep("connecting");
    setError(null);

    try {
      const valuesToSend: Record<string, string> = isGoogleDrive
        ? {
            provider: "google_drive",
            credential_type: "oauth_token",
            credential_value:
              gdriveMode === "oauth"
                ? gdriveTokens?.access_token || ""
                : values.access_token?.trim() || "",
            refresh_token:
              gdriveMode === "oauth"
                ? gdriveTokens?.refresh_token || ""
                : values.refresh_token?.trim() || "",
            client_id: values.client_id?.trim() || "",
            client_secret: values.client_secret?.trim() || "",
            account_label: accountLabel.trim() || "default",
          }
        : {
            ...values,
            provider: svc.id,
            account_label: accountLabel.trim() || "default",
          };

      const response = await connectCloudAccount(svc, valuesToSend, "link_only");
      const respWithData = response as { data?: unknown } & Record<string, unknown>;
      const resultSource =
        respWithData.data && typeof respWithData.data === "object"
          ? (respWithData.data as Record<string, unknown>)
          : respWithData;
      const result = resultSource as { connected?: boolean; connection_error?: string };

      if (result?.connected === true) {
        setStep("done");
        toast.success(
          t("fm.account_connected", {
            defaultValue: "{{name}} connecté avec succès",
            name: svc.name,
          })
        );
        onConnected?.(svc.id);
        return;
      }

      const errorMessage =
        typeof result?.connection_error === "string" && result.connection_error.trim()
          ? result.connection_error
          : t("fm.connection_failed", { defaultValue: "Échec de la connexion" });
      setError(errorMessage);
      setStep("configure");
      toast.error(errorMessage);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : t("fm.connection_failed", { defaultValue: "Échec de la connexion" });
      setError(msg);
      setStep("configure");
      toast.error(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md max-h-[85vh] gap-0 p-0 flex flex-col">
        <DialogTitle className="sr-only">
          {t("fm.connect_account", { defaultValue: "Connecter un compte" })}
        </DialogTitle>

        {/* Header */}
        <div className="flex items-center gap-3 border-b px-6 py-5">
          {step === "configure" && (
            <button
              onClick={() => {
                setStep("select");
                setError(null);
              }}
              className="text-muted-foreground hover:text-foreground transition-colors"
              aria-label={t("fm.back", { defaultValue: "Retour" })}
            >
              <ArrowLeft className="size-4" />
            </button>
          )}
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/15">
            <CircleUser className="size-4 text-primary" />
          </div>
          <div className="min-w-0">
            <h2 className="font-semibold text-base truncate">
              {step === "configure" && svc
                ? svc.name
                : t("fm.connect_account", { defaultValue: "Connecter un compte" })}
            </h2>
            <p className="text-muted-foreground text-xs mt-0.5 truncate">
              {step === "configure"
                ? t("fm.enter_credentials", { defaultValue: "Saisissez vos identifiants pour ce service." })
                : t("fm.connect_account_desc", {
                    defaultValue:
                      "Choisissez un fournisseur cloud à connecter pour synchroniser vos fichiers.",
                  })}
            </p>
          </div>
        </div>

        {/* Step: select */}
        {step === "select" && (
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <div className="flex flex-col gap-1.5">
              {cloudServices.map((service) => (
                <button
                  key={service.id}
                  onClick={() => handleSelect(service)}
                  className="group flex items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted/60 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex size-9 items-center justify-center rounded-md shadow-sm",
                        service.color
                      )}
                    >
                      <BrandIcon slug={service.slug} className="size-5" />
                    </span>
                    <div>
                      <p className="text-sm font-medium">{service.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {service.fields.map((f) => f.label).join(" · ")}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                  >
                    {t("fm.connect", { defaultValue: "Connecter" })}
                  </Badge>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step: configure */}
        {step === "configure" && svc && (
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("fm.account_label", { defaultValue: "Étiquette du compte" })}</Label>
              <Input
                value={accountLabel}
                onChange={(e) => setAccountLabel(e.target.value)}
                placeholder="default"
              />
            </div>

            {isGoogleDrive ? (
              <div className="space-y-3 rounded-xl border bg-muted/20 p-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setGdriveMode("oauth")}
                    className={cn(
                      "flex-1 rounded-lg border px-3 py-2 text-xs font-medium transition-all",
                      gdriveMode === "oauth"
                        ? "border-primary bg-primary/5 text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {t("fm.gdrive_oauth", { defaultValue: "Se connecter avec Google" })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGdriveMode("manual")}
                    className={cn(
                      "flex-1 rounded-lg border px-3 py-2 text-xs font-medium transition-all",
                      gdriveMode === "manual"
                        ? "border-primary bg-primary/5 text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {t("fm.gdrive_manual", { defaultValue: "Saisie manuelle des tokens" })}
                  </button>
                </div>

                <CredentialField
                  fieldKey="client_id"
                  label="client_id"
                  placeholder="xxxxxxxxxx.apps.googleusercontent.com"
                  values={values}
                  setValues={(updater) => {
                    setValues(updater);
                    setGdriveTokens(null);
                  }}
                  showPasswords={showPasswords}
                  setShowPasswords={setShowPasswords}
                />
                <CredentialField
                  fieldKey="client_secret"
                  label="client_secret"
                  placeholder="GOCSPX-..."
                  type="password"
                  values={values}
                  setValues={(updater) => {
                    setValues(updater);
                    setGdriveTokens(null);
                  }}
                  showPasswords={showPasswords}
                  setShowPasswords={setShowPasswords}
                />

                {gdriveMode === "oauth" ? (
                  <div className="space-y-2 pt-1">
                    <Button
                      type="button"
                      variant={gdriveTokens ? "outline" : "default"}
                      size="sm"
                      onClick={startGoogleOAuth}
                      disabled={
                        gdriveOAuthLoading ||
                        !values.client_id?.trim() ||
                        !values.client_secret?.trim()
                      }
                      className="w-full"
                    >
                      {gdriveOAuthLoading
                        ? t("fm.gauth_loading", { defaultValue: "Authentification..." })
                        : gdriveTokens
                          ? t("fm.gauth_reauth", { defaultValue: "Ré-authentifier avec Google" })
                          : t("fm.gdrive_oauth", { defaultValue: "Se connecter avec Google" })}
                    </Button>

                    {gdriveTokens && (
                      <div className="flex items-center gap-2 rounded-md border border-green-500/30 bg-green-500/5 px-3 py-2 text-xs">
                        <CheckCircle2 className="size-4 text-green-600" />
                        <span className="text-green-700 dark:text-green-400">
                          {t("fm.gauth_tokens_received", { defaultValue: "Tokens OAuth reçus (access + refresh)" })}
                        </span>
                      </div>
                    )}

                    {gdriveOAuthError && (
                      <div className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs text-red-600">
                        <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                        <span>{gdriveOAuthError}</span>
                      </div>
                    )}

                    <p className="text-[10px] text-muted-foreground leading-relaxed">
                      {t("fm.gdrive_redirect_hint", {
                        defaultValue:
                          "Ajoutez {{redirect}} comme URI de redirection autorisée dans votre client OAuth Google Cloud.",
                        redirect:
                          typeof window !== "undefined"
                            ? `${window.location.origin}/google-oauth/callback`
                            : "<origin>/google-oauth/callback",
                      })}
                    </p>
                  </div>
                ) : (
                  <>
                    <CredentialField
                      fieldKey="access_token"
                      label="access_token"
                      placeholder="ya29.xxx..."
                      type="password"
                      values={values}
                      setValues={setValues}
                      showPasswords={showPasswords}
                      setShowPasswords={setShowPasswords}
                    />
                    <CredentialField
                      fieldKey="refresh_token"
                      label="refresh_token"
                      placeholder="1//04..."
                      type="password"
                      values={values}
                      setValues={setValues}
                      showPasswords={showPasswords}
                      setShowPasswords={setShowPasswords}
                    />
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {svc.fields.map((field) => (
                  <CredentialField
                    key={field.key}
                    fieldKey={field.key}
                    label={field.label}
                    placeholder={field.placeholder}
                    type={field.type}
                    values={values}
                    setValues={setValues}
                    showPasswords={showPasswords}
                    setShowPasswords={setShowPasswords}
                  />
                ))}
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs text-red-600">
                <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>
        )}

        {/* Step: connecting */}
        {step === "connecting" && (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 py-10">
            <Loader2 className="size-10 text-primary animate-spin" />
            <p className="text-sm font-medium">
              {t("fm.connecting", { defaultValue: "Connexion en cours..." })}
            </p>
            {svc && (
              <p className="text-xs text-muted-foreground">{svc.name}</p>
            )}
          </div>
        )}

        {/* Step: done */}
        {step === "done" && (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 py-10">
            <div className="flex size-14 items-center justify-center rounded-full bg-green-500/15">
              <CheckCircle2 className="size-8 text-green-600" />
            </div>
            <p className="text-base font-semibold">
              {t("fm.connection_success", { defaultValue: "Compte connecté !" })}
            </p>
            {svc && (
              <p className="text-xs text-muted-foreground">{svc.name}</p>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="border-t px-6 py-3 flex items-center justify-between gap-2">
          <Link
            href="/dashboard/settings/account"
            onClick={() => handleClose(false)}
            className="text-primary/80 hover:text-primary text-xs transition-colors"
          >
            {t("fm.manage_all_accounts", {
              defaultValue: "Gérer tous les comptes connectés",
            })}
          </Link>
          <div className="flex items-center gap-2">
            {step === "configure" && (
              <Button
                size="sm"
                onClick={handleConnect}
                disabled={!canSubmit}
              >
                {t("fm.connect", { defaultValue: "Connecter" })}
              </Button>
            )}
            {step === "done" && (
              <Button size="sm" onClick={() => handleClose(false)}>
                {t("fm.done", { defaultValue: "Terminé" })}
              </Button>
            )}
            {step !== "done" && (
              <button
                className="text-muted-foreground hover:text-foreground text-sm transition-colors cursor-pointer"
                onClick={() => handleClose(false)}
                disabled={step === "connecting"}
              >
                {t("fm.close", { defaultValue: "Fermer" })}
              </button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface CredentialFieldProps {
  fieldKey: string;
  label: string;
  placeholder?: string;
  type?: "text" | "password" | "number";
  values: Record<string, string>;
  setValues: (updater: (prev: Record<string, string>) => Record<string, string>) => void;
  showPasswords: Record<string, boolean>;
  setShowPasswords: (updater: (prev: Record<string, boolean>) => Record<string, boolean>) => void;
}

function CredentialField({
  fieldKey,
  label,
  placeholder,
  type,
  values,
  setValues,
  showPasswords,
  setShowPasswords,
}: CredentialFieldProps) {
  const isPassword = type === "password";
  const visible = !!showPasswords[fieldKey];
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <div className="relative">
        <Input
          type={isPassword ? (visible ? "text" : "password") : type ?? "text"}
          value={values[fieldKey] ?? ""}
          onChange={(e) => setValues((prev) => ({ ...prev, [fieldKey]: e.target.value }))}
          placeholder={placeholder}
          className={isPassword ? "pr-9" : undefined}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() =>
              setShowPasswords((prev) => ({ ...prev, [fieldKey]: !prev[fieldKey] }))
            }
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
