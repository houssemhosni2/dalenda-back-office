"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LogOutIcon, Trash2Icon, AlertTriangleIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";

export default function Page() {
  const { t } = useTranslation();
  const [confirmInput, setConfirmInput] = useState("");
  const [accepted, setAccepted] = useState(false);

  const CONFIRM_TEXT = t("settings_account_mgmt.delete_code");
  const canDelete = confirmInput === CONFIRM_TEXT && accepted;

  function handleLogout() {
    toast.success(t("settings_account_mgmt.logging_out"));
  }

  function handleDelete() {
    if (!canDelete) return;
    toast.error(t("settings_account_mgmt.account_deleted"));
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">{t("settings_account_mgmt.title")}</h3>
        <p className="text-muted-foreground text-sm">
          {t("settings_account_mgmt.subtitle")}
        </p>
      </div>

      {/* Se déconnecter */}
      <Card>
        <CardContent className="flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <LogOutIcon className="size-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{t("settings_account_mgmt.logout")}</p>
              <p className="text-muted-foreground text-sm">
                {t("settings_account_mgmt.logout_desc")}
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            {t("settings_account_mgmt.logout_btn")}
          </Button>
        </CardContent>
      </Card>

      {/* Fermer définitivement */}
      <Card className="border-red-200">
        <CardContent className="py-5 space-y-4">
          <div className="flex items-center gap-3">
            <Trash2Icon className="size-5 text-red-500" />
            <div>
              <p className="text-sm font-semibold text-red-600">
                {t("settings_account_mgmt.delete_account")}
              </p>
              <p className="text-muted-foreground text-sm">
                {t("settings_account_mgmt.delete_desc")}
              </p>
            </div>
          </div>

          {/* Warning */}
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-2 dark:bg-red-950/20 dark:border-red-900">
            <div className="flex items-center gap-2">
              <AlertTriangleIcon className="size-4 text-red-500" />
              <p className="text-sm font-semibold text-red-600">
                {t("settings_account_mgmt.warning")}
              </p>
            </div>
            <p className="text-muted-foreground text-sm">
              {t("settings_account_mgmt.warning_desc")}
            </p>
          </div>

          {/* Confirm input */}
          <div className="space-y-2">
            <p className="text-sm">
              {t("settings_account_mgmt.confirm_type")}{" "}
              <span className="font-semibold text-red-600 tracking-wider text-xs">
                {CONFIRM_TEXT}
              </span>
            </p>
            <Input
              placeholder={t("settings_account_mgmt.type_here")}
              value={confirmInput}
              onChange={(e) => setConfirmInput(e.target.value)}
            />
          </div>

          {/* Checkbox */}
          <div className="flex items-start gap-2">
            <Checkbox
              id="accept-delete"
              checked={accepted}
              onCheckedChange={(v) => setAccepted(v === true)}
              className="mt-0.5"
            />
            <label htmlFor="accept-delete" className="text-sm text-muted-foreground">
              {t("settings_account_mgmt.understand")}{" "}
              <span className="font-semibold text-red-600">{t("settings_account_mgmt.definitive")}</span>{" "}
              {t("settings_account_mgmt.understand_desc")}
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setConfirmInput("");
                setAccepted(false);
              }}>
              {t("settings_account_mgmt.cancel")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!canDelete}
              onClick={handleDelete}
              className="border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-40">
              {t("settings_account_mgmt.confirm_delete")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
