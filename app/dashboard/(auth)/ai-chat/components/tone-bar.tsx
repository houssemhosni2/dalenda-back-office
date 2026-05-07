"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ChevronDown,
  PlusIcon,
  Settings2,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Input as ShadInput } from "@/components/ui/input";

import { useAIChatV2Store, personnaliserToApiPreferences, apiPreferencesToPersonnaliser, type PersonnaliserConfig, type CustomPromptType } from "../useAIChatV2Store";
import { PersonnaliserView, DEFAULT_PERSONNALISER } from "./folder-prompt-modal";

const TYPE_EMOJI: Record<string, string> = {
  mail:             "✉️",
  sparkles:         "🎨",
  cpu:              "⚙️",
  "book":           "📚",
  megaphone:        "📣",
  "chart":          "📊",
  "chat":           "💬",
  scale:            "⚖️",
  "file-text":      "📄",
  lightbulb:        "💡",
  heart:            "❤️",
  zap:              "⚡",
  globe:            "🌍",
  code:             "💻",
  briefcase:        "💼",
  "graduation-cap": "🎓",
  "shield-check":   "🛡️",
  users:            "👥",
  palette:          "🎨",
  settings:         "⚙️",
  "book-open":      "📚",
  "bar-chart-3":    "📊",
  "message-circle": "💬",
};

const DEFAULT_PREFERENCES: CustomPromptType["preferences"] = {
  tone_id: null,
  style_id: null,
  format_id: null,
  language_id: null,
  evidence_ids: [],
  forbidden_terms: [],
  perspectives_ids: [],
  mandatory_keywords: [],
};

export function ToneBar({
  conversationId: propConvId,
  localTones,
  setLocalTones,
}: {
  conversationId?: string | null;
  localTones?: string[];
  setLocalTones?: (tones: string[]) => void;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [open, setOpen] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [customizingToneId, setCustomizingToneId] = useState<string | number | null>(null);
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("file-text");
  const [newCreatePerso, setNewCreatePerso] = useState<PersonnaliserConfig>({ ...DEFAULT_PERSONNALISER });
  const {
    activeConversationId: storeConvId,
    folders,
    folderPromptConfigs,
    getConversationFolder,
    updateConversation,
    standaloneConversations,
    apiPromptTypes,
    apiPromptTypesLoaded,
    customPromptTypes,
    addCustomPromptType,
    updateCustomPromptType,
    deleteCustomPromptType,
    tonePersonnaliserConfigs,
    setTonePersonnaliserConfig,
  } = useAIChatV2Store();
  const activeConversationId = propConvId ?? storeConvId;

  const API = process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain";

  const allTypes: CustomPromptType[] = [...apiPromptTypes, ...customPromptTypes];

  // ── Handlers (same as folder-prompt-modal) ─────────────────────────────────

  const handleAddType = async () => {
    if (!newName.trim()) return;
    const name = newName.trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
    const summary = getPersoSummary(newCreatePerso);
    const apiPrefs = personnaliserToApiPreferences(newCreatePerso);
    try {
      const res = await fetch(`${API}/chat-tones/?lang=${encodeURIComponent(lang)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name,
          label: newName.trim(),
          description: summary || newName.trim(),
          icon: newIcon || "file-text",
          default_confidence: 3,
          preferences: apiPrefs,
        }),
      });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status });
      const json = await res.json();
      const created = json?.data ?? json;
      const newType: CustomPromptType = {
        id: created.id ?? `cpt-${Date.now().toString(36)}`,
        name: created.name ?? name,
        label: created.label ?? newName.trim(),
        description: created.description ?? summary ?? newName.trim(),
        icon: created.icon ?? newIcon ?? "file-text",
        default_confidence: created.default_confidence ?? 3,
        preferences: created.preferences ?? { ...DEFAULT_PREFERENCES },
        is_system: false,
      };
      addCustomPromptType(newType);
    } catch (err: unknown) {
      const code = Number((err as { code?: number })?.code);
      if (code === 401) {
        window.location.href = "/dashboard/login";
        return;
      }
      if (code === 403) toast.error(t("api_errors.access_denied"));
      else if (code === 429) toast.error(t("api_errors.rate_limited"));
      else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
      else toast.error(t("api_errors.tone_create_failed"));
      const newId = `cpt-${Date.now().toString(36)}`;
      addCustomPromptType({ id: newId, name, label: newName.trim(), description: summary || newName.trim(), icon: newIcon || "file-text", default_confidence: 3, preferences: { ...DEFAULT_PREFERENCES }, is_system: false });
    }
    setNewName(""); setNewIcon("file-text"); setNewCreatePerso({ ...DEFAULT_PERSONNALISER }); setShowCreate(false);
  };

  const handleUpdateType = (typeId: string | number, updates: Partial<Omit<CustomPromptType, "id">>) => {
    updateCustomPromptType(typeId, updates);
    const current = allTypes.find((t) => t.id === typeId);
    if (!current) return;
    const updated = { ...current, ...updates };
    fetch(`${API}/chat-tones/${typeId}?lang=${encodeURIComponent(lang)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name: updated.name,
        label: updated.label,
        description: updated.description,
        icon: updated.icon,
        default_confidence: updated.default_confidence,
        preferences: updated.preferences,
      }),
    })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
      })
      .catch((err: unknown) => {
        const code = Number((err as { code?: number })?.code);
        if (code === 401) {
          window.location.href = "/dashboard/login";
          return;
        }
        if (code === 403) toast.error(t("api_errors.access_denied"));
        else if (code === 429) toast.error(t("api_errors.rate_limited"));
        else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
        else toast.error(t("api_errors.tone_update_failed"));
      });
  };

  const handleDeleteType = (typeId: string | number) => {
    fetch(`${API}/chat-tones/${typeId}`, {
      method: "DELETE",
      headers: { Accept: "application/json" },
    })
      .then((r) => {
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status });
      })
      .catch((err: unknown) => {
        const code = Number((err as { code?: number })?.code);
        if (code === 401) {
          window.location.href = "/dashboard/login";
          return;
        }
        if (code === 403) toast.error(t("api_errors.access_denied"));
        else if (code === 429) toast.error(t("api_errors.rate_limited"));
        else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
        else toast.error(t("api_errors.tone_delete_failed"));
      });
    deleteCustomPromptType(typeId);
  };

  // ── Helpers ────────────────────────────────────────────────────────────────

  const getTypePerso = (typeId: string | number): PersonnaliserConfig => {
    const saved = tonePersonnaliserConfigs[String(typeId)];
    if (saved) return saved;
    const tp = allTypes.find((t) => t.id === typeId);
    if (tp?.preferences) return apiPreferencesToPersonnaliser(tp.preferences as any);
    return { ...DEFAULT_PERSONNALISER };
  };

  const getPersoSummary = (cfg: PersonnaliserConfig) => {
    const parts: string[] = [];
    if (cfg.ton.length > 0) parts.push(cfg.ton.join(", "));
    if (cfg.style.length > 0) parts.push(cfg.style.join(", "));
    if (cfg.format.length > 0) parts.push(cfg.format.join(", "));
    if (cfg.preuves.length > 0) parts.push(cfg.preuves.join(", "));
    if (cfg.perspectives.length > 0) parts.push(cfg.perspectives.join(", "));
    return parts.join(" · ");
  };

  // ── Conversation tone logic ────────────────────────────────────────────────

  const allConvs = [
    ...standaloneConversations,
    ...folders.flatMap((f) => [...f.conversations, ...f.subFolders.flatMap((sf) => sf.conversations)]),
  ];
  const conv = allConvs.find((c) => c.id === activeConversationId);
  const isDraftSession = !conv || !activeConversationId || activeConversationId === "0";
  const convTones = (isDraftSession ? (localTones ?? []) : (conv?.tones ?? [])).map(String);

  const folderInfo = activeConversationId ? getConversationFolder(activeConversationId) : null;
  const folderConfig = folderInfo ? folderPromptConfigs[folderInfo.folderId] : null;
  const folderName = folderInfo ? folders.find((f) => f.id === folderInfo.folderId)?.name : null;

  // Lazily fetch the folder's repo-preferences the first time we see a conversation in
  // a folder whose preferences haven't been loaded yet. One call per folder, on-demand.
  const fetchedFolderPrefsRef = useRef<Set<string>>(new Set());
  const folderIdForPrefs = folderInfo?.folderId ?? null;
  const folderHasLoadedType = folderConfig?.type != null;
  useEffect(() => {
    if (!folderIdForPrefs) return;
    if (folderHasLoadedType) return;
    if (fetchedFolderPrefsRef.current.has(folderIdForPrefs)) return;
    fetchedFolderPrefsRef.current.add(folderIdForPrefs);
    fetch(`${API}/repo-preferences/${folderIdForPrefs}`, { headers: { Accept: "application/json" } })
      .then((r) => {
        if (r.status === 401) { window.location.href = "/dashboard/login"; return null; }
        return r.ok ? r.json() : null;
      })
      .then((json) => {
        const data = json?.data ?? json;
        if (!data) return;
        const type = data.tone_id != null ? data.tone_id : (data.preset_name ?? null);
        if (type == null) return;
        const confidence = typeof data.confidence_index === "number" ? data.confidence_index : 3;
        useAIChatV2Store.setState((st) => ({
          folderPromptConfigs: {
            ...st.folderPromptConfigs,
            [folderIdForPrefs]: {
              ...(st.folderPromptConfigs[folderIdForPrefs] ?? {}),
              type,
              confidence,
            },
          },
        }));
      })
      .catch(() => {});
  }, [folderIdForPrefs, folderHasLoadedType, API]);

  // Inherited tones from folder config — only used when the conversation has no tone of its own.
  const convHasOwnTone = convTones.some((t) => !t.startsWith("!"));
  const inheritedAsIds: string[] = (!convHasOwnTone && folderConfig?.type != null)
    ? [String(folderConfig.type)]
    : [];

  const excludedTones = convTones.filter((ct) => ct.startsWith("!")).map((ct) => ct.slice(1));
  const mergedTones = [...new Set([...inheritedAsIds, ...convTones])];
  const effectiveTones = mergedTones.filter((ct) => !ct.startsWith("!") && !excludedTones.includes(ct));

  const syncSessionTone = (sessionId: string, toneIdNumeric: number | null) => {
    if (!sessionId || sessionId === "0") return;
    fetch(`${API}/sessions/${sessionId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ tone_id: toneIdNumeric }),
    })
      .then((r) => { if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { code: r.status }); })
      .catch((err: unknown) => {
        const code = Number((err as { code?: number })?.code);
        if (code === 401) { window.location.href = "/dashboard/login"; return; }
        if (code === 403) toast.error(t("api_errors.access_denied"));
        else if (code === 429) toast.error(t("api_errors.rate_limited"));
        else if (code === 502 || code === 503 || code === 504) toast.error(t("api_errors.service_unavailable"));
        else toast.error(t("api_errors.tone_update_failed"));
      });
  };

  const toggleTone = (toneId: string | number) => {
    const id = String(toneId);
    const isActive = effectiveTones.includes(id);
    if (isActive) {
      const exclusions = inheritedAsIds.includes(id) ? [`!${id}`] : [];
      if (isDraftSession) {
        setLocalTones?.(exclusions);
      } else if (activeConversationId) {
        updateConversation(activeConversationId, { tones: exclusions });
        syncSessionTone(activeConversationId, null);
      }
    } else {
      const exclusions = inheritedAsIds.filter((i) => i !== id).map((i) => `!${i}`);
      const newTones = inheritedAsIds.includes(id) ? exclusions : [...exclusions, id];
      if (isDraftSession) {
        setLocalTones?.(newTones);
      } else if (activeConversationId) {
        updateConversation(activeConversationId, { tones: newTones });
      }
      // Apply the tone's default_confidence and preferences
      const tp = allTypes.find((t) => String(t.id) === id);
      if (tp) {
        if (tp.preferences) {
          const perso = apiPreferencesToPersonnaliser(tp.preferences as any);
          setTonePersonnaliserConfig(id, perso);
        }
      }
      if (!isDraftSession && activeConversationId) {
        syncSessionTone(activeConversationId, typeof toneId === "number" ? toneId : null);
      }
    }
  };

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto px-3 py-1.5 sm:px-4 sm:py-2">
      <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setShowCreate(false); setCustomizingToneId(null); } }}>
        <PopoverTrigger asChild>
          <button className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] sm:text-xs transition-colors cursor-pointer",
            effectiveTones.length > 0
              ? "bg-primary/10 text-foreground font-medium"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}>
            {effectiveTones.length > 0 ? (
              <>
                {(() => { const tp = allTypes.find((d) => String(d.id) === effectiveTones[0]); const emoji = tp ? TYPE_EMOJI[tp.icon] : null; return <span className="text-sm">{emoji ?? "✨"}</span>; })()}
                <span>{(() => { const d = allTypes.find((d) => String(d.id) === effectiveTones[0]); return d ? d.label : effectiveTones[0]; })()}</span>
                {inheritedAsIds.includes(effectiveTones[0]) && (
                  <span className="text-muted-foreground text-[10px]" title={folderName ? t("ai_chat.inherited_from") + " " + folderName : ""}>📁</span>
                )}
                {effectiveTones.length > 1 && (
                  <span className="text-muted-foreground">+{effectiveTones.length - 1}</span>
                )}
              </>
            ) : (
              <span>{t("ai_chat.select_tone")}</span>
            )}
            <ChevronDown className="ml-0.5 h-3 w-3" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[340px] p-2 sm:w-[420px]" align="start" side="top">
          {customizingToneId ? (
            <div>
              <div className="flex items-center gap-2 mb-2 px-1">
                <button onClick={() => setCustomizingToneId(null)} className="text-muted-foreground hover:text-foreground transition-colors">
                  <ChevronDown className="h-4 w-4 rotate-90" />
                </button>
                <span className="text-xs font-semibold">
                  {t("ai_chat.customize_link")} — {(() => { const d = allTypes.find((d) => d.id === customizingToneId); return d ? d.label : String(customizingToneId); })()}
                </span>
              </div>
              {/* Icon selector + name input */}
              {(() => {
                const tp = allTypes.find((t) => t.id === customizingToneId);
                const isEditable = true;
                const currentIcon = tp?.icon ?? "settings";
                const currentEmoji = TYPE_EMOJI[currentIcon] ?? "⚙️";
                return isEditable ? (
                  <div className="px-1 pb-2 flex items-center gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="flex h-9 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-background hover:bg-muted/50 transition-colors text-xl"
                        >
                          {currentEmoji}
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-auto p-2">
                        <div className="grid grid-cols-6 gap-1">
                          {Object.entries(TYPE_EMOJI).map(([key, emoji]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleUpdateType(customizingToneId, { icon: key })}
                              className={cn(
                                "flex h-8 w-8 items-center justify-center rounded-md text-xl transition-all",
                                currentIcon === key
                                  ? "bg-primary/10 ring-1 ring-primary/20"
                                  : "hover:bg-muted"
                              )}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </PopoverContent>
                    </Popover>
                    <ShadInput
                      value={tp?.label ?? ""}
                      onChange={(e) => handleUpdateType(customizingToneId, { label: e.target.value, name: e.target.value.trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "") })}
                      className="flex-1"
                      placeholder={t("ai_chat.tone_name")}
                    />
                  </div>
                ) : null;
              })()}
              <div className="max-h-[40vh] overflow-y-auto">
                <PersonnaliserView
                  config={getTypePerso(customizingToneId)}
                  onChange={(cfg) => {
                    setTonePersonnaliserConfig(String(customizingToneId), cfg);
                    const tp = allTypes.find((t) => t.id === customizingToneId);
                    if (tp && !tp.is_system) {
                      const apiPrefs = personnaliserToApiPreferences(cfg);
                      handleUpdateType(customizingToneId, { preferences: apiPrefs as any });
                    }
                  }}
                  compact
                />
              </div>
            </div>
          ) : !showCreate ? (
            <>
              {inheritedAsIds.length > 0 && folderName && (
                <div className="text-muted-foreground mb-2 flex items-center gap-1 px-1 text-[10px]">
                  <span>📁 {t("ai_chat.inherited_from")} <strong>{folderName}</strong></span>
                </div>
              )}
              {/* Loading state */}
              {!apiPromptTypesLoaded && (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              )}
              <div className="grid grid-cols-2 gap-1.5">
                {allTypes.map((type) => {
                  const isActive = effectiveTones.includes(String(type.id));
                  const isInherited = inheritedAsIds.includes(String(type.id));
                  const isEditable = true;
                  const emoji = TYPE_EMOJI[type.icon] ?? type.icon;
                  return (
                    <div
                      key={type.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleTone(type.id)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") toggleTone(type.id); }}
                      className={cn(
                        "group relative flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer",
                        isActive
                          ? "bg-primary/10 ring-primary/30 ring-1"
                          : "hover:bg-muted/60"
                      )}>
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0 select-none bg-primary/10 mt-0.5 text-lg">
                        {emoji}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-medium">{type.label}</span>
                          {isInherited && (
                            <span className="bg-muted text-muted-foreground rounded px-1 text-[9px]">📁</span>
                          )}
                        </div>
                        <span className="text-muted-foreground text-[10px] leading-tight">
                          {(() => { const s = getPersoSummary(getTypePerso(type.id)); return s || type.description; })()}
                        </span>
                      </div>
                      {/* Action buttons — only for non-system types */}
                      
                        <div className="absolute top-1 right-1 flex items-center gap-0.5 md:hidden md:group-hover:flex">
                          <button
                            onClick={(e) => { e.stopPropagation(); setCustomizingToneId(type.id); }}
                            className="rounded p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                            title={t("ai_chat.customize_link")}>
                            <Settings2 className="h-3 w-3" />
                          </button>
                          {!isEditable && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteType(type.id); }}
                            className="rounded p-0.5 text-destructive opacity-60 hover:opacity-100 cursor-pointer">
                            <X className="h-3 w-3" />
                          </button>)}
                        </div>
                      
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center justify-between border-t pt-2">
                <button
                  onClick={() => setShowCreate(true)}
                  className="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-1 text-[11px] hover:underline">
                  <PlusIcon className="h-3 w-3" />
                  {t("ai_chat.create_tone")}
                </button>
                {effectiveTones.length > 0 && (
                  <button
                    onClick={() => {
                      if (!activeConversationId) return;
                      const exclusions = inheritedAsIds.map((ct) => `!${ct}`);
                      updateConversation(activeConversationId, { tones: exclusions });
                      syncSessionTone(activeConversationId, null);
                      setOpen(false);
                    }}
                    className="text-muted-foreground hover:text-foreground cursor-pointer text-[11px] hover:underline">
                    {t("ai_chat.clear_tone")}
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-2 p-1">
              <div className="text-xs font-medium">{t("ai_chat.create_tone")}</div>
              <div className="flex gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="flex h-9 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-background hover:bg-muted/50 transition-colors text-xl"
                    >
                      {TYPE_EMOJI[newIcon] ?? "⚙️"}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-auto p-2">
                    <div className="grid grid-cols-6 gap-1">
                      {Object.entries(TYPE_EMOJI).map(([key, emoji]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setNewIcon(key)}
                          className={cn(
                            "flex h-8 w-8 items-center justify-center rounded-md text-xl transition-all",
                            newIcon === key
                              ? "bg-primary/10 ring-1 ring-primary/20"
                              : "hover:bg-muted"
                          )}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
                <ShadInput
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={t("ai_chat.tone_name")}
                  className="flex-1 text-xs"
                />
              </div>
              <div className="rounded-lg border border-border/50 bg-background overflow-hidden max-h-[40vh] overflow-y-auto">
                <PersonnaliserView config={newCreatePerso} onChange={setNewCreatePerso} compact />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => { setShowCreate(false); setNewName(""); setNewIcon("file-text"); setNewCreatePerso({ ...DEFAULT_PERSONNALISER }); }}>
                  {t("ai_chat.cancel")}
                </Button>
                <Button size="sm" onClick={handleAddType} disabled={!newName.trim()}>
                  {t("ai_chat.create")}
                </Button>
              </div>
            </div>
          )}
        </PopoverContent>
      </Popover>
      {effectiveTones.slice(1).map((toneId) => {
        const type = allTypes.find((d) => String(d.id) === toneId);
        if (!type) return null;
        const isInherited = inheritedAsIds.includes(toneId);
        const emoji = TYPE_EMOJI[type.icon] ?? type.icon;
        return (
          <Badge
            key={toneId}
            variant={isInherited ? "secondary" : "default"}
            className="shrink-0 cursor-pointer gap-1 text-[10px]"
            onClick={() => toggleTone(type.id)}>
            <span className="text-sm">{emoji}</span> {type.label}
            {isInherited && <span className="opacity-60">📁</span>}
            <X className="h-2.5 w-2.5" />
          </Badge>
        );
      })}
    </div>
  );
}
