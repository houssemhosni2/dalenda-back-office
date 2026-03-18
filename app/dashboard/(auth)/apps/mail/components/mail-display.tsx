import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { addDays, addHours, format, nextSaturday, startOfWeek } from "date-fns";
import { fr, enUS, Locale } from "date-fns/locale";
import { toast } from "sonner";
import {
  Archive,
  ArchiveX,
  CalendarClock,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Clock,
  Forward,
  Kanban,
  Globe,
  Languages,
  ListChecks,
  Loader2,
  Mic,
  MoreVertical,
  MousePointerClickIcon,
  PenSquare,
  Reply,
  ReplyAll,
  Send,
  Settings,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2
} from "lucide-react";

import { DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { allLanguages } from "@/hooks/use-preferred-language";
import { Mail } from "../data";
import { useMailStore } from "../use-mail";
import { useVoiceToText } from "../use-voice-to-text";
import { ForwardDialog, MailDialog } from "./forward-dialog";
import { EmailChipsInput } from "./email-chips-input";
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

type Tone = "formal" | "pro" | "familiar" | "relaxed" | "fun";

const TONE_KEYS: { value: Tone; labelKey: string; emoji: string }[] = [
  { value: "formal", labelKey: "mail.tone_formal", emoji: "🧑‍💼" },
  { value: "pro", labelKey: "mail.tone_pro", emoji: "💼" },
  { value: "familiar", labelKey: "mail.tone_familiar", emoji: "🍃" },
  { value: "relaxed", labelKey: "mail.tone_relaxed", emoji: "😎" },
  { value: "fun", labelKey: "mail.tone_fun", emoji: "🥳" }
];

const USER_NAME = "Alice Martin";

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

async function mockTranslate(text: string, targetLang: string): Promise<string> {
  await new Promise((r) => setTimeout(r, 800 + Math.random() * 500));
  const lang = allLanguages.find((l) => l.code === targetLang);
  const prefix = lang ? `[${lang.label}]` : `[${targetLang}]`;
  return `${prefix} ${text}`;
}

type ReplyType = "favorable" | "negative" | "schedule" | null;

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
      formal: `Cher(e) ${name},\n\nJe vous remercie pour votre message concernant "${subject}". J'accuse bonne réception et donne suite favorablement à votre demande.\n\nVeuillez agréer mes salutations distinguées.\n${sign(true)}`,
      pro: `Bonjour ${firstName},\n\nMerci pour votre email. C'est noté et validé de mon côté. Je reviens vers vous rapidement avec les détails.\n\nCordialement,\n${sign(false)}`,
      familiar: `Salut ${firstName},\n\nMerci pour ton message ! C'est tout bon pour moi concernant "${subject}", on fait comme ça.\n\nÀ bientôt !\n${sign(false)}`,
      relaxed: `Hey ${firstName},\n\nTop, ça me va parfaitement ! On est sur la même longueur d'onde pour "${subject}".\n\nÀ plus !\n${sign(false)}`,
      fun: `Yo ${firstName} ! 🎉\n\nCarrément, j'adore l'idée ! C'est validé à 100% !\n\nOn se dit à très vite ! 🚀\n${sign(false)}`
    },
    negative: {
      formal: `Cher(e) ${name},\n\nJe vous remercie pour votre message. Après réflexion, je ne suis malheureusement pas en mesure de donner suite à cette demande.\n\nCordialement,\n${sign(true)}`,
      pro: `Bonjour ${firstName},\n\nMerci pour votre message concernant "${subject}". Malheureusement, cela ne sera pas possible de mon côté pour le moment.\n\nCordialement,\n${sign(false)}`,
      familiar: `Salut ${firstName},\n\nMerci pour ton message. Désolé mais ça ne va pas être possible cette fois-ci pour "${subject}".\n\nÀ bientôt !\n${sign(false)}`,
      relaxed: `Hey ${firstName},\n\nDésolé, ça ne va pas le faire pour moi cette fois. On se rattrape une prochaine fois !\n\nÀ plus !\n${sign(false)}`,
      fun: `Hey ${firstName} ! 😅\n\nAh non, pas cette fois ! Mais promis on trouvera autre chose de cool à faire !\n\nBisous ! ✌️\n${sign(false)}`
    }
  };
  return replies[type][tone];
}

interface MailDisplayProps {
  mail: Mail | null;
}

export function MailDisplay({ mail }: MailDisplayProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const dateFnsLocale = lang === "fr" ? fr : enUS;
  const today = new Date();
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const [replyText, setReplyText] = useState("");
  const [replyCc, setReplyCc] = useState<string[]>([]);
  const [replyBcc, setReplyBcc] = useState<string[]>([]);
  const [showReplyCc, setShowReplyCc] = useState(false);
  const [showReplyBcc, setShowReplyBcc] = useState(false);
  const [tone, setTone] = useState<Tone>("relaxed");
  const [activeReplyType, setActiveReplyType] = useState<ReplyType>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [aiExpanded, setAiExpanded] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [isTranslatingReply, setIsTranslatingReply] = useState(false);
  const { archiveMail, trashMail, junkMail, markAsUnread, sendReply, saveDraft, deleteDraft, sendDraft, accounts, selectedAccount } = useMailStore();
  const isReadOnly = accounts.find((a) => a.email === selectedAccount)?.readOnly ?? false;
  const prevMailRef = useRef<Mail | null>(null);
  const replyTextRef = useRef(replyText);
  const replyCcRef = useRef(replyCc);
  const replyBccRef = useRef(replyBcc);
  replyTextRef.current = replyText;
  replyCcRef.current = replyCc;
  replyBccRef.current = replyBcc;

  const hasTranslation = !!(mail && lang !== "en" && mail.translations?.[lang]);
  const displaySubject = showOriginal || !hasTranslation ? mail?.subject : mail?.translations?.[lang]?.subject;
  const displayText = showOriginal || !hasTranslation ? mail?.text : mail?.translations?.[lang]?.text;

  useEffect(() => {
    const prev = prevMailRef.current;
    if (prev && prev.id !== mail?.id && replyTextRef.current.trim()) {
      saveDraft(
        prev.email,
        `Re: ${prev.subject.replace(/^Re:\s*/i, "")}`,
        replyTextRef.current.trim(),
        replyCcRef.current,
        replyBccRef.current
      );
      setReplyText("");
      setReplyCc([]);
      setReplyBcc([]);
      setShowReplyCc(false);
      setShowReplyBcc(false);
    }
    prevMailRef.current = mail;
  }, [mail, saveDraft]);

  // Reset showOriginal when mail changes
  useEffect(() => {
    setShowOriginal(false);
  }, [mail?.id]);

  const weekSlots = useMemo(() => getWeekSlots(dateFnsLocale), [dateFnsLocale]);

  const handleAiReply = useCallback(
    (type: "favorable" | "negative") => {
      if (!mail) return;
      setReplyText(generateAiReply(type, tone, mail.name, mail.subject));
      setActiveReplyType(type);
      replyRef.current?.focus();
    },
    [mail, tone]
  );

  const handleScheduleSlot = useCallback(
    (slot: string, dayLabel: string) => {
      if (!mail) return;
      const firstName = mail.name.split(" ")[0];
      const signName = tone === "formal" ? USER_NAME : USER_NAME.split(" ")[0];
      const text =
        tone === "formal"
          ? `Cher(e) ${mail.name},\n\nJe vous propose le créneau suivant : ${dayLabel} de ${slot}.\nN'hésitez pas à me confirmer ou à proposer un autre horaire.\n\nCordialement,\n${signName}`
          : tone === "pro"
            ? `Bonjour ${firstName},\n\nJe vous propose le créneau suivant : ${dayLabel} de ${slot}.\nN'hésitez pas à me confirmer ou à proposer un autre horaire.\n\nCordialement,\n${signName}`
            : tone === "familiar"
              ? `Salut ${firstName},\n\nÇa te dit ${dayLabel} de ${slot} ? Dis-moi si ça te va ou si tu préfères un autre créneau.\n\nÀ bientôt !\n${signName}`
              : tone === "fun"
                ? `Hey ${firstName} ! 📅\n\nOn se cale ${dayLabel} de ${slot} ? Confirme-moi ou propose autre chose !\n\nÀ plus ! 🎯\n${signName}`
                : `Hey ${firstName},\n\nJe te propose ${dayLabel} de ${slot}.\nN'hésitez pas à me confirmer ou à proposer un autre horaire.\n\nÀ plus !\n${signName}`;
      setReplyText(text);
      setActiveReplyType("schedule");
      setScheduleOpen(false);
      replyRef.current?.focus();
    },
    [mail, tone]
  );

  const handleClearDraft = useCallback(() => {
    setReplyText("");
    setActiveReplyType(null);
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

  const handleArchive = () => {
    if (mail) archiveMail(mail.id);
  };

  const handleTrash = () => {
    if (mail) trashMail(mail.id);
  };

  const handleJunk = () => {
    if (mail) junkMail(mail.id);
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
  const [draftEditOpen, setDraftEditOpen] = useState(false);
  const isDraft = mail?.folder === "drafts";

  const handleForward = () => {
    setForwardOpen(true);
  };

  const handleMarkAsUnread = () => {
    if (mail) markAsUnread(mail.id);
  };

  const handleEditDraft = () => {
    setDraftEditOpen(true);
  };

  const handleSendDraft = () => {
    if (mail) {
      sendDraft(mail.id);
    }
  };

  const handleDeleteDraft = () => {
    if (mail) {
      deleteDraft(mail.id);
      toast.success(t("mail.draft_deleted"));
    }
  };

  const replyTypeKey = (type: string) => {
    if (type === "favorable") return t("mail.favorable");
    if (type === "negative") return t("mail.negative");
    return t("mail.propose_slot");
  };

  return (
    /**
     * actions for email like report,archive,move to trash
     */
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 p-2">
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" disabled={!mail || mail.folder === "archive"} onClick={handleArchive}>
                <Archive />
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
                    <ArchiveX />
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
              <Button variant="ghost" size="icon" disabled={!mail} onClick={handleTrash}>
                <Trash2 />
                <span className="sr-only">{t("mail.move_to_trash")}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("mail.move_to_trash")}</TooltipContent>
          </Tooltip>
        </div>
        <div className=" flex items-center gap-2">
          {isDraft ? (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" disabled={!mail} onClick={handleEditDraft}>
                    <PenSquare />
                    <span className="sr-only">{t("mail.modify_draft")}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t("mail.edit_draft")}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" disabled={!mail || !mail.email} onClick={handleSendDraft}>
                    <Send />
                    <span className="sr-only">{t("mail.send")}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t("mail.send_draft")}</TooltipContent>
              </Tooltip>
            </>
          ) : (
            <>
              {!isReadOnly && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" disabled={!mail} onClick={handleReply}>
                      <Reply />
                      <span className="sr-only">{t("mail.reply")}</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{t("mail.reply")}</TooltipContent>
                </Tooltip>
              )}

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" disabled={!mail} onClick={handleReplyAll}>
                    <ReplyAll />
                    <span className="sr-only">{t("mail.reply_all")}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t("mail.reply_all")}</TooltipContent>
              </Tooltip>
              {!isReadOnly && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" disabled={!mail} onClick={handleForward}>
                      <Forward />
                      <span className="sr-only">{t("mail.forward")}</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{t("mail.forward")}</TooltipContent>
                </Tooltip>
              )}
            </>
          )}
        </div>
        <Separator orientation="vertical" />

         <Tooltip>
          <Popover>
            <PopoverTrigger asChild>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" disabled={!mail}>
                  <Clock />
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
                    /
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



        <DropdownMenu>
          <DropdownMenuTrigger asChild className="ml-auto">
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
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Separator />

      {mail ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto">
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
              <div className="ml-auto flex items-center gap-2">
                {hasTranslation && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => setShowOriginal((v) => !v)}
                        className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                          showOriginal
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Languages className="h-3.5 w-3.5" />
                        {showOriginal ? t("mail.original") : t("mail.translated")}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      {showOriginal ? t("mail.show_translation") : t("mail.show_original")}
                    </TooltipContent>
                  </Tooltip>
                )}
                {mail.date && (
                  <div className="text-muted-foreground text-xs">
                    {format(new Date(mail.date), "PPpp", { locale: dateFnsLocale })}
                  </div>
                )}
              </div>
            </div>
            <Separator />
            <div className="p-4 text-sm whitespace-pre-wrap">{displayText}</div>
            <Separator />
            {!isReadOnly && !isDraft && (
              <>
                <div className="flex flex-col gap-3 px-4 pt-4">
                <button
                  type="button"
                  className="flex items-center gap-1.5 text-sm font-medium w-full"
                  onClick={() => setAiExpanded((prev) => !prev)}>
                  <Sparkles className="h-4 w-4" />
                  {t("mail.ai_assisted_reply")}
                  {aiExpanded ? (
                    <ChevronUp className="ml-auto h-4 w-4" />
                  ) : (
                    <ChevronDown className="ml-auto h-4 w-4" />
                  )}
                </button>
                {aiExpanded && (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="ml-auto flex items-center gap-2">
                        <Button
                          variant={activeReplyType === "favorable" ? "default" : "outline"}
                          size="sm"
                          onClick={() => handleAiReply("favorable")}>
                          <ThumbsUp className="mr-1.5 h-3.5 w-3.5" />
                          {t("mail.favorable")}
                        </Button>
                        <Button
                          variant={activeReplyType === "negative" ? "default" : "outline"}
                          size="sm"
                          onClick={() => handleAiReply("negative")}>
                          <ThumbsDown className="mr-1.5 h-3.5 w-3.5" />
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
                          className="h-7 rounded-full px-3 text-xs"
                          onClick={() => setTone(tk.value)}>
                          {tk.emoji} {t(tk.labelKey)}
                        </Button>
                      ))}
                    </div>
                    {activeReplyType && (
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
                    )}
                  </>
                )}
              </div>
              <div className="p-4 pt-3">
                <form>
                  <div className="grid gap-4">
                    <div className="flex flex-col gap-2">
                      {showReplyCc ? (
                        <EmailChipsInput
                          emails={replyCc}
                          onChange={setReplyCc}
                          placeholder={t("mail.add_cc")}
                        />
                      ) : (
                        <button
                          type="button"
                          className="text-xs text-muted-foreground hover:text-foreground self-start"
                          onClick={() => setShowReplyCc(true)}>
                          {t("mail.add_cc")}
                        </button>
                      )}
                      {showReplyBcc ? (
                        <EmailChipsInput
                          emails={replyBcc}
                          onChange={setReplyBcc}
                          placeholder={t("mail.add_bcc")}
                        />
                      ) : (
                        <button
                          type="button"
                          className="text-xs text-muted-foreground hover:text-foreground self-start"
                          onClick={() => setShowReplyBcc(true)}>
                          {t("mail.add_bcc")}
                        </button>
                      )}
                    </div>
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
                    <div className="flex items-center gap-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!replyText.trim() || isTranslatingReply}
                            className="ml-auto"
                          >
                            {isTranslatingReply ? (
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Globe className="mr-1.5 h-3.5 w-3.5" />
                            )}
                            {t("mail.translate")}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          {allLanguages.map((lang) => (
                            <DropdownMenuItem
                              key={lang.code}
                              onClick={async () => {
                                if (!replyText.trim()) return;
                                setIsTranslatingReply(true);
                                try {
                                  const translated = await mockTranslate(replyText, lang.code);
                                  setReplyText(translated);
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
                        onClick={(e) => {
                          e.preventDefault();
                          if (mail && replyText.trim()) {
                            sendReply(mail, replyText.trim(), replyCc, replyBcc);
                            setReplyText("");
                            setReplyCc([]);
                            setReplyBcc([]);
                            setShowReplyCc(false);
                            setShowReplyBcc(false);
                          }
                        }}
                        size="sm">
                        {t("mail.send")}
                      </Button>
                    </div>
                  </div>
                </form>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
          <MousePointerClickIcon className="size-8 opacity-50" />
          {t("mail.no_message_selected")}
        </div>
      )}

      <ForwardDialog mail={mail} mode="forward" open={forwardOpen} onOpenChange={setForwardOpen} />
      {isDraft && mail && (
        <MailDialog
          mode="compose"
          open={draftEditOpen}
          onOpenChange={setDraftEditOpen}
          draftId={mail.id}
          initialTo={mail.email}
          initialSubject={mail.subject}
          initialBody={mail.text}
          initialCc={mail.cc}
          initialBcc={mail.bcc}
        />
      )}
    </div>
  );
}
