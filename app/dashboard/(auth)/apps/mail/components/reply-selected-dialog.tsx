"use client";

import { useEffect, useMemo, useState } from "react";
import { addDays, format, startOfWeek } from "date-fns";
import { fr, enUS, Locale } from "date-fns/locale";
import { useTranslation } from "react-i18next";
import {
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  RefreshCw,
  Send,
  SkipForward,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Mail } from "../data";
import { useMailStore } from "../use-mail";

type Tone = "formal" | "pro" | "familiar" | "relaxed" | "fun";
type ReplyType = "favorable" | "negative" | "schedule" | null;
type MailReplyStatus = "pending" | "accepted" | "ignored" | "prompting";

const tones: { value: Tone; labelKey: string; emoji: string }[] = [
  { value: "formal", labelKey: "mail.tone_formal", emoji: "🧑‍💼" },
  { value: "pro", labelKey: "mail.tone_pro", emoji: "💼" },
  { value: "familiar", labelKey: "mail.tone_familiar", emoji: "🍃" },
  { value: "relaxed", labelKey: "mail.tone_relaxed", emoji: "😎" },
  { value: "fun", labelKey: "mail.tone_fun", emoji: "🥳" },
];

const USER_NAME = "Alice Martin";

function getWeekSlots(locale: Locale) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let monday = startOfWeek(today, { weekStartsOn: 1 });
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

function generateReply(
  type: "favorable" | "negative",
  tone: Tone,
  name: string,
  subject: string
): string {
  const firstName = name.split(" ")[0];
  const sign = tone === "formal" ? USER_NAME : USER_NAME.split(" ")[0];

  const replies: Record<typeof type, Record<Tone, string>> = {
    favorable: {
      formal: `Cher(e) ${name},\n\nJe vous remercie pour votre message concernant "${subject}". J'accuse bonne réception et donne suite favorablement à votre demande.\n\nVeuillez agréer mes salutations distinguées.\n${sign}`,
      pro: `Bonjour ${firstName},\n\nMerci pour votre email. C'est noté et validé de mon côté. Je reviens vers vous rapidement avec les détails.\n\nCordialement,\n${sign}`,
      familiar: `Salut ${firstName},\n\nMerci pour ton message ! C'est tout bon pour moi concernant "${subject}", on fait comme ça.\n\nÀ bientôt !\n${sign}`,
      relaxed: `Hey ${firstName},\n\nTop, ça me va parfaitement ! On est sur la même longueur d'onde pour "${subject}".\n\nÀ plus !\n${sign}`,
      fun: `Yo ${firstName} ! 🎉\n\nCarrément, j'adore l'idée ! C'est validé à 100% !\n\nOn se dit à très vite ! 🚀\n${sign}`,
    },
    negative: {
      formal: `Cher(e) ${name},\n\nJe vous remercie pour votre message. Après réflexion, je ne suis malheureusement pas en mesure de donner suite à cette demande.\n\nCordialement,\n${sign}`,
      pro: `Bonjour ${firstName},\n\nMerci pour votre message concernant "${subject}". Malheureusement, cela ne sera pas possible de mon côté pour le moment.\n\nCordialement,\n${sign}`,
      familiar: `Salut ${firstName},\n\nMerci pour ton message. Désolé mais ça ne va pas être possible cette fois-ci pour "${subject}".\n\nÀ bientôt !\n${sign}`,
      relaxed: `Hey ${firstName},\n\nDésolé, ça ne va pas le faire pour moi cette fois. On se rattrape une prochaine fois !\n\nÀ plus !\n${sign}`,
      fun: `Hey ${firstName} ! 😅\n\nAh non, pas cette fois ! Mais promis on trouvera autre chose de cool à faire !\n\nBisous ! ✌️\n${sign}`,
    },
  };
  return replies[type][tone];
}

function generateScheduleReply(
  tone: Tone,
  name: string,
  slot: string,
  dayLabel: string
): string {
  const firstName = name.split(" ")[0];
  const sign = tone === "formal" ? USER_NAME : USER_NAME.split(" ")[0];

  if (tone === "formal")
    return `Cher(e) ${name},\n\nJe vous propose le créneau suivant : ${dayLabel} de ${slot}.\nN'hésitez pas à me confirmer ou à proposer un autre horaire.\n\nCordialement,\n${sign}`;
  if (tone === "pro")
    return `Bonjour ${firstName},\n\nJe vous propose le créneau suivant : ${dayLabel} de ${slot}.\nN'hésitez pas à me confirmer ou à proposer un autre horaire.\n\nCordialement,\n${sign}`;
  if (tone === "familiar")
    return `Salut ${firstName},\n\nÇa te dit ${dayLabel} de ${slot} ? Dis-moi si ça te va ou si tu préfères un autre créneau.\n\nÀ bientôt !\n${sign}`;
  if (tone === "fun")
    return `Hey ${firstName} ! 📅\n\nOn se cale ${dayLabel} de ${slot} ? Confirme-moi ou propose autre chose !\n\nÀ plus ! 🎯\n${sign}`;
  return `Hey ${firstName},\n\nJe te propose ${dayLabel} de ${slot}. Dis-moi si ça te va !\n\nÀ plus !\n${sign}`;
}

function regenerateWithPrompt(
  tone: Tone,
  name: string,
  subject: string,
  prompt: string
): string {
  const firstName = name.split(" ")[0];
  const sign = tone === "formal" ? USER_NAME : USER_NAME.split(" ")[0];

  if (tone === "formal")
    return `Cher(e) ${name},\n\n${prompt}\n\nConcernant "${subject}", je reste à votre disposition.\n\nVeuillez agréer mes salutations distinguées.\n${sign}`;
  if (tone === "pro")
    return `Bonjour ${firstName},\n\n${prompt}\n\nN'hésitez pas si vous avez des questions concernant "${subject}".\n\nCordialement,\n${sign}`;
  if (tone === "familiar")
    return `Salut ${firstName},\n\n${prompt}\n\nDis-moi si tu as besoin d'autre chose pour "${subject}" !\n\nÀ bientôt !\n${sign}`;
  if (tone === "fun")
    return `Hey ${firstName} ! 🎉\n\n${prompt}\n\nOn gère "${subject}" comme des pros ! 🚀\n\nÀ très vite !\n${sign}`;
  return `Hey ${firstName},\n\n${prompt}\n\nPour "${subject}", on en reparle bientôt !\n\nÀ plus !\n${sign}`;
}

interface MailReplyState {
  suggestion: string;
  status: MailReplyStatus;
  replyType: ReplyType;
  prompt: string;
}

interface ReplySelectedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedMails: Mail[];
}

export function ReplySelectedDialog({
  open,
  onOpenChange,
  selectedMails,
}: ReplySelectedDialogProps) {
  const { sendReply, clearMailSelection } = useMailStore();
  const { t, i18n } = useTranslation();
  const dateFnsLocale = i18n.language === "fr" ? fr : enUS;
  const [tone, setTone] = useState<Tone>("relaxed");
  const [mailStates, setMailStates] = useState<Record<string, MailReplyState>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const weekSlots = useMemo(() => getWeekSlots(dateFnsLocale), [dateFnsLocale]);

  // Reset state when dialog opens — no auto-generation, user picks per mail
  useEffect(() => {
    if (open && selectedMails.length > 0) {
      const states: Record<string, MailReplyState> = {};
      for (const mail of selectedMails) {
        states[mail.id] = {
          suggestion: "",
          status: "pending",
          replyType: null,
          prompt: "",
        };
      }
      setMailStates(states);
      setExpandedId(selectedMails[0]?.id || null);
      setGenerating(false);
    }
  }, [open, selectedMails]);

  const handleSetReplyType = (mailId: string, type: "favorable" | "negative") => {
    const mail = selectedMails.find((m) => m.id === mailId);
    if (!mail) return;
    const suggestion = generateReply(type, tone, mail.name, mail.subject);
    setMailStates((prev) => ({
      ...prev,
      [mailId]: { ...prev[mailId], suggestion, replyType: type, status: "pending" },
    }));
  };

  const handleScheduleSlot = (mailId: string, slot: string, dayLabel: string) => {
    const mail = selectedMails.find((m) => m.id === mailId);
    if (!mail) return;
    const suggestion = generateScheduleReply(tone, mail.name, slot, dayLabel);
    setMailStates((prev) => ({
      ...prev,
      [mailId]: { ...prev[mailId], suggestion, replyType: "schedule", status: "pending" },
    }));
  };

  const handleAccept = (mailId: string) => {
    setMailStates((prev) => ({
      ...prev,
      [mailId]: { ...prev[mailId], status: "accepted" },
    }));
    const nextPending = selectedMails.find(
      (m) => m.id !== mailId && (mailStates[m.id]?.status === "pending" || mailStates[m.id]?.status === "prompting")
    );
    if (nextPending) setExpandedId(nextPending.id);
  };

  const handleIgnore = (mailId: string) => {
    setMailStates((prev) => ({
      ...prev,
      [mailId]: { ...prev[mailId], status: "ignored" },
    }));
    const nextPending = selectedMails.find(
      (m) => m.id !== mailId && (mailStates[m.id]?.status === "pending" || mailStates[m.id]?.status === "prompting")
    );
    if (nextPending) setExpandedId(nextPending.id);
  };

  const handleStartPrompt = (mailId: string) => {
    setMailStates((prev) => ({
      ...prev,
      [mailId]: { ...prev[mailId], status: "prompting", prompt: "" },
    }));
  };

  const handlePromptChange = (mailId: string, prompt: string) => {
    setMailStates((prev) => ({
      ...prev,
      [mailId]: { ...prev[mailId], prompt },
    }));
  };

  const handleRegenerate = (mailId: string) => {
    const mail = selectedMails.find((m) => m.id === mailId);
    const state = mailStates[mailId];
    if (!mail || !state) return;

    const newSuggestion = state.prompt.trim()
      ? regenerateWithPrompt(tone, mail.name, mail.subject, state.prompt.trim())
      : generateReply("favorable", tone, mail.name, mail.subject);

    setMailStates((prev) => ({
      ...prev,
      [mailId]: { ...prev[mailId], suggestion: newSuggestion, status: "pending", prompt: "" },
    }));
  };

  // Bulk generate all at once
  const handleGenerateAll = (type: "favorable" | "negative") => {
    setGenerating(true);
    setTimeout(() => {
      const states: Record<string, MailReplyState> = {};
      for (const mail of selectedMails) {
        states[mail.id] = {
          suggestion: generateReply(type, tone, mail.name, mail.subject),
          status: "pending",
          replyType: type,
          prompt: "",
        };
      }
      setMailStates(states);
      setGenerating(false);
    }, 600);
  };

  const handleSendAccepted = () => {
    let sentCount = 0;
    for (const mail of selectedMails) {
      const state = mailStates[mail.id];
      if (state?.status === "accepted" && state.suggestion.trim()) {
        sendReply(mail, state.suggestion.trim());
        sentCount++;
      }
    }
    if (sentCount > 0) {
      toast.success(t("mail.replies_sent", { count: sentCount }));
      clearMailSelection();
      onOpenChange(false);
    } else {
      toast.error(t("mail.no_accepted_reply"));
    }
  };

  const acceptedCount = selectedMails.filter(
    (m) => mailStates[m.id]?.status === "accepted"
  ).length;
  const pendingCount = selectedMails.filter(
    (m) => mailStates[m.id]?.status === "pending" || mailStates[m.id]?.status === "prompting"
  ).length;

  const statusBadge = (state: MailReplyState) => {
    switch (state.status) {
      case "accepted":
        return <Badge variant="default" className="bg-green-600 text-xs">{t("mail.status_accepted")}</Badge>;
      case "ignored":
        return <Badge variant="secondary" className="text-xs">{t("mail.status_ignored")}</Badge>;
      case "prompting":
        return <Badge variant="outline" className="text-xs border-amber-500 text-amber-600">{t("mail.status_editing")}</Badge>;
      default:
        if (state.suggestion) return <Badge variant="outline" className="text-xs border-blue-400 text-blue-600">{t("mail.status_ready")}</Badge>;
        return <Badge variant="outline" className="text-xs">{t("mail.status_pending")}</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[85vh] !flex !flex-col gap-4 overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            {t("mail.ai_reply_title", { count: selectedMails.length })}
          </DialogTitle>
        </DialogHeader>

        {/* Global controls */}
        <div className="shrink-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground text-sm shrink-0">{t("mail.tone")} :</span>
            {tones.map((tk) => (
              <Button
                key={tk.value}
                type="button"
                variant={tone === tk.value ? "default" : "outline"}
                size="sm"
                className="h-7 rounded-full px-3 text-xs"
                onClick={() => setTone(tk.value)}
              >
                {tk.emoji} {t(tk.labelKey)}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm shrink-0">{t("mail.generate_all")}</span>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() => handleGenerateAll("favorable")}
            >
              <ThumbsUp className="mr-1.5 h-3 w-3" />
              {t("mail.favorable")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() => handleGenerateAll("negative")}
            >
              <ThumbsDown className="mr-1.5 h-3 w-3" />
              {t("mail.negative")}
            </Button>
          </div>
        </div>

        <Separator className="shrink-0" />

        {/* Mail suggestions list */}
        {generating ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {t("mail.generating_suggestions")}
            </span>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto pr-2">
            <div className="space-y-3">
              {selectedMails.map((mail) => {
                const state = mailStates[mail.id];
                if (!state) return null;
                const isExpanded = expandedId === mail.id;

                return (
                  <div
                    key={mail.id}
                    className={`rounded-lg border transition-colors ${
                      state.status === "accepted"
                        ? "border-green-300 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20"
                        : state.status === "ignored"
                          ? "border-muted bg-muted/20 opacity-60"
                          : ""
                    }`}
                  >
                    {/* Mail header row */}
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 p-3 text-left hover:bg-muted/50 transition-colors"
                      onClick={() => setExpandedId(isExpanded ? null : mail.id)}
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={mail.avatar} alt={mail.name} />
                        <AvatarFallback className="text-xs">
                          {mail.name
                            .split(" ")
                            .map((c) => c[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">
                          {mail.name}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {mail.subject}
                        </div>
                      </div>
                      {statusBadge(state)}
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                    </button>

                    {/* Expanded: reply type picker + suggestion + actions */}
                    {isExpanded && (
                      <div className="px-3 pb-3 space-y-3">
                        <Separator />

                        {/* Original mail preview */}
                        <div className="text-xs text-muted-foreground line-clamp-3 mt-1 italic">
                          {mail.text}
                        </div>

                        {/* Reply type buttons */}
                        {state.status !== "accepted" && state.status !== "ignored" && (
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              size="sm"
                              variant={state.replyType === "favorable" ? "default" : "outline"}
                              className="h-7 text-xs"
                              onClick={() => handleSetReplyType(mail.id, "favorable")}
                            >
                              <ThumbsUp className="mr-1 h-3 w-3" />
                              {t("mail.favorable")}
                            </Button>
                            <Button
                              size="sm"
                              variant={state.replyType === "negative" ? "default" : "outline"}
                              className="h-7 text-xs"
                              onClick={() => handleSetReplyType(mail.id, "negative")}
                            >
                              <ThumbsDown className="mr-1 h-3 w-3" />
                              {t("mail.negative")}
                            </Button>
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button
                                  size="sm"
                                  variant={state.replyType === "schedule" ? "default" : "outline"}
                                  className="h-7 text-xs"
                                >
                                  <CalendarClock className="mr-1 h-3 w-3" />
                                  {t("mail.propose_slot")}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent align="start" className="w-56 p-3">
                                <div className="flex items-center gap-2 mb-2 text-xs font-medium">
                                  <CalendarClock className="h-3.5 w-3.5" />
                                  {t("mail.available_slots")}
                                </div>
                                <div className="grid gap-2">
                                  {weekSlots.map((day) => (
                                    <div key={day.label}>
                                      <div className="text-xs font-medium capitalize mb-1">
                                        {day.label}
                                      </div>
                                      <div className="flex flex-wrap gap-1">
                                        {day.times.map((time) => (
                                          <Button
                                            key={time}
                                            variant="outline"
                                            size="sm"
                                            className="h-6 text-xs px-2"
                                            onClick={() =>
                                              handleScheduleSlot(mail.id, time, day.label)
                                            }
                                          >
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
                        )}

                        {/* AI suggestion (shown when a reply type is picked) */}
                        {state.suggestion && (
                          <div className="rounded-md border bg-background p-3">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-2">
                              <Sparkles className="h-3 w-3" />
                              {t("mail.ai_suggestion")}
                            </div>
                            <textarea
                              className="w-full text-sm whitespace-pre-wrap bg-transparent border-0 resize-none focus:outline-none focus:ring-0 p-0 min-h-[80px]"
                              value={state.suggestion}
                              rows={state.suggestion.split("\n").length + 1}
                              onChange={(e) =>
                                setMailStates((prev) => ({
                                  ...prev,
                                  [mail.id]: { ...prev[mail.id], suggestion: e.target.value },
                                }))
                              }
                            />
                          </div>
                        )}

                        {/* Prompt input for modification */}
                        {state.status === "prompting" && (
                          <div className="flex gap-2">
                            <Input
                              placeholder={t("mail.prompt_placeholder")}
                              value={state.prompt}
                              onChange={(e) =>
                                handlePromptChange(mail.id, e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && state.prompt.trim()) {
                                  handleRegenerate(mail.id);
                                }
                              }}
                              autoFocus
                            />
                            <Button
                              size="sm"
                              onClick={() => handleRegenerate(mail.id)}
                              disabled={!state.prompt.trim()}
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}

                        {/* Action buttons */}
                        {state.status !== "accepted" &&
                          state.status !== "ignored" &&
                          state.suggestion && (
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="default"
                                className="bg-green-600 hover:bg-green-700"
                                onClick={() => handleAccept(mail.id)}
                              >
                                <Check className="mr-1.5 h-3.5 w-3.5" />
                                {t("mail.accept")}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleStartPrompt(mail.id)}
                              >
                                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                                {t("mail.modify")}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-muted-foreground"
                                onClick={() => handleIgnore(mail.id)}
                              >
                                <SkipForward className="mr-1.5 h-3.5 w-3.5" />
                                {t("mail.ignore")}
                              </Button>
                            </div>
                          )}

                        {/* Reset for accepted/ignored */}
                        {(state.status === "accepted" ||
                          state.status === "ignored") && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-xs"
                            onClick={() =>
                              setMailStates((prev) => ({
                                ...prev,
                                [mail.id]: {
                                  ...prev[mail.id],
                                  status: "pending",
                                },
                              }))
                            }
                          >
                            <X className="mr-1 h-3 w-3" />
                            {t("mail.cancel")}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t shrink-0">
          <span className="text-sm text-muted-foreground">
            {t("mail.accepted_pending_count", { accepted: acceptedCount, pending: pendingCount })}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t("mail.cancel")}
            </Button>
            <Button
              onClick={handleSendAccepted}
              disabled={acceptedCount === 0}
            >
              <Send className="mr-1.5 h-4 w-4" />
              {t("mail.send_count", { count: acceptedCount })}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
