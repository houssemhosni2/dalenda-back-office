"use client";

import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "motion/react";
import {
  Settings2,
  Pencil,
  Trash2,
  FolderPlus,
  FilePlus,
  MoreHorizontal,
  ChevronLeft,
  ChevronDown,
  CheckIcon,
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

import { useAIChatV2Store, type PersonnaliserConfig } from "../useAIChatV2Store";
import { allLanguages } from "@/hooks/use-preferred-language";
import i18n from "@/i18n";

// ─────────────────────────────────────────────────────────────────────────────
// Static data
// ─────────────────────────────────────────────────────────────────────────────

const _t = (key: string) => i18n.t(key);

const PROMPT_TYPES = [
  { id: "email-pro",       get label() { return _t("ai_chat.prompt_email_pro"); },       get description() { return _t("ai_chat.prompt_email_pro_desc"); },    emoji: "✉️", bg: "bg-violet-100" },
  { id: "creatif",         get label() { return _t("ai_chat.prompt_creative"); },         get description() { return _t("ai_chat.prompt_creative_desc"); },     emoji: "🎨", bg: "bg-pink-100"   },
  { id: "technique",       get label() { return _t("ai_chat.prompt_technical"); },        get description() { return _t("ai_chat.prompt_technical_desc"); },    emoji: "⚙️", bg: "bg-slate-100"  },
  { id: "pedagogique",     get label() { return _t("ai_chat.prompt_pedagogical"); },      get description() { return _t("ai_chat.prompt_pedagogical_desc"); },  emoji: "📚", bg: "bg-blue-100"   },
  { id: "marketing",       get label() { return _t("ai_chat.prompt_marketing"); },        get description() { return _t("ai_chat.prompt_marketing_desc"); },    emoji: "📣", bg: "bg-orange-100" },
  { id: "analyse",         get label() { return _t("ai_chat.prompt_analysis"); },         get description() { return _t("ai_chat.prompt_analysis_desc"); },     emoji: "📊", bg: "bg-teal-100"   },
  { id: "conversationnel", get label() { return _t("ai_chat.prompt_conversational"); },   get description() { return _t("ai_chat.prompt_conversational_desc"); },emoji: "💬", bg: "bg-sky-100"    },
  { id: "juridique",       get label() { return _t("ai_chat.prompt_legal"); },            get description() { return _t("ai_chat.prompt_legal_desc"); },        emoji: "⚖️", bg: "bg-amber-100"  },
];

const CONFIDENCE_LEVELS = [
  { level: 1, get label() { return _t("ai_chat.confidence_free"); },     idle: "bg-violet-50 text-violet-400 border-violet-100",  active: "bg-violet-200 text-violet-800 border-violet-300 ring-1 ring-violet-300" },
  { level: 2, get label() { return _t("ai_chat.confidence_flexible"); }, idle: "bg-amber-50  text-amber-400  border-amber-100",   active: "bg-amber-200  text-amber-800  border-amber-300  ring-1 ring-amber-300"  },
  { level: 3, get label() { return _t("ai_chat.confidence_neutral"); },  idle: "bg-muted/60  text-muted-foreground border-border", active: "bg-primary text-primary-foreground border-primary ring-1 ring-primary/50" },
  { level: 4, get label() { return _t("ai_chat.confidence_rigorous"); }, idle: "bg-muted/40  text-muted-foreground border-border", active: "bg-muted   text-foreground        border-border    ring-1 ring-border"   },
  { level: 5, get label() { return _t("ai_chat.confidence_factual"); },  idle: "bg-muted/40  text-muted-foreground border-border", active: "bg-muted   text-foreground        border-border    ring-1 ring-border"   },
];

// Personnaliser data
const TON_OPTIONS = [
  { value: "Professionnel", get label() { return _t("ai_chat.tone_professional"); } },
  { value: "Décontracté", get label() { return _t("ai_chat.tone_casual"); } },
  { value: "Enthousiaste", get label() { return _t("ai_chat.tone_enthusiastic"); } },
  { value: "Empathique", get label() { return _t("ai_chat.tone_empathetic"); } },
  { value: "Humoristique", get label() { return _t("ai_chat.tone_humorous"); } },
  { value: "Sarcastique", get label() { return _t("ai_chat.tone_sarcastic"); } },
  { value: "Pédagogique", get label() { return _t("ai_chat.tone_pedagogical"); } },
  { value: "Inspirant", get label() { return _t("ai_chat.tone_inspiring"); } },
  { value: "Direct", get label() { return _t("ai_chat.tone_direct"); } },
  { value: "Diplomatique", get label() { return _t("ai_chat.tone_diplomatic"); } },
  { value: "Provocateur", get label() { return _t("ai_chat.tone_provocative"); } },
  { value: "Poétique", get label() { return _t("ai_chat.tone_poetic"); } },
];
const STYLE_OPTIONS = [
  { value: "Concis", get label() { return _t("ai_chat.style_concise"); } },
  { value: "Détaillé", get label() { return _t("ai_chat.style_detailed"); } },
  { value: "Storytelling", get label() { return _t("ai_chat.style_storytelling"); } },
  { value: "Analytique", get label() { return _t("ai_chat.style_analytical"); } },
  { value: "Vulgarisé", get label() { return _t("ai_chat.style_simplified"); } },
  { value: "Technique", get label() { return _t("ai_chat.style_technical"); } },
  { value: "Journalistique", get label() { return _t("ai_chat.style_journalistic"); } },
  { value: "Académique", get label() { return _t("ai_chat.style_academic"); } },
  { value: "Conversationnel", get label() { return _t("ai_chat.style_conversational"); } },
];
const PREUVES_OPTIONS = [
  { value: "Statistiques", get label() { return _t("ai_chat.evidence_statistics"); } },
  { value: "Citations", get label() { return _t("ai_chat.evidence_quotes"); } },
  { value: "Sources", get label() { return _t("ai_chat.evidence_sources"); } },
  { value: "Cas concrets", get label() { return _t("ai_chat.evidence_case_studies"); } },
  { value: "Chiffres", get label() { return _t("ai_chat.evidence_numbers"); } },
];
const FORMAT_OPTIONS = [
  { value: "Auto", get label() { return _t("ai_chat.format_auto"); } },
  { value: "Texte", get label() { return _t("ai_chat.format_text"); } },
  { value: "Bullets", get label() { return _t("ai_chat.format_bullets"); } },
  { value: "Tableau", get label() { return _t("ai_chat.format_table"); } },
  { value: "Étapes", get label() { return _t("ai_chat.format_steps"); } },
  { value: "Email", get label() { return _t("ai_chat.format_email"); } },
  { value: "Code", get label() { return _t("ai_chat.format_code"); } },
  { value: "JSON", get label() { return _t("ai_chat.format_json"); } },
];

const PERSPECTIVES_OPTIONS = [
  { value: "Pour / Contre", get label() { return _t("ai_chat.perspective_pros_cons"); } },
  { value: "Critiques", get label() { return _t("ai_chat.perspective_critics"); } },
  { value: "Multi-angles", get label() { return _t("ai_chat.perspective_multi_angle"); } },
  { value: "Court vs Long terme", get label() { return _t("ai_chat.perspective_short_long_term"); } },
];

const DEFAULT_PERSONNALISER: PersonnaliserConfig = {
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

function PersonnaliserView({ config, onChange }: PersonnaliserViewProps) {
  const { t } = useTranslation();
  const toggle = (key: keyof Pick<PersonnaliserConfig,"ton"|"style"|"preuves"|"format"|"perspectives">, value: string) => {
    const current = config[key] as string[];
    onChange({
      ...config,
      [key]: current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value],
    });
  };

  const setLangue = (code: string) => onChange({ ...config, langue: code });

  return (
    <div>
      <div className="grid grid-cols-2 gap-x-5 gap-y-4 px-5 py-4">
        {/* ── Left column ── */}
        <div className="space-y-4">
          <Section title={t("ai_chat.section_tone")}>
            {TON_OPTIONS.map((opt) => (
              <Pill
                key={opt.value}
                label={opt.label}
                isSelected={config.ton.includes(opt.value)}
                onClick={() => toggle("ton", opt.value)}
              />
            ))}
          </Section>

          <Section title={t("ai_chat.section_style")}>
            {STYLE_OPTIONS.map((opt) => (
              <Pill
                key={opt.value}
                label={opt.label}
                isSelected={config.style.includes(opt.value)}
                onClick={() => toggle("style", opt.value)}
              />
            ))}
          </Section>

          <Section title={t("ai_chat.section_evidence")}>
            {PREUVES_OPTIONS.map((opt) => (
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
        <div className="space-y-4">
          <Section title={t("ai_chat.section_format")}>
            {FORMAT_OPTIONS.map((opt) => (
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
            {PERSPECTIVES_OPTIONS.map((opt) => (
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

type View = "main" | "personnaliser";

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
  const { t } = useTranslation();
  const { folderPromptConfigs, setFolderPromptConfig, resetFolderPromptConfig } =
    useAIChatV2Store();

  // ── local state ────────────────────────────────────────────────────────────
  const [view, setView] = useState<View>("main");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<number>(3);
  const [personnaliser, setPersonnaliser] = useState<PersonnaliserConfig>({ ...DEFAULT_PERSONNALISER });

  // Sync from store when modal opens
  React.useEffect(() => {
    if (open) {
      setView("main");
      const cfg = folderPromptConfigs[folderId] ?? { type: null, confidence: 3 };
      setSelectedType(cfg.type);
      setConfidence(cfg.confidence);
      setPersonnaliser(cfg.personnaliser ?? { ...DEFAULT_PERSONNALISER });
    }
  }, [open, folderId, folderPromptConfigs]);

  // ── actions ────────────────────────────────────────────────────────────────
  const handleOK = () => {
    setFolderPromptConfig(folderId, selectedType, confidence, personnaliser);
    onOpenChange(false);
  };

  const handleReset = () => {
    setSelectedType(null);
    setConfidence(3);
    setPersonnaliser({ ...DEFAULT_PERSONNALISER });
    resetFolderPromptConfig(folderId);
  };

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) setView("main"); onOpenChange(v); }}>
      <DialogContent className="w-[95vw] max-w-[580px] p-0 overflow-hidden gap-0 max-h-[85vh] flex flex-col">

        {/* ── Header (changes per view) ── */}
        <DialogHeader className="flex flex-row items-center justify-between px-5 pt-5 pb-4 border-b shrink-0">
          <AnimatePresence mode="wait" initial={false}>
            {view === "main" ? (
              <motion.div
                key="main-title"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.15 }}
                className="flex-1 min-w-0"
              >
                <DialogTitle className="text-[15px] font-semibold leading-tight">
                  {t("ai_chat.prompt_dash")}&nbsp;{folderName}
                </DialogTitle>
              </motion.div>
            ) : (
              <motion.div
                key="perso-title"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-2 flex-1 min-w-0"
              >
                <button
                  onClick={() => setView("main")}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <DialogTitle className="text-[15px] font-semibold leading-tight">
                  {t("ai_chat.customize_link")}
                </DialogTitle>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Structural ops — only visible on main view */}
          {view === "main" && (onRename || onDelete || onAddSubFolder || onAddConversation) && (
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

        {/* ── Content (animated view switch) ── */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          <AnimatePresence mode="wait" initial={false}>
            {view === "main" ? (
              <motion.div
                key="main-view"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.18, ease: "easeInOut" }}
              >
                {/* Type cards */}
                <div className="px-5 pt-4 pb-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    {PROMPT_TYPES.map((type) => {
                      const isSelected = selectedType === type.id;
                      return (
                        <motion.button
                          key={type.id}
                          onClick={() => setSelectedType(isSelected ? null : type.id)}
                          whileTap={{ scale: 0.97 }}
                          transition={{ duration: 0.1 }}
                          className={cn(
                            "flex items-start gap-3 rounded-xl border p-3 text-left transition-all duration-150",
                            isSelected
                              ? "border-primary/40 bg-primary/5 ring-1 ring-primary/20 shadow-sm"
                              : "border-border bg-background hover:bg-muted/50 hover:border-border/80"
                          )}
                        >
                          <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg text-lg shrink-0 select-none", type.bg)}>
                            {type.emoji}
                          </div>
                          <div className="min-w-0 pt-0.5">
                            <p className={cn("text-sm font-semibold leading-tight", isSelected ? "text-primary" : "text-foreground")}>
                              {type.label}
                            </p>
                            <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                              {type.description}
                            </p>
                          </div>
                        </motion.button>
                      );
                    })}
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
                        onClick={() => setConfidence(level)}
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

                {/* Personnaliser link */}
                <div className="px-5 pb-4">
                  <button
                    onClick={() => setView("personnaliser")}
                    className="flex items-center gap-1.5 text-[12px] font-medium text-primary hover:underline underline-offset-2 transition-opacity hover:opacity-80"
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    {t("ai_chat.customize_link")}
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="personnaliser-view"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.18, ease: "easeInOut" }}
              >
                <PersonnaliserView config={personnaliser} onChange={setPersonnaliser} />
              </motion.div>
            )}
          </AnimatePresence>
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
