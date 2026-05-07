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
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";

type ToneId = number;
type ReplyType = "favorable" | "negative" | "schedule" | null;
type MailReplyStatus = "pending" | "accepted" | "ignored" | "prompting";


// Formal tone IDs: 1 (Professional), 3 (Technical), 6 (Analysis), 8 (Legal)
const FORMAL_TONE_IDS = new Set([1, 3, 6, 8]);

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
  toneId: ToneId,
  name: string,
  subject: string
): string {
  const firstName = name.split(" ")[0];
  const isFormal = FORMAL_TONE_IDS.has(toneId);
  const sign = isFormal ? USER_NAME : USER_NAME.split(" ")[0];

  if (type === "favorable") {
    return isFormal
      ? `Bonjour ${firstName},\n\nMerci pour votre message concernant "${subject}". C'est noté et validé de mon côté. Je reviens vers vous rapidement.\n\nCordialement,\n${sign}`
      : `Salut ${firstName},\n\nMerci pour ton message ! C'est tout bon pour moi concernant "${subject}", on fait comme ça.\n\nÀ bientôt !\n${sign}`;
  }
  return isFormal
    ? `Bonjour ${firstName},\n\nMerci pour votre message concernant "${subject}". Malheureusement, cela ne sera pas possible de mon côté pour le moment.\n\nCordialement,\n${sign}`
    : `Salut ${firstName},\n\nMerci pour ton message. Désolé mais ça ne va pas être possible cette fois-ci pour "${subject}".\n\nÀ bientôt !\n${sign}`;
}

function generateScheduleReply(
  toneId: ToneId,
  name: string,
  slot: string,
  dayLabel: string
): string {
  const firstName = name.split(" ")[0];
  const isFormal = FORMAL_TONE_IDS.has(toneId);
  const sign = isFormal ? USER_NAME : USER_NAME.split(" ")[0];

  if (isFormal)
    return `Bonjour ${firstName},\n\nJe vous propose le créneau suivant : ${dayLabel} de ${slot}.\nN'hésitez pas à me confirmer ou à proposer un autre horaire.\n\nCordialement,\n${sign}`;
  return `Salut ${firstName},\n\nÇa te dit ${dayLabel} de ${slot} ? Dis-moi si ça te va !\n\nÀ bientôt !\n${sign}`;
}

function regenerateWithPrompt(
  toneId: ToneId,
  name: string,
  subject: string,
  prompt: string
): string {
  const firstName = name.split(" ")[0];
  const isFormal = FORMAL_TONE_IDS.has(toneId);
  const sign = isFormal ? USER_NAME : USER_NAME.split(" ")[0];

  if (isFormal)
    return `Bonjour ${firstName},\n\n${prompt}\n\nN'hésitez pas si vous avez des questions concernant "${subject}".\n\nCordialement,\n${sign}`;
  return `Salut ${firstName},\n\n${prompt}\n\nDis-moi si tu as besoin d'autre chose pour "${subject}" !\n\nÀ bientôt !\n${sign}`;
}

interface MailReplyState {
  suggestion: string;
  status: MailReplyStatus;
  replyType: ReplyType;
  prompt: string;
  labels: string[];
}

interface ReplySelectedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedMails: Mail[];
  onSent?: (sentCount: number) => void;
}

export function ReplySelectedDialog({
  open,
  onOpenChange,
  selectedMails,
  onSent,
}: ReplySelectedDialogProps) {
  const { sendReply, clearMailSelection, mailLabels, toggleMailLabelOnMail, accounts, emailTones, fetchEmailTones, loadingTones, labelColors } = useMailStore();
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const dateFnsLocale = lang === "fr" ? fr : enUS;
  const [tone, setTone] = useState<ToneId | null>(null);
  const [mailStates, setMailStates] = useState<Record<string, MailReplyState>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  // Fetch tones from API (same as mail-display)
  useEffect(() => {
    if (userId && tenantId) fetchEmailTones(userId, tenantId, lang);
  }, [userId, tenantId, lang]);

  const toneList = emailTones;
  const selectedTone = toneList.find((t) => t.id === tone) ?? toneList[0];
  const selectedApiToneId: number = selectedTone?.tone_id ?? 1;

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
          labels: [],
        };
      }
      setMailStates(states);
      setExpandedId(selectedMails[0]?.id || null);
      setGenerating(false);
    }
  }, [open, selectedMails]);

  const aiReplySuggest = async (mail: Mail, type: "favorable" | "negative", toneId?: number, prevSuggestion?: string, feedback?: string): Promise<string> => {
    const apiToneId = toneId ?? selectedApiToneId;
    const account = accounts.find((a) => a.email === mail.account);
    if (!account || !userId || !tenantId) {
      return generateReply(type, apiToneId, mail.name, mail.subject);
    }
    try {
      const RAG_API = "/api/brain";
      const payload: Record<string, unknown> = {
        account_id: account.accountId,
        user_id: userId,
        tenant_id: tenantId,
        uid: Number(mail.id),
        folder: mail.folder === "inbox" ? "INBOX" : mail.folder === "sent" ? "Sent" : mail.folder === "drafts" ? "Drafts" : mail.folder === "junk" ? "Junk" : mail.folder === "trash" ? "Trash" : mail.folder === "archive" ? "Archive" : "INBOX",
        tone_id: apiToneId,
        reply_type: type,
        propose_slot: false,
        available_slots: [],
        language: i18n.language,
        model_preference: "openai/gpt-oss-20b",
      };
      if (prevSuggestion && feedback) {
        payload.previous_suggestion = prevSuggestion;
        payload.feedback = feedback;
      }
      const res = await fetch(`${RAG_API}/emails/ai/reply-suggest`, {
        method: "POST",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      const body = json?.data?.body_html || json?.data?.body || "";
      if (body) {
        return htmlToPlainText(body);
      }
    } catch {}
    return generateReply(type, apiToneId, mail.name, mail.subject);
  };

  const handleToneChange = async (newToneId: number) => {
    setTone(newToneId);
    const newTone = toneList.find((t) => t.id === newToneId);
    const newApiToneId = newTone?.tone_id ?? selectedApiToneId;
    const targets = selectedMails.filter((m) => {
      const s = mailStates[m.id];
      return s && s.status !== "ignored" && s.status !== "accepted";
    });
    if (targets.length === 0) return;
    setMailStates((prev) => {
      const next = { ...prev };
      for (const m of targets) {
        const existingType = next[m.id]?.replyType;
        const replyType: "favorable" | "negative" =
          existingType === "favorable" || existingType === "negative" ? existingType : "favorable";
        next[m.id] = { ...next[m.id], suggestion: "…", replyType, status: "pending" };
      }
      return next;
    });
    const results = await Promise.all(
      targets.map(async (m) => {
        const existingType = mailStates[m.id]?.replyType;
        const replyType: "favorable" | "negative" =
          existingType === "favorable" || existingType === "negative" ? existingType : "favorable";
        return {
          id: m.id,
          replyType,
          suggestion: await aiReplySuggest(m, replyType, newApiToneId),
        };
      })
    );
    setMailStates((prev) => {
      const next = { ...prev };
      for (const r of results) {
        next[r.id] = { ...next[r.id], suggestion: r.suggestion, replyType: r.replyType, status: "pending" };
      }
      return next;
    });
  };

  const handleSetReplyType = async (mailId: string, type: "favorable" | "negative") => {
    const mail = selectedMails.find((m) => m.id === mailId);
    if (!mail) return;
    // Show loading state
    setMailStates((prev) => ({
      ...prev,
      [mailId]: { ...prev[mailId], suggestion: "…", replyType: type, status: "pending" },
    }));
    const suggestion = await aiReplySuggest(mail, type);
    setMailStates((prev) => ({
      ...prev,
      [mailId]: { ...prev[mailId], suggestion, replyType: type, status: "pending" },
    }));
  };

  const handleScheduleSlot = (mailId: string, slot: string, dayLabel: string) => {
    const mail = selectedMails.find((m) => m.id === mailId);
    if (!mail) return;
    const suggestion = generateScheduleReply(selectedApiToneId, mail.name, slot, dayLabel);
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

  const handleRegenerate = async (mailId: string) => {
    const mail = selectedMails.find((m) => m.id === mailId);
    const state = mailStates[mailId];
    if (!mail || !state) return;

    const replyType = (state.replyType as "favorable" | "negative") || "favorable";

    setMailStates((prev) => ({
      ...prev,
      [mailId]: { ...prev[mailId], suggestion: "…", status: "pending" },
    }));

    let newSuggestion: string;
    if (state.prompt.trim() && state.suggestion && state.suggestion !== "…") {
      // Use feedback/refinement loop via API
      newSuggestion = await aiReplySuggest(mail, replyType, undefined, state.suggestion, state.prompt.trim());
    } else if (state.prompt.trim()) {
      // Fallback: local regeneration when no previous suggestion
      newSuggestion = regenerateWithPrompt(selectedApiToneId, mail.name, mail.subject, state.prompt.trim());
    } else {
      newSuggestion = await aiReplySuggest(mail, replyType);
    }

    setMailStates((prev) => ({
      ...prev,
      [mailId]: { ...prev[mailId], suggestion: newSuggestion, status: "pending", prompt: "" },
    }));
  };

  // Bulk generate all at once via AI API
  const handleGenerateAll = async (type: "favorable" | "negative") => {
    setGenerating(true);
    // Set all to loading state
    setMailStates((prev) => {
      const next = { ...prev };
      for (const mail of selectedMails) {
        next[mail.id] = { ...next[mail.id], suggestion: "…", replyType: type, status: "pending" };
      }
      return next;
    });

    const results = await Promise.all(
      selectedMails.map(async (mail) => ({
        id: mail.id,
        suggestion: await aiReplySuggest(mail, type),
        labels: mailStates[mail.id]?.labels ?? [],
      }))
    );

    const states: Record<string, MailReplyState> = {};
    for (const r of results) {
      states[r.id] = {
        suggestion: r.suggestion,
        status: "pending",
        replyType: type,
        prompt: "",
        labels: r.labels,
      };
    }
    setMailStates(states);
    setGenerating(false);
  };

  const handleSendAccepted = () => {
    let sentCount = 0;
    const labelsToApply: { labels: string[] }[] = [];
    for (const mail of selectedMails) {
      const state = mailStates[mail.id];
      if (state?.status === "accepted" && state.suggestion.trim()) {
        sendReply(mail, state.suggestion.trim(), [], [], state.labels, userId, tenantId);
        labelsToApply.push({ labels: state.labels });
        sentCount++;
      }
    }
    // Apply labels to newly sent mails
    if (labelsToApply.length > 0) {
      setTimeout(() => {
        const currentMails = useMailStore.getState().mails;
        const sentMails = currentMails.filter((m) => m.folder === "sent").slice(0, sentCount);
        sentMails.forEach((sentMail, i) => {
          const labels = labelsToApply[i]?.labels ?? [];
          labels.forEach((label) => {
            if (!sentMail.labels.includes(label)) {
              toggleMailLabelOnMail(sentMail.id, label, userId, tenantId);
            }
          });
        });
      }, 0);
    }
    if (sentCount > 0) {
      toast.success(t("mail.replies_sent", { count: sentCount }));
      onSent?.(sentCount);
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
            {loadingTones ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : toneList.map((tk) => (
              <Button
                key={tk.id}
                type="button"
                variant={tone === tk.id ? "default" : "outline"}
                size="sm"
                disabled={generating}
                className="h-7 rounded-full px-3 text-xs"
                onClick={() => handleToneChange(tk.id as number)}
              >
                {tk.emoji} {tk.label}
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
                          : "border-primary/20"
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
                          <div className="rounded-md border border-primary/20 bg-primary/5 p-3">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-primary/80 mb-2">
                              <Sparkles className="h-3 w-3 text-primary" />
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

                        {/* Label picker */}
                        {mailLabels.length > 0 && state.status !== "ignored" && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] text-muted-foreground">{t("mail.labels", "Labels")} :</span>
                            {mailLabels.map((ml) => {
                              const active = state.labels.includes(ml.id);
                              const hexColor = labelColors[ml.title] || (ml.color.startsWith("#") ? ml.color : undefined);
                              return (
                                <button
                                  key={ml.id}
                                  type="button"
                                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] transition-colors cursor-pointer ${
                                    active
                                      ? "border-primary/40 bg-primary/10 text-primary"
                                      : "border-primary/20 bg-primary/5 text-primary/70 hover:text-primary hover:border-primary/50 hover:bg-primary/10"
                                  }`}
                                  style={active && hexColor ? { borderColor: `${hexColor}66`, backgroundColor: `${hexColor}1A`, color: hexColor } : undefined}
                                  onClick={() =>
                                    setMailStates((prev) => ({
                                      ...prev,
                                      [mail.id]: {
                                        ...prev[mail.id],
                                        labels: active
                                          ? prev[mail.id].labels.filter((l) => l !== ml.id)
                                          : [...prev[mail.id].labels, ml.id],
                                      },
                                    }))
                                  }
                                >
                                  <span className="h-2 w-2 rounded-full" style={hexColor ? { backgroundColor: hexColor } : undefined} />
                                  {ml.title}
                                  {active && <Check className="h-2.5 w-2.5" />}
                                </button>
                              );
                            })}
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
        <div className="flex items-center justify-between pt-2 border-t border-primary/20 shrink-0">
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
