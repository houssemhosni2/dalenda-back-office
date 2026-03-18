"use client";

import {
  Archive,
  File,
  Inbox,
  Send,
  PenSquare,
  Mail,
  MinusCircle,
  ArchiveX,
  Tag,
  Edit,
  Edit2,
  Edit3,
} from "lucide-react";

import { useTranslation } from "react-i18next";
import { Nav } from "./nav";
import { Separator } from "@/components/ui/separator";
import * as React from "react";
import { cn } from "@/lib/utils";
import { AccountSwitcher } from "./account-switcher";
import { MailFolder } from "../data";
import { useMailStore } from "../use-mail";
import { MailDialog } from "@/app/dashboard/(auth)/apps/mail/components/forward-dialog";
import { AddAddressDialog } from "@/app/dashboard/(auth)/apps/mail/components/add-address-dialog";
import { ImportMcpDialog } from "@/app/dashboard/(auth)/apps/mail/components/import-mcp-dialog";
import { EditMailLabelsModal } from "@/app/dashboard/(auth)/apps/mail/components/edit-mail-labels-modal";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface NavDesktopProps {
  isCollapsed: boolean;
}

export function NavDesktop({ isCollapsed }: NavDesktopProps) {
  const { accounts, activeFolder, selectedAccount, removeAccount, updateAccount, setActiveFolder, getFolderCount, mails, selectedLabels, toggleLabel, mailLabels } = useMailStore();
  const { t } = useTranslation();
  const isReadOnly = selectedAccount === "all" || (accounts.find((a) => a.email === selectedAccount)?.readOnly ?? false);
  const [composeOpen, setComposeOpen] = React.useState(false);
  const [addAddressOpen, setAddAddressOpen] = React.useState(false);
  const [mcpOpen, setMcpOpen] = React.useState(false);
  const [manageOpen, setManageOpen] = React.useState(false);

  const folderLinks: {
    title: string;
    folder: MailFolder;
    icon: typeof Inbox;
  }[] = [
    { title: t("mail.inbox"), folder: "inbox", icon: Inbox },
    { title: t("mail.drafts"), folder: "drafts", icon: File },
    { title: t("mail.sent"), folder: "sent", icon: Send },
    { title: t("mail.archive"), folder: "archive", icon: Archive },
    { title: t("mail.junk"), folder: "junk", icon: ArchiveX },

  ];

  const labelColorMap = React.useMemo(() => {
    const map: Record<string, string> = {};
    mailLabels.forEach((l) => { map[l.id] = l.color; });
    return map;
  }, [mailLabels]);

  const labelLinks = React.useMemo(() => {
    const counts = new Map<string, number>();
    const folderMails = selectedAccount === "all"
      ? mails.filter((m) => m.folder === activeFolder)
      : mails.filter((m) => m.folder === activeFolder && m.account === selectedAccount);
    folderMails.forEach((m) => m.labels.forEach((l) => counts.set(l, (counts.get(l) || 0) + 1)));
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, count]) => ({
        title: label.charAt(0).toUpperCase() + label.slice(1),
        label: String(count),
        icon: Tag,
        dot: <span className={`me-2 size-3.5 rounded-full ${labelColorMap[label] || "bg-gray-400 dark:bg-gray-700"}`} />,
        variant: (selectedLabels.has(label) ? "default" : "ghost") as "default" | "ghost",
        onClick: () => toggleLabel(label),
      }));
  }, [mails, activeFolder, selectedAccount, selectedLabels, toggleLabel, labelColorMap]);

  const principalEmail = accounts[0]?.email;

  return (
    <div className="flex h-full flex-col">
      <div>
        <div
          className={cn(
            "flex h-[52px] items-center justify-center",
            isCollapsed ? "h-[52px]" : "px-2"
          )}>
          <div className="flex w-full h-[52px] items-center justify-center">
            <AccountSwitcher isCollapsed={false} />
          </div>
        </div>

        <Separator />

        <Nav
          isCollapsed={isCollapsed}
          links={folderLinks.map((link) => {
            const count = getFolderCount(link.folder);
            return {
              title: link.title,
              label: count > 0 ? String(count) : "",
              icon: link.icon,
              variant: activeFolder === link.folder ? "default" : "ghost",
              onClick: () => setActiveFolder(link.folder)
            };
          })}
        />

        <Separator />

        {labelLinks.length > 0 && (
          <Nav
            isCollapsed={isCollapsed}
            links={labelLinks}
          />
        )}

        {!isCollapsed && (
          <div className="px-4 py-1">
            <EditMailLabelsModal>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs text-muted-foreground">
                <Edit3 className="h-3.5 w-3.5" />
                {t("mail.edit_labels")}
              </Button>
            </EditMailLabelsModal>
          </div>
        )}

        <Separator />

        {!isCollapsed && !isReadOnly && (
          <div className="px-4 py-2">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setComposeOpen(true)}>
              <PenSquare className="h-4 w-4" />
              {t("mail.new_email")}
            </Button>
          </div>
        )}
      </div>

      <div className="flex-1" />

      {!isCollapsed && (
        <div className="px-4 py-3 border-t">
          <Dialog open={manageOpen} onOpenChange={setManageOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="w-full">
                <Mail className="h-4 w-4" />
                {t("mail.manage_addresses")}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px] p-0">
              <DialogHeader className="px-6 pt-6 pb-2">
                <DialogTitle className="flex items-center gap-2 text-base">
                  {t("mail.my_email_addresses")}
                </DialogTitle>
              </DialogHeader>

              <div className="px-6 space-y-3">
                {accounts.map((account) => {
                  const isPrincipal = account.email === principalEmail;

                  return (
                    <div
                      key={account.email}
                      className="flex items-center gap-3 rounded-lg border px-4 py-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">
                          {account.email}
                        </div>
                      </div>
                      {isPrincipal ? (
                        <span className="shrink-0 text-xs font-medium text-muted-foreground">
                          {t("mail.principal")}
                        </span>
                      ) : (
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs px-2"
                            onClick={() => updateAccount(account.email, { readOnly: !account.readOnly })}>
                            {account.readOnly ? t("mail.read_only") : t("mail.read_write")}
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <button
                                type="button"
                                className="text-destructive hover:text-destructive/80 transition-colors">
                                <MinusCircle className="h-5 w-5" />
                              </button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>{t("mail.delete_account_title")}</AlertDialogTitle>
                                <AlertDialogDescription>
                                  {t("mail.delete_account_desc", { email: account.email })}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>{t("mail.cancel")}</AlertDialogCancel>
                                <AlertDialogAction onClick={() => removeAccount(account.email)}>
                                  {t("mail.delete")}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 px-6 pb-6 pt-4">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setManageOpen(false);
                    setAddAddressOpen(true);
                  }}>
                  {t("mail.add_address")}
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setManageOpen(false);
                    setMcpOpen(true);
                  }}>
                  {t("mail.import_mcp")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}

      <MailDialog mode="compose" open={composeOpen} onOpenChange={setComposeOpen} />
      <AddAddressDialog open={addAddressOpen} onOpenChange={setAddAddressOpen} />
      <ImportMcpDialog open={mcpOpen} onOpenChange={setMcpOpen} />
    </div>
  );
}
