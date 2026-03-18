import { ComponentProps, useRef } from "react";
import { useTranslation } from "react-i18next";
import { formatDistanceToNow } from "date-fns";
import { fr, enUS } from "date-fns/locale";
import { Mail } from "../data";
import { useMailStore } from "../use-mail";
import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";

interface MailListProps {
  items: Mail[];
}

export function MailList({ items }: MailListProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const dateFnsLocale = lang === "fr" ? fr : enUS;
  const { selectedMail, setSelectedMail, selectedMailIds, toggleMailSelection } = useMailStore();
  const lastCheckedIndex = useRef<number | null>(null);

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

  return (
    <ScrollArea className="h-full">
      <div className="flex flex-col gap-2 p-4 pt-0">
        {items.map((item, index) => {
          const isChecked = selectedMailIds.has(item.id);
          const displaySubject = getTranslated(item, "subject");
          const displayText = getTranslated(item, "text");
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
              <button
                className="flex flex-1 flex-col items-start gap-2 text-left min-w-0"
                onClick={() => setSelectedMail(item)}>
                <div className="flex w-full flex-col gap-1">
                  <div className="flex items-center">
                    <div className="flex items-center gap-2">
                      <div className="font-semibold">{item.name}</div>
                      {!item.read && <span className="flex h-2 w-2 rounded-full bg-blue-600" />}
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
                </div>
                <div className="text-muted-foreground line-clamp-2 text-xs">
                  {displayText.substring(0, 300)}
                </div>
                {item.labels.length ? (
                  <div className="flex items-center gap-2">
                    {item.labels.map((label) => (
                      <Badge key={label} variant={getBadgeVariantFromLabel(label)}>
                        {label}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </button>
            </div>
          );
        })}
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
