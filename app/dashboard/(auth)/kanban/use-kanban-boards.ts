import { create } from "zustand";
import type { AttachmentData } from "./components/add-task";

export interface TaskUser {
  name: string;
  src: string;
  alt?: string;
  fallback?: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: "low" | "medium" | "high";
  assignee?: string;
  dueDate?: string;
  progress: number;
  attachments?: number;
  comments?: number;
  users: TaskUser[];
  checklistItems?: { text: string; checked: boolean; assignee?: string; deadline?: string }[];
  color?: string;
  labels?: string[];
  attachmentFiles?: AttachmentData[];
  coverImage?: string;
  translations?: Record<string, { title?: string; description?: string }>;
}

export interface KanbanBoard {
  id: string;
  name: string;
  columns: Record<string, Task[]>;
  columnTitles: Record<string, string>;
}

interface KanbanBoardsStore {
  boards: KanbanBoard[];
  activeBoardId: string;
  addBoard: (name: string) => void;
  deleteBoard: (id: string) => void;
  renameBoard: (id: string, name: string) => void;
  setActiveBoard: (id: string) => void;
  updateBoardColumns: (id: string, columns: Record<string, Task[]>, columnTitles: Record<string, string>) => void;
}

const defaultBoard: KanbanBoard = {
  id: "board-1",
  name: "Kanban",
  columnTitles: {
    backlog: "Backlog",
    inProgress: "In Progress",
    done: "Done",
  },
  columns: {
    backlog: [
      {
        id: "1",
        title: "Integrate Stripe payment gateway",
        description: "Set up and configure Stripe API for handling credit card transactions.",
        priority: "high",
        assignee: "Emma Johnson",
        dueDate: "2024-09-20",
        users: [
          { name: "Emma", src: "/images/avatars/01.png", alt: "Emma Avatar", fallback: "EJ" },
          { name: "Daniel", src: "/images/avatars/02.png", alt: "Daniel Avatar", fallback: "DS" },
        ],
        progress: 10,
        attachments: 2,
        comments: 4,
        labels: ["2"],
        translations: {
          fr: {
            title: "Intégrer la passerelle de paiement Stripe",
            description: "Configurer l'API Stripe pour la gestion des transactions par carte de crédit.",
          },
        },
      },
      {
        id: "2",
        title: "Redesign marketing homepage",
        description: "Update the homepage with the new brand colors, typography, and hero section.",
        priority: "medium",
        assignee: "Lucas Brown",
        dueDate: "2024-09-25",
        users: [
          { name: "Lucas", src: "/images/avatars/03.png", alt: "Lucas Avatar", fallback: "LB" },
          { name: "Sophia", src: "/images/avatars/04.png", alt: "Sophia Avatar", fallback: "SR" },
        ],
        progress: 0,
        attachments: 1,
        comments: 1,
        labels: ["1", "3"],
        translations: {
          fr: {
            title: "Refonte de la page d'accueil marketing",
            description: "Mettre à jour la page d'accueil avec les nouvelles couleurs de marque, la typographie et la section hero.",
          },
        },
      },
      {
        id: "3",
        title: "Set up automated backups",
        description: "Implement daily database backups with secure cloud storage.",
        priority: "low",
        assignee: "Mia Williams",
        dueDate: "2024-09-28",
        users: [
          { name: "Mia", src: "/images/avatars/05.png", alt: "Mia Avatar", fallback: "MW" },
          { name: "Jack", src: "/images/avatars/06.png", alt: "Jack Avatar", fallback: "JL" },
        ],
        progress: 5,
        attachments: 0,
        comments: 3,
        translations: {
          fr: {
            title: "Mettre en place des sauvegardes automatisées",
            description: "Implémenter des sauvegardes quotidiennes de la base de données avec stockage cloud sécurisé.",
          },
        },
      },
      {
        id: "4",
        title: "Implement blog search functionality",
        description: "Add a search bar to filter blog posts by title and tags.",
        priority: "medium",
        assignee: "Olivia Davis",
        dueDate: "2024-09-29",
        users: [
          { name: "Olivia", src: "/images/avatars/07.png", alt: "Olivia Avatar", fallback: "OD" },
          { name: "Henry", src: "/images/avatars/08.png", alt: "Henry Avatar", fallback: "HT" },
        ],
        progress: 0,
        attachments: 1,
        comments: 0,
        labels: ["2"],
        translations: {
          fr: {
            title: "Implémenter la recherche dans le blog",
            description: "Ajouter une barre de recherche pour filtrer les articles par titre et tags.",
          },
        },
      },
    ],
    inProgress: [
      {
        id: "5",
        title: "Dark mode toggle implementation",
        description: "Allow users to switch between light and dark themes in settings.",
        priority: "high",
        assignee: "Charlie Wilson",
        dueDate: "2024-09-18",
        users: [
          { name: "Charlie", src: "/images/avatars/09.png", alt: "Charlie Avatar", fallback: "CW" },
          { name: "Ava", src: "/images/avatars/10.png", alt: "Ava Avatar", fallback: "AR" },
        ],
        progress: 40,
        attachments: 2,
        comments: 6,
        translations: {
          fr: {
            title: "Implémentation du mode sombre",
            description: "Permettre aux utilisateurs de basculer entre les thèmes clair et sombre dans les paramètres.",
          },
        },
      },
      {
        id: "6",
        title: "Database schema refactoring",
        description: "Normalize tables and improve query performance for large datasets.",
        priority: "medium",
        assignee: "Liam Martinez",
        dueDate: "2024-09-19",
        users: [
          { name: "Liam", src: "/images/avatars/11.png", alt: "Liam Avatar", fallback: "LM" },
          { name: "Isabella", src: "/images/avatars/12.png", alt: "Isabella Avatar", fallback: "IN" },
        ],
        progress: 55,
        attachments: 3,
        comments: 2,
        translations: {
          fr: {
            title: "Refactorisation du schéma de base de données",
            description: "Normaliser les tables et améliorer les performances des requêtes pour les grands ensembles de données.",
          },
        },
      },
      {
        id: "7",
        title: "Accessibility improvements",
        description: "Ensure the platform meets WCAG 2.1 AA accessibility standards.",
        priority: "low",
        assignee: "Noah Taylor",
        dueDate: "2024-09-22",
        users: [
          { name: "Noah", src: "/images/avatars/13.png", alt: "Noah Avatar", fallback: "NT" },
          { name: "Ella", src: "/images/avatars/14.png", alt: "Ella Avatar", fallback: "EL" },
        ],
        progress: 35,
        attachments: 1,
        comments: 1,
        translations: {
          fr: {
            title: "Améliorations de l'accessibilité",
            description: "S'assurer que la plateforme respecte les normes d'accessibilité WCAG 2.1 AA.",
          },
        },
      },
    ],
    done: [
      {
        id: "8",
        title: "Set up CI/CD pipeline",
        description: "Automate deployment process using GitHub Actions and Vercel.",
        priority: "high",
        assignee: "Ethan Clark",
        dueDate: "2024-09-12",
        users: [
          { name: "Ethan", src: "/images/avatars/15.png", alt: "Ethan Avatar", fallback: "EC" },
          { name: "Grace", src: "/images/avatars/16.png", alt: "Grace Avatar", fallback: "GR" },
        ],
        progress: 100,
        attachments: 2,
        comments: 4,
        translations: {
          fr: {
            title: "Configurer le pipeline CI/CD",
            description: "Automatiser le processus de déploiement avec GitHub Actions et Vercel.",
          },
        },
      },
      {
        id: "9",
        title: "Initial project setup",
        description: "Create project structure, install dependencies, and configure ESLint/Prettier.",
        priority: "medium",
        assignee: "Harper Lewis",
        dueDate: "2024-09-10",
        users: [
          { name: "Harper", src: "/images/avatars/17.png", alt: "Harper Avatar", fallback: "HL" },
          { name: "Benjamin", src: "/images/avatars/18.png", alt: "Benjamin Avatar", fallback: "BM" },
        ],
        progress: 100,
        attachments: 1,
        comments: 2,
        translations: {
          fr: {
            title: "Configuration initiale du projet",
            description: "Créer la structure du projet, installer les dépendances et configurer ESLint/Prettier.",
          },
        },
      },
    ],
  },
};

const projectBoard: KanbanBoard = {
  id: "board-2",
  name: "Gestion de projet",
  columnTitles: {
    backlog: "Backlog",
    inProgress: "In Progress",
    done: "Done",
  },
  columns: {
    backlog: [],
    inProgress: [],
    done: [],
  },
};

export const useKanbanBoards = create<KanbanBoardsStore>((set) => ({
  boards: [defaultBoard, projectBoard],
  activeBoardId: "board-1",

  addBoard: (name) =>
    set((state) => {
      const id = `board-${Date.now()}`;
      const newBoard: KanbanBoard = {
        id,
        name,
        columnTitles: { backlog: "Backlog", inProgress: "In Progress", done: "Done" },
        columns: { backlog: [], inProgress: [], done: [] },
      };
      return { boards: [...state.boards, newBoard], activeBoardId: id };
    }),

  deleteBoard: (id) =>
    set((state) => {
      if (state.boards.length <= 1) return state;
      const filtered = state.boards.filter((b) => b.id !== id);
      return {
        boards: filtered,
        activeBoardId: state.activeBoardId === id ? filtered[0].id : state.activeBoardId,
      };
    }),

  renameBoard: (id, name) =>
    set((state) => ({
      boards: state.boards.map((b) => (b.id === id ? { ...b, name } : b)),
    })),

  setActiveBoard: (id) => set({ activeBoardId: id }),

  updateBoardColumns: (id, columns, columnTitles) =>
    set((state) => ({
      boards: state.boards.map((b) =>
        b.id === id ? { ...b, columns, columnTitles } : b
      ),
    })),
}));
