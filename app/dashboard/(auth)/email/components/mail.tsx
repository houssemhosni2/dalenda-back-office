"use client";

import * as React from "react";
import { Archive, ArchiveX, Languages, Loader2, MailOpen, Mail as MailIcon, PenSquare, Reply, SparklesIcon, Trash2, Wand2, X } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { MailDialog } from "@/app/dashboard/(auth)/email/components/forward-dialog";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { MailDisplay } from "./mail-display";
import { MailList } from "./mail-list";
import { ReplySelectedDialog } from "./reply-selected-dialog";
import { useMailStore } from "../use-mail";
import type { Mail } from "../data";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";
import { NavDesktop } from "@/app/dashboard/(auth)/email/components/nav-desktop";
import { NavMobile } from "@/app/dashboard/(auth)/email/components/nav-mobile";
import { MailDisplayMobile } from "@/app/dashboard/(auth)/email/components/mail-display-mobile";
import { useTranslation } from "react-i18next";
import { Can } from "@/components/permission-gate";

interface MailProps {
  defaultLayout: number[] | undefined;
  defaultCollapsed?: boolean;
  navCollapsedSize: number;
}

export function Mail({
  defaultLayout = [20, 32, 48],
  defaultCollapsed = false,
  navCollapsedSize
}: MailProps) {
  const { t, i18n } = useTranslation();
  const [isCollapsed, setIsCollapsed] = React.useState(defaultCollapsed);
  const isMobile = useIsMobile();
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const {
    selectedMail,
    activeFolder,
    getMailsByFolder,
    mails,
    selectedAccount,
    selectedLabels,
    selectedMailIds,
    selectAllMails,
    clearMailSelection,
    archiveSelected,
    trashSelected,
    junkSelected,
    markSelectedAsRead,
    markSelectedAsUnread,
    accounts,
    fetchAccounts,
    accountsFetched,
    fetchMails,
    fetchFolderCounts,
    mailsFetched,
    priorityFilter,
    loadingFolder,
    deletingBatch,
    priorityMails,
    priorityTotal,
    loadingPriority,
    labelMails,
    labelTotal,
    loadingLabel,
    unreadMails,
    unreadTotal,
    loadingUnread,
    fetchUnreadMails,
  } = useMailStore();

  // Fetch email accounts from API once auth is ready
  React.useEffect(() => {
    if (userId > 0 && !accountsFetched) fetchAccounts(userId, tenantId);
  }, [accountsFetched, userId, tenantId, fetchAccounts]);

  // Fetch folder counts once accounts are loaded
  React.useEffect(() => {
    if (userId > 0 && accountsFetched) fetchFolderCounts(userId, tenantId, i18n.language);
  }, [accountsFetched, userId, tenantId, fetchFolderCounts, i18n.language]);

  // Fetch mails once accounts are loaded
  React.useEffect(() => {
    if (userId > 0 && accountsFetched && !mailsFetched) fetchMails(userId, tenantId, i18n.language);
  }, [accountsFetched, mailsFetched, userId, tenantId, fetchMails, i18n.language]);

  // Re-fetch mails when language changes (without clearing existing mails)
  const langRef = React.useRef(i18n.language);
  React.useEffect(() => {
    if (langRef.current !== i18n.language && accountsFetched) {
      langRef.current = i18n.language;
      // Re-fetch directly without clearing mails — keeps current list visible during fetch
      fetchMails(userId, tenantId, i18n.language);
      // Clear selected mail and fetched folders so they re-fetch with new language
      useMailStore.setState({ selectedMail: null, fetchedFolders: new Set(["inbox"]) });
    }
  }, [i18n.language, accountsFetched, userId, tenantId, fetchMails]);

  const [tab, setTab] = React.useState("all");
  const [aiPrompt, setAiPrompt] = React.useState("");
  const [aiFiltering, setAiFiltering] = React.useState(false);
  const [aiFilteredMails, setAiFilteredMails] = React.useState<Mail[] | null>(null);
  const [replySelectedOpen, setReplySelectedOpen] = React.useState(false);
  const [composeOpen, setComposeOpen] = React.useState(false);
  const [showOriginal, setShowOriginal] = React.useState(false);

  const isReadOnly = selectedAccount === "all" || (accounts.find((a) => a.email === selectedAccount)?.readOnly ?? false);

  const folderMails = React.useMemo(
    () => getMailsByFolder(activeFolder),
    [activeFolder, mails, selectedAccount, getMailsByFolder]
  );

  const handleAiFilter = React.useCallback(async () => {
    if (!aiPrompt.trim()) return;
    setAiFiltering(true);

    const RAG_API = "/api/brain";
    const apiFolder = activeFolder === "inbox" ? "INBOX" : activeFolder === "sent" ? "Sent" : activeFolder === "drafts" ? "Drafts" : activeFolder === "junk" ? "Junk" : activeFolder === "trash" ? "Trash" : activeFolder === "archive" ? "Archive" : "INBOX";

    const accountList = selectedAccount === "all" ? accounts : accounts.filter((a) => a.email === selectedAccount);

    try {
      const results = await Promise.all(
        accountList.map((account) =>
          fetch(`${RAG_API}/emails/ai/filter`, {
            method: "POST",
            headers: { "Content-Type": "application/json", accept: "application/json" },
            body: JSON.stringify({
              account_id: account.accountId,
              user_id: userId,
              tenant_id: tenantId,
              query: aiPrompt,
              folder: apiFolder,
              model_preference: "openai/gpt-oss-20b",
            }),
          })
            .then((r) => r.json())
            .then((json) => {
              const messages = json?.data?.messages ?? json?.data ?? [];
              if (!Array.isArray(messages)) return [] as Mail[];
              return messages.map((m: any): Mail => ({
                id: String(m.uid),
                name: m.from?.name || m.from?.email || "",
                email: m.from?.email || "",
                subject: m.subject || "(no subject)",
                text: m.snippet || m.subject || "",
                date: m.date,
                read: m.is_read ?? false,
                labels: [],
                folder: activeFolder,
                account: account.email,
                message_id: m.message_id || "",
                in_reply_to: m.in_reply_to || "",
                thread: m.thread || [],
              }));
            })
            .catch((err) => {
              console.error(`AI filter failed for ${account.email}:`, err);
              return [] as Mail[];
            })
        )
      );
      const allMails = results.flat();
      setAiFilteredMails(allMails);
    } catch (err) {
      console.error("AI filter failed:", err);
    } finally {
      setAiFiltering(false);
    }
  }, [aiPrompt, activeFolder, accounts, selectedAccount, userId, tenantId]);

  const clearAiFilter = React.useCallback(() => {
    setAiFilteredMails(null);
    setAiPrompt("");
  }, []);

  const filteredMails = React.useMemo(() => {
    // When AI filter is active, use results from the API directly
    if (aiFilteredMails !== null) {
      return tab === "all" ? aiFilteredMails : aiFilteredMails.filter((item) => !item.read);
    }

    // Priority filter — API-driven
    if (priorityFilter !== "all") {
      return priorityMails;
    }

    // Label filter — first label is API-driven, additional labels filter locally
    if (selectedLabels.size > 0) {
      if (selectedLabels.size === 1) return labelMails;
      return labelMails.filter((m) =>
        Array.from(selectedLabels).every((l) => m.labels.includes(l))
      );
    }

    // Unread tab — API-driven
    if (tab === "unread") {
      return unreadMails;
    }

    return folderMails;
  }, [folderMails, tab, selectedLabels, aiFilteredMails, priorityFilter, priorityMails, labelMails, unreadMails]);

  // `selectedMail` is authoritative — `setSelectedMail` merges the fetched body (bodyHtml,
  // translated text, ...) into it, but only mirrors the change into `mails`. Falling back to
  // `priorityMails`/`labelMails`/`unreadMails` by id-lookup would pick up the stale list entry
  // (text=subject, no bodyHtml) and overwrite the loaded body on the next render.
  const currentMail = selectedMail
    ? { ...(mails.find((item) => item.id === selectedMail.id) ?? {}), ...selectedMail }
    : null;

  const hasSelection = selectedMailIds.size > 0;
  const allSelected = filteredMails.length > 0 && filteredMails.every((m) => selectedMailIds.has(m.id));
  const someSelected = hasSelection && !allSelected;

  const handleSelectAll = () => {
    if (allSelected) {
      clearMailSelection();
    } else {
      selectAllMails(filteredMails.map((m) => m.id));
    }
  };

  // Clear selection when folder changes
  React.useEffect(() => {
    clearMailSelection();
  }, [activeFolder, clearMailSelection]);

  return (
    <TooltipProvider delayDuration={0}>
      <ResizablePanelGroup
        direction="horizontal"
        onLayout={(sizes: number[]) => {
          document.cookie = `react-resizable-panels:layout:mail=${JSON.stringify(sizes)}`;
        }}
        className="items-stretch">
        <ResizablePanel
          hidden={isMobile}
          defaultSize={defaultLayout[0]}
          collapsedSize={navCollapsedSize}
          collapsible={true}
          minSize={15}
          maxSize={20}
          onCollapse={() => {
            setIsCollapsed(true);
            document.cookie = `react-resizable-panels:collapsed=${JSON.stringify(true)}`;
          }}
          onResize={() => {
            setIsCollapsed(false);
            document.cookie = `react-resizable-panels:collapsed=${JSON.stringify(false)}`;
          }}
          className={cn(isCollapsed && "min-w-[50px] transition-all duration-300 ease-in-out")}>
          <NavDesktop isCollapsed={isCollapsed} />
        </ResizablePanel>
        <ResizableHandle hidden={isMobile} withHandle />
        <ResizablePanel defaultSize={defaultLayout[1]} minSize={30}>
          <Tabs
            defaultValue="all"
            className="flex h-full flex-col gap-0"
            onValueChange={(value) => {
              setTab(value);
              if (value === "unread" && userId && tenantId) {
                fetchUnreadMails(userId, tenantId, i18n.language);
              } else {
                useMailStore.setState({ unreadMails: [], unreadTotal: 0, unreadPage: 1 });
              }
            }}>
            <div className="flex items-center gap-2 px-4 py-2 flex-wrap min-w-0">
              {isMobile && <NavMobile />}
              <h1 className="text-base sm:text-xl font-bold truncate min-w-0 flex-1 sm:flex-none">{t(`mail.${activeFolder}`) || t("mail.inbox")}</h1>
              <Can resource="email" action="create">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 gap-1.5 rounded-full px-2 sm:px-3 text-xs shrink-0"
                  onClick={() => setComposeOpen(true)}
                >
                  <PenSquare className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline sm:inline">{t("mail.new_mail", "Nouveau")}</span>
                </Button>
              </Can>
              <TabsList className="sm:ml-auto bg-primary/5 border border-primary/20 h-7 p-0.5 shrink-0">
                <TabsTrigger value="all" className="cursor-pointer h-6 px-2 sm:px-3 text-[11px] sm:text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm data-[state=active]:shadow-primary/25 data-[state=inactive]:text-primary/70 data-[state=inactive]:hover:text-primary">{t("mail.all")}</TabsTrigger>
                <TabsTrigger value="unread" className="cursor-pointer h-6 px-2 sm:px-3 text-[11px] sm:text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm data-[state=active]:shadow-primary/25 data-[state=inactive]:text-primary/70 data-[state=inactive]:hover:text-primary">{t("mail.unread")}</TabsTrigger>
              </TabsList>
            </div>
            <Separator className="bg-primary/20" />

            {/* Bulk action toolbar */}
            <div className="flex items-center gap-2 px-4 py-2 border-b border-primary/20">
              <Checkbox
                checked={allSelected || (someSelected && "indeterminate")}
                onCheckedChange={handleSelectAll}
                aria-label={t("mail.select_all")}
              />
              {hasSelection ? (
                <div className="flex items-center gap-1 flex-1">
                  <span className="text-xs text-muted-foreground mr-1">
                    {t("mail.selected", { count: selectedMailIds.size })}
                  </span>
                  {deletingBatch && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => {
                        setReplySelectedOpen(true);
                      }}>
                        <Reply className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("mail.reply_selected")}</TooltipContent>
                  </Tooltip>
                  <Can resource="email" action="update">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7" disabled={deletingBatch} onClick={() => archiveSelected(userId, tenantId)}>
                          <Archive className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{t("mail.archive_action")}</TooltipContent>
                    </Tooltip>
                  </Can>
                  <Can resource="email" action="delete">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7" disabled={deletingBatch} onClick={() => trashSelected(userId, tenantId)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{t("mail.delete")}</TooltipContent>
                    </Tooltip>
                  </Can>
                  <Can resource="email" action="update">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7" disabled={deletingBatch} onClick={() => junkSelected(userId, tenantId)}>
                          <ArchiveX className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{t("mail.junk")}</TooltipContent>
                    </Tooltip>
                  </Can>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" disabled={deletingBatch} onClick={() => markSelectedAsRead(userId, tenantId)}>
                        <MailOpen className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("mail.mark_as_read")}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" disabled={deletingBatch} onClick={() => markSelectedAsUnread(userId, tenantId)}>
                        <MailIcon className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("mail.mark_as_unread")}</TooltipContent>
                  </Tooltip>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 ml-auto"
                    onClick={clearMailSelection}>
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">{t("mail.select_all")}</span>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => setShowOriginal((v) => !v)}
                    className={cn(
                      "ml-auto inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors",
                      showOriginal
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Languages className="h-3.5 w-3.5" />
                    {showOriginal ? t("mail.original", "Original") : t("mail.translated", "Translated")}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {showOriginal ? t("mail.show_translation", "Show translation") : t("mail.show_original", "Show original")}
                </TooltipContent>
              </Tooltip>
            </div>

            <div className="bg-background/95 supports-[backdrop-filter]:bg-background/60 space-y-2 p-4 backdrop-blur">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (aiPrompt.trim()) handleAiFilter();
                }}>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <SparklesIcon className={`absolute top-2.5 left-2 h-4 w-4 ${aiFiltering ? "text-primary animate-pulse" : "text-primary/60"}`} />
                    <Input
                      placeholder={t("mail.ai_filter_placeholder", "Describe what you're looking for with AI...")}
                      className="pl-8 border-primary/30 bg-primary/5 focus-visible:ring-primary/30 focus-visible:border-primary/50"
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      disabled={aiFiltering}
                    />
                  </div>
                  {aiFilteredMails !== null ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          className="shrink-0"
                          onClick={clearAiFilter}>
                          <X className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{t("mail.clear_ai_filter", "Clear AI filter")}</TooltipContent>
                    </Tooltip>
                  ) : (
                    <Button
                      type="submit"
                      size="icon"
                      className="shrink-0"
                      disabled={aiFiltering || !aiPrompt.trim()}>
                      {aiFiltering ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Wand2 className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                </div>
              </form>
              {aiFilteredMails !== null && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <SparklesIcon className="h-3 w-3 text-primary" />
                  <span>
                    {t("mail.ai_filter_results", { count: aiFilteredMails.length })}
                  </span>
                </div>
              )}
              {priorityFilter !== "all" && !loadingPriority && priorityTotal > 0 && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>
                    {priorityMails.length} / {priorityTotal} {priorityFilter === "urgent" ? t("mail.urgent_mails") : t("mail.priority_mails")}
                  </span>
                </div>
              )}
              {selectedLabels.size > 0 && !loadingLabel && labelTotal > 0 && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>
                    {labelMails.length} / {labelTotal} {Array.from(selectedLabels)[0]}
                  </span>
                </div>
              )}
              {tab === "unread" && !loadingUnread && unreadTotal > 0 && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>
                    {unreadMails.length} / {unreadTotal} {t("mail.unread")}
                  </span>
                </div>
              )}
            </div>
            <div className="min-h-0">
              <MailList items={filteredMails} tab={tab} showOriginal={showOriginal} loading={loadingUnread || loadingLabel || loadingPriority || aiFiltering || (!mailsFetched || loadingFolder) && aiFilteredMails === null} />
            </div>
          </Tabs>
        </ResizablePanel>
        <ResizableHandle hidden={isMobile} withHandle />
        <ResizablePanel defaultSize={defaultLayout[2]} hidden={isMobile} minSize={30}>
          {isMobile ? (
            <MailDisplayMobile mail={currentMail} />
          ) : (
            <MailDisplay mail={currentMail} />
          )}
        </ResizablePanel>
      </ResizablePanelGroup>

      <ReplySelectedDialog
        open={replySelectedOpen}
        onOpenChange={setReplySelectedOpen}
        selectedMails={mails.filter((m) => selectedMailIds.has(m.id))}
      />

      {/* Mobile: Floating compose button */}
      {isMobile && !isReadOnly && (
        <Can resource="email" action="create">
          <Button
            size="icon"
            className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg lg:hidden"
            onClick={() => setComposeOpen(true)}
          >
            <PenSquare className="h-5 w-5" />
            <span className="sr-only">{t("mail.new_email")}</span>
          </Button>
        </Can>
      )}

      <MailDialog mode="compose" open={composeOpen} onOpenChange={setComposeOpen} />
    </TooltipProvider>
  );
}
