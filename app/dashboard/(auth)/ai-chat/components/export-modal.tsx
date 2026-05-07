"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import {
  ChevronRight,
  Download,
  Folder,
  FolderOpen,
  AlignLeft,
  FileCode,
  FileJson,
  FileText,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { motion, AnimatePresence } from "motion/react";
import { format as dfFormat } from "date-fns";
import { usePreferences } from "@/hooks/use-preferences";

import { useAIChatV2Store, type Folder as FolderType, type SubFolder } from "../useAIChatV2Store";

// ─────────────────────────────────────────────────────────────────────────────
// Static data
// ─────────────────────────────────────────────────────────────────────────────

type ExportFormat = "json" | "markdown" | "pdf" | "text";
type ExportScope  = "all" | "selection";

function getFormatOptions(t: (key: string) => string): { id: ExportFormat; label: string; description: string }[] {
  return [
    { id: "json",     label: "JSON",       description: t("ai_chat.structured_reimportable") },
    { id: "markdown", label: "Markdown",   description: t("ai_chat.readable_git") },
    { id: "pdf",      label: "PDF",        description: t("ai_chat.share_archive") },
    { id: "text",     label: t("ai_chat.plain_text"), description: t("ai_chat.simple_light") },
  ];
}

function getFormatLabels(t: (key: string) => string): Record<ExportFormat, string> {
  return {
    json: "JSON", markdown: "Markdown", pdf: "PDF", text: t("ai_chat.plain_text"),
  };
}

const FORMAT_ICONS: Record<ExportFormat, React.ReactNode> = {
  json:     <FileJson  className="h-6 w-6" />,
  markdown: <FileCode  className="h-6 w-6" />,
  pdf:      <FileText  className="h-6 w-6" />,
  text:     <AlignLeft className="h-6 w-6" />,
};

// ─────────────────────────────────────────────────────────────────────────────
// IndeterminateCheckbox — standard checkbox that also supports indeterminate
// ─────────────────────────────────────────────────────────────────────────────

function IndeterminateCheckbox({
  checked,
  indeterminate = false,
  onChange,
  className,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className={cn("h-3.5 w-3.5 rounded accent-primary cursor-pointer shrink-0", className)}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function getFolderAllConvIds(folder: FolderType): string[] {
  return [
    ...folder.conversations.map((c) => c.id),
    ...folder.subFolders.flatMap((sf) => sf.conversations.map((c) => c.id)),
  ];
}

function getSubFolderConvIds(sf: SubFolder): string[] {
  return sf.conversations.map((c) => c.id);
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────────────────────────────────────
// SelectionTree
// ─────────────────────────────────────────────────────────────────────────────

interface SelectionTreeProps {
  selectedIds: Set<string>;
  onToggleConv:      (id: string) => void;
  onToggleFolder:    (folder: FolderType) => void;
  onToggleSubFolder: (sf: SubFolder) => void;
}

function SelectionTree({
  selectedIds,
  onToggleConv,
  onToggleFolder,
  onToggleSubFolder,
}: SelectionTreeProps) {
  const { t } = useTranslation();
  const { standaloneConversations, folders } = useAIChatV2Store();

  const [expandedFolders,    setExpandedFolders]    = useState<Set<string>>(new Set(folders.map((f) => f.id)));
  const [expandedSubFolders, setExpandedSubFolders] = useState<Set<string>>(new Set());

  const toggleExpandFolder    = (id: string) => setExpandedFolders((p)    => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleExpandSubFolder = (id: string) => setExpandedSubFolders((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <ScrollArea className="h-[220px]">
      <div className="py-1.5 pr-2 space-y-0.5 text-sm">

        {/* ── Standalone conversations ── */}
        {standaloneConversations.map((conv) => (
          <label
            key={conv.id}
            className="flex items-center gap-2 rounded-lg px-3 py-1.5 hover:bg-muted/40 transition-colors cursor-pointer"
          >
            <IndeterminateCheckbox
              checked={selectedIds.has(conv.id)}
              onChange={() => onToggleConv(conv.id)}
            />
            <span className="truncate flex-1">{conv.title}</span>
          </label>
        ))}

        {/* ── Folders ── */}
        {folders.map((folder) => {
          const allIds    = getFolderAllConvIds(folder);
          const allSel    = allIds.length > 0 && allIds.every((id) => selectedIds.has(id));
          const someSel   = !allSel && allIds.some((id) => selectedIds.has(id));
          const isExpanded = expandedFolders.has(folder.id);
          const convCount  =
            folder.conversations.length +
            folder.subFolders.reduce((a, sf) => a + sf.conversations.length, 0);

          return (
            <div key={folder.id}>
              {/* Folder header row */}
              <div className="flex items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-muted/40 transition-colors">
                <IndeterminateCheckbox
                  checked={allSel}
                  indeterminate={someSel}
                  onChange={() => onToggleFolder(folder)}
                  className="ml-1"
                />

                {/* Expand chevron */}
                <button
                  onClick={() => toggleExpandFolder(folder.id)}
                  className="flex items-center gap-1.5 flex-1 min-w-0"
                >
                  <motion.span
                    animate={{ rotate: isExpanded ? 90 : 0 }}
                    transition={{ duration: 0.18 }}
                    className="shrink-0"
                  >
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </motion.span>
                  {isExpanded
                    ? <FolderOpen className="h-4 w-4 text-primary shrink-0" />
                    : <Folder     className="h-4 w-4 text-primary shrink-0" />}
                  <span className="truncate font-medium flex-1 text-left">{folder.name}</span>
                </button>

                {convCount > 0 && (
                  <span className="text-[11px] text-muted-foreground shrink-0 mr-1">
                    {convCount} {t("ai_chat.conv_count")}
                  </span>
                )}
              </div>

              {/* Folder children */}
              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="ml-8 pl-2 border-l border-border/40 space-y-0.5">

                      {/* Sub-folders */}
                      {folder.subFolders.map((sf) => {
                        const sfIds   = getSubFolderConvIds(sf);
                        const sfAll   = sfIds.length > 0 && sfIds.every((id) => selectedIds.has(id));
                        const sfSome  = !sfAll && sfIds.some((id) => selectedIds.has(id));
                        const sfExp   = expandedSubFolders.has(sf.id);

                        return (
                          <div key={sf.id}>
                            <div className="flex items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-muted/40 transition-colors">
                              <IndeterminateCheckbox
                                checked={sfAll}
                                indeterminate={sfSome}
                                onChange={() => onToggleSubFolder(sf)}
                              />
                              <button
                                onClick={() => toggleExpandSubFolder(sf.id)}
                                className="flex items-center gap-1.5 flex-1 min-w-0"
                              >
                                <motion.span
                                  animate={{ rotate: sfExp ? 90 : 0 }}
                                  transition={{ duration: 0.18 }}
                                  className="shrink-0"
                                >
                                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                                </motion.span>
                                <Folder className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                <span className="truncate flex-1 text-left text-muted-foreground text-xs">
                                  In {sf.name}
                                </span>
                              </button>
                              {sfIds.length > 0 && (
                                <span className="text-[11px] text-muted-foreground shrink-0 mr-1">
                                  {sfIds.length}
                                </span>
                              )}
                            </div>

                            <AnimatePresence initial={false}>
                              {sfExp && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.18, ease: "easeInOut" }}
                                  className="overflow-hidden"
                                >
                                  <div className="ml-6 pl-2 border-l border-border/40 space-y-0.5">
                                    {sf.conversations.map((conv) => (
                                      <label
                                        key={conv.id}
                                        className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-muted/40 transition-colors cursor-pointer"
                                      >
                                        <IndeterminateCheckbox
                                          checked={selectedIds.has(conv.id)}
                                          onChange={() => onToggleConv(conv.id)}
                                        />
                                        <span className="truncate flex-1 text-xs">{conv.title}</span>
                                      </label>
                                    ))}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}

                      {/* Direct conversations */}
                      {folder.conversations.map((conv) => (
                        <label
                          key={conv.id}
                          className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/40 transition-colors cursor-pointer"
                        >
                          <IndeterminateCheckbox
                            checked={selectedIds.has(conv.id)}
                            onChange={() => onToggleConv(conv.id)}
                          />
                          <span className="truncate flex-1">{conv.title}</span>
                        </label>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main ExportModal
// ─────────────────────────────────────────────────────────────────────────────

export interface ExportModalProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function ExportModal({ open, onOpenChange }: ExportModalProps) {
  const { t } = useTranslation();
  const { dateFnsDatePattern } = usePreferences();
  const { standaloneConversations, folders, folderPromptConfigs } = useAIChatV2Store();
  const FORMAT_OPTIONS = getFormatOptions(t);
  const FORMAT_LABELS = getFormatLabels(t);

  const [format,        setFormat]        = useState<ExportFormat>("json");
  const [scope,         setScope]         = useState<ExportScope>("all");
  const [selectedIds,   setSelectedIds]   = useState<Set<string>>(new Set());

  // Reset selection when modal opens
  useEffect(() => {
    if (open) {
      setScope("all");
      setSelectedIds(new Set());
      setFormat("json");
    }
  }, [open]);

  // ── Toggle helpers ──────────────────────────────────────────────────────────
  const toggleConv = (id: string) =>
    setSelectedIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const toggleFolder = (folder: FolderType) => {
    const ids    = getFolderAllConvIds(folder);
    const allSel = ids.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const n = new Set(prev);
      allSel ? ids.forEach((id) => n.delete(id)) : ids.forEach((id) => n.add(id));
      return n;
    });
  };

  const toggleSubFolder = (sf: SubFolder) => {
    const ids    = getSubFolderConvIds(sf);
    const allSel = ids.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const n = new Set(prev);
      allSel ? ids.forEach((id) => n.delete(id)) : ids.forEach((id) => n.add(id));
      return n;
    });
  };

  // ── Derived stats ───────────────────────────────────────────────────────────
  const allConvCount =
    standaloneConversations.length +
    folders.reduce(
      (acc, f) =>
        acc + f.conversations.length + f.subFolders.reduce((a, sf) => a + sf.conversations.length, 0),
      0
    );

  const selectedConvCount = scope === "all"
    ? allConvCount
    : standaloneConversations.filter((c) => selectedIds.has(c.id)).length +
      folders.reduce(
        (acc, f) =>
          acc +
          f.conversations.filter((c) => selectedIds.has(c.id)).length +
          f.subFolders.reduce((a, sf) => a + sf.conversations.filter((c) => selectedIds.has(c.id)).length, 0),
        0
      );

  const selectedFolderCount = scope === "all"
    ? folders.length
    : folders.filter((f) => getFolderAllConvIds(f).some((id) => selectedIds.has(id))).length;

  const selectedSubFolderCount = scope === "all"
    ? folders.reduce((acc, f) => acc + f.subFolders.length, 0)
    : folders.reduce(
        (acc, f) => acc + f.subFolders.filter((sf) => sf.conversations.some((c) => selectedIds.has(c.id))).length,
        0
      );

  // ── Build export payload ────────────────────────────────────────────────────
  const buildPayload = () => {
    const filterConv = (id: string) => scope === "all" || selectedIds.has(id);

    const standalone = standaloneConversations
      .filter((c) => filterConv(c.id))
      .map((c) => ({ id: c.id, title: c.title }));

    const foldersData = folders
      .map((f) => {
        const convs = f.conversations.filter((c) => filterConv(c.id)).map((c) => ({ id: c.id, title: c.title }));
        const subs  = f.subFolders
          .map((sf) => ({
            id:            sf.id,
            name:          sf.name,
            conversations: sf.conversations.filter((c) => filterConv(c.id)).map((c) => ({ id: c.id, title: c.title })),
          }))
          .filter((sf) => sf.conversations.length > 0);
        return { id: f.id, name: f.name, promptConfig: folderPromptConfigs[f.id] ?? null, conversations: convs, subFolders: subs };
      })
      .filter((f) => f.conversations.length > 0 || f.subFolders.length > 0);

    return {
      exportDate: new Date().toISOString(),
      stats: { conversations: selectedConvCount, folders: selectedFolderCount, subFolders: selectedSubFolderCount },
      standalone,
      folders: foldersData,
    };
  };

  // ── Export ──────────────────────────────────────────────────────────────────
  const handleExport = () => {
    const data = buildPayload();
    const date = new Date().toISOString().slice(0, 10);

    if (format === "json") {
      downloadBlob(JSON.stringify(data, null, 2), `conversations-${date}.json`, "application/json");

    } else if (format === "markdown") {
      let md = `# Conversations exportées\n\n`;
      md += `> Exporté le ${dfFormat(new Date(), dateFnsDatePattern)} — ${selectedConvCount} conversations, ${selectedFolderCount} dossiers\n\n`;
      if (data.standalone.length > 0) {
        md += `## Conversations\n\n`;
        data.standalone.forEach((c) => { md += `- ${c.title}\n`; });
        md += "\n";
      }
      data.folders.forEach((f) => {
        const cfg = f.promptConfig;
        md += `## 📁 ${f.name}`;
        if (cfg?.type) md += ` *(type: ${cfg.type}, confiance: ${cfg.confidence})*`;
        md += "\n\n";
        f.conversations.forEach((c) => { md += `- ${c.title}\n`; });
        f.subFolders.forEach((sf) => {
          md += `\n### 📂 ${sf.name}\n\n`;
          sf.conversations.forEach((c) => { md += `- ${c.title}\n`; });
        });
        md += "\n";
      });
      downloadBlob(md, `conversations-${date}.md`, "text/markdown");

    } else if (format === "text") {
      const LINE = "─".repeat(40);
      let txt = `CONVERSATIONS EXPORTÉES\n${LINE}\n`;
      txt += `Exporté le ${dfFormat(new Date(), dateFnsDatePattern)}\n\n`;
      if (data.standalone.length > 0) {
        txt += `CONVERSATIONS\n${LINE}\n`;
        data.standalone.forEach((c) => { txt += `  • ${c.title}\n`; });
        txt += "\n";
      }
      data.folders.forEach((f) => {
        const cfg = f.promptConfig;
        txt += `DOSSIER : ${f.name.toUpperCase()}\n`;
        if (cfg?.type) txt += `  Type: ${cfg.type}  |  Confiance: ${cfg.confidence}\n`;
        txt += `${LINE}\n`;
        f.conversations.forEach((c) => { txt += `  • ${c.title}\n`; });
        f.subFolders.forEach((sf) => {
          txt += `\n  [${sf.name}]\n`;
          sf.conversations.forEach((c) => { txt += `    • ${c.title}\n`; });
        });
        txt += "\n";
      });
      downloadBlob(txt, `conversations-${date}.txt`, "text/plain");

    } else if (format === "pdf") {
      const win = window.open("", "_blank");
      if (win) { win.document.write(buildPdfHtml(data)); win.document.close(); win.print(); }
    }

    onOpenChange(false);
  };

  const buildPdfHtml = (data: ReturnType<typeof buildPayload>) => {
    let body = "";
    if (data.standalone.length > 0) {
      body += `<h2>Conversations</h2><ul>`;
      data.standalone.forEach((c) => { body += `<li>${c.title}</li>`; });
      body += `</ul>`;
    }
    data.folders.forEach((f) => {
      const cfg = f.promptConfig;
      body += `<h2>📁 ${f.name}`;
      if (cfg?.type) body += ` <span class="badge">Type: ${cfg.type} | Confiance: ${cfg.confidence}</span>`;
      body += `</h2>`;
      if (f.conversations.length > 0) {
        body += `<ul>`;
        f.conversations.forEach((c) => { body += `<li>${c.title}</li>`; });
        body += `</ul>`;
      }
      f.subFolders.forEach((sf) => {
        body += `<h3>📂 ${sf.name}</h3><ul>`;
        sf.conversations.forEach((c) => { body += `<li>${c.title}</li>`; });
        body += `</ul>`;
      });
    });
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Conversations exportées</title>
<style>body{font-family:-apple-system,sans-serif;max-width:800px;margin:0 auto;padding:32px;color:#111}
h1{font-size:22px;border-bottom:2px solid #333;padding-bottom:8px}h2{font-size:16px;margin-top:24px}
h3{font-size:13px;margin-top:14px;color:#444}ul{margin:0 0 8px;padding-left:20px}
li{margin:3px 0;font-size:13px}.meta{color:#666;font-size:12px;margin-bottom:24px}
.badge{background:#f0f0f0;padding:2px 6px;border-radius:4px;font-size:11px;font-weight:normal}
@media print{body{padding:0}}</style></head><body>
<h1>Conversations exportées</h1>
<p class="meta">Exporté le ${dfFormat(new Date(), dateFnsDatePattern)} — ${data.stats.conversations} conversations · ${data.stats.folders} dossiers</p>
${body}</body></html>`;
  };

  const canExport = scope === "all" || selectedConvCount > 0;

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] gap-0 p-0 overflow-hidden">

        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl select-none">📦</span>
            <div>
              <DialogTitle className="text-base font-semibold leading-tight">
                {t("ai_chat.export_conversations")}
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t("ai_chat.select_items_to_export")}
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-5 space-y-4">

          {/* ── Périmètre ── */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              {t("ai_chat.scope")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {/* Tout exporter */}
              <button
                onClick={() => setScope("all")}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left transition-all duration-150",
                  scope === "all"
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm"
                    : "border-border bg-background hover:bg-muted/50"
                )}
              >
                <Folder className={cn("h-5 w-5 shrink-0", scope === "all" ? "text-amber-500" : "text-muted-foreground")} />
                <span className={cn("text-sm font-medium", scope === "all" ? "text-primary" : "text-foreground")}>
                  {t("ai_chat.export_all")}
                </span>
              </button>

              {/* Sélection */}
              <button
                onClick={() => setScope("selection")}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left transition-all duration-150",
                  scope === "selection"
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm"
                    : "border-border bg-background hover:bg-muted/50"
                )}
              >
                <div className={cn(
                  "h-5 w-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors",
                  scope === "selection" ? "border-primary bg-primary" : "border-muted-foreground/50"
                )}>
                  {scope === "selection" && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                </div>
                <span className={cn("text-sm font-medium", scope === "selection" ? "text-primary" : "text-foreground")}>
                  {t("ai_chat.selection")}
                </span>
              </button>
            </div>

            {/* Expandable tree (Sélection only) */}
            <AnimatePresence initial={false}>
              {scope === "selection" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="rounded-xl border bg-muted/10 mt-1">
                    <SelectionTree
                      selectedIds={selectedIds}
                      onToggleConv={toggleConv}
                      onToggleFolder={toggleFolder}
                      onToggleSubFolder={toggleSubFolder}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── Format d'export ── */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              {t("ai_chat.export_format")}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {FORMAT_OPTIONS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFormat(f.id)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border py-3.5 px-2 text-center transition-all duration-150",
                    format === f.id
                      ? "border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm"
                      : "border-border bg-background hover:bg-muted/50"
                  )}
                >
                  <span className={cn("transition-colors", format === f.id ? "text-primary" : "text-muted-foreground")}>
                    {FORMAT_ICONS[f.id]}
                  </span>
                  <span className={cn("text-xs font-semibold leading-tight", format === f.id ? "text-primary" : "text-foreground")}>
                    {f.label}
                  </span>
                  <span className="text-[10px] text-muted-foreground leading-tight text-center">
                    {f.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* ── Résumé ── */}
          <div className="rounded-xl border bg-muted/30 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
              {t("ai_chat.export_summary")}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-semibold">{selectedConvCount} {t("ai_chat.conversations_label")}</span>
              <span className="text-muted-foreground">·</span>
              <span className="font-semibold">{selectedFolderCount} {t("ai_chat.folders_label")}</span>
              {selectedSubFolderCount > 0 && (
                <>
                  <span className="text-muted-foreground">·</span>
                  <span className="font-semibold">{selectedSubFolderCount} {t("ai_chat.subfolders_label")}</span>
                </>
              )}
              <span className="text-muted-foreground">·</span>
              <span className="font-semibold text-primary">{t("ai_chat.format_colon")}&nbsp;{FORMAT_LABELS[format]}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t px-6 py-3">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("ai_chat.cancel")}
          </Button>
          <Button
            onClick={handleExport}
            disabled={!canExport}
            className="gap-2 px-5 font-semibold"
          >
            <Download className="h-4 w-4" />
            {t("ai_chat.export")} ({selectedConvCount})
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
