"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Link2Icon,
  PencilLineIcon,
  PaletteIcon,
  SparklesIcon,
  XIcon,
  CheckIcon,
  WandSparklesIcon,
  GraduationCapIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "react-i18next";

// ─── Theme catalog ────────────────────────────────────────────────────────────
// Each theme is just a UI hint — 3 colored dots used as preview.
// Persisted in localStorage keyed by workspace id (the brain backend doesn't
// store theme metadata yet).

export interface WorkspaceTheme {
  id: string;
  label: string;
  dots: [string, string, string]; // 3 tailwind bg classes for the dot trio
  /** Subtle gradient used as the active card background. */
  gradient: string;
  /** Subtle ring used when the card is selected. */
  ring: string;
}

export const WORKSPACE_THEMES: WorkspaceTheme[] = [
  { id: "default",   label: "Par défaut",        dots: ["bg-violet-500", "bg-violet-500", "bg-violet-500"], gradient: "from-violet-500/15 to-violet-500/5",  ring: "ring-violet-500/40" },
  { id: "underground", label: "Underground",     dots: ["bg-emerald-500", "bg-cyan-500", "bg-blue-500"],     gradient: "from-emerald-500/15 to-cyan-500/5",   ring: "ring-emerald-500/40" },
  { id: "rose_garden", label: "Jardin de roses", dots: ["bg-rose-500", "bg-pink-500", "bg-fuchsia-500"],     gradient: "from-rose-500/15 to-pink-500/5",      ring: "ring-rose-500/40" },
  { id: "lakeview",  label: "Vue du lac",         dots: ["bg-sky-500", "bg-cyan-500", "bg-teal-500"],         gradient: "from-sky-500/15 to-teal-500/5",       ring: "ring-sky-500/40" },
  { id: "sunset",    label: "Lueur du coucher",   dots: ["bg-amber-500", "bg-orange-500", "bg-red-500"],      gradient: "from-amber-500/15 to-red-500/5",      ring: "ring-amber-500/40" },
  { id: "forest",    label: "Murmure de la forêt", dots: ["bg-emerald-600", "bg-green-500", "bg-teal-500"],   gradient: "from-emerald-600/15 to-teal-500/5",   ring: "ring-emerald-600/40" },
  { id: "ocean",     label: "Brise océane",        dots: ["bg-indigo-500", "bg-blue-500", "bg-cyan-500"],     gradient: "from-indigo-500/15 to-cyan-500/5",    ring: "ring-indigo-500/40" },
  { id: "lavender",  label: "Rêve de lavande",     dots: ["bg-purple-500", "bg-violet-500", "bg-fuchsia-500"], gradient: "from-purple-500/15 to-fuchsia-500/5", ring: "ring-purple-500/40" },
];

// ─── Local persistence ───────────────────────────────────────────────────────

const META_STORAGE_KEY = "jaido:ai-chat:workspace-meta:v1";

interface WorkspaceMeta {
  themeId?: string;
  instruction?: string;
  /** When true the workspace has a custom system prompt — UI hint only for now. */
  specialized?: boolean;
}

export function readWorkspaceMeta(workspaceId: string): WorkspaceMeta | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, WorkspaceMeta>;
    return map[workspaceId] ?? null;
  } catch {
    return null;
  }
}

export function writeWorkspaceMeta(workspaceId: string, meta: WorkspaceMeta) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    const map = (raw ? JSON.parse(raw) : {}) as Record<string, WorkspaceMeta>;
    map[workspaceId] = { ...map[workspaceId], ...meta };
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(map));
  } catch (err) {
    console.warn("[workspace-meta] save failed:", err);
  }
}

// ─── Modal ────────────────────────────────────────────────────────────────────

interface CreateWorkspaceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the validated form. Should call the store's createFolder. */
  onSubmit: (data: { name: string; instruction: string; themeId: string; specialized: boolean }) => void;
  /** Existing workspace ids — used to enforce unique names client-side. */
  existingNames?: string[];
}

export function CreateWorkspaceModal({
  open,
  onOpenChange,
  onSubmit,
  existingNames = [],
}: CreateWorkspaceModalProps) {
  const { t } = useTranslation();

  const [name, setName] = useState("");
  const [instruction, setInstruction] = useState("");
  const [themeId, setThemeId] = useState<string>(WORKSPACE_THEMES[0].id);
  const [specialized, setSpecialized] = useState<boolean | null>(null);

  // Reset form on open
  useEffect(() => {
    if (open) {
      setName("");
      setInstruction("");
      setThemeId(WORKSPACE_THEMES[0].id);
      setSpecialized(null);
    }
  }, [open]);

  // Esc to close
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onOpenChange]);

  const isDuplicate = useMemo(
    () => name.trim().length > 0 && existingNames.some((n) => n.toLowerCase() === name.trim().toLowerCase()),
    [name, existingNames]
  );
  const canSubmit = name.trim().length > 0 && !isDuplicate;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      name: name.trim(),
      instruction: instruction.trim(),
      themeId,
      specialized: specialized === true,
    });
    onOpenChange(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cw-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => onOpenChange(false)}
          className="fixed inset-0 z-[60] flex items-start sm:items-center justify-center overflow-y-auto bg-black/55 backdrop-blur-sm p-4 py-8"
        >
          <motion.div
            key="cw-card"
            initial={{ y: 16, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 12, scale: 0.97, opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl rounded-2xl border border-border/60 bg-background shadow-2xl my-auto overflow-hidden"
          >
            {/* Top accent gradient */}
            <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500" />

            <button
              onClick={() => onOpenChange(false)}
              aria-label="Fermer"
              className="absolute top-3 right-3 inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <XIcon className="h-4 w-4" />
            </button>

            {/* Header */}
            <div className="px-6 pt-6 pb-3">
              <h2 className="text-xl font-bold tracking-tight">
                {t("workspace.create_workspace")}
              </h2>
            </div>

            <div className="px-6 pb-5 space-y-5">
              {/* Name */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  {t("workspace.workspace_name")}
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md border border-border/60 bg-muted/40 text-muted-foreground flex-shrink-0">
                    <Link2Icon className="h-4 w-4" />
                  </span>
                  <Input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && canSubmit) handleSubmit(); }}
                    placeholder={t("workspace.workspace_name_placeholder")}
                    className={`flex-1 ${isDuplicate ? "border-rose-500/50" : ""}`}
                  />
                </div>
                {isDuplicate && (
                  <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                    Un espace avec ce nom existe déjà.
                  </p>
                )}
              </div>

              {/* Instruction */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1">
                  <PencilLineIcon className="h-3 w-3" />
                  {t("workspace.instruction")}
                </label>
                <Textarea
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  rows={3}
                  placeholder={t("workspace.instruction_placeholder")}
                  className="mt-1.5 resize-none text-sm"
                />
              </div>

              {/* Theme picker */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1">
                  <PaletteIcon className="h-3 w-3" />
                  Thème
                </label>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {WORKSPACE_THEMES.map((th) => {
                    const active = themeId === th.id;
                    return (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => setThemeId(th.id)}
                        className={`group relative rounded-xl border p-2.5 text-center transition-all ${
                          active
                            ? `border-violet-500 bg-gradient-to-br ${th.gradient} shadow-sm ring-2 ${th.ring}`
                            : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
                        }`}
                      >
                        {/* Three dots overlapping like a triplet pattern */}
                        <div className="flex justify-center -space-x-1.5">
                          <span className={`h-3.5 w-3.5 rounded-full ${th.dots[0]} ring-2 ring-background`} />
                          <span className={`h-3.5 w-3.5 rounded-full ${th.dots[1]} ring-2 ring-background`} />
                          <span className={`h-3.5 w-3.5 rounded-full ${th.dots[2]} ring-2 ring-background`} />
                        </div>
                        <p className={`mt-1.5 text-[11px] leading-tight font-medium ${active ? "text-foreground" : "text-foreground/80"}`}>
                          {th.label}
                        </p>
                        {active && (
                          <CheckIcon className="absolute top-1 right-1 h-3 w-3 text-violet-600 dark:text-violet-300" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Specialization prompt */}
              <div className="rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-500/5 via-fuchsia-500/5 to-pink-500/5 p-3">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-md flex-shrink-0">
                    <SparklesIcon className="h-4 w-4" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold leading-tight">
                      {t("workspace.ai_greeting")}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {t("workspace.ai_specialization_prompt")}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSpecialized(false)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-all ${
                      specialized === false
                        ? "border-transparent bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-md"
                        : "border-border bg-background hover:border-violet-500/50"
                    }`}
                  >
                    <WandSparklesIcon className="h-3.5 w-3.5" />
                    {t("workspace.stay_general")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpecialized(true)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-all ${
                      specialized === true
                        ? "border-transparent bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-md"
                        : "border-border bg-background hover:border-violet-500/50"
                    }`}
                  >
                    <GraduationCapIcon className="h-3.5 w-3.5" />
                    {t("workspace.yes_specialize")}
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-border/50 bg-muted/20 px-6 py-3">
              <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                {t("workspace.cancel")}
              </Button>
              <Button
                size="sm"
                disabled={!canSubmit}
                onClick={handleSubmit}
                className="gap-1.5 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 hover:opacity-90"
              >
                <CheckIcon className="h-3.5 w-3.5" />
                {t("workspace.create")}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
