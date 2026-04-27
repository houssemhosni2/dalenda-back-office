"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { Workspace } from "@/components/layout/sidebar/workspace-creator";
import { useAuth } from "@/components/providers/auth-provider";
import { deriveDisplayNameFromEmail, deriveInitialsFromName } from "@/lib/user-display";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  initials: string;
  color: string;
  status: "active" | "invited" | "offline";
  workspaces: Workspace[];
}

interface SupervisionContextType {
  currentUser: TeamMember;
  viewingUser: TeamMember | null;
  teamMembers: TeamMember[];
  setViewingUser: (member: TeamMember | null) => void;
  /** true when viewing someone else's space */
  isSupervising: boolean;
  /** workspaces of whoever is currently viewed (own or other member) */
  viewedWorkspaces: Workspace[];
  /** active workspace for the viewed user */
  activeWorkspace: Workspace;
  setActiveWorkspace: (ws: Workspace) => void;
  /** CRUD — only works on own workspaces */
  addWorkspace: (ws: Workspace) => void;
  updateWorkspace: (ws: Workspace) => void;
  deleteWorkspace: (id: string) => void;
}

const SupervisionContext = createContext<SupervisionContextType | undefined>(undefined);

const CURRENT_USER_WORKSPACES: Workspace[] = [
  { id: "1", name: "Espace principal", palette: "default", specialized: false },
];

/** Build a TeamMember stub from the real authenticated user (name derived
 *  from email). Delegates to the shared helpers in @/lib/user-display so
 *  the sidebar avatar and this dropdown stay visually in sync. */
function buildCurrentUser(email: string | null, id: number | null): Omit<TeamMember, "workspaces"> {
  const name = deriveDisplayNameFromEmail(email);
  const initials = deriveInitialsFromName(name, email);
  return {
    id: id ? String(id) : "self",
    name,
    email: email ?? "",
    initials,
    color: "#6366f1",
    status: "active",
  };
}

// Mock team roster for the supervision feature. Stays hardcoded until the
// backend exposes a /team or /members endpoint — at that point, fetch it
// like we already do for /users.
const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "2",
    name: "Thomas Dupont",
    email: "thomas.dupont@work.com",
    initials: "TD",
    color: "#0891b2",
    status: "active",
    workspaces: [
      {
        id: "t1", name: "Workspace A", palette: "ocean", specialized: false,
        sidebarItems: ["Chat IA", "Email", "Agenda", "Notes", "Tableau de bord"],
      },
      {
        id: "t2", name: "Workspace B", palette: "forest", specialized: true, domain: "Marketing digital", experience: 5,
        sidebarItems: ["Automatisation", "Tâches planifiées", "Avancement des tâches", "Tableau de bord", "Chat IA"],
      },
    ],
  },
  {
    id: "3",
    name: "Sophie Lefèvre",
    email: "sophie.l@gmail.com",
    initials: "SL",
    color: "#16a34a",
    status: "active",
    workspaces: [
      {
        id: "s1", name: "Workspace ABC", palette: "sunset", specialized: false,
        sidebarItems: ["Gestionnaire de fichiers", "Images", "Notes", "Boîte à idée", "Tableau de bord"],
      },
      {
        id: "s2", name: "Workspace CDE", palette: "royal", specialized: true, domain: "UX/UI Design", experience: 8,
        sidebarItems: ["Tableau de bord", "Chat IA", "Formation", "Images", "Boîte à idée", "Agenda"],
      },
    ],
  },
  {
    id: "4",
    name: "Marc Petit",
    email: "marc.petit@outlook.fr",
    initials: "MP",
    color: "#ea580c",
    status: "invited",
    workspaces: [
      {
        id: "m1", name: "Espace Marc", palette: "default", specialized: false,
        sidebarItems: [],
      },
    ],
  },
];

export function SupervisionProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [viewingUser, setViewingUser] = useState<TeamMember | null>(null);
  const [ownWorkspaces, setOwnWorkspaces] = useState<Workspace[]>(CURRENT_USER_WORKSPACES);
  const [activeWsMap, setActiveWsMap] = useState<Record<string, string>>({});

  const currentUser: TeamMember = {
    ...buildCurrentUser(user?.email ?? null, user?.id ?? null),
    workspaces: ownWorkspaces,
  };
  const isSupervising = viewingUser !== null;
  const viewedWorkspaces = isSupervising ? viewingUser.workspaces : ownWorkspaces;

  const activeWsId = activeWsMap[viewingUser?.id ?? "self"];
  const activeWorkspace =
    viewedWorkspaces.find((w) => w.id === activeWsId) ?? viewedWorkspaces[0];

  const setActiveWorkspace = useCallback(
    (ws: Workspace) => {
      setActiveWsMap((prev) => ({ ...prev, [viewingUser?.id ?? "self"]: ws.id }));
    },
    [viewingUser],
  );

  const addWorkspace = useCallback((ws: Workspace) => {
    setOwnWorkspaces((prev) => [...prev, ws]);
  }, []);

  const updateWorkspace = useCallback((ws: Workspace) => {
    setOwnWorkspaces((prev) => prev.map((w) => (w.id === ws.id ? ws : w)));
  }, []);

  const deleteWorkspace = useCallback((id: string) => {
    setOwnWorkspaces((prev) => prev.filter((w) => w.id !== id));
  }, []);

  return (
    <SupervisionContext.Provider
      value={{
        currentUser,
        viewingUser,
        teamMembers: TEAM_MEMBERS,
        setViewingUser,
        isSupervising,
        viewedWorkspaces,
        activeWorkspace,
        setActiveWorkspace,
        addWorkspace,
        updateWorkspace,
        deleteWorkspace,
      }}
    >
      {children}
    </SupervisionContext.Provider>
  );
}

export function useSupervision() {
  const ctx = useContext(SupervisionContext);
  if (!ctx) throw new Error("useSupervision must be used within SupervisionProvider");
  return ctx;
}
