"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckIcon, Settings2Icon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

/* ─── palette data ────────────────────────────────────────────────────────── */

interface PaletteColors {
  background: string;
  card: string;
  foreground: string;
  primary: string;
  secondary: string;
  notification: string;
}

interface Palette {
  name: string;
  nameKey: string;
  value: string;
  dots: string[];
  colors: PaletteColors;
}

export const PALETTES: Palette[] = [
  {
    name: "Classique",
    nameKey: "palette.classic",
    value: "default",
    dots: ["#f8fafc", "#6366f1", "#818cf8", "#f59e0b"],
    colors: { background: "#f8fafc", card: "#ffffff", foreground: "#1e293b", primary: "#6366f1", secondary: "#818cf8", notification: "#f59e0b" },
  },
  {
    name: "Océan",
    nameKey: "palette.ocean",
    value: "ocean",
    dots: ["#ecfeff", "#0891b2", "#06b6d4", "#0c4a6e"],
    colors: { background: "#ecfeff", card: "#ffffff", foreground: "#0c4a6e", primary: "#0891b2", secondary: "#06b6d4", notification: "#f59e0b" },
  },
  {
    name: "Forêt",
    nameKey: "palette.forest",
    value: "forest",
    dots: ["#ecfdf5", "#16a34a", "#22c55e", "#86efac"],
    colors: { background: "#ecfdf5", card: "#ffffff", foreground: "#14532d", primary: "#16a34a", secondary: "#22c55e", notification: "#f59e0b" },
  },
  {
    name: "Coucher de soleil",
    nameKey: "palette.sunset",
    value: "sunset",
    dots: ["#fef3c7", "#ea580c", "#fb923c", "#fdba74"],
    colors: { background: "#fef3c7", card: "#ffffff", foreground: "#7c2d12", primary: "#ea580c", secondary: "#fb923c", notification: "#f59e0b" },
  },
  {
    name: "Royal",
    nameKey: "palette.royal",
    value: "royal",
    dots: ["#f5f3ff", "#7c3aed", "#8b5cf6", "#a78bfa"],
    colors: { background: "#f5f3ff", card: "#ffffff", foreground: "#3b0764", primary: "#7c3aed", secondary: "#8b5cf6", notification: "#f59e0b" },
  },
  {
    name: "Sombre",
    nameKey: "palette.dark",
    value: "dark",
    dots: ["#0f172a", "#1e293b", "#818cf8", "#6366f1"],
    colors: { background: "#0f172a", card: "#1e293b", foreground: "#e2e8f0", primary: "#818cf8", secondary: "#6366f1", notification: "#f59e0b" },
  },
  {
    name: "Coach calme",
    nameKey: "palette.calm_coach",
    value: "coach",
    dots: ["#DBD6DB", "#7187E2", "#F0A84D", "#F2916B"],
    colors: { background: "#DBD6DB", card: "#ffffff", foreground: "#1B1A2C", primary: "#7187E2", secondary: "#F0A84D", notification: "#f59e0b" },
  },
  {
    name: "Opérateur efficace",
    nameKey: "palette.efficient_operator",
    value: "operator",
    dots: ["#F4F6FA", "#1F24FA", "#ED6329", "#7187E2"],
    colors: { background: "#F4F6FA", card: "#ffffff", foreground: "#1B1A2C", primary: "#1F24FA", secondary: "#ED6329", notification: "#f59e0b" },
  },
  {
    name: "Exécutif premium",
    nameKey: "palette.premium_executive",
    value: "executive",
    dots: ["#F9FAFB", "#7187E2", "#F0A84D", "#E5E7EB"],
    colors: { background: "#F9FAFB", card: "#E5E7EB", foreground: "#111827", primary: "#7187E2", secondary: "#F0A84D", notification: "#f59e0b" },
  },
  {
    name: "Familial humain",
    nameKey: "palette.human_family",
    value: "family",
    dots: ["#DBD6DB", "#7187E2", "#ED6329", "#F0A84D"],
    colors: { background: "#DBD6DB", card: "#ffffff", foreground: "#1B1A2C", primary: "#7187E2", secondary: "#ED6329", notification: "#f59e0b" },
  },
  {
    name: "Corporate",
    nameKey: "palette.corporate",
    value: "corporate",
    dots: ["#F4F6FA", "#7187E2", "#1F24FA", "#1B1A2C"],
    colors: { background: "#F4F6FA", card: "#ffffff", foreground: "#1B1A2C", primary: "#7187E2", secondary: "#1F24FA", notification: "#f59e0b" },
  },
];

const DEFAULT_CUSTOM_COLORS: PaletteColors = {
  background: "#f8fafc",
  card: "#ffffff",
  foreground: "#1e293b",
  primary: "#6366f1",
  secondary: "#818cf8",
  notification: "#f59e0b",
};

const COLOR_FIELDS: { key: keyof PaletteColors; labelKey: string; icon: string }[] = [
  { key: "background", labelKey: "color_fields.background", icon: "🏠" },
  { key: "card", labelKey: "color_fields.card", icon: "📋" },
  { key: "foreground", labelKey: "color_fields.foreground", icon: "✏️" },
  { key: "primary", labelKey: "color_fields.primary", icon: "⚫" },
  { key: "secondary", labelKey: "color_fields.secondary", icon: "✨" },
  { key: "notification", labelKey: "color_fields.notification", icon: "🔔" },
];

/* ─── color tile ──────────────────────────────────────────────────────────── */

function ColorTile({
  label,
  icon,
  color,
  onChange,
}: {
  label: string;
  icon: string;
  color: string;
  onChange: (color: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <button
      type="button"
      className="flex flex-col items-start gap-2 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50"
      onClick={() => inputRef.current?.click()}
    >
      <div className="flex items-center gap-2">
        <div
          className="size-7 rounded-md border shadow-sm"
          style={{ backgroundColor: color }}
        />
        <span className="text-xs">{icon}</span>
      </div>
      <div>
        <div className="text-xs font-medium">{label}</div>
        <div className="text-[10px] text-muted-foreground">{color}</div>
      </div>
      <input
        ref={inputRef}
        type="color"
        value={color}
        onChange={(e) => onChange(e.target.value)}
        className="sr-only"
        onClick={(e) => e.stopPropagation()}
      />
    </button>
  );
}

/* ─── theme helpers ───────────────────────────────────────────────────────── */

const STYLE_ID = "workspace-custom-theme";

function hexToHSL(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [h * 360, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * Math.max(0, Math.min(1, c))).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function adjustL(hex: string, targetL: number): string {
  const [h, s] = hexToHSL(hex);
  return hslToHex(h, s, targetL);
}

function generateDarkPalette(colors: PaletteColors): PaletteColors {
  return {
    background: adjustL(colors.background, 30),
    card: adjustL(colors.card, 30),
    foreground: adjustL(colors.foreground, 85),
    primary: adjustL(colors.primary, 35),
    secondary: adjustL(colors.secondary, 35),
    notification: adjustL(colors.notification, 45),
  };
}

function buildCssVars(colors: PaletteColors, skipPrimary = false): string {
  const fg = colors.foreground;
  // When a theme preset is active, skip --primary/--secondary so the preset
  // wins and the workspace palette only repaints background/cards/sidebar.
  const primaryBlock = skipPrimary
    ? ""
    : `
    --primary: ${colors.primary};
    --primary-foreground: #ffffff;
    --secondary: ${colors.secondary};
    --secondary-foreground: ${fg};
    --ring: ${colors.primary};
    --sidebar-primary: ${colors.primary};
    --sidebar-primary-foreground: #ffffff;
    --sidebar-accent-foreground: ${colors.primary};
    --sidebar-ring: ${colors.primary};`;
  return `
    --background: ${colors.background};
    --foreground: ${fg};
    --card: ${colors.card};
    --card-foreground: ${fg};
    --popover: ${colors.card};
    --popover-foreground: ${fg};${primaryBlock}
    --muted: ${adjustL(colors.background, Math.max(hexToHSL(colors.background)[2] - 8, 5))};
    --muted-foreground: ${adjustL(fg, Math.min(hexToHSL(fg)[2] + 25, 65))};
    --accent: ${adjustL(colors.background, Math.max(hexToHSL(colors.background)[2] - 5, 5))};
    --accent-foreground: ${fg};
    --border: ${adjustL(colors.background, Math.max(hexToHSL(colors.background)[2] - 12, 8))};
    --input: ${adjustL(colors.background, Math.max(hexToHSL(colors.background)[2] - 16, 8))};
    --sidebar: ${colors.card};
    --sidebar-foreground: ${fg};`;
}

// Achref-style signature: when `skipPrimary` is true, the workspace palette
// only paints fonds/cards (preset keeps the brand accent). `paletteValue` is
// stored as a data-attribute so we can target it from CSS if needed later.
export function applyCustomColors(
  colors: PaletteColors,
  skipPrimary = false,
  paletteValue?: string,
) {
  const dark = generateDarkPalette(colors);

  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }
  document.body.setAttribute("data-workspace-theme", paletteValue ?? "");

  style.textContent = `
    body[data-workspace-theme] {${buildCssVars(colors, skipPrimary)}
    }
    body[data-workspace-theme]:is(.dark *) {${buildCssVars(dark, skipPrimary)}
    }`;
}

export function clearCustomColors() {
  document.getElementById(STYLE_ID)?.remove();
  document.body.removeAttribute("data-workspace-theme");
}

/* ─── sidebar preview ─────────────────────────────────────────────────────── */

function SidebarPreview({ colors }: { colors: PaletteColors }) {
  return (
    <div
      className="overflow-hidden rounded-lg border"
      style={{ backgroundColor: colors.background }}
    >
      <div className="flex h-20">
        {/* Mini sidebar */}
        <div
          className="flex w-16 shrink-0 flex-col items-center gap-2 border-r p-2"
          style={{ backgroundColor: colors.card, borderColor: colors.background }}
        >
          <div
            className="flex size-8 items-center justify-center rounded-full text-xs font-bold text-white"
            style={{ backgroundColor: colors.foreground }}
          >
            J
          </div>
          <div className="flex w-full flex-col gap-1.5 px-1">
            <div className="h-1 rounded-full opacity-20" style={{ backgroundColor: colors.foreground }} />
            <div className="h-1 rounded-full opacity-20" style={{ backgroundColor: colors.foreground }} />
          </div>
        </div>

        {/* Content area */}
        <div className="relative flex flex-1 flex-col gap-2 p-3">
          <div
            className="absolute top-2 right-2 size-2 rounded-full"
            style={{ backgroundColor: colors.notification }}
          />
          <div className="flex gap-2">
            <div className="h-2 w-12 rounded-full" style={{ backgroundColor: colors.primary }} />
            <div className="h-2 w-16 rounded-full" style={{ backgroundColor: colors.secondary, opacity: 0.6 }} />
          </div>
          <div className="flex gap-2">
            <div className="h-2 w-20 rounded-full" style={{ backgroundColor: colors.primary, opacity: 0.4 }} />
            <div className="h-2 w-10 rounded-full" style={{ backgroundColor: colors.secondary, opacity: 0.3 }} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── main component ──────────────────────────────────────────────────────── */

export interface Workspace {
  id: string;
  name: string;
  palette: string;
  customColors?: PaletteColors;
  specialized: boolean;
  domain?: string;
  experience?: number;
  /** Ordered nav item titles for the sidebar. undefined = default order. */
  sidebarItems?: string[];
  /** Optional ids of nav items hidden in this workspace. */
  sidebarHidden?: string[];
  /** Workspace-scoped theme preset (overrides global in Chat-AI context). */
  themePreset?: string;
  /** Workspace-scoped theme scale ("none" | "sm" | "lg"). */
  scale?: string;
  /** Workspace-scoped theme radius ("default" | "sm" | "md" | "lg" | "xl"). */
  radius?: string;
  /** Workspace-scoped content layout ("full" | "centered"). */
  contentLayout?: string;
}

interface WorkspaceCreatorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (workspace: Workspace) => void;
  editWorkspace?: Workspace;
}

export function WorkspaceCreator({ open, onOpenChange, onCreate, editWorkspace }: WorkspaceCreatorProps) {
  const isEdit = !!editWorkspace;
  const [name, setName] = useState("");
  const [selectedPalette, setSelectedPalette] = useState("default");
  const [customColors, setCustomColors] = useState<PaletteColors>(DEFAULT_CUSTOM_COLORS);
  const [isSpecialized, setIsSpecialized] = useState(false);
  const [domain, setDomain] = useState("");
  const [experience, setExperience] = useState(4);
  const { toast, dismiss, toasts } = useToast();
  const { t } = useTranslation();

  // Pre-fill form when editing
  useEffect(() => {
    if (editWorkspace) {
      setName(editWorkspace.name);
      setSelectedPalette(editWorkspace.palette);
      if (editWorkspace.customColors) setCustomColors(editWorkspace.customColors);
      setIsSpecialized(editWorkspace.specialized);
      setDomain(editWorkspace.domain ?? "");
      setExperience(editWorkspace.experience ?? 4);
    }
  }, [editWorkspace]);

  const handleCreate = () => {
    onCreate({
      id: editWorkspace?.id ?? Math.random().toString(36).slice(2),
      name: name || "Sans nom",
      palette: selectedPalette,
      customColors: selectedPalette === "custom" ? customColors : undefined,
      specialized: isSpecialized,
      domain: isSpecialized ? domain : undefined,
      experience: isSpecialized ? experience : undefined,
    });

    // Reset form
    setName("");
    setSelectedPalette("default");
    setCustomColors(DEFAULT_CUSTOM_COLORS);
    setIsSpecialized(false);
    setDomain("");
    setExperience(4);
        toast({
          title: t("workspace.success"),
          description: editWorkspace ? t("workspace.workspace_edited") : t("workspace.workspace_created"),
        })
    onOpenChange(false);
    //toast

  };

  const activeColors =
    selectedPalette === "custom"
      ? customColors
      : PALETTES.find((p) => p.value === selectedPalette)?.colors ?? DEFAULT_CUSTOM_COLORS;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-[640px]" showCloseIcon>
        <ScrollArea className="max-h-[85vh]">
          <div className="space-y-6 p-6">
            {/* Header */}
            <DialogHeader>
              <DialogTitle className="text-xl font-bold tracking-tight">
                {isEdit ? t("workspace.edit_workspace") : t("workspace.create_workspace")}
              </DialogTitle>
            </DialogHeader>

            {/* Workspace name */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("workspace.workspace_name")}
              </label>
              <Input
                placeholder={t("workspace.workspace_name_placeholder")}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            {/* Color palette grid */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("workspace.color_palette")}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {PALETTES.map((palette) => (
                  <button
                    key={palette.value}
                    type="button"
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors",
                      selectedPalette === palette.value
                        ? "border-primary bg-primary/5"
                        : "hover:bg-muted/50"
                    )}
                    onClick={() => setSelectedPalette(palette.value)}
                  >
                    <div className="flex shrink-0 -space-x-0.5">
                      {palette.dots.map((dot, i) => (
                        <div
                          key={i}
                          className="size-3.5 rounded-full ring-1 ring-white/60"
                          style={{ backgroundColor: dot }}
                        />
                      ))}
                    </div>
                    <span className="truncate">{t(palette.nameKey)}</span>
                    {selectedPalette === palette.value && (
                      <CheckIcon className="ml-auto size-3.5 shrink-0 text-primary" />
                    )}
                  </button>
                ))}

                {/* Custom palette */}
                <button
                  type="button"
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors",
                    selectedPalette === "custom"
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/50"
                  )}
                  onClick={() => setSelectedPalette("custom")}
                >
                  <div className="flex shrink-0 -space-x-0.5">
                    <div
                      className="size-3.5 rounded-full ring-1 ring-white/60"
                      style={{ background: "linear-gradient(135deg, #818cf8, #f472b6)" }}
                    />
                    <div
                      className="size-3.5 rounded-full ring-1 ring-white/60"
                      style={{ background: "linear-gradient(135deg, #f59e0b, #22c55e)" }}
                    />
                  </div>
                  <span>{t("workspace.custom")}</span>
                  {selectedPalette === "custom" && (
                    <CheckIcon className="ml-auto size-3.5 shrink-0 text-primary" />
                  )}
                </button>
              </div>
            </div>

            {/* Custom color pickers */}
            {selectedPalette === "custom" && (
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("workspace.customize_colors")}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {COLOR_FIELDS.map((field) => (
                    <ColorTile
                      key={field.key}
                      label={t(field.labelKey)}
                      icon={field.icon}
                      color={customColors[field.key]}
                      onChange={(c) =>
                        setCustomColors((prev) => ({ ...prev, [field.key]: c }))
                      }
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Sidebar preview */}
            <SidebarPreview colors={activeColors} />

            {/* AI greeting */}
            <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <Settings2Icon className="size-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold">
                    {t("workspace.ai_greeting")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("workspace.ai_specialization_prompt")}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={!isSpecialized ? "default" : "outline"}
                  className="flex-1"
                  onClick={() => setIsSpecialized(false)}
                >
                  {t("workspace.stay_general")}
                </Button>
                <Button
                  size="sm"
                  variant={isSpecialized ? "default" : "outline"}
                  className="flex-1"
                  onClick={() => setIsSpecialized(true)}
                >
                  {t("workspace.yes_specialize")}
                </Button>
              </div>
            </div>

            {/* Specialization fields */}
            {isSpecialized && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("workspace.domain_field")}
                  </label>
                  <Input
                    placeholder={t("workspace.domain_placeholder")}
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("workspace.experience_years")}
                  </label>
                  <div className="flex items-center gap-3">
                    <Slider
                      min={0}
                      max={20}
                      step={1}
                      value={[experience]}
                      onValueChange={([v]) => setExperience(v)}
                      className="flex-1"
                    />
                    <span className="w-12 text-right text-sm font-medium tabular-nums">
                      {experience} an{experience > 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t px-6 py-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("workspace.cancel")}
          </Button>
          <Button onClick={handleCreate}>{isEdit ? t("workspace.save") : t("workspace.create")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
