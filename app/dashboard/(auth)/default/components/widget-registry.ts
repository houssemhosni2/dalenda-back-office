import {
  LayoutDashboard,
  CheckCircle2,
  Calendar,
  Brain,
  MessageSquare,
  FileText,
  HardDrive,
  Activity,
  BarChart3,
  Blocks,
  Lightbulb,
  GraduationCap,
  Zap,
  Image,
  Mail,
  Users,
  type LucideIcon
} from "lucide-react";

export interface WidgetDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: LucideIcon;
  colSpan: number; // out of 12
  defaultEnabled: boolean;
}

export interface WidgetCategory {
  id: string;
  name: string;
  color: string;
  icon: LucideIcon;
}

export const widgetCategories: WidgetCategory[] = [
  { id: "general", name: "Général", color: "#6366f1", icon: LayoutDashboard },
  { id: "tasks", name: "Tâches & Kanban", color: "#3b82f6", icon: CheckCircle2 },
  { id: "ai", name: "Chat IA", color: "#10b981", icon: Brain },
  { id: "calendar", name: "Agenda", color: "#a855f7", icon: Calendar },
  { id: "documents", name: "Documents & Notes", color: "#f59e0b", icon: FileText },
  { id: "academy", name: "Formation", color: "#ec4899", icon: GraduationCap },
  { id: "community", name: "Communauté", color: "#06b6d4", icon: Users },
  { id: "automation", name: "Automatisation", color: "#f97316", icon: Zap }
];

export const widgetDefinitions: WidgetDefinition[] = [
  // --- Général ---
  {
    id: "storage",
    name: "Espace libre restant",
    description: "Jauge d'utilisation du stockage",
    category: "general",
    icon: HardDrive,
    colSpan: 3,
    defaultEnabled: true
  },
  {
    id: "activity-timeline",
    name: "20 dernières actions",
    description: "Fil d'activité récente sur la plateforme",
    category: "general",
    icon: Activity,
    colSpan: 4,
    defaultEnabled: true
  },
  {
    id: "module-usage",
    name: "Modules les plus utilisés",
    description: "Classement des modules par utilisation",
    category: "general",
    icon: Blocks,
    colSpan: 4,
    defaultEnabled: true
  },

  // --- Tâches & Kanban ---
  {
    id: "tasks-summary",
    name: "Tâches du jour",
    description: "Liste des tâches planifiées pour aujourd'hui",
    category: "tasks",
    icon: CheckCircle2,
    colSpan: 5,
    defaultEnabled: true
  },
  {
    id: "weekly-progress",
    name: "Productivité hebdomadaire",
    description: "Graphique des tâches terminées vs créées",
    category: "tasks",
    icon: BarChart3,
    colSpan: 6,
    defaultEnabled: true
  },

  // --- Chat IA ---
  {
    id: "ai-usage",
    name: "Quota mensuel IA",
    description: "Consommation des tokens, images et conversations",
    category: "ai",
    icon: Brain,
    colSpan: 3,
    defaultEnabled: true
  },
  {
    id: "ai-conversations",
    name: "3 dernières conversations",
    description: "Aperçu des conversations IA récentes",
    category: "ai",
    icon: MessageSquare,
    colSpan: 4,
    defaultEnabled: false
  },
  {
    id: "ai-images",
    name: "Dernières images générées",
    description: "Grille des images IA récemment créées",
    category: "ai",
    icon: Image,
    colSpan: 4,
    defaultEnabled: false
  },

  // --- Agenda ---
  {
    id: "upcoming-events",
    name: "Prochains événements",
    description: "Événements à venir depuis votre calendrier",
    category: "calendar",
    icon: Calendar,
    colSpan: 4,
    defaultEnabled: true
  },

  // --- Documents & Notes ---
  {
    id: "recent-notes",
    name: "Notes récentes",
    description: "Dernières notes modifiées",
    category: "documents",
    icon: FileText,
    colSpan: 4,
    defaultEnabled: true
  },
  {
    id: "recent-emails",
    name: "Emails non lus",
    description: "Aperçu des derniers emails reçus",
    category: "documents",
    icon: Mail,
    colSpan: 4,
    defaultEnabled: false
  },

  // --- Formation ---
  {
    id: "formations-progress",
    name: "Mes formations",
    description: "Progression des formations en cours",
    category: "academy",
    icon: GraduationCap,
    colSpan: 7,
    defaultEnabled: true
  },

  // --- Communauté ---
  {
    id: "trending-ideas",
    name: "Idées tendances",
    description: "Les idées les plus votées de la boîte à idées",
    category: "community",
    icon: Lightbulb,
    colSpan: 5,
    defaultEnabled: true
  },

  // --- Automatisation ---
  {
    id: "automations-status",
    name: "Automatisations actives",
    description: "Statut de vos automatisations en cours",
    category: "automation",
    icon: Zap,
    colSpan: 4,
    defaultEnabled: false
  }
];

export const defaultEnabledWidgets = widgetDefinitions
  .filter((w) => w.defaultEnabled)
  .map((w) => w.id);

export function getWidgetsByCategory(category: string) {
  return widgetDefinitions.filter((w) => w.category === category);
}

export function getWidgetById(id: string) {
  return widgetDefinitions.find((w) => w.id === id);
}
