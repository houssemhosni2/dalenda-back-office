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

// ─── Meeting history — past sessions handled by the support team ────────────

export type MeetingOutcome = "resolved" | "rescheduled" | "escalated" | "no_show";

export interface MeetingHistoryEntry {
  id: string;
  clientName: string;
  clientInitials: string;
  clientAccent: string;
  /** Human-readable timestamp shown as-is in the table. */
  startedAtLabel: string;
  /** Subject discussed. */
  topic: string;
  /** Total call length, including wrap-up notes. */
  durationMinutes: number;
  /** Format slug — matches a MeetingFormat.id ("quick" | "standard" | "deep" | …). */
  formatId: string;
  /** How the call ended — drives the status pill color. */
  outcome: MeetingOutcome;
  /** Client rating /5. null when no rating was submitted. */
  rating: number | null;
  /** Agent who handled the session. */
  agentName: string;
  agentInitials: string;
}

export const MEETING_HISTORY: MeetingHistoryEntry[] = [
  {
    id: "MTG-2147",
    clientName: "Mootaz B.",
    clientInitials: "MB",
    clientAccent: "from-fuchsia-500 to-pink-500",
    startedAtLabel: "Aujourd'hui · 09:00",
    topic: "Daily team huddle",
    durationMinutes: 28,
    formatId: "standard",
    outcome: "resolved",
    rating: 5,
    agentName: "Sara Martínez",
    agentInitials: "SM",
  },
  {
    id: "MTG-2146",
    clientName: "Karim Daouadji",
    clientInitials: "KD",
    clientAccent: "from-amber-500 to-orange-500",
    startedAtLabel: "Hier · 17:30",
    topic: "Export CSV échoue avec erreur 500 sur les gros datasets",
    durationMinutes: 52,
    formatId: "deep",
    outcome: "escalated",
    rating: 4,
    agentName: "Omar T.",
    agentInitials: "OT",
  },
  {
    id: "MTG-2145",
    clientName: "Lina F.",
    clientInitials: "LF",
    clientAccent: "from-violet-500 to-purple-600",
    startedAtLabel: "Hier · 14:15",
    topic: "Stripe webhook 401 — quick fix",
    durationMinutes: 12,
    formatId: "quick",
    outcome: "resolved",
    rating: 5,
    agentName: "Fatima Z.",
    agentInitials: "FZ",
  },
  {
    id: "MTG-2144",
    clientName: "Nadia R.",
    clientInitials: "NR",
    clientAccent: "from-rose-500 to-pink-500",
    startedAtLabel: "Hier · 11:00",
    topic: "Premium vs Entreprise — comparaison commerciale",
    durationMinutes: 22,
    formatId: "standard",
    outcome: "rescheduled",
    rating: null,
    agentName: "Sara Martínez",
    agentInitials: "SM",
  },
  {
    id: "MTG-2143",
    clientName: "Ahmed B.",
    clientInitials: "AB",
    clientAccent: "from-blue-500 to-cyan-500",
    startedAtLabel: "Il y a 2j · 15:45",
    topic: "Onboarding workspace + setup équipe",
    durationMinutes: 38,
    formatId: "standard",
    outcome: "resolved",
    rating: 5,
    agentName: "Mehdi K.",
    agentInitials: "MK",
  },
  {
    id: "MTG-2142",
    clientName: "Imane Anouar",
    clientInitials: "IA",
    clientAccent: "from-emerald-500 to-teal-500",
    startedAtLabel: "Il y a 2j · 10:00",
    topic: "Agent IA hallucine sur les questions produit",
    durationMinutes: 0,
    formatId: "deep",
    outcome: "no_show",
    rating: null,
    agentName: "Omar T.",
    agentInitials: "OT",
  },
  {
    id: "MTG-2141",
    clientName: "Rachid Mansouri",
    clientInitials: "RM",
    clientAccent: "from-cyan-500 to-blue-500",
    startedAtLabel: "Il y a 3j · 16:20",
    topic: "Cron de minuit ne s'exécute plus depuis le déploiement",
    durationMinutes: 47,
    formatId: "deep",
    outcome: "resolved",
    rating: 4,
    agentName: "Fatima Z.",
    agentInitials: "FZ",
  },
];

// ─── Meeting transactions — per-meeting audit log shown in the drawer ───────

export type TransactionType =
  | "booking_created"
  | "payment_received"
  | "agent_assigned"
  | "reminder_sent"
  | "questionnaire_submitted"
  | "voice_note_received"
  | "session_started"
  | "recording_started"
  | "screen_share_started"
  | "file_shared"
  | "session_ended"
  | "transcript_generated"
  | "follow_up_scheduled"
  | "escalated"
  | "rescheduled"
  | "no_show_charge"
  | "credit_refunded";

export interface MeetingTransaction {
  id: string;
  type: TransactionType;
  /** Relative timestamp shown next to the entry, e.g. "09:00" or "+18 min". */
  timestampLabel: string;
  /** Free-form one-liner explaining what happened. Optional — events with a
   *  rich `audio` block can omit this since the player already conveys context. */
  note?: string;
  /** Signed amount in € — positive = client charged, negative = refunded. Omit for non-monetary events. */
  amountEur?: number;
  /**
   * Optional voice clip attached to the event. When set, the drawer renders an
   * inline audio player (play button, animated waveform, duration, transcript
   * excerpt). Used on voice notes, voice memos, and call transcripts.
   */
  audio?: AudioClip;
}

export interface AudioClip {
  /** Duration label, e.g. "1:24" or "0:45". */
  duration: string;
  /** Display name of the person who recorded the clip. */
  speaker: string;
  /** 1-3 letter initials for the avatar bubble. */
  initials: string;
  /** Tailwind gradient classes (e.g. "from-violet-500 to-purple-600") for the avatar tint. */
  accent: string;
  /** Quoted excerpt — the AI transcript of what was said. */
  excerpt: string;
  /**
   * Pseudo-waveform — list of bar heights as floats between 0 and 1.
   * ~22 values renders a balanced strip in the player. Hand-authored per
   * clip so two clips don't look identical.
   */
  waveform: number[];
}

/**
 * Hard-coded, story-driven transaction timelines per past meeting.
 *
 * Each entry is keyed by `MeetingHistoryEntry.id`. Real backend will replace
 * this with `GET /meetings/{id}/transactions`; for now we hand-author a
 * coherent narrative per session so the drawer feels grounded rather than
 * templated.
 */
const TRANSACTIONS_BY_MEETING: Record<string, MeetingTransaction[]> = {
  // ── MTG-2147 · Mootaz B. · Daily team huddle (resolved, standard 28 min) ──
  "MTG-2147": [
    { id: "MTG-2147-T1", type: "booking_created",     timestampLabel: "J-7 · 14:22", note: "Créneau récurrent (chaque lundi 09:00) ajouté à l'agenda partagé via l'API Calendar." },
    { id: "MTG-2147-T2", type: "payment_received",    timestampLabel: "J-7 · 14:22", note: "Abonnement Support Pro — facturation mensuelle (cycle en cours).", amountEur: 49 },
    { id: "MTG-2147-T3", type: "reminder_sent",       timestampLabel: "J · 08:30",   note: "Rappel envoyé par e-mail + Slack DM à l'équipe support." },
    { id: "MTG-2147-T4", type: "agent_assigned",      timestampLabel: "J · 08:58",   note: "Sara Martínez attribuée automatiquement (lead Customer Success du créneau)." },
    { id: "MTG-2147-T5", type: "session_started",     timestampLabel: "09:00",       note: "Démarrage à l'heure — 4 participants connectés sur 5 attendus." },
    { id: "MTG-2147-T6", type: "recording_started",   timestampLabel: "09:01",       note: "Enregistrement activé après consentement explicite des participants." },
    { id: "MTG-2147-T7", type: "session_ended",       timestampLabel: "09:28",       note: "Salle fermée après 28 min de huddle (objectif 30 min respecté)." },
    {
      id: "MTG-2147-T8",
      type: "transcript_generated",
      timestampLabel: "09:31",
      audio: {
        duration: "28:14",
        speaker: "Conversation · 5 participants",
        initials: "DH",
        accent: "from-violet-500 to-purple-600",
        excerpt: "Sara : « Mootaz, où en sont les escalades ? » — Mootaz : « 3 ouvertes, dont 2 sur les agents IA qui partent en boucle sur les questions produit. »",
        waveform: [0.35, 0.55, 0.7, 0.6, 0.8, 0.5, 0.65, 0.45, 0.75, 0.85, 0.6, 0.5, 0.55, 0.7, 0.65, 0.8, 0.55, 0.45, 0.65, 0.55, 0.4, 0.5],
      },
    },
    {
      id: "MTG-2147-T9",
      type: "transcript_generated",
      timestampLabel: "09:32",
      audio: {
        duration: "5:12",
        speaker: "Tour de table · ouverture",
        initials: "TT",
        accent: "from-cyan-500 to-blue-500",
        excerpt: "Sara : « On démarre avec les nouveautés produit. Imane absente, je fais le point pour elle. » — Omar : « De mon côté, 4 tickets bloqués cette semaine, j'aurai besoin d'un coup de main sur la priorisation. »",
        waveform: [0.4, 0.55, 0.65, 0.5, 0.75, 0.6, 0.45, 0.7, 0.55, 0.65, 0.5, 0.8, 0.55, 0.45, 0.7, 0.6, 0.5, 0.75, 0.55, 0.45, 0.4, 0.5],
      },
    },
    {
      id: "MTG-2147-T10",
      type: "transcript_generated",
      timestampLabel: "09:33",
      audio: {
        duration: "3:48",
        speaker: "Synthèse · 3 actions retenues",
        initials: "PA",
        accent: "from-amber-500 to-orange-500",
        excerpt: "Mootaz : « On récapitule : Omar audite le prompt produit, Sara prépare le brief client, je pousse le rapport bug à Imane d'ici demain. » — Sara : « Validé, je bloque les créneaux. »",
        waveform: [0.5, 0.65, 0.45, 0.7, 0.55, 0.85, 0.5, 0.6, 0.45, 0.75, 0.55, 0.65, 0.5, 0.7, 0.45, 0.6, 0.55, 0.75, 0.5, 0.45, 0.4, 0.55],
      },
    },
  ],

  // ── MTG-2146 · Karim Daouadji · Export CSV erreur 500 (escalated, deep 52 min) ──
  "MTG-2146": [
    { id: "MTG-2146-T1", type: "booking_created",         timestampLabel: "J-1 · 11:05", note: "Réservation depuis le widget de support — ticket TK-1052 lié automatiquement." },
    { id: "MTG-2146-T2", type: "payment_received",        timestampLabel: "J-1 · 11:06", note: "Paiement Stripe capturé (carte ****4242).", amountEur: 99 },
    {
      id: "MTG-2146-T3",
      type: "voice_note_received",
      timestampLabel: "J-1 · 11:08",
      note: "Karim laisse une note vocale d'urgence pour décrire le bug avant le call.",
      audio: {
        duration: "0:52",
        speaker: "Karim Daouadji",
        initials: "KD",
        accent: "from-amber-500 to-orange-500",
        excerpt: "Salut, c'est urgent : depuis ce matin tous nos exports CSV au-delà de 200k lignes tombent en erreur 500. Le client commercial nous met la pression, faut absolument qu'on regarde ça aujourd'hui.",
        waveform: [0.8, 0.65, 0.9, 0.55, 0.7, 0.85, 0.45, 0.6, 0.75, 0.5, 0.8, 0.65, 0.55, 0.7, 0.45, 0.6, 0.85, 0.5, 0.65, 0.4, 0.7, 0.55],
      },
    },
    { id: "MTG-2146-T4", type: "questionnaire_submitted", timestampLabel: "J-1 · 11:45", note: "Pré-questionnaire complété : stack PHP 8.2 · 240k lignes · export à 14h00." },
    { id: "MTG-2146-T5", type: "file_shared",             timestampLabel: "J-1 · 11:46", note: "Fichier joint : « stack_trace_2026-05-20.txt » (1.2 MB)." },
    { id: "MTG-2146-T6", type: "agent_assigned",          timestampLabel: "J-1 · 12:10", note: "Omar T. assigné par l'IA (match 94 % — historique exports PHP)." },
    { id: "MTG-2146-T7", type: "session_started",         timestampLabel: "17:30",       note: "Connexion immédiate, latence < 80 ms." },
    { id: "MTG-2146-T8", type: "screen_share_started",    timestampLabel: "17:42",       note: "Karim partage sa console Symfony — reproduction de l'erreur 500 en direct." },
    { id: "MTG-2146-T9", type: "session_ended",           timestampLabel: "18:22",       note: "Cause racine identifiée (timeout MySQL) mais correctif hors scope support." },
    { id: "MTG-2146-T10", type: "escalated",              timestampLabel: "18:24",       note: "Escalade vers l'équipe Ingénierie niveau 2 — ticket ENG-4421 créé avec contexte." },
    {
      id: "MTG-2146-T11",
      type: "transcript_generated",
      timestampLabel: "18:30",
      audio: {
        duration: "52:14",
        speaker: "Conversation · Omar + Karim",
        initials: "OK",
        accent: "from-blue-500 to-cyan-500",
        excerpt: "Omar : « C'est un timeout MySQL backend, pas un bug applicatif. Je passe à l'équipe Ingé. » — Karim : « Vous pouvez prioriser ? Pression commerciale depuis 2 jours. »",
        waveform: [0.55, 0.7, 0.6, 0.8, 0.5, 0.65, 0.45, 0.75, 0.55, 0.85, 0.6, 0.5, 0.7, 0.55, 0.65, 0.45, 0.8, 0.55, 0.7, 0.5, 0.4, 0.55],
      },
    },
    {
      id: "MTG-2146-T12",
      type: "transcript_generated",
      timestampLabel: "18:31",
      audio: {
        duration: "8:42",
        speaker: "Highlight · reproduction du bug",
        initials: "RB",
        accent: "from-rose-500 to-pink-500",
        excerpt: "Karim : « Regarde, je relance un export sur 250k lignes maintenant. » — Omar : « Voilà, ça pète à 4 min 32. C'est cohérent avec la stack trace, le timeout côté MySQL est confirmé. »",
        waveform: [0.6, 0.45, 0.75, 0.55, 0.7, 0.85, 0.5, 0.6, 0.45, 0.7, 0.55, 0.8, 0.45, 0.65, 0.75, 0.5, 0.6, 0.45, 0.7, 0.55, 0.4, 0.5],
      },
    },
    {
      id: "MTG-2146-T13",
      type: "transcript_generated",
      timestampLabel: "18:32",
      audio: {
        duration: "4:15",
        speaker: "Décision · escalade sev-2",
        initials: "DE",
        accent: "from-amber-500 to-orange-500",
        excerpt: "Omar : « Je marque ENG-4421 en sev-2 et je tag Yann en direct sur Slack. » — Karim : « Ça nous va, du moment qu'on a un retour technique demain matin avant l'appel commercial. »",
        waveform: [0.5, 0.65, 0.55, 0.75, 0.45, 0.7, 0.6, 0.5, 0.85, 0.55, 0.65, 0.45, 0.7, 0.5, 0.6, 0.75, 0.55, 0.45, 0.65, 0.5, 0.4, 0.55],
      },
    },
  ],

  // ── MTG-2145 · Lina F. · Stripe webhook 401 (resolved, quick 12 min) ──
  "MTG-2145": [
    { id: "MTG-2145-T1", type: "booking_created",      timestampLabel: "J-1 · 13:50", note: "Réservation flash via le chat « Diagnostic Stripe » — priorité auto HAUTE." },
    { id: "MTG-2145-T2", type: "payment_received",     timestampLabel: "J-1 · 13:50", note: "Paiement instantané validé (Apple Pay).", amountEur: 25 },
    {
      id: "MTG-2145-T3",
      type: "voice_note_received",
      timestampLabel: "J-1 · 13:51",
      note: "Lina laisse une note vocale courte pour décrire le contexte du webhook 401.",
      audio: {
        duration: "0:36",
        speaker: "Lina F.",
        initials: "LF",
        accent: "from-violet-500 to-purple-600",
        excerpt: "Salut, c'est Lina de Helio. Depuis hier soir on reçoit du 401 sur tous nos webhook events Stripe, alors qu'on n'a touché à rien. Faut qu'on regarde ça vite, on n'a plus aucun event qui passe.",
        waveform: [0.7, 0.55, 0.85, 0.5, 0.65, 0.75, 0.45, 0.6, 0.8, 0.55, 0.7, 0.5, 0.65, 0.85, 0.45, 0.6, 0.7, 0.55, 0.5, 0.65, 0.4, 0.55],
      },
    },
    { id: "MTG-2145-T4", type: "agent_assigned",       timestampLabel: "J-1 · 13:52", note: "Fatima Z. assignée — seule certifiée Stripe disponible dans le créneau." },
    { id: "MTG-2145-T5", type: "session_started",      timestampLabel: "14:15",       note: "Salle prête en 4 s — connexion sur le 1er anneau européen (Paris)." },
    { id: "MTG-2145-T6", type: "screen_share_started", timestampLabel: "14:16",       note: "Lina partage son dashboard Stripe — webhook secret manquant côté env." },
    { id: "MTG-2145-T7", type: "session_ended",        timestampLabel: "14:27",       note: "Correctif appliqué en direct — webhook répond 200 en moins de 2 min." },
    {
      id: "MTG-2145-T8",
      type: "transcript_generated",
      timestampLabel: "14:28",
      audio: {
        duration: "12:04",
        speaker: "Conversation · Fatima + Lina",
        initials: "FL",
        accent: "from-emerald-500 to-teal-500",
        excerpt: "Fatima : « Il te manque le webhook signing secret dans tes variables d'env, Stripe l'a rendu obligatoire la semaine dernière. » — Lina : « Ah génial, ça marche, le webhook répond 200 maintenant ! »",
        waveform: [0.45, 0.6, 0.75, 0.5, 0.7, 0.85, 0.55, 0.45, 0.6, 0.7, 0.5, 0.65, 0.8, 0.55, 0.45, 0.6, 0.75, 0.5, 0.65, 0.4, 0.55, 0.5],
      },
    },
    {
      id: "MTG-2145-T9",
      type: "transcript_generated",
      timestampLabel: "14:29",
      audio: {
        duration: "2:14",
        speaker: "Highlight · validation correctif",
        initials: "VC",
        accent: "from-cyan-500 to-blue-500",
        excerpt: "Fatima : « Tu peux relancer un event test depuis Stripe ? » — Lina : « C'est fait — 200 OK. Et le mode replay fonctionne aussi. Merci, vraiment, on a perdu 20 minutes là où je pensais perdre 2 heures. »",
        waveform: [0.5, 0.7, 0.45, 0.65, 0.85, 0.55, 0.5, 0.7, 0.6, 0.75, 0.45, 0.65, 0.55, 0.5, 0.7, 0.45, 0.6, 0.55, 0.65, 0.5, 0.4, 0.55],
      },
    },
    { id: "MTG-2145-T10", type: "follow_up_scheduled", timestampLabel: "14:30",       note: "Check-in automatique programmé dans 24 h pour confirmer la stabilité." },
  ],

  // ── MTG-2144 · Nadia R. · Premium vs Entreprise (rescheduled, 22 min) ──
  "MTG-2144": [
    { id: "MTG-2144-T1", type: "booking_created",   timestampLabel: "J-2 · 16:30", note: "Réservation via le widget commercial — formulaire « Comparer les plans »." },
    { id: "MTG-2144-T2", type: "payment_received",  timestampLabel: "J-2 · 16:30", note: "Session commerciale offerte — code promo SALES-DISCOVERY appliqué.", amountEur: 0 },
    { id: "MTG-2144-T3", type: "agent_assigned",    timestampLabel: "J-2 · 16:35", note: "Sara Martínez attribuée (référente Mid-Market FR)." },
    { id: "MTG-2144-T4", type: "reminder_sent",     timestampLabel: "J · 10:30",   note: "SMS de rappel envoyé 30 min avant — accusé de réception confirmé." },
    { id: "MTG-2144-T5", type: "session_started",   timestampLabel: "11:00",       note: "Connexion OK — discussion sur les besoins multi-équipes engagée." },
    { id: "MTG-2144-T6", type: "rescheduled",       timestampLabel: "11:14",       note: "Nadia doit reporter — réunion interne urgente. Nouveau créneau : J+3 14:00." },
    { id: "MTG-2144-T7", type: "session_ended",     timestampLabel: "11:22",       note: "Salle fermée — créneau de remplacement bloqué, aucun nouveau paiement requis." },
    {
      id: "MTG-2144-T8",
      type: "transcript_generated",
      timestampLabel: "11:24",
      audio: {
        duration: "22:08",
        speaker: "Conversation · Sara + Nadia",
        initials: "SN",
        accent: "from-violet-500 to-purple-600",
        excerpt: "Sara : « Vous souhaitez comparer Premium et Entreprise ? » — Nadia : « On est 12 et on hésite entre facturation par siège vs. usage. Je dois écourter, on peut reprogrammer pour creuser ? »",
        waveform: [0.5, 0.65, 0.45, 0.7, 0.55, 0.8, 0.5, 0.45, 0.65, 0.55, 0.75, 0.45, 0.6, 0.7, 0.5, 0.65, 0.55, 0.45, 0.7, 0.55, 0.4, 0.5],
      },
    },
    {
      id: "MTG-2144-T9",
      type: "transcript_generated",
      timestampLabel: "11:25",
      audio: {
        duration: "1:42",
        speaker: "Highlight · préparation report",
        initials: "PR",
        accent: "from-rose-500 to-pink-500",
        excerpt: "Sara : « Pas de souci. D'ici J+3, je prépare un comparatif chiffré sur la facturation par siège vs. usage adapté à vos 12 sièges. » — Nadia : « Parfait, on revient avec le CFO pour la prochaine session. »",
        waveform: [0.55, 0.7, 0.5, 0.65, 0.8, 0.45, 0.6, 0.5, 0.7, 0.55, 0.85, 0.5, 0.65, 0.45, 0.7, 0.55, 0.6, 0.5, 0.65, 0.45, 0.4, 0.55],
      },
    },
  ],

  // ── MTG-2143 · Ahmed B. · Onboarding workspace (resolved, standard 38 min) ──
  "MTG-2143": [
    { id: "MTG-2143-T1", type: "booking_created",         timestampLabel: "J-3 · 10:10", note: "Réservation lancée depuis l'onboarding du nouveau workspace « ab-corp »." },
    { id: "MTG-2143-T2", type: "payment_received",        timestampLabel: "J-3 · 10:10", note: "Session offerte — code ONBOARDING-2026 (–100 %).", amountEur: 0 },
    { id: "MTG-2143-T3", type: "questionnaire_submitted", timestampLabel: "J-2 · 09:00", note: "Stack déclarée : Notion · Slack · Linear · 12 utilisateurs à provisionner." },
    { id: "MTG-2143-T4", type: "agent_assigned",          timestampLabel: "J-2 · 09:15", note: "Mehdi K. assigné — spécialiste onboarding multi-outils." },
    { id: "MTG-2143-T6", type: "session_started",         timestampLabel: "15:45",       note: "Démarrage à l'heure — 3 membres côté client présents." },
    { id: "MTG-2143-T7", type: "file_shared",             timestampLabel: "15:58",       note: "Templates Notion appliqués (3) + guide PDF onboarding envoyé." },
    { id: "MTG-2143-T8", type: "session_ended",           timestampLabel: "16:23",       note: "Workspace configuré, équipe formée — Ahmed valide la prise en main." },
    {
      id: "MTG-2143-T9",
      type: "transcript_generated",
      timestampLabel: "16:24",
      audio: {
        duration: "38:21",
        speaker: "Conversation · Mehdi + Ahmed",
        initials: "MA",
        accent: "from-blue-500 to-cyan-500",
        excerpt: "Mehdi : « J'ai poussé 3 templates Notion qui couvrent les sprints, l'onboarding et le suivi clients. » — Ahmed : « Top, c'est beaucoup plus clair que je pensais. On peut se faire un point dans une semaine ? »",
        waveform: [0.5, 0.65, 0.45, 0.7, 0.6, 0.8, 0.55, 0.5, 0.65, 0.75, 0.45, 0.6, 0.7, 0.55, 0.5, 0.65, 0.8, 0.55, 0.45, 0.6, 0.4, 0.5],
      },
    },
    {
      id: "MTG-2143-T10",
      type: "transcript_generated",
      timestampLabel: "16:25",
      audio: {
        duration: "11:28",
        speaker: "Highlight · configuration permissions",
        initials: "CP",
        accent: "from-violet-500 to-purple-600",
        excerpt: "Mehdi : « On configure les permissions multi-tenant maintenant. Tu veux que tes leads aient accès en écriture aux bases clients ? » — Ahmed : « Oui, mais pas aux finances — c'est sensible et je préfère garder le contrôle dessus. »",
        waveform: [0.45, 0.6, 0.7, 0.55, 0.75, 0.5, 0.65, 0.85, 0.55, 0.45, 0.7, 0.6, 0.5, 0.75, 0.55, 0.45, 0.65, 0.7, 0.5, 0.55, 0.4, 0.5],
      },
    },
    { id: "MTG-2143-T11", type: "follow_up_scheduled",    timestampLabel: "16:26",       note: "Check-in « 1 semaine » planifié automatiquement pour J+7 15:00." },
  ],

  // ── MTG-2142 · Imane Anouar · Agent IA hallucine (no_show, deep, 0 min) ──
  "MTG-2142": [
    { id: "MTG-2142-T1", type: "booking_created",   timestampLabel: "J-3 · 14:00", note: "Réservation Deep Dive — sujet « Hallucinations Agent IA produit »." },
    { id: "MTG-2142-T2", type: "payment_received",  timestampLabel: "J-3 · 14:01", note: "Paiement Stripe capturé (CB).", amountEur: 99 },
    {
      id: "MTG-2142-T3",
      type: "voice_note_received",
      timestampLabel: "J-3 · 14:05",
      note: "Imane laisse une note vocale détaillée pour cadrer le sujet du Deep Dive.",
      audio: {
        duration: "1:42",
        speaker: "Imane Anouar",
        initials: "IA",
        accent: "from-emerald-500 to-teal-500",
        excerpt: "Hello, c'est Imane. On a remarqué que notre agent IA produit hallucine systématiquement sur les questions liées au pricing entreprise — il invente des paliers qui n'existent pas. J'aimerais qu'on regarde le prompt et qu'on isole le pattern qui déclenche ça.",
        waveform: [0.6, 0.45, 0.75, 0.55, 0.7, 0.85, 0.5, 0.6, 0.45, 0.7, 0.55, 0.8, 0.45, 0.65, 0.55, 0.7, 0.5, 0.6, 0.75, 0.45, 0.55, 0.5],
      },
    },
    { id: "MTG-2142-T4", type: "agent_assigned",    timestampLabel: "J-3 · 14:20", note: "Omar T. assigné — spécialiste prompt tuning / fine-tuning." },
    { id: "MTG-2142-T5", type: "reminder_sent",     timestampLabel: "J-1 · 19:00", note: "Rappel J-1 envoyé par e-mail (lu)." },
    { id: "MTG-2142-T6", type: "reminder_sent",     timestampLabel: "J · 09:00",   note: "SMS de rappel envoyé 1 h avant — non lu." },
    { id: "MTG-2142-T7", type: "session_started",   timestampLabel: "10:00",       note: "Omar rejoint la salle à l'heure. Client absent." },
    { id: "MTG-2142-T8", type: "no_show_charge",    timestampLabel: "10:10",       note: "Politique no-show appliquée après 10 min d'attente — 50 % du tarif retenu.", amountEur: 50 },
    { id: "MTG-2142-T9", type: "credit_refunded",   timestampLabel: "10:11",       note: "Remboursement partiel des 50 % restants sur la carte d'origine.", amountEur: -49 },
    {
      id: "MTG-2142-T10",
      type: "transcript_generated",
      timestampLabel: "10:12",
      audio: {
        duration: "1:42",
        speaker: "Highlight · note vocale d'Imane",
        initials: "IA",
        accent: "from-emerald-500 to-teal-500",
        excerpt: "Imane : « Notre agent IA hallucine systématiquement sur les questions liées au pricing entreprise — il invente des paliers qui n'existent pas. J'aimerais qu'on regarde le prompt et qu'on isole le pattern qui déclenche ça. »",
        waveform: [0.6, 0.45, 0.75, 0.55, 0.7, 0.85, 0.5, 0.6, 0.45, 0.7, 0.55, 0.8, 0.45, 0.65, 0.55, 0.7, 0.5, 0.6, 0.75, 0.45, 0.55, 0.5],
      },
    },
  ],

  // ── MTG-2141 · Rachid Mansouri · Cron de minuit (resolved, deep 47 min) ──
  "MTG-2141": [
    { id: "MTG-2141-T1", type: "booking_created",         timestampLabel: "J-4 · 09:33", note: "Réservation Deep Dive en urgence — sévérité « incident production »." },
    { id: "MTG-2141-T2", type: "payment_received",        timestampLabel: "J-4 · 09:33", note: "Paiement validé Stripe — facturation marquée comme « urgence support ».", amountEur: 99 },
    {
      id: "MTG-2141-T3",
      type: "voice_note_received",
      timestampLabel: "J-4 · 09:35",
      note: "Rachid envoie une note vocale d'urgence pour décrire l'incident prod avant le call.",
      audio: {
        duration: "1:18",
        speaker: "Rachid Mansouri",
        initials: "RM",
        accent: "from-cyan-500 to-blue-500",
        excerpt: "Salut, c'est Rachid de Lumio. On a un incident prod chaud : notre cron de minuit ne s'exécute plus depuis le déploiement de dimanche, et on ne voit aucune erreur dans les logs. C'est silencieux mais bloquant, le batch de synchro client tourne plus. Faut qu'on regarde aujourd'hui si possible.",
        waveform: [0.75, 0.55, 0.85, 0.6, 0.7, 0.5, 0.8, 0.65, 0.45, 0.7, 0.55, 0.85, 0.5, 0.65, 0.75, 0.45, 0.6, 0.7, 0.55, 0.5, 0.45, 0.6],
      },
    },
    { id: "MTG-2141-T4", type: "questionnaire_submitted", timestampLabel: "J-3 · 12:00", note: "Pré-call : logs Datadog joints + plage horaire incident isolée." },
    { id: "MTG-2141-T5", type: "file_shared",             timestampLabel: "J-3 · 12:01", note: "Pièces jointes : « cron.log », « env.staging.diff », « deploy_2026-05-18.txt »." },
    { id: "MTG-2141-T6", type: "agent_assigned",          timestampLabel: "J-3 · 14:00", note: "Fatima Z. assignée — profil DevOps senior, expérience cron + timezones." },
    { id: "MTG-2141-T7", type: "session_started",         timestampLabel: "16:20",       note: "Connexion établie + accès SSH read-only validé côté staging." },
    { id: "MTG-2141-T8", type: "screen_share_started",    timestampLabel: "16:25",       note: "Rachid partage le pipeline CI — cron TZ=UTC mais host basculé sur Europe/Paris." },
    { id: "MTG-2141-T9", type: "session_ended",           timestampLabel: "17:07",       note: "Correctif déployé en live (PR #4421) — cron exécuté avec succès en test." },
    {
      id: "MTG-2141-T10",
      type: "transcript_generated",
      timestampLabel: "17:10",
      audio: {
        duration: "47:06",
        speaker: "Conversation · Fatima + Rachid",
        initials: "FR",
        accent: "from-emerald-500 to-teal-500",
        excerpt: "Fatima : « Ton cron est en TZ=UTC mais ta machine vient de basculer sur Europe/Paris. Donc il s'exécute à 02:00 au lieu de minuit. » — Rachid : « Aaah donc le job tourne, mais 2 h trop tard ? »",
        waveform: [0.55, 0.7, 0.45, 0.65, 0.8, 0.55, 0.5, 0.7, 0.6, 0.85, 0.5, 0.65, 0.55, 0.75, 0.45, 0.6, 0.7, 0.5, 0.65, 0.55, 0.4, 0.5],
      },
    },
    {
      id: "MTG-2141-T11",
      type: "transcript_generated",
      timestampLabel: "17:11",
      audio: {
        duration: "5:32",
        speaker: "Highlight · déploiement live",
        initials: "DL",
        accent: "from-rose-500 to-pink-500",
        excerpt: "Fatima : « PR mergée, on déclenche le run de test. » — Rachid : « Premier run à 00:00:01 pile, ça fonctionne ! Tu m'as sauvé la prod, sérieusement, je te dois une bière. »",
        waveform: [0.5, 0.65, 0.55, 0.75, 0.45, 0.7, 0.6, 0.5, 0.8, 0.55, 0.65, 0.45, 0.7, 0.5, 0.6, 0.75, 0.55, 0.45, 0.65, 0.5, 0.4, 0.55],
      },
    },
    {
      id: "MTG-2141-T12",
      type: "transcript_generated",
      timestampLabel: "17:12",
      audio: {
        duration: "3:48",
        speaker: "Highlight · post-mortem",
        initials: "PM",
        accent: "from-amber-500 to-orange-500",
        excerpt: "Fatima : « Pour éviter ça à l'avenir : ajoute TZ=UTC en variable d'env système. » — Rachid : « Noté. Et je vais brancher une alerte Slack à H+1 minute pour avoir un radar dès qu'un cron rate. »",
        waveform: [0.55, 0.45, 0.7, 0.5, 0.65, 0.8, 0.55, 0.5, 0.65, 0.45, 0.75, 0.55, 0.7, 0.5, 0.45, 0.65, 0.6, 0.5, 0.7, 0.55, 0.4, 0.5],
      },
    },
  ],
};

/**
 * Return the transaction timeline for a past meeting. Empty array if no entry
 * has been hand-authored for that meeting id — the drawer renders gracefully.
 */
export function getMeetingTransactions(entry: MeetingHistoryEntry): MeetingTransaction[] {
  return TRANSACTIONS_BY_MEETING[entry.id] ?? [];
}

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
  { id: "EV3", type: "escalation", minutesAgo: 23, text: "Demande urgente d'Ahmed B. (Enterprise) — SLA 10 min", emoji: "🚨" },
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
