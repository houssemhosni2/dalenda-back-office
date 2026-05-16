import type { LucideIcon } from "lucide-react";
import {
  ZapIcon,
  CoffeeIcon,
  TelescopeIcon,
  VideoIcon,
} from "lucide-react";

/**
 * Mock data for the client-facing "Réunions" hub. All UI showcase, no backend.
 *
 * Times are intentionally relative to "now" so the page feels live no matter
 * when it's viewed. `relativeMinutes` is added to the current timestamp.
 */

// ─── Meeting formats — the 4 quick-book cards ────────────────────────────────

export type MeetingFormatId = "quick" | "standard" | "deep" | "async";

export interface MeetingFormat {
  id: MeetingFormatId;
  label: string;
  duration: string;
  durationMinutes: number;
  blurb: string;
  /** "Best for…" microcopy under the duration. */
  bestFor: string;
  icon: LucideIcon;
  /** Tailwind gradient — used for the card top strip, icon halo, and CTA. */
  gradient: string;
  /** Soft pastel for the icon background. */
  bg: string;
  text: string;
  /** Soft border tint when not focused — picked up on hover. */
  ring: string;
  /** Optional badge ("Instantané", "Populaire", "Nouveau"). */
  badge?: string;
}

export const MEETING_FORMATS: MeetingFormat[] = [
  {
    id: "quick",
    label: "Quick Help",
    duration: "15 min",
    durationMinutes: 15,
    blurb: "Un blocage rapide à débloquer",
    bestFor: "Question pointue, bug évident",
    icon: ZapIcon,
    gradient: "from-amber-400 to-orange-500",
    bg: "bg-amber-500/10",
    text: "text-amber-600",
    ring: "ring-amber-500/20",
    badge: "Instantané",
  },
  {
    id: "standard",
    label: "Standard",
    duration: "30 min",
    durationMinutes: 30,
    blurb: "Le format classique pour échanger",
    bestFor: "Configuration, formation rapide",
    icon: CoffeeIcon,
    gradient: "from-blue-500 to-indigo-500",
    bg: "bg-blue-500/10",
    text: "text-blue-600",
    ring: "ring-blue-500/20",
    badge: "Populaire",
  },
  {
    id: "deep",
    label: "Deep Dive",
    duration: "60 min",
    durationMinutes: 60,
    blurb: "Diagnostic poussé avec un expert",
    bestFor: "Audit, migration, intégration",
    icon: TelescopeIcon,
    gradient: "from-violet-500 to-purple-600",
    bg: "bg-violet-500/10",
    text: "text-violet-600",
    ring: "ring-violet-500/20",
  },
  {
    id: "async",
    label: "Vidéo Async",
    duration: "À ton rythme",
    durationMinutes: 0,
    blurb: "Enregistre ton problème, on te répond en vidéo",
    bestFor: "Pas de fenêtre commune, fuseaux horaires",
    icon: VideoIcon,
    gradient: "from-emerald-500 to-teal-500",
    bg: "bg-emerald-500/10",
    text: "text-emerald-600",
    ring: "ring-emerald-500/20",
    badge: "Nouveau",
  },
];

// ─── Support agents ──────────────────────────────────────────────────────────

export interface SupportAgent {
  id: string;
  name: string;
  initials: string;
  /** Avatar accent — used as the badge ring + hover halo. */
  accent: string;
  /** Pithy job title shown under the name. */
  title: string;
  /** Spoken languages — chips on the agent card. */
  languages: string[];
  specialties: string[];
  /** 0..5 average rating. */
  rating: number;
  /** Sessions resolved this week. */
  resolvedThisWeek: number;
  /** Average response time in minutes. */
  avgResponseMin: number;
  /** Live status. */
  status: "online" | "busy" | "away";
  /** Short bio shown when the agent card expands. */
  bio: string;
}

export const SUPPORT_AGENTS: SupportAgent[] = [
  {
    id: "sara",
    name: "Sara Martínez",
    initials: "SM",
    accent: "from-fuchsia-500 to-pink-500",
    title: "Lead Customer Success",
    languages: ["FR", "EN", "ES"],
    specialties: ["Facturation", "Onboarding", "Migrations"],
    rating: 4.9,
    resolvedThisWeek: 27,
    avgResponseMin: 8,
    status: "online",
    bio: "8 ans à débloquer des comptes coincés. Adore les configurations tordues qui sentent le café froid.",
  },
  {
    id: "omar",
    name: "Omar Touré",
    initials: "OT",
    accent: "from-blue-500 to-cyan-500",
    title: "Senior Technical Support",
    languages: ["FR", "EN"],
    specialties: ["API", "Webhooks", "Intégrations"],
    rating: 4.8,
    resolvedThisWeek: 22,
    avgResponseMin: 12,
    status: "online",
    bio: "Ex-dev backend reconverti dans l'art noble de lire les logs à 2h du matin.",
  },
  {
    id: "fatima",
    name: "Fatima Z.",
    initials: "FZ",
    accent: "from-emerald-500 to-teal-500",
    title: "AI Specialist",
    languages: ["FR", "AR", "EN"],
    specialties: ["Chat IA", "Agents", "Prompts"],
    rating: 4.9,
    resolvedThisWeek: 19,
    avgResponseMin: 6,
    status: "busy",
    bio: "Tu veux qu'un agent IA fasse exactement ce que tu imagines ? Elle sait comment lui parler.",
  },
  {
    id: "mehdi",
    name: "Mehdi Slim",
    initials: "MS",
    accent: "from-amber-500 to-orange-500",
    title: "Automation Architect",
    languages: ["FR", "EN", "IT"],
    specialties: ["Workflows", "Cron", "Slack"],
    rating: 4.7,
    resolvedThisWeek: 15,
    avgResponseMin: 14,
    status: "away",
    bio: "Construit des automatisations qui ressemblent à de la magie. Surtout disponible le matin.",
  },
];

// ─── Upcoming meetings (the one displayed in the hero is index 0) ────────────

export type MeetingStatus = "scheduled" | "starting_soon" | "live" | "ended";

export interface ScheduledMeeting {
  id: string;
  title: string;
  /** Minutes from "now" — positive = future, negative = already past. */
  startsInMinutes: number;
  durationMinutes: number;
  agentId: string;
  formatId: MeetingFormatId;
  /** Pre-meeting note from the user. */
  brief?: string;
  /** Tags shown on the hero. */
  tags?: string[];
  status: MeetingStatus;
}

export const UPCOMING_MEETINGS: ScheduledMeeting[] = [
  {
    id: "M-2042",
    title: "Migrer notre workspace depuis Notion",
    startsInMinutes: 12,
    durationMinutes: 60,
    agentId: "sara",
    formatId: "deep",
    brief:
      "On a ~ 800 pages dont 40% avec databases. Besoin d'un plan en 2 phases pour migrer sans casser les permissions équipe.",
    tags: ["migration", "premium"],
    status: "starting_soon",
  },
  {
    id: "M-2043",
    title: "Configurer un webhook Stripe",
    startsInMinutes: 180,
    durationMinutes: 30,
    agentId: "omar",
    formatId: "standard",
    brief: "Le webhook reçoit les events mais le retry échoue silencieusement.",
    tags: ["api", "stripe"],
    status: "scheduled",
  },
  {
    id: "M-2044",
    title: "Optimiser nos prompts d'agent commercial",
    startsInMinutes: 60 * 24 + 90,
    durationMinutes: 30,
    agentId: "fatima",
    formatId: "standard",
    tags: ["ai", "agents"],
    status: "scheduled",
  },
];

// ─── Today's timeline — what's happening on the platform today ───────────────

export interface TimelineBlock {
  hour: number;
  /** Minutes within the hour where it starts. */
  minute: number;
  durationMinutes: number;
  /** Either "yours" (highlighted), "agent" (other meetings of the day) or "free" (suggested slots). */
  kind: "yours" | "agent" | "free";
  label: string;
  agentId?: string;
}

export const TIMELINE_BLOCKS: TimelineBlock[] = [
  { hour: 9, minute: 0, durationMinutes: 30, kind: "agent", label: "Daily équipe", agentId: "sara" },
  { hour: 10, minute: 30, durationMinutes: 15, kind: "free", label: "Slot libre · Quick" },
  { hour: 11, minute: 0, durationMinutes: 60, kind: "yours", label: "Migrer Notion", agentId: "sara" },
  { hour: 13, minute: 0, durationMinutes: 30, kind: "free", label: "Slot libre · Standard" },
  { hour: 14, minute: 0, durationMinutes: 30, kind: "yours", label: "Webhook Stripe", agentId: "omar" },
  { hour: 15, minute: 30, durationMinutes: 15, kind: "free", label: "Slot libre · Quick" },
  { hour: 16, minute: 0, durationMinutes: 45, kind: "agent", label: "Onboarding 3 clients", agentId: "fatima" },
  { hour: 17, minute: 0, durationMinutes: 60, kind: "free", label: "Slot libre · Deep dive" },
];

// ─── AI-suggested smart slots ────────────────────────────────────────────────

export interface SmartSlot {
  id: string;
  /** Friendly label like "Demain 14h". */
  label: string;
  /** Sub-label with the actual datetime context. */
  sublabel: string;
  agentId: string;
  /** 0..1 confidence the AI has that this is a great slot. */
  confidence: number;
  /** One-line reason — "Sara a déjà résolu 3 cas similaires" etc. */
  reason: string;
}

export const SMART_SLOTS: SmartSlot[] = [
  {
    id: "S1",
    label: "Aujourd'hui · 17h00",
    sublabel: "Dans 4h30 · Deep Dive · Sara",
    agentId: "sara",
    confidence: 0.94,
    reason: "Sara a déjà résolu 3 migrations Notion ce mois-ci",
  },
  {
    id: "S2",
    label: "Demain · 10h30",
    sublabel: "Mardi matin · Quick · Omar",
    agentId: "omar",
    confidence: 0.81,
    reason: "Créneau matinal, idéal pour les questions API techniques",
  },
  {
    id: "S3",
    label: "Jeudi · 14h00",
    sublabel: "14h00 - 15h00 · Deep Dive · Fatima",
    agentId: "fatima",
    confidence: 0.72,
    reason: "Fatima parle arabe et français — confort linguistique",
  },
];

// ─── Live activity ribbon — meetings happening *right now* across the platform ───

export interface LiveBlip {
  id: string;
  agentId: string;
  /** Pretend client name — just for visual reassurance ("on est utilisé"). */
  client: string;
  /** Topic — short. */
  topic: string;
  /** Minutes the call has been running for. */
  elapsedMinutes: number;
}

export const LIVE_NOW: LiveBlip[] = [
  { id: "L1", agentId: "sara", client: "Ahmed B.", topic: "Setup Stripe", elapsedMinutes: 7 },
  { id: "L2", agentId: "omar", client: "Lina F.", topic: "Webhook 4xx", elapsedMinutes: 23 },
  { id: "L3", agentId: "fatima", client: "Karim D.", topic: "Prompt tuning", elapsedMinutes: 4 },
];

// ─── Past recordings library — meetings already done ─────────────────────────

export interface Recording {
  id: string;
  title: string;
  agentId: string;
  formatId: MeetingFormatId;
  /** Days ago. */
  daysAgo: number;
  durationMinutes: number;
  /** "Très satisfait" / "Satisfait" / "Mitigé". */
  sentiment: "great" | "good" | "mixed";
  /** AI-generated summary points (max 3). */
  bullets: string[];
  /** "1.2K views" style. */
  watchCount: number;
  /** Decorative gradient seed for the thumbnail. */
  thumbGradient: string;
}

export const RECORDINGS: Recording[] = [
  {
    id: "R-1041",
    title: "Brancher Slack à nos workflows urgents",
    agentId: "mehdi",
    formatId: "standard",
    daysAgo: 3,
    durationMinutes: 28,
    sentiment: "great",
    bullets: [
      "Slack OAuth installé sur les 3 espaces de travail",
      "Workflow `incident-bot` câblé sur le channel #ops",
      "Action item : tester la notif d'escalade lundi matin",
    ],
    watchCount: 4,
    thumbGradient: "from-amber-400 via-orange-500 to-rose-500",
  },
  {
    id: "R-1040",
    title: "Refactorer notre agent commercial",
    agentId: "fatima",
    formatId: "deep",
    daysAgo: 6,
    durationMinutes: 54,
    sentiment: "great",
    bullets: [
      "Prompt système réécrit en 3 sections (rôle / contexte / format)",
      "Memory store activé pour conserver l'historique client",
      "+18 % de conversions sur les essais des 2 jours suivants",
    ],
    watchCount: 12,
    thumbGradient: "from-emerald-400 via-teal-500 to-cyan-500",
  },
  {
    id: "R-1039",
    title: "Audit de notre setup webhooks Stripe",
    agentId: "omar",
    formatId: "deep",
    daysAgo: 10,
    durationMinutes: 47,
    sentiment: "good",
    bullets: [
      "3 webhooks orphelins identifiés et supprimés",
      "Signatures vérifiées sur tous les endpoints publics",
      "À faire : ajouter un retry exponentiel côté worker",
    ],
    watchCount: 7,
    thumbGradient: "from-blue-500 via-indigo-500 to-purple-500",
  },
  {
    id: "R-1038",
    title: "Premier RDV onboarding",
    agentId: "sara",
    formatId: "standard",
    daysAgo: 14,
    durationMinutes: 32,
    sentiment: "great",
    bullets: [
      "Workspace créé, 4 membres invités",
      "Première automatisation Slack → Email installée",
      "Plan recommandé : Premium pour démarrer",
    ],
    watchCount: 9,
    thumbGradient: "from-fuchsia-500 via-pink-500 to-rose-500",
  },
];

// ─── Stats footer ────────────────────────────────────────────────────────────

export interface AccountStat {
  label: string;
  value: string;
  /** Optional trend e.g. "+12 %". */
  trend?: string;
  trendPositive?: boolean;
}

export const ACCOUNT_STATS: AccountStat[] = [
  { label: "Réunions ce mois", value: "8", trend: "+3", trendPositive: true },
  { label: "Temps moyen de résolution", value: "1h 18", trend: "−22 min", trendPositive: true },
  { label: "Satisfaction moyenne", value: "4.9/5", trend: "+0.2", trendPositive: true },
  { label: "Réunions rejouées", value: "32", trend: "+9", trendPositive: true },
];

// ════════════════════════════════════════════════════════════════════════════
//                         AGENT-SIDE DATA (cockpit)
// ════════════════════════════════════════════════════════════════════════════

// Agent's own live presence — the toggle at the top of the cockpit. When the
// agent flips this, the client side reflects it (e.g. "Sara est disponible").
export type AgentPresence = "available" | "busy" | "away" | "offline";

export interface AgentPresenceMeta {
  id: AgentPresence;
  label: string;
  sublabel: string;
  /** What the client sees in their UI when the agent is in this state. */
  clientSeesAs: string;
  /** Soft pastel + text tone for the pill. */
  bg: string;
  text: string;
  dot: string;
  /** Linear gradient for accents/buttons. */
  gradient: string;
}

export const AGENT_PRESENCE: AgentPresenceMeta[] = [
  {
    id: "available",
    label: "Disponible",
    sublabel: "Tu acceptes de nouvelles demandes",
    clientSeesAs: "Pastille verte · « répond en quelques minutes »",
    bg: "bg-emerald-500/10",
    text: "text-emerald-600",
    dot: "bg-emerald-500",
    gradient: "from-emerald-500 to-teal-500",
  },
  {
    id: "busy",
    label: "En appel",
    sublabel: "Tu es déjà en réunion",
    clientSeesAs: "Pastille ambre · « occupé, ETA visible »",
    bg: "bg-amber-500/10",
    text: "text-amber-600",
    dot: "bg-amber-500",
    gradient: "from-amber-500 to-orange-500",
  },
  {
    id: "away",
    label: "Pause",
    sublabel: "Tu reviens dans quelques minutes",
    clientSeesAs: "Pastille grise · « de retour bientôt »",
    bg: "bg-slate-500/10",
    text: "text-slate-600",
    dot: "bg-slate-400",
    gradient: "from-slate-400 to-slate-600",
  },
  {
    id: "offline",
    label: "Hors ligne",
    sublabel: "Tu ne reçois plus de demande",
    clientSeesAs: "Carte agent masquée · suggérer un autre agent",
    bg: "bg-rose-500/10",
    text: "text-rose-600",
    dot: "bg-rose-500",
    gradient: "from-rose-500 to-pink-500",
  },
];

// ─── Incoming queue — the most important surface ─────────────────────────────

export type RequestUrgency = "normal" | "high" | "critical";

export interface IncomingRequest {
  id: string;
  /** Client name + short company / context. */
  clientName: string;
  clientInitials: string;
  /** Avatar gradient — random per-client. */
  clientAccent: string;
  /** Subscription plan — surfaces VIP context. */
  plan: "Free" | "Pro" | "Premium" | "Enterprise";
  /** Topic in 1 line — what they want help with. */
  topic: string;
  /** Optional full brief — shown on hover/expand. */
  brief: string;
  formatId: MeetingFormatId;
  urgency: RequestUrgency;
  /** Minutes since the client clicked "send". */
  waitingMinutes: number;
  /** SLA budget left, in minutes. Negative = breached. */
  slaMinutesLeft: number;
  /** Match score — how well this request matches the agent's specialties (0..1). */
  matchScore: number;
  /** Tags shown as chips. */
  tags: string[];
  /** Country flag emoji + locale. */
  locale: string;
  /** Past sessions count — repeat clients matter. */
  pastSessions: number;
}

export const INCOMING_REQUESTS: IncomingRequest[] = [
  {
    id: "REQ-9012",
    clientName: "Ahmed Belmadi",
    clientInitials: "AB",
    clientAccent: "from-fuchsia-500 to-pink-500",
    plan: "Enterprise",
    topic: "Connexion bloquée depuis Chrome — toute l'équipe affectée",
    brief: "Erreur 'Invalid CSRF token' à chaque tentative de login depuis ce matin. Pas de changement réseau de notre côté. 12 utilisateurs concernés.",
    formatId: "quick",
    urgency: "critical",
    waitingMinutes: 2,
    slaMinutesLeft: 8,
    matchScore: 0.94,
    tags: ["auth", "incident"],
    locale: "🇫🇷 FR",
    pastSessions: 4,
  },
  {
    id: "REQ-9011",
    clientName: "Lina F.",
    clientInitials: "LF",
    clientAccent: "from-violet-500 to-purple-600",
    plan: "Premium",
    topic: "Stripe webhook retourne 401 sur les events `customer.updated`",
    brief: "Signature vérifiée OK en local, mais en prod ça part en 401 systématique depuis hier 18h. Logs joints.",
    formatId: "standard",
    urgency: "high",
    waitingMinutes: 8,
    slaMinutesLeft: 22,
    matchScore: 0.91,
    tags: ["stripe", "webhook"],
    locale: "🇫🇷 FR",
    pastSessions: 2,
  },
  {
    id: "REQ-9010",
    clientName: "Karim Daouadji",
    clientInitials: "KD",
    clientAccent: "from-blue-500 to-cyan-500",
    plan: "Pro",
    topic: "Export CSV échoue avec erreur 500 sur les gros datasets",
    brief: "Au-delà de ~5000 lignes, l'export plante. En-dessous, ça marche. Probable timeout côté worker ?",
    formatId: "standard",
    urgency: "normal",
    waitingMinutes: 24,
    slaMinutesLeft: 36,
    matchScore: 0.78,
    tags: ["export", "performance"],
    locale: "🇫🇷 FR",
    pastSessions: 1,
  },
  {
    id: "REQ-9009",
    clientName: "Nadia R.",
    clientInitials: "NR",
    clientAccent: "from-emerald-500 to-teal-500",
    plan: "Pro",
    topic: "Comprendre la différence entre Premium et Entreprise",
    brief: "On évalue une montée en gamme. Aimerait un walkthrough rapide avant signature.",
    formatId: "standard",
    urgency: "normal",
    waitingMinutes: 35,
    slaMinutesLeft: 145,
    matchScore: 0.62,
    tags: ["sales", "facturation"],
    locale: "🇫🇷 FR",
    pastSessions: 0,
  },
  {
    id: "REQ-9008",
    clientName: "Imane Anouar",
    clientInitials: "IA",
    clientAccent: "from-amber-500 to-orange-500",
    plan: "Premium",
    topic: "Agent IA hallucine sur les questions produit depuis le déploiement",
    brief: "Les réponses citent des features qui n'existent pas. Probable problème de prompt système après notre dernier déploiement.",
    formatId: "deep",
    urgency: "high",
    waitingMinutes: 47,
    slaMinutesLeft: -7,
    matchScore: 0.88,
    tags: ["ai", "agents", "prompt"],
    locale: "🇲🇦 FR",
    pastSessions: 3,
  },
];

// ─── Today's agenda for the agent ────────────────────────────────────────────

export interface AgentSlot {
  id: string;
  /** Time as "10:30". */
  startsAt: string;
  durationMinutes: number;
  /** Either an actual scheduled meeting or a "free" buffer. */
  kind: "scheduled" | "buffer" | "break";
  topic?: string;
  clientName?: string;
  clientInitials?: string;
  clientAccent?: string;
  formatId?: MeetingFormatId;
  /** Marks the meeting currently in progress (max one). */
  isLive?: boolean;
  /** Marks the slot immediately next (max one). */
  isNext?: boolean;
}

export const AGENT_TODAY: AgentSlot[] = [
  { id: "A1", startsAt: "09:00", durationMinutes: 30, kind: "scheduled", topic: "Daily team huddle", clientName: "Équipe support", clientInitials: "ES", clientAccent: "from-slate-400 to-slate-600", formatId: "standard" },
  { id: "A2", startsAt: "09:30", durationMinutes: 30, kind: "buffer" },
  { id: "A3", startsAt: "10:00", durationMinutes: 60, kind: "scheduled", topic: "Migrer workspace Notion (en cours)", clientName: "Mootaz B.", clientInitials: "MB", clientAccent: "from-fuchsia-500 to-pink-500", formatId: "deep", isLive: true },
  { id: "A4", startsAt: "11:00", durationMinutes: 30, kind: "buffer" },
  { id: "A5", startsAt: "11:30", durationMinutes: 15, kind: "scheduled", topic: "Stripe webhook 401 — quick fix", clientName: "Lina F.", clientInitials: "LF", clientAccent: "from-violet-500 to-purple-600", formatId: "quick", isNext: true },
  { id: "A6", startsAt: "12:00", durationMinutes: 60, kind: "break" },
  { id: "A7", startsAt: "14:00", durationMinutes: 30, kind: "scheduled", topic: "Onboarding workspace", clientName: "Ahmed B.", clientInitials: "AB", clientAccent: "from-blue-500 to-cyan-500", formatId: "standard" },
  { id: "A8", startsAt: "15:30", durationMinutes: 60, kind: "scheduled", topic: "Audit setup AI Chat", clientName: "Imane A.", clientInitials: "IA", clientAccent: "from-amber-500 to-orange-500", formatId: "deep" },
  { id: "A9", startsAt: "17:00", durationMinutes: 60, kind: "buffer" },
];

// ─── Async video inbox — clients who left a recording for the agent ──────────

export interface AsyncMessage {
  id: string;
  clientName: string;
  clientInitials: string;
  clientAccent: string;
  /** Subject of the message. */
  topic: string;
  /** Length of the recording. */
  durationSeconds: number;
  /** Hours since the message was sent. */
  hoursAgo: number;
  /** SLA target in hours (default 4). Negative diff = breached. */
  slaHoursLeft: number;
  /** Auto-transcribed first sentence — shown as a teaser. */
  transcriptTeaser: string;
  /** Decorative thumb gradient. */
  thumbGradient: string;
  /** Whether the agent has watched it yet. */
  watched: boolean;
}

export const ASYNC_INBOX: AsyncMessage[] = [
  {
    id: "ASY-441",
    clientName: "Youssef Khelifi",
    clientInitials: "YK",
    clientAccent: "from-rose-500 to-pink-500",
    topic: "Slack se déconnecte toutes les 10 min",
    durationSeconds: 67,
    hoursAgo: 1,
    slaHoursLeft: 3,
    transcriptTeaser: "Bonjour, c'est Youssef. On a un souci avec l'intégration Slack qui se déconnecte automatiquement…",
    thumbGradient: "from-rose-500 via-pink-500 to-fuchsia-500",
    watched: false,
  },
  {
    id: "ASY-440",
    clientName: "Rachid Mansouri",
    clientInitials: "RM",
    clientAccent: "from-cyan-500 to-blue-500",
    topic: "Cron de minuit ne s'exécute plus depuis le déploiement",
    durationSeconds: 134,
    hoursAgo: 2,
    slaHoursLeft: 2,
    transcriptTeaser: "Salut l'équipe, depuis votre déploiement de dimanche notre cron de minuit ne tourne plus…",
    thumbGradient: "from-cyan-500 via-blue-500 to-indigo-500",
    watched: false,
  },
  {
    id: "ASY-439",
    clientName: "Hana M.",
    clientInitials: "HM",
    clientAccent: "from-emerald-500 to-teal-500",
    topic: "Petit retour positif sur la dernière session",
    durationSeconds: 28,
    hoursAgo: 3,
    slaHoursLeft: 1,
    transcriptTeaser: "Juste un mot pour dire merci, la migration s'est super bien passée, l'équipe est ravie…",
    thumbGradient: "from-emerald-500 via-teal-500 to-cyan-500",
    watched: true,
  },
];

// ─── Agent performance KPIs ──────────────────────────────────────────────────

export interface AgentKPI {
  label: string;
  value: string;
  /** Sublabel for context. */
  sublabel?: string;
  /** Trend chip. */
  trend?: string;
  trendPositive?: boolean;
  /** Soft tone for the icon halo. */
  tone: "blue" | "emerald" | "violet" | "amber" | "rose";
}

export const AGENT_KPIS: AgentKPI[] = [
  { label: "Résolus aujourd'hui", value: "5", sublabel: "sur 8 prévus", trend: "+2", trendPositive: true, tone: "emerald" },
  { label: "Temps moyen de réponse", value: "8 min", sublabel: "SLA: 15 min", trend: "−3 min", trendPositive: true, tone: "blue" },
  { label: "Satisfaction du jour", value: "4.92", sublabel: "/ 5", trend: "+0.1", trendPositive: true, tone: "violet" },
  { label: "Charge actuelle", value: "62 %", sublabel: "5 / 8 créneaux", tone: "amber" },
];

// ─── AI-suggested response templates (for incoming requests) ─────────────────

export interface ResponseTemplate {
  id: string;
  label: string;
  blurb: string;
  /** What the template says when used. */
  preview: string;
  /** Emoji prefix. */
  emoji: string;
}

export const RESPONSE_TEMPLATES: ResponseTemplate[] = [
  {
    id: "T1",
    emoji: "⚡",
    label: "Je prends",
    blurb: "Accuser réception + démarrer dans 5 min",
    preview: "Salut, je prends ton ticket en charge. Je te rejoins dans la salle dans 5 minutes — ouvre ta vidéo de ton côté !",
  },
  {
    id: "T2",
    emoji: "🔍",
    label: "Demande plus d'info",
    blurb: "Pour mieux préparer le call",
    preview: "Avant de planifier, peux-tu me partager une capture de l'erreur exacte + les logs du worker autour de l'horodatage ?",
  },
  {
    id: "T3",
    emoji: "📅",
    label: "Reprogrammer",
    blurb: "Proposer 3 créneaux plus tard",
    preview: "Je suis sur un autre incident là. Voici 3 créneaux dans la journée — clique celui qui te va le mieux.",
  },
  {
    id: "T4",
    emoji: "🤝",
    label: "Passer à un collègue",
    blurb: "Routage vers un spécialiste",
    preview: "Pour ce sujet précis, je préfère te passer Omar qui est expert API. Il te recontacte d'ici 10 minutes.",
  },
];

// ─── Live activity feed — what's been happening (mini news ticker) ───────────

export interface AgentActivityItem {
  id: string;
  type: "joined" | "resolved" | "rating" | "escalation" | "schedule";
  /** Minutes ago. */
  minutesAgo: number;
  /** One-line description. */
  text: string;
  emoji: string;
}

export const AGENT_ACTIVITY: AgentActivityItem[] = [
  { id: "EV1", type: "rating", minutesAgo: 4, text: "Karim t'a noté 5★ sur la session « Export CSV »", emoji: "🌟" },
  { id: "EV2", type: "joined", minutesAgo: 9, text: "Mootaz a rejoint la salle pour la migration Notion", emoji: "🟢" },
  { id: "EV3", type: "escalation", minutesAgo: 23, text: "Demande critique d'Ahmed B. (Enterprise) — SLA 10 min", emoji: "🚨" },
  { id: "EV4", type: "resolved", minutesAgo: 41, text: "Ticket TK-1054 marqué résolu", emoji: "✅" },
  { id: "EV5", type: "schedule", minutesAgo: 88, text: "Lina F. a réservé un créneau pour Stripe à 11h30", emoji: "📅" },
];

// ════════════════════════════════════════════════════════════════════════════
//                       SHARED VISUAL WIDGETS DATA (Pro Max)
// ════════════════════════════════════════════════════════════════════════════

// ─── Mood selector — used in the booking modal so the user signals state ───
// The agent sees this on their side as a chip alongside the request, giving
// them context before they even read the brief.

export type MoodId = "curious" | "stuck" | "frustrated" | "calm" | "excited";

export interface MoodOption {
  id: MoodId;
  emoji: string;
  label: string;
  /** Short sentence shown under the emoji when hovered/selected. */
  blurb: string;
  /** Soft tone for the selected ring. */
  ring: string;
}

export const MOODS: MoodOption[] = [
  { id: "curious", emoji: "🤔", label: "Curieux", blurb: "Je veux comprendre comment ça marche", ring: "ring-blue-500/40" },
  { id: "stuck", emoji: "😵", label: "Bloqué", blurb: "Quelque chose ne fonctionne plus", ring: "ring-amber-500/40" },
  { id: "frustrated", emoji: "😤", label: "Frustré", blurb: "J'ai déjà essayé sans succès", ring: "ring-rose-500/40" },
  { id: "calm", emoji: "😌", label: "Tranquille", blurb: "Pas urgent, juste un échange", ring: "ring-emerald-500/40" },
  { id: "excited", emoji: "🤩", label: "Motivé", blurb: "Je veux pousser mon usage plus loin", ring: "ring-violet-500/40" },
];

// ─── AI Prep — pre-meeting summary the AI generates from the brief ─────────
// Shown to the client as "Voici ce que je sais sur ton cas". Mocked for now;
// when the LLM is plugged in, replace this with a generated array per meeting.

export interface AIPrepCardData {
  /** Short pitch — "before we start". */
  intro: string;
  /** 3-4 bullets the AI distilled from the brief. */
  bullets: string[];
  /** What the agent will likely ask first — surfaces preparation. */
  firstQuestion: string;
}

export const AI_PREP_BY_MEETING: Record<string, AIPrepCardData> = {
  "M-2042": {
    intro: "J'ai relu ton brief et préparé Sara avant ton arrivée 👇",
    bullets: [
      "Workspace Notion ~800 pages, dont 40% avec databases",
      "L'enjeu n°1 : les permissions équipe à conserver",
      "Découpage prévu en 2 phases : audit puis migration",
    ],
    firstQuestion: "Sara va commencer par te demander un export anonymisé de ta structure actuelle.",
  },
  "M-2043": {
    intro: "Omar a regardé tes logs Stripe avant l'appel ⚡",
    bullets: [
      "Erreur 401 sur les events `customer.updated` depuis hier 18h",
      "Signature OK en local, échoue en prod → probable secret env décalé",
      "Retry exponentiel pas câblé côté worker",
    ],
    firstQuestion: "Omar va d'abord vérifier que les bons secrets Stripe sont chargés en prod.",
  },
};

// ─── Live agents now — shown on the client side to reassure "il y a du monde" ─

export interface LiveAgentBlip {
  /** Reference to a SupportAgent.id. */
  agentId: string;
  /** Free now? Or busy? */
  status: "online" | "busy";
  /** Current activity if busy. */
  activity?: string;
}

export const LIVE_AGENTS_NOW: LiveAgentBlip[] = [
  { agentId: "sara", status: "busy", activity: "Migration Notion (en cours)" },
  { agentId: "omar", status: "online" },
  { agentId: "fatima", status: "online" },
  { agentId: "mehdi", status: "busy", activity: "Cron Slack debug" },
];

// ─── Team presence — used by the agent view to feel "not alone" ────────────

export interface TeamPresenceItem {
  agentId: string;
  /** Status pill. */
  status: "online" | "busy" | "away" | "offline";
  /** Optional context (current work or "déconnecté à 18h"). */
  context?: string;
}

export const TEAM_PRESENCE: TeamPresenceItem[] = [
  { agentId: "sara", status: "busy", context: "En appel avec Mootaz" },
  { agentId: "omar", status: "online", context: "Disponible" },
  { agentId: "fatima", status: "online", context: "Disponible" },
  { agentId: "mehdi", status: "away", context: "Pause · revient à 14h30" },
];

// ─── Snippets — pinned macros the agent can fire 1-click during/before a call ─

export interface Snippet {
  id: string;
  emoji: string;
  label: string;
  /** Short hint shown in the dock; full text only used at fire time. */
  hint: string;
  /** The text that actually gets sent. */
  text: string;
}

export const SNIPPETS: Snippet[] = [
  {
    id: "ack-2min",
    emoji: "⚡",
    label: "Je viens",
    hint: "Accuser réception + 2 min",
    text: "Reçu ! Je te rejoins dans la salle dans 2 minutes — ouvre ta vidéo de ton côté ✌️",
  },
  {
    id: "share-doc",
    emoji: "📎",
    label: "Partage doc",
    hint: "Demander un partage de fichier",
    text: "Peux-tu glisser le fichier dans le chat ? Comme ça je le regarde pendant qu'on parle.",
  },
  {
    id: "follow-up",
    emoji: "📩",
    label: "Récap email",
    hint: "Promet un email à la fin",
    text: "Je récapitule tout ça dans un email d'ici la fin de la journée avec les liens vers les docs.",
  },
  {
    id: "escalate",
    emoji: "🆘",
    label: "Escalader",
    hint: "Passer la main à un expert",
    text: "Sujet pointu — je préfère t'orienter vers un·e expert·e dédié·e. Reste dans la salle, j'invite quelqu'un.",
  },
];

// ─── Sentiment / mood detection — used to color each incoming request ──────
// Pretend the backend ran a sentiment classifier on each brief. Here we hand-
// label them per request id; live API would expose `mood` as a field on the
// IncomingRequest directly.

export const REQUEST_MOOD: Record<string, MoodId> = {
  "REQ-9012": "frustrated",
  "REQ-9011": "stuck",
  "REQ-9010": "calm",
  "REQ-9009": "curious",
  "REQ-9008": "frustrated",
};
