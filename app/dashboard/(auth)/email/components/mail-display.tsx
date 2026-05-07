import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { addDays, format, startOfWeek } from "date-fns";
import {
  bg, cs, da, de, el, enUS, es, et, fi, fr, hr, hu, it, lb, lt, lv, mt,
  nl, pl, pt, ro, sk, sl, sv, Locale,
} from "date-fns/locale";
import { toast } from "sonner";
import {
  Archive,
  ArchiveX,
  BellRing,
  CalendarClock,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Clock,
  Check,
  Forward,
  Kanban,
  Globe,
  Languages,
  ListChecks,
  Loader2,
  Maximize2,
  Mic,
  MoreVertical,
  MousePointerClickIcon,
  PenLine,
  PenSquare,
  Reply,
  ReplyAll,
  Send,
  Settings,
  Sparkles,
  Tag,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Type,
  X
} from "lucide-react";

import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditorDemo } from "@/components/ui/custom/tiptap/rich-text-editor";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { allLanguages } from "@/hooks/use-preferred-language";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";
import { selectAuthProfile } from "@/store/slices/authSlice";
import { Mail } from "../data";
import { timePattern } from "@/lib/time-format";
import { usePreferences } from "@/hooks/use-preferences";
import { useMailStore } from "../use-mail";
import { EMAIL_REMINDER_EVENT, EmailReminderTriggered } from "@/hooks/use-agent-realtime";
import { mapReminderApiError } from "./reminder-errors";
import { formatReminderDateTime, parseUtcTimestamp, resolveTimezone, zonedWallTimeToUtc } from "./timezone-utils";
import { useVoiceToText } from "../use-voice-to-text";
import { ForwardDialog, MailDialog } from "./forward-dialog";
import { PreferenceTimePicker } from "@/components/preference-time-picker";
import { EmailChipsInput } from "./email-chips-input";
import { MailBodyHtml } from "./mail-body-html";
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
import { Can } from "@/components/permission-gate";

// tone_id from the API, used for aiRephrase calls
type ToneId = number;


const USER_NAME = "Alice Martin";

function htmlToPlainText(html: string): string {
  if (!html) return "";
  const withBreaks = html
    .replace(/<br\s*\/?>/gi, "\n")
    // Paragraph boundaries → blank line so plainTextToHtml round-trips back to <p>
    // (otherwise two original paragraphs collapse into one paragraph with <br> in translation).
    .replace(/<\/(p|h[1-6])>/gi, "\n\n")
    .replace(/<\/(div|li|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**")
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*")
    .replace(/<u[^>]*>([\s\S]*?)<\/u>/gi, "_$1_");
  const tmp = document.createElement("div");
  tmp.innerHTML = withBreaks;
  const text = tmp.textContent || tmp.innerText || "";
  return text.replace(/\n{3,}/g, "\n\n").trim();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function plainTextToHtml(text: string): string {
  if (!text) return "";
  return text
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

// Parse top-level <p> blocks of the original HTML into per-paragraph templates so
// that the translation can mirror paragraph-level formatting (alignment + outer
// marks like bold/italic/underline/color/highlight applied to the whole paragraph).
type ParaTemplate = { open: string; close: string; marks: string[] };

function parseParagraphTemplates(html: string): ParaTemplate[] {
  const out: ParaTemplate[] = [];
  const regex = /<p\b[\s\S]*?<\/p>/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(html)) !== null) {
    const pHtml = m[0];
    const open = (pHtml.match(/^<p\b[^>]*>/i) || ["<p>"])[0];
    const close = "</p>";
    let inner = pHtml.slice(open.length, pHtml.length - close.length);
    const marks: string[] = [];
    // Peel outer marks that wrap the entire inner content, outermost-first.
    const markRegex = /^<(strong|em|u|s|mark|span)((?:\s[^>]*)?)>([\s\S]*?)<\/\1>$/i;
    while (true) {
      const mm = inner.match(markRegex);
      if (!mm) break;
      marks.push(`<${mm[1]}${mm[2]}>`);
      inner = mm[3];
    }
    out.push({ open, close, marks });
  }
  return out;
}

function applyParaTemplate(tpl: ParaTemplate | undefined, translatedText: string): string {
  const t = tpl || { open: "<p>", close: "</p>", marks: [] };
  let inner = escapeHtml(translatedText).replace(/\n/g, "<br>");
  for (let i = t.marks.length - 1; i >= 0; i--) {
    const tag = t.marks[i];
    const tagName = (tag.match(/^<(\w+)/) || [, "span"])[1];
    inner = `${tag}${inner}</${tagName}>`;
  }
  return `${t.open}${inner}${t.close}`;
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

function extractOriginalText(text: string, isHtml = false): string {
  if (isHtml) {
    // In HTML mode, the translation block starts with a <p>── Label ──</p> marker.
    const match = text.match(/<p[^>]*>\s*──\s/i);
    if (!match || match.index === undefined) return text;
    // Strip only trailing newlines, keep trailing spaces so the user's caret
    // (e.g. just after "Hello ") doesn't jump into the translation block.
    return text.substring(0, match.index).replace(/\n+$/, "");
  }
  const lines = text.split("\n");
  const originalLines: string[] = [];
  for (const line of lines) {
    // Stop at separator or translation line (e.g., "[Français] ...")
    if (/^──\s.+\s─+$/.test(line.trim()) || /^\[.+\]\s/.test(line)) break;
    originalLines.push(line);
  }
  // Preserve trailing spaces — the translation insert + cursor restore would
  // otherwise land the caret on the translation's first line.
  return originalLines.join("\n").replace(/\n+$/, "");
}

function buildReply(original: string, translations: string[], asHtml: boolean): string {
  const valid = translations.filter((t) => t);
  if (valid.length === 0) return original;
  if (asHtml) return original + valid.join("");
  return `${original}\n${valid.join("\n")}`;
}

async function aiRephrase(text: string, toneId: number, userId?: number, tenantId?: number): Promise<string> {
  const RAG_API = "/api/brain";
  try {
    const r = await fetch(`${RAG_API}/emails/ai/reformulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        user_id: userId || 0,
        tenant_id: tenantId || 0,
        text,
        tone_id: toneId,
        language: "",
        model_preference: "openai/gpt-oss-20b",
      }),
    });
    const json = await r.json();
    const reformulated = json?.data?.reformulated;
    return typeof reformulated === "string" ? reformulated : text;
  } catch {
    return text;
  }
}

async function aiTranslate(text: string, targetLang: string, asHtml = false): Promise<string> {
  const RAG_API = "/api/brain";
  const lang = allLanguages.find((l) => l.code === targetLang);
  const label = lang?.label ?? targetLang;
  const sep = `── ${label} ${"─".repeat(Math.max(0, 34 - label.length))}`;
  const sourceText = asHtml ? htmlToPlainText(text) : text;
  if (!sourceText.trim()) return "";
  const paraTemplates = asHtml ? parseParagraphTemplates(text) : [];
  const wrap = (translated: string) => {
    if (!asHtml) return `${sep}\n${translated}`;
    const sepHtml = `<p>${escapeHtml(sep)}</p>`;
    const paras = translated.split(/\n{2,}/);
    const html = paras
      .map((p, i) => applyParaTemplate(paraTemplates[i], p))
      .join("");
    return `${sepHtml}${html}`;
  };
  try {
    const payload = {
      text: sourceText,
      target_languages: [targetLang],
      model_preference: "openai/gpt-oss-20b",
    };
    console.log("[aiTranslate] request:", payload);
    const r = await fetch(`${RAG_API}/emails/ai/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await r.json();
    console.log("[aiTranslate] response:", json);
    const data = json?.data;
    const translated = data?.translations?.[targetLang] ?? data?.translated_text ?? data?.translation ?? sourceText;
    return wrap(typeof translated === "string" ? translated : sourceText);
  } catch (err) {
    console.error("[aiTranslate] error:", err);
    return wrap(sourceText);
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

// Formal tone IDs: 1 (Professional), 3 (Technical), 6 (Analysis), 8 (Legal)
const FORMAL_TONE_IDS = new Set([1, 3, 6, 8]);

function generateAiReply(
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

const DATE_FNS_LOCALES: Record<string, Locale> = {
  bg, cs, da, de, el, en: enUS, es, et, fi, fr, hr, hu, it,
  lt, lu: lb, lv, mt, nl, pl, pt, ro, sk, sl, sv,
};

interface MailDisplayProps {
  mail: Mail | null;
  /** When true, this MailDisplay is rendered inside the popout page itself —
   *  the "open in popout" button is hidden to avoid infinite popouts. */
  isPopout?: boolean;
}

export function MailDisplay({ mail, isPopout = false }: MailDisplayProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const dateFnsLocale = DATE_FNS_LOCALES[lang] ?? enUS;
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const authProfile = useAppSelector(selectAuthProfile);
  const userTz = resolveTimezone(authProfile?.timezone);
  const { timeFormat, dateFormat, dateFnsDatePattern } = usePreferences();
  const dateTimePattern = `${dateFnsDatePattern} ${timePattern(timeFormat)}`;
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const [replyText, setReplyText] = useState("");
  const [replyCc, setReplyCc] = useState<string[]>([]);
  const [replyBcc, setReplyBcc] = useState<string[]>([]);
  const [showReplyCc, setShowReplyCc] = useState(false);
  const [showReplyBcc, setShowReplyBcc] = useState(false);
  const [tone, setTone] = useState<ToneId>(0);
  const [activeReplyType, setActiveReplyType] = useState<ReplyType>("");
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [slotDate, setSlotDate] = useState<Date>(new Date());
  const [slotStartTime, setSlotStartTime] = useState("09:00");
  const [slotEndTime, setSlotEndTime] = useState("10:00");
  const [snoozeDate, setSnoozeDate] = useState<Date>(addDays(new Date(), 1));
  const [snoozeTime, setSnoozeTime] = useState("09:00");
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const [savingReminder, setSavingReminder] = useState(false);
  const [mailReminders, setMailReminders] = useState<Array<{ id: number; remind_at: string; status: string; note?: string | null; is_deleted?: boolean }>>([]);
  const [loadingReminders, setLoadingReminders] = useState(false);
  const [cancellingReminderId, setCancellingReminderId] = useState<number | null>(null);
  const [replyScheduledAt, setReplyScheduledAt] = useState<string>("");
  const [replyScheduleOpen, setReplyScheduleOpen] = useState(false);
  const [aiExpanded, setAiExpanded] = useState(false);
  const [showTranslated, setShowTranslated] = useState(false);
  // Per-thread-message translation toggle. true = show original; missing/false = show translated.
  // The current (selected) message keeps using `showTranslated` so the non-thread and thread
  // views stay in sync when the user switches between them.
  const [threadShowOriginal, setThreadShowOriginal] = useState<Record<string, boolean>>({});
  const [isTranslatingReply, setIsTranslatingReply] = useState(false);
  const [replyTranslateLangs, setReplyTranslateLangs] = useState<string[]>([]);
  const [isRephrasing, setIsRephrasing] = useState(false);
  const [isAdvancedReply, setIsAdvancedReply] = useState(false);
  const [sentReplies, setSentReplies] = useState<Mail[]>([]);
  const retranslateTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastOriginalRef = useRef("");
  const pendingCursorRef = useRef<{ start: number; end: number } | null>(null);
  const { archiveMail, trashMail, junkMail, markAsUnread, sendReply, saveDraft, deleteDraft, sendDraft, accounts, selectedAccount, mailLabels, loadingBody, refetchSelectedMailBody, threadMessages, loadingThread, fetchThreadMessages, clearThread, deletingMailId, emailTones, fetchEmailTones, loadingTones, scheduleEmailReminder } = useMailStore();

  // Fetch tones from API
  useEffect(() => {
    if (userId && tenantId) fetchEmailTones(userId, tenantId, lang);
  }, [userId, tenantId, lang]);

  const reminderAccountId = useMemo(() => {
    if (!mail) return null;
    return accounts.find((a) => a.email === mail.account)?.accountId ?? null;
  }, [mail, accounts]);

  const fetchMailReminders = useCallback(async () => {
    if (!mail || !reminderAccountId) {
      setMailReminders([]);
      setLoadingReminders(false);
      return;
    }
    setLoadingReminders(true);
    try {
      const res = await fetch(`/api/brain/email-reminders/by-email/${reminderAccountId}/${encodeURIComponent(mail.id)}`, {
        headers: { accept: "application/json" },
      });
      const json = await res.json().catch(() => ({} as any));
      const raw = Array.isArray(json?.data) ? json.data : [];
      const list = raw.filter((r: any) => !r?.is_deleted);
      list.sort((a: any, b: any) => new Date(a.remind_at).getTime() - new Date(b.remind_at).getTime());
      setMailReminders(list);
    } catch {
      setMailReminders([]);
    } finally {
      setLoadingReminders(false);
    }
  }, [mail, reminderAccountId]);

  const cancelReminder = useCallback(async (reminderId: number) => {
    setCancellingReminderId(reminderId);
    // Optimistic: remove locally so the UI updates immediately
    setMailReminders((prev) => prev.filter((r) => r.id !== reminderId));
    try {
      const res = await fetch(`/api/brain/email-reminders/${reminderId}`, {
        method: "DELETE",
        headers: { accept: "application/json" },
      });
      const json = await res.json().catch(() => ({} as any));
      if (!res.ok) {
        // 404 → reminder already gone; the optimistic removal is correct.
        if (res.status === 404) {
          toast.info(mapReminderApiError(t, res.status, json, "delete"));
          return;
        }
        throw { status: res.status, body: json };
      }
      toast.success(t("mail.reminder_cancelled", "Rappel annulé"));
    } catch (err: any) {
      const httpStatus = typeof err?.status === "number" ? err.status : 0;
      const body = err?.body ?? {};
      const msg = httpStatus
        ? mapReminderApiError(t, httpStatus, body, "delete")
        : t("mail.reminder_err_network", "Problème réseau. Vérifiez votre connexion.");
      toast.error(msg);
      // Refetch to restore state if the optimistic update was wrong
      fetchMailReminders();
    } finally {
      setCancellingReminderId(null);
    }
  }, [t, fetchMailReminders]);

  useEffect(() => {
    if (!mail || !reminderAccountId) {
      setMailReminders([]);
      return;
    }
    fetchMailReminders();
  }, [mail?.id, reminderAccountId, fetchMailReminders]);

  // Refresh the reminder list when a websocket reminder event fires for this mail
  useEffect(() => {
    if (!mail) return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<EmailReminderTriggered>).detail;
      if (!detail) return;
      if (String(detail.email_id) === String(mail.id) && detail.account_id === reminderAccountId) {
        fetchMailReminders();
      }
    };
    window.addEventListener(EMAIL_REMINDER_EVENT, handler);
    return () => window.removeEventListener(EMAIL_REMINDER_EVENT, handler);
  }, [mail?.id, reminderAccountId, fetchMailReminders]);

  // Reminders sorted by remind_at ascending; the next upcoming one is the first
  // pending reminder whose time hasn't passed (falling back to the earliest if none upcoming).
  const upcomingReminders = useMemo(
    () => mailReminders.filter((r) => (r.status || "").toLowerCase() === "pending"),
    [mailReminders]
  );
  const nextReminder = useMemo(() => {
    if (!mailReminders.length) return null;
    const future = upcomingReminders.find((r) => new Date(r.remind_at).getTime() > Date.now());
    return future ?? upcomingReminders[0] ?? mailReminders[0];
  }, [mailReminders, upcomingReminders]);
  const hasReminder = mailReminders.length > 0;
  const reminderCount = mailReminders.length;

  const toneList = emailTones;
  // Resolve the selected tone's id for display and its tone_id for API calls
  const selectedTone = tone === 0 ? null : (toneList.find((t) => t.id === tone) ?? null);
  const selectedApiToneId: number = selectedTone?.tone_id ?? 0;
  const [replyLabels, setReplyLabels] = useState<string[]>([]);
  const isReadOnly = accounts.find((a) => a.email === selectedAccount)?.readOnly ?? false;
  const prevMailRef = useRef<Mail | null>(null);
  const replyTextRef = useRef(replyText);
  const replyCcRef = useRef(replyCc);
  const replyBccRef = useRef(replyBcc);
  replyTextRef.current = replyText;
  replyCcRef.current = replyCc;
  replyBccRef.current = replyBcc;

  // bodyTextTranslated = body_text_translated, bodyTextOriginal = body_text_extracted
  // showTranslated starts false = show translated; true = show original
  const hasTranslation = !!(mail && mail.bodyTextOriginal);
  const displaySubject = showTranslated && hasTranslation ? mail?.subjectOriginal ?? mail?.subject : mail?.subject;
  const displayText = showTranslated && hasTranslation
    ? mail?.bodyTextOriginal
    : (mail?.bodyTextTranslated || mail?.text);

  useEffect(() => {
    if (!mail) return;
    console.log("[mail-display] displayText sources", {
      mailId: mail.id,
      showTranslated,
      hasTranslation,
      bodyTextTranslatedLen: mail.bodyTextTranslated?.length ?? 0,
      bodyTextOriginalLen: mail.bodyTextOriginal?.length ?? 0,
      bodyHtmlLen: mail.bodyHtml?.length ?? 0,
      textLen: mail.text?.length ?? 0,
      chosen: (showTranslated && hasTranslation) ? "bodyTextOriginal" : (mail.bodyTextTranslated ? "bodyTextTranslated" : "text"),
    });
  }, [mail?.id, mail?.bodyTextTranslated, mail?.bodyTextOriginal, mail?.bodyHtml, mail?.text, showTranslated, hasTranslation]);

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
      setReplyLabels(mail?.labels ?? []);
      setShowReplyCc(false);
      setShowReplyBcc(false);
    } else {
      setReplyLabels(mail?.labels ?? []);
    }
    prevMailRef.current = mail;
  }, [mail, saveDraft]);

  // Reset states when mail changes
  useEffect(() => {
    setShowTranslated(false);
    setReplyTranslateLangs([]);
    setReplyLabels([]);
    setSentReplies([]);
  }, [mail?.id]);

  // Re-fetch selected mail body when language changes (skipped in popout mode —
  // the popout uses the localStorage-handed snapshot and never refetches).
  const prevLangRef = useRef(lang);
  useEffect(() => {
    if (isPopout) return;
    if (prevLangRef.current !== lang && mail) {
      prevLangRef.current = lang;
      refetchSelectedMailBody(userId, tenantId, lang);
    }
  }, [lang, mail, userId, tenantId, refetchSelectedMailBody, isPopout]);

  // Auto-retranslate all active languages when user edits original text
  useEffect(() => {
    if (replyTranslateLangs.length === 0 || isTranslatingReply) return;
    const original = extractOriginalText(replyText, isAdvancedReply);
    const originalPlain = isAdvancedReply ? htmlToPlainText(original) : original;
    if (!originalPlain.trim() || original === lastOriginalRef.current) return;

    if (retranslateTimerRef.current) clearTimeout(retranslateTimerRef.current);
    retranslateTimerRef.current = setTimeout(async () => {
      const currentOriginal = extractOriginalText(replyText, isAdvancedReply);
      if (currentOriginal === lastOriginalRef.current) return;
      lastOriginalRef.current = currentOriginal;
      setIsTranslatingReply(true);
      try {
        const translations = await Promise.all(
          replyTranslateLangs.map((code) => aiTranslate(currentOriginal, code, isAdvancedReply))
        );
        // Capture textarea cursor in plain mode so it can be restored after re-render.
        // (The rich editor preserves its own selection across setContent.)
        if (!isAdvancedReply && replyRef.current) {
          pendingCursorRef.current = {
            start: replyRef.current.selectionStart ?? 0,
            end: replyRef.current.selectionEnd ?? 0,
          };
        }
        // Use functional setState so any edits typed during the await aren't wiped out —
        // we re-extract the latest original from current state and only swap the translation block.
        setReplyText((current) => {
          const latestOriginal = extractOriginalText(current, isAdvancedReply);
          return buildReply(latestOriginal, translations, isAdvancedReply);
        });
      } finally {
        setIsTranslatingReply(false);
      }
    }, 800);

    return () => {
      if (retranslateTimerRef.current) clearTimeout(retranslateTimerRef.current);
    };
  }, [replyText, replyTranslateLangs, isAdvancedReply]);

  // Restore textarea cursor after a programmatic replyText update (e.g. translation finish).
  useLayoutEffect(() => {
    const pending = pendingCursorRef.current;
    if (!pending || !replyRef.current) return;
    pendingCursorRef.current = null;
    const ta = replyRef.current;
    const len = ta.value.length;
    const start = Math.min(pending.start, len);
    const end = Math.min(pending.end, len);
    ta.setSelectionRange(start, end);
  }, [replyText]);

  // Fetch thread messages when selected mail has a thread
  // mail.thread arrives async from the detail API, so we also watch its length
  const threadLength = mail?.thread?.length ?? 0;
  useEffect(() => {
    console.log("[Thread Debug] mail.id=", mail?.id, "mail.thread=", mail?.thread, "threadLength=", threadLength, "userId=", userId, "tenantId=", tenantId);
    if (mail && mail.thread && mail.thread.length > 0 && userId && tenantId) {
      console.log("[Thread Debug] Fetching thread messages for", mail.id, "thread uids:", mail.thread.map(t => t.uid));
      fetchThreadMessages(mail, userId, tenantId, lang);
    } else {
      clearThread();
    }
  }, [mail?.id, threadLength]);

  // Build the full conversation: thread messages + current mail + sent replies, sorted chronologically
  const conversationMessages = useMemo(() => {
    if (!mail) return [];
    const all = [...threadMessages];
    // Add current mail if not already in the thread list
    if (!all.some((m) => m.id === mail.id)) {
      all.push(mail);
    }
    // Add locally sent replies
    sentReplies.forEach((r) => {
      if (!all.some((m) => m.id === r.id)) all.push(r);
    });
    all.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return all;
  }, [mail, threadMessages, sentReplies]);

  const hasThread = conversationMessages.length > 1;

  const weekSlots = useMemo(() => getWeekSlots(dateFnsLocale), [dateFnsLocale]);

  const [aiReplyLoading, setAiReplyLoading] = useState(false);
  const [previousSuggestion, setPreviousSuggestion] = useState<string | null>(null);
  const [aiFeedback, setAiFeedback] = useState("");

  const handleAiReply = useCallback(
    async (type: "favorable" | "negative", feedbackText?: string, overrideApiToneId?: number) => {
      if (!mail) return;
      setActiveReplyType(type);

      const apiToneId = overrideApiToneId ?? selectedApiToneId;

      const account = accounts.find((a) => a.email === mail.account);
      if (!account || !userId || !tenantId) {
        // Fallback to local generation if no account info
        setReplyText(generateAiReply(type, apiToneId, mail.name, mail.subject));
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
          tone_id: apiToneId,
          reply_type: type,
          propose_slot: false,
          available_slots: [],
          language: lang,
          model_preference: "openai/gpt-oss-20b",
        };
        // Feedback/refinement loop: send previous suggestion + feedback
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
        // Store raw HTML for next refinement iteration
        setPreviousSuggestion(bodyHtml);
        setAiFeedback("");
        setReplyText(htmlToPlainText(bodyHtml));
      } catch {
        // Fallback to local generation
        setReplyText(generateAiReply(type, apiToneId, mail.name, mail.subject));
        setPreviousSuggestion(null);
      } finally {
        setAiReplyLoading(false);
        replyRef.current?.focus();
      }
    },
    [mail, selectedApiToneId, accounts, userId, tenantId, lang, previousSuggestion]
  );

  const handleScheduleSlot = useCallback(
    async (slot: string, dayLabel: string) => {
      if (!mail) return;
      setActiveReplyType("schedule");
      setScheduleOpen(false);

      const account = accounts.find((a) => a.email === mail.account);
      if (!account || !userId || !tenantId) {
        // Fallback to local generation
        const firstName = mail.name.split(" ")[0];
        const isFormal = FORMAL_TONE_IDS.has(selectedApiToneId);
        const signName = isFormal ? USER_NAME : USER_NAME.split(" ")[0];
        setReplyText(isFormal
          ? `Bonjour ${firstName},\n\nJe vous propose le créneau suivant : ${dayLabel} de ${slot}.\nN'hésitez pas à me confirmer ou à proposer un autre horaire.\n\nCordialement,\n${signName}`
          : `Hey ${firstName},\n\nJe te propose ${dayLabel} de ${slot}. Dis-moi si ça te va !\n\nÀ plus !\n${signName}`);
        replyRef.current?.focus();
        return;
      }

      setAiReplyLoading(true);
      try {
        const RAG_API = "/api/brain";
        const res = await fetch(`${RAG_API}/emails/ai/reply-suggest`, {
          method: "POST",
          headers: { "Content-Type": "application/json", accept: "application/json" },
          body: JSON.stringify({
            account_id: account.accountId,
            user_id: userId,
            tenant_id: tenantId,
            uid: Number(mail.id),
            folder: mail.folder === "inbox" ? "INBOX" : mail.folder === "sent" ? "Sent" : mail.folder === "drafts" ? "Drafts" : mail.folder === "junk" ? "Junk" : mail.folder === "trash" ? "Trash" : mail.folder === "archive" ? "Archive" : "INBOX",
            tone_id: selectedApiToneId,
            reply_type: "favorable",
            propose_slot: true,
            available_slots: [`${dayLabel} ${slot}`],
            language: lang,
            model_preference: "openai/gpt-oss-20b",
          }),
        });
        const json = await res.json();
        const bodyHtml = json?.data?.body_html || json?.data?.body || "";
        if (bodyHtml) {
          setPreviousSuggestion(bodyHtml);
          setReplyText(htmlToPlainText(bodyHtml));
        } else {
          // Fallback
          const firstName = mail.name.split(" ")[0];
          const isFormal = FORMAL_TONE_IDS.has(selectedApiToneId);
          const signName = isFormal ? USER_NAME : USER_NAME.split(" ")[0];
          setReplyText(isFormal
            ? `Bonjour ${firstName},\n\nJe vous propose le créneau suivant : ${dayLabel} de ${slot}.\nN'hésitez pas à me confirmer ou à proposer un autre horaire.\n\nCordialement,\n${signName}`
            : `Hey ${firstName},\n\nJe te propose ${dayLabel} de ${slot}. Dis-moi si ça te va !\n\nÀ plus !\n${signName}`);
        }
      } catch {
        const firstName = mail.name.split(" ")[0];
        const isFormal = FORMAL_TONE_IDS.has(selectedApiToneId);
        const signName = isFormal ? USER_NAME : USER_NAME.split(" ")[0];
        setReplyText(isFormal
          ? `Bonjour ${firstName},\n\nJe vous propose le créneau suivant : ${dayLabel} de ${slot}.\nN'hésitez pas à me confirmer ou à proposer un autre horaire.\n\nCordialement,\n${signName}`
          : `Hey ${firstName},\n\nJe te propose ${dayLabel} de ${slot}. Dis-moi si ça te va !\n\nÀ plus !\n${signName}`);
      } finally {
        setAiReplyLoading(false);
        replyRef.current?.focus();
      }
    },
    [mail, tone, accounts, userId, tenantId, lang, selectedApiToneId]
  );

  const handleClearDraft = useCallback(() => {
    setReplyText("");
    setActiveReplyType("");
    setPreviousSuggestion(null);
    setAiFeedback("");
  }, []);

  const handleVoiceResult = useCallback((transcript: string) => {
    setReplyText((prev) => {
      if (isAdvancedReply) {
        return prev + plainTextToHtml(transcript);
      }
      const sep = prev ? " " : "";
      return prev + sep + transcript;
    });
    replyRef.current?.focus();
  }, [isAdvancedReply]);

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
    if (mail) archiveMail(mail.id, userId, tenantId);
  };

  const handleTrash = () => {
    if (mail) trashMail(mail.id, userId, tenantId);
  };

  const handleJunk = () => {
    if (mail) junkMail(mail.id, userId, tenantId);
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

  const handlePopout = useCallback(() => {
    if (!mail) return;
    // Hand the full mail object to the popout via localStorage so it can render
    // immediately without an extra API round-trip. Auth still flows via cookies,
    // so the popout remains usable even if the main tab is later closed.
    try {
      localStorage.setItem(
        `popout_mail_${mail.id}`,
        JSON.stringify({ mail, savedAt: Date.now() }),
      );
    } catch {}
    const url = `/popout/email/${encodeURIComponent(mail.id)}`;
    window.open(url, "_blank", "width=1200,height=820,resizable=yes,scrollbars=yes");
  }, [mail]);

  const handleForward = () => {
    setForwardOpen(true);
  };

  const handleMarkAsUnread = () => {
    if (mail) markAsUnread(mail.id, userId, tenantId);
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
          <Can resource="email" action="update">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" disabled={!mail || mail.folder === "archive"} onClick={handleArchive}>
                  <Archive />
                  <span className="sr-only">{t("mail.archive_action")}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("mail.archive_action")}</TooltipContent>
            </Tooltip>
          </Can>

          <Can resource="email" action="update">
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
          </Can>

          <Can resource="email" action="delete">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" disabled={!mail || deletingMailId === mail?.id} onClick={handleTrash}>
                  {deletingMailId === mail?.id ? <Loader2 className="animate-spin" /> : <Trash2 />}
                  <span className="sr-only">{t("mail.move_to_trash")}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("mail.move_to_trash")}</TooltipContent>
            </Tooltip>
          </Can>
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
                <Can resource="email" action="create">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" disabled={!mail} onClick={handleReply}>
                        <Reply />
                        <span className="sr-only">{t("mail.reply")}</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("mail.reply")}</TooltipContent>
                  </Tooltip>
                </Can>
              )}

              <Can resource="email" action="create">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" disabled={!mail} onClick={handleReplyAll}>
                      <ReplyAll />
                      <span className="sr-only">{t("mail.reply_all")}</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{t("mail.reply_all")}</TooltipContent>
                </Tooltip>
              </Can>
              {!isReadOnly && (
                <Can resource="email" action="create">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" disabled={!mail} onClick={handleForward}>
                        <Forward />
                        <span className="sr-only">{t("mail.forward")}</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("mail.forward")}</TooltipContent>
                  </Tooltip>
                </Can>
              )}
              {!isPopout && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" disabled={!mail || loadingBody} onClick={handlePopout}>
                      <Maximize2 />
                      <span className="sr-only">{t("mail.open_in_popout", "Ouvrir dans une fenêtre")}</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{t("mail.open_in_popout", "Ouvrir dans une fenêtre")}</TooltipContent>
                </Tooltip>
              )}
            </>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild className="ml-auto">
            <Button variant="outline" size="sm" disabled={!mail}>
              <CalendarClock className="mr-1.5 h-4 w-4" />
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
              <ListChecks className="text-primary/80 mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="text-sm font-medium">{t("mail.create_task_list")}</div>
                <div className="text-muted-foreground text-xs">{t("mail.create_task_list_desc")}</div>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => toast.success(t("mail.task_added_kanban"))}
              className="flex items-start gap-3 py-2">
              <Kanban className="text-primary/70 mt-0.5 h-4 w-4 shrink-0" />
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
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
            {/* Thread / conversation view */}
            {hasThread ? (
              <>
                {loadingThread ? (
                  <div className="flex flex-col gap-3 p-4">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <Skeleton className="h-4 w-4/6" />
                  </div>
                ) : (
                  <Accordion
                    type="multiple"
                    defaultValue={[mail.id, ...sentReplies.map((r) => r.id)]}
                    key={sentReplies.length}
                    className="w-full"
                  >
                    {conversationMessages.map((msg) => {
                      const isCurrent = msg.id === mail.id;
                      const isSentReply = sentReplies.some((r) => r.id === msg.id);
                      const msgHasTranslation = !!msg.bodyTextOriginal && !!(msg.bodyTextTranslated || msg.text);
                      const msgShowOriginal = isCurrent ? showTranslated : !!threadShowOriginal[msg.id];
                      const msgTranslatedBody = msg.bodyTextTranslated || msg.text || "";
                      const msgOriginalBody = msg.bodyTextOriginal || "";
                      const msgBody = isCurrent
                        ? (displayText || "")
                        : (msgShowOriginal ? msgOriginalBody : msgTranslatedBody);
                      const msgHasHtml = msgBody.includes("<") && (msgBody.includes("</") || msgBody.includes("/>"));
                      const msgSubject = isCurrent
                        ? displaySubject
                        : (msgShowOriginal ? (msg.subjectOriginal ?? msg.subject) : msg.subject);
                      const toggleMsgTranslation = () => {
                        if (isCurrent) {
                          setShowTranslated((v) => !v);
                        } else {
                          setThreadShowOriginal((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }));
                        }
                      };

                      return (
                        <AccordionItem key={msg.id} value={msg.id}>
                          <AccordionTrigger className="px-4 py-3 hover:no-underline">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <Avatar className="h-8 w-8 shrink-0">
                                <AvatarImage src={msg.avatar} alt={msg.name} />
                                <AvatarFallback className="text-xs">
                                  {msg.name
                                    .split(" ")
                                    .map((chunk) => chunk[0])
                                    .join("")}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className={`text-sm truncate ${isCurrent ? "font-semibold" : "font-medium"}`}>
                                    {msg.name}
                                  </span>
                                  <span className="text-muted-foreground text-xs shrink-0">
                                    {msg.date && format(new Date(msg.date), dateTimePattern, { locale: dateFnsLocale })}
                                  </span>
                                </div>
                                <div className="text-muted-foreground text-xs truncate">
                                  {msgSubject}
                                </div>
                              </div>
                              {isCurrent && (
                                <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-[10px] font-medium shrink-0">
                                  {t("mail.current", "Current")}
                                </span>
                              )}
                              {isSentReply && (
                                <span className="bg-green-500/10 text-green-600 dark:text-green-400 rounded-full px-2 py-0.5 text-[10px] font-medium shrink-0">
                                  {t("mail.sent")}
                                </span>
                              )}
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="px-4 pb-3">
                            <div className="flex items-start gap-2 mb-2">
                              <div className="text-xs text-muted-foreground flex-1">
                                <span className="font-medium">{t("mail.from", "From")}:</span> {msg.email}
                                {msg.cc && msg.cc.length > 0 && (
                                  <span className="ml-3">
                                    <span className="font-medium">{t("mail.cc_label")}</span> {msg.cc.join(", ")}
                                  </span>
                                )}
                              </div>
                              {msgHasTranslation && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      type="button"
                                      onClick={toggleMsgTranslation}
                                      className={`inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                        msgShowOriginal
                                          ? "bg-muted text-muted-foreground hover:text-foreground"
                                          : "bg-primary/10 text-primary"
                                      }`}
                                    >
                                      <Languages className="h-3 w-3" />
                                      {msgShowOriginal ? t("mail.original", "Original") : t("mail.translated", "Translated")}
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent side="bottom">
                                    {msgShowOriginal ? t("mail.show_translation", "Show translation") : t("mail.show_original", "Show original")}
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </div>
                            {isCurrent && loadingBody ? (
                              <div className="flex flex-col gap-2">
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-5/6" />
                                <Skeleton className="h-4 w-4/6" />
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
                  <div className="ml-auto flex items-start gap-2">
                    {hasTranslation && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => setShowTranslated((v) => !v)}
                            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                              showTranslated
                                ? "bg-muted text-muted-foreground hover:text-foreground"
                                : "bg-primary/10 text-primary"
                            }`}
                          >
                            <Languages className="h-3.5 w-3.5" />
                            {showTranslated ? t("mail.original", "Original") : t("mail.translated", "Translated")}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="bottom">
                          {showTranslated ? t("mail.show_translation", "Show translation") : t("mail.show_original", "Show original")}
                        </TooltipContent>
                      </Tooltip>
                    )}
                    <div className="flex flex-col items-end gap-1">
                      {mail.date && (
                        <div className="text-muted-foreground text-xs">
                          {format(new Date(mail.date), dateTimePattern, { locale: dateFnsLocale })}
                        </div>
                      )}
                      {loadingReminders ? (
                        <Skeleton className="h-6 w-28 rounded" />
                      ) : (
                      <Popover open={snoozeOpen} onOpenChange={setSnoozeOpen}>
                        <Tooltip>
                          <PopoverTrigger asChild>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                disabled={!mail}
                                className={`inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                                  hasReminder
                                    ? "bg-primary/10 text-primary hover:bg-primary/15 ring-1 ring-primary/20"
                                    : "bg-muted text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                {hasReminder ? (
                                  <BellRing className="h-3.5 w-3.5" />
                                ) : (
                                  <Clock className="h-3.5 w-3.5" />
                                )}
                                {hasReminder && nextReminder
                                  ? formatReminderDateTime(parseUtcTimestamp(nextReminder.remind_at), userTz, lang, { timeFormat, dateFormat })
                                  : t("mail.remind_me_short", "Me le rappeler")}
                                {reminderCount > 1 && (
                                  <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                                    {reminderCount}
                                  </span>
                                )}
                              </button>
                            </TooltipTrigger>
                          </PopoverTrigger>
                          <TooltipContent side="bottom">
                            {hasReminder
                              ? reminderCount > 1
                                ? t("mail.reminders_set_count", "{{count}} rappels programmés", { count: reminderCount })
                                : nextReminder
                                  ? t("mail.reminder_set_at", "Rappel programmé le {{date}}", { date: formatReminderDateTime(parseUtcTimestamp(nextReminder.remind_at), userTz, lang, { withZone: true, timeFormat, dateFormat }) })
                                  : t("mail.remind_me_about_this", "Remind me about this email")
                              : t("mail.remind_me_about_this", "Remind me about this email")}
                          </TooltipContent>
                        </Tooltip>
                        <PopoverContent align="end" className="w-auto p-0" sideOffset={8}>
                          <div className="p-4 space-y-4">
                            {hasReminder && (
                              <div className="space-y-1.5">
                                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                                  {t("mail.existing_reminders", "Rappels existants")}
                                </p>
                                <ul className="space-y-1">
                                  {mailReminders.map((r) => {
                                    const isCancelling = cancellingReminderId === r.id;
                                    return (
                                      <li
                                        key={r.id}
                                        className="flex items-center gap-2 rounded-md bg-primary/5 px-2 py-1.5 text-xs">
                                        <BellRing className="h-3 w-3 shrink-0 text-primary" />
                                        <span className="flex-1 truncate">
                                          {formatReminderDateTime(parseUtcTimestamp(r.remind_at), userTz, lang, { timeFormat, dateFormat })}
                                        </span>
                                        <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-medium text-primary">
                                          {r.status}
                                        </span>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <button
                                              type="button"
                                              disabled={isCancelling}
                                              onClick={() => cancelReminder(r.id)}
                                              className="ml-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors disabled:opacity-50">
                                              {isCancelling ? (
                                                <Loader2 className="h-3 w-3 animate-spin" />
                                              ) : (
                                                <X className="h-3 w-3" />
                                              )}
                                            </button>
                                          </TooltipTrigger>
                                          <TooltipContent side="top">
                                            {t("mail.cancel_reminder", "Annuler le rappel")}
                                          </TooltipContent>
                                        </Tooltip>
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            )}
                            <div className="flex items-center gap-2 text-sm font-medium">
                              <Clock className="h-4 w-4 text-primary" />
                              {hasReminder
                                ? t("mail.add_another_reminder", "Ajouter un autre rappel")
                                : t("mail.remind_me_at", "Me rappeler à")}
                            </div>

                            <div className="flex flex-col gap-3">
                              <Calendar
                                mode="single"
                                selected={snoozeDate}
                                onSelect={(d) => d && setSnoozeDate(d)}
                                locale={dateFnsLocale}
                                disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                                className="rounded-md border capitalize"
                                weekdayClassName="w-6 text-center"
                                formatters={{
                                  formatCaption: (date) => {
                                    const s = format(date, "LLLL yyyy", { locale: dateFnsLocale });
                                    return s.charAt(0).toUpperCase() + s.slice(1);
                                  },
                                }}
                              />

                              <div className="space-y-1.5">
                                <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                                  {t("mail.time_range", "Horaire")}
                                </p>
                                <PreferenceTimePicker
                                  value={snoozeTime}
                                  onChange={setSnoozeTime}
                                  minuteStep={1}
                                />
                              </div>
                            </div>

                            <Button
                              className="w-full h-8 text-xs"
                              disabled={savingReminder || !mail}
                              onClick={async () => {
                                if (!mail) return;
                                const [hh, mm] = snoozeTime.split(":").map(Number);
                                // Interpret the picked date+time as a wall-clock value in the
                                // user's profile timezone (e.g. Africa/Tunis) instead of the
                                // browser's local zone, then convert to a real UTC instant.
                                const remindAt = zonedWallTimeToUtc(
                                  snoozeDate.getFullYear(),
                                  snoozeDate.getMonth(),
                                  snoozeDate.getDate(),
                                  hh,
                                  mm,
                                  userTz
                                );
                                // Add a small client-side buffer so a reminder set "now" doesn't
                                // race the server clock and come back as 400 "must be in the future".
                                if (remindAt.getTime() <= Date.now() + 30_000) {
                                  toast.error(t("mail.reminder_err_in_past", "L'heure du rappel doit être dans le futur."));
                                  return;
                                }
                                setSavingReminder(true);
                                const result = await scheduleEmailReminder(mail, remindAt);
                                setSavingReminder(false);
                                if (!result.ok) {
                                  const httpStatus = (result as any).status as number | undefined;
                                  const body = (result as any).body ?? {};
                                  const msg = httpStatus
                                    ? mapReminderApiError(t, httpStatus, body, "create")
                                    : (result.error || t("mail.reminder_err_network", "Problème réseau. Vérifiez votre connexion."));
                                  toast.error(msg);
                                  return;
                                }
                                // snoozeDate's wall-clock day matches what the user picked, so
                                // formatting it without timezone conversion is correct here.
                                const dayLabel = format(snoozeDate, dateFnsDatePattern, { locale: dateFnsLocale });
                                toast.success(t("mail.remind_set", "Rappel programmé pour le {{date}} à {{time}}", { date: dayLabel, time: snoozeTime }));
                                setSnoozeOpen(false);
                                fetchMailReminders();
                              }}
                            >
                              {savingReminder ? (
                                <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                              ) : (
                                <CalendarPlus className="mr-1.5 h-3 w-3" />
                              )}
                              {t("mail.confirm_remind", "Me rappeler")}
                            </Button>
                          </div>
                        </PopoverContent>
                      </Popover>
                      )}
                    </div>
                  </div>
                </div>
                <Separator />
                {loadingBody ? (
                  <div className="flex flex-col gap-3 p-4">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <Skeleton className="h-4 w-4/6" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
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
              </>
            )}
            <Separator />
            {!isReadOnly && !isDraft && (
              <>
                <div className="flex flex-col gap-3 px-4 pt-4">
                <div className="flex items-center gap-1.5 w-full">
                  <button
                    type="button"
                    className="flex items-center gap-1.5 text-sm font-medium"
                    onClick={() => setAiExpanded((prev) => !prev)}>
                    <Sparkles className="h-4 w-4 text-primary" />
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
                          disabled={aiReplyLoading}
                          onClick={() => activeReplyType === "favorable" ? handleClearDraft() : handleAiReply("favorable")}>
                          {aiReplyLoading && activeReplyType === "favorable" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <ThumbsUp className="mr-1.5 h-3.5 w-3.5" />}
                          {t("mail.favorable")}
                        </Button>
                        <Button
                          variant={activeReplyType === "negative" ? "default" : "outline"}
                          disabled={aiReplyLoading}
                          onClick={() => activeReplyType === "negative" ? handleClearDraft() : handleAiReply("negative")}>
                          {aiReplyLoading && activeReplyType === "negative" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <ThumbsDown className="mr-1.5 h-3.5 w-3.5" />}
                          {t("mail.negative")}
                        </Button>
                        <Popover open={scheduleOpen} onOpenChange={setScheduleOpen}>
                          <PopoverTrigger asChild>
                            <Button
                              variant={activeReplyType === "schedule" ? "default" : "outline"}
                              disabled={aiReplyLoading}>
                              {aiReplyLoading && activeReplyType === "schedule" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <CalendarClock className="mr-1.5 h-3.5 w-3.5" />}
                              {t("mail.propose_slot")}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent align="end" className="w-auto max-h-[50vh] overflow-y-auto p-0" sideOffset={8} side="top">
                            <div className="p-4 space-y-4">
                              <div className="flex items-center gap-2 text-sm font-medium">
                                <CalendarClock className="h-4 w-4 text-primary" />
                                {t("mail.available_slots")}
                              </div>

                              {/* Suggestions (left) + Time selectors above Date picker (right) */}
                              <div className="flex gap-4">
                                {/* Quick presets */}
                                <div className="w-44 shrink-0 space-y-1.5">
                                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{t("mail.quick_slots", "Suggestions")}</p>
                                  <div className="flex flex-col gap-1">
                                    {weekSlots.slice(0, 3).map((day) =>
                                      day.times.map((time) => (
                                        <Button
                                          key={`${day.label}-${time}`}
                                          variant="outline"
                                          className="h-6 w-full justify-start px-2 text-[10px] capitalize"
                                          disabled={aiReplyLoading}
                                          onClick={() => handleScheduleSlot(time, day.label)}>
                                          {day.label} {time}
                                        </Button>
                                      ))
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-col gap-3">
                                  {/* Date picker */}
                                  <Calendar
                                    mode="single"
                                    selected={slotDate}
                                    onSelect={(d) => d && setSlotDate(d)}
                                    locale={dateFnsLocale}
                                    disabled={(d) => d < new Date(new Date().setHours(0,0,0,0)) || d.getDay() === 0 || d.getDay() === 6}
                                    className="rounded-md border capitalize"
                                    weekdayClassName="w-6 text-center"
                                    formatters={{
                                      formatCaption: (date) => {
                                        const s = format(date, "LLLL yyyy", { locale: dateFnsLocale });
                                        return s.charAt(0).toUpperCase() + s.slice(1);
                                      },
                                    }}
                                  />

                                  {/* Time selectors */}
                                  <div className="space-y-1.5">
                                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{t("mail.time_range", "Horaire")}</p>
                                    <div className="flex items-center gap-1.5">
                                      <select
                                        value={slotStartTime}
                                        onChange={(e) => {
                                          setSlotStartTime(e.target.value);
                                          const [h] = e.target.value.split(":");
                                          const endH = String(Math.min(Number(h) + 1, 19)).padStart(2, "0");
                                          if (slotEndTime <= e.target.value) setSlotEndTime(`${endH}:00`);
                                        }}
                                        className="h-7 rounded-md border bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                                      >
                                        {Array.from({ length: 24 }, (_, i) => {
                                          const h = Math.floor(i / 2) + 8;
                                          const m = i % 2 === 0 ? "00" : "30";
                                          const val = `${String(h).padStart(2, "0")}:${m}`;
                                          return <option key={val} value={val}>{val}</option>;
                                        })}
                                      </select>
                                      <span className="text-[10px] text-muted-foreground">—</span>
                                      <select
                                        value={slotEndTime}
                                        onChange={(e) => setSlotEndTime(e.target.value)}
                                        className="h-7 rounded-md border bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                                      >
                                        {Array.from({ length: 24 }, (_, i) => {
                                          const h = Math.floor(i / 2) + 8;
                                          const m = i % 2 === 0 ? "00" : "30";
                                          const val = `${String(h).padStart(2, "0")}:${m}`;
                                          return <option key={val} value={val} disabled={val <= slotStartTime}>{val}</option>;
                                        })}
                                      </select>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Confirm button */}
                              <Button
                                className="w-full h-8 text-xs"
                                disabled={aiReplyLoading}
                                onClick={() => {
                                  const dayLabel = format(slotDate, "EEE d", { locale: dateFnsLocale });
                                  handleScheduleSlot(`${slotStartTime} - ${slotEndTime}`, dayLabel);
                                }}>
                                {aiReplyLoading ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : <CalendarPlus className="mr-1.5 h-3 w-3" />}
                                {t("mail.confirm_slot", "Proposer ce créneau")}
                              </Button>
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-muted-foreground text-sm">{t("mail.tone")} :</span>
                      {loadingTones ? (
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      ) : toneList.map((tk) => {
                        const isSelected = tone === tk.id;
                        return (
                          <Button
                            key={tk.id}
                            type="button"
                            variant={isSelected ? "default" : "outline"}
                            disabled={aiReplyLoading}
                            className="h-7 rounded-full px-3 text-xs"
                            onClick={() => {
                              if (isSelected) {
                                setTone(0);
                                return;
                              }
                              setTone(tk.id as number);
                              const replyType =
                                activeReplyType === "favorable" || activeReplyType === "negative"
                                  ? activeReplyType
                                  : "favorable";
                              handleAiReply(replyType, undefined, tk.tone_id);
                            }}>
                            {tk.emoji} {tk.label}
                          </Button>
                        );
                      })}
                    </div>
                    {activeReplyType && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1 text-xs">
                          <Sparkles className="h-3 w-3 text-primary" />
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
              <div className="p-4 pt-3 min-w-0">
                <form className="min-w-0">
                  <div className="grid gap-4 min-w-0">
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
                    {replyLabels.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap px-1">
                        {replyLabels.map((labelId) => {
                          const ml = mailLabels.find((l) => l.id === labelId);
                          if (!ml) return null;
                          return (
                            <span
                              key={labelId}
                              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] text-muted-foreground">
                              <span className={`h-2 w-2 rounded-full shrink-0 ${ml.color}`} />
                              {ml.title}
                              <button
                                type="button"
                                className="hover:text-foreground"
                                onClick={() => setReplyLabels((prev) => prev.filter((l) => l !== labelId))}>
                                <X className="h-2.5 w-2.5" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <div className="relative min-w-0 max-w-full">
                      {isAdvancedReply ? (
                        <RichTextEditorDemo
                          value={replyText}
                          onChange={(v) => {
                            if (!isListening) setReplyText(typeof v === "string" ? v : "");
                          }}
                          output="html"
                          placeholder={t("mail.reply_to", { name: mail.name })}
                          className="w-full max-w-full min-w-0 rounded-md max-h-[320px] overflow-hidden overflow-y-auto pb-0"
                          editorContentClassName="p-4 pt-12 pb-12 min-h-[120px] max-w-full min-w-0 break-words"
                        />
                      ) : (
                        <Textarea
                          ref={replyRef}
                          className="p-4 pr-24 max-w-full min-w-0"
                          placeholder={t("mail.reply_to", { name: mail.name })}
                          value={replyText + (interim ? (replyText ? " " : "") + interim : "")}
                          onChange={(e) => {
                            if (!isListening) setReplyText(e.target.value);
                          }}
                        />
                      )}
                      <div className="absolute right-2 bottom-2 z-30 flex items-center gap-1">
                        {isSupported && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 bg-background/80 backdrop-blur-sm hover:bg-background"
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
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant={isAdvancedReply ? "secondary" : "ghost"}
                              size="icon"
                              className="h-8 w-8 bg-background/80 backdrop-blur-sm hover:bg-background"
                              onClick={() => {
                                setIsAdvancedReply((v) => {
                                  const next = !v;
                                  setReplyText((t) => {
                                    if (!t) return t;
                                    // v = current mode (true = HTML). Extract original in current mode,
                                    // convert it to the destination mode. The translation block is dropped
                                    // here; the auto-retranslate effect will rebuild it in the new format.
                                    const original = extractOriginalText(t, v);
                                    if (!original) return "";
                                    return next ? plainTextToHtml(original) : htmlToPlainText(original);
                                  });
                                  // Force the auto-retranslate effect to re-run after mode change
                                  // by clearing the cached original.
                                  lastOriginalRef.current = "";
                                  return next;
                                });
                              }}>
                              <Type className="h-4 w-4" />
                              <span className="sr-only">{t("mail.formatting_options", "Formatting options")}</span>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>{t("mail.formatting_options", "Formatting options")}</TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">

                      {/* button pour rephraser avec lite des tones */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={!replyText.trim() || isRephrasing}
                          >
                            {isRephrasing ? (
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <PenLine className="mr-1.5 h-3.5 w-3.5" />
                            )}
                            {t("mail.rephrase")}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          {toneList.map((tk) => (
                            <DropdownMenuItem
                              key={tk.id}
                              onClick={async () => {
                                if (!replyText.trim() || isRephrasing) return;
                                setTone(tk.id as number);
                                setIsRephrasing(true);
                                try {
                                  const original = extractOriginalText(replyText, isAdvancedReply);
                                  const rephrasedRaw = await aiRephrase(original, tk.tone_id, userId, tenantId);
                                  // aiRephrase returns plain text. In advanced mode, wrap as HTML
                                  // so the original portion keeps a paragraph structure.
                                  const rephrased = isAdvancedReply ? plainTextToHtml(rephrasedRaw) : rephrasedRaw;
                                  lastOriginalRef.current = rephrased;
                                  if (replyTranslateLangs.length > 0) {
                                    const translations = await Promise.all(
                                      replyTranslateLangs.map((c) => aiTranslate(rephrased, c, isAdvancedReply))
                                    );
                                    setReplyText(buildReply(rephrased, translations, isAdvancedReply));
                                  } else {
                                    setReplyText(rephrased);
                                  }
                                  toast.success(t("mail.rephrased"));
                                } finally {
                                  setIsRephrasing(false);
                                }
                              }}
                            >
                              <span className="mr-2">{tk.emoji}</span>
                              <span>{tk.label}</span>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>

                      {/* button pour translation */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {replyTranslateLangs.map((code) => {
                          const l = allLanguages.find((x) => x.code === code);
                          if (!l) return null;
                          return (
                            <span
                              key={code}
                              className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                            >
                              <FlagImage country={l.country} size={12} />
                              {l.label}
                              <button
                                type="button"
                                className="ml-0.5 hover:text-destructive"
                                onClick={async () => {
                                  const next = replyTranslateLangs.filter((c) => c !== code);
                                  setReplyTranslateLangs(next);
                                  const original = extractOriginalText(replyText, isAdvancedReply);
                                  if (next.length === 0) {
                                    setReplyText(original);
                                  } else {
                                    setIsTranslatingReply(true);
                                    try {
                                      const translations = await Promise.all(
                                        next.map((c) => aiTranslate(original, c, isAdvancedReply))
                                      );
                                      setReplyText((current) => {
                                        const latestOriginal = extractOriginalText(current, isAdvancedReply);
                                        return buildReply(latestOriginal, translations, isAdvancedReply);
                                      });
                                    } finally {
                                      setIsTranslatingReply(false);
                                    }
                                  }
                                }}
                              >
                                <X className="size-3" />
                              </button>
                            </span>
                          );
                        })}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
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
                          <DropdownMenuContent align="end" className="w-48 max-h-64 overflow-y-auto">
                            {allLanguages.map((l) => {
                              const isActive = replyTranslateLangs.includes(l.code);
                              return (
                                <DropdownMenuItem
                                  key={l.code}
                                  onClick={async () => {
                                    if (!replyText.trim()) return;
                                    const original = extractOriginalText(replyText, isAdvancedReply);
                                    lastOriginalRef.current = original;
                                    let nextLangs: string[];
                                    if (isActive) {
                                      nextLangs = replyTranslateLangs.filter((c) => c !== l.code);
                                    } else {
                                      nextLangs = [...replyTranslateLangs, l.code];
                                    }
                                    setReplyTranslateLangs(nextLangs);
                                    setIsTranslatingReply(true);
                                    try {
                                      if (nextLangs.length === 0) {
                                        setReplyText(original);
                                      } else {
                                        const translations = await Promise.all(
                                          nextLangs.map((c) => aiTranslate(original, c, isAdvancedReply))
                                        );
                                        setReplyText((current) => {
                                          const latestOriginal = extractOriginalText(current, isAdvancedReply);
                                          return buildReply(latestOriginal, translations, isAdvancedReply);
                                        });
                                      }
                                      if (!isActive) {
                                        toast.success(t("mail.translated_to", { lang: l.label }));
                                      }
                                    } finally {
                                      setIsTranslatingReply(false);
                                    }
                                  }}
                                >
                                  <FlagImage country={l.country} />
                                  <span className="ml-2 flex-1">{l.label}</span>
                                  {isActive && <Check className="size-3.5 text-primary" />}
                                </DropdownMenuItem>
                              );
                            })}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      {replyScheduledAt && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <CalendarClock className="h-3 w-3" />
                          {format(new Date(replyScheduledAt), dateTimePattern, { locale: dateFnsLocale })}
                          <button type="button" className="hover:text-destructive" onClick={() => setReplyScheduledAt("")}>
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      )}
                      <Popover open={replyScheduleOpen} onOpenChange={setReplyScheduleOpen}>
                        <PopoverTrigger asChild>
                          <Button type="button" variant="outline" size="sm">
                            <CalendarClock className="h-3.5 w-3.5" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent align="end" className="w-auto p-3">
                          <div className="text-sm font-medium mb-2">{t("mail.schedule_send", "Schedule send")}</div>
                          {(() => {
                            const scheduledDate = replyScheduledAt ? new Date(replyScheduledAt) : null;
                            const pad2 = (n: number) => n.toString().padStart(2, "0");
                            const scheduledTimeStr = scheduledDate
                              ? `${pad2(scheduledDate.getHours())}:${pad2(scheduledDate.getMinutes())}`
                              : "09:00";
                            const startOfToday = new Date(new Date().setHours(0, 0, 0, 0));
                            const onPickDate = (d: Date | undefined) => {
                              if (!d) return;
                              const base = scheduledDate ?? new Date();
                              const next = new Date(d);
                              next.setHours(base.getHours(), base.getMinutes(), 0, 0);
                              setReplyScheduledAt(next.toISOString());
                            };
                            const onPickTime = (hhmm: string) => {
                              const [h, m] = hhmm.split(":").map(Number);
                              const next = scheduledDate ? new Date(scheduledDate) : new Date();
                              next.setHours(h, m, 0, 0);
                              setReplyScheduledAt(next.toISOString());
                            };
                            return (
                              <div className="flex flex-col gap-3">
                                <Calendar
                                  mode="single"
                                  selected={scheduledDate ?? undefined}
                                  onSelect={onPickDate}
                                  locale={dateFnsLocale}
                                  disabled={(d) => d < startOfToday}
                                  className="rounded-md border capitalize"
                                  weekdayClassName="w-6 text-center"
                                  formatters={{
                                    formatCaption: (date) => {
                                      const s = format(date, "LLLL yyyy", { locale: dateFnsLocale });
                                      return s.charAt(0).toUpperCase() + s.slice(1);
                                    },
                                  }}
                                />
                                <div className="space-y-1.5">
                                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                                    {t("mail.time_range", "Horaire")}
                                  </p>
                                  <PreferenceTimePicker
                                    value={scheduledTimeStr}
                                    onChange={onPickTime}
                                    minuteStep={1}
                                  />
                                </div>
                              </div>
                            );
                          })()}
                          <div className="flex justify-end gap-2 mt-2">
                            <Button type="button" variant="ghost" size="sm" onClick={() => { setReplyScheduledAt(""); setReplyScheduleOpen(false); }}>
                              {t("mail.cancel", "Cancel")}
                            </Button>
                            <Button type="button" size="sm" disabled={!replyScheduledAt} onClick={() => setReplyScheduleOpen(false)}>
                              {t("mail.confirm", "Confirm")}
                            </Button>
                          </div>
                        </PopoverContent>
                      </Popover>
                      <Button
                        onClick={(e) => {
                          e.preventDefault();
                          if (mail && replyText.trim()) {
                            const replyBody = replyText.trim();
                            sendReply(mail, replyBody, replyCc, replyBcc, replyLabels, userId, tenantId, replyScheduledAt || undefined);
                            const senderEmail = accounts.find((a) => a.email === (selectedAccount !== "all" ? selectedAccount : undefined))?.email || accounts[0]?.email || "";
                            setSentReplies((prev) => [...prev, {
                              id: `reply-${Date.now()}`,
                              name: senderEmail.split("@")[0],
                              email: senderEmail,
                              subject: `Re: ${mail.subject.replace(/^Re:\s*/i, "")}`,
                              text: replyBody,
                              date: new Date().toISOString(),
                              read: true,
                              labels: replyLabels,
                              folder: "sent",
                              account: senderEmail,
                              cc: replyCc.length > 0 ? replyCc : undefined,
                              bcc: replyBcc.length > 0 ? replyBcc : undefined,
                            }]);
                            setReplyText("");
                            setReplyCc([]);
                            setReplyBcc([]);
                            setReplyLabels([]);
                            setShowReplyCc(false);
                            setShowReplyBcc(false);
                            setReplyScheduledAt("");
                          }
                        }}
                        size="sm">
                        {replyScheduledAt ? t("mail.schedule_send", "Schedule send") : t("mail.send")}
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
