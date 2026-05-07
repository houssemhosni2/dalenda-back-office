"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { CalendarClock, Check, ChevronDown, ChevronUp, Globe, Loader2, Mic, PenLine, Send, Sparkles, Tag, Type, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditorDemo } from "@/components/ui/custom/tiptap/rich-text-editor";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { allLanguages } from "@/hooks/use-preferred-language";
import { usePreferences } from "@/hooks/use-preferences";
import { timePattern } from "@/lib/time-format";
import { PreferenceTimePicker } from "@/components/preference-time-picker";
import { Mail } from "../data";
import { useMailStore } from "../use-mail";
import { EmailChipsInput } from "./email-chips-input";
import { useVoiceToText } from "../use-voice-to-text";
import { useTranslation } from "react-i18next";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type MailDialogMode = "forward" | "compose";
type ToneId = number;
type DraftType = "introduction" | "suivi" | "demande" | "invitation";


const FORMAL_TONE_IDS = new Set([1, 3, 6, 8]);

const DRAFT_TYPE_KEYS: { value: DraftType; labelKey: string; emoji: string }[] = [
  { value: "introduction", labelKey: "mail.introduction", emoji: "👋" },
  { value: "suivi", labelKey: "mail.follow_up", emoji: "🔄" },
  { value: "demande", labelKey: "mail.request", emoji: "📋" },
  { value: "invitation", labelKey: "mail.invitation", emoji: "📅" }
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

function buildReply(original: string, translations: string[], asHtml: boolean): string {
  const valid = translations.filter((t) => t);
  if (valid.length === 0) return original;
  if (asHtml) return original + valid.join("");
  return `${original}\n${valid.join("\n")}`;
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

  const translateLine = async (line: string): Promise<string> => {
    if (!line.trim()) return line;
    try {
      const payload = {
        text: line,
        target_languages: [targetLang],
        model_preference: "openai/gpt-oss-20b",
      };
      const r = await fetch(`${RAG_API}/emails/ai/translate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await r.json();
      const data = json?.data;
      const translated = data?.translations?.[targetLang] ?? data?.translated_text ?? data?.translation ?? line;
      return typeof translated === "string" ? translated : line;
    } catch {
      return line;
    }
  };

  try {
    // Translate each line individually so original line breaks are preserved.
    const lines = sourceText.split("\n");
    const translatedLines = await Promise.all(lines.map(translateLine));
    return wrap(translatedLines.join("\n"));
  } catch (err) {
    console.error("[forward aiTranslate] error:", err);
    return wrap(sourceText);
  }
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

function extractOriginalText(text: string, isHtml = false): string {
  if (isHtml) {
    const match = text.match(/<p[^>]*>\s*──\s/i);
    if (!match || match.index === undefined) return text;
    // Strip only trailing newlines, keep trailing spaces so the user's caret
    // (e.g. just after "Hello ") doesn't jump into the translation block.
    return text.substring(0, match.index).replace(/\n+$/, "");
  }
  const lines = text.split("\n");
  const originalLines: string[] = [];
  for (const line of lines) {
    if (/^──\s.+\s─+$/.test(line.trim()) || /^\[.+\]\s/.test(line)) break;
    originalLines.push(line);
  }
  // Preserve trailing spaces — the translation insert + cursor restore would
  // otherwise land the caret on the translation's first line.
  return originalLines.join("\n").replace(/\n+$/, "");
}

function generateComposeDraft(type: DraftType, toneId: ToneId): { subject: string; body: string } {
  const firstName = USER_NAME.split(" ")[0];
  const isFormal = FORMAL_TONE_IDS.has(toneId);
  const sign = isFormal ? USER_NAME : firstName;

  const templates: Record<DraftType, { formal: { subject: string; body: string }; casual: { subject: string; body: string } }> = {
    introduction: {
      formal: { subject: "Prise de contact", body: `Bonjour,\n\nJe me présente : ${USER_NAME}. Je souhaite entrer en contact avec vous pour explorer les possibilités de collaboration.\n\nJe reste disponible pour en discuter.\n\nCordialement,\n${sign}` },
      casual: { subject: "Salut ! Je me présente", body: `Salut,\n\nJe voulais me présenter : je suis ${firstName} ! J'aimerais qu'on fasse connaissance et voir ce qu'on peut faire ensemble.\n\nÀ bientôt !\n${sign}` },
    },
    suivi: {
      formal: { subject: "Point de suivi", body: `Bonjour,\n\nJe reviens vers vous pour faire un point sur notre dernière discussion.\n\nAvez-vous eu l'occasion d'avancer sur le sujet ?\n\nCordialement,\n${sign}` },
      casual: { subject: "Check-in rapide", body: `Hey,\n\nJuste un petit coucou pour voir où t'en es. Des nouvelles de ton côté ?\n\nÀ plus !\n${sign}` },
    },
    demande: {
      formal: { subject: "Demande d'information", body: `Bonjour,\n\nJe me permets de vous contacter car j'aurais besoin de votre aide sur [précisez votre demande].\n\nMerci d'avance pour votre retour.\n\nCordialement,\n${sign}` },
      casual: { subject: "Petite demande", body: `Salut,\n\nJ'aurais besoin d'un coup de main pour [précisez votre demande]. Tu peux m'aider ?\n\nMerci d'avance !\n${sign}` },
    },
    invitation: {
      formal: { subject: "Invitation à une réunion", body: `Bonjour,\n\nJe vous invite à une réunion pour discuter de [sujet]. Nous nous réunirons le [date] à [heure].\n\nMerci de confirmer votre disponibilité.\n\nCordialement,\n${sign}` },
      casual: { subject: "On se retrouve ?", body: `Salut,\n\nJe voulais t'inviter à une petite réunion pour parler de [sujet]. Le [date] à [heure], ça te va ?\n\nDis-moi !\n${sign}` },
    },
  };

  return isFormal ? templates[type].formal : templates[type].casual;
}

interface MailDialogProps {
  mail?: Mail | null;
  mode: MailDialogMode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draftId?: string;
  initialTo?: string;
  initialSubject?: string;
  initialBody?: string;
  initialCc?: string[];
  initialBcc?: string[];
  skipDraftOnClose?: boolean;
}

export function MailDialog({ mail, mode, open, onOpenChange, draftId, initialTo, initialSubject, initialBody, initialCc, initialBcc, skipDraftOnClose }: MailDialogProps) {
  const { dateFnsDatePattern, timeFormat } = usePreferences();
  const [to, setTo] = useState("");
  const [cc, setCc] = useState<string[]>([]);
  const [bcc, setBcc] = useState<string[]>([]);
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [scheduledAt, setScheduledAt] = useState<string>("");
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [aiExpanded, setAiExpanded] = useState(false);
  const [tone, setTone] = useState<ToneId | null>(null);
  const [activeDraftType, setActiveDraftType] = useState<number | string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translateLangs, setTranslateLangs] = useState<string[]>([]);
  const [isRephrasing, setIsRephrasing] = useState(false);
  const [isAdvanced, setIsAdvanced] = useState(false);
  const retranslateTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastOriginalBodyRef = useRef("");
  const pendingCursorRef = useRef<{ start: number; end: number } | null>(null);
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [fromAccount, setFromAccount] = useState("");
  const { t, i18n } = useTranslation();
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);
  const { composeMail, forwardMail, saveDraft, deleteDraft, mailLabels, toggleMailLabelOnMail, accounts, selectedAccount, emailTones, fetchEmailTones, loadingTones, emailTypes, fetchEmailTypes, labelColors } = useMailStore();
  const sentRef = useRef(false);

  const isCompose = mode === "compose";

  useEffect(() => {
    if (userId && tenantId) fetchEmailTones(userId, tenantId, i18n.language);
    fetchEmailTypes(i18n.language);
  }, [userId, tenantId, i18n.language]);

  const toneList = emailTones;
  const selectedTone = toneList.find((tk) => tk.id === tone) ?? toneList[0];
  const selectedApiToneId: number = selectedTone?.tone_id ?? 1;
  const typeList = emailTypes.length > 0
    ? emailTypes.map((et) => ({ value: et.id, label: et.label, emoji: et.icon }))
    : DRAFT_TYPE_KEYS.map((dt) => ({ value: dt.value, label: t(dt.labelKey), emoji: dt.emoji }));

  useEffect(() => {
    if (open) {
      setAiExpanded(false);
      setActiveDraftType(null);
      setSelectedLabels([]);
      setFromAccount(selectedAccount !== "all" ? selectedAccount : (accounts[0]?.email ?? ""));
      if (draftId) {
        setTo(initialTo || "");
        setSubject(initialSubject || "");
        setBody(initialBody || "");
        setCc(initialCc || []);
        setBcc(initialBcc || []);
        setShowCc((initialCc || []).length > 0);
        setShowBcc((initialBcc || []).length > 0);
      } else if (isCompose) {
        setTo(initialTo || "");
        setCc(initialCc || []);
        setBcc(initialBcc || []);
        setShowCc((initialCc || []).length > 0);
        setShowBcc((initialBcc || []).length > 0);
        setSubject(initialSubject || "");
        setBody(initialBody || "");
      } else if (mail) {
        setTo("");
        setCc([]);
        setBcc([]);
        setShowCc(false);
        setShowBcc(false);
        setSubject(`Fwd: ${mail.subject.replace(/^Fwd:\s*/i, "")}`);
        setBody(
          `---------- Forwarded message ----------\nFrom: ${mail.name} <${mail.email}>\nDate: ${format(new Date(mail.date), "PPpp")}\nSubject: ${mail.subject}\n\n${mail.text}`
        );
      }
    }
  }, [open, mail, isCompose, draftId, initialTo, initialSubject, initialBody, initialCc, initialBcc]);

  // Auto-retranslate when user edits original text while translations are active
  useEffect(() => {
    if (translateLangs.length === 0 || isTranslating) return;
    const original = extractOriginalText(body, isAdvanced);
    const originalPlain = isAdvanced ? htmlToPlainText(original) : original;
    // Collapse runs of spaces/tabs (but keep line breaks) so adding a single
    // space inside the original doesn't trigger a retranslate / re-render.
    const normalize = (s: string) => s.split("\n").map((l) => l.replace(/[ \t]+/g, " ").trimEnd()).join("\n");
    if (!originalPlain.trim() || normalize(original) === normalize(lastOriginalBodyRef.current)) return;

    if (retranslateTimerRef.current) clearTimeout(retranslateTimerRef.current);
    retranslateTimerRef.current = setTimeout(async () => {
      const currentOriginal = extractOriginalText(body, isAdvanced);
      if (normalize(currentOriginal) === normalize(lastOriginalBodyRef.current)) return;
      lastOriginalBodyRef.current = currentOriginal;
      setIsTranslating(true);
      try {
        const translations = await Promise.all(
          translateLangs.map((code) => aiTranslate(currentOriginal, code, isAdvanced))
        );
        // Capture textarea cursor only in plain mode — rich editor manages its own cursor.
        if (!isAdvanced && bodyRef.current) {
          pendingCursorRef.current = {
            start: bodyRef.current.selectionStart ?? 0,
            end: bodyRef.current.selectionEnd ?? 0,
          };
        }
        // Functional setState so any edits typed during the await aren't wiped out —
        // re-extract the latest original from current state and only swap the translation block.
        setBody((current) => {
          const latestOriginal = extractOriginalText(current, isAdvanced);
          return buildReply(latestOriginal, translations, isAdvanced);
        });
      } finally {
        setIsTranslating(false);
      }
    }, 800);

    return () => {
      if (retranslateTimerRef.current) clearTimeout(retranslateTimerRef.current);
    };
  }, [body, translateLangs, isAdvanced]);

  // Restore cursor position after a programmatic body update (e.g. translation finish).
  useLayoutEffect(() => {
    const pending = pendingCursorRef.current;
    if (!pending || !bodyRef.current) return;
    pendingCursorRef.current = null;
    const ta = bodyRef.current;
    const len = ta.value.length;
    const start = Math.min(pending.start, len);
    const end = Math.min(pending.end, len);
    ta.setSelectionRange(start, end);
  }, [body]);

  const [aiComposeLoading, setAiComposeLoading] = useState(false);
  const [previousSuggestion, setPreviousSuggestion] = useState<string | null>(null);
  const [aiFeedback, setAiFeedback] = useState("");

  const draftTypeToEmailTypeId: Record<DraftType, number> = {
    introduction: 1,
    suivi: 2,
    demande: 3,
    invitation: 4,
  };

  const aiCompose = useCallback(
    async (typeId: number | string, toneId: ToneId, feedbackText?: string) => {
      const account = accounts.find((a) => a.email === (selectedAccount !== "all" ? selectedAccount : accounts[0]?.email));

      // Resolve the email_type_id: if it's already a number use it, otherwise map from legacy DraftType string
      const emailTypeId = typeof typeId === "number"
        ? typeId
        : (draftTypeToEmailTypeId[typeId as DraftType] ?? 1);

      if (!account || !userId || !tenantId) {
        // Fallback to local template for legacy string types
        if (typeof typeId === "string" && typeId in draftTypeToEmailTypeId) {
          const draft = generateComposeDraft(typeId as DraftType, toneId);
          setSubject(draft.subject);
          setBody(draft.body);
        }
        setPreviousSuggestion(null);
        return;
      }

      setAiComposeLoading(true);
      try {
        const RAG_API = "/api/brain";
        const payload: Record<string, unknown> = {
          account_id: account.accountId,
          user_id: userId,
          tenant_id: tenantId,
          prompt: body.trim() || subject.trim() || "",
          tone_id: toneId,
          email_type_id: emailTypeId,
          to: to.trim() ? [to.trim()] : [],
          recipient_name: to.trim() || "",
          language: i18n.language,
          model_preference: "openai/gpt-oss-20b",
        };
        // Feedback/refinement loop
        if (feedbackText && previousSuggestion) {
          payload.previous_suggestion = previousSuggestion;
          payload.feedback = feedbackText;
        }
        const res = await fetch(`${RAG_API}/emails/ai/compose`, {
          method: "POST",
          headers: { "Content-Type": "application/json", accept: "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        const data = json?.data;
        if (data) {
          if (data.subject) setSubject(data.subject);
          const htmlBody = data.body_html || data.body || "";
          if (htmlBody) {
            setPreviousSuggestion(htmlBody);
            setAiFeedback("");
            const tmp = document.createElement("div");
            tmp.innerHTML = htmlBody;
            setBody(tmp.textContent || tmp.innerText || htmlBody);
          }
        }
      } catch {
        if (typeof typeId === "string" && typeId in draftTypeToEmailTypeId) {
          const draft = generateComposeDraft(typeId as DraftType, toneId);
          setSubject(draft.subject);
          setBody(draft.body);
        }
        setPreviousSuggestion(null);
      } finally {
        setAiComposeLoading(false);
        bodyRef.current?.focus();
      }
    },
    [accounts, selectedAccount, userId, tenantId, to, subject, body, i18n.language, previousSuggestion]
  );

  const handleApplyDraft = useCallback(
    (typeId: number | string) => {
      setActiveDraftType(typeId);
      aiCompose(typeId, selectedApiToneId);
    },
    [selectedApiToneId, aiCompose]
  );

  const handleToneChange = useCallback(
    (newToneId: number | string) => {
      setTone(newToneId as number);
      const apiToneId = toneList.find((t) => t.id === newToneId)?.tone_id ?? 1;
      if (activeDraftType != null) {
        aiCompose(activeDraftType, apiToneId);
      }
    },
    [activeDraftType, aiCompose]
  );

  const handleClearDraft = useCallback(() => {
    setSubject("");
    setBody("");
    setActiveDraftType(null);
    setPreviousSuggestion(null);
    setAiFeedback("");
  }, []);

  const handleToggleTranslation = useCallback(async (targetLang: string) => {
    console.log("[forward-dialog translate] body:", body, "isTranslating:", isTranslating, "targetLang:", targetLang);
    if (!body.trim() || isTranslating) return;
    const isActive = translateLangs.includes(targetLang);
    const nextLangs = isActive
      ? translateLangs.filter((c) => c !== targetLang)
      : [...translateLangs, targetLang];
    setTranslateLangs(nextLangs);
    setIsTranslating(true);
    try {
      const original = extractOriginalText(body, isAdvanced);
      if (nextLangs.length === 0) {
        setBody(original);
      } else {
        const bodyTranslations = await Promise.all(
          nextLangs.map((c) => aiTranslate(original, c, isAdvanced))
        );
        setBody((current) => {
          const latestOriginal = extractOriginalText(current, isAdvanced);
          return buildReply(latestOriginal, bodyTranslations, isAdvanced);
        });
      }
      if (!isActive) {
        const lang = allLanguages.find((l) => l.code === targetLang);
        toast.success(t("mail.translated_to", { lang: lang?.label ?? targetLang }));
      }
    } finally {
      setIsTranslating(false);
    }
  }, [body, subject, isTranslating, translateLangs, isAdvanced, t]);

  const handleVoiceResult = useCallback((transcript: string) => {
    setBody((prev) => {
      if (isAdvanced) return prev + plainTextToHtml(transcript);
      const sep = prev ? " " : "";
      return prev + sep + transcript;
    });
    bodyRef.current?.focus();
  }, [isAdvanced]);

  const { isListening, isSupported, interim, start: startVoice, stop: stopVoice } = useVoiceToText({
    onResult: handleVoiceResult
  });

  const toggleVoice = useCallback(() => {
    if (isListening) stopVoice();
    else startVoice();
  }, [isListening, startVoice, stopVoice]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!to.trim()) {
      toast.error(t("mail.enter_recipient"));
      return;
    }
    if (isCompose && !subject.trim()) {
      toast.error(t("mail.enter_subject"));
      return;
    }
    sentRef.current = true;
    if (draftId) deleteDraft(draftId);
    const schedule = scheduledAt || undefined;
    if (isCompose) {
      composeMail(to.trim(), subject.trim(), body.trim(), cc, bcc, fromAccount || undefined, userId, tenantId, schedule);
    } else if (mail) {
      forwardMail(mail, to.trim(), body.trim(), subject.trim(), cc, bcc, userId, tenantId, schedule);
    }
    // Apply selected labels to the newly created sent mail (first mail in the list)
    if (selectedLabels.length > 0) {
      setTimeout(() => {
        const latestMails = useMailStore.getState().mails;
        const sentMail = latestMails.find((m) => m.folder === "sent" && m.email === to.trim());
        if (sentMail) {
          selectedLabels.forEach((label) => {
            if (!sentMail.labels.includes(label)) {
              toggleMailLabelOnMail(sentMail.id, label, userId, tenantId);
            }
          });
        }
      }, 0);
    }
    onOpenChange(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !sentRef.current && !skipDraftOnClose) {
      const hasContent = to.trim() || subject.trim() || body.trim();
      if (hasContent && !draftId) {
        saveDraft(to.trim(), subject.trim(), body.trim(), cc, bcc);
      }
    }
    sentRef.current = false;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={`min-w-0 ${isCompose ? "sm:max-w-[600px]" : "sm:max-w-[525px]"}`}>
        <DialogHeader>
          <DialogTitle>
            {isCompose ? t("mail.new_mail") : t("mail.forward_prefix", { subject: mail?.subject })}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSend} className="grid gap-4 min-w-0">
          {/* From account selector */}
          {accounts.length > 1 && (
            <div className="grid gap-2">
              <Label>{t("mail.from", "De")}</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full justify-between text-sm font-normal h-9">
                    <span className="truncate">{fromAccount || t("mail.select_account", "Sélectionner un compte")}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width]">
                  {accounts.map((acc) => (
                    <DropdownMenuItem
                      key={acc.email}
                      onClick={() => setFromAccount(acc.email)}
                      className="flex items-center gap-2"
                    >
                      {fromAccount === acc.email && <Check className="h-3.5 w-3.5 text-primary" />}
                      <div className={fromAccount === acc.email ? "" : "pl-5"}>
                        <p className="text-sm">{acc.label}</p>
                        <p className="text-xs text-muted-foreground">{acc.email}</p>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="mail-dialog-to">{t("mail.to")}</Label>
              <div className="flex items-center gap-2">
                {!showCc && (
                  <button
                    type="button"
                    className="text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => setShowCc(true)}>
                    {t("mail.add_cc")}
                  </button>
                )}
                {!showBcc && (
                  <button
                    type="button"
                    className="text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => setShowBcc(true)}>
                    {t("mail.add_bcc")}
                  </button>
                )}
              </div>
            </div>
            <Input
              id="mail-dialog-to"
              type="email"
              placeholder={t("mail.recipient_placeholder")}
              value={to}
              onChange={(e) => setTo(e.target.value)}
              autoFocus
            />
          </div>
          {showCc && (
            <div className="grid gap-2">
              <Label>{t("mail.cc_label")}</Label>
              <EmailChipsInput
                emails={cc}
                onChange={setCc}
                placeholder="email1@example.com, email2@example.com"
              />
            </div>
          )}
          {showBcc && (
            <div className="grid gap-2">
              <Label>Bcc</Label>
              <EmailChipsInput
                emails={bcc}
                onChange={setBcc}
                placeholder="email1@example.com, email2@example.com"
              />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="mail-dialog-subject">{t("mail.subject")}</Label>
            <Input
              id="mail-dialog-subject"
              placeholder={t("mail.subject")}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          {/* AI Assistant — compose mode only */}
          {isCompose && (
            <div className="rounded-lg border bg-muted/30 px-3 py-2 flex flex-col gap-2">
              <button
                type="button"
                className="flex items-center gap-1.5 text-sm font-medium w-full"
                onClick={() => setAiExpanded((prev) => !prev)}>
                <Sparkles className="h-4 w-4" />
                {t("mail.ai_compose")}
                {aiExpanded ? (
                  <ChevronUp className="ml-auto h-4 w-4" />
                ) : (
                  <ChevronDown className="ml-auto h-4 w-4" />
                )}
              </button>

              {aiExpanded && (
                <>
                  {/* Template type buttons */}
                  <div className="flex flex-wrap gap-1.5">
                    {typeList.map((dt) => (
                      <Button
                        key={dt.value}
                        type="button"
                        variant={activeDraftType === dt.value ? "default" : "outline"}
                        size="sm"
                        className="h-7 text-xs"
                        disabled={aiComposeLoading}
                        onClick={() => handleApplyDraft(dt.value)}>
                        {aiComposeLoading && activeDraftType === dt.value ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : null}
                        {dt.emoji} {dt.label}
                      </Button>
                    ))}
                  </div>

                  {/* Tone selector */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-muted-foreground text-xs">{t("mail.tone")} :</span>
                    {loadingTones ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : toneList.map((tk) => (
                      <Button
                        key={tk.id}
                        type="button"
                        variant={tone === tk.id ? "default" : "outline"}
                        size="sm"
                        className="h-7 rounded-full px-2.5 text-xs"
                        onClick={() => handleToneChange(tk.id)}>
                        {tk.emoji} {tk.label}
                      </Button>
                    ))}
                  </div>

                  {activeDraftType != null && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1 text-xs">
                        <Sparkles className="h-3 w-3" />
                        <span className="text-muted-foreground">
                          {`${t("mail.ai_draft")} · ${typeList.find((d) => d.value === activeDraftType)?.label ?? ""} · ${t("mail.customize_below")}`}
                        </span>
                        <button
                          type="button"
                          className="text-muted-foreground hover:text-foreground ml-auto text-xs underline"
                          onClick={handleClearDraft}>
                          {t("mail.clear")}
                        </button>
                      </div>
                      {previousSuggestion && (
                        <div className="flex items-center gap-2">
                          <Input
                            value={aiFeedback}
                            onChange={(e) => setAiFeedback(e.target.value)}
                            placeholder={t("mail.ai_feedback_placeholder", "Modifier la suggestion...")}
                            className="h-7 text-xs flex-1"
                            disabled={aiComposeLoading}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && aiFeedback.trim() && activeDraftType != null) {
                                e.preventDefault();
                                aiCompose(activeDraftType, selectedApiToneId, aiFeedback.trim());
                              }
                            }}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 shrink-0 text-xs"
                            disabled={!aiFeedback.trim() || aiComposeLoading}
                            onClick={() => {
                              if (activeDraftType != null) aiCompose(activeDraftType, selectedApiToneId, aiFeedback.trim());
                            }}>
                            {aiComposeLoading ? (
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
          )}

          <div className="grid gap-2 min-w-0">
            <Label htmlFor="mail-dialog-body">{t("mail.message")}</Label>
            <div className="relative min-w-0 max-w-full">
              {isAdvanced ? (
                <RichTextEditorDemo
                  value={body}
                  onChange={(v) => {
                    if (!isListening) setBody(typeof v === "string" ? v : "");
                  }}
                  output="html"
                  placeholder={isCompose ? t("mail.write_message") : undefined}
                  className="w-full max-w-full min-w-0 rounded-md max-h-[320px] overflow-hidden overflow-y-auto pb-0"
                  editorContentClassName="p-4 pt-12 pb-12 min-h-[120px] max-w-full min-w-0 break-words"
                />
              ) : (
                <Textarea
                  ref={bodyRef}
                  id="mail-dialog-body"
                  className={`pr-24 max-w-full min-w-0 ${isCompose ? "min-h-[180px]" : "min-h-[200px]"}`}
                  placeholder={isCompose ? t("mail.write_message") : undefined}
                  value={body + (interim ? (body ? " " : "") + interim : "")}
                  onChange={(e) => {
                    if (!isListening) setBody(e.target.value);
                  }}
                />
              )}
              <div className="absolute right-2 bottom-2 z-30 flex items-center gap-1">
                {isCompose && isSupported && (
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
                      variant={isAdvanced ? "secondary" : "ghost"}
                      size="icon"
                      className="h-8 w-8 bg-background/80 backdrop-blur-sm hover:bg-background"
                      onClick={() => {
                        setIsAdvanced((v) => {
                          const next = !v;
                          setBody((curr) => {
                            if (!curr) return curr;
                            // v = current mode (true = HTML). Extract the original in current mode,
                            // convert to destination mode. Translation block is dropped here; the
                            // auto-retranslate effect rebuilds it in the new format.
                            const original = extractOriginalText(curr, v);
                            if (!original) return "";
                            return next ? plainTextToHtml(original) : htmlToPlainText(original);
                          });
                          // Force the auto-retranslate effect to re-run after mode change.
                          lastOriginalBodyRef.current = "";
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
          </div>

          {/* Label picker */}
          {mailLabels.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-muted-foreground" />
              {mailLabels.map((ml) => {
                const active = selectedLabels.includes(ml.id);
                const hexColor = labelColors[ml.title] || (ml.color.startsWith("#") ? ml.color : undefined);
                return (
                  <button
                    key={ml.id}
                    type="button"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                      active
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/30"
                    }`}
                    style={active && hexColor ? { borderColor: `${hexColor}66`, backgroundColor: `${hexColor}1A`, color: hexColor } : undefined}
                    onClick={() =>
                      setSelectedLabels((prev) =>
                        prev.includes(ml.id) ? prev.filter((l) => l !== ml.id) : [...prev, ml.id]
                      )
                    }
                  >
                    <span className="h-2 w-2 rounded-full shrink-0" style={hexColor ? { backgroundColor: hexColor } : undefined} />
                    {ml.title}
                    {active && <Check className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            {translateLangs.map((code) => {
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
                      const next = translateLangs.filter((c) => c !== code);
                      setTranslateLangs(next);
                      setIsTranslating(true);
                      try {
                        const original = extractOriginalText(body, isAdvanced);
                        if (next.length === 0) {
                          setBody(original);
                        } else {
                          const bodyT = await Promise.all(next.map((c) => aiTranslate(original, c, isAdvanced)));
                          setBody((current) => {
                            const latestOriginal = extractOriginalText(current, isAdvanced);
                            return buildReply(latestOriginal, bodyT, isAdvanced);
                          });
                        }
                      } finally {
                        setIsTranslating(false);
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
                <Button type="button" variant="outline" size="sm" disabled={!body.trim() || isRephrasing}>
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
                      if (!body.trim() || isRephrasing) return;
                      setTone(tk.id as number);
                      setIsRephrasing(true);
                      try {
                        const original = extractOriginalText(body, isAdvanced);
                        const rephrasedRaw = await aiRephrase(original, tk.tone_id, userId, tenantId);
                        // aiRephrase returns plain text. In advanced mode, wrap as HTML so
                        // the original portion keeps a paragraph structure.
                        const rephrased = isAdvanced ? plainTextToHtml(rephrasedRaw) : rephrasedRaw;
                        lastOriginalBodyRef.current = rephrased;
                        if (translateLangs.length > 0) {
                          const translations = await Promise.all(
                            translateLangs.map((c) => aiTranslate(rephrased, c, isAdvanced))
                          );
                          setBody(buildReply(rephrased, translations, isAdvanced));
                        } else {
                          setBody(rephrased);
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
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" size="sm" disabled={!body.trim() || isTranslating}>
                  {isTranslating ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Globe className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  {t("mail.translate")}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 max-h-64 overflow-y-auto">
                {allLanguages.map((l) => {
                  const isActive = translateLangs.includes(l.code);
                  return (
                    <DropdownMenuItem key={l.code} onClick={() => handleToggleTranslation(l.code)}>
                      <FlagImage country={l.country} />
                      <span className="ml-2 flex-1">{l.label}</span>
                      {isActive && <Check className="size-3.5 text-primary" />}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="flex items-center gap-1">
              {scheduledAt && (
                <span className="text-xs text-muted-foreground mr-1">
                  <CalendarClock className="inline h-3 w-3 mr-0.5" />
                  {format(new Date(scheduledAt), `${dateFnsDatePattern} ${timePattern(timeFormat)}`)}
                  <button type="button" className="ml-1 hover:text-destructive" onClick={() => setScheduledAt("")}>
                    <X className="inline h-3 w-3" />
                  </button>
                </span>
              )}
              <Popover open={scheduleOpen} onOpenChange={setScheduleOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="icon">
                    <CalendarClock className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-64 p-3 space-y-2">
                  <div className="text-sm font-medium">{t("mail.schedule_send", "Schedule send")}</div>
                  <input
                    type="date"
                    className="w-full rounded-md border px-3 py-2 text-sm"
                    min={new Date().toISOString().slice(0, 10)}
                    value={scheduledAt ? new Date(scheduledAt).toISOString().slice(0, 10) : ""}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      const time = scheduledAt
                        ? `${String(new Date(scheduledAt).getHours()).padStart(2, "0")}:${String(new Date(scheduledAt).getMinutes()).padStart(2, "0")}`
                        : "08:00";
                      setScheduledAt(new Date(`${e.target.value}T${time}`).toISOString());
                    }}
                  />
                  <PreferenceTimePicker
                    value={
                      scheduledAt
                        ? `${String(new Date(scheduledAt).getHours()).padStart(2, "0")}:${String(new Date(scheduledAt).getMinutes()).padStart(2, "0")}`
                        : "08:00"
                    }
                    onChange={(t) => {
                      const dateStr = scheduledAt
                        ? new Date(scheduledAt).toISOString().slice(0, 10)
                        : new Date().toISOString().slice(0, 10);
                      setScheduledAt(new Date(`${dateStr}T${t}`).toISOString());
                    }}
                  />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" size="sm" onClick={() => { setScheduledAt(""); setScheduleOpen(false); }}>
                      {t("mail.cancel", "Cancel")}
                    </Button>
                    <Button type="button" size="sm" disabled={!scheduledAt} onClick={() => setScheduleOpen(false)}>
                      {t("mail.confirm", "Confirm")}
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
              <Button type="submit">
                <Send className="mr-2 h-4 w-4" />
                {scheduledAt
                  ? t("mail.schedule_send", "Schedule send")
                  : isCompose ? t("mail.send") : t("mail.forward")}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Keep backward-compatible export
export { MailDialog as ForwardDialog };
