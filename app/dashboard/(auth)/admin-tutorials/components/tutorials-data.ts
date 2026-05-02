import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboardIcon,
  MessageSquareIcon,
  BotIcon,
  ZapIcon,
  FolderIcon,
  ImageIcon,
  MailIcon,
  MicIcon,
  StickyNoteIcon,
  KanbanIcon,
  CalendarIcon,
  Users2Icon,
  LightbulbIcon,
} from "lucide-react";

/**
 * One tutorial entry. `slug` is used as a stable key for completion tracking
 * in localStorage so we don't lose progress if a card's title is renamed.
 *
 * This catalog mirrors the CLIENT-facing learning center (Dalenda app side).
 * The admin manages it from this page; the client app just reads it.
 */
export type TutorialAudience = "b2b" | "b2c";

/** Lifecycle status on the admin side.
 *  - "published" : visible to clients in the app
 *  - "archived"  : hidden from clients but kept for republish or hard delete
 *  Defaults to "published" everywhere for backward compat with seed entries.
 */
export type TutorialStatus = "published" | "archived";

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
  /** Target audiences — at least one of "b2b" / "b2c". A tutorial can target
   *  either segment alone or both. Empty/undefined means "not set yet". */
  audiences?: TutorialAudience[];
  /** Publication state. Undefined is treated as "published". */
  status?: TutorialStatus;
  /** ISO timestamp set when the tutorial was archived; cleared on republish. */
  archivedAt?: string;
  /** Featured at the top of the page in a hero card. Only one should be true. */
  isFeatured?: boolean;
  /** Light "NOUVEAU" badge for things shipped in the last week or two. */
  isNew?: boolean;

  // ─── Type-specific media ────────────────────────────────────────────────────
  /** Video tutorials only — YouTube, Vimeo or direct MP4/WebM URL. */
  videoUrl?: string;
  /** Article tutorials only — full body rendered in the detail drawer.
   *  Plain text with line-breaks preserved (no markdown rendering yet). */
  articleBody?: string;
  /** Optional cover image URL displayed at the top of video/article. */
  coverImage?: string;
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
  | "chat-ia"
  | "agents"
  | "automation"
  | "files"
  | "images"
  | "email"
  | "audio"
  | "notes"
  | "kanban"
  | "agenda"
  | "community"
  | "ideas";

export const TUTORIAL_CATEGORIES: TutorialCategory[] = [
  { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboardIcon, tone: "blue" },
  { id: "chat-ia", label: "Chat IA", icon: MessageSquareIcon, tone: "emerald" },
  { id: "agents", label: "Agents", icon: BotIcon, tone: "amber" },
  { id: "automation", label: "Automatisation", icon: ZapIcon, tone: "violet" },
  { id: "files", label: "Gestionnaire de fichiers", icon: FolderIcon, tone: "rose" },
  { id: "images", label: "Images", icon: ImageIcon, tone: "pink" },
  { id: "email", label: "Email", icon: MailIcon, tone: "cyan" },
  { id: "audio", label: "Transcription audio", icon: MicIcon, tone: "purple" },
  { id: "notes", label: "Notes", icon: StickyNoteIcon, tone: "yellow" },
  { id: "kanban", label: "Kanban", icon: KanbanIcon, tone: "emerald" },
  { id: "agenda", label: "Agenda", icon: CalendarIcon, tone: "blue" },
  { id: "community", label: "Communauté", icon: Users2Icon, tone: "rose" },
  { id: "ideas", label: "Boîte à idées", icon: LightbulbIcon, tone: "amber" },
];

export const TUTORIALS: Tutorial[] = [
  // ─── Featured (hero) ────────────────────────────────────────────────────────
  {
    slug: "decouvrir-tableau-de-bord",
    title: "Découvrir le tableau de bord",
    description: "Tour d'horizon de l'interface, des widgets et des raccourcis pour bien démarrer avec Dalenda.",
    steps: [
      "Aperçu général : la sidebar, le menu rapide, la zone de travail",
      "Les widgets clés : tâches, notifications, statistiques personnelles",
      "Les raccourcis clavier (⌘K pour rechercher partout)",
      "Personnaliser la disposition selon ton usage quotidien",
    ],
    category: "dashboard",
    type: "video",
    duration: "4 min",
    level: "debutant",
    isFeatured: true,
  },

  // ─── Chat IA ────────────────────────────────────────────────────────────────
  {
    slug: "maitriser-chat-ia",
    title: "Maîtriser le Chat IA",
    description: "Apprenez à poser les bonnes questions, gérer les conversations et exploiter au mieux le tone-bar.",
    steps: [
      "Formuler un prompt clair : contexte → tâche → format attendu",
      "Utiliser le tone-bar pour ajuster le style (formel, créatif, concis)",
      "Conserver et organiser tes conversations par projet",
      "Exporter une réponse vers Notes ou Email en un clic",
    ],
    category: "chat-ia",
    type: "video",
    duration: "8 min",
    level: "intermediaire",
  },

  // ─── Agents ─────────────────────────────────────────────────────────────────
  {
    slug: "configurer-vos-agents",
    title: "Configurer vos agents",
    description: "Créez des agents spécialisés et déléguez-leur vos tâches récurrentes en quelques clics.",
    steps: [
      "Choisir un template ou partir de zéro",
      "Définir le rôle, la personnalité et les outils de l'agent",
      "Ajouter des données de contexte (fichiers, URLs)",
      "Tester puis activer l'agent — il devient disponible dans le Chat",
    ],
    category: "agents",
    type: "video",
    duration: "7 min",
    level: "intermediaire",
  },

  // ─── Automatisation ─────────────────────────────────────────────────────────
  {
    slug: "construire-premiere-automatisation",
    title: "Construire votre première automatisation",
    description: "De zéro à un workflow productif : déclencheurs, actions et conditions expliqués pas à pas.",
    steps: [
      "Choisir un déclencheur (nouvel email, formulaire reçu, horaire...)",
      "Ajouter des actions (créer une tâche, envoyer un message, classer un fichier)",
      "Insérer une condition pour brancher selon le contenu",
      "Activer le workflow et surveiller son journal d'exécution",
    ],
    category: "automation",
    type: "video",
    duration: "10 min",
    level: "debutant",
  },

  // ─── Gestionnaire de fichiers ───────────────────────────────────────────────
  {
    slug: "organiser-vos-fichiers",
    title: "Organiser vos fichiers",
    description: "Dossiers, partage et recherche rapide : tirez le meilleur du gestionnaire de fichiers.",
    steps: [
      "Créer une arborescence claire (par projet, par client, par type)",
      "Partager un dossier avec un lien public ou privé",
      "Rechercher par nom, type ou contenu (OCR sur les PDFs)",
      "Utiliser les tags pour retrouver instantanément un fichier",
    ],
    category: "files",
    type: "article",
    duration: "5 min",
    level: "debutant",
  },

  // ─── Images ─────────────────────────────────────────────────────────────────
  {
    slug: "generer-modifier-images",
    title: "Générer et modifier des images",
    description: "Du prompt parfait à la retouche IA, créez des visuels uniques en quelques secondes.",
    steps: [
      "Construire un prompt précis (sujet, style, composition, ambiance)",
      "Choisir le ratio et le modèle adapté à ton usage",
      "Retoucher l'image générée : inpainting, upscale, suppression d'arrière-plan",
      "Exporter en haute définition pour print ou web",
    ],
    category: "images",
    type: "video",
    duration: "9 min",
    level: "intermediaire",
  },

  // ─── Email ──────────────────────────────────────────────────────────────────
  {
    slug: "automatiser-vos-emails",
    title: "Automatiser vos emails",
    description: "Créez des workflows pour répondre, classer et transférer vos emails automatiquement.",
    steps: [
      "Connecter ta boîte mail (Gmail, Outlook, IMAP)",
      "Définir des règles : si l'email contient X → action Y",
      "Brancher un agent IA pour rédiger les réponses standards",
      "Garder un œil sur le rapport hebdomadaire de tes automatisations",
    ],
    category: "email",
    type: "article",
    duration: "6 min",
    level: "intermediaire",
  },

  // ─── Transcription audio ────────────────────────────────────────────────────
  {
    slug: "transcrire-audio-en-texte",
    title: "Transcrire un audio en texte",
    description: "De la réunion à la note, convertissez vos enregistrements vocaux en texte structuré.",
    steps: [
      "Importer ou enregistrer directement un audio depuis l'app",
      "Lancer la transcription (français, anglais, multilingue)",
      "Identifier automatiquement les locuteurs",
      "Générer un résumé et des points d'action en un clic",
    ],
    category: "audio",
    type: "article",
    duration: "4 min",
    level: "debutant",
  },

  // ─── Notes ──────────────────────────────────────────────────────────────────
  {
    slug: "organiser-ses-notes",
    title: "Organiser ses notes intelligemment",
    description: "Bien plus qu'un bloc-notes : liens, tags et recherche IA pour retrouver tout instantanément.",
    steps: [
      "Créer une note avec titre, tags et dossier",
      "Lier des notes entre elles (graphe de connaissance)",
      "Demander à l'IA de résumer ou réécrire une note",
      "Rechercher par mots-clés ou par sens (recherche sémantique)",
    ],
    category: "notes",
    type: "video",
    duration: "5 min",
    level: "debutant",
  },

  // ─── Kanban ─────────────────────────────────────────────────────────────────
  {
    slug: "suivre-projets-kanban",
    title: "Suivre vos projets avec Kanban",
    description: "Visualisez l'avancement, glissez-déposez les tâches et gardez le contrôle sur vos priorités.",
    steps: [
      "Créer un tableau avec des colonnes adaptées (À faire, En cours, Terminé)",
      "Ajouter des cartes avec assignés, échéances et étiquettes",
      "Filtrer par personne, priorité ou date",
      "Connecter le Kanban à un agent pour automatiser le tri",
    ],
    category: "kanban",
    type: "video",
    duration: "6 min",
    level: "intermediaire",
  },

  // ─── Agenda ─────────────────────────────────────────────────────────────────
  {
    slug: "gerer-votre-agenda",
    title: "Gérer votre agenda efficacement",
    description: "Synchronisez vos calendriers et laissez l'IA proposer les meilleurs créneaux.",
    steps: [
      "Connecter Google Calendar, Outlook ou iCloud",
      "Créer un événement avec invités et lien de visio",
      "Demander à l'IA de trouver un créneau commun",
      "Recevoir un récap quotidien ou hebdomadaire de tes RDV",
    ],
    category: "agenda",
    type: "article",
    duration: "4 min",
    level: "debutant",
  },

  // ─── Communauté ─────────────────────────────────────────────────────────────
  {
    slug: "participer-communaute",
    title: "Participer à la communauté",
    description: "Posez vos questions, partagez vos workflows et apprenez auprès des autres utilisateurs Dalenda.",
    steps: [
      "Présente-toi sur le canal #bienvenue",
      "Pose une question dans la bonne thématique pour une réponse rapide",
      "Partage un workflow utile — la communauté apprend de toi aussi",
      "Suis les utilisateurs dont les contributions t'intéressent",
    ],
    category: "community",
    type: "video",
    duration: "5 min",
    level: "debutant",
  },

  // ─── Boîte à idées ──────────────────────────────────────────────────────────
  {
    slug: "soumettre-une-idee",
    title: "Soumettre une idée à l'équipe Dalenda",
    description: "Une fonctionnalité manque ? Décris-la dans la boîte à idées et vote pour celles qui comptent.",
    steps: [
      "Vérifier si une idée similaire existe déjà — voter plutôt que dupliquer",
      "Décrire le problème concret avant la solution rêvée",
      "Suivre les statuts : nouvelle → en revue → planifiée → livrée",
      "Recevoir une notif quand ton idée bouge de statut",
    ],
    category: "ideas",
    type: "article",
    duration: "3 min",
    level: "debutant",
  },
];
