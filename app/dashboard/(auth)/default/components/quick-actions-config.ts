import {
  UsersIcon,
  TagIcon,
  ShieldCheckIcon,
  ZapIcon,
  BrainIcon,
  LightbulbIcon,
  CoinsIcon,
  ReceiptIcon,
  ComponentIcon,
  CreditCardIcon,
  LifeBuoyIcon,
  MessageSquareHeartIcon,
  HardDriveIcon,
  GraduationCapIcon,
  SparklesIcon,
  BrainCircuitIcon,
  type LucideIcon,
} from "lucide-react";

export interface QuickActionConfig {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  gradient: string;          // tailwind gradient
  href: string;              // destination module page
  /** When true, module page auto-opens its create modal on arrival (via `?action=new`). */
  autoOpen?: boolean;
}

/**
 * All quick actions available from the dashboard.
 * Each one navigates to its module — when `autoOpen: true`, the module's
 * existing "create" modal opens automatically (reuses module's real form).
 */
export const QUICK_ACTIONS_CONFIG: QuickActionConfig[] = [
  // ── Primary 4 (most frequent admin tasks) ─────────────────────────────────
  {
    id: "new-user",
    title: "Nouvel utilisateur",
    description: "Créer un compte utilisateur",
    icon: UsersIcon,
    gradient: "from-violet-500 to-purple-600",
    href: "/dashboard/admin-users",
    autoOpen: true,
  },
  {
    id: "new-role",
    title: "Nouveau rôle",
    description: "Créer un rôle avec permissions",
    icon: ShieldCheckIcon,
    gradient: "from-blue-500 to-cyan-600",
    href: "/dashboard/admin-roles",
    autoOpen: true,
  },
  {
    id: "new-invoice",
    title: "Nouvelle facture",
    description: "Générer une facture",
    icon: ReceiptIcon,
    gradient: "from-emerald-500 to-teal-600",
    href: "/dashboard/admin-invoices",
    autoOpen: true,
  },
  {
    id: "adjust-credits",
    title: "Ajuster crédits",
    description: "Modifier les crédits d'un utilisateur",
    icon: CoinsIcon,
    gradient: "from-amber-500 to-orange-600",
    href: "/dashboard/admin-credits",
    autoOpen: true,
  },

  // ── Extras (visible via le bouton "+") ────────────────────────────────────
  {
    id: "new-formation",
    title: "Nouvelle formation",
    description: "Publier un module de formation",
    icon: GraduationCapIcon,
    gradient: "from-rose-500 to-pink-600",
    href: "/dashboard/admin-formation",
    autoOpen: true,
  },
  {
    id: "new-llm-client",
    title: "Nouveau client LLM",
    description: "Ajouter un client qui consomme l'API IA",
    icon: SparklesIcon,
    gradient: "from-fuchsia-500 to-pink-600",
    href: "/dashboard/llm-clients",
    autoOpen: true,
  },
  {
    id: "promo-codes",
    title: "Codes promo",
    description: "Gérer les codes de réduction",
    icon: TagIcon,
    gradient: "from-lime-500 to-green-600",
    href: "/dashboard/promo-codes",
  },
  {
    id: "plans",
    title: "Plans tarifaires",
    description: "Configurer les offres d'abonnement",
    icon: ComponentIcon,
    gradient: "from-teal-500 to-emerald-600",
    href: "/dashboard/admin-plans",
  },
  {
    id: "subscriptions",
    title: "Abonnements",
    description: "Voir et gérer les abonnements",
    icon: CreditCardIcon,
    gradient: "from-indigo-500 to-blue-600",
    href: "/dashboard/admin-subscriptions",
  },
  {
    id: "automations",
    title: "Automatisations",
    description: "Créer ou modifier une automatisation",
    icon: ZapIcon,
    gradient: "from-yellow-500 to-amber-600",
    href: "/dashboard/admin-automations",
  },
  {
    id: "storage",
    title: "Fichiers & Stockage",
    description: "Gérer les fichiers de la plateforme",
    icon: HardDriveIcon,
    gradient: "from-slate-500 to-slate-700",
    href: "/dashboard/admin-storage",
  },
  {
    id: "llm-manager",
    title: "LLM Manager",
    description: "Configurer les modèles IA",
    icon: BrainIcon,
    gradient: "from-purple-500 to-violet-600",
    href: "/dashboard/llm-manager",
  },
  {
    id: "ia-agent",
    title: "IA Agent",
    description: "Configurer les agents IA",
    icon: BrainCircuitIcon,
    gradient: "from-cyan-500 to-blue-600",
    href: "/dashboard/ia-agent",
  },
  {
    id: "support",
    title: "Support",
    description: "Tickets d'assistance",
    icon: LifeBuoyIcon,
    gradient: "from-sky-500 to-cyan-600",
    href: "/dashboard/admin-support",
  },
  {
    id: "ideas",
    title: "Boîte à idées",
    description: "Idées et suggestions",
    icon: LightbulbIcon,
    gradient: "from-yellow-400 to-amber-500",
    href: "/dashboard/admin-ideas",
  },
  {
    id: "community",
    title: "Communauté",
    description: "Posts et discussions",
    icon: MessageSquareHeartIcon,
    gradient: "from-pink-500 to-rose-600",
    href: "/dashboard/admin-community",
  },
];

/** First N actions shown directly as pills; rest are in the "more" popover. */
export const PRIMARY_COUNT = 4;
