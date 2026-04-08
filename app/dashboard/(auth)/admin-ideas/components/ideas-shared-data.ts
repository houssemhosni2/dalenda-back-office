// Shared data and types for admin ideas
import type { LucideIcon } from "lucide-react";

export type IdeaStatus = "nouvelle" | "en_cours" | "planifiee" | "realisee" | "rejetee";
export type IdeaCategory = "ia" | "automatisation" | "ux" | "integration" | "analytics" | "securite";

export type IdeaTarget = "b2b" | "b2c" | "both";

export interface AdminIdea {
  id: string;
  title: string;
  summary: string;
  author: string;
  authorEmail: string;
  authorInitials: string;
  category: IdeaCategory;
  tags: string[];
  status: IdeaStatus;
  votes: number;
  comments: number;
  views: number;
  createdAt: string;
  updatedAt: string;
  adminResponse: string | null;
  assignedTo: string | null;
  featured: boolean;
  flagged: boolean;
  target?: IdeaTarget;
  publishDate?: string;
  createdByAdmin?: boolean;
}

export const targetConfig: Record<IdeaTarget, { label: string; color: string; bg: string }> = {
  b2b: { label: "B2B", color: "text-indigo-600", bg: "bg-indigo-500/10" },
  b2c: { label: "B2C", color: "text-pink-600", bg: "bg-pink-500/10" },
  both: { label: "B2B & B2C", color: "text-violet-600", bg: "bg-violet-500/10" },
};

export const statusConfig: Record<IdeaStatus, { label: string; color: string; bg: string; dot: string; next: IdeaStatus | null }> = {
  nouvelle: { label: "Nouvelle", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/30", dot: "bg-blue-500", next: "en_cours" },
  en_cours: { label: "En cours", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500", next: "planifiee" },
  planifiee: { label: "Planifiée", color: "text-purple-600", bg: "bg-purple-50 dark:bg-purple-900/30", dot: "bg-purple-500", next: "realisee" },
  realisee: { label: "Réalisée", color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/30", dot: "bg-emerald-500", next: null },
  rejetee: { label: "Rejetée", color: "text-red-600", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500", next: null }
};

export const statusFlow: IdeaStatus[] = ["nouvelle", "en_cours", "planifiee", "realisee"];

export const categoryConfig: Record<IdeaCategory, { label: string; color: string; bg: string }> = {
  ia: { label: "Intelligence Artificielle", color: "text-violet-600", bg: "bg-violet-500/10" },
  automatisation: { label: "Automatisation", color: "text-amber-600", bg: "bg-amber-500/10" },
  ux: { label: "Expérience utilisateur", color: "text-rose-600", bg: "bg-rose-500/10" },
  integration: { label: "Intégrations", color: "text-blue-600", bg: "bg-blue-500/10" },
  analytics: { label: "Analytics", color: "text-emerald-600", bg: "bg-emerald-500/10" },
  securite: { label: "Sécurité", color: "text-teal-600", bg: "bg-teal-500/10" }
};

export const allIdeas: AdminIdea[] = [
  { id: "IDEA-001", title: "Assistant IA qui anticipe les tâches répétitives", summary: "Un moteur prédictif qui analyse les patterns d'usage pour suggérer des automatisations au bon moment.", author: "Sofia Martin", authorEmail: "sofia@example.com", authorInitials: "SM", category: "ia", tags: ["IA", "Prédiction", "Productivité"], status: "en_cours", votes: 114, comments: 38, views: 892, createdAt: "12 Mar 2026", updatedAt: "18 Mar 2026", adminResponse: "Excellente idée ! Notre équipe IA travaille sur un prototype.", assignedTo: "Équipe IA", featured: true, flagged: false },
  { id: "IDEA-002", title: "Tableau de bord Analytics en temps réel", summary: "Dashboard dynamique avec widgets personnalisables, alertes automatiques et export de rapports.", author: "AIA Team", authorEmail: "aia@example.com", authorInitials: "AT", category: "analytics", tags: ["Analytics", "Temps réel", "Alertes"], status: "planifiee", votes: 90, comments: 35, views: 650, createdAt: "10 Mar 2026", updatedAt: "17 Mar 2026", adminResponse: "Planifié pour le Q2 2026.", assignedTo: "Équipe Frontend", featured: true, flagged: false },
  { id: "IDEA-003", title: "Mode Focus : bloquer les distractions et booster la productivité", summary: "Un mode Pomodoro intelligent qui s'adapte à la charge de travail et bloque les distractions.", author: "Lisa K.", authorEmail: "lisa@example.com", authorInitials: "LK", category: "ux", tags: ["Focus", "UX", "Bien-être"], status: "nouvelle", votes: 82, comments: 76, views: 1240, createdAt: "15 Mar 2026", updatedAt: "15 Mar 2026", adminResponse: null, assignedTo: null, featured: false, flagged: false },
  { id: "IDEA-004", title: "Intégration Slack bidirectionnelle", summary: "Envoyer et recevoir des messages Slack depuis Jaido, avec synchronisation des canaux et notifications.", author: "Mattias R.", authorEmail: "mattias@example.com", authorInitials: "MR", category: "integration", tags: ["Slack", "Intégration", "Collaboration"], status: "nouvelle", votes: 73, comments: 38, views: 520, createdAt: "14 Mar 2026", updatedAt: "14 Mar 2026", adminResponse: null, assignedTo: null, featured: false, flagged: false },
  { id: "IDEA-005", title: "Générateur automatique de SOP avec IA", summary: "Transformer les processus manuels en procédures standardisées automatiquement grâce à l'IA.", author: "Hugo P.", authorEmail: "hugo@example.com", authorInitials: "HP", category: "automatisation", tags: ["Documentation", "SOP", "Automatisation"], status: "en_cours", votes: 61, comments: 23, views: 430, createdAt: "8 Mar 2026", updatedAt: "16 Mar 2026", adminResponse: "En cours d'étude par l'équipe produit.", assignedTo: "Équipe Produit", featured: false, flagged: false },
  { id: "IDEA-006", title: "Score de confiance IA transparent", summary: "Afficher un score de fiabilité pour chaque réponse IA avec les sources utilisées.", author: "Nadia B.", authorEmail: "nadia@example.com", authorInitials: "NB", category: "securite", tags: ["IA", "Confiance", "Transparence"], status: "nouvelle", votes: 48, comments: 19, views: 310, createdAt: "16 Mar 2026", updatedAt: "16 Mar 2026", adminResponse: null, assignedTo: null, featured: false, flagged: false },
  { id: "IDEA-007", title: "Thèmes et personnalisation avancée du workspace", summary: "Permettre aux utilisateurs de personnaliser entièrement l'apparence de leur espace de travail.", author: "Léa D.", authorEmail: "lea@example.com", authorInitials: "LD", category: "ux", tags: ["Thèmes", "Personnalisation", "UI"], status: "realisee", votes: 156, comments: 45, views: 2100, createdAt: "1 Fév 2026", updatedAt: "10 Mar 2026", adminResponse: "Implémenté dans la v2.4 ! Merci pour cette suggestion.", assignedTo: null, featured: false, flagged: false },
  { id: "IDEA-008", title: "Export PDF des rapports", summary: "Générer des rapports PDF professionnels depuis n'importe quel tableau de bord.", author: "Karim D.", authorEmail: "karim@example.com", authorInitials: "KD", category: "analytics", tags: ["PDF", "Export", "Rapports"], status: "realisee", votes: 134, comments: 28, views: 1890, createdAt: "15 Jan 2026", updatedAt: "5 Mar 2026", adminResponse: "Disponible depuis la v2.3.", assignedTo: null, featured: false, flagged: false },
  { id: "IDEA-009", title: "Ajouter un mode hors-ligne", summary: "Pouvoir accéder aux notes et tâches même sans connexion internet.", author: "Omar T.", authorEmail: "omar@example.com", authorInitials: "OT", category: "ux", tags: ["Offline", "PWA", "Mobile"], status: "rejetee", votes: 34, comments: 12, views: 280, createdAt: "20 Fév 2026", updatedAt: "1 Mar 2026", adminResponse: "Après analyse, cette fonctionnalité nécessiterait une refonte majeure. Reportée pour 2027.", assignedTo: null, featured: false, flagged: false },
  { id: "IDEA-010", title: "Chatbot vocal intégré", summary: "Interagir avec l'IA par la voix, avec transcription en temps réel et commandes vocales.", author: "Amine H.", authorEmail: "amine@example.com", authorInitials: "AH", category: "ia", tags: ["Vocal", "IA", "Accessibilité"], status: "nouvelle", votes: 67, comments: 21, views: 540, createdAt: "17 Mar 2026", updatedAt: "17 Mar 2026", adminResponse: null, assignedTo: null, featured: false, flagged: false },
  { id: "IDEA-011", title: "Marketplace d'automatisations communautaires", summary: "Partager et télécharger des workflows créés par d'autres utilisateurs.", author: "Rachid M.", authorEmail: "rachid@example.com", authorInitials: "RM", category: "automatisation", tags: ["Marketplace", "Communauté", "Partage"], status: "planifiee", votes: 98, comments: 42, views: 780, createdAt: "5 Mar 2026", updatedAt: "15 Mar 2026", adminResponse: "Super concept ! Planifié pour Q3 2026.", assignedTo: "Équipe Marketplace", featured: true, flagged: false },
  { id: "IDEA-012", title: "Spam publicitaire dans les idées", summary: "Achetez nos produits sur www.spam.com !!!", author: "Spammer X.", authorEmail: "spam@spam.com", authorInitials: "SX", category: "ux", tags: ["spam"], status: "nouvelle", votes: 0, comments: 1, views: 15, createdAt: "18 Mar 2026", updatedAt: "18 Mar 2026", adminResponse: null, assignedTo: null, featured: false, flagged: true },
  // Additional ideas for variety
  { id: "IDEA-013", title: "API GraphQL en plus du REST", summary: "Offrir une API GraphQL pour des requêtes plus flexibles et performantes.", author: "Tariq N.", authorEmail: "tariq@example.com", authorInitials: "TN", category: "integration", tags: ["API", "GraphQL", "Développeur"], status: "en_cours", votes: 55, comments: 18, views: 390, createdAt: "9 Mar 2026", updatedAt: "17 Mar 2026", adminResponse: "En développement. Beta prévue fin mars.", assignedTo: "Équipe API", featured: false, flagged: false },
  { id: "IDEA-014", title: "Système de badges et gamification", summary: "Motiver les utilisateurs avec des badges, niveaux et récompenses pour l'utilisation active.", author: "Imane A.", authorEmail: "imane@example.com", authorInitials: "IA", category: "ux", tags: ["Gamification", "Engagement", "Badges"], status: "nouvelle", votes: 89, comments: 31, views: 670, createdAt: "13 Mar 2026", updatedAt: "13 Mar 2026", adminResponse: null, assignedTo: null, featured: false, flagged: false },
  { id: "IDEA-015", title: "Détection automatique de données sensibles", summary: "Scanner les fichiers uploadés pour détecter et masquer automatiquement les données personnelles.", author: "Fatima Z.", authorEmail: "fatima@example.com", authorInitials: "FZ", category: "securite", tags: ["RGPD", "Sécurité", "Données"], status: "planifiee", votes: 76, comments: 25, views: 510, createdAt: "7 Mar 2026", updatedAt: "14 Mar 2026", adminResponse: "Priorité haute pour la conformité RGPD. Planifié Q2.", assignedTo: "Équipe Sécurité", featured: false, flagged: false },
];
