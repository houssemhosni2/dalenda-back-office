"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { ChevronDown, ChevronUp, Globe, Loader2, Mic, Send, Sparkles } from "lucide-react";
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { allLanguages } from "@/hooks/use-preferred-language";
import { Mail } from "../data";
import { useMailStore } from "../use-mail";
import { EmailChipsInput } from "./email-chips-input";
import { useVoiceToText } from "../use-voice-to-text";
import { useTranslation } from "react-i18next";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type MailDialogMode = "forward" | "compose";
type Tone = "formal" | "pro" | "familiar" | "relaxed" | "fun";
type DraftType = "introduction" | "suivi" | "demande" | "invitation";

const TONE_KEYS: { value: Tone; labelKey: string; emoji: string }[] = [
  { value: "formal", labelKey: "mail.tone_formal", emoji: "🧑‍💼" },
  { value: "pro", labelKey: "mail.tone_pro", emoji: "💼" },
  { value: "familiar", labelKey: "mail.tone_familiar", emoji: "🍃" },
  { value: "relaxed", labelKey: "mail.tone_relaxed", emoji: "😎" },
  { value: "fun", labelKey: "mail.tone_fun", emoji: "🥳" }
];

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

async function mockTranslate(text: string, targetLang: string): Promise<string> {
  await new Promise((r) => setTimeout(r, 800 + Math.random() * 500));
  const lang = allLanguages.find((l) => l.code === targetLang);
  const prefix = lang ? `[${lang.label}]` : `[${targetLang}]`;
  return `${prefix} ${text}`;
}

function generateComposeDraft(type: DraftType, tone: Tone): { subject: string; body: string } {
  const firstName = USER_NAME.split(" ")[0];
  const sign = tone === "formal" ? USER_NAME : firstName;

  const templates: Record<DraftType, Record<Tone, { subject: string; body: string }>> = {
    introduction: {
      formal: {
        subject: "Prise de contact",
        body: `Madame, Monsieur,\n\nJe me permets de vous contacter afin de me présenter. Je suis ${USER_NAME} et je souhaite établir une relation professionnelle avec vous.\n\nN'hésitez pas à me contacter si vous souhaitez en savoir plus.\n\nVeuillez agréer mes salutations distinguées.\n${sign}`
      },
      pro: {
        subject: "Prise de contact",
        body: `Bonjour,\n\nJe me présente : ${USER_NAME}. Je souhaite entrer en contact avec vous pour explorer les possibilités de collaboration.\n\nJe reste disponible pour en discuter.\n\nCordialement,\n${sign}`
      },
      familiar: {
        subject: "Salut ! Je me présente",
        body: `Salut,\n\nJe voulais me présenter : je suis ${firstName} ! J'aimerais qu'on fasse connaissance et voir ce qu'on peut faire ensemble.\n\nÀ bientôt !\n${sign}`
      },
      relaxed: {
        subject: "Hello !",
        body: `Hey,\n\nJe voulais juste dire bonjour et me présenter — je suis ${firstName}. Si tu veux qu'on discute, n'hésite pas !\n\nÀ plus !\n${sign}`
      },
      fun: {
        subject: "Hello ! 👋",
        body: `Hey ! 🎉\n\nCoucou, moi c'est ${firstName} ! Super content(e) d'entrer en contact avec toi. On va sûrement faire de grandes choses ensemble ! 🚀\n\nÀ très vite !\n${sign}`
      }
    },
    suivi: {
      formal: {
        subject: "Suivi de notre échange",
        body: `Madame, Monsieur,\n\nJe me permets de revenir vers vous afin de faire suite à notre échange précédent.\n\nPourriez-vous m'indiquer où en est la situation ?\n\nDans l'attente de votre retour, veuillez agréer mes salutations distinguées.\n${sign}`
      },
      pro: {
        subject: "Point de suivi",
        body: `Bonjour,\n\nJe reviens vers vous pour faire un point sur notre dernière discussion.\n\nAvez-vous eu l'occasion d'avancer sur le sujet ?\n\nCordialement,\n${sign}`
      },
      familiar: {
        subject: "Suivi de notre échange",
        body: `Salut,\n\nJe voulais juste faire un petit suivi sur ce dont on avait parlé. Tu as eu l'occasion d'y jeter un œil ?\n\nÀ bientôt !\n${sign}`
      },
      relaxed: {
        subject: "Check-in rapide",
        body: `Hey,\n\nJuste un petit coucou pour voir où t'en es. Des nouvelles de ton côté ?\n\nÀ plus !\n${sign}`
      },
      fun: {
        subject: "Petit coucou ! 👀",
        body: `Hey ! 😄\n\nAlors, des nouvelles ? Je voulais juste vérifier que tout roule de ton côté ! Dis-moi tout ! 🎯\n\nÀ très vite !\n${sign}`
      }
    },
    demande: {
      formal: {
        subject: "Demande d'information",
        body: `Madame, Monsieur,\n\nJe me permets de vous contacter afin de solliciter votre aide concernant [précisez votre demande].\n\nJe vous remercie par avance de l'attention que vous porterez à ma demande.\n\nVeuillez agréer mes salutations distinguées.\n${sign}`
      },
      pro: {
        subject: "Demande d'information",
        body: `Bonjour,\n\nJe me permets de vous contacter car j'aurais besoin de votre aide sur [précisez votre demande].\n\nMerci d'avance pour votre retour.\n\nCordialement,\n${sign}`
      },
      familiar: {
        subject: "Petite demande",
        body: `Salut,\n\nJ'aurais besoin d'un coup de main pour [précisez votre demande]. Tu peux m'aider ?\n\nMerci d'avance !\n${sign}`
      },
      relaxed: {
        subject: "Petite demande",
        body: `Hey,\n\nJ'ai besoin d'un service — tu peux m'aider avec [précisez votre demande] ?\n\nMerci !\n${sign}`
      },
      fun: {
        subject: "SOS ! J'ai besoin de toi 🆘",
        body: `Hey ! 🙏\n\nJ'ai un grand service à te demander : [précisez votre demande]. Tu es mon(ma) héros(héroïne) !\n\nMille mercis d'avance ! 🌟\n${sign}`
      }
    },
    invitation: {
      formal: {
        subject: "Invitation à une réunion",
        body: `Madame, Monsieur,\n\nJ'ai le plaisir de vous inviter à une réunion afin de discuter de [sujet].\n\nCette réunion aura lieu le [date] à [heure].\n\nJe vous prie de bien vouloir confirmer votre présence.\n\nVeuillez agréer mes salutations distinguées.\n${sign}`
      },
      pro: {
        subject: "Invitation à une réunion",
        body: `Bonjour,\n\nJe vous invite à une réunion pour discuter de [sujet]. Nous nous réunirons le [date] à [heure].\n\nMerci de confirmer votre disponibilité.\n\nCordialement,\n${sign}`
      },
      familiar: {
        subject: "On se retrouve ?",
        body: `Salut,\n\nJe voulais t'inviter à une petite réunion pour parler de [sujet]. Le [date] à [heure], ça te va ?\n\nDis-moi !\n${sign}`
      },
      relaxed: {
        subject: "Réunion en vue",
        body: `Hey,\n\nSi t'es dispo, j'organise une réunion pour [sujet]. Le [date] à [heure], tu peux ?\n\nÀ plus !\n${sign}`
      },
      fun: {
        subject: "On se retrouve ! 🎉",
        body: `Hey ! 🥳\n\nOn organise une super réunion pour [sujet] ! Rendez-vous le [date] à [heure] — ça va être top !\n\nConfirme-moi ta présence ! 🙌\n${sign}`
      }
    }
  };

  return templates[type][tone];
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
}

export function MailDialog({ mail, mode, open, onOpenChange, draftId, initialTo, initialSubject, initialBody, initialCc, initialBcc }: MailDialogProps) {
  const [to, setTo] = useState("");
  const [cc, setCc] = useState<string[]>([]);
  const [bcc, setBcc] = useState<string[]>([]);
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [aiExpanded, setAiExpanded] = useState(false);
  const [tone, setTone] = useState<Tone>("relaxed");
  const [activeDraftType, setActiveDraftType] = useState<DraftType | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const { t } = useTranslation();
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const { composeMail, saveDraft, deleteDraft } = useMailStore();
  const sentRef = useRef(false);

  const isCompose = mode === "compose";

  useEffect(() => {
    if (open) {
      setAiExpanded(false);
      setActiveDraftType(null);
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

  const handleApplyDraft = useCallback(
    (type: DraftType) => {
      const draft = generateComposeDraft(type, tone);
      setSubject(draft.subject);
      setBody(draft.body);
      setActiveDraftType(type);
      bodyRef.current?.focus();
    },
    [tone]
  );

  const handleToneChange = useCallback(
    (newTone: Tone) => {
      setTone(newTone);
      if (activeDraftType) {
        const draft = generateComposeDraft(activeDraftType, newTone);
        setSubject(draft.subject);
        setBody(draft.body);
      }
    },
    [activeDraftType]
  );

  const handleClearDraft = useCallback(() => {
    setSubject("");
    setBody("");
    setActiveDraftType(null);
  }, []);

  const handleTranslate = useCallback(async (targetLang: string) => {
    if (!body.trim() || isTranslating) return;
    setIsTranslating(true);
    try {
      const translated = await mockTranslate(body, targetLang);
      setBody(translated);
      if (subject.trim()) {
        const translatedSubject = await mockTranslate(subject, targetLang);
        setSubject(translatedSubject);
      }
      const lang = allLanguages.find((l) => l.code === targetLang);
      toast.success(t("mail.translated_to", { lang: lang?.label ?? targetLang }));
    } finally {
      setIsTranslating(false);
    }
  }, [body, subject, isTranslating, t]);

  const handleVoiceResult = useCallback((transcript: string) => {
    setBody((prev) => prev + (prev ? " " : "") + transcript);
    bodyRef.current?.focus();
  }, []);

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
    composeMail(to.trim(), subject.trim(), body.trim(), cc, bcc);
    onOpenChange(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !sentRef.current) {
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
      <DialogContent className={isCompose ? "sm:max-w-[600px]" : "sm:max-w-[525px]"}>
        <DialogHeader>
          <DialogTitle>
            {isCompose ? t("mail.new_mail") : t("mail.forward_prefix", { subject: mail?.subject })}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSend} className="grid gap-4">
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
          {isCompose && (
            <div className="grid gap-2">
              <Label htmlFor="mail-dialog-subject">{t("mail.subject")}</Label>
              <Input
                id="mail-dialog-subject"
                placeholder={t("mail.subject")}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
          )}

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
                    {DRAFT_TYPE_KEYS.map((dt) => (
                      <Button
                        key={dt.value}
                        type="button"
                        variant={activeDraftType === dt.value ? "default" : "outline"}
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => handleApplyDraft(dt.value)}>
                        {dt.emoji} {t(dt.labelKey)}
                      </Button>
                    ))}
                  </div>

                  {/* Tone selector */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-muted-foreground text-xs">{t("mail.tone")} :</span>
                    {TONE_KEYS.map((tk) => (
                      <Button
                        key={tk.value}
                        type="button"
                        variant={tone === tk.value ? "default" : "outline"}
                        size="sm"
                        className="h-7 rounded-full px-2.5 text-xs"
                        onClick={() => handleToneChange(tk.value)}>
                        {tk.emoji} {t(tk.labelKey)}
                      </Button>
                    ))}
                  </div>

                  {activeDraftType && (
                    <div className="flex items-center gap-1 text-xs">
                      <Sparkles className="h-3 w-3" />
                      <span className="text-muted-foreground">
                        {`${t("mail.ai_draft")} · ${DRAFT_TYPE_KEYS.find((d) => d.value === activeDraftType)?.labelKey ? t(DRAFT_TYPE_KEYS.find((d) => d.value === activeDraftType)!.labelKey) : ""} · ${t("mail.customize_below")}`}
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
          )}

          <div className="grid gap-2">
            <Label htmlFor="mail-dialog-body">{t("mail.message")}</Label>
            <div className="relative">
              <Textarea
                ref={bodyRef}
                id="mail-dialog-body"
                className={`pr-10 ${isCompose ? "min-h-[180px]" : "min-h-[200px]"}`}
                placeholder={isCompose ? t("mail.write_message") : undefined}
                value={body + (interim ? (body ? " " : "") + interim : "")}
                onChange={(e) => {
                  if (!isListening) setBody(e.target.value);
                }}
              />
              {isCompose && isSupported && (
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

          <div className="flex items-center justify-end gap-2">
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
              <DropdownMenuContent align="end" className="w-44">
                {allLanguages.map((lang) => (
                  <DropdownMenuItem key={lang.code} onClick={() => handleTranslate(lang.code)}>
                    <FlagImage country={lang.country} />
                    <span className="ml-2">{lang.label}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button type="submit">
              <Send className="mr-2 h-4 w-4" />
              {isCompose ? t("mail.send") : t("mail.forward")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Keep backward-compatible export
export { MailDialog as ForwardDialog };
