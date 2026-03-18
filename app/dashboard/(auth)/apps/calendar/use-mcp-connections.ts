"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface McpApp {
  id: string;
  name: string;
  icon: string;
  description: string;
  connected: boolean;
}

const DEFAULT_MCP_APPS: McpApp[] = [
  { id: "notion", name: "Notion", icon: "N", description: "Bases de données et pages Notion", connected: false },
  { id: "slack", name: "Slack", icon: "S", description: "Canaux et messages Slack", connected: false },
  { id: "github", name: "GitHub", icon: "GH", description: "Issues et PRs GitHub", connected: false },
  { id: "jira", name: "Jira", icon: "J", description: "Tickets et sprints Jira", connected: false },
  { id: "linear", name: "Linear", icon: "L", description: "Issues et cycles Linear", connected: false },
  { id: "asana", name: "Asana", icon: "A", description: "Tâches et projets Asana", connected: false },
  { id: "trello", name: "Trello", icon: "T", description: "Cartes et tableaux Trello", connected: false },
];

interface McpConnectionsStore {
  apps: McpApp[];
  connect: (id: string) => void;
  disconnect: (id: string) => void;
  connectedApps: () => McpApp[];
}

export const useMcpConnections = create<McpConnectionsStore>()(
  persist(
    (set, get) => ({
      apps: DEFAULT_MCP_APPS,
      connect: (id) =>
        set((state) => ({
          apps: state.apps.map((app) => (app.id === id ? { ...app, connected: true } : app)),
        })),
      disconnect: (id) =>
        set((state) => ({
          apps: state.apps.map((app) => (app.id === id ? { ...app, connected: false } : app)),
        })),
      connectedApps: () => get().apps.filter((app) => app.connected),
    }),
    { name: "mcp-connections" }
  )
);
