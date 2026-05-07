"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import {
  Settings2,
  Pencil,
  Trash2,
  FolderPlus,
  FilePlus,
  MoreHorizontal,
  ChevronDown,
  CheckIcon,
  Plus,
  X,
  Mail,
  Palette,
  BookOpen,
  Megaphone,
  BarChart3,
  MessageCircle,
  Scale,
  Loader2,
  FileText,
  Lightbulb,
  Heart,
  Zap,
  Globe,
  Code,
  Briefcase,
  GraduationCap,
  ShieldCheck,
  Users,
  type LucideIcon,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";

import { useAIChatV2Store, getPreferenceOptions, setPreferenceOptions, personnaliserToApiPreferences, apiPreferencesToPersonnaliser, type PersonnaliserConfig, type CustomPromptType } from "../useAIChatV2Store";
import { allLanguages } from "@/hooks/use-preferred-language";
import i18n from "@/i18n";

// ─────────────────────────────────────────────────────────────────────────────
// Static data
// ─────────────────────────────────────────────────────────────────────────────

const _t = (key: string) => i18n.t(key);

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
const TYPE_EMOJI: Record<string, string> = {
  mail:             "✉️",
  sparkles:          "🎨",
  cpu:         "⚙️",
  "book":      "📚",
  megaphone:        "📣",
  "chart":    "📊",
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
};
const CONFIDENCE_LEVELS = [
  { level: 1, get label() { return _t("ai_chat.confidence_free"); },     idle: "bg-violet-50 text-violet-400 border-violet-100",  active: "bg-violet-200 text-violet-800 border-violet-300 ring-1 ring-violet-300" },
  { level: 2, get label() { return _t("ai_chat.confidence_flexible"); }, idle: "bg-amber-50  text-amber-400  border-amber-100",   active: "bg-amber-200  text-amber-800  border-amber-300  ring-1 ring-amber-300"  },
  { level: 3, get label() { return _t("ai_chat.confidence_neutral"); },  idle: "bg-muted/60  text-muted-foreground border-border", active: "bg-primary text-primary-foreground border-primary ring-1 ring-primary/50" },
  { level: 4, get label() { return _t("ai_chat.confidence_rigorous"); }, idle: "bg-blue-50   text-blue-400   border-blue-100",   active: "bg-blue-200   text-blue-800   border-blue-300   ring-1 ring-blue-300"   },
  { level: 5, get label() { return _t("ai_chat.confidence_factual"); },  idle: "bg-slate-50  text-slate-400  border-slate-100",  active: "bg-slate-700  text-white       border-slate-800  ring-1 ring-slate-600"  },
];

// Personnaliser data

export const DEFAULT_PERSONNALISER: PersonnaliserConfig = {
  ton: [], style: [], preuves: [], format: [],
  langue: "fr", perspectives: [],
  motsClesObligatoires: "", termesInterdits: "",
};

// ─────────────────────────────────────────────────────────────────────────────
// Small shared primitives
// ─────────────────────────────────────────────────────────────────────────────

/** Toggleable pill button — supports single-select when `single` is true */
function Pill({
  label,
  flag,
  isSelected,
  onClick,
}: {
  label: string;
  flag?: string;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      transition={{ duration: 0.08 }}
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all duration-150 leading-none",
        isSelected
          ? "border-primary bg-primary/8 text-primary font-semibold shadow-sm"
          : "border-border bg-background text-foreground hover:bg-muted/60 hover:border-muted-foreground/30"
      )}
    >
      {flag && <span className="mr-1">{flag}</span>}
      {label}
    </motion.button>
  );
}

/** Section with title + flex-wrap pill group */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        {title}
      </p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Personnaliser view
// ─────────────────────────────────────────────────────────────────────────────

interface PersonnaliserViewProps {
  config: PersonnaliserConfig;
  onChange: (cfg: PersonnaliserConfig) => void;
  compact?: boolean;
}

// ─── Language Dropdown (same design as navbar) ──────────────────────────────

const chatLanguageOptions = [...allLanguages];

function FlagImg({ country, size = 20 }: { country: string; size?: number }) {
  const h = Math.round(size * 0.75);
  return (
    <img
      src={`https://flagcdn.com/${size}x${h}/${country}.png`}
      srcSet={`https://flagcdn.com/${size * 2}x${h * 2}/${country}.png 2x`}
      width={size}
      height={h}
      alt={country.toUpperCase()}
      className="inline-block rounded-[2px] object-cover"
    />
  );
}

function LanguageDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (code: string) => void;
}) {
  const selected = chatLanguageOptions.find(
    (l) => l.code.toUpperCase() === value.toUpperCase()
  ) || chatLanguageOptions[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex w-full items-center gap-2.5 rounded-lg border border-border/70 bg-background px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50">
          <FlagImg country={selected.country} />
          <span className="flex-1 font-medium">
            {selected.label}
          </span>
          <span className="text-xs text-muted-foreground uppercase">
            {selected.code}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="max-h-60 w-[var(--radix-dropdown-menu-trigger-width)] overflow-y-auto"
      >
        {chatLanguageOptions.map((lang) => {
          const isActive = lang.code.toUpperCase() === value.toUpperCase();
          return (
            <DropdownMenuItem
              key={lang.code}
              onClick={() => onChange(lang.code)}
              className={cn(
                "flex items-center gap-2.5 cursor-pointer",
                isActive && "bg-accent"
              )}
            >
              <FlagImg country={lang.country} />
              <span className="font-medium text-sm">
                {lang.label}
              </span>
              <span className="text-xs text-muted-foreground uppercase ml-auto mr-1">
                {lang.code}
              </span>
              {isActive && (
                <CheckIcon className="h-3.5 w-3.5 text-primary" />
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Personnaliser View ─────────────────────────────────────────────────────

// Grouped preference options cache
type GroupedOptions = Record<string, { value: string; label: string }[]>;
let _groupedOptionsCache: GroupedOptions | null = null;
let _groupedOptionsCacheLang: string | null = null;
let _groupedOptionsFetching = false;

export function PersonnaliserView({ config, onChange, compact = false }: PersonnaliserViewProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { customTones } = useAIChatV2Store();
  const [options, setOptions] = useState<GroupedOptions | null>(
    _groupedOptionsCacheLang === lang ? _groupedOptionsCache : null,
  );
  const [loading, setLoading] = useState(_groupedOptionsCacheLang !== lang);

  useEffect(() => {
    if (_groupedOptionsCache && _groupedOptionsCacheLang === lang) { setOptions(_groupedOptionsCache); setLoading(false); return; }
    if (_groupedOptionsFetching) return;
    _groupedOptionsFetching = true;
    setLoading(true);
    const API = process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain";
    fetch(`${API}/preference-options/grouped?lang=${encodeURIComponent(lang)}`)
      .then((r) => {
        if (r.status === 401) {
          window.location.href = "/dashboard/login";
          throw Object.assign(new Error("Unauthorized"), { code: 401 });
        }
        return r.json();
      })
      .then((json) => {
        const data = json?.data ?? {};
        const grouped: GroupedOptions = {};
        const flat: { id: number; category: string; name: string; label: string }[] = [];
        for (const [cat, items] of Object.entries(data)) {
          grouped[cat] = (items as any[]).map((o) => ({ value: o.label, label: o.label }));
          for (const o of items as any[]) flat.push({ id: o.id, category: o.category, name: o.name, label: o.label });
        }
        _groupedOptionsCache = grouped;
        _groupedOptionsCacheLang = lang;
        setOptions(grouped);
        if (flat.length > 0 && getPreferenceOptions().length === 0) setPreferenceOptions(flat as any);
      })
      .catch(() => { setOptions({}); })
      .finally(() => { setLoading(false); _groupedOptionsFetching = false; });
  }, [lang]);

  const tonOptions = options?.tone ?? [];
  const styleOptions = options?.style ?? [];
  const preuvesOptions = options?.evidence ?? [];
  const formatOptions = options?.format ?? [];
  const perspectiveOptions = options?.perspective ?? [];
  const singleSelectKeys: Set<string> = new Set(["ton", "style", "format"]);
  const toggle = (key: keyof Pick<PersonnaliserConfig,"ton"|"style"|"preuves"|"format"|"perspectives">, value: string) => {
    const current = config[key] as string[];
    if (singleSelectKeys.has(key)) {
      onChange({ ...config, [key]: current.includes(value) ? [] : [value] });
    } else {
      onChange({
        ...config,
        [key]: current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value],
      });
    }
  };

  const setLangue = (code: string) => onChange({ ...config, langue: code });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
      <div className={cn("grid grid-cols-2", compact ? "gap-x-3 gap-y-2 px-3 py-2" : "gap-x-5 gap-y-4 px-5 py-4")}>
        {/* ── Left column ── */}
        <div className={compact ? "space-y-2" : "space-y-4"}>
          <Section title={t("ai_chat.section_tone")}>
            {tonOptions.map((opt) => (
              <Pill
                key={opt.value}
                label={opt.label}
                isSelected={config.ton.includes(opt.value)}
                onClick={() => toggle("ton", opt.value)}
              />
            ))}
            {customTones.map((ct) => (
              <Pill
                key={ct.id}
                label={ct.title}
                flag={ct.icon}
                isSelected={config.ton.includes(ct.title)}
                onClick={() => toggle("ton", ct.title)}
              />
            ))}
          </Section>

          <Section title={t("ai_chat.section_style")}>
            {styleOptions.map((opt) => (
              <Pill
                key={opt.value}
                label={opt.label}
                isSelected={config.style.includes(opt.value)}
                onClick={() => toggle("style", opt.value)}
              />
            ))}
          </Section>

          <Section title={t("ai_chat.section_evidence")}>
            {preuvesOptions.map((opt) => (
              <Pill
                key={opt.value}
                label={opt.label}
                isSelected={config.preuves.includes(opt.value)}
                onClick={() => toggle("preuves", opt.value)}
              />
            ))}
          </Section>
        </div>

        {/* ── Right column ── */}
        <div className={compact ? "space-y-2" : "space-y-4"}>
          <Section title={t("ai_chat.section_format")}>
            {formatOptions.map((opt) => (
              <Pill
                key={opt.value}
                label={opt.label}
                isSelected={config.format.includes(opt.value)}
                onClick={() => toggle("format", opt.value)}
              />
            ))}
          </Section>

          <Section title={t("ai_chat.section_language")}>
            <LanguageDropdown
              value={config.langue}
              onChange={setLangue}
            />
          </Section>

          <Section title={t("ai_chat.section_perspectives")}>
            {perspectiveOptions.map((opt) => (
              <Pill
                key={opt.value}
                label={opt.label}
                isSelected={config.perspectives.includes(opt.value)}
                onClick={() => toggle("perspectives", opt.value)}
              />
            ))}
          </Section>

          <div className="space-y-2 pt-0.5">
            <Input
              placeholder={t("ai_chat.mandatory_keywords")}
              value={config.motsClesObligatoires}
              onChange={(e) => onChange({ ...config, motsClesObligatoires: e.target.value })}
              className="h-8 text-xs border-border/70 placeholder:text-muted-foreground/60"
            />
            <Input
              placeholder={t("ai_chat.forbidden_terms")}
              value={config.termesInterdits}
              onChange={(e) => onChange({ ...config, termesInterdits: e.target.value })}
              className="h-8 text-xs border-border/70 placeholder:text-muted-foreground/60"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main modal
// ─────────────────────────────────────────────────────────────────────────────

export interface FolderPromptModalProps {
  folderId: string;
  folderName: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onRename?: () => void;
  onDelete?: () => void;
  onAddSubFolder?: () => void;
  onAddConversation?: () => void;
}

export function FolderPromptModal({
  folderId,
  folderName,
  open,
  onOpenChange,
  onRename,
  onDelete,
  onAddSubFolder,
  onAddConversation,
}: FolderPromptModalProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { folderPromptConfigs, setFolderPromptConfig, resetFolderPromptConfig, customPromptTypes, addCustomPromptType, updateCustomPromptType, deleteCustomPromptType, customTones, apiPromptTypes, apiPromptTypesLoaded, apiPromptTypesLang, setApiPromptTypes } =
    useAIChatV2Store();

  const API = process.env.NEXT_PUBLIC_BRAIN_API_URL || "/api/brain";

  // ── Fetch prompt types + ensure preference options are loaded ─────────
  useEffect(() => {
    if (apiPromptTypesLoaded && apiPromptTypesLang === lang) return;

    // Ensure preference options are loaded (needed for apiPreferencesToPersonnaliser)
    if (getPreferenceOptions().length === 0) {
      fetch(`${API}/preference-options/grouped?lang=${encodeURIComponent(lang)}`)
        .then((r) => {
          if (r.status === 401) {
            window.location.href = "/dashboard/login";
            throw Object.assign(new Error("Unauthorized"), { code: 401 });
          }
          return r.json();
        })
        .then((json) => {
          const data = json?.data ?? {};
          const flat: { id: number; category: string; name: string; label: string }[] = [];
          for (const [, items] of Object.entries(data)) {
            for (const o of items as any[]) flat.push({ id: o.id, category: o.category, name: o.name, label: o.label });
          }
          if (flat.length > 0) setPreferenceOptions(flat as any);
        })
        .catch(() => {});
    }

    fetch(`${API}/chat-tones/?lang=${encodeURIComponent(lang)}`)
      .then((r) => {
        if (r.status === 401) {
          window.location.href = "/dashboard/login";
          throw Object.assign(new Error("Unauthorized"), { code: 401 });
        }
        return r.json();
      })
      .then((data) => {
        const types: CustomPromptType[] = (data?.data ?? []).map((t: any) => ({
          id: t.id,
          name: t.name,
          label: t.label,
          description: t.description,
          icon: t.icon ?? "settings",
          default_confidence: t.default_confidence ?? 3,
          preferences: t.preferences ?? { ...DEFAULT_PREFERENCES },
          is_system: t.is_system ?? false,
        }));
        setApiPromptTypes(types, lang);
      })
      .catch(() => setApiPromptTypes([], lang));
  }, [apiPromptTypesLoaded, apiPromptTypesLang, lang, setApiPromptTypes]);

  const promptTypes = apiPromptTypes;

  // ── local state ────────────────────────────────────────────────────────────
  const [selectedType, setSelectedType] = useState<string | number | null>(null);
  const [confidence, setConfidence] = useState<number>(3);
  const [personnaliser, setPersonnaliser] = useState<PersonnaliserConfig>({ ...DEFAULT_PERSONNALISER });
  const [typePersoConfigs, setTypePersoConfigs] = useState<Record<string, PersonnaliserConfig>>({});
  const [showAddType, setShowAddType] = useState(false);
  const [newTypeLabel, setNewTypeLabel] = useState("");
  const [newTypeEmoji, setNewTypeEmoji] = useState("file-text");
  const [editingTypeId, setEditingTypeId] = useState<string | null>(null);
  const [newTypePerso, setNewTypePerso] = useState<PersonnaliserConfig>({ ...DEFAULT_PERSONNALISER });
  const [showPerso, setShowPerso] = useState(false);
  const persoRef = useRef<HTMLDivElement>(null);

  const scrollToPerso = () => {
    setTimeout(() => {
      persoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 250);
  };

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleAddType = async () => {
    const name = newTypeLabel.trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
    const summary = getPersoSummary(newTypePerso);
    const apiPrefs = personnaliserToApiPreferences(newTypePerso);
    try {
      const res = await fetch(`${API}/chat-tones/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name,
          label: newTypeLabel.trim(),
          description: summary || newTypeLabel.trim(),
          icon: newTypeEmoji || "file-text",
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
        label: created.label ?? newTypeLabel.trim(),
        description: created.description ?? summary ?? newTypeLabel.trim(),
        icon: created.icon ?? newTypeEmoji ?? "file-text",
        default_confidence: created.default_confidence ?? 3,
        preferences: created.preferences ?? { ...DEFAULT_PREFERENCES },
        is_system: false,
      };
      addCustomPromptType(newType);
      setTypePersoConfigs((prev) => ({ ...prev, [newType.id]: newTypePerso }));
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
      addCustomPromptType({ id: newId, name, label: newTypeLabel.trim(), description: summary || newTypeLabel.trim(), icon: newTypeEmoji || "file-text", default_confidence: 3, preferences: { ...DEFAULT_PREFERENCES }, is_system: false });
      setTypePersoConfigs((prev) => ({ ...prev, [newId]: newTypePerso }));
    }
    setShowAddType(false); setNewTypeLabel(""); setNewTypeEmoji("file-text"); setNewTypePerso({ ...DEFAULT_PERSONNALISER });
  };

  const handleUpdateType = (typeId: string | number, updates: Partial<Omit<CustomPromptType, "id">>) => {
    updateCustomPromptType(typeId, updates);
    const allTypes = [...apiPromptTypes, ...customPromptTypes];
    const current = allTypes.find((t) => t.id === typeId);
    if (!current) return;
    const updated = { ...current, ...updates };
    fetch(`${API}/chat-tones/${typeId}`, {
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
    if (selectedType === typeId) setSelectedType(null);
  };

  // Sync from store + fetch from API when modal opens
  const [loadingPrefs, setLoadingPrefs] = useState(false);
  React.useEffect(() => {
    if (open) {
      // First apply local store values
      const cfg = folderPromptConfigs[folderId] ?? { type: null, confidence: 3 };
      setSelectedType(cfg.type);
      setConfidence(cfg.confidence);
      setPersonnaliser(cfg.personnaliser ?? { ...DEFAULT_PERSONNALISER });
      setTypePersoConfigs(cfg.typePersonnaliserConfigs ?? {});
      // Then fetch from API
      setLoadingPrefs(true);
      fetch(`${API}/repo-preferences/${folderId}`, { headers: { Accept: "application/json" } })
        .then((r) => {
          if (r.status === 401) {
            window.location.href = "/dashboard/login";
            throw Object.assign(new Error("Unauthorized"), { code: 401 });
          }
          return r.json();
        })
        .then((json) => {
          const data = json?.data ?? json;
          if (data) {
            // Prefer numeric tone_id (matches chat-tones PK / selectedType typing);
            // fall back to preset_name only if tone_id is absent.
            if (data.tone_id != null) setSelectedType(data.tone_id);
            else if (data.preset_name != null) setSelectedType(data.preset_name);
            if (data.confidence_index != null) setConfidence(data.confidence_index);
            if (data.preferences) {
              setPersonnaliser(apiPreferencesToPersonnaliser(data.preferences as any));
            }
          }
        })
        .catch(() => {})
        .finally(() => setLoadingPrefs(false));
    }
  }, [open, folderId]);

  // ── helper: build a short summary from a personnaliser config ──
  const getPersoSummary = (cfg: PersonnaliserConfig) => {
    const parts: string[] = [];
    if (cfg.ton.length > 0) parts.push(cfg.ton.join(", "));
    if (cfg.style.length > 0) parts.push(cfg.style.join(", "));
    if (cfg.format.length > 0) parts.push(cfg.format.join(", "));
    if (cfg.preuves.length > 0) parts.push(cfg.preuves.join(", "));
    if (cfg.perspectives.length > 0) parts.push(cfg.perspectives.join(", "));
    const lang = allLanguages.find((l) => l.code === cfg.langue);
    if (lang && cfg.langue !== "fr") parts.push(lang.label);
    return parts.join(" · ");
  };

  const getTypePerso = (typeId: string | number): PersonnaliserConfig => {
    const saved = typePersoConfigs[String(typeId)];
    if (saved) return saved;
    const allTypes = [...promptTypes, ...customPromptTypes];
    const tp = allTypes.find((t) => t.id === typeId);
    if (tp?.preferences) return apiPreferencesToPersonnaliser(tp.preferences as any);
    return { ...DEFAULT_PERSONNALISER };
  };
  const setTypePerso = (typeId: string | number, cfg: PersonnaliserConfig) => {
    setTypePersoConfigs((prev) => ({ ...prev, [String(typeId)]: cfg }));
  };

  // ── actions ────────────────────────────────────────────────────────────────
  const handleOK = () => {
    setFolderPromptConfig(folderId, selectedType, confidence, personnaliser, typePersoConfigs);
    // Sync to API
    const apiPrefs = personnaliserToApiPreferences(personnaliser);
    const allTypes = [...promptTypes, ...customPromptTypes];
    const selectedTone = allTypes.find((tp) => tp.id === selectedType);
    const toneId = typeof selectedType === "number" ? selectedType : null;
    const presetName = selectedTone?.label ?? null;
    fetch(`${API}/repo-preferences/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        repo_id: Number(folderId),
        tone_id: toneId,
        preset_name: presetName,
        confidence_index: confidence,
        preferences: apiPrefs,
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
        else toast.error(t("api_errors.preferences_save_failed"));
      });
    onOpenChange(false);
  };
  const handleReset = () => {
    setSelectedType(null);
    setConfidence(3);
    setPersonnaliser({ ...DEFAULT_PERSONNALISER });
    setTypePersoConfigs({});
    resetFolderPromptConfig(folderId);
  };
  // ── render ─────────────────────────────────────────────────────────────────
  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-[580px] p-0 overflow-hidden gap-0 max-h-[85vh] flex flex-col">

        {/* ── Header ── */}
        <DialogHeader className="flex flex-row items-center justify-between px-5 pt-5 pb-4 border-b shrink-0">
          <div className="flex-1 min-w-0">
            <DialogTitle className="text-[15px] font-semibold leading-tight">
              {t("ai_chat.prompt_dash")}&nbsp;{folderName}
            </DialogTitle>
          </div>

          {(onRename || onDelete || onAddSubFolder || onAddConversation) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 mr-6 text-muted-foreground">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {onAddConversation && (
                  <DropdownMenuItem onSelect={() => { onOpenChange(false); onAddConversation(); }}>
                    <FilePlus className="h-3.5 w-3.5 mr-2" /> {t("ai_chat.add_conversation")}
                  </DropdownMenuItem>
                )}
                {onAddSubFolder && (
                  <DropdownMenuItem onSelect={() => { onOpenChange(false); setTimeout(() => onAddSubFolder!(), 150); }}>
                    <FolderPlus className="h-3.5 w-3.5 mr-2" /> {t("ai_chat.add_subfolder")}
                  </DropdownMenuItem>
                )}
                {(onAddConversation || onAddSubFolder) && <DropdownMenuSeparator />}
                {onRename && (
                  <DropdownMenuItem onSelect={() => { onOpenChange(false); setTimeout(() => onRename!(), 250); }}>
                    <Pencil className="h-3.5 w-3.5 mr-2" /> {t("ai_chat.rename")}
                  </DropdownMenuItem>
                )}
                {onDelete && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onSelect={() => { onOpenChange(false); onDelete!(); }}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-2" /> {t("ai_chat.delete")}
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </DialogHeader>

        {/* ── Content ── */}
        <div className="flex-1 min-h-0 overflow-y-auto">
              <div>
                {/* Type cards */}
                <div className="px-5 pt-4 pb-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Loading state */}
                    {!apiPromptTypesLoaded && (
                      <div className="col-span-2 flex items-center justify-center py-10">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    )}
                    {/* Built-in types */}
                    {promptTypes.map((type) => {
                      const isSelected = selectedType === type.id;
                      return (
                        <motion.button
                          key={type.id}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedType(null);
                              setConfidence(3);
                            } else {
                              setSelectedType(type.id);
                              setConfidence(type.default_confidence ?? 3);
                            }
                          }}
                          whileTap={{ scale: 0.97 }}
                          transition={{ duration: 0.1 }}
                          className={cn(
                            "relative flex items-start gap-3 rounded-xl border p-3 text-left transition-all duration-150 group/type",
                            isSelected
                              ? "border-primary/40 bg-primary/5 ring-1 ring-primary/20 shadow-sm"
                              : "border-border bg-background hover:bg-muted/50 hover:border-border/80"
                          )}
                        >
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0 select-none bg-muted">
                            <span className="text-2xl leading-none">
                              {TYPE_EMOJI[type.icon] ?? type.icon}
                            </span>
                          </div>
                          <div className="min-w-0 pt-0.5">
                            <p className={cn("text-sm font-semibold leading-tight", isSelected ? "text-primary" : "text-foreground")}>
                              {type.label}
                            </p>
                            <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                              {(() => { const s = getPersoSummary(getTypePerso(type.id)); return s || type.description; })()}
                            </p>
                          </div>
                          
                          <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 md:hidden md:group-hover/type:flex">
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={(e) => { e.stopPropagation(); setSelectedType(type.id); setShowPerso(true); scrollToPerso(); }}
                              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); setSelectedType(type.id); setShowPerso(true); scrollToPerso(); } }}
                              className="flex h-5 w-5 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer"
                            >
                              <Settings2 className="h-3 w-3" />
                            </div>{!type.is_system && (
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={(e) => { e.stopPropagation(); handleDeleteType(type.id); }}
                              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); handleDeleteType(type.id); } }}
                              className="flex h-5 w-5 items-center justify-center rounded-full bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </div>)}
                          </div>
                          
                        </motion.button>
                      );
                    })}

                    {/* Custom types + custom tones (synced) */}
                    {[
                      ...customPromptTypes,
                      ...customTones
                        .filter((ct) => !customPromptTypes.some((cpt) => cpt.label === ct.title))
                        .map((ct): CustomPromptType => ({ id: ct.id, name: ct.title.toLowerCase().replace(/\s+/g, "_"), label: ct.title, description: ct.description, icon: ct.icon, default_confidence: 3, preferences: { ...DEFAULT_PREFERENCES }, is_system: false })),
                    ].map((type) => {
                      const isSelected = selectedType === type.id;
                      return (
                        <motion.button
                          key={type.id}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedType(null);
                              setConfidence(3);
                            } else {
                              setSelectedType(type.id);
                              setConfidence(type.default_confidence ?? 3);
                            }
                          }}
                          whileTap={{ scale: 0.97 }}
                          transition={{ duration: 0.1 }}
                          className={cn(
                            "relative flex items-start gap-3 rounded-xl border p-3 text-left transition-all duration-150 group/ctype",
                            isSelected
                              ? "border-primary/40 bg-primary/5 ring-1 ring-primary/20 shadow-sm"
                              : "border-border bg-background hover:bg-muted/50 hover:border-border/80"
                          )}
                        >
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0 select-none bg-muted">
                            <span className="text-2xl leading-none">
                              {TYPE_EMOJI[type.icon] ?? type.icon}
                            </span>
                          </div>
                          <div className="min-w-0 pt-0.5">
                            <p className={cn("text-sm font-semibold leading-tight", isSelected ? "text-primary" : "text-foreground")}>
                              {type.label}
                            </p>
                            <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                              {(() => { const s = getPersoSummary(getTypePerso(type.id)); return s || type.description; })()}
                            </p>
                          </div>
                          {/* Action buttons */}
                          <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 md:hidden md:group-hover/ctype:flex">
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={(e) => { e.stopPropagation(); setSelectedType(type.id); setShowPerso(true); scrollToPerso(); }}
                              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); setSelectedType(type.id); setShowPerso(true); scrollToPerso(); } }}
                              className="flex h-5 w-5 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer"
                            >
                              <Settings2 className="h-3 w-3" />
                            </div>
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={(e) => { e.stopPropagation(); handleDeleteType(type.id); }}
                              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); handleDeleteType(type.id); } }}
                              className="flex h-5 w-5 items-center justify-center rounded-full bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </div>
                          </div>
                        </motion.button>
                      );
                    })}

                    {/* Add custom type button / form */}
                    {showAddType ? (
                      <div className="col-span-2 rounded-xl border border-dashed border-primary/30 bg-primary/5 p-3 space-y-2">
                        <div className="flex gap-2">
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                type="button"
                                className="flex h-9 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors"
                              >
                                <span className="text-xl leading-none">
                                  {TYPE_EMOJI[newTypeEmoji] ?? "⚙️"}
                                </span>
                              </button>
                            </PopoverTrigger>
                            <PopoverContent align="start" className="w-auto p-2">
                              <div className="grid grid-cols-6 gap-1">
                                  {Object.entries(TYPE_EMOJI).map(([key, emoji]) => (
                                    <button
                                      key={key}
                                      type="button"
                                      onClick={() => setNewTypeEmoji(key)}
                                      className={cn(
                                        "flex h-8 w-8 items-center justify-center rounded-md text-xl transition-all",
                                        newTypeEmoji === key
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
                          <Input
                            value={newTypeLabel}
                            onChange={(e) => setNewTypeLabel(e.target.value)}
                            placeholder={t("ai_chat.custom_type_name", "Nom du type")}
                            className="flex-1"
                          />
                        </div>
                        <div className="rounded-lg border border-border/50 bg-background overflow-hidden">
                          <PersonnaliserView config={newTypePerso} onChange={setNewTypePerso} />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => { setShowAddType(false); setNewTypeLabel(""); setNewTypeEmoji("file-text"); setNewTypePerso({ ...DEFAULT_PERSONNALISER }); }}>
                            {t("ai_chat.cancel", "Annuler")}
                          </Button>
                          <Button
                            size="sm"
                            disabled={!newTypeLabel.trim()}
                            onClick={handleAddType}
                          >
                            {t("ai_chat.add", "Ajouter")}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <motion.button
                        onClick={() => { setShowAddType(true); setShowPerso(false); }}
                        whileTap={{ scale: 0.97 }}
                        transition={{ duration: 0.1 }}
                        className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border p-3 text-muted-foreground hover:bg-muted/50 hover:border-border/80 transition-all duration-150"
                      >
                        <Plus className="h-4 w-4" />
                        <span className="text-sm font-medium">{t("ai_chat.add_custom_type", "Ajouter un type")}</span>
                      </motion.button>
                    )}
                  </div>
                </div>

                {/* Confidence */}
                <div className="px-5 pb-3">
                  <p className="text-xs font-semibold text-primary mb-2.5 tracking-wide uppercase">
                    {t("ai_chat.confidence_index")}
                  </p>
                  <div className="flex gap-1.5">
                    {CONFIDENCE_LEVELS.map(({ level, label, idle, active }) => (
                      <motion.button
                        key={level}
                        onClick={() => {
                            setConfidence(level);

                            if (!selectedType) return;

                            const allTypes = [...promptTypes, ...customPromptTypes];
                            const selected = allTypes.find(t => t.id === selectedType);

                            if (!selected) return;

                            const updated = {
                              ...selected,
                              default_confidence: level,
                            };

                            // optimistic update in store
                            updateCustomPromptType(selectedType, updated);

                            // sync API
                            fetch(`${API}/chat-tones/${selectedType}`, {
                              method: "PUT",
                              headers: {
                                "Content-Type": "application/json",
                                Accept: "application/json",
                              },
                              body: JSON.stringify({
                                name: updated.name,
                                label: updated.label,
                                description: updated.description,
                                icon: updated.icon,
                                default_confidence: level,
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
                          }}
                        whileTap={{ scale: 0.95 }}
                        transition={{ duration: 0.1 }}
                        className={cn(
                          "flex-1 rounded-lg border py-2 text-center transition-all duration-150",
                          confidence === level ? active : cn(idle, "hover:opacity-80")
                        )}
                      >
                        <span className="block font-bold text-[14px] leading-tight">{level}</span>
                        <span className="block text-[10px] leading-tight mt-0.5">{label}</span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Personnaliser — inline */}
                <div ref={persoRef} className="px-5 pb-3">
                  <button
                    disabled={selectedType == null}
                    onClick={() => { setShowPerso((v: boolean) => { if (!v) scrollToPerso(); return !v; }); }}
                    className="flex items-center gap-2 text-xs font-semibold text-primary mb-2.5 tracking-wide uppercase hover:opacity-80 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:opacity-40"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    {t("ai_chat.customize_link")}
                    <ChevronDown className={cn("h-3 w-3 transition-transform", showPerso && "rotate-180")} />
                  </button>
                  <AnimatePresence initial={false}>
                    {showPerso && selectedType != null && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                        className="overflow-hidden rounded-lg border border-border/50"
                      >
                        <PersonnaliserView
                          config={selectedType ? getTypePerso(selectedType) : personnaliser}
                          onChange={(cfg) => {
                            if (selectedType) {
                              setTypePerso(selectedType, cfg);
                              const apiPrefs = personnaliserToApiPreferences(cfg);
                              handleUpdateType(selectedType, { preferences: apiPrefs as any });
                            } else {
                              setPersonnaliser(cfg);
                            }
                          }}
                          compact
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
        </div>
        {/* ── Footer (shared) ── */}
        <div className="flex items-center justify-between border-t px-5 py-3 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive hover:bg-destructive/10 font-medium"
            onClick={handleReset}
          >
            {t("ai_chat.reset")}
          </Button>
          <Button size="sm" className="px-8 font-semibold" onClick={handleOK}>
            {t("ai_chat.ok")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
