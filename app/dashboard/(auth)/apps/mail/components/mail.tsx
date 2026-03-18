"use client";

import * as React from "react";
import { Archive, ArchiveX, MailOpen, Mail as MailIcon, PenSquare, Reply, Search, Trash2, X } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { MailDialog } from "@/app/dashboard/(auth)/apps/mail/components/forward-dialog";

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
import { NavDesktop } from "@/app/dashboard/(auth)/apps/mail/components/nav-desktop";
import { NavMobile } from "@/app/dashboard/(auth)/apps/mail/components/nav-mobile";
import { MailDisplayMobile } from "@/app/dashboard/(auth)/apps/mail/components/mail-display-mobile";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation();
  const [isCollapsed, setIsCollapsed] = React.useState(defaultCollapsed);
  const isMobile = useIsMobile();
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
  } = useMailStore();
  const [tab, setTab] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [replySelectedOpen, setReplySelectedOpen] = React.useState(false);
  const [composeOpen, setComposeOpen] = React.useState(false);

  const isReadOnly = selectedAccount === "all" || (accounts.find((a) => a.email === selectedAccount)?.readOnly ?? false);

  const folderMails = React.useMemo(
    () => getMailsByFolder(activeFolder),
    [activeFolder, mails, selectedAccount, getMailsByFolder]
  );

  const filteredMails = React.useMemo(() => {
    let result = tab === "all" ? folderMails : folderMails.filter((item) => !item.read);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.subject.toLowerCase().includes(q) ||
          item.email.toLowerCase().includes(q) ||
          item.text.toLowerCase().includes(q)
      );
    }
    if (selectedLabels.size > 0) {
      result = result.filter((item) =>
        Array.from(selectedLabels).every((label) => item.labels.includes(label))
      );
    }
    return result;
  }, [folderMails, tab, search, selectedLabels]);

  const currentMail = mails.find((item) => item.id === selectedMail?.id) || null;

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
            onValueChange={(value) => setTab(value)}>
            <div className="flex items-center px-4 py-2">
              <div className="flex items-center gap-2">
                {isMobile && <NavMobile />}
                <h1 className="text-xl font-bold">{t(`mail.${activeFolder}`) || t("mail.inbox")}</h1>
              </div>
              <TabsList className="ml-auto">
                <TabsTrigger value="all">{t("mail.all")}</TabsTrigger>
                <TabsTrigger value="unread">{t("mail.unread")}</TabsTrigger>
              </TabsList>
            </div>
            <Separator />

            {/* Bulk action toolbar */}
            <div className="flex items-center gap-2 px-4 py-2 border-b">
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
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={archiveSelected}>
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("mail.archive_action")}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={trashSelected}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("mail.delete")}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={junkSelected}>
                        <ArchiveX className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("mail.junk")}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={markSelectedAsRead}>
                        <MailOpen className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("mail.mark_as_read")}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={markSelectedAsUnread}>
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
            </div>

            <div className="bg-background/95 supports-[backdrop-filter]:bg-background/60 p-4 backdrop-blur">
              <form>
                <div className="relative">
                  <Search className="text-muted-foreground absolute top-2.5 left-2 h-4 w-4" />
                  <Input
                    placeholder={t("mail.search")}
                    className="pl-8"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </form>
            </div>
            <div className="min-h-0">
              <MailList items={filteredMails} />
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
        <Button
          size="icon"
          className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg lg:hidden"
          onClick={() => setComposeOpen(true)}
        >
          <PenSquare className="h-5 w-5" />
          <span className="sr-only">{t("mail.new_email")}</span>
        </Button>
      )}

      <MailDialog mode="compose" open={composeOpen} onOpenChange={setComposeOpen} />
    </TooltipProvider>
  );
}
