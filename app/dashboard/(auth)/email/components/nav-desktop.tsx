"use client";

import {
  Archive,
  File,
  Inbox,
  Send,
  Mail,
  MinusCircle,
  ArchiveX,
  Trash2,
  Tag,
  Edit3,
  AlertTriangle,
  Star,
  Settings2,
  X,
  Plus,
  Settings,
  Bell,
} from "lucide-react";

import { useTranslation } from "react-i18next";
import { Nav } from "./nav";
import { Separator } from "@/components/ui/separator";
import * as React from "react";
import { cn } from "@/lib/utils";
import { AccountSwitcher } from "./account-switcher";
import { MailFolder } from "../data";
import { useMailStore } from "../use-mail";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";
import { BrandIcon } from "@/app/dashboard/(auth)/settings/connectivity/page";

import { AddAddressDialog } from "@/app/dashboard/(auth)/email/components/add-address-dialog";
import { ImportMcpDialog } from "@/app/dashboard/(auth)/email/components/import-mcp-dialog";
import { EditMailLabelsModal } from "@/app/dashboard/(auth)/email/components/edit-mail-labels-modal";
import { EmailRemindersDialog } from "@/app/dashboard/(auth)/email/components/email-reminders-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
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
  const { accounts, activeFolder, selectedAccount, removeAccount, updateAccount, setActiveFolder, getFolderCount, mails, selectedLabels, toggleLabel, priorityFilter, setPriorityFilter, urgentKeywords, setUrgentKeywords, urgentPrompt, setUrgentPrompt, priorityLabels, setPriorityLabels, priorityPrompt, setPriorityPrompt, imapLabels, fetchImapLabels, fetchLabels, fetchPriorityConfig, updatePriorityConfig, resetPriorityConfig, priorityTotal } = useMailStore();
  const { t, i18n } = useTranslation();
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const [addAddressOpen, setAddAddressOpen] = React.useState(false);
  const [urgentSettingsOpen, setUrgentSettingsOpen] = React.useState(false);
  const [editKeywords, setEditKeywords] = React.useState<string[]>([]);
  const [newKeyword, setNewKeyword] = React.useState("");
  const [editPrompt, setEditPrompt] = React.useState("");
  const [prioritySettingsOpen, setPrioritySettingsOpen] = React.useState(false);
  const [editPriorityLabels, setEditPriorityLabels] = React.useState<string[]>([]);
  const [newPriorityLabel, setNewPriorityLabel] = React.useState("");
  const [editPriorityPrompt, setEditPriorityPrompt] = React.useState("");
  const [mcpOpen, setMcpOpen] = React.useState(false);
  const [manageOpen, setManageOpen] = React.useState(false);
  const [remindersOpen, setRemindersOpen] = React.useState(false);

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

  // Fetch IMAP labels, label colors, and priority config once accounts are loaded.
  // Priority config is language-aware, so refetch when i18n.language changes.
  React.useEffect(() => {
    if (accounts.length > 0 && userId && tenantId) {
      fetchLabels(userId, tenantId);
      fetchImapLabels(userId, tenantId, i18n.language);
      fetchPriorityConfig(userId, tenantId, i18n.language);
    }
  }, [accounts.length, userId, tenantId, i18n.language]);

  // Exclude standard folder names (already shown as nav folders)
  const standardFolders = new Set(["INBOX", "Sent", "Drafts", "Junk", "Trash", "Archive", "Spam"]);
  const filteredImapLabels = imapLabels.filter((l) => {
    if (!l.displayName?.trim()) return false;
    if (standardFolders.has(l.name)) return false;
    // Also exclude inbox-like names (localized variants)
    const nameLower = l.name.toLowerCase();
    if (nameLower === "inbox" || nameLower.includes("boîte de réception") || nameLower.includes("boite de reception")) return false;
    return true;
  });

  const principalEmail = accounts[0]?.email;

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0">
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
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <Nav
          isCollapsed={isCollapsed}
          links={folderLinks.map((link) => {
            const count = getFolderCount(link.folder);
            return {
              title: link.title,
              label: count > 0 ? String(count) : "",
              icon: link.icon,
              variant: activeFolder === link.folder ? "default" : "ghost",
              onClick: () => setActiveFolder(link.folder, userId, tenantId, i18n.language)
            };
          })}
        />

        <Separator />

        {filteredImapLabels.length > 0 && (
          <Nav
            isCollapsed={isCollapsed}
            links={filteredImapLabels.map((label) => ({
              title: label.displayName,
              label: label.total > 0 ? String(label.total) : "",
              icon: Tag,
              iconColor: label.color,
              variant: (selectedLabels.has(label.name) ? "default" : "ghost") as "default" | "ghost",
              onClick: () => toggleLabel(label.name, userId, tenantId, i18n.language),
            }))}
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
      </div>

      <div className="shrink-0">
        <Separator />

        {(() => {
          const urgentCount = priorityFilter === "urgent" ? priorityTotal : 0;
          const prioCount = priorityFilter === "priority" ? priorityTotal : 0;

          if (isCollapsed) {
            return (
              <div className="flex flex-col items-center gap-1 px-2 py-2">
                <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => setPriorityFilter(priorityFilter === "urgent" ? "all" : "urgent", userId, tenantId, i18n.language)}
                      className={cn(
                        "relative flex h-9 w-9 items-center justify-center rounded-md transition-all cursor-pointer",
                        priorityFilter === "urgent"
                          ? "bg-red-500/10 ring-1 ring-red-500/20"
                          : "hover:bg-primary/10 hover:text-primary"
                      )}>
                      <AlertTriangle className={cn("h-4 w-4", priorityFilter === "urgent" ? "text-red-500" : "text-muted-foreground")} />
                      {urgentCount > 0 && (
                        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                          {urgentCount}
                        </span>
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="flex items-center gap-2">
                    {t("mail.urgent_mails")}
                    {urgentCount > 0 && <span className="text-muted-foreground">{urgentCount}</span>}
                  </TooltipContent>
                </Tooltip>
                <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => setPriorityFilter(priorityFilter === "priority" ? "all" : "priority", userId, tenantId, i18n.language)}
                      className={cn(
                        "relative flex h-9 w-9 items-center justify-center rounded-md transition-all cursor-pointer",
                        priorityFilter === "priority"
                          ? "bg-amber-500/10 ring-1 ring-amber-500/20"
                          : "hover:bg-primary/10 hover:text-primary"
                      )}>
                      <Star className={cn("h-4 w-4", priorityFilter === "priority" ? "text-amber-500 fill-amber-500" : "text-muted-foreground")} />
                      {prioCount > 0 && (
                        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white">
                          {prioCount}
                        </span>
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="flex items-center gap-2">
                    {t("mail.priority_mails")}
                    {prioCount > 0 && <span className="text-muted-foreground">{prioCount}</span>}
                  </TooltipContent>
                </Tooltip>
                <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => setRemindersOpen(true)}
                      className="relative flex h-9 w-9 items-center justify-center rounded-md transition-all cursor-pointer hover:bg-primary/10 hover:text-primary">
                      <Bell className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="flex items-center gap-2">
                    {t("mail.email_reminders", "Rappels d'emails")}
                  </TooltipContent>
                </Tooltip>
              </div>
            );
          }

          return (
            <div className="px-4 py-2.5 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
                {t("mail.smart_filters", "Filtres intelligents")}
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPriorityFilter(priorityFilter === "urgent" ? "all" : "urgent", userId, tenantId, i18n.language)}
                  className={cn(
                    "flex flex-1 items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium transition-all",
                    priorityFilter === "urgent"
                      ? "bg-red-500/10 text-red-600 dark:text-red-400 ring-1 ring-red-500/20"
                      : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
                  )}>
                  <AlertTriangle className={cn("h-3.5 w-3.5 shrink-0", priorityFilter === "urgent" ? "text-red-500" : "text-muted-foreground")} />
                  <span className="flex-1 text-start">{t("mail.urgent_mails")}</span>
                  {urgentCount > 0 && (
                    <span className={cn(
                      "flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold",
                      priorityFilter === "urgent"
                        ? "bg-red-500 text-white"
                        : "bg-muted-foreground/15 text-muted-foreground"
                    )}>
                      {urgentCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                  onClick={() => { setEditKeywords([...urgentKeywords]); setNewKeyword(""); setEditPrompt(urgentPrompt); setUrgentSettingsOpen(true); }}>
                  <Settings2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPriorityFilter(priorityFilter === "priority" ? "all" : "priority", userId, tenantId, i18n.language)}
                  className={cn(
                    "flex flex-1 items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium transition-all",
                    priorityFilter === "priority"
                      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20"
                      : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
                  )}>
                  <Star className={cn("h-3.5 w-3.5 shrink-0", priorityFilter === "priority" ? "text-amber-500 fill-amber-500" : "text-muted-foreground")} />
                  <span className="flex-1 text-start">{t("mail.priority_mails")}</span>
                  {prioCount > 0 && (
                    <span className={cn(
                      "flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold",
                      priorityFilter === "priority"
                        ? "bg-amber-500 text-white"
                        : "bg-muted-foreground/15 text-muted-foreground"
                    )}>
                      {prioCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                  onClick={() => { setEditPriorityLabels([...priorityLabels]); setNewPriorityLabel(""); setEditPriorityPrompt(priorityPrompt); setPrioritySettingsOpen(true); }}>
                  <Settings2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setRemindersOpen(true)}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all">
                <Bell className="h-3.5 w-3.5 shrink-0" />
                <span className="flex-1 text-start">{t("mail.email_reminders", "Rappels d'emails")}</span>
              </button>
            </div>
          );
        })()}
      </div>

      {/* Urgent keywords customization dialog */}
      <Dialog open={urgentSettingsOpen} onOpenChange={setUrgentSettingsOpen}>
          <DialogContent className="sm:max-w-[520px]">
            <DialogHeader>
              <DialogTitle>{t("mail.customize_urgent", "Personnaliser les email urgents")}</DialogTitle>
              <label className="text-xs font-medium text-muted-foreground">{t("mail.urgent_label_header", "Les emails nécessitent une action immédiate")}</label>
            </DialogHeader>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {editKeywords.map((kw, i) => (
                  <Badge key={i} variant="outline" className="gap-1 pr-1">
                    {kw}
                    <button
                      type="button"
                      onClick={() => setEditKeywords((prev) => prev.filter((_, idx) => idx !== i))}
                      className="ml-0.5 rounded-full hover:bg-primary/20 p-0.5 cursor-pointer">
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  placeholder={t("mail.add_keyword", "Définir les mots clés")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newKeyword.trim()) {
                      e.preventDefault();
                      setEditKeywords((prev) => [...prev, newKeyword.trim().toLowerCase()]);
                      setNewKeyword("");
                    }
                  }}
                  className="h-8 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  className="h-8 px-2"
                  disabled={!newKeyword.trim()}
                  onClick={() => {
                    setEditKeywords((prev) => [...prev, newKeyword.trim().toLowerCase()]);
                    setNewKeyword("");
                  }}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t("mail.urgent_prompt", "Décrire ce qui rend un email urgent aux yeux de l'assistant personnel")}</label>
                <Input
                  value={editPrompt}
                  onChange={(e) => setEditPrompt(e.target.value)}
                  placeholder={t("mail.urgent_prompt_placeholder", "Ex: Réunion, Deadline, Lieu, Paiement ...")}
                  className="h-8 text-sm"
                />
              </div>
              <div className="flex justify-between pt-2">
                <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={async () => {
                  if (userId && tenantId) {
                    await resetPriorityConfig("urgent", userId, tenantId);
                    setEditKeywords([...useMailStore.getState().urgentKeywords]);
                    setEditPrompt(useMailStore.getState().urgentPrompt);
                  }
                }}>
                  {t("mail.reset", "Réinitialiser")}
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setUrgentSettingsOpen(false)}>
                    {t("mail.cancel")}
                  </Button>
                  <Button size="sm" onClick={() => {
                    setUrgentKeywords(editKeywords);
                    setUrgentPrompt(editPrompt);
                    setUrgentSettingsOpen(false);
                    if (userId && tenantId) updatePriorityConfig("urgent", editKeywords, editPrompt.trim() ? [editPrompt.trim()] : [], userId, tenantId);
                  }}>
                    {t("mail.save", "Enregistrer")}
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Priority settings dialog */}
        <Dialog open={prioritySettingsOpen} onOpenChange={setPrioritySettingsOpen}>
          <DialogContent className="sm:max-w-[520px]">
            <DialogHeader>
              <DialogTitle>{t("mail.customize_priority", "Personnaliser les email prioritaires")}</DialogTitle>
              <label className="text-xs font-medium text-muted-foreground">{t("mail.priority_label_header", "Les emails méritent attention mais peuvent attendre")}</label>
            </DialogHeader>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {editPriorityLabels.map((lbl, i) => (
                  <Badge key={i} variant="outline" className="gap-1 pr-1">
                    {lbl}
                    <button
                      type="button"
                      onClick={() => setEditPriorityLabels((prev) => prev.filter((_, idx) => idx !== i))}
                      className="ml-0.5 rounded-full hover:bg-primary/20 p-0.5 cursor-pointer">
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newPriorityLabel}
                  onChange={(e) => setNewPriorityLabel(e.target.value)}
                  placeholder={t("mail.add_label", "Ajouter un mot-clé ...")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newPriorityLabel.trim()) {
                      e.preventDefault();
                      setEditPriorityLabels((prev) => [...prev, newPriorityLabel.trim().toLowerCase()]);
                      setNewPriorityLabel("");
                    }
                  }}
                  className="h-8 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  className="h-8 px-2"
                  disabled={!newPriorityLabel.trim()}
                  onClick={() => {
                    setEditPriorityLabels((prev) => [...prev, newPriorityLabel.trim().toLowerCase()]);
                    setNewPriorityLabel("");
                  }}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t("mail.priority_prompt", "Décrire ce qui rend un email important aux yeux de l'assistant personnel")}</label>
                <Input
                  value={editPriorityPrompt}
                  onChange={(e) => setEditPriorityPrompt(e.target.value)}
                  placeholder={t("mail.priority_prompt_placeholder", "Ex: Facture, Rendez-vous, Résultat, Document ...")}
                  className="h-8 text-sm"
                />
              </div>
              <div className="flex justify-between pt-2">
                <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={async () => {
                  if (userId && tenantId) {
                    await resetPriorityConfig("important", userId, tenantId);
                    setEditPriorityLabels([...useMailStore.getState().priorityLabels]);
                    setEditPriorityPrompt(useMailStore.getState().priorityPrompt);
                  }
                }}>
                  {t("mail.reset", "Réinitialiser")}
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPrioritySettingsOpen(false)}>
                    {t("mail.cancel")}
                  </Button>
                  <Button size="sm" onClick={() => {
                    setPriorityLabels(editPriorityLabels);
                    setPriorityPrompt(editPriorityPrompt);
                    setPrioritySettingsOpen(false);
                    if (userId && tenantId) updatePriorityConfig("important", editPriorityLabels, editPriorityPrompt.trim() ? [editPriorityPrompt.trim()] : [], userId, tenantId);
                  }}>
                    {t("mail.save", "Enregistrer")}
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

      {!isCollapsed && (
        <div className="shrink-0 px-4 py-3 border-t">
          <Dialog open={manageOpen} onOpenChange={setManageOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="w-full">
                <Settings className="h-4 w-4" />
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
                      {account.slug ? (
                        <BrandIcon slug={account.slug} className="h-5 w-5 shrink-0" />
                      ) : (
                        <Mail className="h-5 w-5 shrink-0 text-muted-foreground" />
                      )}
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

      <AddAddressDialog open={addAddressOpen} onOpenChange={setAddAddressOpen} />
      <ImportMcpDialog open={mcpOpen} onOpenChange={setMcpOpen} />
      <EmailRemindersDialog open={remindersOpen} onOpenChange={setRemindersOpen} />
    </div>
  );
}
