"use client";

import React, { useState } from "react";
import { Check, Loader2, Plug, RefreshCw, Unplug } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/hooks/use-permissions";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type ConnectionStatus = "idle" | "connecting" | "connected" | "importing" | "done";

interface McpApp {
  id: string;
  name: string;
  description: string;
  letter: string;
  color: string;
}

const kanbanApps: McpApp[] = [
  { id: "trello", name: "Trello", description: "Boards, listes et cartes", letter: "T", color: "bg-blue-500" },
  { id: "jira", name: "Jira", description: "Sprints, epics et stories Agile", letter: "J", color: "bg-blue-600" },
  { id: "linear", name: "Linear", description: "Issues, cycles et projets", letter: "L", color: "bg-violet-500" },
  { id: "asana", name: "Asana", description: "Projets, sections et sous-tâches", letter: "A", color: "bg-rose-500" },
  { id: "clickup", name: "ClickUp", description: "Vues board, listes et espaces", letter: "C", color: "bg-purple-500" },
  { id: "monday", name: "Monday.com", description: "Boards, groupes et items", letter: "M", color: "bg-red-500" },
  { id: "basecamp", name: "Basecamp", description: "To-dos, hill charts et projets", letter: "B", color: "bg-emerald-500" },
  { id: "shortcut", name: "Shortcut", description: "Stories, epics et itérations", letter: "S", color: "bg-indigo-500" },
];

const todoApps: McpApp[] = [
  { id: "todoist", name: "Todoist", description: "Projets, tâches et filtres", letter: "T", color: "bg-red-500" },
  { id: "notion", name: "Notion", description: "Databases kanban et tâches", letter: "N", color: "bg-gray-800" },
  { id: "ticktick", name: "TickTick", description: "Tâches, habitudes et listes", letter: "T", color: "bg-blue-400" },
  { id: "things3", name: "Things 3", description: "Tâches GTD — macOS / iOS", letter: "T", color: "bg-sky-500" },
  { id: "ms-todo", name: "Microsoft To Do", description: "Listes et tâches Microsoft 365", letter: "M", color: "bg-blue-600" },
  { id: "google-tasks", name: "Google Tasks", description: "Tâches liées à Gmail / Calendar", letter: "G", color: "bg-blue-500" },
  { id: "apple-reminders", name: "Apple Reminders", description: "Rappels et listes iCloud", letter: "A", color: "bg-gray-500" },
];

const devopsApps: McpApp[] = [
  { id: "github", name: "GitHub Projects", description: "Issues, projects v2 et milestones", letter: "G", color: "bg-gray-800" },
  { id: "gitlab", name: "GitLab Boards", description: "Issues, boards et epics", letter: "G", color: "bg-orange-500" },
  { id: "bitbucket", name: "Bitbucket", description: "Issues et pipelines Atlassian", letter: "B", color: "bg-blue-600" },
  { id: "azure-devops", name: "Azure DevOps", description: "Work items, sprints et boards", letter: "A", color: "bg-cyan-600" },
];

const automationApps: McpApp[] = [
  { id: "n8n", name: "n8n", description: "Workflows et tâches automatisées", letter: "n", color: "bg-orange-500" },
  { id: "zapier", name: "Zapier", description: "Zaps et actions déclenchées", letter: "Z", color: "bg-orange-400" },
  { id: "make", name: "Make", description: "Scénarios et modules planifiés", letter: "M", color: "bg-violet-600" },
  { id: "airtable", name: "Airtable", description: "Bases, vues kanban et automations", letter: "A", color: "bg-teal-500" },
];

function McpAppRow({
  app,
  status,
  onConnect,
  onImport,
  onDisconnect,
}: {
  app: McpApp;
  status: ConnectionStatus;
  onConnect: () => void;
  onImport: () => void;
  onDisconnect: () => void;
}) {
  return (
    <div
      className={cn(
        "flex w-full items-center gap-3 rounded-lg border p-3 transition-colors",
        status === "connected" && "border-green-200 dark:border-green-900",
        status === "done" && "border-green-200 bg-green-50/50 dark:border-green-900 dark:bg-green-950/30"
      )}>
      <div
        className={`flex size-10 shrink-0 items-center justify-center rounded-full ${app.color} text-sm font-bold text-white`}>
        {app.letter}
      </div>
      <div className="flex-1 text-start">
        <p className="text-sm font-medium">{app.name}</p>
        <p className="text-muted-foreground text-xs">{app.description}</p>
      </div>
      <div className="flex items-center gap-1.5">
        {status === "idle" && (
          <Button size="sm" variant="outline" onClick={onConnect}>
            <Plug className="size-3.5" />
            Connecteur
          </Button>
        )}
        {status === "connecting" && (
          <Button size="sm" variant="outline" disabled>
            <Loader2 className="size-3.5 animate-spin" />
            Connexion...
          </Button>
        )}
        {status === "connected" && (
          <div className="flex items-center gap-1.5">
            <Button size="sm" onClick={onImport}>
              <RefreshCw className="size-3.5" />
              Importer
            </Button>
            <Button size="icon" variant="ghost" className="size-8" onClick={onDisconnect}>
              <Unplug className="text-muted-foreground size-3.5" />
            </Button>
          </div>
        )}
        {status === "importing" && (
          <Button size="sm" variant="outline" disabled>
            <Loader2 className="size-3.5 animate-spin" />
            Import...
          </Button>
        )}
        {status === "done" && (
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="border-green-300 text-green-600 dark:border-green-800 dark:text-green-400">
              <Check className="me-1 size-3" />
              Importé
            </Badge>
            <Button size="icon" variant="ghost" className="size-8" onClick={onDisconnect}>
              <Unplug className="text-muted-foreground size-3.5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

interface Props {
  children: React.ReactNode;
}

export function ImportTasksDialog({ children }: Props) {
  const { hasPermission } = usePermissions();
  const [statuses, setStatuses] = useState<Record<string, ConnectionStatus>>({});

  if (!hasPermission("kanban", "import")) return null;

  const simulateConnect = (appId: string) => {
    setStatuses((prev) => ({ ...prev, [appId]: "connecting" }));
    setTimeout(() => {
      setStatuses((prev) => ({ ...prev, [appId]: "connected" }));
    }, 1500);
  };

  const simulateImport = (appId: string) => {
    setStatuses((prev) => ({ ...prev, [appId]: "importing" }));
    setTimeout(() => {
      setStatuses((prev) => ({ ...prev, [appId]: "done" }));
    }, 2500);
  };

  const disconnect = (appId: string) => {
    setStatuses((prev) => ({ ...prev, [appId]: "idle" }));
  };

  const sections = [
    { title: "Kanban & Gestion de projet", apps: kanbanApps },
    { title: "Productivité & To-Do", apps: todoApps },
    { title: "DevOps & Code", apps: devopsApps },
    { title: "Automatisation", apps: automationApps },
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-md overflow-y-auto p-0">
        <DialogHeader className="px-6 pt-6 pb-0">
          <DialogTitle>Importer des tâches</DialogTitle>
          <DialogDescription>
            Synchronisez vos boards et tâches depuis vos outils favoris
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-6">
          {sections.map((section) => (
            <div key={section.title} className="mt-5">
              <p className="text-muted-foreground mb-3 text-xs font-semibold uppercase tracking-wider">
                {section.title}
              </p>
              <div className="space-y-2">
                {section.apps.map((app) => (
                  <McpAppRow
                    key={app.id}
                    app={app}
                    status={statuses[app.id] ?? "idle"}
                    onConnect={() => simulateConnect(app.id)}
                    onImport={() => simulateImport(app.id)}
                    onDisconnect={() => disconnect(app.id)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
