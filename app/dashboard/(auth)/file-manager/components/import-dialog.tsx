"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ── Source definitions ─────────────────────────────────────────────────────────

interface Source {
  id: string;
  name: string;
  descKey: string;
  initial: string;
  color: string;
  sourceName: string; // maps to summary card source
}

const SECTIONS: { titleKey: string; sources: Source[] }[] = [
  {
    titleKey: "fm.cloud_storage",
    sources: [
      { id: "google-drive", name: "Google Drive",  descKey: "fm.google_drive_desc",  initial: "G", color: "bg-blue-500",   sourceName: "Google Drive" },
      { id: "onedrive",     name: "OneDrive",       descKey: "fm.onedrive_desc",      initial: "O", color: "bg-sky-500",    sourceName: "OneDrive" },
      { id: "dropbox",      name: "Dropbox",        descKey: "fm.dropbox_desc",       initial: "D", color: "bg-blue-700",   sourceName: "Cloud Dalenda" },
      { id: "icloud",       name: "iCloud Drive",   descKey: "fm.icloud_desc",        initial: "i", color: "bg-gray-500",   sourceName: "Cloud Dalenda" },
    ],
  },
  {
    titleKey: "fm.productivity",
    sources: [
      { id: "notion",      name: "Notion",      descKey: "fm.notion_desc",      initial: "N", color: "bg-black",       sourceName: "Cloud Dalenda" },
      { id: "confluence",  name: "Confluence",  descKey: "fm.confluence_desc",  initial: "C", color: "bg-blue-600",   sourceName: "Cloud Dalenda" },
      { id: "coda",        name: "Coda",        descKey: "fm.coda_desc",        initial: "C", color: "bg-red-500",    sourceName: "Cloud Dalenda" },
      { id: "airtable",    name: "Airtable",    descKey: "fm.airtable_desc",    initial: "A", color: "bg-yellow-500", sourceName: "Cloud Dalenda" },
      { id: "slack",       name: "Slack",       descKey: "fm.slack_desc",       initial: "S", color: "bg-purple-600", sourceName: "Cloud Dalenda" },
    ],
  },
  {
    titleKey: "fm.code_devops",
    sources: [
      { id: "github",  name: "GitHub",  descKey: "fm.github_desc",  initial: "G", color: "bg-gray-900",  sourceName: "Cloud Dalenda" },
      { id: "gitlab",  name: "GitLab",  descKey: "fm.gitlab_desc",  initial: "G", color: "bg-orange-600", sourceName: "Cloud Dalenda" },
      { id: "figma",   name: "Figma",   descKey: "fm.figma_desc",   initial: "F", color: "bg-violet-500", sourceName: "Cloud Dalenda" },
    ],
  },
];

// Demo files generated per source
const DEMO_FILES: Record<string, { name: string; type: string; size: number }[]> = {
  "google-drive": [
    { name: "rapport-q1.docx", type: "document", size: 1500000 },
    { name: "budget-2025.xlsx", type: "document", size: 850000 },
    { name: "photo-equipe.jpg", type: "image", size: 3200000 },
  ],
  "onedrive": [
    { name: "presentation-client.pptx", type: "document", size: 4200000 },
    { name: "notes-reunion.docx", type: "document", size: 320000 },
  ],
  "dropbox": [
    { name: "maquette-v2.png", type: "image", size: 2800000 },
    { name: "archive-projet.zip", type: "archive", size: 15000000 },
  ],
  "icloud": [
    { name: "scan-contrat.pdf", type: "document", size: 1200000 },
  ],
  "notion": [
    { name: "wiki-projet.pdf", type: "document", size: 900000 },
  ],
  "github": [
    { name: "release-v3.2.zip", type: "archive", size: 8500000 },
  ],
  "figma": [
    { name: "design-system.png", type: "image", size: 5400000 },
  ],
};

// ── Component ──────────────────────────────────────────────────────────────────

interface ImportDialogProps {
  onFilesImported?: (files: { name: string; type: string; size: number; source: string }[]) => void;
}

export function ImportDialog({ onFilesImported }: ImportDialogProps) {
  const { t } = useTranslation();
  const [open, setOpen] = React.useState(false);

  const handleConnect = (source: Source) => {
    const demoFiles = DEMO_FILES[source.id] ?? [
      { name: `fichier-${source.name.toLowerCase()}.pdf`, type: "document", size: 500000 },
    ];
    const files = demoFiles.map((f) => ({ ...f, source: source.sourceName }));
    onFilesImported?.(files);
    toast.success(t("fm.files_imported_from", { count: files.length, source: source.name }));
    setOpen(false);
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Download className="size-4" />
        <span className="hidden sm:inline">{t("fm.import")}</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("fm.import_files")}</DialogTitle>
            <DialogDescription>
              {t("fm.import_desc")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-1 max-h-[60vh] overflow-y-auto pr-1">
            {SECTIONS.map((section) => (
              <div key={section.titleKey} className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground px-1">
                  {t(section.titleKey)}
                </p>
                <div className="space-y-1">
                  {section.sources.map((source) => (
                    <button
                      key={source.id}
                      onClick={() => handleConnect(source)}
                      className="flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left hover:bg-muted transition-colors"
                    >
                      <div className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white",
                        source.color
                      )}>
                        {source.initial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-none">{source.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{t(source.descKey)}</p>
                      </div>
                      <span className="shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Connecteur
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
