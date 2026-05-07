import { ComponentProps, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { formatDistanceToNow } from "date-fns";
import { fr, enUS } from "date-fns/locale";
import { Tag, Check, X } from "lucide-react";
import { Mail } from "../data";
import { useMailStore } from "../use-mail";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface MailListProps {
  items: Mail[];
  loading?: boolean;
  tab?: string;
  showOriginal?: boolean;
}

export function MailList({ items, loading, tab, showOriginal = false }: MailListProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const dateFnsLocale = lang === "fr" ? fr : enUS;
  const { selectedMail, setSelectedMail, selectedMailIds, toggleMailSelection, imapLabels, toggleMailLabelOnMail, fetchMoreMails, loadingMore, hasMore, activeFolder, markAsRead, markAsUnread, labelColors, priorityFilter, priorityMails, priorityTotal, loadingMorePriority, fetchMorePriorityMails, selectedLabels, labelMails, labelTotal, loadingMoreLabel, fetchMoreLabelMails, unreadMails, unreadTotal, loadingMoreUnread, fetchMoreUnreadMails } = useMailStore();
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const lastCheckedIndex = useRef<number | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Detect which filter mode is active
  const isPriority = priorityFilter !== "all";
  const isLabel = selectedLabels.size > 0;
  const isUnread = tab === "unread";

  // Infinite scroll via IntersectionObserver on a sentinel element
  const canLoadMore = isPriority
    ? priorityMails.length < priorityTotal && !loadingMorePriority
    : isLabel
    ? labelMails.length < labelTotal && !loadingMoreLabel
    : isUnread
    ? unreadMails.length < unreadTotal && !loadingMoreUnread
    : hasMore[activeFolder] && !loadingMore;
  const isLoadingMore = isPriority ? loadingMorePriority : isLabel ? loadingMoreLabel : isUnread ? loadingMoreUnread : loadingMore;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !canLoadMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && canLoadMore) {
          if (isPriority) {
            fetchMorePriorityMails(userId, tenantId, lang);
          } else if (isLabel) {
            fetchMoreLabelMails(userId, tenantId, lang);
          } else if (isUnread) {
            fetchMoreUnreadMails(userId, tenantId, lang);
          } else {
            fetchMoreMails(userId, tenantId, lang);
          }
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [canLoadMore, isPriority, fetchMoreMails, fetchMorePriorityMails, userId, tenantId, lang]);

  const handleCheckboxClick = (e: React.MouseEvent, mailId: string, index: number) => {
    e.stopPropagation();
    if (e.shiftKey && lastCheckedIndex.current !== null) {
      const start = Math.min(lastCheckedIndex.current, index);
      const end = Math.max(lastCheckedIndex.current, index);
      const ids = items.slice(start, end + 1).map((m) => m.id);
      const allSelected = ids.every((id) => selectedMailIds.has(id));
      ids.forEach((id) => {
        const isSelected = selectedMailIds.has(id);
        if (allSelected && isSelected) toggleMailSelection(id);
        else if (!allSelected && !isSelected) toggleMailSelection(id);
      });
    } else {
      toggleMailSelection(mailId);
    }
    lastCheckedIndex.current = index;
  };

  const getTranslated = (item: Mail, field: "subject" | "text") => {
    if (lang !== "en" && item.translations?.[lang]) {
      return item.translations[lang][field];
    }
    return item[field];
  };

  if (loading) {
    return (
      <ScrollArea className="h-full">
        <div className="flex flex-col gap-2 p-4 pt-0">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-start gap-2 rounded-lg border p-3">
              <Skeleton className="mt-1 h-4 w-4 shrink-0 rounded" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <Skeleton className="h-3.5 w-48" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
                <div className="flex gap-1.5">
                  <Skeleton className="h-5 w-14 rounded-full" />
                  <Skeleton className="h-5 w-10 rounded-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="flex flex-col gap-2 p-4 pt-0">
        {[...items].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((item, index) => {
          const isChecked = selectedMailIds.has(item.id);
          const displaySubject = showOriginal
            ? (item.subjectOriginal || item.subject)
            : getTranslated(item, "subject");
          const displayText = showOriginal ? item.text : getTranslated(item, "text");
          const displaySubtext = showOriginal
            ? (item.subtextOriginal || item.subtext)
            : item.subtext;
          return (
            <div
              key={item.id}
              className={cn(
                "group relative flex items-start gap-2 rounded-lg border p-3 text-left text-sm transition-all",
                selectedMail?.id === item.id && "bg-accent/70",
                isChecked && "bg-primary/5 border-primary/30",
                !(isChecked || selectedMail?.id === item.id) && "hover:bg-accent/70"
              )}>
              <div
                className="mt-1 shrink-0"
                onClick={(e) => e.stopPropagation()}>
                <Checkbox
                  checked={isChecked}
                  onClick={(e) => handleCheckboxClick(e, item.id, index)}
                  className="translate-y-[1px]"
                />
              </div>
              <div
                role="button"
                tabIndex={0}
                className="flex flex-1 flex-col items-start gap-2 text-left min-w-0 cursor-pointer"
                onClick={() => setSelectedMail(item, userId, tenantId, lang)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelectedMail(item, userId, tenantId, lang); } }}>
                <div className="flex w-full flex-col gap-1">
                  <div className="flex items-center">
                    <div className="flex items-center gap-2">
                      <div className="font-semibold">{item.name}</div>
                      <span
                        className={cn(
                          "flex h-2 w-2 rounded-full cursor-pointer shrink-0",
                          item.read ? "bg-transparent border border-muted-foreground/30 hover:border-blue-600" : "bg-blue-600 hover:bg-blue-400"
                        )}
                        title={item.read ? "Mark as unread" : "Mark as read"}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (item.read) markAsUnread(item.id, userId, tenantId);
                          else markAsRead(item.id, userId, tenantId);
                        }}
                      />
                    </div>
                    <div
                      className={cn(
                        "ml-auto text-xs",
                        selectedMail?.id === item.id ? "text-foreground" : "text-muted-foreground"
                      )}>
                      {formatDistanceToNow(new Date(item.date), {
                        addSuffix: true,
                        locale: dateFnsLocale
                      })}
                    </div>
                  </div>
                  <div className="text-xs font-medium">{displaySubject}</div>
                  {(() => {
                    const preview = displaySubtext || displayText;
                    if (!preview) return null;
                    const truncated = preview.length > 120 ? `${preview.substring(0, 120)}...` : preview;
                    return (
                      <div className="text-muted-foreground line-clamp-2 text-xs">
                        {truncated}
                      </div>
                    );
                  })()}
                </div>
                {/* labels placement */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.labels.map((label) => {
                    const color = labelColors[label];
                    return (
                      <Badge
                        key={label}
                        variant={getBadgeVariantFromLabel(label)}
                        className="gap-1 pr-1 cursor-pointer"
                        style={color ? { borderColor: color, backgroundColor: `${color}20`, color } : undefined}
                        onClick={(e) => { e.stopPropagation(); toggleMailLabelOnMail(item.id, label, userId, tenantId); }}
                      >
                        {label}
                        <X className="h-2.5 w-2.5 opacity-60 hover:opacity-100" />
                      </Badge>
                    );
                  })}
                  <Popover>
                    <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <button className="flex h-5 items-center gap-1 rounded-full border border-dashed border-primary/30 px-1.5 text-[10px] text-primary/70 hover:text-primary hover:border-primary/60 hover:bg-primary/10 transition-colors cursor-pointer">
                        <Tag className="h-2.5 w-2.5" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-44 p-1" align="start" onClick={(e) => e.stopPropagation()}>
                      <div className="space-y-0.5">
                        {imapLabels.map((ml) => {
                          const active = item.labels.includes(ml.name);
                          return (
                            <button
                              key={ml.name}
                              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-muted transition-colors"
                              onClick={() => toggleMailLabelOnMail(item.id, ml.name, userId, tenantId)}
                            >
                              <Tag className="h-2.5 w-2.5 shrink-0" style={ml.color ? { color: ml.color, fill: ml.color } : undefined} />
                              <span className="flex-1 text-left truncate">{ml.displayName}</span>
                              {active && <Check className="h-3 w-3 text-primary shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>
          );
        })}
        {/* Sentinel for infinite scroll */}
        {canLoadMore && <div ref={sentinelRef} className="h-1" />}
        {isLoadingMore && (
          <>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={`skeleton-${i}`} className="flex items-start gap-2 rounded-lg border p-3">
                <Skeleton className="mt-1 h-4 w-4 shrink-0 rounded" />
                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <Skeleton className="h-3.5 w-48" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </ScrollArea>
  );
}

function getBadgeVariantFromLabel(label: string): ComponentProps<typeof Badge>["variant"] {
  if (["work"].includes(label.toLowerCase())) {
    return "default";
  }

  if (["personal"].includes(label.toLowerCase())) {
    return "outline";
  }

  return "secondary";
}
