import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboardIcon,
  UsersIcon,
  ShieldCheckIcon,
  LifeBuoyIcon,
  LightbulbIcon,
  MessageSquareHeartIcon,
  TagIcon,
  CreditCardIcon,
  BadgeDollarSignIcon,
  ComponentIcon,
  ZapIcon,
  BrainCircuitIcon,
  HardDriveIcon,
  BrainIcon,
  SparklesIcon,
  GraduationCapIcon,
  SettingsIcon,
} from "lucide-react";

/**
 * One tutorial entry. `slug` is used as a stable key for completion tracking
 * in localStorage so we don't lose progress if a card's title is renamed.
 */
export interface Tutorial {
  slug: string;
  title: string;
  description: string;
  /** Short, scannable bullets that surface in the detail drawer. */
  steps: string[];
  category: TutorialCategoryId;
  type: "video" | "article";
  duration: string;
  /** beginner / intermediate / advanced — drives the chip color. */
  level: "debutant" | "intermediaire" | "avance";
  /** Optional deep-link to actually try the feature after reading. */
  deepLink?: string;
  /** Featured at the top of the page in a hero card. Only one should be true. */
  isFeatured?: boolean;
  /** Light "NOUVEAU" badge for things shipped in the last week or two. */
  isNew?: boolean;
}

export interface TutorialCategory {
  id: TutorialCategoryId;
  label: string;
  icon: LucideIcon;
  /** Tailwind tone for the category chip + gradient strip. */
  tone: "blue" | "violet" | "rose" | "amber" | "emerald" | "cyan" | "purple" | "pink" | "slate" | "yellow";
}

export type TutorialCategoryId =
  | "dashboard"
  | "users"
  | "roles"
  | "support"
  | "ideas"
  | "community"
  | "promos"
  | "credits"
  | "invoices"
  | "plans"
  | "subscriptions"
  | "automations"
  | "storage"
  | "llm"
  | "ia-agent"
  | "formation"
  | "settings";

export const TUTORIAL_CATEGORIES: TutorialCategory[] = [
  { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboardIcon, tone: "blue" },
  { id: "users", label: "Utilisateurs", icon: UsersIcon, tone: "violet" },
  { id: "roles", label: "Rôles & Permissions", icon: ShieldCheckIcon, tone: "rose" },
  { id: "support", label: "Support", icon: LifeBuoyIcon, tone: "amber" },
  { id: "ideas", label: "Boîte à idées", icon: LightbulbIcon, tone: "yellow" },
  { id: "community", label: "Communauté", icon: MessageSquareHeartIcon, tone: "pink" },
  { id: "promos", label: "Codes promo", icon: TagIcon, tone: "emerald" },
  { id: "credits", label: "Crédits", icon: CreditCardIcon, tone: "cyan" },
  { id: "invoices", label: "Factures", icon: BadgeDollarSignIcon, tone: "emerald" },
  { id: "plans", label: "Plans", icon: ComponentIcon, tone: "blue" },
  { id: "subscriptions", label: "Abonnements", icon: ZapIcon, tone: "amber" },
  { id: "automations", label: "Automatisations", icon: BrainCircuitIcon, tone: "purple" },
  { id: "storage", label: "Stockage", icon: HardDriveIcon, tone: "slate" },
  { id: "llm", label: "LLM Manager", icon: BrainIcon, tone: "violet" },
  { id: "ia-agent", label: "IA Agent", icon: SparklesIcon, tone: "purple" },
  { id: "formation", label: "Formations", icon: GraduationCapIcon, tone: "rose" },
  { id: "settings", label: "Paramètres", icon: SettingsIcon, tone: "slate" },
];

export const TUTORIALS: Tutorial[] = [
  // ─── Featured (hero) ────────────────────────────────────────────────────────
  {
    slug: "tour-guide-admin",
    title: "Tour guidé du back-office Jaido",
    description: "En 5 minutes, repère les 12 modules clés, le menu rapide d'IA et les widgets temps réel du tableau de bord.",
    steps: [
      "Survol des sections principales : KPIs, Monitoring, Activité",
      "Réorganiser la sidebar par drag & drop (mode édition)",
      "Utiliser l'assistant IA et les actions rapides",
      "Personnaliser ton dashboard avec un dashboard custom",
    ],
    category: "dashboard",
    type: "video",
    duration: "5 min",
    level: "debutant",
    deepLink: "/dashboard/default",
    isFeatured: true,
  },

  // ─── Tableau de bord ────────────────────────────────────────────────────────
  {
    slug: "dashboard-kpis",
    title: "Lire les KPIs globaux",
    description: "Comprendre Utilisateurs inscrits, actifs, nouveaux et workspaces — quoi regarder en premier le matin.",
    steps: [
      "KPIs alimentés par /admin/stats/users",
      'Actif = statut "active" ET déjà connecté ; Inactif = jamais connecté',
      "Vérifier les variations vs semaine / mois",
      "Ouvrir le dashboard détaillé Utilisateurs si chiffre suspect",
    ],
    category: "dashboard",
    type: "article",
    duration: "4 min",
    level: "debutant",
    deepLink: "/dashboard/default",
  },
  {
    slug: "dashboard-custom",
    title: "Créer un dashboard personnalisé",
    description: "Composer ton propre tableau avec les widgets qui comptent pour ton rôle.",
    steps: [
      'Cliquer sur "Nouveau dashboard" dans la sidebar',
      "Choisir un nom, une icône et une couleur",
      "Glisser-déposer les widgets disponibles",
      "Le dashboard est sauvegardé localement et accessible depuis la sidebar",
    ],
    category: "dashboard",
    type: "video",
    duration: "6 min",
    level: "intermediaire",
    isNew: true,
  },

  // ─── Utilisateurs ───────────────────────────────────────────────────────────
  {
    slug: "users-create",
    title: "Créer un utilisateur",
    description: "Ajouter un compte avec mot de passe auto-généré et rôle initial.",
    steps: [
      'Cliquer "Nouvel utilisateur" en haut à droite',
      "Email et rôle suffisent (le mot de passe est auto-généré si laissé vide)",
      "Le mot de passe s'affiche UNE SEULE FOIS à la création — copie-le",
      "Transmettre le mot de passe à l'utilisateur hors-bande (chat, email perso)",
    ],
    category: "users",
    type: "article",
    duration: "3 min",
    level: "debutant",
    deepLink: "/dashboard/admin-users",
  },
  {
    slug: "users-moderation",
    title: "Modérer un utilisateur (suspend / ban / mute)",
    description: "Différences entre suspendre, bannir et rendre muet — quand utiliser quoi.",
    steps: [
      "Suspend : temporaire, l'utilisateur peut être réactivé",
      "Ban : sévère, action explicite Débannir requise",
      "Mute : peut se connecter mais ne peut plus poster",
      "Toujours fournir une raison — elle est tracée dans l'audit log",
    ],
    category: "users",
    type: "video",
    duration: "7 min",
    level: "intermediaire",
    deepLink: "/dashboard/admin-users",
  },
  {
    slug: "users-trash",
    title: "Restaurer ou supprimer définitivement un utilisateur",
    description: 'L\'onglet "Corbeille" liste les comptes soft-deletés — restauration ou hard-delete (irréversible).',
    steps: [
      'Basculer sur l\'onglet "Corbeille"',
      'Restaurer remet le compte en "active"',
      "Hard-delete supprime DÉFINITIVEMENT (et écrase les données liées)",
      "Garder les comptes 30 jours en corbeille avant hard-delete par sécurité",
    ],
    category: "users",
    type: "article",
    duration: "4 min",
    level: "avance",
    deepLink: "/dashboard/admin-users",
  },
  {
    slug: "users-reset-password",
    title: "Réinitialiser le mot de passe d'un utilisateur",
    description: "Génère un nouveau mot de passe côté serveur — affiché une fois, invalide les sessions actives.",
    steps: [
      "Ouvrir la fiche utilisateur → bouton Reset",
      "Le nouveau mot de passe s'affiche une seule fois dans une modale",
      "Toutes les sessions actives sont révoquées immédiatement",
      "L'admin doit transmettre le mot de passe out-of-band",
    ],
    category: "users",
    type: "article",
    duration: "2 min",
    level: "debutant",
  },

  // ─── Rôles & Permissions ────────────────────────────────────────────────────
  {
    slug: "roles-overview",
    title: "Comprendre la matrice de permissions",
    description: "41 modules × ~140 permissions — comment naviguer sans se perdre.",
    steps: [
      'Onglet "Matrice" pour la vue grille rôle × permission',
      "Filtrer par module (Tableau de bord, IA, Communauté…)",
      "Cliquer sur une cellule pour basculer la permission",
      "Sauvegarder applique les changements en transaction",
    ],
    category: "roles",
    type: "video",
    duration: "8 min",
    level: "intermediaire",
    deepLink: "/dashboard/admin-roles",
  },
  {
    slug: "roles-create",
    title: "Créer un rôle personnalisé",
    description: "Définir un rôle avec un set précis de permissions, sans toucher aux rôles système.",
    steps: [
      'Cliquer "Nouveau rôle" en haut à droite',
      "Nom + description + sélection des permissions par module",
      "Les rôles système (admin, user) ne sont pas modifiables — duplique-les si besoin",
      "Tester en assignant le rôle à un utilisateur de test avant de le pousser",
    ],
    category: "roles",
    type: "article",
    duration: "5 min",
    level: "intermediaire",
    deepLink: "/dashboard/admin-roles",
  },
  {
    slug: "roles-audit",
    title: "Lire les logs d'audit",
    description: 'L\'onglet "Audit" retrace TOUTES les actions admin — filtres par catégorie, utilisateur, action.',
    steps: [
      "6 catégories : auth, user, role, permission, session, password",
      'Chaque ligne = qui, quoi, quand, succès/échec',
      "Le UserPicker permet de filtrer par utilisateur cible",
      "Le code couleur signale la sensibilité (rouge = mot de passe, ambre = permission)",
    ],
    category: "roles",
    type: "video",
    duration: "6 min",
    level: "avance",
    deepLink: "/dashboard/admin-roles",
  },

  // ─── Support ────────────────────────────────────────────────────────────────
  {
    slug: "support-tickets",
    title: "Traiter un ticket support",
    description: "De la réception à la résolution, le workflow recommandé.",
    steps: [
      "Trier par priorité (urgent / haute / normale)",
      "Assigner le ticket à un membre de l'équipe",
      "Répondre depuis la fiche — l'utilisateur reçoit un email auto",
      "Marquer comme résolu une fois le sujet clos",
    ],
    category: "support",
    type: "article",
    duration: "5 min",
    level: "debutant",
    deepLink: "/dashboard/admin-support",
  },

  // ─── Boîte à idées ──────────────────────────────────────────────────────────
  {
    slug: "ideas-moderation",
    title: "Modérer la boîte à idées",
    description: "Approuver, fusionner, planifier ou rejeter les idées soumises par la communauté.",
    steps: [
      'Statuts : nouvelle, en revue, planifiée, livrée, rejetée',
      "Fusionner les doublons pour garder le compteur de votes propre",
      'Lier une idée à une release dans le module "Roadmap"',
      'Toujours commenter le rejet pour expliquer le "pourquoi"',
    ],
    category: "ideas",
    type: "video",
    duration: "6 min",
    level: "intermediaire",
    deepLink: "/dashboard/admin-ideas",
    isNew: true,
  },

  // ─── Communauté ─────────────────────────────────────────────────────────────
  {
    slug: "community-moderation",
    title: "Modérer la communauté",
    description: "Détecter et gérer les contenus signalés, posts toxiques et spam.",
    steps: [
      "Vérifier la file de signalements 1× par jour minimum",
      "Cacher un post (réversible) avant de bannir un utilisateur",
      "Documenter chaque action dans le journal de modération",
      "Escalader les cas légaux à l'équipe juridique",
    ],
    category: "community",
    type: "article",
    duration: "7 min",
    level: "intermediaire",
    deepLink: "/dashboard/admin-community",
  },

  // ─── Codes promo ────────────────────────────────────────────────────────────
  {
    slug: "promos-create",
    title: "Créer un code promo",
    description: "Pourcentage, montant fixe ou crédit IA gratuit — choisir le bon levier.",
    steps: [
      "Type % : pour les campagnes de lancement / Black Friday",
      "Type fixe : pour les remboursements ou compensations",
      "Type crédits : pour offrir de l'usage IA sans toucher au prix",
      "Limiter usage par utilisateur, validité, plafond global",
    ],
    category: "promos",
    type: "article",
    duration: "4 min",
    level: "debutant",
    deepLink: "/dashboard/promo-codes",
  },

  // ─── Crédits ────────────────────────────────────────────────────────────────
  {
    slug: "credits-grant",
    title: "Octroyer des crédits IA",
    description: "Compenser un incident ou récompenser un utilisateur — manuellement ou en bulk.",
    steps: [
      "Bulk : importer un CSV email + montant",
      "Individuel : depuis la fiche utilisateur",
      "Toujours indiquer une raison (audit) et une date d'expiration",
      "Les crédits offerts sont consommés en priorité avant ceux du plan",
    ],
    category: "credits",
    type: "video",
    duration: "5 min",
    level: "intermediaire",
    deepLink: "/dashboard/admin-credits",
  },

  // ─── Factures ───────────────────────────────────────────────────────────────
  {
    slug: "invoices-overview",
    title: "Suivi des factures et impayés",
    description: "Filtrer par statut, relancer un impayé, télécharger une facture PDF.",
    steps: [
      "Statuts : brouillon, envoyée, payée, en retard, annulée",
      'Bouton "Relancer" pour les impayés (>7j de retard)',
      "Téléchargement PDF / export CSV mensuel",
      "Réémettre une facture après correction sans toucher l'originale",
    ],
    category: "invoices",
    type: "article",
    duration: "5 min",
    level: "debutant",
    deepLink: "/dashboard/admin-invoices",
  },

  // ─── Plans ──────────────────────────────────────────────────────────────────
  {
    slug: "plans-edit",
    title: "Modifier un plan tarifaire",
    description: "Tarifs, quotas IA, fonctionnalités incluses — avec versioning pour ne pas casser les abonnements actifs.",
    steps: [
      "Toujours créer une nouvelle version du plan plutôt qu'éditer en place",
      "Les abonnements actifs restent sur l'ancienne version jusqu'au renouvellement",
      "Tester le checkout en mode bac-à-sable avant publication",
      "Annoncer les changements 30 jours à l'avance par email",
    ],
    category: "plans",
    type: "video",
    duration: "9 min",
    level: "avance",
    deepLink: "/dashboard/admin-plans",
  },

  // ─── Abonnements ────────────────────────────────────────────────────────────
  {
    slug: "subscriptions-lifecycle",
    title: "Cycle de vie d'un abonnement",
    description: "Créer, suspendre, annuler, transférer — et gérer les rétrofacturations.",
    steps: [
      "Trial → Active → (Cancelled | Suspended | Past Due)",
      "Le grace period est de 7 jours après échec de paiement",
      "Annulation immédiate vs en fin de période — bien expliquer à l'utilisateur",
      "Transférer un abonnement nécessite l'accord écrit des 2 parties",
    ],
    category: "subscriptions",
    type: "article",
    duration: "6 min",
    level: "intermediaire",
    deepLink: "/dashboard/admin-subscriptions",
  },

  // ─── Automatisations ────────────────────────────────────────────────────────
  {
    slug: "automations-build",
    title: "Construire une automatisation",
    description: "Trigger → conditions → actions — workflow visuel pour automatiser les tâches répétitives.",
    steps: [
      "Triggers : nouvel utilisateur, événement de paiement, action sur un post…",
      "Conditions : enchaîner des if/else avec des opérateurs JSON",
      "Actions : envoyer email, créer ticket, modifier un user, appeler webhook",
      "Activer en mode test (logs only) avant de la mettre en production",
    ],
    category: "automations",
    type: "video",
    duration: "10 min",
    level: "avance",
    deepLink: "/dashboard/admin-automations",
  },

  // ─── Stockage ───────────────────────────────────────────────────────────────
  {
    slug: "storage-quota",
    title: "Gérer le stockage et les quotas",
    description: "Identifier les workspaces gourmands, libérer de l'espace, ajuster les quotas par plan.",
    steps: [
      'Vue "Top consommateurs" pour repérer les outliers',
      "Définir un quota par plan dans les Plans (différencier image/vidéo/document)",
      "Notifier l'utilisateur à 80% / 95% du quota",
      "Archivage automatique au-delà de 12 mois (configurable)",
    ],
    category: "storage",
    type: "article",
    duration: "5 min",
    level: "intermediaire",
    deepLink: "/dashboard/admin-storage",
  },

  // ─── LLM Manager ────────────────────────────────────────────────────────────
  {
    slug: "llm-models",
    title: "Configurer les modèles LLM",
    description: "Activer / désactiver des modèles, fixer les prix internes et les limites par plan.",
    steps: [
      "Lister les providers (OpenAI, Anthropic, Mistral…) et leurs modèles",
      "Définir un prix interne (markup sur le prix provider)",
      "Limiter par plan (ex: GPT-4 réservé aux Premium)",
      "Surveiller la latence et le taux d'erreur par modèle",
    ],
    category: "llm",
    type: "video",
    duration: "8 min",
    level: "avance",
    deepLink: "/dashboard/llm-manager",
  },

  // ─── IA Agent ───────────────────────────────────────────────────────────────
  {
    slug: "ia-agent-templates",
    title: "Templates d'agents IA",
    description: "Créer des agents pré-configurés pour les utilisateurs — prompt, outils, garde-fous.",
    steps: [
      'Définir le rôle de l\'agent ("Assistant juridique", "Coach business")',
      "Choisir le modèle, la température, le contexte max",
      "Activer/désactiver les outils (recherche web, code, calcul)",
      "Ajouter des garde-fous (pas de conseils médicaux, pas d'investissement)",
    ],
    category: "ia-agent",
    type: "video",
    duration: "9 min",
    level: "avance",
    deepLink: "/dashboard/ia-agent",
  },

  // ─── Formations ─────────────────────────────────────────────────────────────
  {
    slug: "formation-publish",
    title: "Publier une formation",
    description: "Organiser modules, vidéos et exercices en parcours pédagogique.",
    steps: [
      "Créer une formation (titre, description, niveau, instructeur)",
      "Ajouter modules → leçons → ressources (vidéo, PDF, exercice)",
      "Définir les prérequis pour bloquer/débloquer le contenu",
      "Publier ou laisser en brouillon avec preview interne",
    ],
    category: "formation",
    type: "article",
    duration: "7 min",
    level: "intermediaire",
    deepLink: "/dashboard/admin-formation",
  },

  // ─── Paramètres ─────────────────────────────────────────────────────────────
  {
    slug: "settings-security",
    title: "Renforcer la sécurité de la plateforme",
    description: "2FA obligatoire, politique de mots de passe, IP allowlist pour les admins.",
    steps: [
      "Forcer 2FA pour tous les rôles admin (paramètre global)",
      "Définir longueur min, caractères spéciaux, rotation des mots de passe",
      "Allowlist d'IPs pour la console admin (réseau bureau / VPN)",
      "Activer les alertes login depuis nouvelle IP / nouveau pays",
    ],
    category: "settings",
    type: "video",
    duration: "8 min",
    level: "avance",
    deepLink: "/dashboard/admin-settings",
  },
];
