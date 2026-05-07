"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { useParams } from "next/navigation";
import { DalendaLogoBreathe } from "@/components/layout/dalenda-logo-breathe";
import {
  ArrowUpIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Ghost,
  GlobeIcon,
  InfoIcon,
  MicIcon,
  Paperclip,
  RefreshCwIcon,
  ShieldOff,
  SquareIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  Timer,
  X,
  CloudIcon,
  SparklesIcon,
  CloudOffIcon,
  PencilIcon,
  SendIcon,
} from "lucide-react";
import { CodeIcon, CopyIcon } from "@radix-ui/react-icons";
import { motion } from "motion/react";
import { toast } from "sonner";
import i18n from "@/i18n";

import {
  Input,
  PromptInputAction,
  PromptInputActions,
  PromptInputTextarea
} from "@/components/ui/custom/prompt/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Suggestion } from "@/components/ui/custom/prompt/suggestion";
import { ChatContainer } from "@/components/ui/custom/prompt/chat-container";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent
} from "@/components/ui/custom/prompt/message";
import { Markdown } from "@/components/ui/custom/prompt/markdown";
import { PromptScrollButton } from "@/components/ui/custom/prompt/scroll-button";

import { AI_MODELS } from "../ai-models";
import { getLLMIcon } from "../llm-icons";
import { useAIChatV2Store, formatDurationLabel, DEFAULT_TONES, type ToneDefinition, type PersonnaliserConfig } from "../useAIChatV2Store";
import { ToneBar } from "./tone-bar";
import { EphemeralSessionPopover } from "./ephemeral-session-popover";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { ModelSelector } from "./model-selector";
import { useAppSelector } from "@/store/hooks";
import { selectAuthProfile } from "@/store/slices/authSlice";
import { usePermissions } from "@/hooks/use-permissions";
import { EmailSentCard, parseEmailSentMessage } from "./email-sent-card";

interface PromptObject {
  prompt: string;
  label?: string;
}

/* ToneBar, EphemeralSessionPopover, ModelSelector moved to separate files */
// ─────────────────────────────────────────────────────────────────────────────
// Main chat interface
// ─────────────────────────────────────────────────────────────────────────────

// Format a label: replace underscores with spaces and Title Case each word.
function formatBoldLabel(s: string): string {
  return s.replace(/_/g, " ").replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}

// Render `**...**` segments as <strong> (with underscore→space + Title Case);
// everything else stays plain text.
function renderInlineBold(text: string): React.ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-bold">{formatBoldLabel(part.slice(2, -2))}</strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

// Module-level cache — persists across component remounts caused by Next.js navigation
const _messagesCache: Record<string, { messages: any[]; hadResponse: boolean; scrollTop?: number }> = {};

export default function AIChatInterface({ sessionId }: { sessionId?: string }) {
  const { t } = useTranslation();
  const { can, hasPermission, loading: permsLoading } = usePermissions();
  const perms = can("ai-chat");
  const canGenerate = hasPermission("ai-chat", "generate");
  const canGenerateRef = useRef(canGenerate);
  const permsLoadingRef = useRef(permsLoading);
  canGenerateRef.current = canGenerate;
  permsLoadingRef.current = permsLoading;
  const authProfile = useAppSelector(selectAuthProfile);
  const userFirstName = authProfile?.first_name || authProfile?.display_name?.split(" ")[0] || "";

  const [prompt,     setPrompt]     = useState("");
  const [files,      setFiles]      = useState<File[]>([]);
  const [tone, setTone] = useState<string[]>([]);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [activeCategory, setActiveCategory] = useState("");

  // Missing info (inline in chat)
  const [missingInfoAnswers, setMissingInfoAnswers] = useState<Record<string, string>>({});
  const [missingInfoPage, setMissingInfoPage] = useState(0);
  const missingInfoResolveRef = useRef<((answers: Record<string, string>) => void) | null>(null);

  // Quick action category suggestions
  const [categorySuggestions, setCategorySuggestions] = useState<PromptObject[]>([]);
  const [loadingCategorySuggestions, setLoadingCategorySuggestions] = useState(false);

  // Quick actions from API
  type QuickAction = { category_id: number; category_name: string; label: string; description: string; confidence: number };
  const [quickActions, setQuickActions] = useState<QuickAction[]>([]);
  const [quickActionsLoaded, setQuickActionsLoaded] = useState(false);

  const [isFirstResponse, setIsFirstResponse] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState(true);
  const [editingMessageId, setEditingMessageId] = useState<string | number | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [isStreaming,     _setIsStreaming]     = useState(false);
  const isStreamingRef    = useRef(false);
  const setIsStreaming = (v: boolean) => { isStreamingRef.current = v; _setIsStreaming(v); };
  const streamIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const streamContentRef  = useRef("");
  const sessionIdRef      = useRef(typeof window !== "undefined" ? Number(localStorage.getItem("chatSessionId") || 0) : 0);
  const setSessionId = (v: number) => { sessionIdRef.current = v; localStorage.setItem("chatSessionId", String(v)); };
  const justCreatedConvRef = useRef(false);
  const containerRef      = useRef<HTMLDivElement>(null);
  const bottomRef         = useRef<HTMLDivElement>(null);

  // Pending prompt refs (must be declared before convId effect uses them)
  const pendingPromptRef = useRef<string | null>(
    typeof window !== "undefined" ? useAIChatV2Store.getState().pendingPrompt : null
  );
  const autoSendRef = useRef(!!pendingPromptRef.current);

  const [searchEnabled, setSearchEnabled] = useState(false);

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

  const { activeConversationId, updateConversation, addConversation, setActiveConversation, ephemeralMode, defaultModelId, ephemeralDurationSec, ephemeralStartedAt, lockEphemeralDuration, setEphemeralDuration, ephemeralDurationLocked, standaloneConversations, folders, folderPromptConfigs, getConversationFolder, customTones } =
    useAIChatV2Store();

  const params = useParams<{ id: string }>();
  const urlId = sessionId || params.id;

  // On mount: if URL has an id, use it; otherwise clear stale localStorage value
  useEffect(() => {
    if (urlId) {
      setActiveConversation(urlId);
    } else {
      setActiveConversation(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // activeConversationId is the primary source of truth; fall back to URL id
  const convId = activeConversationId || urlId || "0";

  // Auto-expand folder/subfolder when navigating to a conversation via URL
  const autoExpandDone = useRef(false);
  useEffect(() => {
    if (autoExpandDone.current) return;
    if (!urlId || convId === "0") return;
    // Wait until folders are loaded from API
    const storeState = useAIChatV2Store.getState();
    if (!storeState.apiFoldersLoaded) return;

    autoExpandDone.current = true;
    const API = process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain";
    fetch(`${API}/sessions/${convId}`)
      .then((r) => {
        if (r.status === 401) {
          window.location.href = "/dashboard/login";
          throw Object.assign(new Error("Unauthorized"), { code: 401 });
        }
        return r.json();
      })
      .then((json) => {
        const session = json?.data ?? json;
        const repoId = session?.repo_id ? String(session.repo_id) : null;
        const subFolderId = session?.subfolder_id ? String(session.subfolder_id) : null;
        if (!repoId || repoId === "0") return;
        const state = useAIChatV2Store.getState();
        const folder = state.folders.find(f => f.id === repoId);
        if (folder && !folder.isOpen) state.toggleFolder(repoId);
        if (subFolderId && subFolderId !== "0") {
          setTimeout(() => {
            const updated = useAIChatV2Store.getState();
            const updatedFolder = updated.folders.find(f => f.id === repoId);
            const sub = updatedFolder?.subFolders.find(sf => sf.id === subFolderId);
            if (sub && !sub.isOpen) updated.toggleSubFolder(repoId, subFolderId);
          }, 800);
        }
      })
      .catch(() => {});
  }, [convId, folders]);

  // Find the current conversation from the store
  const allStoreConvs = [
    ...standaloneConversations,
    ...folders.flatMap(f => [...f.conversations, ...f.subFolders.flatMap(sf => sf.conversations)])
  ];
  const activeConv = allStoreConvs.find(c => c.id === activeConversationId) ?? null;
  const activeConvModelId = activeConv?.modelId ?? null;
  const activeConvCloudSharing = activeConv?.cloudSharing ?? true;
  const isActiveConvEphemeral = activeConv?.ephemeral === true;

  const [selectedModelId, setSelectedModelId] = useState<string>(defaultModelId);

  // Refetch quick actions whenever the UI language or model changes so the
  // backend returns suggestions in the right language.
  useEffect(() => {
    const lang = i18n.language || "fr";
    const modelPref = selectedModelId === "dalenda-ia" ? "openai/gpt-oss-120b" : selectedModelId;
    let cancelled = false;
    setQuickActionsLoaded(false);
    fetch(`${process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain"}/quick-actions?model_preference=${modelPref}&lang=${lang}`)
      .then((r) => {
        if (r.status === 401) {
          window.location.href = "/dashboard/login";
          throw Object.assign(new Error("Unauthorized"), { code: 401 });
        }
        return r.json();
      })
      .then((data) => {
        if (cancelled) return;
        const actions: QuickAction[] = data?.data?.quick_actions ?? [];
        if (actions.length > 0) setQuickActions(actions);
        setQuickActionsLoaded(true);
      })
      .catch(() => { if (!cancelled) setQuickActionsLoaded(true); });
    return () => { cancelled = true; };
  }, [i18n.language, selectedModelId]);

  // Compute effective tones for tagging messages
  const FOLDER_TYPE_TO_TONE: Record<string, string> = {
    "email-pro": "professional-email", "creatif": "creative", "technique": "technical",
    "pedagogique": "pedagogical", "marketing": "marketing", "analyse": "analysis",
    "conversationnel": "conversational", "juridique": "legal",
  };
  const folderInfo = activeConversationId ? getConversationFolder(activeConversationId) : null;
  const folderConfig = folderInfo ? folderPromptConfigs[folderInfo.folderId] : null;
  const isDraftSession = !activeConv || !activeConversationId || activeConversationId === "0";
  const convTones = (isDraftSession ? tone : (activeConv?.tones ?? [])).map(String);
  const convHasOwnTone = convTones.some((t) => !t.startsWith("!"));
  // Inherit folder tone only when the conversation has no tone of its own.
  const inheritedToneIds: string[] = (!convHasOwnTone && folderConfig?.type)
    ? [FOLDER_TYPE_TO_TONE[String(folderConfig.type)] ?? String(folderConfig.type)]
    : [];
  const excludedTones = convTones.filter((ct) => ct.startsWith("!")).map((ct) => ct.slice(1));
  const effectiveTones = [...new Set([...inheritedToneIds, ...convTones])].filter((ct) => !ct.startsWith("!") && !excludedTones.includes(ct));
  const { apiTones: mainApiTones } = useAIChatV2Store();
  const mainBaseTones = mainApiTones.length > 0 ? mainApiTones : DEFAULT_TONES;
  const allToneDefs: ToneDefinition[] = [...mainBaseTones, ...customTones];

  // Sync selected model when switching conversations
  useEffect(() => {
    if (activeConvModelId) setSelectedModelId(activeConvModelId);
    else setSelectedModelId(defaultModelId);
  }, [convId, activeConvModelId, defaultModelId]);


  type MissingInfoItem = { field_name: string; question: string; suggestions: string[]; status: string };
  type MessageType = { id: number | string; is_hidden?: boolean; modelUsed?: string; role: string; content: string; files?: File[]; modelId?: string; tones?: string[]; missingInfo?: MissingInfoItem[]; intents?: { action: string; confidence: number }[]; answerTags?: { key: string; value: string }[] };
  const [messages, setMessages] = React.useState<MessageType[]>([]);

  // Module-level cache ref — survives remounts
  const messagesCacheRef = useRef(_messagesCache);
  const messagesRef = useRef(messages);
  const isFirstResponseRef = useRef(isFirstResponse);
  messagesRef.current = messages;
  isFirstResponseRef.current = isFirstResponse;

  // Save messages + scroll position to module-level cache on unmount
  useEffect(() => {
    return () => {
      const id = useAIChatV2Store.getState().activeConversationId;
      if (id && messagesRef.current.length > 0) {
        _messagesCache[id] = {
          messages: messagesRef.current,
          hadResponse: isFirstResponseRef.current,
          scrollTop: containerRef.current?.scrollTop ?? undefined,
        };
      }
    };
  }, []);

  // Save current messages before switching
  const prevConvIdRef = useRef<string | null>(null);
  useEffect(() => {
    // Skip reset only when we just created a new conversation from streamResponse
    if (justCreatedConvRef.current) {
      justCreatedConvRef.current = false;
      prevConvIdRef.current = convId ?? null;
      return;
    }

    // If streaming but user switched to a different conversation, stop the stream and switch
    if (isStreamingRef.current && prevConvIdRef.current && prevConvIdRef.current !== convId) {
      if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
      setIsStreaming(false);
    }

    // Save previous conversation's messages + scroll position
    if (prevConvIdRef.current && prevConvIdRef.current !== convId) {
      messagesCacheRef.current[prevConvIdRef.current] = {
        messages: messages,
        hadResponse: isFirstResponse,
        scrollTop: containerRef.current?.scrollTop ?? undefined,
      };
    }
    prevConvIdRef.current = convId ?? null;

    if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    setIsStreaming(false);

    // No conversation selected — show empty/default state, don't fetch
    if (!convId || convId === "0") {
      setMessages([]);
      setIsFirstResponse(false);
      setSessionId(0);
      if (!pendingPromptRef.current) setPrompt("");
      setFiles([]);
      return;
    }

    // For numeric session IDs, preserve the session reference for subsequent messages
    setSessionId(convId && /^\d+$/.test(String(convId)) ? Number(convId) : 0);

    // Restore from cache first
    const cached = convId ? messagesCacheRef.current[convId] : null;
    if (cached && cached.messages.length > 0) {
      // Disable auto-scroll to prevent ChatContainer from scrolling to bottom
      setAutoScrollEnabled(false);
      setMessages(cached.messages);
      setIsFirstResponse(cached.hadResponse);
      // Restore scroll position after React renders the messages
      const scrollPos = cached.scrollTop;
      requestAnimationFrame(() => {
        if (scrollPos != null) {
          containerRef.current?.scrollTo({ top: scrollPos, behavior: "instant" });
        }
        // Re-enable auto-scroll after position is restored
        setTimeout(() => setAutoScrollEnabled(true), 100);
      });
    } else if (convId && /^\d+$/.test(String(convId))) {
      // Check if the session is known to be empty from the store
      const convFromStore = allStoreConvs.find(c => c.id === String(convId));
      if (convFromStore?.isEmpty) {
        // Empty session — show default page directly, no need to fetch
        setMessages([]);
        setIsFirstResponse(false);
        setSessionId(Number(convId));
      } else {
        // Fetch messages from API
        setMessages([]);
        setIsFirstResponse(false);
        setIsLoadingMessages(true);
        const API = process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain";
        fetch(`${API}/sessions/${convId}/messages`)
          .then((r) => {
            if (r.status === 401) {
              window.location.href = "/dashboard/login";
              throw Object.assign(new Error("Unauthorized"), { code: 401 });
            }
            if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
            return r.json();
          })
          .then((json) => {
            const data = json?.data ?? json ?? [];
            if (Array.isArray(data) && data.length > 0) {
              // AFTER
              const msgs: MessageType[] = data.map((m: any, i: number) => {
                const meta = m.metadata ?? m.meta ?? {};

                // Restore answer tags from meta
                let answerTags: { key: string; value: string }[] | undefined =
                  meta.answer_tags ??
                  (meta.answers
                    ? Object.entries(meta.answers).map(([k, v]) => ({ key: k, value: String(v) }))
                    : undefined);

                // Fallback: if no meta tags but content looks like "key: value, key: value"
                // try to parse it back into tags so it renders correctly
                const rawContent: string = m.content ?? m.message ?? "";
                if (!answerTags && m.role === "user" && rawContent.includes(": ")) {
                  const pairs = rawContent.split(", ").map((pair: string) => {
                    const colonIdx = pair.indexOf(": ");
                    if (colonIdx !== -1) {
                      return { key: pair.slice(0, colonIdx).trim(), value: pair.slice(colonIdx + 2).trim() };
                    }
                    return null;
                  }).filter(Boolean) as { key: string; value: string }[];
                  // Only treat as tags if every pair parsed cleanly
                  if (pairs.length > 0 && pairs.every(p => p.key && p.value)) {
                    answerTags = pairs;
                  }
                }

                return {
                  id: m.message_id ?? m.id ?? i,
                  role: m.role === "assistant" ? "assistant" : "user",
                  // Clear content when we have answerTags so the bubble doesn't double-render
                  content: answerTags ? "" : rawContent,
                  modelUsed: m.model_used ?? m.model ?? "",
                  ...(answerTags ? { answerTags } : {}),
                };
              });
              setMessages(msgs);
              setIsFirstResponse(true);
              setSessionId(Number(convId));
              if (convId) messagesCacheRef.current[convId] = { messages: msgs, hadResponse: true };
            }
          })
          .catch((err: unknown) => {
            const code = Number((err as { code?: number })?.code);
            if (code === 401) return; // redirect already triggered
            if (code === 403) toast.error(t("api_errors.access_denied"));
            else if (code === 429) toast.error(t("api_errors.rate_limited"));
            else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
            else toast.error(t("api_errors.chat_load_failed"));
          })
          .finally(() => setIsLoadingMessages(false));
      }
    } else {
      setMessages([]);
      setIsFirstResponse(false);
    }
    if (!pendingPromptRef.current) setPrompt("");
    setFiles([]);
  }, [convId]);

  const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const streamResponse = async () => {
    if (isStreamingRef.current) return;
    if (!canGenerateRef.current) return;

    if (prompt.trim() || files.length > 0) {
      // Capture whether this user action started with no session (new chat).
      // We check before the addConversation block below mutates sessionIdRef.
      const wasNewSession = !sessionIdRef.current;

      // ── On first message: save title + model to the store ──
      if (!isFirstResponse) {
        const title = (prompt.trim() || t("ai_chat.new_conversation")).slice(0, 60);
        if (activeConversationId && activeConversationId !== "0") {
          updateConversation(activeConversationId, { title, modelId: selectedModelId, isEmpty: false });
        } else {
          // No active conversation → create one first, then continue
          justCreatedConvRef.current = true;
          const newId = await addConversation(title, undefined, undefined, selectedModelId);
          setSessionId(Number(newId) || 0);
          // Carry the locally-selected tones over to the freshly-created conversation
          if (tone.length > 0 && newId && newId !== "0") {
            updateConversation(newId, { tones: [...tone] });
            const firstNumericTone = tone
              .filter((id) => !id.startsWith("!"))
              .map((id) => allToneDefs.find((td) => String(td.id) === id)?.apiPreferences?.tone_id)
              .find((n): n is number => typeof n === "number");
            if (firstNumericTone != null) {
              const API = process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain";
              fetch(`${API}/sessions/${newId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ tone_id: firstNumericTone }),
              }).catch(() => {});
            }
            setTone([]);
          }
          // Update URL to reflect the new session
          window.history.replaceState(null, "", `/dashboard/ai-chat/${newId}`);
        }
        // Lock ephemeral duration after first message
        if (ephemeralMode) lockEphemeralDuration();
      }

      setIsFirstResponse(true);
      setIsStreaming(true);

      const userMsgId = `msg-${Date.now()}-user`;
      setMessages((prev) => [
        ...prev,
        { id: userMsgId, role: "user", content: prompt, files }
      ]);

      const sentPrompt = prompt;
      const sentFiles = [...files];
      setPrompt("");
      setFiles([]);

      const mdlId = selectedModelId;
      const mdlPref = mdlId === "dalenda-ia" ? "openai/gpt-oss-120b" : mdlId;
      const tns = effectiveTones.length > 0 ? [...effectiveTones] : undefined;

      // Helper: send a message to the API
      const sendToApi = async (msg: string, file?: File) => {
        const fd = new FormData();
        fd.append("session_id", sessionIdRef.current ? String(sessionIdRef.current) : "");
        fd.append("message", msg);
        fd.append("repo_id", folderInfo ? folderInfo.folderId : "");
        // Resolve numeric tone_id; default to 0
        let numericToneId = 0;
        if (tns && tns.length > 0) {
          const toneDef = allToneDefs.find((td) => td.id === tns[0]);
          if (toneDef?.apiPreferences?.tone_id != null) numericToneId = toneDef.apiPreferences.tone_id;
        }
        fd.append("tone_id", String(numericToneId));
        fd.append("save_data", String(activeConvCloudSharing));
        fd.append("force_google", String(searchEnabled));
        fd.append("model_preference", mdlPref);
        fd.append("detail_level", "compact");
        fd.append("title", activeConv?.title ?? msg.slice(0, 50));
        fd.append("file", file ?? "");
        console.log("sendToApi FormData:", Object.fromEntries(fd.entries()));
        const r = await fetch(`${process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain"}/chat/message`, { method: "POST", body: fd });
        if (r.status === 401) {
          window.location.href = "/dashboard/login";
          throw Object.assign(new Error("Unauthorized"), { code: 401 });
        }
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
        const json = await r.json();
        return json;
      };

      // Helper: wait for user to fill missing info inline in chat
      const waitForMissingInfo = (items: MissingInfoItem[], responseMessage?: string): Promise<Record<string, string>> => {
        return new Promise((resolve) => {
          setMissingInfoAnswers({});
          setMissingInfoPage(0);
          // Add a special inline message for missing info form
          const missingInfoMsgId = `msg-${Date.now()}-missing-info`;
          setMessages((prev) => [
            ...prev,
            { id: missingInfoMsgId, role: "missing-info", content: responseMessage || "", missingInfo: items }
          ]);
          missingInfoResolveRef.current = (answers) => {
            // Remove the missing-info message and resolve
            setMessages((prev) => prev.filter((m) => m.id !== missingInfoMsgId));
            resolve(answers);
          };
        });
      };

      try {
        let currentMessage = sentPrompt;
        let currentFile: File | undefined = sentFiles[0];
        let resolved = false;

        while (!resolved) {
          // Generate a unique ID for this iteration's assistant message
          const currentAssistantId = `msg-${Date.now()}-assistant`;

          // Show loading assistant bubble
          setMessages((prev) => [
            ...prev,
            { id: currentAssistantId, role: "assistant", content: "...", modelId: mdlId, tones: tns }
          ]);

          const data = await sendToApi(currentMessage, currentFile);
          currentFile = undefined; // only send file on first request
          const resData = data?.data;
          if (resData?.session_id) setSessionId(resData.session_id);

          // For new chats only: rename the sidebar entry locally with the API-provided title.
          if (wasNewSession && resData?.title) {
            const targetConvId = String(
              resData?.session_id ?? useAIChatV2Store.getState().activeConversationId ?? ""
            );
            if (targetConvId) updateConversation(targetConvId, { title: resData.title });
          }

          const fullResponse: string = resData?.response_message ?? data?.response_message ?? "...";
          const missingInfo: MissingInfoItem[] = resData?.missing_info ?? [];
          const intents: { action: string; confidence: number }[] = (resData?.intents ?? []).map((i: { action: string; confidence: number }) => ({ action: i.action, confidence: i.confidence }));

          // Stream the response in chunks for smoother rendering
          await new Promise<void>((resolve) => {
            let charIndex = 0;
            streamContentRef.current = "";
            const chunkSize = Math.max(1, Math.ceil(fullResponse.length / 120));
            setMessages((prev) =>
              prev.map((m) => m.id === currentAssistantId ? { ...m, content: "" } : m)
            );
            streamIntervalRef.current = setInterval(() => {
              if (charIndex < fullResponse.length) {
                const end = Math.min(charIndex + chunkSize, fullResponse.length);
                streamContentRef.current += fullResponse.slice(charIndex, end);
                setMessages((prev) =>
                  prev.map((m) => m.id === currentAssistantId ? { ...m, content: streamContentRef.current } : m)
                );
                charIndex = end;
              } else {
                clearInterval(streamIntervalRef.current!);
                streamIntervalRef.current = null;
                resolve();
              }
            }, 8);
          });

          if (missingInfo.length > 0) {
            // If assistant message is just "...", remove it; otherwise keep it
            if (fullResponse === "...") {
              setMessages((prev) => prev.filter((m) => m.id !== currentAssistantId));
            } else {
              setMessages((prev) =>
                prev.map((m) => m.id === currentAssistantId ? { ...m, missingInfo } : m)
              );
            }
            const answers = await waitForMissingInfo(missingInfo, fullResponse !== "..." ? fullResponse : undefined);
            const questionByField = new Map(missingInfo.map((it) => [it.field_name, it.question] as const));
            const answerTags = Object.entries(answers).map(([k, v]) => ({ key: k, value: v }));
            const escapeNewlines = (s: string) => s.replace(/\r\n|\n|\r/g, "\\n");
            const answerText = answerTags
              .map(({ key, value }) => `Q: ${escapeNewlines(questionByField.get(key) ?? key)}\nR: ${escapeNewlines(value)}`)
              .join("\n\n");
            setMessages((prev) => [
              ...prev, 
              { id: `msg-${Date.now()}-user`, role: "user", content: "", answerTags }
            ]);
            currentMessage = answerText;
            // Loop continues — will call API again
          } else {
            // No missing info — done
            resolved = true;
            setMessages((prev) =>
              prev.map((m) => m.id === currentAssistantId ? {
                 ...m,
                  intents: intents.length > 0 ? intents : undefined,
                  modelUsed: resData?.model_used ?? resData?.model ?? mdlId,
                } : m)
            );
          }
        }
      } catch (err: unknown) {
        const code = Number((err as { code?: number })?.code);
        if (code === 401) return; // redirect already triggered
        if (code === 403) toast.error(t("api_errors.access_denied"));
        else if (code === 429) toast.error(t("api_errors.rate_limited"));
        else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
        else toast.error(t("api_errors.message_send_failed"));
        setMessages((prev) => [
          ...prev,
          { id: `msg-${Date.now()}-error`, role: "assistant", content: "Désolé, une erreur est survenue. Veuillez réessayer.", modelId: mdlId }
        ]);
      } finally {
        setIsStreaming(false);
      }
    }
  };

  // Consume pending prompt from dashboard welcome card
  useEffect(() => {
    const pending = useAIChatV2Store.getState().pendingPrompt;
    if (pending) {
      useAIChatV2Store.getState().setPendingPrompt(null);
      pendingPromptRef.current = pending;
      autoSendRef.current = true;
      setPrompt(pending);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-send: fires after React re-renders with the pending prompt in state
  useEffect(() => {
    if (!autoSendRef.current || !prompt) return;
    autoSendRef.current = false;
    pendingPromptRef.current = null;
    streamResponse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prompt]);

  const regenerateResponse = async (targetIndex?: number, overrideModelId?: string, editedUserMsg?: { id: string | number; content: string }) => {
    // Stop any active stream first
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
    setIsStreaming(false);

    // Find the target assistant message to regenerate — read latest messages via ref-like pattern
    const currentMessages = messagesRef.current ?? messages;
    let idx: number;
    if (targetIndex !== undefined) {
      idx = targetIndex;
    } else {
      const lastAssistantIdx = [...currentMessages].reverse().findIndex(m => m.role === "assistant" && !m.is_hidden);
      if (lastAssistantIdx === -1) return;
      idx = currentMessages.length - 1 - lastAssistantIdx;
    }
    const trimmedMessages = currentMessages.slice(0, idx);
    const modelId = overrideModelId ?? selectedModelId;
    // Use edited user message content if provided, otherwise find the last user message
    const rePrompt = editedUserMsg?.content ?? [...trimmedMessages].reverse().find(m => m.role === "user")?.content ?? "";
    // reprompt_message_id: user message ID if editing, assistant message ID if regenerating
    const repromptId = editedUserMsg?.id ?? currentMessages[idx]?.id ?? "";
    setMessages(trimmedMessages);
    setIsStreaming(true);

    const newMsgId = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: newMsgId,is_hidden:false,modelUsed:modelId, role: "assistant", content: "", modelId, tones: effectiveTones.length > 0 ? [...effectiveTones] : undefined }
    ]);

    try {
      const reFormData = new FormData();
      reFormData.append("session_id", sessionIdRef.current ? String(sessionIdRef.current) : "");
      reFormData.append("message", rePrompt);
      reFormData.append("repo_id", folderInfo ? folderInfo.folderId : "");
      let reNumericToneId = 0;
      if (effectiveTones.length > 0) {
        const toneDef = allToneDefs.find((td) => td.id === effectiveTones[0]);
        if (toneDef?.apiPreferences?.tone_id != null) reNumericToneId = toneDef.apiPreferences.tone_id;
      }
      reFormData.append("tone_id", String(reNumericToneId));
      reFormData.append("save_data", String(activeConvCloudSharing));
      reFormData.append("force_google", String(searchEnabled));
      reFormData.append("model_preference", modelId === "dalenda-ia" ? "openai/gpt-oss-120b" : modelId);
      reFormData.append("detail_level", "compact");
      reFormData.append("title", activeConv?.title ?? rePrompt.slice(0, 50));
      reFormData.append("reprompt_message_id", String(repromptId));
      reFormData.append("file", "");
      console.log("regenerate FormData:", Object.fromEntries(reFormData.entries()));

      const res = await fetch(`${process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain"}/chat/message`, {
        method: "POST",
        body: reFormData,
      });
      if (res.status === 401) {
        window.location.href = "/dashboard/login";
        throw Object.assign(new Error("Unauthorized"), { code: 401 });
      }
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });

      const data = await res.json();
      const reResData = data?.data;
      if (reResData?.session_id) setSessionId(reResData.session_id);
      const fullResponse = reResData?.response_message ?? data?.response_message ?? "...";
      const reMissingInfo: MissingInfoItem[] = reResData?.missing_info ?? [];
      const reIntents: { action: string; confidence: number }[] = (reResData?.intents ?? []).map((i: { action: string; confidence: number }) => ({ action: i.action, confidence: i.confidence }));

      let charIndex = 0;
      streamContentRef.current = "";

      streamIntervalRef.current = setInterval(() => {
        if (charIndex < fullResponse.length) {
          streamContentRef.current += fullResponse[charIndex];
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === newMsgId
                ? { ...msg, content: streamContentRef.current }
                : msg
            )
          );
          charIndex++;
        } else {
          clearInterval(streamIntervalRef.current!);
          if (reMissingInfo.length > 0 || reIntents.length > 0) {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === newMsgId
                  ? { ...msg, missingInfo: reMissingInfo.length > 0 ? reMissingInfo : undefined, intents: reIntents.length > 0 ? reIntents : undefined, modelUsed: reResData?.model_used ?? reResData?.model ?? modelId }
                  : msg
              )
            );
          }
          setIsStreaming(false);
        }
      }, 5);
    } catch (err: unknown) {
      const code = Number((err as { code?: number })?.code);
      if (code === 401) return; // redirect already triggered
      if (code === 403) toast.error(t("api_errors.access_denied"));
      else if (code === 429) toast.error(t("api_errors.rate_limited"));
      else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
      else toast.error(t("api_errors.message_send_failed"));
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === newMsgId
            ? { ...msg, content: "Désolé, une erreur est survenue. Veuillez réessayer." }
            : msg
        )
      );
      setIsStreaming(false);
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

  const displaySuggestions = quickActions.length > 0 ? quickActions : null;
  const activeCategoryData = quickActions.length > 0
    ? quickActions.find((q) => q.label === activeCategory)
    : null;
  const showCategorySuggestions = activeCategory !== "";
  const currentDurationLabel = formatDurationLabel(ephemeralDurationSec);

  return (
    <div className={cn(
      "flex h-full w-full flex-col items-center justify-center space-y-3 px-3 sm:space-y-4 sm:px-4 lg:px-8 lg:py-4",
      isActiveConvEphemeral && "relative"
    )}>
      {/* ── Ephemeral floating pill banner (only after first message — welcome screen handles pre-message state) ── */}
      {isActiveConvEphemeral && isFirstResponse && (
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
          hidden: !isLoadingMessages && !isFirstResponse && messages.length === 0
        })}
        ref={containerRef}
        scrollToRef={bottomRef}
        autoScroll={autoScrollEnabled}
      >
        {isLoadingMessages && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-1 flex-col items-center justify-center gap-5 py-20"
          >
            {/* Skeleton message bubbles */}
            <div className="w-full max-w-md space-y-4 px-4">
              {/* User bubble skeleton */}
              <div className="flex justify-end">
                <div className="space-y-2 w-3/5">
                  <div className="h-3 rounded-full bg-primary/10 animate-pulse" />
                  <div className="h-3 rounded-full bg-primary/10 animate-pulse w-4/5 ms-auto" />
                </div>
              </div>
              {/* Assistant bubble skeleton */}
              <div className="flex justify-start">
                <div className="space-y-2 w-4/5">
                  <div className="h-3 rounded-full bg-muted animate-pulse" />
                  <div className="h-3 rounded-full bg-muted animate-pulse w-5/6" />
                  <div className="h-3 rounded-full bg-muted animate-pulse w-2/3" />
                </div>
              </div>
              {/* User bubble skeleton */}
              <div className="flex justify-end">
                <div className="space-y-2 w-2/5">
                  <div className="h-3 rounded-full bg-primary/10 animate-pulse" />
                </div>
              </div>
              {/* Assistant bubble skeleton */}
              <div className="flex justify-start">
                <div className="space-y-2 w-3/5">
                  <div className="h-3 rounded-full bg-muted animate-pulse" />
                  <div className="h-3 rounded-full bg-muted animate-pulse w-4/5" />
                </div>
              </div>
            </div>
            {/* Loading indicator */}
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "300ms" }} />
              <span className="text-xs text-muted-foreground ms-2">{t("ai_chat.loading_messages", "Chargement des messages...")}</span>
            </div>
          </motion.div>
        )}
        {messages.filter(m => !m.is_hidden).map((message, index) => {
          // Missing-info messages are rendered in the input slot (below), not in the stream
          if (message.role === "missing-info") return null;

          const isAssistant   = message.role === "assistant";
          const isLastMessage = index === messages.length - 1;
          const isLastAssistant = isAssistant && !messages.slice(index + 1).some(m => m.role === "assistant");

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
                  <div className="space-y-2 group/msg">
                    <div
                      className={cn(
                        "relative rounded-2xl border border-primary/10 bg-gradient-to-br from-primary/[0.045] via-background to-background text-foreground px-5 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_16px_-8px_rgba(99,102,241,0.18)] transition-shadow duration-200 hover:shadow-[0_2px_4px_rgba(0,0,0,0.05),0_8px_24px_-10px_rgba(99,102,241,0.25)] text-sm leading-relaxed break-words",
                        // Headings
                        "[&_h1]:mt-3 [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-semibold",
                        "[&_h2]:mt-3 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold",
                        "[&_h3]:mt-2 [&_h3]:mb-1.5 [&_h3]:text-sm [&_h3]:font-semibold",
                        "[&_h4]:mt-2 [&_h4]:mb-1 [&_h4]:text-sm [&_h4]:font-semibold",
                        // Paragraphs
                        "[&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0",
                        // Inline emphasis
                        "[&_strong]:font-semibold [&_strong]:text-foreground",
                        "[&_em]:italic",
                        // Links
                        "[&_a]:text-primary [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-2 [&_a]:decoration-primary/40 hover:[&_a]:decoration-primary",
                        // Lists
                        "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5",
                        "[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5",
                        "[&_li]:my-0.5 [&_li]:marker:text-primary/60",
                        // Blockquote
                        "[&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-primary/50 [&_blockquote]:bg-primary/[0.05] [&_blockquote]:rounded-r-md [&_blockquote]:py-1.5 [&_blockquote]:px-3 [&_blockquote]:not-italic [&_blockquote]:text-foreground/85",
                        // Inline code
                        "[&_code]:bg-muted [&_code]:text-primary [&_code]:rounded [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.85em] [&_code]:font-mono [&_code]:font-medium",
                        // Code blocks (CodeBlock component already styles itself; reset code inside <pre>)
                        "[&_pre]:my-2 [&_pre]:bg-muted/40 [&_pre]:border [&_pre]:border-border/60 [&_pre]:rounded-lg [&_pre]:p-3 [&_pre]:overflow-x-auto",
                        "[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-foreground [&_pre_code]:text-[0.85em]",
                        // Tables
                        "[&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_table]:overflow-hidden [&_table]:rounded-lg [&_table]:border [&_table]:border-border/60 [&_table]:bg-background [&_table]:text-sm",
                        "[&_thead]:bg-muted/60",
                        "[&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:text-[11px] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wide [&_th]:text-muted-foreground [&_th]:border-b [&_th]:border-border/60",
                        "[&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_td]:border-t [&_td]:border-border/40 [&_td]:text-sm [&_td]:text-foreground/90",
                        "[&_tbody_tr]:transition-colors hover:[&_tbody_tr]:bg-muted/30",
                        // Horizontal rule
                        "[&_hr]:my-3 [&_hr]:border-border/50",
                        // Images
                        "[&_img]:rounded-lg [&_img]:my-2 [&_img]:max-w-full",
                        // Entrance animation
                        "animate-[fadeInUp_280ms_cubic-bezier(0.16,1,0.3,1)]"
                      )}
                    >
                      {message.content === "..." ? (
                        <div className="flex items-center gap-2 py-1">
                          <style>{`
                            @keyframes dl-dot-local {
                              0%, 80%, 100% { opacity: 0.2; transform: translateY(0) scale(0.8); }
                              40%           { opacity: 1;   transform: translateY(-1px) scale(1.1); }
                            }
                            @keyframes dl-shimmer-local {
                              0%, 100% { opacity: 0.55; }
                              50%      { opacity: 1; }
                            }
                          `}</style>
                          <DalendaLogoBreathe size={20} className="text-primary" />
                          <span
                            className="text-sm font-medium text-primary"
                            style={{ animation: "dl-shimmer-local 5s ease-in-out infinite" }}
                          >
                            {t("ai_chat.thinking", "Dalenda réfléchit")}
                          </span>
                          <span className="inline-flex items-center gap-0.5wd" aria-hidden="true">
                            {[0, 1, 2].map((i) => (
                              <span
                                key={i}
                                className="inline-block rounded-full bg-primary"
                                style={{
                                  marginTop: 5,
                                  marginRight: 2,
                                  width: 1.5,
                                  height: 1.5,
                                  animation: "dl-dot-local 1.4s ease-in-out infinite",
                                  animationDelay: `${i * 0.18}s`,
                                }}
                              />
                            ))}
                          </span>
                        </div>
                      ) : (
                        // AFTER
(() => {
  // Structured "email sent" reply → render as a dedicated card.
  const email = parseEmailSentMessage(message.content);
  if (email) {
    return (
      <div className="space-y-3">
        <EmailSentCard data={email} />
        {email.trailing && (
          <Markdown className="text-sm text-muted-foreground">
            {email.trailing}
          </Markdown>
        )}
      </div>
    );
  }

  // Split on 📌 markers — everything from 📌 to end of line is a tag segment
  const parts = message.content.split(/(📌[^\n]*)/g);
  return (
    <div className="space-y-2">
      {parts.map((part, i) => {
        if (part.startsWith("📌")) {
          // Strip 📌 (a surrogate pair: 2 UTF-16 units, not 1) — using .slice(1) leaves an orphan
          // half-surrogate that some browsers render as a "?" / replacement glyph.
          const inner = part.replace(/^📌\s*/u, "").trim();
          const dashIdx = inner.search(/\s[—–-]\s/); // handle —, –, or -
          // Strip any trailing "?" / "?" / "؟" so the indicator doesn't show punctuation
          const stripQuestionMark = (s: string) => s.replace(/[?？؟]+\s*$/u, "").trim();
          const tagName = stripQuestionMark(dashIdx !== -1 ? inner.slice(0, dashIdx).trim() : inner);
          const question = stripQuestionMark(dashIdx !== -1 ? inner.slice(dashIdx).replace(/^\s*[—–-]\s*/, "").trim() : "");
          return (
            <span
              key={i}
              className="group relative inline-flex items-center gap-1 cursor-help rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 text-xs font-semibold text-primary mx-1 align-middle"
            >
              <span>📌</span>
              <span>{renderInlineBold(tagName)}</span>
              {question && (
                <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[220px] rounded-lg bg-popover border border-primary/20 shadow-md px-3 py-2 text-xs text-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-50 text-center leading-snug whitespace-normal">
                  {renderInlineBold(question)}
                </span>
              )}
            </span>
          );
        }
        // ✂️ Key fix: trim trailing whitespace/dashes that bleed after a tag segment
        const cleaned = part.trimEnd();
        return cleaned ? <Markdown key={i} className="inline">{cleaned}</Markdown> : null;
      })}
    </div>
  );
})()
                      )}
                    </div>
                    {/* Tones */}
                    {message.tones && message.tones.length > 0 && (
                      <div className="flex items-center gap-1.5 px-1 flex-wrap text-[10px] text-muted-foreground">
                        {message.tones.map((toneId) => {
                          const tone = allToneDefs.find((td) => td.id === toneId);
                          if (!tone) return null;
                          return (
                            <span key={toneId} className="inline-flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-medium">
                              <span>{tone.icon}</span>
                              {tone.title}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <MessageActions
                      className={cn(
                        "flex gap-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100",
                        "opacity-100"
                      )}
                    >
                      <MessageAction tooltip={t("ai_chat.copy")} delayDuration={100}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="rounded-full"
                          onClick={() => {
                            if (navigator.clipboard?.writeText) {
                              navigator.clipboard.writeText(message.content);
                            } else {
                              const ta = document.createElement("textarea");
                              ta.value = message.content;
                              ta.style.position = "fixed";
                              ta.style.opacity = "0";
                              document.body.appendChild(ta);
                              ta.select();
                              document.execCommand("copy");
                              document.body.removeChild(ta);
                            }
                            toast.success(t("ai_chat.copied", "Copié !"));
                          }}
                        >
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
                      <MessageAction tooltip={t("ai_chat.regenerate", "Régénérer")} delayDuration={100}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="rounded-full gap-1 px-2 h-7 text-xs text-muted-foreground"
                              disabled={isStreaming}
                            >
                              {(() => {
                                const msgModelId = message.modelUsed || message.modelId || selectedModelId;
                                const msgModel = AI_MODELS.find((m) => m.id === msgModelId);
                                return (
                                  <>
                                    {getLLMIcon(msgModelId, 14) || <RefreshCwIcon className="size-3.5" />}
                                    <span className="max-w-[80px] truncate">
                                      {msgModel?.name ?? msgModelId ?? t("ai_chat.regenerate", "Régénérer")}
                                    </span>
                                    <ChevronDownIcon className="size-3 opacity-60" />
                                  </>
                                );
                              })()}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="w-48">
                            {/* Show which model was used — non-clickable info row */}
                            <div className="flex items-center gap-2 px-2 py-1.5">
                              {(() => {
                                const msgModelId = message.modelUsed || message.modelId || selectedModelId;
                                const msgModel = AI_MODELS.find((m) => m.id === msgModelId);
                                return (
                                  <>
                                    {getLLMIcon(msgModelId, 12)}
                                    <span className="text-[11px] text-muted-foreground truncate">
                                      {msgModel?.name ?? msgModelId}
                                    </span>
                                    <span className="ml-auto text-[10px] text-muted-foreground/60 shrink-0">utilisé</span>
                                  </>
                                );
                              })()}
                            </div>
                            <DropdownMenuSeparator />
                            {/* Regenerate with same model */}
                            <DropdownMenuItem onClick={() => regenerateResponse(index)}>
                              {(() => {
                                const msgModelId = message.modelUsed || message.modelId || selectedModelId;
                                const msgModel = AI_MODELS.find((m) => m.id === msgModelId);
                                return (
                                  <>
                                    {getLLMIcon(msgModelId, 14, "mr-2")}
                                    {t("ai_chat.regenerate_same", "Régénérer")} {msgModel ? `(${msgModel.name})` : ""}
                                  </>
                                );
                              })()}
                            </DropdownMenuItem>
                            {/* Regenerate with a different model */}
                              {AI_MODELS.filter(m => m.id !== (message.modelUsed || message.modelId || selectedModelId)).map((m) => (
                              <DropdownMenuItem key={m.id} onClick={() => regenerateResponse(index, m.id)}>
                                {getLLMIcon(m.id, 14, "mr-2")}
                                {m.name}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </MessageAction>
                    </MessageActions>
                    {/* Missing info — button to open dialog */}
                  </div>
                ) : message.answerTags && message.answerTags.length > 0 ? (
                  <div className="flex flex-col items-end space-y-2">
                    {message.content && (
                      <MessageContent className="bg-primary text-primary-foreground inline-flex">
                        {message.content}
                      </MessageContent>
                    )}
                  <div className="flex flex-col items-end gap-1.5 overflow-visible w-full">

  {message.answerTags.map((tag, i) => {
    // Find the question for this tag from the previous assistant message
    const prevAssistant = messages.slice(0, index).reverse().find(m => m.role === "assistant");
    const question = (() => {
      if (!prevAssistant?.content) return "";
      const pinRegex = /📌\s*([^\s—–-]+)\s*[—–-]\s*([^\n📌]+)/g;
      let match;
      while ((match = pinRegex.exec(prevAssistant.content)) !== null) {
        if (match[1].trim() === tag.key) return match[2].trim();
      }
      return "";
    })();
    const isMultiline = /\r|\n/.test(tag.value);

    return (
      <span
        key={i}
        className={cn(
          "group relative cursor-help bg-primary text-primary-foreground text-sm font-medium max-w-full text-left",
          isMultiline
            ? "block rounded-2xl px-4 py-2.5 whitespace-pre-wrap break-words leading-relaxed"
            : "inline-flex items-center gap-1.5 rounded-full px-3 py-1"
        )}
      >
        {tag.value}
        {question && (
          <span className="pointer-events-none absolute bottom-full right-0 mb-2 w-max max-w-[220px] rounded-lg bg-popover border border-primary/20 shadow-md px-3 py-2 text-xs text-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-50 text-right leading-snug whitespace-normal">
            {question}
          </span>
        )}
      </span>
    );
  })}
</div>
                  </div>
                ) : message?.files && message.files.length > 0 ? (
                  <div className="flex flex-col items-end space-y-2">
                    {message.content && (
                      <MessageContent className="bg-primary text-primary-foreground inline-flex">
                        {message.content}
                      </MessageContent>
                    )}
                    <div className="flex flex-wrap justify-end gap-2">
                      {message.files.map((file, i) => (
                        <FileListItem key={i} index={i} file={file} dismiss={false} />
                      ))}
                    </div>
                  </div>
                ) : editingMessageId === message.id ? (
                  /* ── Inline edit mode ── */
                  <div className="flex flex-col items-end gap-2 w-full max-w-[80%]">
                    <div className="w-full rounded-xl border border-primary/20 bg-background shadow-sm overflow-hidden">
                      <textarea
                        autoFocus
                        value={editingContent}
                        onChange={(e) => setEditingContent(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            setEditingMessageId(null);
                            setEditingContent("");
                          }
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            if (!editingContent.trim()) return;
                            const newContent = editingContent.trim();
                            setMessages((prev) => prev.map((m) => m.id === message.id ? { ...m, content: newContent } : m));
                            setEditingMessageId(null);
                            setEditingContent("");
                            const nextAssistantIdx = messages.findIndex((m, i) => i > index && m.role === "assistant");
                            if (nextAssistantIdx !== -1) {
                              setTimeout(() => regenerateResponse(nextAssistantIdx, undefined, { id: message.id, content: newContent }), 100);
                            }
                          }
                        }}
                        className="w-full bg-transparent px-3 py-2.5 text-sm outline-none resize-none min-h-[60px]"
                        rows={Math.min(6, editingContent.split("\n").length + 1)}
                      />
                      {/* Options bar */}
                      <div className="flex items-center justify-between border-t border-t-primary/20 px-2 py-1.5">
                        <div className="flex items-center gap-0.5">
                          {/* Search web */}
                          <Button
                            variant={searchEnabled ? "default" : "ghost"}
                            size="icon"
                            className={cn("size-7 rounded-lg", searchEnabled && "bg-primary hover:bg-primary/90 text-primary-foreground")}
                            onClick={() => setSearchEnabled(!searchEnabled)}
                          >
                            <GlobeIcon className="size-3.5" />
                          </Button>
                          {/* Model selector */}
                          <ModelSelector selectedId={selectedModelId} onChange={(id) => {
                            setSelectedModelId(id);
                            if (activeConversationId) updateConversation(activeConversationId, { modelId: id });
                          }} />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => { setEditingMessageId(null); setEditingContent(""); }}
                          >
                            {t("ai_chat.cancel", "Annuler")}
                          </Button>
                          <Button
                            size="sm"
                            className="h-7 px-3 text-xs"
                            disabled={!editingContent.trim()}
                            onClick={() => {
                              if (!editingContent.trim()) return;
                              const newContent = editingContent.trim();
                              setMessages((prev) => prev.map((m) => m.id === message.id ? { ...m, content: newContent } : m));
                              setEditingMessageId(null);
                              setEditingContent("");
                              const nextAssistantIdx = messages.findIndex((m, i) => i > index && m.role === "assistant");
                              if (nextAssistantIdx !== -1) {
                                setTimeout(() => regenerateResponse(nextAssistantIdx, undefined, { id: message.id, content: newContent }), 100);
                              }
                            }}
                          >
                            {t("ai_chat.save_and_resend", "Envoyer")}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <MessageContent className="bg-primary text-primary-foreground inline-block !whitespace-pre-wrap break-words text-start max-w-full">
                    {/*
                      Normalize Q/R answer payloads so each R: sits on its own line
                      directly under its Q:, and pairs are separated by a blank line.
                      Handles both the old inline format ("Q: q R: a Q: q R: a")
                      and the new newline format. Also decodes literal `\n` escapes
                      back to real newlines so multi-line answers (e.g. email body)
                      render with their paragraphs preserved.
                    */}
                    {message.content
                      .replace(/\\r\\n|\\n|\\r/g, "\n")
                      .replace(/\s+R:\s+/g, "\nR: ")
                      .replace(/(?:\n+|\s+)Q:\s+/g, "\n\nQ: ")
                      .replace(/^\s+/, "")}
                  </MessageContent>
                )}
                {/* User message actions */}
                {!isAssistant && editingMessageId !== message.id && <MessageActions className="flex justify-end gap-0 mt-1">
                  <MessageAction tooltip={t("ai_chat.copy")} delayDuration={100}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="rounded-full h-6 w-6"
                      onClick={() => {
                        if (navigator.clipboard?.writeText) {
                          navigator.clipboard.writeText(message.content);
                        }
                        toast.success(t("ai_chat.copied", "Copié"));
                      }}
                    >
                      <CopyIcon className="size-3" />
                    </Button>
                  </MessageAction>
                  <MessageAction tooltip={t("ai_chat.edit_message", "Modifier")} delayDuration={100}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="rounded-full h-6 w-6"
                      disabled={isStreaming}
                      onClick={() => {
                        setEditingMessageId(message.id);
                        setEditingContent(message.content);
                      }}
                    >
                      <PencilIcon className="size-3" />
                    </Button>
                  </MessageAction>
                  <MessageAction tooltip={t("ai_chat.resend", "Renvoyer")} delayDuration={100}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="rounded-full h-6 w-6"
                      disabled={isStreaming}
                      onClick={() => {
                        const nextAssistantIdx = messages.findIndex((m, i) => i > index && m.role === "assistant");
                        if (nextAssistantIdx !== -1) regenerateResponse(nextAssistantIdx);
                      }}
                    >
                      <SendIcon className="size-3" />
                    </Button>
                  </MessageAction>
                </MessageActions>}
              </div>
            </Message>
          );
        })}

      </ChatContainer>

      <div className="fixed right-4 bottom-4">
        <PromptScrollButton
          containerRef={containerRef}
          scrollRef={bottomRef}
          className="shadow-sm"
        />
      </div>

      {/* Welcome message */}
      {!isLoadingMessages && !isFirstResponse && messages.length === 0 && (
        <div className="mb-4 sm:mb-10">
          {isActiveConvEphemeral ? (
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
                className="mx-auto -mt-36 hidden w-72 md:block"
                style={{
                  transform: `scale(${isRecording ? (breathePhase === 1 ? 1.45 : 1.30) : 1})`,
                  transition: "transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)",
                  transformOrigin: "center bottom",
                }}
              >
                <div className="relative w-full pt-24">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{
                      width: "50px",
                      height: "50px",
                      background:
                        "radial-gradient(50% 50% at 50% 50%, #A240FF 0%, transparent 100%)",
                      filter: "blur(183.3px)",
                      zIndex: 0,
                    }}
                  />
                  <img
                    src="/icons/ChatImage.svg"
                    alt=""
                    aria-hidden="true"
                    className="relative w-full"
                    style={{ zIndex: 1 }}
                  />
                </div>
              </div>
              <h1 className="text-center text-xl leading-snug font-medium sm:text-2xl sm:leading-normal lg:text-4xl">
                {t("ai_chat.good_morning", { name: userFirstName })} <br /> {t("ai_chat.how_can_i_assist")}
              </h1>
            </>
          )}
        </div>
      )}

      {/* Missing-info card — rendered in the input slot */}
      {(() => {
        const miMsg = messages.find((m) => m.role === "missing-info" && m.missingInfo);
        if (!miMsg || !miMsg.missingInfo) return null;
        const items = miMsg.missingInfo;
        const total = items.length;
        const pageIdx = Math.min(missingInfoPage, total - 1);
        const current = items[pageIdx];
        const currentAnswer = missingInfoAnswers[current.field_name] ?? "";
        const isCustomAnswer =
          !!currentAnswer.trim() && !(current.suggestions ?? []).includes(currentAnswer);
        const isLastPage = pageIdx >= total - 1;

        const goNext = () => {
          if (isLastPage) {
            const answers = { ...missingInfoAnswers };
            setMissingInfoAnswers({});
            setMissingInfoPage(0);
            if (missingInfoResolveRef.current) {
              missingInfoResolveRef.current(answers);
              missingInfoResolveRef.current = null;
            }
          } else {
            setMissingInfoPage(pageIdx + 1);
          }
        };

        const cancelAll = () => {
          setMissingInfoAnswers({});
          setMissingInfoPage(0);
          setMessages((prev) => prev.filter((m) => m.id !== miMsg.id));
          missingInfoResolveRef.current = null;
          setIsStreaming(false);
        };

        return (
          <Card className="border-primary/20 py-3 gap-2 w-full">
            <CardHeader className="px-5 pb-1">
              <div className="flex items-center justify-between gap-3">
                <CardTitle className="text-[15px] font-semibold leading-6">
                  {renderInlineBold(current.question)}
                </CardTitle>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    disabled={pageIdx === 0}
                    onClick={() => setMissingInfoPage((p) => Math.max(0, p - 1))}
                    aria-label={t("ai_chat.previous", "Précédent")}
                  >
                    <ChevronLeftIcon className="h-4 w-4" />
                  </Button>
                  <span className="text-xs text-muted-foreground tabular-nums px-1 select-none">
                    {pageIdx + 1} {t("ai_chat.of", "sur")} {total}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    disabled={isLastPage}
                    onClick={() => setMissingInfoPage((p) => Math.min(total - 1, p + 1))}
                    aria-label={t("ai_chat.next", "Suivant")}
                  >
                    <ChevronRightIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 ml-1"
                    onClick={cancelAll}
                    aria-label={t("ai_chat.cancel", "Annuler")}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="px-3 pt-0 pb-1">
              {current.suggestions && current.suggestions.length > 0 && (
                <div className="flex flex-col">
                  {current.suggestions.map((s: string, j: number) => {
                    const isSelected = !isCustomAnswer && currentAnswer === s;
                    return (
                      <button
                        key={j}
                        type="button"
                        onClick={() => {
                          setMissingInfoAnswers((prev) => ({ ...prev, [current.field_name]: s }));
                          if (!isLastPage) setMissingInfoPage(pageIdx + 1);
                        }}
                        className={cn(
                          "group flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left transition-colors",
                          isSelected ? "bg-muted" : "hover:bg-muted/60"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums transition-colors",
                            isSelected
                              ? "bg-foreground text-background"
                              : "bg-muted-foreground/10 text-muted-foreground group-hover:bg-muted-foreground/20"
                          )}
                        >
                          {j + 1}
                        </span>
                        <span className="flex-1 text-sm text-foreground">{s}</span>
                        <ChevronRightIcon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-opacity",
                            isSelected
                              ? "opacity-100 text-muted-foreground"
                              : "opacity-0 group-hover:opacity-60 text-muted-foreground"
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>

            <div className="border-t border-border/60 mx-3" />

            <div className="flex items-center gap-2 px-4 py-2">
              <PencilIcon className="h-4 w-4 text-muted-foreground shrink-0" />
              <input
                type="text"
                value={currentAnswer}
                onChange={(e) =>
                  setMissingInfoAnswers((prev) => ({
                    ...prev,
                    [current.field_name]: e.target.value,
                  }))
                }
                placeholder={t("ai_chat.other_thing", "Autre chose")}
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    goNext();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    goNext();
                  }
                }}
              />
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 text-xs"
                onClick={goNext}
              >
                {isLastPage ? t("ai_chat.send", "Envoyer") : t("ai_chat.skip", "Passer")}
              </Button>
            </div>
          </Card>
        );
      })()}

      {/* Input box — hidden while a missing-info card is awaiting answers */}
      {!messages.some((m) => m.role === "missing-info") && (
      <div className="bg-primary/10 w-full rounded-2xl p-1 pt-0">
        <ToneBar conversationId={convId} localTones={tone} setLocalTones={setTone} />
        <Input
          value={prompt}
          onValueChange={setPrompt}
          onSubmit={canGenerate ? streamResponse : undefined}
          className="w-full overflow-hidden border-0 p-0 shadow-none"
        >
          {files.length > 0 && (
            <div className="flex flex-wrap gap-2 pb-2">
              {files.map((file, i) => (
                <FileListItem key={i} index={i} file={file} />
              ))}
            </div>
          )}

          <PromptInputTextarea placeholder={t("ai_chat.context_goal_audience")} className="min-h-auto p-3 text-sm sm:p-4 sm:text-base" disabled={!canGenerate} />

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


              {/* ── Cloud sharing toggle (hidden for ephemeral) ── */}
              {!isActiveConvEphemeral && (
                <PromptInputAction tooltip={activeConvCloudSharing ? t("ai_chat.cloud_sharing_on") : t("ai_chat.cloud_sharing_off")}>
                  <Button
                    variant={activeConvCloudSharing ? "default" : "ghost"}
                    size="icon"
                    className={cn(
                      "size-8 rounded-2xl",
                      activeConvCloudSharing &&  "bg-primary hover:bg-primary/90 text-primary-foreground"
                    )}
                    onClick={() => {
                      if (!activeConversationId) return;
                      const next = !activeConvCloudSharing;
                      updateConversation(activeConversationId, { cloudSharing: next });
                      const API = process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain";
                      fetch(`${API}/sessions/${activeConversationId}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json", Accept: "application/json" },
                        body: JSON.stringify({ save_data: next }),
                      })
                        .then((r) => { if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status }); })
                        .catch((err: unknown) => {
                          const code = Number((err as { code?: number })?.code);
                          if (code === 401) { window.location.href = "/dashboard/login"; return; }
                          // Revert optimistic update on failure.
                          updateConversation(activeConversationId, { cloudSharing: !next });
                          if (code === 403) toast.error(t("api_errors.access_denied"));
                          else if (code === 429) toast.error(t("api_errors.rate_limited"));
                          else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
                          else toast.error(t("ai_chat.cloud_sharing_update_failed", { defaultValue: "Échec de la mise à jour" }));
                        });
                    }}
                  >
                    {activeConvCloudSharing ? <CloudIcon className="size-4" /> : <CloudOffIcon className="size-4" />}
                  </Button>
                </PromptInputAction>
              )}

              {/* ── Model selector ── */}
              <ModelSelector selectedId={selectedModelId} onChange={(id) => {
                setSelectedModelId(id);
                if (activeConversationId) updateConversation(activeConversationId, { modelId: id });
                // Regenerate with new model (stops current stream if active)
                const hasAssistantMessage = messages.some(m => m.role === "assistant");
                if (hasAssistantMessage) {
                  regenerateResponse(undefined, id);
                }
              }} />
                            {/* ── Source toggle: Internet search vs Shared files ── */}
              <div className="flex items-center gap-2 px-1">
                <span className="text-xs sm:text-sm transition-colors whitespace-nowrap text-foreground font-medium">
                  {t("ai_chat.source_internet", "Internet search")}
                </span>
                <Switch
                  checked={!searchEnabled}
                  onCheckedChange={(checked) => setSearchEnabled(!checked)}
                  aria-label={t("ai_chat.source_toggle_aria", "Toggle between internet search and shared files")}
                  className="data-[state=checked]:bg-primary data-[state=unchecked]:bg-primary dark:data-[state=unchecked]:bg-primary"
                />
                <span className="text-xs sm:text-sm transition-colors whitespace-nowrap text-foreground font-medium">
                  {t("ai_chat.source_shared_files", "Shared files")}
                </span>
                <PromptInputAction tooltip={t("ai_chat.shared_files_info", "Dalenda will search in connectors. If local version, Dalenda will also search in locally shared files.")}>
                  <button
                    type="button"
                    aria-label={t("ai_chat.shared_files_info_aria", "More info about shared files")}
                    className="text-muted-foreground hover:text-foreground inline-flex size-5 items-center justify-center rounded-full transition-colors"
                  >
                    <InfoIcon className="size-3.5" />
                  </button>
                </PromptInputAction>
              </div>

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
              {canGenerate && (
                <PromptInputAction tooltip={isStreaming ? t("ai_chat.stop") : t("ai_chat.send")}>
                  <Button
                    variant="default"
                    size="icon"
                    className="size-8 rounded-full"
                    data-send-btn
                    onClick={streamResponse}
                    disabled={!prompt.trim()}
                  >
                    {isStreaming ? <SquareIcon /> : <ArrowUpIcon />}
                  </Button>
                </PromptInputAction>
              )}
            </div>
          </PromptInputActions>
        </Input>
      </div>
      )}

      {/* Suggestions */}
      {!isLoadingMessages && !isFirstResponse && messages.length === 0 && (
        <div className="relative flex w-full flex-col items-center justify-center space-y-2">
          <div className="top-0 left-0 w-full sm:absolute sm:h-[70px]">
            {!quickActionsLoaded ? (
              /* ── Loading suggestions ── */
              <div className="flex w-full items-center justify-center gap-2 py-4">
                <span className="flex gap-0.5">
                  {[0,1,2].map(i => (
                    <span key={i} className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </span>
                <span className="text-xs text-muted-foreground">{t("ai_chat.loading_suggestions", "Chargement des suggestions...")}</span>
              </div>
            ) : quickActions.length > 0 ? (
              /* ── API quick actions ── */
              showCategorySuggestions && activeCategoryData && "category_id" in activeCategoryData ? (
                <div className="flex w-full flex-col space-y-1">
                  {loadingCategorySuggestions ? (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                      <span className="flex gap-0.5">
                        {[0,1,2].map(i => (
                          <span key={i} className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                        ))}
                      </span>
                      {t("ai_chat.loading_suggestions", "Chargement des suggestions...")}
                    </div>
                  ) : categorySuggestions.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 max-h-[120px] overflow-y-auto w-full">
                      {categorySuggestions.slice(0, 6).map((suggestion, i) => (
                        <Suggestion
                          key={i}
                          size="sm"
                          onClick={() => {
                            setPrompt(suggestion.prompt);
                            setActiveCategory("");
                            setCategorySuggestions([]);
                          }}
                          className="text-xs"
                        >
                          {suggestion.label ?? suggestion.prompt}
                        </Suggestion>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground py-2">
                      {t("ai_chat.no_suggestions", "Aucune suggestion disponible")}
                    </p>
                  )}
                  <button
                    onClick={() => { setActiveCategory(""); setCategorySuggestions([]); }}
                    className="text-xs text-muted-foreground hover:text-foreground mt-1"
                  >
                    ← {t("ai_chat.back", "Retour")}
                  </button>
                </div>
              ) : (
                <div className="relative flex w-full flex-wrap items-stretch justify-start gap-1.5 sm:gap-2">
                  {quickActions.slice(0, 4).map((qa) => (
                    <Suggestion
                      key={qa.category_id}
                      size="sm"
                      onClick={async () => {
                        setActiveCategory(qa.label);
                        setPrompt("");
                        setCategorySuggestions([]);
                        setLoadingCategorySuggestions(true);
                        try {
                          const lang = i18n.language || "fr";
                          const modelPref = selectedModelId === "dalenda-ia" ? "openai/gpt-oss-120b" : selectedModelId;
                          const res = await fetch(`${process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain"}/quick-actions/${qa.category_id}?model_preference=${modelPref}&lang=${lang}`);
                          if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });
                          const data = await res.json();
                          const rawItems: unknown[] = data?.data?.suggestions ?? [];
                          const suggestions: PromptObject[] = rawItems.map((item) => {
                            if (typeof item === "string") return { prompt: item };
                            if (typeof item === "object" && item !== null) {
                              const obj = item as Record<string, unknown>;
                              return {
                                label: obj.label != null ? String(obj.label) : undefined,
                                prompt: obj.prompt != null ? String(obj.prompt) : String(obj.label ?? ""),
                              };
                            }
                            return { prompt: String(item) };
                          });
                          setCategorySuggestions(suggestions);
                        } catch (err: unknown) {
                          const code = Number((err as { code?: number })?.code);
                          if (code === 401) {
                            window.location.href = "/dashboard/login";
                            return;
                          }
                          if (code === 403) toast.error(t("api_errors.access_denied"));
                          else if (code === 429) toast.error(t("api_errors.rate_limited"));
                          else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
                          else toast.error(t("api_errors.suggestions_load_failed"));
                          setActiveCategory("");
                        } finally {
                          setLoadingCategorySuggestions(false);
                        }
                      }}
                      className="text-xs sm:text-sm"
                    >
                      <SparklesIcon className="size-3 shrink-0" />
                      {qa.label}
                    </Suggestion>
                  ))}
                </div>
              )
            ) : null}
          </div>

        </div>
      )}

      {/* AI disclaimer — always visible. Extra top margin while suggestions
          are showing (their inner wrapper is sm:absolute sm:h-[70px] and would
          otherwise overlap), tighter spacing once a chat is in progress. */}
      <p
        className={cn(
          "w-full mx-auto text-center text-[14px] leading-5 text-muted-foreground whitespace-nowrap",
          messages.length === 0 ? "mt-4 sm:mt-8" : "-mt-4"
        )}
        style={{ fontFamily: "'Outfit', sans-serif" }}
      >
        {t(
          "ai_chat.ai_disclaimer",
          "Dalenda is an AI. It can make mistakes, so please double-check its output."
        )}
      </p>

      {/* Missing info dialog */}
    </div>
  );
}
