"use client";

import { format } from "date-fns";
import { enUS, fr } from "date-fns/locale";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { Mail } from "../data";

interface MailViewDialogProps {
  mail: Mail | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MailViewDialog({ mail, open, onOpenChange }: MailViewDialogProps) {
  const { t, i18n } = useTranslation();
  const dateFnsLocale = i18n.language === "fr" ? fr : enUS;

  const initials = mail?.name
    ? mail.name
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "?";

  const formattedDate = mail?.date
    ? format(new Date(mail.date), "PPpp", { locale: dateFnsLocale })
    : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] max-h-[85vh] !flex !flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-4 border-b">
          <DialogTitle className="text-base font-semibold leading-tight pr-8">
            {mail?.subject || t("mail.no_subject", "(sans objet)")}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("mail.view_description", "Aperçu du message")}
          </DialogDescription>

          <div className="flex items-start gap-3 pt-3">
            <Avatar className="h-9 w-9 shrink-0">
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium">{mail?.name}</span>
                <span className="text-xs text-muted-foreground">&lt;{mail?.email}&gt;</span>
              </div>
              <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                <span>{formattedDate}</span>
                {mail?.labels && mail.labels.length > 0 && (
                  <>
                    <span>·</span>
                    <div className="flex flex-wrap gap-1">
                      {mail.labels.slice(0, 3).map((label) => (
                        <Badge key={label} variant="secondary" className="h-4 px-1.5 text-[10px] font-normal">
                          {label}
                        </Badge>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4">
          {mail?.bodyHtml ? (
            <div
              className="prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed"
              dangerouslySetInnerHTML={{ __html: mail.bodyHtml }}
            />
          ) : (
            <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-foreground">
              {mail?.text || t("mail.no_content", "Aucun contenu")}
            </pre>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
