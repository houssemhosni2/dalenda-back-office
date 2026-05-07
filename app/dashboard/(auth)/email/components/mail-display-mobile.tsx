import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addDays, addHours, format, nextSaturday, startOfWeek } from "date-fns";
import { fr, enUS, Locale } from "date-fns/locale";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import {
  Archive,
  ArchiveX,
  CalendarClock,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Clock,
  Forward,
  Globe,
  Kanban,
  Languages,
  ListChecks,
  Loader2,
  Mic,
  Reply,
  ReplyAll,
  Settings,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X
} from "lucide-react";
import { useMailStore } from "@/app/dashboard/(auth)/email/use-mail";
import { useVoiceToText } from "@/app/dashboard/(auth)/email/use-voice-to-text";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";

import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { allLanguages } from "@/hooks/use-preferred-language";
import { Mail } from "../data";
import { ForwardDialog } from "./forward-dialog";
import { EmailChipsInput } from "./email-chips-input";
import { MailBodyHtml } from "./mail-body-html";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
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

type Tone = "professional" | "creative" | "technical" | "pedagogical" | "marketing" | "analysis" | "conversational" | "legal";

const TONE_KEYS: { value: Tone; labelKey: string; emoji: string }[] = [
  { value: "professional", labelKey: "mail.tone_professional", emoji: "✉️" },
  { value: "creative", labelKey: "mail.tone_creative", emoji: "🎨" },
  { value: "technical", labelKey: "mail.tone_technical", emoji: "⚙️" },
  { value: "pedagogical", labelKey: "mail.tone_pedagogical", emoji: "📚" },
  { value: "marketing", labelKey: "mail.tone_marketing", emoji: "🔥" },
  { value: "analysis", labelKey: "mail.tone_analysis", emoji: "📊" },
  { value: "conversational", labelKey: "mail.tone_conversational", emoji: "💬" },
  { value: "legal", labelKey: "mail.tone_legal", emoji: "⚖️" },
];

const USER_NAME = "Alice Martin";

function htmlToPlainText(html: string): string {
  if (!html) return "";
  const withBreaks = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**")
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*")
    .replace(/<u[^>]*>([\s\S]*?)<\/u>/gi, "_$1_");
  const tmp = document.createElement("div");
  tmp.innerHTML = withBreaks;
  const text = tmp.textContent || tmp.innerText || "";
  return text.replace(/\n{3,}/g, "\n\n").trim();
}

function FlagImage({ country, size = 20 }: { country: string; size?: number }) {
  const h = Math.round(size * 0.75);
  return (
    <img
      src={`https://flagcdn.com/${size}x${h}/${country}.png`}
      srcSet={`https://flagcdn.com/${size * 2}x${h * 2}/${country}.png 2x`}
      width={size}
      height={h}
      alt={country.toUpperCase()}
      className="inline-block rounded-[3px] object-cover"
    />
  );
}

function extractOriginalText(text: string): string {
  const lines = text.split("\n");
  const originalLines: string[] = [];
  for (const line of lines) {
    if (/^\[.+\]\s/.test(line)) break;
    originalLines.push(line);
  }
  return originalLines.join("\n").trimEnd();
}

async function aiTranslate(text: string, targetLang: string): Promise<string> {
  const RAG_API = "/api/brain";
  const lang = allLanguages.find((l) => l.code === targetLang);
  const label = lang?.label ?? targetLang;
  const sep = `── ${label} ${"─".repeat(Math.max(0, 34 - label.length))}`;
  try {
    const r = await fetch(`${RAG_API}/emails/ai/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        text,
        target_languages: [targetLang],
        model_preference: "openai/gpt-oss-20b",
      }),
    });
    const json = await r.json();
    const data = json?.data;
    const translated = data?.translations?.[targetLang] ?? data?.translated_text ?? data?.translation ?? text;
    return `${sep}\n${typeof translated === "string" ? translated : text}`;
  } catch {
    return `${sep}\n${text}`;
  }
}

type ReplyType = "favorable" | "negative" | "schedule" | "";


function getWeekSlots(locale: Locale) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let monday = startOfWeek(today, { weekStartsOn: 1 });
  // If we're past Friday (weekend), jump to next Monday
  if (today > addDays(monday, 4)) {
    monday = addDays(monday, 7);
  }
  const slots: { day: Date; label: string; times: string[] }[] = [];
  for (let i = 0; i < 5; i++) {
    const day = addDays(monday, i);
    if (day < today) continue;
    const dayLabel = format(day, "EEE d", { locale });
    const dayTimes =
      i % 2 === 0
        ? ["09:00 - 10:00", "14:00 - 15:00"]
        : ["10:00 - 11:00", "16:00 - 17:00"];
    slots.push({ day, label: dayLabel, times: dayTimes });
  }
  return slots;
}

function generateAiReply(
  type: "favorable" | "negative",
  tone: Tone,
  name: string,
  subject: string
): string {
  const firstName = name.split(" ")[0];
  const sign = (full: boolean) => (full ? USER_NAME : USER_NAME.split(" ")[0]);

  const replies: Record<typeof type, Record<Tone, string>> = {
    favorable: {
      professional: `Bonjour ${firstName},\n\nMerci pour votre email. C'est noté et validé de mon côté. Je reviens vers vous rapidement avec les détails.\n\nCordialement,\n${sign(false)}`,
      creative: `Salut ${firstName},\n\nMerci pour ton message ! C'est tout bon pour moi concernant "${subject}", on fait comme ça.\n\nÀ bientôt !\n${sign(false)}`,
      technical: `${firstName},\n\nBien reçu. Validé. Je prépare les spécifications techniques.\n\nCordialement,\n${sign(false)}`,
      pedagogical: `Bonjour ${firstName},\n\nMerci pour votre message. Je suis favorable à cette proposition.\n\nBien à vous,\n${sign(false)}`,
      marketing: `Hey ${firstName} !\n\nExcellente idée ! C'est exactement ce qu'il nous faut pour "${subject}". On avance !\n\n${sign(false)}`,
      analysis: `Bonjour ${firstName},\n\nAprès analyse de votre proposition concernant "${subject}", je confirme mon accord.\n\nCordialement,\n${sign(true)}`,
      conversational: `Hey ${firstName},\n\nTop, ça me va parfaitement ! On est sur la même longueur d'onde pour "${subject}".\n\nÀ plus !\n${sign(false)}`,
      legal: `Cher(e) ${name},\n\nJe vous remercie pour votre message concernant "${subject}". J'accuse bonne réception et donne suite favorablement à votre demande.\n\nVeuillez agréer mes salutations distinguées.\n${sign(true)}`,
    },
    negative: {
      professional: `Bonjour ${firstName},\n\nMerci pour votre message concernant "${subject}". Malheureusement, cela ne sera pas possible de mon côté pour le moment.\n\nCordialement,\n${sign(false)}`,
      creative: `Salut ${firstName},\n\nMerci pour ton message. Désolé mais ça ne va pas être possible cette fois-ci pour "${subject}".\n\nÀ bientôt !\n${sign(false)}`,
      technical: `${firstName},\n\nAprès évaluation technique, cette approche n'est pas viable dans le contexte actuel.\n\nCordialement,\n${sign(false)}`,
      pedagogical: `Bonjour ${firstName},\n\nMerci pour votre proposition. Après réflexion, je ne pense pas que ce soit la meilleure approche.\n\nBien à vous,\n${sign(false)}`,
      marketing: `Hey ${firstName},\n\nMerci pour l'idée ! Malheureusement, ça ne colle pas avec notre stratégie actuelle.\n\n${sign(false)}`,
      analysis: `Bonjour ${firstName},\n\nAprès analyse, les données ne soutiennent pas cette proposition.\n\nCordialement,\n${sign(true)}`,
      conversational: `Hey ${firstName},\n\nDésolé, ça ne va pas le faire pour moi cette fois. On se rattrape une prochaine fois !\n\nÀ plus !\n${sign(false)}`,
      legal: `Cher(e) ${name},\n\nJe vous remercie pour votre message. Après réflexion, je ne suis malheureusement pas en mesure de donner suite à cette demande.\n\nCordialement,\n${sign(true)}`,
    }
  };
  return replies[type][tone];
}

interface MailDisplayProps {
  mail: Mail | null;
}

export function MailDisplayMobile({ mail }: MailDisplayProps) {
  const [open, setOpen] = React.useState(false);
  const today = new Date();
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const [replyText, setReplyText] = useState("");
  const [tone, setTone] = useState<Tone>("professional");
  const [activeReplyType, setActiveReplyType] = useState<ReplyType>("");
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [aiExpanded, setAiExpanded] = useState(false);
  const [replyCc, setReplyCc] = useState<string[]>([]);
  const [replyBcc, setReplyBcc] = useState<string[]>([]);
  const [showReplyCc, setShowReplyCc] = useState(false);
  const [showReplyBcc, setShowReplyBcc] = useState(false);
  const [isTranslatingReply, setIsTranslatingReply] = useState(false);
  const { selectedMail, setSelectedMail, archiveMail, trashMail, junkMail, markAsUnread, sendReply, saveDraft, accounts, selectedAccount, threadMessages, loadingThread, fetchThreadMessages, clearThread, deletingMailId, loadingBody } =
    useMailStore();
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const isReadOnly = accounts.find((a) => a.email === selectedAccount)?.readOnly ?? false;
  const sentRef = useRef(false);

  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const dateFnsLocale = lang === "fr" ? fr : enUS;
  const [showTranslated, setShowTranslated] = useState(false);

  const hasTranslation = !!(mail && lang !== "en" && mail.translations?.[lang]);
  const displaySubject = showTranslated && hasTranslation ? mail?.translations?.[lang]?.subject : mail?.subject;
  const displayText = showTranslated && hasTranslation ? mail?.translations?.[lang]?.text : mail?.text;

  const replyTypeKey = (type: string) => {
    if (type === "favorable") return t("mail.favorable");
    if (type === "negative") return t("mail.negative");
    return t("mail.propose_slot");
  };

  // Fetch thread messages when selected mail has a thread
  // mail.thread arrives async from the detail API, so we also watch its length
  const threadLength = mail?.thread?.length ?? 0;
  useEffect(() => {
    if (mail && mail.thread && mail.thread.length > 0 && userId && tenantId) {
      fetchThreadMessages(mail, userId, tenantId, lang);
    } else {
      clearThread();
    }
  }, [mail?.id, threadLength]);

  // Build full conversation: thread messages + current mail, sorted chronologically
  const conversationMessages = useMemo(() => {
    if (!mail) return [];
    const all = [...threadMessages];
    if (!all.some((m) => m.id === mail.id)) {
      all.push(mail);
    }
    all.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return all;
  }, [mail, threadMessages]);

  const hasThread = conversationMessages.length > 1;

  const weekSlots = useMemo(() => getWeekSlots(dateFnsLocale), [dateFnsLocale]);

  const [aiReplyLoading, setAiReplyLoading] = useState(false);
  const [previousSuggestion, setPreviousSuggestion] = useState<string | null>(null);
  const [aiFeedback, setAiFeedback] = useState("");

  const handleAiReply = useCallback(
    async (type: "favorable" | "negative", feedbackText?: string) => {
      if (!mail) return;
      setActiveReplyType(type);

      const account = accounts.find((a) => a.email === mail.account);
      if (!account || !userId || !tenantId) {
        setReplyText(generateAiReply(type, tone, mail.name, mail.subject));
        setPreviousSuggestion(null);
        replyRef.current?.focus();
        return;
      }

      setAiReplyLoading(true);
      try {
        const RAG_API = "/api/brain";
        const payload: Record<string, unknown> = {
          account_id: account.accountId,
          user_id: userId,
          tenant_id: tenantId,
          uid: Number(mail.id),
          folder: mail.folder === "inbox" ? "INBOX" : mail.folder === "sent" ? "Sent" : mail.folder === "drafts" ? "Drafts" : mail.folder === "junk" ? "Junk" : mail.folder === "trash" ? "Trash" : mail.folder === "archive" ? "Archive" : "INBOX",
          tone_id: typeof tone === "number" ? tone : 1,
          reply_type: type,
          propose_slot: false,
          available_slots: [],
          language: i18n.language,
          model_preference: "openai/gpt-oss-20b",
        };
        if (feedbackText && previousSuggestion) {
          payload.previous_suggestion = previousSuggestion;
          payload.feedback = feedbackText;
        }
        const res = await fetch(`${RAG_API}/emails/ai/reply-suggest`, {
          method: "POST",
          headers: { "Content-Type": "application/json", accept: "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        const bodyHtml = json?.data?.body_html || json?.data?.body || "";
        setPreviousSuggestion(bodyHtml);
        setAiFeedback("");
        setReplyText(htmlToPlainText(bodyHtml));
      } catch {
        setReplyText(generateAiReply(type, tone, mail.name, mail.subject));
        setPreviousSuggestion(null);
      } finally {
        setAiReplyLoading(false);
        replyRef.current?.focus();
      }
    },
    [mail, tone, accounts, userId, tenantId, i18n.language, previousSuggestion]
  );

  const handleScheduleSlot = useCallback(
    (slot: string, dayLabel: string) => {
      if (!mail) return;
      const firstName = mail.name.split(" ")[0];
      const signName = (tone === "legal" || tone === "analysis") ? USER_NAME : USER_NAME.split(" ")[0];
      const text =
        (tone === "legal" || tone === "professional")
          ? `Bonjour ${firstName},\n\nJe vous propose le créneau suivant : ${dayLabel} de ${slot}.\nN'hésitez pas à me confirmer ou à proposer un autre horaire.\n\nCordialement,\n${signName}`
          : tone === "conversational"
            ? `Hey ${firstName},\n\nJe te propose ${dayLabel} de ${slot}. Dis-moi si ça te va !\n\nÀ plus !\n${signName}`
            : tone === "marketing"
              ? `Hey ${firstName} ! 📅\n\nOn se cale ${dayLabel} de ${slot} ? Confirme-moi ou propose autre chose !\n\nÀ plus ! 🎯\n${signName}`
              : `Bonjour ${firstName},\n\nJe vous propose le créneau suivant : ${dayLabel} de ${slot}.\nN'hésitez pas à me confirmer ou à proposer un autre horaire.\n\nCordialement,\n${signName}`;
      setReplyText(text);
      setActiveReplyType("schedule");
      setScheduleOpen(false);
      replyRef.current?.focus();
    },
    [mail, tone]
  );

  const handleClearDraft = useCallback(() => {
    setReplyText("");
    setActiveReplyType("");
    setPreviousSuggestion(null);
    setAiFeedback("");
  }, []);

  const handleVoiceResult = useCallback((transcript: string) => {
    setReplyText((prev) => prev + (prev ? " " : "") + transcript);
    replyRef.current?.focus();
  }, []);

  const { isListening, isSupported, interim, start: startVoice, stop: stopVoice } = useVoiceToText({
    onResult: handleVoiceResult
  });

  const toggleVoice = useCallback(() => {
    if (isListening) {
      stopVoice();
    } else {
      startVoice();
    }
  }, [isListening, startVoice, stopVoice]);

  useEffect(() => {
    setShowTranslated(false);
  }, [mail?.id]);

  useEffect(() => {
    if (selectedMail) {
      setOpen(true);
    }
  }, [selectedMail]);

  useEffect(() => {
    if (!open) {
      if (!sentRef.current && mail && replyText.trim()) {
        saveDraft(
          mail.email,
          `Re: ${mail.subject.replace(/^Re:\s*/i, "")}`,
          replyText.trim(),
          replyCc,
          replyBcc
        );
        setReplyText("");
        setReplyCc([]);
        setReplyBcc([]);
        setShowReplyCc(false);
        setShowReplyBcc(false);
      }
      sentRef.current = false;
      setSelectedMail(null);
    }
  }, [open]);

  const handleArchive = () => {
    if (mail) {
      archiveMail(mail.id, userId, tenantId);
      setOpen(false);
    }
  };

  const handleTrash = () => {
    if (mail) {
      trashMail(mail.id, userId, tenantId);
      setOpen(false);
    }
  };

  const handleJunk = () => {
    if (mail) {
      junkMail(mail.id, userId, tenantId);
      setOpen(false);
    }
  };

  const handleReply = () => {
    replyRef.current?.focus();
  };

  const handleReplyAll = () => {
    if (mail?.cc && mail.cc.length > 0) {
      setReplyCc([...mail.cc]);
      setShowReplyCc(true);
    }
    replyRef.current?.focus();
  };

  const [forwardOpen, setForwardOpen] = useState(false);

  const handleForward = () => {
    setForwardOpen(true);
  };

  const handleMarkAsUnread = () => {
    if (mail) markAsUnread(mail.id, userId, tenantId);
  };

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerContent className="h-[80vh]">
        <VisuallyHidden>
          <DialogHeader>
            <DialogTitle>{t("mail.mail_display")}</DialogTitle>
          </DialogHeader>
        </VisuallyHidden>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center p-2">
            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" disabled={!mail || mail.folder === "archive"} onClick={handleArchive}>
                    <Archive className="h-4 w-4" />
                    <span className="sr-only">{t("mail.archive_action")}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t("mail.archive_action")}</TooltipContent>
              </Tooltip>

              <AlertDialog>
                <Tooltip>
                  <AlertDialogTrigger asChild>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" disabled={!mail || mail.folder === "junk"}>
                        <ArchiveX className="h-4 w-4" />
                        <span className="sr-only">{t("mail.report")}</span>
                      </Button>
                    </TooltipTrigger>
                  </AlertDialogTrigger>
                  <TooltipContent>{t("mail.report")}</TooltipContent>
                </Tooltip>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("mail.report_title")}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("mail.report_desc")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("mail.cancel")}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleJunk}>
                      {t("mail.report")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" disabled={!mail || deletingMailId === mail?.id} onClick={handleTrash}>
                    {deletingMailId === mail?.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    <span className="sr-only">{t("mail.move_to_trash")}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t("mail.move_to_trash")}</TooltipContent>
              </Tooltip>

              <Separator orientation="vertical" className="mx-1 h-6" />

              <Tooltip>
                <Popover>
                  <PopoverTrigger asChild>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" disabled={!mail}>
                        <Clock className="h-4 w-4" />
                        <span className="sr-only">{t("mail.snooze")}</span>
                      </Button>
                    </TooltipTrigger>
                  </PopoverTrigger>
                  <PopoverContent className="flex w-[535px] p-0">
                    <div className="flex flex-col gap-2 border-r px-2 py-4">
                      <div className="px-4 text-sm font-medium">{t("mail.snooze_until")}</div>
                      <div className="grid min-w-[250px] gap-1">
                        <Button variant="ghost" className="justify-start font-normal">
                          {t("mail.later_today")}{" "}
                          <span className="text-muted-foreground ml-auto">
                            {format(addHours(today, 4), "E, h:m b", { locale: dateFnsLocale })}
                          </span>
                        </Button>
                        <Button variant="ghost" className="justify-start font-normal">
                          {t("mail.tomorrow")}
                          <span className="text-muted-foreground ml-auto">
                            {format(addDays(today, 1), "E, h:m b", { locale: dateFnsLocale })}
                          </span>
                        </Button>
                        <Button variant="ghost" className="justify-start font-normal">
                          {t("mail.this_weekend")}
                          <span className="text-muted-foreground ml-auto">
                            {format(nextSaturday(today), "E, h:m b", { locale: dateFnsLocale })}
                          </span>
                        </Button>
                        <Button variant="ghost" className="justify-start font-normal">
                          {t("mail.next_week")}
                          <span className="text-muted-foreground ml-auto">
                            {format(addDays(today, 7), "E, h:m b", { locale: dateFnsLocale })}
                          </span>
                        </Button>
                      </div>
                    </div>
                    <div className="p-2">
                      <Calendar />
                    </div>
                  </PopoverContent>
                </Popover>
                <TooltipContent>{t("mail.snooze")}</TooltipContent>
              </Tooltip>
            </div>

            {!isReadOnly && (
              <div className="ml-auto flex items-center gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" disabled={!mail} onClick={handleReply}>
                      <Reply className="h-4 w-4" />
                      <span className="sr-only">{t("mail.reply")}</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{t("mail.reply")}</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" disabled={!mail} onClick={handleReplyAll}>
                      <ReplyAll className="h-4 w-4" />
                      <span className="sr-only">{t("mail.reply_all")}</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{t("mail.reply_all")}</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" disabled={!mail} onClick={handleForward}>
                      <Forward className="h-4 w-4" />
                      <span className="sr-only">{t("mail.forward")}</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{t("mail.forward")}</TooltipContent>
                </Tooltip>
              </div>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" disabled={!mail}>
                  <Settings className="mr-1.5 h-4 w-4" />
                  {t("mail.actions")}
                  <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                  {t("mail.schedule")}
                </DropdownMenuLabel>
                <DropdownMenuItem
                  onClick={() => toast.success(t("mail.event_added"))}
                  className="flex items-start gap-3 py-2">
                  <CalendarPlus className="text-primary mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="text-sm font-medium">{t("mail.add_to_calendar")}</div>
                    <div className="text-muted-foreground text-xs">{t("mail.add_to_calendar_desc")}</div>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => toast.success(t("mail.task_list_created"))}
                  className="flex items-start gap-3 py-2">
                  <ListChecks className="text-emerald-500 mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="text-sm font-medium">{t("mail.create_task_list")}</div>
                    <div className="text-muted-foreground text-xs">{t("mail.create_task_list_desc")}</div>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => toast.success(t("mail.task_added_kanban"))}
                  className="flex items-start gap-3 py-2">
                  <Kanban className="text-blue-500 mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="text-sm font-medium">{t("mail.add_to_kanban")}</div>
                    <div className="text-muted-foreground text-xs">{t("mail.add_to_kanban_desc")}</div>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleMarkAsUnread}>{t("mail.mark_as_unread")}</DropdownMenuItem>
                <DropdownMenuItem>{t("mail.add_label")}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <Separator />

          {mail && (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto">
              {/* Thread / conversation view */}
              {hasThread ? (
                <>
                  {loadingThread ? (
                    <div className="flex flex-col gap-3 p-4">
                      <div className="h-4 w-full animate-pulse rounded bg-muted" />
                      <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
                      <div className="h-4 w-4/6 animate-pulse rounded bg-muted" />
                    </div>
                  ) : (
                    <Accordion
                      type="multiple"
                      defaultValue={[mail.id]}
                      className="w-full"
                    >
                      {conversationMessages.map((msg) => {
                        const isCurrent = msg.id === mail.id;
                        const msgBody = isCurrent ? (displayText || "") : (msg.text || "");
                        const msgHasHtml = msgBody.includes("<") && (msgBody.includes("</") || msgBody.includes("/>"));

                        return (
                          <AccordionItem key={msg.id} value={msg.id}>
                            <AccordionTrigger className="px-4 py-3 hover:no-underline">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <Avatar className="h-7 w-7 shrink-0">
                                  <AvatarImage src={msg.avatar} alt={msg.name} />
                                  <AvatarFallback className="text-[10px]">
                                    {msg.name
                                      .split(" ")
                                      .map((chunk) => chunk[0])
                                      .join("")}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className={`text-xs truncate ${isCurrent ? "font-semibold" : "font-medium"}`}>
                                      {msg.name}
                                    </span>
                                    <span className="text-muted-foreground text-[10px] shrink-0">
                                      {msg.date && format(new Date(msg.date), "PPp", { locale: dateFnsLocale })}
                                    </span>
                                  </div>
                                  <div className="text-muted-foreground text-[10px] truncate">
                                    {msg.subject}
                                  </div>
                                </div>
                                {isCurrent && (
                                  <span className="bg-primary/10 text-primary rounded-full px-1.5 py-0.5 text-[9px] font-medium shrink-0">
                                    {t("mail.current", "Current")}
                                  </span>
                                )}
                              </div>
                            </AccordionTrigger>
                            <AccordionContent className="px-4 pb-3">
                              <div className="text-[10px] text-muted-foreground mb-2">
                                <span className="font-medium">{t("mail.from", "From")}:</span> {msg.email}
                                {msg.cc && msg.cc.length > 0 && (
                                  <span className="ml-2">
                                    <span className="font-medium">{t("mail.cc_label")}</span> {msg.cc.join(", ")}
                                  </span>
                                )}
                              </div>
                              {isCurrent && loadingBody ? (
                                <div className="flex flex-col gap-2">
                                  <div className="h-4 w-full animate-pulse rounded bg-muted" />
                                  <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
                                  <div className="h-4 w-4/6 animate-pulse rounded bg-muted" />
                                </div>
                              ) : msgHasHtml ? (
                                <MailBodyHtml html={msgBody} />
                              ) : !msgBody && msg.bodyHtml ? (
                                <MailBodyHtml html={msg.bodyHtml} />
                              ) : (
                                <div className="text-sm whitespace-pre-wrap break-words">{msgBody}</div>
                              )}
                            </AccordionContent>
                          </AccordionItem>
                        );
                      })}
                    </Accordion>
                  )}
                  <Separator />
                </>
              ) : (
                <>
                  <div className="flex items-start p-4">
                    <div className="flex items-start gap-4 text-sm">
                      <Avatar>
                        <AvatarImage src={mail.avatar} alt={mail.name} />
                        <AvatarFallback>
                          {mail.name
                            .split(" ")
                            .map((chunk) => chunk[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="grid gap-1">
                        <div className="font-semibold">{mail.name}</div>
                        <div className="line-clamp-1 text-xs">{displaySubject}</div>
                        <div className="line-clamp-1 text-xs">
                          <span className="font-medium">{t("mail.reply_to_label")}</span> {mail.email}
                        </div>
                        {mail.cc && mail.cc.length > 0 && (
                          <div className="line-clamp-1 text-xs">
                            <span className="font-medium">{t("mail.cc_label")}</span> {mail.cc.join(", ")}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="ml-auto flex flex-col items-end gap-1">
                      {mail.date && (
                        <div className="text-muted-foreground text-xs">
                          {format(new Date(mail.date), "PPpp", { locale: dateFnsLocale })}
                        </div>
                      )}
                      {hasTranslation && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              onClick={() => setShowTranslated((v) => !v)}
                              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                                showTranslated
                                  ? "bg-primary/10 text-primary"
                                  : "bg-muted text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <Languages className="h-3.5 w-3.5" />
                              {showTranslated ? t("mail.translated") : t("mail.original")}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="bottom">
                            {showTranslated ? t("mail.show_original") : t("mail.show_translation")}
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {loadingBody ? (
                    <div className="flex flex-col gap-3 p-4">
                      <div className="h-4 w-full animate-pulse rounded bg-muted" />
                      <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
                      <div className="h-4 w-4/6 animate-pulse rounded bg-muted" />
                      <div className="h-4 w-full animate-pulse rounded bg-muted" />
                      <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                    </div>
                  ) : (() => {
                    const body = displayText || "";
                    const hasHtmlTags = body.includes("<") && (body.includes("</") || body.includes("/>"));
                    if (hasHtmlTags) {
                      return <MailBodyHtml html={body} />;
                    }
                    if (!body && mail?.bodyHtml) {
                      return <MailBodyHtml html={mail.bodyHtml} />;
                    }
                    return (
                      <div className="p-4 text-sm whitespace-pre-wrap break-words">{body}</div>
                    );
                  })()}

                  <Separator />
                </>
              )}

              {!isReadOnly && (
                <>
                  <div className="flex flex-col gap-3 px-4 pt-4">
                    <div className="flex items-center gap-1.5 w-full">
                      <button
                        type="button"
                        className="flex items-center gap-1.5 text-sm font-medium"
                        onClick={() => setAiExpanded((prev) => !prev)}>
                        <Sparkles className="h-4 w-4" />
                        {t("mail.ai_assisted_reply")}
                      </button>
                      <div className="ml-auto flex items-center gap-2">
                        {!showReplyCc && (
                          <button
                            type="button"
                            className="text-xs text-muted-foreground hover:text-foreground"
                            onClick={() => setShowReplyCc(true)}>
                            {t("mail.add_cc")}
                          </button>
                        )}
                        {!showReplyBcc && (
                          <button
                            type="button"
                            className="text-xs text-muted-foreground hover:text-foreground"
                            onClick={() => setShowReplyBcc(true)}>
                            {t("mail.add_bcc")}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setAiExpanded((prev) => !prev)}>
                          {aiExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    {aiExpanded && (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="ml-auto flex items-center gap-2">
                            <Button
                              variant={activeReplyType === "favorable" ? "default" : "outline"}
                              size="sm"
                              disabled={aiReplyLoading}
                              onClick={() => activeReplyType === "favorable" ? handleClearDraft() : handleAiReply("favorable")}>
                              {aiReplyLoading && activeReplyType === "favorable" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <ThumbsUp className="mr-1.5 h-3.5 w-3.5" />}
                              {t("mail.favorable")}
                            </Button>
                            <Button
                              variant={activeReplyType === "negative" ? "default" : "outline"}
                              size="sm"
                              disabled={aiReplyLoading}
                              onClick={() => activeReplyType === "negative" ? handleClearDraft() : handleAiReply("negative")}>
                              {aiReplyLoading && activeReplyType === "negative" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <ThumbsDown className="mr-1.5 h-3.5 w-3.5" />}
                              {t("mail.negative")}
                            </Button>
                            <Popover open={scheduleOpen} onOpenChange={setScheduleOpen}>
                              <PopoverTrigger asChild>
                                <Button
                                  variant={activeReplyType === "schedule" ? "default" : "outline"}
                                  size="sm">
                                  <CalendarClock className="mr-1.5 h-3.5 w-3.5" />
                                  {t("mail.propose_slot")}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent align="end" className="w-64 p-4">
                                <div className="flex items-center gap-2 mb-3 text-sm font-medium">
                                  <CalendarClock className="h-4 w-4" />
                                  {t("mail.available_slots")}
                                </div>
                                <div className="text-muted-foreground mb-3 text-xs">
                                  {t("mail.week_of")} {weekSlots.length > 0 ? format(startOfWeek(weekSlots[0].day, { weekStartsOn: 1 }), "d MMMM yyyy", { locale: dateFnsLocale }) : ""}
                                </div>
                                <div className="grid gap-3">
                                  {weekSlots.map((day) => (
                                    <div key={day.label}>
                                      <div className="text-xs font-medium capitalize mb-1">{day.label}</div>
                                      <div className="flex flex-wrap gap-1.5">
                                        {day.times.map((time) => (
                                          <Button
                                            key={time}
                                            variant="outline"
                                            size="sm"
                                            className="h-7 text-xs"
                                            onClick={() => handleScheduleSlot(time, day.label)}>
                                            {time}
                                          </Button>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-muted-foreground text-sm">{t("mail.tone")} :</span>
                          {TONE_KEYS.map((tk) => (
                            <Button
                              key={tk.value}
                              type="button"
                              variant={tone === tk.value ? "default" : "outline"}
                              size="sm"
                              disabled={aiReplyLoading}
                              className="h-7 rounded-full px-3 text-xs"
                              onClick={() => {
                                setTone(tk.value);
                                const replyType =
                                  activeReplyType === "favorable" || activeReplyType === "negative"
                                    ? activeReplyType
                                    : "favorable";
                                handleAiReply(replyType);
                              }}>
                              {tk.emoji} {t(tk.labelKey)}
                            </Button>
                          ))}
                        </div>
                        {activeReplyType && (
                          <div className="space-y-2">
                            <div className="flex items-center gap-1 text-xs">
                              <Sparkles className="h-3 w-3" />
                              <span className="text-muted-foreground">
                                {t("mail.ai_draft")} · {replyTypeKey(activeReplyType)} · {t("mail.customize_below")}
                              </span>
                              <button
                                type="button"
                                className="text-muted-foreground hover:text-foreground ml-auto text-xs underline"
                                onClick={handleClearDraft}>
                                {t("mail.clear")}
                              </button>
                            </div>
                            {previousSuggestion && (activeReplyType === "favorable" || activeReplyType === "negative") && (
                              <div className="flex items-center gap-2">
                                <Input
                                  value={aiFeedback}
                                  onChange={(e) => setAiFeedback(e.target.value)}
                                  placeholder={t("mail.ai_feedback_placeholder", "Modifier la suggestion...")}
                                  className="h-7 text-xs flex-1"
                                  disabled={aiReplyLoading}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && aiFeedback.trim()) {
                                      e.preventDefault();
                                      handleAiReply(activeReplyType as "favorable" | "negative", aiFeedback.trim());
                                    }
                                  }}
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-7 shrink-0 text-xs"
                                  disabled={!aiFeedback.trim() || aiReplyLoading}
                                  onClick={() => handleAiReply(activeReplyType as "favorable" | "negative", aiFeedback.trim())}>
                                  {aiReplyLoading ? (
                                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                                  ) : (
                                    <Sparkles className="mr-1 h-3 w-3" />
                                  )}
                                  {t("mail.regenerate", "Régénérer")}
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  <div className="p-4 pt-3">
                    <form>
                      <div className="grid gap-4">
                        {(showReplyCc || showReplyBcc) && (
                          <div className="flex flex-col gap-2">
                            {showReplyCc && (
                              <div className="flex items-center gap-1">
                                <div className="flex-1">
                                  <EmailChipsInput
                                    emails={replyCc}
                                    onChange={setReplyCc}
                                    placeholder={t("mail.add_cc")}
                                  />
                                </div>
                                <button
                                  type="button"
                                  className="text-muted-foreground hover:text-foreground shrink-0 p-1"
                                  onClick={() => { setShowReplyCc(false); setReplyCc([]); }}>
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                            {showReplyBcc && (
                              <div className="flex items-center gap-1">
                                <div className="flex-1">
                                  <EmailChipsInput
                                    emails={replyBcc}
                                    onChange={setReplyBcc}
                                    placeholder={t("mail.add_bcc")}
                                  />
                                </div>
                                <button
                                  type="button"
                                  className="text-muted-foreground hover:text-foreground shrink-0 p-1"
                                  onClick={() => { setShowReplyBcc(false); setReplyBcc([]); }}>
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                        <div className="relative">
                          <Textarea
                            ref={replyRef}
                            className="p-4 pr-12"
                            placeholder={t("mail.reply_to", { name: mail.name })}
                            value={replyText + (interim ? (replyText ? " " : "") + interim : "")}
                            onChange={(e) => {
                              if (!isListening) setReplyText(e.target.value);
                            }}
                          />
                          {isSupported && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="absolute right-2 bottom-2 h-8 w-8"
                                  onClick={toggleVoice}>
                                  {isListening ? (
                                    <Mic className="h-4 w-4 text-destructive animate-pulse" />
                                  ) : (
                                    <Mic className="h-4 w-4 text-muted-foreground" />
                                  )}
                                  <span className="sr-only">{isListening ? t("mail.click_to_stop") : t("mail.voice_to_text")}</span>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>{isListening ? t("mail.click_to_stop") : t("mail.voice_to_text")}</TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </div>
                    </form>
                  </div>
                </>
              )}
              </div>
            </div>
          )}
        </div>
        {/* Sticky send button */}
        {!isReadOnly && mail && (
          <div className="shrink-0 border-t bg-background px-4 py-3 flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!replyText.trim() || isTranslatingReply}
                >
                  {isTranslatingReply ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Globe className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  {t("mail.translate")}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-44">
                {allLanguages.map((lang) => (
                  <DropdownMenuItem
                    key={lang.code}
                    onClick={async () => {
                      if (!replyText.trim()) return;
                      setIsTranslatingReply(true);
                      try {
                        const original = extractOriginalText(replyText);
                        const translated = await aiTranslate(original, lang.code);
                        const existingTranslations = replyText.slice(original.length);
                        setReplyText(`${original}${existingTranslations}\n${translated}`);
                        toast.success(t("mail.translated_to", { lang: lang.label }));
                      } finally {
                        setIsTranslatingReply(false);
                      }
                    }}
                  >
                    <FlagImage country={lang.country} />
                    <span className="ml-2">{lang.label}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              className="flex-1"
              onClick={(e) => {
                e.preventDefault();
                if (replyText.trim()) {
                  sentRef.current = true;
                  sendReply(mail, replyText.trim(), replyCc, replyBcc, [], userId, tenantId);
                  setReplyText("");
                  setReplyCc([]);
                  setReplyBcc([]);
                  setShowReplyCc(false);
                  setShowReplyBcc(false);
                }
              }}
            >
              {t("mail.send")}
            </Button>
          </div>
        )}
      </DrawerContent>

      <ForwardDialog mail={mail} mode="forward" open={forwardOpen} onOpenChange={setForwardOpen} />
    </Drawer>
  );
}
