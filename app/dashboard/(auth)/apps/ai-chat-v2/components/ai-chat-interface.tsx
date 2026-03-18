"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { LocaleLink as Link } from "@/components/locale-link";
import { useParams } from "next/navigation";
import {
  ArrowUpIcon,
  BrainIcon,
  Check,
  ChevronDown,
  DribbbleIcon,
  Ghost,
  GlobeIcon,
  MicIcon,
  Paperclip,
  ShieldOff,
  SquareIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  Timer,
  X
} from "lucide-react";
import { CodeIcon, CopyIcon } from "@radix-ui/react-icons";
import { motion } from "motion/react";
import i18n from "@/i18n";
import Lottie from "lottie-react";

import {
  Input,
  PromptInputAction,
  PromptInputActions,
  PromptInputTextarea
} from "@/components/ui/custom/prompt/input";
import { Button } from "@/components/ui/button";
import { Suggestion } from "@/components/ui/custom/prompt/suggestion";
import { ChatContainer } from "@/components/ui/custom/prompt/chat-container";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent
} from "@/components/ui/custom/prompt/message";
import { Markdown } from "@/components/ui/custom/prompt/markdown";
import { PromptLoader } from "@/components/ui/custom/prompt/loader";
import { PromptScrollButton } from "@/components/ui/custom/prompt/scroll-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { AIUpgradePricingModal } from "./ai-upgrade-modal";

import aiSphereAnimation from "../ai-sphere-animation.json";
import conversations from "../data.json";

import { AI_MODELS } from "../ai-models";
import { getLLMIcon } from "../llm-icons";
import { useAIChatV2Store, formatDurationLabel } from "../useAIChatV2Store";

// ─────────────────────────────────────────────────────────────────────────────
// Ephemeral Session Popover
// ─────────────────────────────────────────────────────────────────────────────

const DURATION_PRESETS_CHAT = [
  { label: "5 min", sec: 300 },
  { label: "15 min", sec: 900 },
  { label: "30 min", sec: 1800 },
  { label: "1 heure", sec: 3600 },
  { label: "2 heures", sec: 7200 },
];

function EphemeralSessionPopover({
  ephemeralDurationSec,
  currentDurationLabel,
  locked,
  onChangeDuration,
}: {
  ephemeralDurationSec: number;
  currentDurationLabel: string;
  locked: boolean;
  onChangeDuration: (sec: number) => void;
}) {
  const { t } = useTranslation();
  const isSession = ephemeralDurationSec === 0;

  const [customH, setCustomH] = useState(Math.floor(ephemeralDurationSec / 3600));
  const [customM, setCustomM] = useState(Math.floor((ephemeralDurationSec % 3600) / 60));
  const [showCustom, setShowCustom] = useState(false);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-1 rounded-full bg-fuchsia-100 dark:bg-fuchsia-900/30 px-3 py-1 text-[10px] font-semibold text-fuchsia-600 dark:text-fuchsia-400 transition-all hover:bg-fuchsia-200 dark:hover:bg-fuchsia-900/50 hover:shadow-sm cursor-pointer">
          <Timer className="h-2.5 w-2.5" />
          {isSession ? t("ai_chat.session") : currentDurationLabel}
          <ChevronDown className="h-2.5 w-2.5 ml-0.5 opacity-60" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="center"
        className="w-72 rounded-2xl border border-violet-200/50 dark:border-violet-800/30 p-0 shadow-xl"
      >
        {/* Header */}
        <div className="flex items-center gap-2.5 border-b border-violet-100 dark:border-violet-800/30 px-4 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-sm">
            <Timer className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold">{t("ai_chat.session_duration")}</p>
            <p className="text-[10px] text-muted-foreground">
              {isSession ? t("ai_chat.deleted_end_session") : t("ai_chat.auto_delete_after", { duration: currentDurationLabel })}
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          {/* Session mode option */}
          <button
            onClick={() => { onChangeDuration(0); setShowCustom(false); }}
            disabled={locked}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-all",
              isSession
                ? "border-violet-400 bg-violet-50 dark:bg-violet-900/20 dark:border-violet-600"
                : "border-transparent bg-muted/40 hover:bg-muted/70",
              locked && "opacity-50 cursor-not-allowed"
            )}
          >
            <div className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
              isSession ? "bg-violet-500 text-white" : "bg-muted text-muted-foreground"
            )}>
              <ShieldOff className="h-3.5 w-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold">{t("ai_chat.session")}</p>
              <p className="text-[10px] text-muted-foreground truncate">{t("ai_chat.deleted_end_session")}</p>
            </div>
            {isSession && <Check className="h-4 w-4 text-violet-500 shrink-0" />}
          </button>

          {/* Timer presets */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1">
              {t("ai_chat.timer")}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {DURATION_PRESETS_CHAT.map((p) => (
                <button
                  key={p.sec}
                  onClick={() => { onChangeDuration(p.sec); setShowCustom(false); }}
                  disabled={locked}
                  className={cn(
                    "rounded-xl py-2 text-[11px] font-semibold transition-all",
                    ephemeralDurationSec === p.sec
                      ? "bg-gradient-to-br from-fuchsia-500 to-violet-500 text-white shadow-md"
                      : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                    locked && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {p.label}
                </button>
              ))}

              {/* Custom button */}
              <button
                onClick={() => setShowCustom(!showCustom)}
                disabled={locked}
                className={cn(
                  "rounded-xl py-2 text-[11px] font-semibold transition-all",
                  showCustom || (!isSession && !DURATION_PRESETS_CHAT.some((p) => p.sec === ephemeralDurationSec))
                    ? "bg-gradient-to-br from-fuchsia-500 to-violet-500 text-white shadow-md"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                  locked && "opacity-50 cursor-not-allowed"
                )}
              >
                {t("ai_chat.custom") || "Personnalisé"}
              </button>
            </div>
          </div>

          {/* Custom duration input */}
          {showCustom && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="flex items-center justify-center gap-2 rounded-xl bg-muted/30 py-3">
                <div className="flex flex-col items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={customH}
                    onChange={(e) => setCustomH(Math.min(23, Math.max(0, parseInt(e.target.value) || 0)))}
                    disabled={locked}
                    className="w-14 h-9 rounded-lg bg-background border text-center text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-400/50"
                  />
                  <span className="text-[9px] text-muted-foreground font-medium uppercase">heures</span>
                </div>
                <span className="text-lg font-bold text-muted-foreground mt-[-14px]">:</span>
                <div className="flex flex-col items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={customM}
                    onChange={(e) => setCustomM(Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
                    disabled={locked}
                    className="w-14 h-9 rounded-lg bg-background border text-center text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-400/50"
                  />
                  <span className="text-[9px] text-muted-foreground font-medium uppercase">minutes</span>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    const total = customH * 3600 + customM * 60;
                    if (total > 0) onChangeDuration(total);
                  }}
                  disabled={locked || (customH === 0 && customM === 0)}
                  className="h-9 rounded-lg bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white px-4 mt-[-14px]"
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
              </div>
            </motion.div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Model selector dropdown
// ─────────────────────────────────────────────────────────────────────────────

function ModelSelector({
  selectedId,
  onChange,
}: {
  selectedId: string;
  onChange: (id: string) => void;
}) {
  const selected = AI_MODELS.find((m) => m.id === selectedId) ?? AI_MODELS[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 rounded-full gap-1.5 px-3 focus-visible:ring-0"
        >
          <span className="shrink-0 flex items-center">
            {getLLMIcon(selected.id, 14)}
          </span>
          <span className="hidden lg:inline text-sm font-medium">{selected.name}</span>
          <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent side="top" align="start" className="w-64 p-1">
        <ScrollArea className="max-h-[320px]">
          {AI_MODELS.map((model, i) => {
            // Group separators
            const showSep =
              i > 0 &&
              AI_MODELS[i - 1].provider.split("—")[0].trim() !==
                model.provider.split("—")[0].trim() &&
              !model.isJaido;

            return (
              <React.Fragment key={model.id}>
                {showSep && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  onClick={() => onChange(model.id)}
                  className="flex items-center gap-3 px-3 py-2 cursor-pointer rounded-lg"
                >
                  <div className="h-5 w-5 flex items-center justify-center shrink-0">
                    {getLLMIcon(model.id, 18)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-tight">{model.name}</p>
                    <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                      {model.provider}
                    </p>
                  </div>
                  {selectedId === model.id && (
                    <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  )}
                </DropdownMenuItem>
              </React.Fragment>
            );
          })}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main chat interface
// ─────────────────────────────────────────────────────────────────────────────

export default function AIChatInterface() {
  const { t } = useTranslation();
  const [prompt,     setPrompt]     = useState("");
  const [files,      setFiles]      = useState<File[]>([]);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [activeCategory, setActiveCategory] = useState("");

  const [isFirstResponse, setIsFirstResponse] = useState(false);
  const [isStreaming,     setIsStreaming]      = useState(false);
  const streamIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const streamContentRef  = useRef("");
  const containerRef      = useRef<HTMLDivElement>(null);
  const bottomRef         = useRef<HTMLDivElement>(null);

  // ── Voice input ────────────────────────────────────────────────────────────
  const [isRecording, setIsRecording] = useState(false);
  const [breathePhase, setBreathePhase] = useState(0); // 0 = normal, 1 = inhale
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef        = useRef<any>(null);
  const promptBeforeRecording = useRef("");

  // Breathing pulse while recording
  useEffect(() => {
    if (!isRecording) { setBreathePhase(0); return; }
    const id = setInterval(() => setBreathePhase((p) => (p === 0 ? 1 : 0)), 750);
    return () => clearInterval(id);
  }, [isRecording]);

  const { activeConversationId, updateConversation, addConversation, setActiveConversation, ephemeralMode, ephemeralNonce, defaultModelId, ephemeralDurationSec, ephemeralStartedAt, lockEphemeralDuration, setEphemeralDuration, ephemeralDurationLocked } =
    useAIChatV2Store();

  const [selectedModelId, setSelectedModelId] = useState<string>(defaultModelId);

  // Track nonce to detect when a new ephemeral session starts (without remounting)
  const seenNonceRef = useRef(ephemeralNonce);

  const params = useParams<{ id: string }>();
  const selectedConversation = conversations.find((i) => i.id === params.id);

  const [messages, setMessages] = React.useState<
    { id: number | string; role: string; content: string; files?: File[] }[]
  >([]);

  useEffect(() => {
    if (selectedConversation) {
      setMessages(selectedConversation.messages);
      setIsFirstResponse(true);
    }
  }, [selectedConversation]);

  // Reset chat UI when a new ephemeral session is started from the sidebar
  useEffect(() => {
    if (ephemeralNonce > seenNonceRef.current) {
      seenNonceRef.current = ephemeralNonce;
      setIsFirstResponse(false);
      setMessages([]);
      setPrompt("");
      setFiles([]);
      if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
      setIsStreaming(false);
    }
  }, [ephemeralNonce]);

  const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const streamResponse = async () => {
    if (isStreaming) return;

    if (prompt.trim() || files.length > 0) {
      // ── On first message: save title + model to the store ──
      if (!isFirstResponse) {
        const title = (prompt.trim() || t("ai_chat.new_conversation")).slice(0, 60);
        if (activeConversationId) {
          // For ephemeral conversations the entry already exists — just update title/model
          updateConversation(activeConversationId, { title, modelId: selectedModelId });
        } else {
          // No active conversation yet → create one in the store
          const newId = addConversation(title, undefined, undefined, selectedModelId);
          setActiveConversation(newId);
        }
        // Lock ephemeral duration after first message
        if (ephemeralMode) lockEphemeralDuration();
      }

      setIsFirstResponse(true);
      setIsStreaming(true);

      const newMessageId = messages.length + 1;
      setMessages((prev) => [
        ...prev,
        { id: newMessageId, role: "user", content: prompt, files }
      ]);

      setPrompt("");
      setFiles([]);

      await delay(2000);

      const fullResponse =
        "Fetching data in Next.js using getServerSideProps is straightforward. Here's a basic example:\n\n```ts\nexport async function getServerSideProps() {\n  const res = await fetch('https://api.example.com/data');\n  const data = await res.json();\n\n  return {\n    props: { data },\n  };\n}\n```\n\nThis function runs on the server before rendering the page and provides `data` as props.\nIt's ideal for dynamic data that changes often.\n\nWould you like to see an example using `getStaticProps` instead?";

      setMessages((prev) => [
        ...prev,
        { id: newMessageId + 1, role: "assistant", content: "" }
      ]);

      let charIndex = 0;
      streamContentRef.current = "";

      streamIntervalRef.current = setInterval(() => {
        if (charIndex < fullResponse.length) {
          streamContentRef.current += fullResponse[charIndex];
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === newMessageId + 1
                ? { ...msg, content: streamContentRef.current }
                : msg
            )
          );
          charIndex++;
        } else {
          clearInterval(streamIntervalRef.current!);
          setIsStreaming(false);
        }
      }, 5);
    }
  };

  React.useEffect(() => {
    return () => {
      if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    };
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setFiles((prev) => [...prev, ...Array.from(event.target.files!)]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    if (uploadInputRef?.current) uploadInputRef.current.value = "";
  };

  const toggleVoiceInput = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognitionAPI = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      alert(t("ai_chat.voice_not_supported"));
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition: any = new SpeechRecognitionAPI();
    recognition.lang            = "fr-FR";
    recognition.interimResults  = true;
    recognition.continuous      = false;

    promptBeforeRecording.current = prompt;

    recognition.onstart = () => setIsRecording(true);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results as SpeechRecognitionResultList)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((r: any) => r[0].transcript as string)
        .join("");
      const prefix = promptBeforeRecording.current;
      setPrompt(prefix ? `${prefix} ${transcript}` : transcript);
    };

    recognition.onend  = () => setIsRecording(false);
    recognition.onerror = () => setIsRecording(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const FileListItem = ({
    file,
    dismiss = true,
    index
  }: {
    file: File;
    dismiss?: boolean;
    index: number;
  }) => (
    <div className="bg-muted flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
      <Paperclip className="size-4" />
      <span className="max-w-[120px] truncate">{file.name}</span>
      {dismiss && (
        <button
          onClick={() => handleRemoveFile(index)}
          className="hover:bg-secondary/50 rounded-full p-1"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );

  // ── Ephemeral countdown ──────────────────────────────────────────────────
  const [ephCountdown, setEphCountdown] = useState("");
  useEffect(() => {
    if (!ephemeralMode || !ephemeralStartedAt || ephemeralDurationSec === 0) {
      setEphCountdown(ephemeralDurationSec === 0 && ephemeralMode ? t("ai_chat.session") : "");
      return;
    }
    const endTime = ephemeralStartedAt + ephemeralDurationSec * 1000;
    const tick = () => {
      const diff = Math.max(0, endTime - Date.now());
      if (diff <= 0) { setEphCountdown(t("ai_chat.expired")); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      const parts: string[] = [];
      if (h > 0) parts.push(`${h}h`);
      if (m > 0) parts.push(`${m}m`);
      parts.push(`${s.toString().padStart(2, "0")}s`);
      setEphCountdown(parts.join(" "));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [ephemeralMode, ephemeralDurationSec, ephemeralStartedAt]);

  const activeCategoryData    = suggestionGroups.find((g) => g.label === activeCategory);
  const showCategorySuggestions = activeCategory !== "";
  const currentDurationLabel = formatDurationLabel(ephemeralDurationSec);

  return (
    <div className={cn(
      "mx-auto flex h-full w-full max-w-4xl flex-col items-center justify-center space-y-3 px-3 sm:space-y-4 sm:px-4 lg:p-4",
      ephemeralMode && "relative"
    )}>
      {/* ── Ephemeral floating pill banner ─────────────────────────────── */}
      {ephemeralMode && (
        <motion.div
          initial={{ opacity: 0, y: -12, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="w-full shrink-0"
        >
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-4 py-3 shadow-lg shadow-violet-500/15">
            {/* Animated shimmer */}
            <motion.div
              animate={{ x: ["-100%", "200%"] }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear", repeatDelay: 3 }}
              className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none"
            />
            {/* Glow orbs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <motion.div animate={{ opacity: [0.1, 0.25, 0.1] }} transition={{ duration: 3, repeat: Infinity }} className="absolute -top-4 left-8 h-16 w-16 rounded-full bg-white/10 blur-2xl" />
              <motion.div animate={{ opacity: [0.05, 0.2, 0.05] }} transition={{ duration: 4, repeat: Infinity, delay: 1.5 }} className="absolute -bottom-4 right-12 h-14 w-14 rounded-full bg-fuchsia-300/15 blur-2xl" />
            </div>

            <div className="relative flex items-center gap-3">
              {/* Animated ghost */}
              <motion.div
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm shrink-0"
              >
                <Ghost className="h-4 w-4 text-white" />
              </motion.div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-white">
                  {t("ai_chat.ephemeral_conversation")}
                </p>
                <p className="text-[11px] text-white/60 mt-0.5">
                  {ephemeralDurationSec > 0
                    ? <>{t("ai_chat.auto_delete_in")} <span className="font-bold text-white/90 tabular-nums">{ephCountdown}</span></>
                    : t("ai_chat.deleted_end_session")
                  }
                </p>
              </div>

              {/* Badges */}
              <div className="hidden sm:flex items-center gap-1.5">
                <span className="flex items-center gap-1 rounded-full bg-white/15 backdrop-blur-sm px-2.5 py-1 text-[10px] font-semibold text-white/80">
                  <ShieldOff className="h-2.5 w-2.5" />
                  {t("ai_chat.private")}
                </span>
                {ephemeralDurationSec > 0 && (
                  <span className="flex items-center gap-1 rounded-full bg-white/15 backdrop-blur-sm px-2.5 py-1 text-[10px] font-bold text-white tabular-nums">
                    <Timer className="h-2.5 w-2.5" />
                    {currentDurationLabel}
                  </span>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      <ChatContainer
        className={cn("relative w-full flex-1 space-y-4 pe-2 pt-10 md:pt-0", {
          hidden: !isFirstResponse
        })}
        ref={containerRef}
        scrollToRef={bottomRef}
      >
        {messages.map((message, index) => {
          const isAssistant   = message.role === "assistant";
          const isLastMessage = index === messages.length - 1;

          return (
            <Message
              key={message.id}
              className={message.role === "user" ? "justify-end" : "justify-start"}
            >
              <div
                className={cn("max-w-[85%] flex-1 sm:max-w-[75%]", {
                  "justify-end text-end": !isAssistant
                })}
              >
                {isAssistant ? (
                  <div className="space-y-2">
                    <div className="bg-muted text-foreground prose rounded-lg border p-4">
                      <Markdown className="space-y-4">{message.content}</Markdown>
                    </div>
                    <MessageActions
                      className={cn(
                        "flex gap-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100",
                        isLastMessage && "opacity-100"
                      )}
                    >
                      <MessageAction tooltip={t("ai_chat.copy")} delayDuration={100}>
                        <Button variant="ghost" size="icon" className="rounded-full">
                          <CopyIcon />
                        </Button>
                      </MessageAction>
                      <MessageAction tooltip={t("ai_chat.upvote")} delayDuration={100}>
                        <Button variant="ghost" size="icon" className="rounded-full">
                          <ThumbsUpIcon />
                        </Button>
                      </MessageAction>
                      <MessageAction tooltip={t("ai_chat.downvote")} delayDuration={100}>
                        <Button variant="ghost" size="icon" className="rounded-full">
                          <ThumbsDownIcon />
                        </Button>
                      </MessageAction>
                    </MessageActions>
                  </div>
                ) : message?.files && message.files.length > 0 ? (
                  <div className="flex flex-col items-end space-y-2">
                    <div className="flex flex-wrap justify-end gap-2">
                      {message.files.map((file, i) => (
                        <FileListItem key={i} index={i} file={file} dismiss={false} />
                      ))}
                    </div>
                    {message.content && (
                      <MessageContent className="bg-primary text-primary-foreground inline-flex">
                        {message.content}
                      </MessageContent>
                    )}
                  </div>
                ) : (
                  <MessageContent className="bg-primary text-primary-foreground inline-flex text-start">
                    {message.content}
                  </MessageContent>
                )}
              </div>
            </Message>
          );
        })}

        {isStreaming && (
          <div className="ps-2">
            <PromptLoader variant="pulse-dot" />
          </div>
        )}
      </ChatContainer>

      <div className="fixed right-4 bottom-4">
        <PromptScrollButton
          containerRef={containerRef}
          scrollRef={bottomRef}
          className="shadow-sm"
        />
      </div>

      {/* Welcome message */}
      {!isFirstResponse && (
        <div className="mb-4 sm:mb-10">
          {ephemeralMode ? (
            /* ── Ephemeral welcome — redesigned ── */
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center gap-6"
            >
              {/* Animated icon with rings */}
              <div className="relative flex items-center justify-center">
                {/* Pulsing outer rings */}
                <motion.div
                  animate={{ scale: [1, 1.3, 1], opacity: [0.15, 0, 0.15] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeOut" }}
                  className="absolute h-20 w-20 sm:h-32 sm:w-32 rounded-full border-2 border-violet-400/30"
                />
                <motion.div
                  animate={{ scale: [1, 1.5, 1], opacity: [0.1, 0, 0.1] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeOut", delay: 0.5 }}
                  className="absolute h-20 w-20 sm:h-32 sm:w-32 rounded-full border border-fuchsia-400/20"
                />
                {/* Main icon circle */}
                <motion.div
                  animate={{ rotate: [0, 5, -5, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                  className="relative flex h-16 w-16 sm:h-24 sm:w-24 items-center justify-center rounded-2xl sm:rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-2xl shadow-violet-500/30"
                >
                  {/* Inner glow */}
                  <div className="absolute inset-0 rounded-2xl sm:rounded-3xl bg-gradient-to-t from-transparent to-white/20" />
                  <Ghost className="relative h-7 w-7 sm:h-10 sm:w-10 text-white" />
                  {/* Floating particles */}
                  <motion.div
                    animate={{ y: [-8, 8, -8], x: [-3, 3, -3], opacity: [0.4, 0.8, 0.4] }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -top-2 -right-2 h-3 w-3 rounded-full bg-fuchsia-400/60 blur-[2px]"
                  />
                  <motion.div
                    animate={{ y: [6, -6, 6], x: [4, -4, 4], opacity: [0.3, 0.7, 0.3] }}
                    transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                    className="absolute -bottom-1 -left-2 h-2.5 w-2.5 rounded-full bg-violet-400/50 blur-[2px]"
                  />
                </motion.div>
                {/* Shield badge */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: "spring", stiffness: 400, damping: 15 }}
                  className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-xl bg-white dark:bg-zinc-900 shadow-lg border border-violet-200/50 dark:border-violet-800/50"
                >
                  <ShieldOff className="h-4 w-4 text-violet-500" />
                </motion.div>
              </div>

              {/* Text */}
              <div className="text-center space-y-3">
                <motion.h1
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15, duration: 0.4 }}
                  className="text-2xl font-bold lg:text-3xl tracking-tight"
                >
                  {t("ai_chat.ephemeral_mode")}
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25, duration: 0.4 }}
                  className="text-sm text-muted-foreground max-w-xs mx-auto leading-relaxed"
                >
                  {ephemeralDurationSec > 0
                    ? <>{t("ai_chat.ephemeral_auto_delete")} <span className="font-semibold text-violet-600 dark:text-violet-400">{currentDurationLabel}</span>.</>
                    : t("ai_chat.ephemeral_session_delete")}
                </motion.p>
                {/* Feature pills */}
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35, duration: 0.4 }}
                  className="flex items-center justify-center gap-2 pt-1"
                >
                  <span className="flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-900/30 px-3 py-1 text-[10px] font-semibold text-violet-600 dark:text-violet-400">
                    <ShieldOff className="h-2.5 w-2.5" />
                    {t("ai_chat.no_trace")}
                  </span>
                  <EphemeralSessionPopover
                    ephemeralDurationSec={ephemeralDurationSec}
                    currentDurationLabel={currentDurationLabel}
                    locked={ephemeralDurationLocked}
                    onChangeDuration={setEphemeralDuration}
                  />
                </motion.div>
              </div>
            </motion.div>
          ) : (
            /* ── Normal welcome ── */
            <>
              <div
                className="mx-auto -mt-36 hidden w-72 mask-b-from-100% mask-radial-[50%_50%] mask-radial-from-0% md:block"
                style={{
                  transform: `scale(${isRecording ? (breathePhase === 1 ? 1.45 : 1.30) : 1})`,
                  transition: "transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)",
                  transformOrigin: "center bottom",
                }}
              >
                <Lottie className="w-full" animationData={aiSphereAnimation} loop autoplay />
              </div>
              <h1 className="text-center text-xl leading-snug font-medium sm:text-2xl sm:leading-normal lg:text-4xl">
                {t("ai_chat.good_morning")} <br /> {t("ai_chat.how_can_i_assist")}
              </h1>
            </>
          )}
        </div>
      )}

      {/* Input box */}
      <div className="bg-primary/10 w-full rounded-2xl p-1 pt-0">
        <div className="flex gap-1.5 px-3 py-1.5 text-[11px] sm:gap-2 sm:px-4 sm:py-2 sm:text-xs">
          <span className="truncate">{t("ai_chat.use_faster_ai")}</span> <span>&bull;</span>{" "}
          <AIUpgradePricingModal>
            <Link href="#" className="shrink-0 hover:underline">
              {t("ai_chat.upgrade")}
            </Link>
          </AIUpgradePricingModal>
        </div>
        <Input
          value={prompt}
          onValueChange={setPrompt}
          onSubmit={streamResponse}
          className="w-full overflow-hidden border-0 p-0 shadow-none"
        >
          {files.length > 0 && (
            <div className="flex flex-wrap gap-2 pb-2">
              {files.map((file, i) => (
                <FileListItem key={i} index={i} file={file} />
              ))}
            </div>
          )}

          <PromptInputTextarea placeholder={t("ai_chat.context_goal_audience")} className="min-h-auto p-3 text-sm sm:p-4 sm:text-base" />

          <PromptInputActions className="flex items-center justify-between gap-1 p-2 sm:gap-2 sm:p-3">
            <div className="flex items-center gap-0.5 sm:gap-1">
              {/* Attach */}
              <PromptInputAction tooltip={t("ai_chat.attach_files")}>
                <label
                  htmlFor="file-upload"
                  className="hover:bg-secondary-foreground/10 flex size-8 cursor-pointer items-center justify-center rounded-2xl"
                >
                  <input
                    type="file"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                  />
                  <Paperclip className="text-primary size-5" />
                </label>
              </PromptInputAction>

              {/* Image */}
              <PromptInputAction tooltip={t("ai_chat.add_image")}>
                <Button variant="ghost" size="icon" className="size-8 rounded-2xl">
                  <GlobeIcon className="size-4 text-primary" />
                </Button>
              </PromptInputAction>

              {/* ── Model selector ── */}
              <ModelSelector selectedId={selectedModelId} onChange={setSelectedModelId} />
            </div>

            <div className="flex gap-1.5 sm:gap-2">
              <PromptInputAction tooltip={isRecording ? t("ai_chat.stop_listening") : t("ai_chat.voice_input")}>
                <Button
                  variant={isRecording ? "default" : "outline"}
                  size="icon"
                  className={cn(
                    "size-8 rounded-full sm:size-9",
                    isRecording && "animate-pulse bg-red-500 hover:bg-red-600 border-red-500 text-white"
                  )}
                  onClick={toggleVoiceInput}
                >
                  <MicIcon className="size-4 sm:size-[18px]" />
                </Button>
              </PromptInputAction>
              <PromptInputAction tooltip={isStreaming ? t("ai_chat.stop") : t("ai_chat.send")}>
                <Button
                  variant="default"
                  size="icon"
                  className="size-8 rounded-full"
                  onClick={streamResponse}
                  disabled={!prompt.trim()}
                >
                  {isStreaming ? <SquareIcon /> : <ArrowUpIcon />}
                </Button>
              </PromptInputAction>
            </div>
          </PromptInputActions>
        </Input>
      </div>

      {/* Suggestions */}
      {!isFirstResponse && (
        <div className="relative flex w-full flex-col items-center justify-center space-y-2">
          <div className="top-0 left-0 w-full sm:absolute sm:h-[70px]">
            {showCategorySuggestions ? (
              <div className="flex w-full flex-col space-y-1">
                {activeCategoryData?.items.map((suggestion) => (
                  <Suggestion
                    key={suggestion}
                    highlight={activeCategoryData.highlight}
                    onClick={() => {
                      setPrompt(suggestion);
                      setActiveCategory("");
                    }}
                  >
                    {suggestion}
                  </Suggestion>
                ))}
              </div>
            ) : (
              <div className="relative flex w-full flex-wrap items-stretch justify-start gap-1.5 sm:gap-2">
                {suggestionGroups.map((sg) => (
                  <Suggestion
                    key={sg.label}
                    size="sm"
                    onClick={() => {
                      setActiveCategory(sg.label);
                      setPrompt("");
                    }}
                    className="capitalize text-xs sm:text-sm"
                  >
                    {sg.icon && <sg.icon />}
                    {sg.label}
                  </Suggestion>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Static suggestion groups
// ─────────────────────────────────────────────────────────────────────────────

const _t = (key: string) => i18n.t(key);

const suggestionGroups = [
  {
    icon: BrainIcon,
    get label() { return _t("ai_chat.suggestion_summary"); },
    get highlight() { return _t("ai_chat.suggestion_summarize"); },
    get items() { return [_t("ai_chat.suggestion_summarize_document"), _t("ai_chat.suggestion_summarize_video"), _t("ai_chat.suggestion_summarize_podcast"), _t("ai_chat.suggestion_summarize_book")]; }
  },
  {
    icon: CodeIcon,
    get label() { return _t("ai_chat.suggestion_code"); },
    get highlight() { return _t("ai_chat.suggestion_help_me"); },
    get items() { return [_t("ai_chat.suggestion_help_react"), _t("ai_chat.suggestion_help_debug"), _t("ai_chat.suggestion_help_python"), _t("ai_chat.suggestion_help_sql")]; }
  },
  {
    icon: DribbbleIcon,
    get label() { return _t("ai_chat.suggestion_design"); },
    get highlight() { return _t("ai_chat.suggestion_design"); },
    get items() { return [_t("ai_chat.suggestion_design_logo"), _t("ai_chat.suggestion_design_hero"), _t("ai_chat.suggestion_design_landing"), _t("ai_chat.suggestion_design_social")]; }
  },
  {
    icon: GlobeIcon,
    get label() { return _t("ai_chat.suggestion_research"); },
    get highlight() { return _t("ai_chat.suggestion_research"); },
    get items() { return [_t("ai_chat.suggestion_research_seo"), _t("ai_chat.suggestion_research_shoes"), _t("ai_chat.suggestion_research_restaurants"), _t("ai_chat.suggestion_research_ai")]; }
  }
];
