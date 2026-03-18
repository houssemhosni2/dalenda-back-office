"use client";

import React, { useState } from "react";
import { ArrowLeft, Check, ChevronRight, Loader2, Plug, RefreshCw, Unplug } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";

type ConnectionStatus = "idle" | "connecting" | "connected" | "importing" | "done" | "error";

interface Account {
  id: string;
  name: string;
  descriptionKey: string;
  letter: string;
  color: string;
  fields: { key: string; label: string; placeholder: string; type?: string }[];
}

interface McpApp {
  id: string;
  name: string;
  description: string;
  letter: string;
  color: string;
}

const accounts: Account[] = [
  {
    id: "google-keep",
    name: "Google Keep",
    descriptionKey: "notes.sync_from_google",
    letter: "G",
    color: "bg-green-500",
    fields: [
      { key: "email", label: "Adresse e-mail", placeholder: "vous@gmail.com", type: "email" },
      { key: "password", label: "Mot de passe", placeholder: "Votre mot de passe", type: "password" },
    ],
  },
  {
    id: "apple-notes",
    name: "Apple Notes",
    descriptionKey: "notes.import_from_icloud",
    letter: "A",
    color: "bg-gray-500",
    fields: [
      { key: "appleId", label: "Identifiant Apple", placeholder: "vous@icloud.com", type: "email" },
      { key: "password", label: "Mot de passe", placeholder: "Votre mot de passe", type: "password" },
    ],
  },
];

const mcpApps: McpApp[] = [
  {
    id: "obsidian",
    name: "Obsidian",
    description: "Vault local — markdown",
    letter: "O",
    color: "bg-indigo-500",
  },
  {
    id: "notion",
    name: "Notion",
    description: "Notes, bases de données, wikis",
    letter: "N",
    color: "bg-gray-800",
  },
  {
    id: "logseq",
    name: "Logseq",
    description: "Graphe de connaissances local",
    letter: "L",
    color: "bg-blue-500",
  },
  {
    id: "roam-research",
    name: "Roam Research",
    description: "Notes en réseau — bidirectional links",
    letter: "R",
    color: "bg-sky-500",
  },
  {
    id: "joplin",
    name: "Joplin",
    description: "Notes open-source chiffrées",
    letter: "J",
    color: "bg-teal-500",
  },
  {
    id: "anytype",
    name: "Anytype",
    description: "Notes décentralisées & objets liés",
    letter: "A",
    color: "bg-red-500",
  },
  {
    id: "standard-notes",
    name: "Standard Notes",
    description: "Notes chiffrées end-to-end",
    letter: "S",
    color: "bg-blue-600",
  },
  {
    id: "evernote",
    name: "Evernote",
    description: "Import ENEX classique",
    letter: "E",
    color: "bg-green-600",
  },
];

interface Props {
  children: React.ReactNode;
}

export function ImportNotesDialog({ children }: Props) {
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [mcpStatuses, setMcpStatuses] = useState<Record<string, ConnectionStatus>>({});
  const [accountStatus, setAccountStatus] = useState<ConnectionStatus>("idle");
  const [importProgress, setImportProgress] = useState(0);
  const [importedCount, setImportedCount] = useState(0);
  const { t } = useTranslation();

  const handleReset = () => {
    setSelectedAccount(null);
    setAccountStatus("idle");
    setImportProgress(0);
    setImportedCount(0);
  };

  const simulateAccountConnect = () => {
    setAccountStatus("connecting");
    setTimeout(() => {
      setAccountStatus("connected");
    }, 1500);
  };

  const simulateAccountImport = () => {
    setAccountStatus("importing");
    setImportProgress(0);
    const total = 12;
    let current = 0;
    const interval = setInterval(() => {
      current++;
      setImportProgress(Math.round((current / total) * 100));
      setImportedCount(current);
      if (current >= total) {
        clearInterval(interval);
        setAccountStatus("done");
      }
    }, 300);
  };

  const simulateMcpConnect = (appId: string) => {
    setMcpStatuses((prev) => ({ ...prev, [appId]: "connecting" }));
    setTimeout(() => {
      setMcpStatuses((prev) => ({ ...prev, [appId]: "connected" }));
    }, 1500);
  };

  const simulateMcpImport = (appId: string) => {
    setMcpStatuses((prev) => ({ ...prev, [appId]: "importing" }));
    setTimeout(() => {
      setMcpStatuses((prev) => ({ ...prev, [appId]: "done" }));
    }, 2500);
  };

  const disconnectMcp = (appId: string) => {
    setMcpStatuses((prev) => ({ ...prev, [appId]: "idle" }));
  };

  // Account detail view
  if (selectedAccount) {
    return (
      <Dialog>
        <DialogTrigger asChild>{children}</DialogTrigger>
        <DialogContent className="max-h-[85vh] max-w-md overflow-y-auto p-0">
          <DialogHeader className="px-6 pt-6 pb-0">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="size-8" onClick={handleReset}>
                <ArrowLeft className="size-4" />
              </Button>
              <DialogTitle>{selectedAccount.name}</DialogTitle>
            </div>
          </DialogHeader>

          <div className="space-y-6 px-6 pb-6">
            <div className="flex items-center gap-3 pt-2">
              <div
                className={`flex size-12 shrink-0 items-center justify-center rounded-full ${selectedAccount.color} text-lg font-bold text-white`}
              >
                {selectedAccount.letter}
              </div>
              <div>
                <p className="font-medium">{selectedAccount.name}</p>
                <p className="text-muted-foreground text-sm">{t(selectedAccount.descriptionKey)}</p>
              </div>
            </div>

            {accountStatus === "idle" && (
              <>
                <div className="space-y-4">
                  {selectedAccount.fields.map((field) => (
                    <div key={field.key} className="space-y-2">
                      <Label htmlFor={field.key}>{field.label}</Label>
                      <Input
                        id={field.key}
                        type={field.type ?? "text"}
                        placeholder={field.placeholder}
                      />
                    </div>
                  ))}
                </div>
                <Button className="w-full" onClick={simulateAccountConnect}>
                  <Plug className="size-4" />
                  {t("notes.connect")}
                </Button>
              </>
            )}

            {accountStatus === "connecting" && (
              <div className="flex flex-col items-center gap-3 py-8">
                <Loader2 className="text-primary size-8 animate-spin" />
                <p className="text-muted-foreground text-sm">{t("notes.connecting")}</p>
              </div>
            )}

            {accountStatus === "connected" && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-900 dark:bg-green-950">
                  <Check className="size-4 text-green-600" />
                  <p className="text-sm font-medium text-green-700 dark:text-green-400">
                    {t("notes.account_connected")}
                  </p>
                </div>
                <Button className="w-full" onClick={simulateAccountImport}>
                  <RefreshCw className="size-4" />
                  {t("notes.import_notes_btn")}
                </Button>
              </div>
            )}

            {accountStatus === "importing" && (
              <div className="space-y-4 py-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{t("notes.importing")}</span>
                  <span className="font-medium">{importedCount} {t("notes.notes_count")}</span>
                </div>
                <Progress value={importProgress} />
                <p className="text-muted-foreground text-center text-xs">
                  {importProgress}% {t("notes.complete")}
                </p>
              </div>
            )}

            {accountStatus === "done" && (
              <div className="space-y-4">
                <div className="flex flex-col items-center gap-3 py-6">
                  <div className="flex size-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-950">
                    <Check className="size-6 text-green-600" />
                  </div>
                  <div className="text-center">
                    <p className="font-medium">{t("notes.import_complete")}</p>
                    <p className="text-muted-foreground text-sm">
                      {importedCount} {t("notes.notes_imported_success")}
                    </p>
                  </div>
                </div>
                <Button variant="outline" className="w-full" onClick={handleReset}>
                  <ArrowLeft className="size-4" />
                  {t("notes.back")}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Main list view
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-md overflow-y-auto p-0">
        <DialogHeader className="px-6 pt-6 pb-0">
          <DialogTitle>{t("notes.import_notes")}</DialogTitle>
        </DialogHeader>

        <div className="px-6 pb-6">
          {/* Comptes */}
          <div className="mt-4">
            <p className="text-muted-foreground mb-3 text-xs font-semibold uppercase tracking-wider">
              {t("notes.accounts")}
            </p>
            <div className="space-y-2">
              {accounts.map((account) => (
                <button
                  key={account.id}
                  type="button"
                  className="hover:bg-muted/50 flex w-full items-center gap-3 rounded-lg border p-3 transition-colors"
                  onClick={() => setSelectedAccount(account)}
                >
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full ${account.color} text-sm font-bold text-white`}
                  >
                    {account.letter}
                  </div>
                  <div className="flex-1 text-start">
                    <p className="text-sm font-medium">{account.name}</p>
                    <p className="text-muted-foreground text-xs">{t(account.descriptionKey)}</p>
                  </div>
                  <ChevronRight className="text-muted-foreground size-4" />
                </button>
              ))}
            </div>
          </div>

          {/* Applications MCP */}
          <div className="mt-6">
            <p className="text-muted-foreground mb-3 text-xs font-semibold uppercase tracking-wider">
              {t("notes.applications_mcp")}
            </p>
            <div className="space-y-2">
              {mcpApps.map((app) => {
                const status = mcpStatuses[app.id] ?? "idle";
                return (
                  <div
                    key={app.id}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg border p-3 transition-colors",
                      status === "connected" && "border-green-200 dark:border-green-900",
                      status === "done" && "border-green-200 bg-green-50/50 dark:border-green-900 dark:bg-green-950/30"
                    )}
                  >
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full ${app.color} text-sm font-bold text-white`}
                    >
                      {app.letter}
                    </div>
                    <div className="flex-1 text-start">
                      <p className="text-sm font-medium">{app.name}</p>
                      <p className="text-muted-foreground text-xs">{app.description}</p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {status === "idle" && (
                        <Button size="sm" variant="outline" onClick={() => simulateMcpConnect(app.id)}>
                          <Plug className="size-3.5" />
                          MCP
                        </Button>
                      )}

                      {status === "connecting" && (
                        <Button size="sm" variant="outline" disabled>
                          <Loader2 className="size-3.5 animate-spin" />
                          {t("notes.connecting_short")}
                        </Button>
                      )}

                      {status === "connected" && (
                        <div className="flex items-center gap-1.5">
                          <Button size="sm" onClick={() => simulateMcpImport(app.id)}>
                            <RefreshCw className="size-3.5" />
                            {t("notes.import_btn")}
                          </Button>
                          <Button size="icon" variant="ghost" className="size-8" onClick={() => disconnectMcp(app.id)}>
                            <Unplug className="text-muted-foreground size-3.5" />
                          </Button>
                        </div>
                      )}

                      {status === "importing" && (
                        <Button size="sm" variant="outline" disabled>
                          <Loader2 className="size-3.5 animate-spin" />
                          {t("notes.import_progress")}
                        </Button>
                      )}

                      {status === "done" && (
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline" className="border-green-300 text-green-600 dark:border-green-800 dark:text-green-400">
                            <Check className="me-1 size-3" />
                            {t("notes.imported")}
                          </Badge>
                          <Button size="icon" variant="ghost" className="size-8" onClick={() => disconnectMcp(app.id)}>
                            <Unplug className="text-muted-foreground size-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
