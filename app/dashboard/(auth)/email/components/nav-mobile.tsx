"use client";

import * as React from "react";
import {
  AlertTriangle,
  Archive,
  ArchiveX,
  Edit3,
  File,
  Inbox,
  Send,
  Mail,
  MinusCircle,
  Star,
  Tag,
  Trash2,
} from "lucide-react";

import { Nav } from "./nav";
import { Separator } from "@/components/ui/separator";
import { AccountSwitcher } from "./account-switcher";
import { useTranslation } from "react-i18next";
import { MailFolder } from "../data";
import { useMailStore } from "../use-mail";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { HamburgerMenuIcon } from "@radix-ui/react-icons";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { AddAddressDialog } from "@/app/dashboard/(auth)/email/components/add-address-dialog";
import { ImportMcpDialog } from "@/app/dashboard/(auth)/email/components/import-mcp-dialog";
import { EditMailLabelsModal } from "@/app/dashboard/(auth)/email/components/edit-mail-labels-modal";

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

export function NavMobile() {
  const [open, setOpen] = React.useState(false);
  const [addAddressOpen, setAddAddressOpen] = React.useState(false);
  const [mcpOpen, setMcpOpen] = React.useState(false);
  const [manageOpen, setManageOpen] = React.useState(false);
  const { t, i18n } = useTranslation();
  const { accounts, activeFolder, setActiveFolder, getFolderCount, removeAccount, updateAccount, selectedLabels, toggleLabel, priorityFilter, setPriorityFilter, imapLabels, fetchImapLabels, fetchLabels, fetchPriorityConfig } = useMailStore();
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);

  React.useEffect(() => {
    if (accounts.length > 0 && userId && tenantId) {
      fetchLabels(userId, tenantId);
      fetchImapLabels(userId, tenantId, i18n.language);
      fetchPriorityConfig(userId, tenantId, i18n.language);
    }
  }, [accounts.length, userId, tenantId, i18n.language]);

  const standardFolders = new Set(["INBOX", "Sent", "Drafts", "Junk", "Trash", "Archive", "Spam"]);
  const filteredImapLabels = imapLabels.filter((l) => {
    if (!l.displayName?.trim()) return false;
    if (standardFolders.has(l.name)) return false;
    // Also exclude inbox-like names (localized variants)
    const nameLower = l.name.toLowerCase();
    if (nameLower === "inbox" || nameLower.includes("boîte de réception") || nameLower.includes("boite de reception")) return false;
    return true;
  });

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
    { title: t("mail.trash"), folder: "trash", icon: Trash2 },
  ];


  const principalEmail = accounts[0]?.email;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon">
          <HamburgerMenuIcon />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="overflow-auto [&>button:first-of-type]:hidden flex flex-col">
        <VisuallyHidden>
          <DialogHeader>
            <DialogTitle>{t("mail.navigation")}</DialogTitle>
          </DialogHeader>
        </VisuallyHidden>

        <div>
          <div className="flex h-[52px] items-center justify-center px-2">
            <AccountSwitcher isCollapsed={false} />
          </div>

          <Separator />

          <Nav
            isCollapsed={false}
            links={folderLinks.map((link) => {
              const count = getFolderCount(link.folder);
              return {
                title: link.title,
                label: count > 0 ? String(count) : "",
                icon: link.icon,
                variant: activeFolder === link.folder ? "default" : "ghost",
                onClick: () => {
                  setActiveFolder(link.folder, userId, tenantId, i18n.language);
                  setOpen(false);
                }
              };
            })}
          />

          <Separator />

          {filteredImapLabels.length > 0 && (
            <Nav
              isCollapsed={false}
              links={filteredImapLabels.map((label) => ({
                title: label.displayName,
                label: label.total > 0 ? String(label.total) : "",
                icon: Tag,
                iconColor: label.color,
                variant: (selectedLabels.has(label.name) ? "default" : "ghost") as "default" | "ghost",
                onClick: () => { toggleLabel(label.name, userId, tenantId, i18n.language); setOpen(false); },
              }))}
            />
          )}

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

        </div>

        <Separator />

        <div className="px-4 py-2 space-y-1.5">
          <Button
            type="button"
            variant={priorityFilter === "urgent" ? "default" : "outline"}
            size="sm"
            className="w-full justify-start gap-2"
            onClick={() => { setPriorityFilter(priorityFilter === "urgent" ? "all" : "urgent", userId, tenantId, i18n.language); setOpen(false); }}>
            <AlertTriangle className="h-3.5 w-3.5" />
            {t("mail.urgent_mails")}
          </Button>
          <Button
            type="button"
            variant={priorityFilter === "priority" ? "default" : "outline"}
            size="sm"
            className="w-full justify-start gap-2"
            onClick={() => { setPriorityFilter(priorityFilter === "priority" ? "all" : "priority", userId, tenantId, i18n.language); setOpen(false); }}>
            <Star className="h-3.5 w-3.5" />
            {t("mail.priority_mails")}
          </Button>
        </div>

        <div className="flex-1" />

        <div className="border-t px-4 py-3">
          <Dialog open={manageOpen} onOpenChange={setManageOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="w-full">
                <Mail className="h-4 w-4" />
                {t("mail.manage_accounts")}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px] p-0">
              <DialogHeader className="px-6 pt-6 pb-2">
                <DialogTitle className="text-base">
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
      </SheetContent>
      <AddAddressDialog open={addAddressOpen} onOpenChange={setAddAddressOpen} />
      <ImportMcpDialog open={mcpOpen} onOpenChange={setMcpOpen} />
    </Sheet>
  );
}
