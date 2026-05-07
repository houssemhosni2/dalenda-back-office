"use client";

import { useTranslation } from "react-i18next";
import { motion } from "motion/react";
import {
  CopyIcon,
  DownloadIcon,
  SparklesIcon,
  GlobeIcon,
  MailIcon,
  StickyNoteIcon,
  SquareKanbanIcon,
  NetworkIcon,
  FileTextIcon,
  ZapIcon,
  ChevronRightIcon,
  MessageSquareIcon,
  LayersIcon,
  UploadIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export type AiDialogKind = "translate" | "note" | "mindmap" | "connector" | "quiz";

interface QuickActionsBarProps {
  onCopy: () => void;
  onDownloadTxt: () => void;
  onDownloadPdf: () => void;
  onDownloadSrt: () => void;
  onEmail: () => void;
  onExtractTasks: () => void;
  onOpenAiDialog: (kind: AiDialogKind) => void;
}

const toneMap: Record<
  string,
  {
    icon: string;
    iconGrad: string;
    hoverBg: string;
    hoverBorder: string;
    hoverText: string;
    ring: string;
    glow: string;
  }
> = {
  slate:   { icon: "text-slate-600 dark:text-slate-300",     iconGrad: "from-slate-500/25 to-slate-600/10",   hoverBg: "hover:bg-slate-500/10",   hoverBorder: "hover:border-slate-500/40",   hoverText: "hover:text-slate-700 dark:hover:text-slate-200",     ring: "focus-visible:ring-slate-500/40",   glow: "hover:shadow-slate-500/20" },
  sky:     { icon: "text-sky-600 dark:text-sky-300",         iconGrad: "from-sky-500/25 to-blue-500/10",      hoverBg: "hover:bg-sky-500/10",     hoverBorder: "hover:border-sky-500/40",     hoverText: "hover:text-sky-700 dark:hover:text-sky-200",         ring: "focus-visible:ring-sky-500/40",     glow: "hover:shadow-sky-500/30" },
  rose:    { icon: "text-rose-600 dark:text-rose-300",       iconGrad: "from-rose-500/25 to-red-500/10",      hoverBg: "hover:bg-rose-500/10",    hoverBorder: "hover:border-rose-500/40",    hoverText: "hover:text-rose-700 dark:hover:text-rose-200",       ring: "focus-visible:ring-rose-500/40",    glow: "hover:shadow-rose-500/30" },
  cyan:    { icon: "text-cyan-600 dark:text-cyan-300",       iconGrad: "from-cyan-500/25 to-teal-500/10",     hoverBg: "hover:bg-cyan-500/10",    hoverBorder: "hover:border-cyan-500/40",    hoverText: "hover:text-cyan-700 dark:hover:text-cyan-200",       ring: "focus-visible:ring-cyan-500/40",    glow: "hover:shadow-cyan-500/30" },
  emerald: { icon: "text-emerald-600 dark:text-emerald-300", iconGrad: "from-emerald-500/25 to-green-500/10", hoverBg: "hover:bg-emerald-500/10", hoverBorder: "hover:border-emerald-500/40", hoverText: "hover:text-emerald-700 dark:hover:text-emerald-200", ring: "focus-visible:ring-emerald-500/40", glow: "hover:shadow-emerald-500/30" },
  amber:   { icon: "text-amber-600 dark:text-amber-300",     iconGrad: "from-amber-500/25 to-orange-500/10",  hoverBg: "hover:bg-amber-500/10",   hoverBorder: "hover:border-amber-500/40",   hoverText: "hover:text-amber-700 dark:hover:text-amber-200",     ring: "focus-visible:ring-amber-500/40",   glow: "hover:shadow-amber-500/30" },
  blue:    { icon: "text-blue-600 dark:text-blue-300",       iconGrad: "from-blue-500/25 to-indigo-500/10",   hoverBg: "hover:bg-blue-500/10",    hoverBorder: "hover:border-blue-500/40",    hoverText: "hover:text-blue-700 dark:hover:text-blue-200",       ring: "focus-visible:ring-blue-500/40",    glow: "hover:shadow-blue-500/30" },
  pink:    { icon: "text-pink-600 dark:text-pink-300",       iconGrad: "from-pink-500/25 to-fuchsia-500/10",  hoverBg: "hover:bg-pink-500/10",    hoverBorder: "hover:border-pink-500/40",    hoverText: "hover:text-pink-700 dark:hover:text-pink-200",       ring: "focus-visible:ring-pink-500/40",    glow: "hover:shadow-pink-500/30" },
  indigo:  { icon: "text-indigo-600 dark:text-indigo-300",   iconGrad: "from-indigo-500/25 to-violet-500/10", hoverBg: "hover:bg-indigo-500/10",  hoverBorder: "hover:border-indigo-500/40",  hoverText: "hover:text-indigo-700 dark:hover:text-indigo-200",   ring: "focus-visible:ring-indigo-500/40",  glow: "hover:shadow-indigo-500/30" },
  orange:  { icon: "text-orange-600 dark:text-orange-300",   iconGrad: "from-orange-500/25 to-red-500/10",    hoverBg: "hover:bg-orange-500/10",  hoverBorder: "hover:border-orange-500/40",  hoverText: "hover:text-orange-700 dark:hover:text-orange-200",   ring: "focus-visible:ring-orange-500/40",  glow: "hover:shadow-orange-500/30" },
};

interface ActionItem {
  key: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  tone: keyof typeof toneMap | string;
  onClick: () => void;
  tip: string;
}

function ActionButton({ action }: { action: ActionItem }) {
  const tone = toneMap[action.tone] ?? toneMap.slate;
  const Icon = action.icon;
  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 500, damping: 28 }}
      onClick={action.onClick}
      title={action.tip}
      aria-label={action.tip}
      className={`group/btn relative inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-background/70 px-2.5 py-1.5 text-[11px] font-medium text-foreground/80 shadow-sm transition-all overflow-hidden hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-background ${tone.hoverBg} ${tone.hoverBorder} ${tone.hoverText} ${tone.ring} ${tone.glow}`}
    >
      {/* Shimmer sweep on hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-0 transition-all duration-700 ease-out group-hover/btn:left-full group-hover/btn:opacity-100"
      />
      <span
        className={`relative flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br ${tone.iconGrad} ring-1 ring-inset ring-white/5 transition-transform group-hover/btn:scale-110 group-hover/btn:rotate-3`}
      >
        <Icon className={`h-3 w-3 ${tone.icon}`} />
      </span>
      <span className="relative hidden sm:inline">{action.label}</span>
      <span className="relative sr-only sm:hidden">{action.label}</span>
    </motion.button>
  );
}

export function QuickActionsBar({
  onCopy,
  onDownloadTxt,
  onDownloadPdf,
  onDownloadSrt,
  onEmail,
  onExtractTasks,
  onOpenAiDialog,
}: QuickActionsBarProps) {
  const { t } = useTranslation();

  const exportActions: ActionItem[] = [
    { key: "copy", icon: CopyIcon,          label: t("speech_to_text.copy_action"), tone: "slate", onClick: onCopy,          tip: t("speech_to_text.copy_action") },
    { key: "txt",  icon: FileTextIcon,      label: "TXT",                            tone: "sky",   onClick: onDownloadTxt,   tip: "Télécharger en .txt" },
    { key: "pdf",  icon: FileTextIcon,      label: "PDF",                            tone: "rose",  onClick: onDownloadPdf,   tip: "Télécharger en .pdf" },
    { key: "srt",  icon: MessageSquareIcon, label: "SRT",                            tone: "cyan",  onClick: onDownloadSrt,   tip: "Sous-titres .srt" },
  ];

  const shareActions: ActionItem[] = [
    { key: "email", icon: MailIcon,       label: "Email", tone: "emerald", onClick: onEmail,                       tip: "Envoyer par email" },
    { key: "note",  icon: StickyNoteIcon, label: "Note",  tone: "amber",   onClick: () => onOpenAiDialog("note"),  tip: "Créer une note" },
  ];

  const aiActions: ActionItem[] = [
    { key: "translate", icon: GlobeIcon,   label: t("speech_to_text.translate_action"), tone: "blue",   onClick: () => onOpenAiDialog("translate"), tip: t("speech_to_text.translate_action") },
    { key: "mindmap",   icon: NetworkIcon, label: "Mind Map",                            tone: "pink",   onClick: () => onOpenAiDialog("mindmap"),   tip: "Générer une mind map" },
    { key: "quiz",      icon: ZapIcon,     label: "Quiz",                                tone: "orange", onClick: () => onOpenAiDialog("quiz"),      tip: "Générer un quiz" },
  ];

  const totalActions = exportActions.length + shareActions.length + aiActions.length + 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="sticky bottom-2 z-20"
    >
      <Card className="border-border/60 overflow-hidden shadow-xl backdrop-blur-xl bg-background/80 supports-[backdrop-filter]:bg-background/65">
        {/* Top accent gradient */}
        <div className="h-0.5 bg-gradient-to-r from-violet-500 via-pink-500 via-amber-500 to-emerald-500" />
        <CardContent className="p-3">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <motion.span
                animate={{ rotate: [0, 12, -8, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 4, ease: "easeInOut" }}
                className="inline-flex"
              >
                <ZapIcon className="h-3 w-3 text-amber-500" />
              </motion.span>
              {t("speech_to_text.quick_actions") !== "speech_to_text.quick_actions"
                ? t("speech_to_text.quick_actions")
                : "Actions rapides"}
            </h3>
            <span className="text-[9px] text-muted-foreground/70 hidden sm:inline-flex items-center gap-1.5">
              <span className="relative inline-flex h-1.5 w-1.5">
                <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-60" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              {totalActions}{" "}
              {t("speech_to_text.actions_label") !== "speech_to_text.actions_label"
                ? t("speech_to_text.actions_label")
                : "actions"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Export group */}
            <div className="flex items-center gap-1 rounded-xl border border-border/40 bg-gradient-to-br from-muted/50 to-muted/10 p-1 shadow-inner shadow-black/[0.02]">
              <span className="px-1.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1">
                <UploadIcon className="h-2.5 w-2.5" />
                <span className="hidden md:inline">Export</span>
              </span>
              {exportActions.map(a => (
                <ActionButton key={a.key} action={a} />
              ))}
            </div>

            {/* Share & save group */}
            <div className="flex items-center gap-1 rounded-xl border border-border/40 bg-gradient-to-br from-muted/50 to-muted/10 p-1 shadow-inner shadow-black/[0.02]">
              <span className="px-1.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1">
                <MailIcon className="h-2.5 w-2.5" />
                <span className="hidden md:inline">Partager</span>
              </span>
              {shareActions.map(a => (
                <ActionButton key={a.key} action={a} />
              ))}
            </div>

            {/* AI workflow group — highlighted */}
            <div className="relative flex items-center gap-1 rounded-xl border border-violet-500/30 bg-gradient-to-r from-violet-500/8 via-pink-500/8 to-orange-500/8 p-1 shadow-sm shadow-violet-500/10">
              <span className="relative px-1.5 text-[9px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400 flex items-center gap-1">
                <motion.span
                  animate={{ scale: [1, 1.2, 1], rotate: [0, 8, 0] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                  className="inline-flex"
                >
                  <SparklesIcon className="h-2.5 w-2.5" />
                </motion.span>
                <span className="hidden md:inline">IA</span>
              </span>
              {aiActions.map(a => (
                <ActionButton key={a.key} action={a} />
              ))}

              {/* Featured primary action: Extract tasks → Kanban */}
              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 500, damping: 28 }}
                onClick={onExtractTasks}
                title={t("speech_to_text.extract_tasks_kanban")}
                aria-label={t("speech_to_text.extract_tasks_kanban")}
                className="group/featured relative inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 bg-[length:200%_100%] bg-[position:0%_50%] px-3 py-1.5 text-[11px] font-semibold text-white shadow-md shadow-pink-500/30 transition-all duration-500 hover:bg-[position:100%_50%] hover:shadow-lg hover:shadow-pink-500/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 focus-visible:ring-offset-1 focus-visible:ring-offset-background overflow-hidden"
              >
                {/* Shimmer sweep */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 transition-all duration-1000 ease-out group-hover/featured:left-full group-hover/featured:opacity-100"
                />
                <span className="relative flex h-5 w-5 items-center justify-center rounded-md bg-white/25 ring-1 ring-inset ring-white/20 transition-transform group-hover/featured:scale-110 group-hover/featured:rotate-6">
                  <SquareKanbanIcon className="h-3 w-3" />
                </span>
                <span className="relative">{t("speech_to_text.extract_tasks_kanban")}</span>
                <motion.span
                  className="relative inline-flex"
                  animate={{ x: [0, 3, 0] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                >
                  <ChevronRightIcon className="h-3 w-3" />
                </motion.span>
              </motion.button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
