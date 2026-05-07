"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/hooks/use-permissions";
import { motion, AnimatePresence } from "motion/react";
import {
  PlayIcon,
  PauseIcon,
  ThumbsUpIcon,
  ThumbsDownIcon,
  CopyIcon,
  DownloadIcon,
  SparklesIcon,
  GlobeIcon,
  MailIcon,
  SquareKanbanIcon,
  NetworkIcon,
  FileTextIcon,
  ZapIcon,
  ListChecksIcon,
  PencilIcon,
  EyeIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ClockIcon,
  BookOpenIcon,
  SearchIcon,
  StarIcon,
  HeartIcon,
  BriefcaseIcon,
  StethoscopeIcon,
  GraduationCapIcon,
  ScaleIcon,
  UsersIcon,
  MicIcon,
  MessageSquareIcon,
  TrendingUpIcon,
  ShieldCheckIcon,
  XIcon,
  PlusIcon,
  UploadCloudIcon,
  CopyPlusIcon,
  WandIcon,
  SettingsIcon,
  CheckIcon,
  TagIcon,
  PaletteIcon,
  TypeIcon,
  BrainCircuitIcon,
  GlobeIcon as Globe2Icon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { QuickActionsBar } from "./quick-actions-bar";
import { MailDialog } from "@/app/dashboard/(auth)/email/components/forward-dialog";
import { AddNoteModal } from "@/app/dashboard/(auth)/notes/add-note-modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Speaker {
  id: string;
  name: string;
  initials: string;
  color: string;       // tailwind color name: "violet", "blue", etc.
  bgClass: string;     // "bg-violet-500"
  textClass: string;   // "text-violet-500"
  bgLightClass: string; // "bg-violet-500/10"
}

interface TranscriptionSegment {
  timestamp: string;
  text: string;
  isHighlight?: boolean;
  speakerId?: string;
}

interface Chapter {
  timestamp: string;
  title: string;
}

interface TemplateItem {
  id: string;
  name: string;
  desc: string;
  uses: string;
  author: string;
  sections?: string[];
}

interface TemplateCategory {
  id: string;
  name: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  templates: TemplateItem[];
}

interface ActiveTemplate {
  template: TemplateItem;
  category: { id: string; name: string; icon: React.ElementType; color: string; bg: string };
}

// ─── Speaker color pool (used when adding new speakers post-recording) ──────

const SPEAKER_COLOR_POOL: Array<Pick<Speaker, "color" | "bgClass" | "textClass" | "bgLightClass">> = [
  { color: "violet", bgClass: "bg-violet-500", textClass: "text-violet-500", bgLightClass: "bg-violet-500/10" },
  { color: "blue", bgClass: "bg-blue-500", textClass: "text-blue-500", bgLightClass: "bg-blue-500/10" },
  { color: "emerald", bgClass: "bg-emerald-500", textClass: "text-emerald-500", bgLightClass: "bg-emerald-500/10" },
  { color: "rose", bgClass: "bg-rose-500", textClass: "text-rose-500", bgLightClass: "bg-rose-500/10" },
  { color: "amber", bgClass: "bg-amber-500", textClass: "text-amber-500", bgLightClass: "bg-amber-500/10" },
  { color: "cyan", bgClass: "bg-cyan-500", textClass: "text-cyan-500", bgLightClass: "bg-cyan-500/10" },
  { color: "indigo", bgClass: "bg-indigo-500", textClass: "text-indigo-500", bgLightClass: "bg-indigo-500/10" },
  { color: "teal", bgClass: "bg-teal-500", textClass: "text-teal-500", bgLightClass: "bg-teal-500/10" },
];

// ─── Mock Speakers ───────────────────────────────────────────────────────────

const mockSpeakers: Speaker[] = [
  { id: "spk-1", name: "Sofia Martin", initials: "SM", color: "violet", bgClass: "bg-violet-500", textClass: "text-violet-500", bgLightClass: "bg-violet-500/10" },
  { id: "spk-2", name: "Karim Benzaoui", initials: "KB", color: "blue", bgClass: "bg-blue-500", textClass: "text-blue-500", bgLightClass: "bg-blue-500/10" },
  { id: "spk-3", name: "Nadia Boukhris", initials: "NB", color: "emerald", bgClass: "bg-emerald-500", textClass: "text-emerald-500", bgLightClass: "bg-emerald-500/10" },
];

// Speaker analytics mock
const mockSpeakerAnalytics: Record<string, { words: number; duration: number; interventions: number; sentiment: "positive" | "neutral" | "negative"; keywords: string[] }> = {
  "spk-1": { words: 187, duration: 135, interventions: 5, sentiment: "positive", keywords: ["budget", "campagne", "email", "ROI", "réseaux sociaux"] },
  "spk-2": { words: 112, duration: 108, interventions: 3, sentiment: "neutral", keywords: ["recrutement", "développeurs", "TikTok", "agence"] },
  "spk-3": { words: 48, duration: 52, interventions: 1, sentiment: "positive", keywords: ["V2", "lancement", "planning", "PR"] },
};

// ─── Mock segments ────────────────────────────────────────────────────────────

const mockSegments: TranscriptionSegment[] = [
  { timestamp: "00:00:00", text: "Bonjour à tous, on commence la réunion. Aujourd'hui on va parler de la stratégie marketing du Q2 et des objectifs de l'équipe.", speakerId: "spk-1" },
  { timestamp: "00:00:31", text: "Premier point : le budget marketing. On a dépensé 15K ce trimestre, soit une augmentation de 20% par rapport au Q1. Le ROI est positif à 3.2x.", isHighlight: true, speakerId: "spk-1" },
  { timestamp: "00:01:10", text: "Sofia, tu peux nous présenter les résultats de la campagne email ? On a eu un taux d'ouverture de 34% et un taux de conversion de 8.5%.", speakerId: "spk-2" },
  { timestamp: "00:01:43", text: "Les réseaux sociaux ont généré 45% du trafic ce mois. Instagram est le canal le plus performant avec 12K nouveaux followers.", speakerId: "spk-1" },
  { timestamp: "00:02:15", text: "Pour le Q2, on propose d'augmenter le budget pub de 5K et de lancer une campagne TikTok. Karim, tu t'occupes de contacter l'agence.", isHighlight: true, speakerId: "spk-1" },
  { timestamp: "00:02:49", text: "Deuxième point : le recrutement. On a besoin de 2 développeurs front-end et 1 UX designer. Les entretiens commencent la semaine prochaine.", speakerId: "spk-2" },
  { timestamp: "00:03:22", text: "Troisième point : le lancement de la V2 du produit est prévu pour fin avril. L'équipe technique confirme que le planning est respecté.", speakerId: "spk-2" },
  { timestamp: "00:03:53", text: "Il faut qu'on prépare la communication pour le lancement. Sofia, tu peux coordonner avec l'agence de PR ?", speakerId: "spk-3" },
  { timestamp: "00:04:20", text: "Dernier point : la prochaine réunion est fixée à vendredi prochain à 10h. Merci à tous pour votre participation.", speakerId: "spk-1" },
];

const mockChapters: Chapter[] = [
  { timestamp: "00:00:00", title: "Introduction et ordre du jour" },
  { timestamp: "00:00:31", title: "Budget marketing Q1 — Résultats" },
  { timestamp: "00:01:10", title: "Campagne email — Performance" },
  { timestamp: "00:01:43", title: "Réseaux sociaux — Croissance" },
  { timestamp: "00:02:15", title: "Plan Q2 — Augmentation budget" },
  { timestamp: "00:02:49", title: "Recrutement — Besoins équipe" },
  { timestamp: "00:03:22", title: "Lancement V2 — Planning" },
  { timestamp: "00:03:53", title: "Communication lancement" },
  { timestamp: "00:04:20", title: "Prochaine réunion" },
];

interface QuizQuestion { q: string; choices: string[]; correct: number }

const QUIZ_QUESTIONS: QuizQuestion[] = [
  { q: "Quel est le ROI du budget marketing Q1 ?",        choices: ["1.5x", "3.2x", "5.0x", "0.8x"],                correct: 1 },
  { q: "Quel canal social a le plus performé ?",          choices: ["LinkedIn", "TikTok", "Instagram", "Twitter"], correct: 2 },
  { q: "Combien de développeurs front-end à recruter ?",  choices: ["1", "2", "3", "5"],                            correct: 1 },
  { q: "Quand est prévu le lancement V2 ?",               choices: ["Mars", "Fin avril", "Mai", "Juin"],            correct: 1 },
  { q: "Augmentation du budget pub Q2 ?",                 choices: ["+2K", "+5K", "+10K", "+15K"],                  correct: 1 },
];

interface MindMapItem { id: string; text: string }
interface MindMapBranch { id: string; title: string; color: string; items: MindMapItem[] }

const MINDMAP_COLORS = ["bg-violet-500", "bg-blue-500", "bg-emerald-500", "bg-amber-500", "bg-rose-500", "bg-cyan-500", "bg-indigo-500", "bg-teal-500"];

const DEFAULT_MINDMAP: { title: string; branches: MindMapBranch[] } = {
  title: "Stratégie Q2",
  branches: [
    { id: "b1", title: "Budget",       color: "bg-violet-500",  items: [{ id: "i1", text: "+5K pub" },     { id: "i2", text: "ROI 3.2x" },      { id: "i3", text: "TikTok" }] },
    { id: "b2", title: "Équipe",       color: "bg-blue-500",    items: [{ id: "i1", text: "2 devs front" },{ id: "i2", text: "1 UX designer" }, { id: "i3", text: "Entretiens" }] },
    { id: "b3", title: "Lancement V2", color: "bg-emerald-500", items: [{ id: "i1", text: "Fin avril" },   { id: "i2", text: "Comm PR" },       { id: "i3", text: "Sofia coord." }] },
  ],
};

function cloneMindMap(src: typeof DEFAULT_MINDMAP) {
  return src.branches.map(b => ({ ...b, items: b.items.map(i => ({ ...i })) }));
}

function swapAt<T>(arr: T[], i: number, j: number): T[] {
  if (i < 0 || j < 0 || i >= arr.length || j >= arr.length) return arr;
  const out = [...arr];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

// ─── Template Marketplace ─────────────────────────────────────────────────────

const initialTemplateCategories: TemplateCategory[] = [
  {
    id: "meeting", name: "Réunions", icon: UsersIcon, color: "text-blue-500", bg: "bg-blue-500/10",
    templates: [
      { id: "m1", name: "Résumé de réunion", desc: "Points abordés, décisions, actions à suivre", uses: "45.2k", author: "Dalenda", sections: ["Points clés", "Décisions prises", "Actions à suivre", "Participants"] },
      { id: "m2", name: "Compte-rendu projet", desc: "Avancement, blocages, prochaines étapes", uses: "32.1k", author: "Dalenda", sections: ["Avancement", "Blocages", "Prochaines étapes", "Responsables"] },
      { id: "m3", name: "Standup daily", desc: "Ce qui a été fait, ce qui est prévu, blocages", uses: "28.7k", author: "Dalenda", sections: ["Fait hier", "Prévu aujourd'hui", "Blocages"] },
      { id: "m4", name: "Rétrospective", desc: "Ce qui a bien marché, à améliorer, actions", uses: "18.4k", author: "Dalenda", sections: ["Ce qui a bien marché", "À améliorer", "Actions décidées"] },
    ],
  },
  {
    id: "sales", name: "Ventes", icon: TrendingUpIcon, color: "text-emerald-500", bg: "bg-emerald-500/10",
    templates: [
      { id: "s1", name: "Analyse BANT", desc: "Budget, Autorité, Besoin, Timing du prospect", uses: "22.3k", author: "Dalenda", sections: ["Budget", "Autorité (décideur)", "Besoin identifié", "Timing"] },
      { id: "s2", name: "Appel de découverte", desc: "Résumer les appels de prospection", uses: "19.7k", author: "Sungy", sections: ["Contexte prospect", "Besoins exprimés", "Objections", "Prochaines étapes"] },
      { id: "s3", name: "Réunion commerciale", desc: "Rapports de visites commerciales", uses: "7.2k", author: "Reunion IA", sections: ["Objet de la visite", "Discussion", "Proposition", "Suite à donner"] },
      { id: "s4", name: "RDV client", desc: "Comptes rendus de vente structurés", uses: "7.0k", author: "Vincent", sections: ["Profil client", "Demande", "Solution proposée", "Engagement"] },
    ],
  },
  {
    id: "medical", name: "Médical", icon: StethoscopeIcon, color: "text-red-500", bg: "bg-red-500/10",
    templates: [
      { id: "md1", name: "Note SOAP", desc: "Rédige une note clinique SOAP claire", uses: "62.7k", author: "Dalenda", sections: ["Subjectif", "Objectif", "Analyse", "Plan"] },
      { id: "md2", name: "Consultation Médicale", desc: "Dossiers de consultations structurés", uses: "39.9k", author: "rvfalcao", sections: ["Motif de consultation", "Examen clinique", "Diagnostic", "Prescription", "Suivi"] },
      { id: "md3", name: "Note de psychothérapie", desc: "Notes de séance claires", uses: "37.3k", author: "Dalenda", sections: ["État du patient", "Thèmes abordés", "Interventions", "Plan thérapeutique"] },
      { id: "md4", name: "SOAP", desc: "Organise selon la méthode SOAP", uses: "35.7k", author: "Taiane", sections: ["Subjectif", "Objectif", "Analyse", "Plan"] },
    ],
  },
  {
    id: "education", name: "Cours & Formation", icon: GraduationCapIcon, color: "text-amber-500", bg: "bg-amber-500/10",
    templates: [
      { id: "e1", name: "Note de cours", desc: "Résumez vos cours en notes structurées", uses: "41.5k", author: "Dalenda", sections: ["Concepts clés", "Définitions", "Exemples", "À retenir"] },
      { id: "e2", name: "Résumé de formation", desc: "Résume la formation en tâches clés", uses: "24.8k", author: "Dalenda", sections: ["Objectifs de la formation", "Contenu abordé", "Exercices pratiques", "Compétences acquises"] },
      { id: "e3", name: "Note dictée", desc: "Transformez vos idées dictées en notes claires", uses: "18.2k", author: "Dalenda", sections: ["Idées principales", "Détails", "Références"] },
      { id: "e4", name: "Quiz automatique", desc: "Génère des questions à partir du cours", uses: "15.6k", author: "Dalenda", sections: ["Questions", "Réponses", "Explications"] },
    ],
  },
  {
    id: "interview", name: "Entretien", icon: MessageSquareIcon, color: "text-violet-500", bg: "bg-violet-500/10",
    templates: [
      { id: "i1", name: "Entretien de recherche", desc: "Synthèse structurée de vos entretiens", uses: "51.5k", author: "Dalenda", sections: ["Contexte", "Insights clés", "Citations importantes", "Recommandations"] },
      { id: "i2", name: "Analyse d'entretien", desc: "Analyse d'entretien claire et utile", uses: "38.4k", author: "Dalenda", sections: ["Profil candidat", "Compétences", "Points forts", "Points faibles", "Recommandation"] },
      { id: "i3", name: "Transcription Q&R", desc: "Transcrire les entretiens en Q&R complète", uses: "8.4k", author: "Patricia", sections: ["Questions posées", "Réponses", "Analyse"] },
      { id: "i4", name: "Discussion de panel", desc: "Résume un panel pour un partage clair", uses: "12.1k", author: "Dalenda", sections: ["Intervenants", "Thèmes abordés", "Consensus", "Divergences"] },
    ],
  },
  {
    id: "legal", name: "Juridique", icon: ScaleIcon, color: "text-indigo-500", bg: "bg-indigo-500/10",
    templates: [
      { id: "l1", name: "Compte-rendu d'audience", desc: "Résumé structuré des audiences", uses: "9.8k", author: "Dalenda", sections: ["Contexte de l'affaire", "Arguments des parties", "Décisions du tribunal", "Prochaine audience"] },
      { id: "l2", name: "Note de consultation", desc: "Synthèse de consultation juridique", uses: "7.3k", author: "Dalenda", sections: ["Objet de la consultation", "Faits", "Analyse juridique", "Recommandations"] },
      { id: "l3", name: "Résumé de déposition", desc: "Points clés des dépositions", uses: "5.1k", author: "Dalenda", sections: ["Déposant", "Faits déclarés", "Contradictions", "Points importants"] },
      { id: "l4", name: "Analyse de contrat", desc: "Points importants et clauses à retenir", uses: "11.2k", author: "LegalAI", sections: ["Parties", "Clauses clés", "Obligations", "Risques identifiés"] },
    ],
  },
];

// ─── Mock summaries per template ─────────────────────────────────────────────

const templateSummaries: Record<string, Record<string, string[]>> = {
  m1: { "Points clés": ["Budget marketing Q1 : 15K dépensés (+20%), ROI 3.2x", "Campagne email : ouverture 34%, conversion 8.5%", "Instagram : 12K nouveaux followers, 45% du trafic"], "Décisions prises": ["Augmenter le budget pub de 5K pour le Q2", "Lancer une campagne TikTok", "Recruter 2 devs front-end + 1 UX designer"], "Actions à suivre": ["Karim : contacter l'agence pub", "Sofia : coordonner avec l'agence PR pour le lancement V2", "Prochaine réunion vendredi 10h"], "Participants": ["Sofia Martin — Marketing", "Karim Benzaoui — Technique", "Nadia Boukhris — RH"] },
  m2: { "Avancement": ["V2 du produit : développement à 85%, lancement prévu fin avril", "Campagne marketing Q1 finalisée, ROI 3.2x"], "Blocages": ["Recrutement en cours — postes ouverts depuis 3 semaines", "Budget TikTok non validé par la direction"], "Prochaines étapes": ["Finaliser la V2 — tests end-to-end", "Lancer le processus d'entretien développeurs", "Préparer le brief agence PR"], "Responsables": ["Sofia — Communication lancement", "Karim — Agence pub + TikTok", "RH — Recrutement devs"] },
  m3: { "Fait hier": ["Finalisé la campagne email Q2", "Analysé les KPIs Instagram du mois"], "Prévu aujourd'hui": ["Brief agence pour la campagne TikTok", "Entretien avec un candidat front-end"], "Blocages": ["En attente de validation du budget pub +5K"] },
  s1: { "Budget": ["Budget annuel estimé : 50-80K", "Déjà engagé avec un concurrent (contrat finit en juin)"], "Autorité (décideur)": ["CTO est le décideur final", "Le CMO a un droit de veto sur l'UX"], "Besoin identifié": ["Automatisation des rapports marketing", "Intégration avec leur CRM Salesforce"], "Timing": ["Décision attendue avant fin Q2", "Déploiement souhaité pour septembre"] },
  md1: { "Subjectif": ["Patient signale des douleurs thoraciques depuis 48h", "Essoufflement à l'effort, pas de fièvre"], "Objectif": ["PA 140/90, FC 88/min, SpO2 97%", "Auscultation : souffle systolique 2/6 au foyer aortique"], "Analyse": ["Suspicion de sténose aortique modérée", "Diagnostic différentiel : angor stable"], "Plan": ["ECG + Échocardiographie en urgence", "Bilan lipidique + troponine", "Revoir dans 48h avec résultats"] },
  e1: { "Concepts clés": ["Architecture microservices vs monolithique", "API Gateway comme point d'entrée unique", "Service Mesh pour la communication inter-services"], "Définitions": ["Circuit Breaker : pattern de résilience", "Saga : gestion de transactions distribuées"], "Exemples": ["Netflix : 700+ microservices", "Amazon : passage du monolithe en 2006"], "À retenir": ["Commencer petit, découper progressivement", "Monitoring et observabilité essentiels"] },
  i2: { "Profil candidat": ["Marc Dupont — 3 ans d'expérience React/TypeScript", "Formation : Master Informatique — Lyon"], "Compétences": ["React, Next.js, TypeScript — Maîtrise avancée", "Tests unitaires (Jest, Testing Library) — Bon niveau", "CI/CD, Docker — Notions"], "Points forts": ["Portfolio solide avec 3 projets open-source", "Très bonne communication, esprit d'équipe"], "Points faibles": ["Peu d'expérience en architecture large scale", "Pas d'expérience mobile (React Native)"], "Recommandation": ["Profil intéressant pour un poste mid-level", "À revoir pour évaluer la culture fit"] },
  l1: { "Contexte de l'affaire": ["Litige commercial entre SAS TechCo et SARL DataServ", "Rupture unilatérale de contrat de prestation"], "Arguments des parties": ["TechCo : non-respect des SLA, pertes de 120K€", "DataServ : force majeure (incident cloud provider)"], "Décisions du tribunal": ["Renvoi à l'audience du 15 mai pour expertises", "Nomination d'un expert technique"], "Prochaine audience": ["15 mai 2026 — Tribunal de Commerce de Paris"] },
};

// ─── Component Props ──────────────────────────────────────────────────────────

interface TranscriptionViewerProps {
  text: string;
  onTextChange: (text: string) => void;
  isRecording?: boolean;
  audioFile?: string;
}

// ═══════════════════════════════════════════════════════════════════════════════

export function TranscriptionViewer({ text, onTextChange, isRecording, audioFile }: TranscriptionViewerProps) {
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();
  const canView = hasPermission("speech-to-text", "view");
  const [activeView, setActiveView] = useState<"transcription" | "summary" | "templates">("transcription");
  const [isEditing, setIsEditing] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [segments, setSegments] = useState(mockSegments);
  const [chapters, setChapters] = useState(mockChapters);
  const [editingSegment, setEditingSegment] = useState<number | null>(null);
  const [editingChapter, setEditingChapter] = useState<number | null>(null);
  const [templateCategories, setTemplateCategories] = useState(initialTemplateCategories);
  const [activeTemplate, setActiveTemplate] = useState<ActiveTemplate | null>(null);
  const [summaryGenerating, setSummaryGenerating] = useState(false);
  // Speaker state
  const [speakers, setSpeakers] = useState<Speaker[]>(mockSpeakers);
  const [filterSpeaker, setFilterSpeaker] = useState<string | null>(null);
  const [showTimeline, setShowTimeline] = useState(false);
  const [editingSpeakerName, setEditingSpeakerName] = useState<string | null>(null);
  const [speakerNames, setSpeakerNames] = useState<Record<string, string>>({});
  const getSpeaker = useCallback((id?: string) => speakers.find(s => s.id === id), [speakers]);
  const getSpeakerName = useCallback((spk: Speaker) => speakerNames[spk.id] || spk.name, [speakerNames]);

  const addSpeaker = useCallback(() => {
    setSpeakers(prev => {
      const used = new Set(prev.map(s => s.color));
      const palette = SPEAKER_COLOR_POOL.find(c => !used.has(c.color)) || SPEAKER_COLOR_POOL[prev.length % SPEAKER_COLOR_POOL.length];
      const index = prev.length + 1;
      const defaultName = t("speech_to_text.new_speaker", { index });
      const initials = `S${index}`;
      const newSpeaker: Speaker = {
        id: `spk-${Date.now()}`,
        name: defaultName,
        initials,
        color: palette.color,
        bgClass: palette.bgClass,
        textClass: palette.textClass,
        bgLightClass: palette.bgLightClass,
      };
      return [...prev, newSpeaker];
    });
  }, [t]);

  const removeSpeaker = useCallback((id: string) => {
    setSpeakers(prev => prev.filter(s => s.id !== id));
    setFilterSpeaker(curr => (curr === id ? null : curr));
    setEditingSpeakerName(curr => (curr === id ? null : curr));
    setSpeakerNames(prev => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<{ catId: string; tplId: string; name: string; desc: string } | null>(null);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCatFromForm, setNewCatFromForm] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [createMethod, setCreateMethod] = useState<"scratch" | "import" | "duplicate" | "ai" | null>(null);
  // Create template form
  const [tplName, setTplName] = useState("");
  const [tplDesc, setTplDesc] = useState("");
  const [tplCategory, setTplCategory] = useState("meeting");
  const [tplPrompt, setTplPrompt] = useState("");
  const [tplSections, setTplSections] = useState("Points clés, Décisions, Actions à suivre");
  const [tplFormat, setTplFormat] = useState("bullets");
  const [tplLength, setTplLength] = useState("medium");
  const [tplTone, setTplTone] = useState("formal");
  const [tplVisibility, setTplVisibility] = useState("private");
  const [tplTags, setTplTags] = useState("");
  const [tplGlossary, setTplGlossary] = useState("");
  const [tplExtract, setTplExtract] = useState({ tasks: true, dates: true, names: true, numbers: true, decisions: true });
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState("00:00:00");
  const [activeSegment, setActiveSegment] = useState(0);
  const segmentRefs = useRef<(HTMLDivElement | null)[]>([]);

  const scrollToSegment = useCallback((index: number) => {
    setActiveSegment(index);
    setCurrentTime(mockSegments[index].timestamp);
    segmentRefs.current[index]?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  const handleCopy = () => { navigator.clipboard.writeText(text); toast.success(t("speech_to_text.copied")); };

  // ── AI action dialog state ──
  type AiDialogType = "translate" | "mindmap" | "connector" | "quiz" | "tasks" | null;
  const [aiDialog, setAiDialog] = useState<AiDialogType>(null);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [translateTarget, setTranslateTarget] = useState<string>("en");
  const [translateLoading, setTranslateLoading] = useState(false);
  const [translateResult, setTranslateResult] = useState<string | null>(null);
  const [extractedTasks, setExtractedTasks] = useState<{ id: string; title: string; assignee?: string; due?: string; priority: "high" | "medium" | "low"; selected: boolean }[]>([]);
  // ── Quiz state ──
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  // Reset quiz state each time the user opens the quiz dialog so retries start fresh.
  useEffect(() => {
    if (aiDialog === "quiz") {
      setQuizAnswers({});
      setQuizSubmitted(false);
    }
  }, [aiDialog]);
  // ── Mind Map state ──
  const [mmTitle, setMmTitle] = useState(DEFAULT_MINDMAP.title);
  const [mmBranches, setMmBranches] = useState<MindMapBranch[]>(() => cloneMindMap(DEFAULT_MINDMAP));
  // Reset to defaults each time the user opens the mind map dialog.
  useEffect(() => {
    if (aiDialog === "mindmap") {
      setMmTitle(DEFAULT_MINDMAP.title);
      setMmBranches(cloneMindMap(DEFAULT_MINDMAP));
    }
  }, [aiDialog]);
  const quizCorrectCount = QUIZ_QUESTIONS.reduce(
    (sum, q, i) => sum + (quizAnswers[i] === q.correct ? 1 : 0),
    0
  );
  const quizScorePct = Math.round((quizCorrectCount / QUIZ_QUESTIONS.length) * 100);
  const quizAllAnswered = Object.keys(quizAnswers).length === QUIZ_QUESTIONS.length;

  const slugify = (s: string) =>
    (s || "transcription")
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9-_]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .toLowerCase() || "transcription";

  const baseFileName = slugify(audioFile?.replace(/\.[^.]+$/, "") || "transcription");

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const buildPlainText = useCallback(() => {
    const header = `# ${audioFile || "Transcription"}\n${new Date().toLocaleString()}\n\n`;
    const body = segments.map(seg => {
      const spk = getSpeaker(seg.speakerId);
      const name = spk ? getSpeakerName(spk) : "Speaker";
      return `[${seg.timestamp}] ${name}: ${seg.text}`;
    }).join("\n\n");
    return header + body;
  }, [audioFile, segments, getSpeaker, getSpeakerName]);

  const tsToSrt = (ts: string) => {
    // "HH:MM:SS" -> "HH:MM:SS,000"
    const parts = ts.split(":");
    if (parts.length === 3) return `${parts[0]}:${parts[1]}:${parts[2]},000`;
    return "00:00:00,000";
  };

  const buildSrt = useCallback(() => {
    return segments.map((seg, i) => {
      const start = tsToSrt(seg.timestamp);
      const next = segments[i + 1];
      const end = next ? tsToSrt(next.timestamp) : tsToSrt("00:04:30");
      const spk = getSpeaker(seg.speakerId);
      const prefix = spk ? `[${getSpeakerName(spk)}] ` : "";
      return `${i + 1}\n${start} --> ${end}\n${prefix}${seg.text}`;
    }).join("\n\n") + "\n";
  }, [segments, getSpeaker, getSpeakerName]);

  const handleDownloadTxt = () => {
    const content = buildPlainText();
    triggerDownload(new Blob([content], { type: "text/plain;charset=utf-8" }), `${baseFileName}.txt`);
    toast.success(t("speech_to_text.txt_downloaded_toast"));
  };

  const handleDownloadSrt = () => {
    const content = buildSrt();
    triggerDownload(new Blob([content], { type: "application/x-subrip;charset=utf-8" }), `${baseFileName}.srt`);
    toast.success(t("speech_to_text.srt_subtitle_downloaded"));
  };

  const handleDownloadPdf = async () => {
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const margin = 48;
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const usableWidth = pageWidth - margin * 2;
      let y = margin;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text(audioFile || "Transcription", margin, y);
      y += 22;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(120);
      doc.text(new Date().toLocaleString(), margin, y);
      y += 18;
      doc.setTextColor(0);

      doc.setFontSize(11);
      segments.forEach((seg) => {
        const spk = getSpeaker(seg.speakerId);
        const name = spk ? getSpeakerName(spk) : "Speaker";
        const head = `[${seg.timestamp}] ${name}`;
        doc.setFont("helvetica", "bold");
        const headLines = doc.splitTextToSize(head, usableWidth);
        if (y + headLines.length * 14 > pageHeight - margin) { doc.addPage(); y = margin; }
        doc.text(headLines, margin, y);
        y += headLines.length * 14;
        doc.setFont("helvetica", "normal");
        const bodyLines = doc.splitTextToSize(seg.text, usableWidth);
        if (y + bodyLines.length * 14 > pageHeight - margin) { doc.addPage(); y = margin; }
        doc.text(bodyLines, margin, y);
        y += bodyLines.length * 14 + 8;
      });

      doc.save(`${baseFileName}.pdf`);
      toast.success(t("speech_to_text.pdf_downloaded"));
    } catch {
      toast.error("PDF export failed");
    }
  };

  const handleEmail = () => {
    setEmailDialogOpen(true);
  };

  const runTranslate = async () => {
    const sourceText = buildPlainText();
    if (!sourceText.trim()) return;
    setTranslateLoading(true);
    setTranslateResult(null);
    try {
      // Mirror the email module's approach: translate each line independently so
      // the original line breaks survive the LLM round-trip.
      const lines = sourceText.split("\n");
      const translatedLines = await Promise.all(
        lines.map(async (line) => {
          if (!line.trim()) return line;
          try {
            const res = await fetch("/api/brain/emails/ai/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json", accept: "application/json" },
              body: JSON.stringify({
                text: line,
                target_languages: [translateTarget],
                model_preference: "openai/gpt-oss-20b",
              }),
            });
            const json = await res.json();
            const data = json?.data;
            const translated =
              data?.translations?.[translateTarget] ??
              data?.translated_text ??
              data?.translation ??
              line;
            return typeof translated === "string" ? translated : line;
          } catch {
            return line;
          }
        })
      );
      setTranslateResult(translatedLines.join("\n"));
    } catch (err) {
      console.error("[transcription translate] error:", err);
      toast.error("Erreur lors de la traduction");
      setTranslateResult(sourceText);
    } finally {
      setTranslateLoading(false);
    }
  };

  const handleExtractTasks = () => {
    // Heuristic mock extraction from segments (pulls action-oriented lines)
    const cues = ["contacter", "préparer", "coordonner", "lancer", "augmenter", "recruter", "fixée", "tu peux", "tu t'occupes"];
    const tasks = segments
      .filter(s => cues.some(c => s.text.toLowerCase().includes(c)))
      .slice(0, 8)
      .map((s, i) => {
        const text = s.text.length > 90 ? s.text.slice(0, 87) + "..." : s.text;
        const spk = getSpeaker(s.speakerId);
        const priorities: ("high" | "medium" | "low")[] = ["high", "medium", "low"];
        return {
          id: `task-${i}`,
          title: text,
          assignee: spk ? getSpeakerName(spk) : undefined,
          due: ["Demain", "Cette semaine", "Vendredi", "Q2", "Fin avril"][i % 5],
          priority: priorities[i % 3],
          selected: true,
        };
      });
    setExtractedTasks(tasks);
    setAiDialog("tasks");
  };

  const views = [
    { id: "transcription" as const, label: t("speech_to_text.transcription_tab"), icon: FileTextIcon },
    { id: "summary" as const, label: t("speech_to_text.summary_tab"), icon: BookOpenIcon },
    { id: "templates" as const, label: t("speech_to_text.templates_tab"), icon: SparklesIcon },
  ];

  if (!canView) return null;

  return (
    <div className="space-y-4">
      {/* Audio Player Bar */}
      <Card className="border-border/50">
        <CardContent className="p-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsPlaying(!isPlaying)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 hover:bg-primary/20 transition-colors flex-shrink-0">
              {isPlaying ? <PauseIcon className="h-4 w-4 text-primary" /> : <PlayIcon className="h-4 w-4 text-primary ml-0.5" />}
            </button>
            <div className="flex-1">
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <motion.div animate={{ width: isPlaying ? "100%" : `${(activeSegment / mockSegments.length) * 100}%` }}
                  transition={isPlaying ? { duration: 30 } : { duration: 0.3 }}
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[10px] font-mono text-muted-foreground">{currentTime}</span>
                <span className="text-[10px] font-mono text-muted-foreground">00:04:20</span>
              </div>
            </div>
            {audioFile && <Badge variant="outline" className="text-[9px] flex-shrink-0">{audioFile}</Badge>}
          </div>
        </CardContent>
      </Card>

      {/* View tabs */}
      <div className="flex items-center gap-1 border-b pb-px">
        {views.map(v => (
          <button key={v.id} onClick={() => setActiveView(v.id)}
            className={`relative flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors ${activeView === v.id ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            <v.icon className="h-3.5 w-3.5" />{v.label}
            {activeView === v.id && <motion.div layoutId="tv-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-primary rounded-full" />}
          </button>
        ))}
        {/* Feedback */}
        {activeView === "summary" && (
          <div className="flex items-center gap-1 ml-auto">
            <button onClick={() => { setFeedback(feedback === "up" ? null : "up"); if (feedback !== "up") toast.success(t("speech_to_text.feedback_thanks")); }}
              className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors ${feedback === "up" ? "bg-emerald-500/10 text-emerald-500" : "text-muted-foreground/30 hover:text-muted-foreground"}`}>
              <ThumbsUpIcon className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => { setFeedback(feedback === "down" ? null : "down"); if (feedback !== "down") toast.info(t("speech_to_text.feedback_improve")); }}
              className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors ${feedback === "down" ? "bg-red-500/10 text-red-500" : "text-muted-foreground/30 hover:text-muted-foreground"}`}>
              <ThumbsDownIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeView} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.15 }}>

          {/* ══ TRANSCRIPTION VIEW ══════════════════════════════════════ */}
          {activeView === "transcription" && (
            <div className="space-y-3">

              {/* ── Speaker Bar ── */}
              <Card className="border-border/50">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-medium text-muted-foreground mr-1">👥 {t("speech_to_text.speakers_count", { count: speakers.length })}</span>
                    {/* All filter */}
                    <button onClick={() => setFilterSpeaker(null)}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all ${!filterSpeaker ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}>
                      {t("speech_to_text.all_speakers")}
                    </button>
                    {/* Per-speaker pills */}
                    {speakers.map(spk => {
                      const segCount = segments.filter(s => s.speakerId === spk.id).length;
                      const analytics = mockSpeakerAnalytics[spk.id];
                      const mins = Math.floor((analytics?.duration || 0) / 60);
                      const secs = (analytics?.duration || 0) % 60;
                      return (
                        <motion.div key={spk.id} layout whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                          className={`group flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all cursor-pointer ${filterSpeaker === spk.id
                            ? `${spk.bgLightClass} border-current ${spk.textClass} shadow-sm`
                            : "border-border/50 text-muted-foreground hover:border-border"}`}
                          onClick={() => setFilterSpeaker(filterSpeaker === spk.id ? null : spk.id)}>
                          <div className={`h-5 w-5 rounded-full ${spk.bgClass} flex items-center justify-center text-[8px] font-bold text-white flex-shrink-0`}>{spk.initials}</div>
                          <span>{editingSpeakerName === spk.id ? (
                            <input type="text" value={speakerNames[spk.id] || spk.name} autoFocus
                              onClick={e => e.stopPropagation()}
                              onChange={e => setSpeakerNames(prev => ({ ...prev, [spk.id]: e.target.value }))}
                              onBlur={() => setEditingSpeakerName(null)}
                              onKeyDown={e => { if (e.key === "Enter") setEditingSpeakerName(null); }}
                              className="bg-transparent outline-none border-b border-current w-20 text-[11px]" />
                          ) : (
                            <span onDoubleClick={e => { e.stopPropagation(); setEditingSpeakerName(spk.id); }}>{getSpeakerName(spk)}</span>
                          )}</span>
                          <span className="text-muted-foreground/60 text-[9px]">{segCount} · {mins}:{String(secs).padStart(2, "0")}</span>
                          <button onClick={e => { e.stopPropagation(); removeSpeaker(spk.id); }}
                            title={t("speech_to_text.remove_speaker")}
                            className="ml-0.5 h-4 w-4 rounded-full flex items-center justify-center text-muted-foreground/40 opacity-0 group-hover:opacity-100 hover:text-red-500 hover:bg-red-500/10 transition-all">
                            <XIcon className="h-2.5 w-2.5" />
                          </button>
                        </motion.div>
                      );
                    })}
                    {/* Add speaker */}
                    <motion.button layout whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                      onClick={addSpeaker}
                      title={t("speech_to_text.add_speaker")}
                      className="flex items-center gap-1 rounded-full border border-dashed border-border/60 px-3 py-1.5 text-[11px] font-medium text-muted-foreground hover:border-primary/40 hover:text-primary transition-all">
                      <PlusIcon className="h-3 w-3" /> {t("speech_to_text.add_speaker")}
                    </motion.button>
                    {/* Timeline toggle */}
                    <button onClick={() => setShowTimeline(!showTimeline)}
                      className={`ml-auto flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-medium transition-all ${showTimeline ? "bg-primary/10 border-primary/30 text-primary" : "border-border/50 text-muted-foreground hover:text-foreground"}`}>
                      <EyeIcon className="h-3 w-3" /> {t("speech_to_text.timeline")}
                    </button>
                  </div>

                  {/* ── Timeline Visualization ── */}
                  <AnimatePresence>
                    {showTimeline && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                        className="mt-3 pt-3 border-t">
                        <div className="flex items-center gap-0.5 rounded-lg overflow-hidden h-6">
                          {segments.map((seg, i) => {
                            const spk = getSpeaker(seg.speakerId);
                            const widthPct = 100 / segments.length;
                            return (
                              <motion.button key={i} onClick={() => scrollToSegment(i)}
                                whileHover={{ scaleY: 1.3 }}
                                className={`h-full rounded-sm transition-all cursor-pointer ${spk?.bgClass || "bg-muted"} ${filterSpeaker && seg.speakerId !== filterSpeaker ? "opacity-20" : "opacity-80 hover:opacity-100"} ${activeSegment === i ? "ring-2 ring-foreground ring-offset-1" : ""}`}
                                style={{ width: `${widthPct}%` }}
                                title={`${spk ? getSpeakerName(spk) : "?"} — ${seg.timestamp}`} />
                            );
                          })}
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[9px] text-muted-foreground font-mono">00:00:00</span>
                          <div className="flex items-center gap-3">
                            {speakers.map(spk => (
                              <span key={spk.id} className="flex items-center gap-1 text-[9px] text-muted-foreground">
                                <span className={`h-2 w-2 rounded-full ${spk.bgClass}`} /> {getSpeakerName(spk)}
                              </span>
                            ))}
                          </div>
                          <span className="text-[9px] text-muted-foreground font-mono">00:04:20</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>

              {/* ── Segments with Speaker Avatars ── */}
              <Card className="border-border/50">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                      {t("speech_to_text.transcription_tab")}
                      {filterSpeaker && (() => { const spk = getSpeaker(filterSpeaker); return spk ? (
                        <Badge className={`${spk.bgLightClass} ${spk.textClass} text-[9px] gap-1`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${spk.bgClass}`} /> {getSpeakerName(spk)}
                        </Badge>
                      ) : null; })()}
                    </h3>
                    <Button variant={isEditing ? "default" : "outline"} size="sm" className="gap-1.5 text-xs h-7" onClick={() => setIsEditing(!isEditing)}>
                      {isEditing ? <><EyeIcon className="h-3 w-3" /> {t("speech_to_text.reading")}</> : <><PencilIcon className="h-3 w-3" /> {t("speech_to_text.edit")}</>}
                    </Button>
                  </div>

                  {isEditing ? (
                    <Textarea value={text} onChange={e => onTextChange(e.target.value)} className="min-h-[300px] text-sm leading-relaxed bg-muted/30 resize-y" />
                  ) : (
                    <div className="space-y-1 max-h-[500px] overflow-y-auto pr-2">
                      {segments.filter(seg => !filterSpeaker || seg.speakerId === filterSpeaker).map((seg, i) => {
                        const realIndex = segments.indexOf(seg);
                        const spk = getSpeaker(seg.speakerId);
                        const prevSeg = realIndex > 0 ? segments[realIndex - 1] : null;
                        const showSpeakerLabel = !prevSeg || prevSeg.speakerId !== seg.speakerId || filterSpeaker;
                        return (
                          <div key={realIndex} ref={el => { segmentRefs.current[realIndex] = el; }}
                            className={`group rounded-lg p-3 transition-all ${activeSegment === realIndex ? "bg-primary/5 border-l-2 border-primary" : "hover:bg-muted/30"} ${seg.isHighlight ? "bg-amber-500/5" : ""}`}>
                            <div className="flex items-start gap-2.5">
                              {/* Speaker avatar */}
                              {spk && (
                                <div className={`flex h-7 w-7 items-center justify-center rounded-full ${spk.bgClass} text-[9px] font-bold text-white flex-shrink-0 mt-0.5`}>
                                  {spk.initials}
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                {/* Speaker label + timestamp */}
                                <div className="flex items-center gap-2 mb-1">
                                  {showSpeakerLabel && spk && (
                                    <span className={`text-[11px] font-semibold ${spk.textClass}`}>{getSpeakerName(spk)}</span>
                                  )}
                                  <span className="text-[10px] font-mono text-primary/60 underline decoration-dotted cursor-pointer" onClick={() => scrollToSegment(realIndex)}>{seg.timestamp}</span>
                                  {seg.isHighlight && <StarIcon className="h-3 w-3 text-amber-400 fill-amber-400" />}
                                  <button onClick={() => setEditingSegment(editingSegment === realIndex ? null : realIndex)}
                                    className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                                    <PencilIcon className="h-3 w-3 text-muted-foreground hover:text-primary" />
                                  </button>
                                </div>
                                {/* Text */}
                                {editingSegment === realIndex ? (
                                  <Textarea value={seg.text}
                                    onChange={e => setSegments(prev => prev.map((s, idx) => idx === realIndex ? { ...s, text: e.target.value } : s))}
                                    onBlur={() => setEditingSegment(null)} autoFocus
                                    className="text-sm leading-relaxed bg-transparent border-primary/20 min-h-[60px] resize-y" />
                                ) : (
                                  <p className="text-sm leading-relaxed text-foreground/80 cursor-text" onClick={() => setEditingSegment(realIndex)}>{seg.text}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="text-[10px] text-muted-foreground mt-3">
                    {t("speech_to_text.words_count_label", { count: text.split(" ").filter(Boolean).length })} · {t("speech_to_text.segments_count", { count: segments.length })} · {t("speech_to_text.speakers_count", { count: speakers.length })}
                    {filterSpeaker && <span> · {t("speech_to_text.filtered_by")} <span className={getSpeaker(filterSpeaker)?.textClass}>{getSpeakerName(getSpeaker(filterSpeaker)!)}</span></span>}
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ══ SUMMARY VIEW (Template-driven) ════════════════════════ */}
          {activeView === "summary" && (
            <div className="space-y-4">

              {/* Active template header */}
              {activeTemplate ? (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className={`border-2 overflow-hidden ${activeTemplate.category.color.replace("text-", "border-")}/20`}>
                    <div className={`${activeTemplate.category.bg} px-5 py-3 flex items-center justify-between`}>
                      <div className="flex items-center gap-3">
                        <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-background shadow-sm`}>
                          <activeTemplate.category.icon className={`h-4 w-4 ${activeTemplate.category.color}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold">{activeTemplate.template.name}</h3>
                            <Badge variant="outline" className="text-[9px] h-4">{activeTemplate.category.name}</Badge>
                          </div>
                          <p className="text-[10px] text-muted-foreground">{activeTemplate.template.desc}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="text-[10px] h-7 gap-1" onClick={() => { setActiveView("templates"); }}>
                          <SparklesIcon className="h-3 w-3" /> {t("speech_to_text.change_template")}
                        </Button>
                        <Button variant="ghost" size="sm" className="text-[10px] h-7 gap-1 text-red-500 hover:text-red-600 hover:bg-red-500/10" onClick={() => { setActiveTemplate(null); toast.success(t("speech_to_text.template_removed")); }}>
                          <XIcon className="h-3 w-3" /> {t("speech_to_text.remove_template")}
                        </Button>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ) : (
                /* No template selected — prompt to choose */
                <Card className="border-2 border-dashed border-violet-500/30">
                  <CardContent className="p-8 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10">
                        <SparklesIcon className="h-7 w-7 text-violet-500" />
                      </div>
                      <div>
                        <h3 className="font-semibold mb-1">{t("speech_to_text.choose_summary_template")}</h3>
                        <p className="text-xs text-muted-foreground max-w-md mx-auto">{t("speech_to_text.choose_summary_template_desc")}</p>
                      </div>
                      <Button className="gap-1.5 mt-1" onClick={() => setActiveView("templates")}>
                        <SparklesIcon className="h-4 w-4" /> {t("speech_to_text.apply_template")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Loading state */}
              <AnimatePresence>
                {summaryGenerating && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <Card className="border-border/50">
                      <CardContent className="p-8 text-center">
                        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-500/10 mx-auto mb-3">
                          <SparklesIcon className="h-5 w-5 text-violet-500" />
                        </motion.div>
                        <p className="text-sm font-medium text-muted-foreground">{t("speech_to_text.ai_generating_summary")} <span className="text-foreground font-semibold">{activeTemplate?.template.name}</span>...</p>
                        <motion.div className="h-1 w-40 mx-auto mt-3 rounded-full bg-muted overflow-hidden">
                          <motion.div initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 1.5 }}
                            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
                        </motion.div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Chapter Table of Contents (always shown) */}
              {!summaryGenerating && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="border-border/50">
                    <CardContent className="p-5">
                      <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                        <BookOpenIcon className="h-4 w-4 text-violet-500" /> {t("speech_to_text.chapters")}
                      </h3>
                      <div className="space-y-1">
                        {chapters.map((ch, i) => (
                          <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                            className={`flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-left transition-all hover:bg-muted/50 group ${activeSegment === i ? "bg-primary/5" : ""}`}>
                            <span className="text-[11px] font-mono text-primary/70 underline decoration-dotted w-14 flex-shrink-0 cursor-pointer" onClick={() => scrollToSegment(i)}>{ch.timestamp}</span>
                            {editingChapter === i ? (
                              <input type="text" value={ch.title} autoFocus
                                onChange={e => setChapters(prev => prev.map((c, idx) => idx === i ? { ...c, title: e.target.value } : c))}
                                onBlur={() => setEditingChapter(null)}
                                onKeyDown={e => { if (e.key === "Enter") setEditingChapter(null); }}
                                className="text-sm flex-1 bg-transparent outline-none border-b border-primary/30 py-0.5" />
                            ) : (
                              <span className="text-sm flex-1 cursor-text" onClick={() => setEditingChapter(i)}>{ch.title}</span>
                            )}
                            <button onClick={() => setEditingChapter(editingChapter === i ? null : i)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity">
                              <PencilIcon className="h-3 w-3 text-muted-foreground hover:text-primary" />
                            </button>
                            <ChevronRightIcon className="h-3 w-3 text-muted-foreground/20 group-hover:text-muted-foreground/50 transition-colors cursor-pointer" onClick={() => scrollToSegment(i)} />
                          </motion.div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {/* Template-driven sections */}
              {!summaryGenerating && activeTemplate && (() => {
                const summaryData = templateSummaries[activeTemplate.template.id];
                const sections = activeTemplate.template.sections || [];
                const sectionStyles = [
                  { bar: "from-violet-500 to-violet-400", numBg: "bg-violet-500/10", numText: "text-violet-500", dot: "bg-violet-500" },
                  { bar: "from-blue-500 to-blue-400", numBg: "bg-blue-500/10", numText: "text-blue-500", dot: "bg-blue-500" },
                  { bar: "from-emerald-500 to-emerald-400", numBg: "bg-emerald-500/10", numText: "text-emerald-500", dot: "bg-emerald-500" },
                  { bar: "from-amber-500 to-amber-400", numBg: "bg-amber-500/10", numText: "text-amber-500", dot: "bg-amber-500" },
                  { bar: "from-pink-500 to-pink-400", numBg: "bg-pink-500/10", numText: "text-pink-500", dot: "bg-pink-500" },
                  { bar: "from-cyan-500 to-cyan-400", numBg: "bg-cyan-500/10", numText: "text-cyan-500", dot: "bg-cyan-500" },
                  { bar: "from-indigo-500 to-indigo-400", numBg: "bg-indigo-500/10", numText: "text-indigo-500", dot: "bg-indigo-500" },
                  { bar: "from-rose-500 to-rose-400", numBg: "bg-rose-500/10", numText: "text-rose-500", dot: "bg-rose-500" },
                ];
                return (
                  <div className="space-y-3">
                    {sections.map((section, si) => {
                      const style = sectionStyles[si % sectionStyles.length];
                      const items = summaryData?.[section] || [t("speech_to_text.no_data_section")];
                      return (
                        <motion.div key={section} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: si * 0.08 }}>
                          <Card className="border-border/50 overflow-hidden">
                            <div className={`h-1 bg-gradient-to-r ${style.bar}`} />
                            <CardContent className="p-5">
                              <div className="flex items-center gap-2 mb-3">
                                <div className={`flex h-6 w-6 items-center justify-center rounded-lg ${style.numBg}`}>
                                  <span className={`text-[10px] font-bold ${style.numText}`}>{si + 1}</span>
                                </div>
                                <h4 className="text-sm font-semibold">{section}</h4>
                                <span className="ml-auto text-[9px] text-muted-foreground">{t("speech_to_text.items_count", { count: items.length })}</span>
                              </div>
                              <div className="space-y-2">
                                {items.map((item, ii) => (
                                  <motion.div key={ii} initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: si * 0.08 + ii * 0.04 }}
                                    className="flex items-start gap-2.5 group">
                                    <div className={`h-1.5 w-1.5 rounded-full ${style.dot} mt-2 flex-shrink-0`} />
                                    <p className="text-sm text-foreground/80 leading-relaxed">{item}</p>
                                  </motion.div>
                                ))}
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Fallback if no template — show generic summary */}
              {!summaryGenerating && !activeTemplate && (
                <Card className="border-border/50">
                  <CardContent className="p-5">
                    <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <SparklesIcon className="h-4 w-4 text-violet-500" /> {t("speech_to_text.key_points")}
                    </h3>
                    <div className="space-y-2">
                      {[
                        "Budget marketing Q1 : 15K dépensés (+20%), ROI de 3.2x",
                        "Campagne email : taux d'ouverture 34%, conversion 8.5%",
                        "Instagram : 12K nouveaux followers, 45% du trafic total",
                        "Décision : augmenter le budget pub de 5K pour le Q2 + lancer TikTok",
                        "Recrutement : 2 développeurs front-end + 1 UX designer",
                        "Lancement V2 prévu fin avril — planning respecté",
                        "Prochaine réunion : vendredi 10h",
                      ].map((point, i) => (
                        <motion.div key={i} initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                          className="flex items-start gap-2">
                          <div className="h-1.5 w-1.5 rounded-full bg-violet-500 mt-2 flex-shrink-0" />
                          <p className="text-sm text-foreground/80">{point}</p>
                        </motion.div>
                      ))}
                    </div>
                    <div className="mt-4 pt-4 border-t">
                      <Button variant="outline" size="sm" className="gap-1.5 text-xs w-full" onClick={() => setActiveView("templates")}>
                        <SparklesIcon className="h-3 w-3 text-violet-500" /> {t("speech_to_text.apply_template_adapted")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* ── Speaker Summary Section ── */}
              {!summaryGenerating && speakers.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                  <Card className="border-border/50 overflow-hidden">
                    <div className="h-1 bg-gradient-to-r from-violet-500 via-blue-500 to-emerald-500" />
                    <CardContent className="p-5">
                      <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                        <UsersIcon className="h-4 w-4 text-violet-500" /> {t("speech_to_text.summary_by_speaker")}
                        <Badge variant="outline" className="text-[9px] ml-1">{t("speech_to_text.participants_count", { count: speakers.length })}</Badge>
                      </h3>

                      <div className="space-y-3">
                        {speakers.map((spk, si) => {
                          const analytics = mockSpeakerAnalytics[spk.id];
                          const totalDuration = Object.values(mockSpeakerAnalytics).reduce((a, b) => a + b.duration, 0);
                          const pct = Math.round(((analytics?.duration || 0) / totalDuration) * 100);
                          const summaryBySpk: Record<string, string[]> = {
                            "spk-1": ["A ouvert et clôturé la réunion", "Présenté les résultats budget Q1 (15K, ROI 3.2x)", "Proposé l'augmentation du budget pub +5K", "A délégué le contact agence à Karim"],
                            "spk-2": ["A demandé les résultats campagne email", "Responsable du recrutement (2 devs + 1 UX)", "A confirmé le lancement V2 fin avril"],
                            "spk-3": ["A demandé la coordination PR pour le lancement", "Souhaite préparer la communication"],
                          };
                          return (
                            <motion.div key={spk.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: si * 0.1 }}
                              className="rounded-xl border border-border/50 overflow-hidden">
                              {/* Speaker header */}
                              <div className={`flex items-center gap-3 p-3 ${spk.bgLightClass}`}>
                                <div className={`h-9 w-9 rounded-full ${spk.bgClass} flex items-center justify-center text-xs font-bold text-white`}>{spk.initials}</div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-semibold">{getSpeakerName(spk)}</span>
                                    <Badge className={`${spk.bgLightClass} ${spk.textClass} text-[9px] h-4`}>{t("speech_to_text.percent_time", { percent: pct })}</Badge>
                                    <Badge variant="outline" className={`text-[9px] h-4 ${analytics?.sentiment === "positive" ? "text-emerald-500" : analytics?.sentiment === "negative" ? "text-red-500" : "text-muted-foreground"}`}>
                                      {analytics?.sentiment === "positive" ? `😊 ${t("speech_to_text.positive")}` : analytics?.sentiment === "negative" ? `😟 ${t("speech_to_text.negative")}` : `😐 ${t("speech_to_text.neutral")}`}
                                    </Badge>
                                  </div>
                                  <p className="text-[10px] text-muted-foreground">{t("speech_to_text.words_count", { count: analytics?.words || 0 })} · {t("speech_to_text.interventions_count", { count: analytics?.interventions || 0 })}</p>
                                </div>
                              </div>
                              {/* Speaker content */}
                              <div className="p-3 space-y-2">
                                {(summaryBySpk[spk.id] || []).map((point, pi) => (
                                  <div key={pi} className="flex items-start gap-2">
                                    <div className={`h-1.5 w-1.5 rounded-full ${spk.bgClass} mt-1.5 flex-shrink-0`} />
                                    <p className="text-xs text-foreground/80">{point}</p>
                                  </div>
                                ))}
                                {analytics?.keywords && (
                                  <div className="flex flex-wrap gap-1 pt-1">
                                    {analytics.keywords.map(kw => (
                                      <span key={kw} className={`rounded-full ${spk.bgLightClass} ${spk.textClass} px-2 py-0.5 text-[9px] font-medium`}>{kw}</span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

            </div>
          )}

          {/* ══ TEMPLATES MARKETPLACE ═══════════════════════════════════ */}
          {activeView === "templates" && (
            <div className="space-y-4">
              {/* Top bar: Create button */}
              <div className="flex items-center justify-between">
                {selectedCategory ? (() => {
                  const cat = templateCategories.find(c => c.id === selectedCategory);
                  return (
                    <button onClick={() => setSelectedCategory(null)} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors">
                      <ChevronRightIcon className="h-3 w-3 rotate-180" />
                      <span className="text-muted-foreground/50">Templates</span>
                      <ChevronRightIcon className="h-3 w-3 text-muted-foreground/30" />
                      {cat && <span className={`flex items-center gap-1 font-semibold ${cat.color}`}><cat.icon className="h-3.5 w-3.5" />{cat.name}</span>}
                    </button>
                  );
                })() : <span />}
                <Button size="sm" className="gap-1.5 text-xs" onClick={() => setShowCreateTemplate(true)}>
                  <PlusIcon className="h-3.5 w-3.5" /> {t("speech_to_text.create_template")}
                </Button>
              </div>

              {!selectedCategory ? (
                /* Category Grid */
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {templateCategories.map((cat, i) => (
                    <motion.button key={cat.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                      onClick={() => setSelectedCategory(cat.id)}
                      className="group flex flex-col items-center gap-2 rounded-2xl border border-border/50 bg-background p-5 text-center hover:shadow-md hover:border-primary/20 hover:-translate-y-0.5 transition-all">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${cat.bg} group-hover:scale-110 transition-transform`}>
                        <cat.icon className={`h-6 w-6 ${cat.color}`} />
                      </div>
                      <h4 className="text-sm font-semibold">{cat.name}</h4>
                      <p className="text-[10px] text-muted-foreground">{cat.templates.length} {t("speech_to_text.templates_tab").toLowerCase()}</p>
                    </motion.button>
                  ))}
                  {/* Add category button */}
                  <motion.button initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: templateCategories.length * 0.05 }}
                    onClick={() => setShowNewCategory(true)}
                    className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-border/50 p-5 text-center hover:border-primary/30 hover:bg-muted/30 transition-all">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted/50">
                      <PlusIcon className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <h4 className="text-sm font-medium text-muted-foreground">{t("speech_to_text.add_category")}</h4>
                  </motion.button>
                </div>
              ) : (
                /* Templates List */
                <div className="grid grid-cols-2 gap-3">
                  {templateCategories.find(c => c.id === selectedCategory)?.templates.map((tpl, i) => {
                    const cat = templateCategories.find(c => c.id === selectedCategory)!;
                    return (
                      <motion.div key={tpl.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                        <Card className={`border-border/50 group hover:shadow-md hover:-translate-y-0.5 transition-all h-full ${activeTemplate?.template.id === tpl.id ? "ring-2 ring-primary border-primary/30" : ""}`}>
                          <CardContent className="p-4 flex flex-col h-full">
                            {/* Header with actions */}
                            <div className="flex items-start justify-between mb-3">
                              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${cat.bg} cursor-pointer`}
                                onClick={() => {
                                  const catInfo = { id: cat.id, name: cat.name, icon: cat.icon, color: cat.color, bg: cat.bg };
                                  setActiveTemplate({ template: tpl, category: catInfo });
                                  setSummaryGenerating(true);
                                  setActiveView("summary");
                                  setSelectedCategory(null);
                                  toast.success(t("speech_to_text.template_applied", { name: tpl.name }));
                                  setTimeout(() => setSummaryGenerating(false), 1500);
                                }}>
                                <cat.icon className={`h-4 w-4 ${cat.color}`} />
                              </div>
                              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={e => { e.stopPropagation(); setEditingTemplate({ catId: cat.id, tplId: tpl.id, name: tpl.name, desc: tpl.desc }); }}
                                  className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                                  title={t("speech_to_text.edit")}>
                                  <PencilIcon className="h-3 w-3" />
                                </button>
                                <button onClick={e => {
                                  e.stopPropagation();
                                  setTemplateCategories(prev => prev.map(c => c.id === cat.id ? { ...c, templates: c.templates.filter(t => t.id !== tpl.id) } : c));
                                  toast.success(t("speech_to_text.template_deleted", { name: tpl.name }));
                                }}
                                  className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-all"
                                  title={t("speech_to_text.template_delete_title")}>
                                  <XIcon className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                            {/* Content — clickable to apply */}
                            <div className="flex-1 cursor-pointer" onClick={() => {
                              const catInfo = { id: cat.id, name: cat.name, icon: cat.icon, color: cat.color, bg: cat.bg };
                              setActiveTemplate({ template: tpl, category: catInfo });
                              setSummaryGenerating(true);
                              setActiveView("summary");
                              setSelectedCategory(null);
                              toast.success(t("speech_to_text.template_applied", { name: tpl.name }));
                              setTimeout(() => setSummaryGenerating(false), 1500);
                            }}>
                              <h4 className="text-sm font-semibold mb-1">{tpl.name}</h4>
                              <p className="text-[10px] text-muted-foreground flex-1">{tpl.desc}</p>
                            </div>
                            <div className="flex items-center justify-between mt-3 pt-2 border-t">
                              <span className="text-[9px] text-muted-foreground">{tpl.uses} {t("speech_to_text.uses_label")}</span>
                              <span className="text-[9px] text-muted-foreground">{tpl.author}</span>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ══ EDIT TEMPLATE MODAL ═════════════════════════════════ */}
          <AnimatePresence>
            {editingTemplate && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={() => setEditingTemplate(null)}>
                <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }}
                  onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl border bg-background shadow-2xl overflow-hidden">
                  <div className="bg-gradient-to-r from-violet-500/10 to-pink-500/10 border-b px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/20">
                        <PencilIcon className="h-4 w-4 text-violet-500" />
                      </div>
                      <h2 className="font-semibold text-sm">{t("speech_to_text.edit_template")}</h2>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setEditingTemplate(null)}><XIcon className="h-4 w-4" /></Button>
                  </div>
                  <div className="p-6 space-y-4">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">{t("speech_to_text.template_name")} <span className="text-red-500">*</span></label>
                      <Input value={editingTemplate.name}
                        onChange={e => setEditingTemplate(prev => prev ? { ...prev, name: e.target.value } : null)}
                        className="mt-1.5" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">{t("speech_to_text.template_description")}</label>
                      <Textarea value={editingTemplate.desc}
                        onChange={e => setEditingTemplate(prev => prev ? { ...prev, desc: e.target.value } : null)}
                        className="mt-1.5 resize-none" rows={3} />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t("speech_to_text.template_category")}</label>
                      <div className="flex flex-wrap gap-1.5">
                        {templateCategories.map(cat => (
                          <button key={cat.id} onClick={() => setEditingTemplate(prev => prev ? { ...prev, catId: cat.id } : null)}
                            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium transition-all ${editingTemplate.catId === cat.id ? `${cat.bg} ${cat.color} border-current` : "border-border/50 text-muted-foreground"}`}>
                            <cat.icon className="h-3 w-3" /> {cat.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 border-t px-6 py-4">
                    <Button variant="outline" onClick={() => setEditingTemplate(null)}>{t("speech_to_text.cancel")}</Button>
                    <Button disabled={!editingTemplate.name.trim()} onClick={() => {
                      const { catId, tplId, name, desc } = editingTemplate;
                      // Find original category of the template
                      const origCatId = templateCategories.find(c => c.templates.some(t => t.id === tplId))?.id;

                      if (origCatId === catId) {
                        // Same category — just update name/desc
                        setTemplateCategories(prev => prev.map(c => c.id === catId
                          ? { ...c, templates: c.templates.map(t => t.id === tplId ? { ...t, name: name.trim(), desc: desc.trim() } : t) }
                          : c
                        ));
                      } else {
                        // Category changed — move template
                        const tpl = templateCategories.flatMap(c => c.templates).find(t => t.id === tplId);
                        if (tpl && origCatId) {
                          setTemplateCategories(prev => prev.map(c => {
                            if (c.id === origCatId) return { ...c, templates: c.templates.filter(t => t.id !== tplId) };
                            if (c.id === catId) return { ...c, templates: [{ ...tpl, name: name.trim(), desc: desc.trim() }, ...c.templates] };
                            return c;
                          }));
                        }
                      }
                      toast.success(t("speech_to_text.template_updated", { name }));
                      setEditingTemplate(null);
                    }} className="gap-1.5 bg-gradient-to-r from-violet-500 to-purple-600 border-0">
                      <CheckIcon className="h-4 w-4" /> {t("speech_to_text.save")}
                    </Button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ══ CREATE CATEGORY MODAL ══════════════════════════════════ */}
          <AnimatePresence>
            {showNewCategory && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={() => { setShowNewCategory(false); setNewCatFromForm(false); }}>
                <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                  onClick={e => e.stopPropagation()} className="w-full max-w-sm rounded-2xl border bg-background shadow-2xl">
                  <div className="flex items-center justify-between border-b px-6 py-4">
                    <h2 className="font-semibold text-sm">{t("speech_to_text.new_category")}</h2>
                    <Button variant="ghost" size="icon" onClick={() => setShowNewCategory(false)}><XIcon className="h-4 w-4" /></Button>
                  </div>
                  <div className="p-6 space-y-4">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">{t("speech_to_text.category_name")} *</label>
                      <Input value={newCatName} onChange={e => setNewCatName(e.target.value)} placeholder={t("speech_to_text.category_name_placeholder")} className="mt-1" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">{t("speech_to_text.template_description")}</label>
                      <Textarea value={newCatDesc} onChange={e => setNewCatDesc(e.target.value)}
                        placeholder={t("speech_to_text.category_desc_placeholder")} className="mt-1" rows={2} />
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 border-t px-6 py-4">
                    <Button variant="outline" onClick={() => { setShowNewCategory(false); setNewCatFromForm(false); }}>{t("speech_to_text.cancel")}</Button>
                    <Button onClick={() => {
                      if (!newCatName.trim()) { toast.error(t("speech_to_text.name_required")); return; }
                      const icons = [UsersIcon, TrendingUpIcon, StethoscopeIcon, GraduationCapIcon, MessageSquareIcon, ScaleIcon, StarIcon, SparklesIcon];
                      const colors = ["text-cyan-500", "text-rose-500", "text-lime-500", "text-orange-500", "text-sky-500", "text-fuchsia-500"];
                      const bgs = ["bg-cyan-500/10", "bg-rose-500/10", "bg-lime-500/10", "bg-orange-500/10", "bg-sky-500/10", "bg-fuchsia-500/10"];
                      const idx = templateCategories.length % icons.length;
                      const newCat: TemplateCategory = {
                        id: `cat-${Date.now()}`,
                        name: newCatName.trim(),
                        icon: icons[idx],
                        color: colors[idx % colors.length],
                        bg: bgs[idx % bgs.length],
                        templates: [],
                      };
                      setTemplateCategories(prev => [...prev, newCat]);
                      toast.success(t("speech_to_text.category_created", { name: newCatName }));
                      setNewCatName("");
                      setNewCatDesc("");
                      setShowNewCategory(false);
                      if (newCatFromForm) {
                        setTplCategory(newCat.id);
                        setNewCatFromForm(false);
                      } else {
                        setSelectedCategory(null);
                      }
                    }} className="gap-1"><CheckIcon className="h-4 w-4" /> {t("speech_to_text.create_btn")}</Button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ══ CREATE TEMPLATE MODAL ══════════════════════════════════ */}
          <AnimatePresence>
            {showCreateTemplate && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => { setShowCreateTemplate(false); setCreateMethod(null); }}>
                <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                  onClick={e => e.stopPropagation()} className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border bg-background shadow-2xl">

                  {/* Header */}
                  <div className="flex items-center justify-between border-b px-6 py-4">
                    <div>
                      <h2 className="font-semibold">{t("speech_to_text.create_template")}</h2>
                      <p className="text-xs text-muted-foreground">{!createMethod ? t("speech_to_text.choose_creation_method") : t("speech_to_text.configure_template")}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => { setShowCreateTemplate(false); setCreateMethod(null); }}><XIcon className="h-4 w-4" /></Button>
                  </div>

                  {/* Step 1: Choose method */}
                  {!createMethod && (
                    <div className="p-6">
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { id: "scratch" as const, icon: TypeIcon, title: t("speech_to_text.from_scratch"), desc: t("speech_to_text.from_scratch_desc"), color: "text-blue-500", bg: "bg-blue-500/10" },
                          { id: "import" as const, icon: UploadCloudIcon, title: t("speech_to_text.import_doc"), desc: t("speech_to_text.import_doc_desc"), color: "text-emerald-500", bg: "bg-emerald-500/10" },
                          { id: "duplicate" as const, icon: CopyPlusIcon, title: t("speech_to_text.duplicate_existing"), desc: t("speech_to_text.duplicate_existing_desc"), color: "text-violet-500", bg: "bg-violet-500/10" },
                          { id: "ai" as const, icon: BrainCircuitIcon, title: t("speech_to_text.generate_ai"), desc: t("speech_to_text.generate_ai_desc"), color: "text-amber-500", bg: "bg-amber-500/10" },
                        ].map(m => (
                          <motion.button key={m.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                            onClick={() => {
                              setCreateMethod(m.id);
                              if (m.id === "ai") {
                                setTplPrompt("");
                                setTplName("");
                              }
                            }}
                            className="flex flex-col items-center gap-3 rounded-2xl border border-border/50 p-6 text-center hover:shadow-md hover:border-primary/20 transition-all">
                            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${m.bg}`}>
                              <m.icon className={`h-6 w-6 ${m.color}`} />
                            </div>
                            <h4 className="text-sm font-semibold">{m.title}</h4>
                            <p className="text-[10px] text-muted-foreground">{m.desc}</p>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Step 2: AI Generate */}
                  {createMethod === "ai" && (
                    <div className="p-6 space-y-4">
                      <button onClick={() => setCreateMethod(null)} className="text-xs text-muted-foreground hover:text-foreground">{t("speech_to_text.change_method")}</button>
                      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <BrainCircuitIcon className="h-4 w-4 text-amber-500" />
                          <h4 className="text-sm font-semibold">{t("speech_to_text.describe_template")}</h4>
                        </div>
                        <Textarea value={tplPrompt} onChange={e => setTplPrompt(e.target.value)}
                          placeholder={t("speech_to_text.describe_template_placeholder")}
                          rows={4} className="text-sm" />
                        <Button className="w-full mt-3 gap-1.5" onClick={() => {
                          if (!tplPrompt.trim()) { toast.error(t("speech_to_text.describe_what_you_want")); return; }
                          setTplName("Consultation médicale (généré par IA)");
                          setTplDesc("Template généré automatiquement par l'IA");
                          setTplSections("Diagnostic, Traitement prescrit, Suivi à prévoir, Notes du médecin");
                          setTplTone("formal");
                          setTplCategory("medical");
                          setCreateMethod("scratch");
                          toast.success(t("speech_to_text.template_generated_ai"));
                        }}>
                          <SparklesIcon className="h-3.5 w-3.5" /> {t("speech_to_text.generate_template")}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Import */}
                  {createMethod === "import" && (
                    <div className="p-6 space-y-4">
                      <button onClick={() => setCreateMethod(null)} className="text-xs text-muted-foreground hover:text-foreground">{t("speech_to_text.change_method")}</button>
                      <div className="rounded-xl border-2 border-dashed border-border/50 p-8 text-center">
                        <UploadCloudIcon className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                        <h4 className="font-semibold text-sm mb-1">{t("speech_to_text.import_document")}</h4>
                        <p className="text-xs text-muted-foreground mb-4">{t("speech_to_text.import_document_desc")}</p>
                        <Button variant="outline" onClick={() => {
                          setTplName("Template importé");
                          setTplDesc("Généré à partir d'un document importé");
                          setTplSections("Section 1, Section 2, Section 3");
                          setCreateMethod("scratch");
                          toast.success(t("speech_to_text.document_analyzed"));
                        }}>{t("speech_to_text.choose_a_file")}</Button>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Duplicate */}
                  {createMethod === "duplicate" && (
                    <div className="p-6 space-y-4">
                      <button onClick={() => setCreateMethod(null)} className="text-xs text-muted-foreground hover:text-foreground">{t("speech_to_text.change_method")}</button>
                      <p className="text-xs text-muted-foreground">{t("speech_to_text.choose_template_duplicate")}</p>
                      <div className="grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto">
                        {templateCategories.flatMap(cat => cat.templates.map(tpl => (
                          <button key={tpl.id} onClick={() => {
                            setTplName(`${tpl.name} (${t("speech_to_text.copy_action")})`);
                            setTplDesc(tpl.desc);
                            setCreateMethod("scratch");
                            toast.success(t("speech_to_text.template_duplicated", { name: tpl.name }));
                          }} className="flex items-start gap-2 rounded-xl border border-border/50 p-3 text-left hover:border-primary/30 hover:bg-muted/30 transition-all">
                            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${cat.bg} flex-shrink-0`}>
                              <cat.icon className={`h-3.5 w-3.5 ${cat.color}`} />
                            </div>
                            <div>
                              <p className="text-xs font-semibold">{tpl.name}</p>
                              <p className="text-[9px] text-muted-foreground">{tpl.desc}</p>
                            </div>
                          </button>
                        )))}
                      </div>
                    </div>
                  )}

                  {/* Step 2: From Scratch (main form) */}
                  {createMethod === "scratch" && (
                    <div className="flex flex-col">
                      {/* Back nav */}
                      <div className="px-6 pt-4">
                        <button onClick={() => setCreateMethod(null)} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                          <ChevronRightIcon className="h-3 w-3 rotate-180" /> {t("speech_to_text.change_method")}
                        </button>
                      </div>

                      <div className="p-6 space-y-6">

                        {/* ── SECTION 1: Identité ── */}
                        <div className="rounded-2xl border border-border/60 bg-muted/20 p-5 space-y-4">
                          <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">1</div>
                            <span className="text-sm font-semibold">{t("speech_to_text.template_identity")}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="col-span-2">
                              <label className="text-xs font-medium text-muted-foreground">{t("speech_to_text.template_name")} <span className="text-red-500">*</span></label>
                              <Input value={tplName} onChange={e => setTplName(e.target.value)} placeholder={t("speech_to_text.template_name_placeholder")} className="mt-1.5 bg-background" />
                            </div>
                            <div>
                              <label className="text-xs font-medium text-muted-foreground">{t("speech_to_text.template_category")}</label>
                              <Select value={tplCategory} onValueChange={v => { if (v === "__new__") { setNewCatFromForm(true); setShowNewCategory(true); } else { setTplCategory(v); } }}>
                                <SelectTrigger className="mt-1.5 bg-background"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  {templateCategories.map(c => (
                                    <SelectItem key={c.id} value={c.id}>
                                      <span className="flex items-center gap-2">{c.name} <span className="text-muted-foreground text-[10px]">({c.templates.length})</span></span>
                                    </SelectItem>
                                  ))}
                                  <div className="border-t my-1" />
                                  <SelectItem value="__new__">
                                    <span className="flex items-center gap-1.5 text-primary font-medium"><PlusIcon className="h-3 w-3" /> {t("speech_to_text.new_category_btn")}</span>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <label className="text-xs font-medium text-muted-foreground">{t("speech_to_text.tags")}</label>
                              <Input value={tplTags} onChange={e => setTplTags(e.target.value)} placeholder={t("speech_to_text.tags_placeholder")} className="mt-1.5 bg-background text-xs" />
                            </div>
                            <div className="col-span-2">
                              <label className="text-xs font-medium text-muted-foreground">{t("speech_to_text.short_description")}</label>
                              <Input value={tplDesc} onChange={e => setTplDesc(e.target.value)} placeholder={t("speech_to_text.short_description_placeholder")} className="mt-1.5 bg-background" />
                            </div>
                          </div>
                        </div>

                        {/* ── SECTION 2: Instructions IA ── */}
                        <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-5 space-y-4">
                          <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-500/15 text-[10px] font-bold text-violet-600">2</div>
                            <span className="text-sm font-semibold">{t("speech_to_text.ai_instructions")}</span>
                            <span className="ml-auto text-[10px] text-muted-foreground bg-violet-500/10 px-2 py-0.5 rounded-full">{t("speech_to_text.prompt_label")}</span>
                          </div>
                          <div>
                            <Textarea value={tplPrompt} onChange={e => setTplPrompt(e.target.value)}
                              placeholder={t("speech_to_text.prompt_placeholder")}
                              rows={3} className="bg-background text-xs font-mono resize-none" />
                            <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1">
                              <BrainCircuitIcon className="h-3 w-3 text-violet-400" />
                              {t("speech_to_text.prompt_help")}
                            </p>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-muted-foreground">{t("speech_to_text.output_sections")} <span className="text-muted-foreground/60 font-normal">({t("speech_to_text.output_sections_help")})</span></label>
                            <Input value={tplSections} onChange={e => setTplSections(e.target.value)}
                              placeholder={t("speech_to_text.output_sections_placeholder")} className="mt-1.5 bg-background" />
                          </div>
                        </div>

                        {/* ── SECTION 3: Format & Style ── */}
                        <div className="rounded-2xl border border-border/60 bg-muted/20 p-5 space-y-4">
                          <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">3</div>
                            <span className="text-sm font-semibold">{t("speech_to_text.format_style")}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-3">
                            {[
                              { label: t("speech_to_text.format_label"), value: tplFormat, setter: setTplFormat, options: [{ v: "bullets", l: t("speech_to_text.bullet_points") }, { v: "paragraphs", l: t("speech_to_text.paragraphs") }, { v: "table", l: t("speech_to_text.table") }, { v: "qa", l: t("speech_to_text.qa") }] },
                              { label: t("speech_to_text.length_label"), value: tplLength, setter: setTplLength, options: [{ v: "short", l: t("speech_to_text.short") }, { v: "medium", l: t("speech_to_text.medium") }, { v: "detailed", l: t("speech_to_text.detailed") }] },
                              { label: t("speech_to_text.tone_label"), value: tplTone, setter: setTplTone, options: [{ v: "formal", l: t("speech_to_text.formal") }, { v: "informal", l: t("speech_to_text.informal") }, { v: "medical", l: t("speech_to_text.medical") }, { v: "legal", l: t("speech_to_text.legal") }, { v: "technical", l: t("speech_to_text.technical") }] },
                            ].map(field => (
                              <div key={field.label}>
                                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">{field.label}</label>
                                <Select value={field.value} onValueChange={field.setter}>
                                  <SelectTrigger className="mt-1.5 h-9 text-xs bg-background"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {field.options.map(o => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
                                  </SelectContent>
                                </Select>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* ── SECTION 4: Extraction & Accès ── */}
                        <div className="rounded-2xl border border-border/60 bg-muted/20 p-5 space-y-4">
                          <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">4</div>
                            <span className="text-sm font-semibold">{t("speech_to_text.extraction_access")}</span>
                          </div>

                          {/* Extraction chips */}
                          <div>
                            <label className="text-xs font-medium text-muted-foreground mb-2 block">{t("speech_to_text.auto_extraction")}</label>
                            <div className="flex flex-wrap gap-2">
                              {([
                                { key: "tasks" as const, label: t("speech_to_text.tasks_extract"), emoji: "✅" },
                                { key: "dates" as const, label: t("speech_to_text.dates_extract"), emoji: "📅" },
                                { key: "names" as const, label: t("speech_to_text.names_extract"), emoji: "👤" },
                                { key: "numbers" as const, label: t("speech_to_text.numbers_extract"), emoji: "🔢" },
                                { key: "decisions" as const, label: t("speech_to_text.decisions_extract"), emoji: "⚡" },
                              ] as { key: keyof typeof tplExtract; label: string; emoji: string }[]).map(item => (
                                <button key={item.key}
                                  onClick={() => setTplExtract(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all ${tplExtract[item.key]
                                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                                    : "border-border/60 text-muted-foreground hover:border-primary/30 hover:text-foreground bg-background"}`}>
                                  <span>{item.emoji}</span> {item.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Visibility */}
                          <div>
                            <label className="text-xs font-medium text-muted-foreground mb-2 block">{t("speech_to_text.visibility")}</label>
                            <div className="inline-flex rounded-lg border border-border/60 bg-background p-0.5 gap-0.5">
                              {[
                                { id: "private", label: t("speech_to_text.private_vis") },
                                { id: "team", label: t("speech_to_text.team_vis") },
                                { id: "public", label: t("speech_to_text.public_vis") },
                              ].map(v => (
                                <button key={v.id} onClick={() => setTplVisibility(v.id)}
                                  className={`rounded-md px-4 py-1.5 text-xs font-medium transition-all ${tplVisibility === v.id
                                    ? "bg-primary text-primary-foreground shadow-sm"
                                    : "text-muted-foreground hover:text-foreground"}`}>
                                  {v.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Glossary */}

                        </div>

                      </div>
                    </div>
                  )}

                  {/* Footer */}
                  {createMethod === "scratch" && (
                    <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t bg-background/95 backdrop-blur-sm px-6 py-4">
                      <p className="text-[10px] text-muted-foreground">
                        {tplName.trim() ? <span className="text-foreground font-medium">"{tplName}"</span> : t("speech_to_text.fill_name_minimum")}{" "}
                        {tplCategory && templateCategories.find(c => c.id === tplCategory) && (
                          <span>→ <span className="text-primary">{templateCategories.find(c => c.id === tplCategory)?.name}</span></span>
                        )}
                      </p>
                      <div className="flex gap-3">
                        <Button variant="outline" onClick={() => { setShowCreateTemplate(false); setCreateMethod(null); }}>{t("speech_to_text.cancel")}</Button>
                        <Button disabled={!tplName.trim()} onClick={() => {
                          if (!tplName.trim()) { toast.error(t("speech_to_text.name_required")); return; }
                          const newTemplate = {
                            id: `tpl-${Date.now()}`,
                            name: tplName.trim(),
                            desc: tplDesc.trim() || tplSections,
                            uses: "0",
                            author: "Vous",
                          };
                          setTemplateCategories(prev => prev.map(cat =>
                            cat.id === tplCategory ? { ...cat, templates: [newTemplate, ...cat.templates] } : cat
                          ));
                          toast.success(t("speech_to_text.template_created", { name: tplName, category: templateCategories.find(c => c.id === tplCategory)?.name || "" }));
                          setShowCreateTemplate(false);
                          setCreateMethod(null);
                          setSelectedCategory(tplCategory);
                          setActiveView("templates");
                          setTplName(""); setTplDesc(""); setTplPrompt(""); setTplSections("Points clés, Décisions, Actions à suivre"); setTplTags(""); setTplGlossary("");
                        }} className="gap-1.5 px-5">
                          <CheckIcon className="h-4 w-4" /> {t("speech_to_text.create_template_btn")}
                        </Button>
                      </div>
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>

      {/* ── Quick Actions Bar — grouped, animated, sticky ── */}
      <QuickActionsBar
        onCopy={handleCopy}
        onDownloadTxt={handleDownloadTxt}
        onDownloadPdf={handleDownloadPdf}
        onDownloadSrt={handleDownloadSrt}
        onEmail={handleEmail}
        onExtractTasks={handleExtractTasks}
        onOpenAiDialog={(kind) => {
          if (kind === "note") {
            setNoteModalOpen(true);
            return;
          }
          if (kind === "translate") setTranslateResult(null);
          setAiDialog(kind);
        }}
      />


      {/* ══ AI ACTION DIALOGS ════════════════════════════════════════ */}
      <AnimatePresence>
        {aiDialog && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
            onClick={() => setAiDialog(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 12 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-xl max-h-[85vh] overflow-hidden rounded-2xl border bg-background shadow-2xl flex flex-col"
            >
              {/* ── TRANSLATE ── */}
              {aiDialog === "translate" && (
                <>
                  <div className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border-b px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/20"><GlobeIcon className="h-4 w-4 text-blue-500" /></div>
                      <h2 className="font-semibold text-sm">{t("speech_to_text.translate_action")}</h2>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setAiDialog(null)}><XIcon className="h-4 w-4" /></Button>
                  </div>
                  <div className="p-6 space-y-4 overflow-y-auto">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-2 block">Langue cible</label>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { code: "en", label: "🇬🇧 English" },
                          { code: "es", label: "🇪🇸 Español" },
                          { code: "de", label: "🇩🇪 Deutsch" },
                          { code: "it", label: "🇮🇹 Italiano" },
                          { code: "pt", label: "🇵🇹 Português" },
                          { code: "ar", label: "🇸🇦 العربية" },
                        ].map(l => (
                          <button key={l.code} onClick={() => setTranslateTarget(l.code)}
                            className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all ${translateTarget === l.code ? "bg-blue-500/10 border-blue-500/40 text-blue-600" : "border-border/50 text-muted-foreground hover:border-border"}`}>
                            {l.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {translateResult ? (
                      <div className="rounded-lg border bg-muted/30 p-4 max-h-72 overflow-y-auto">
                        <pre className="text-xs whitespace-pre-wrap font-sans leading-relaxed text-foreground/80">{translateResult}</pre>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed bg-muted/20 p-6 text-center text-xs text-muted-foreground">
                        {translateLoading ? (
                          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="inline-block">
                            <SparklesIcon className="h-5 w-5 text-blue-500" />
                          </motion.div>
                        ) : "Choisissez une langue puis cliquez sur Traduire"}
                      </div>
                    )}
                  </div>
                  <div className="flex justify-end gap-2 border-t px-6 py-4">
                    <Button variant="outline" onClick={() => setAiDialog(null)}>{t("speech_to_text.cancel")}</Button>
                    {translateResult ? (
                      <>
                        <Button variant="outline" className="gap-1.5" onClick={() => { navigator.clipboard.writeText(translateResult); toast.success(t("speech_to_text.copied")); }}>
                          <CopyIcon className="h-3 w-3" /> Copier
                        </Button>
                        <Button className="gap-1.5" onClick={() => {
                          triggerDownload(new Blob([translateResult], { type: "text/plain;charset=utf-8" }), `${baseFileName}.${translateTarget}.txt`);
                          toast.success(t("speech_to_text.txt_downloaded_toast"));
                        }}>
                          <DownloadIcon className="h-3 w-3" /> Télécharger
                        </Button>
                      </>
                    ) : (
                      <Button className="gap-1.5" disabled={translateLoading} onClick={runTranslate}>
                        <SparklesIcon className="h-3 w-3" /> {translateLoading ? "..." : t("speech_to_text.translate_action")}
                      </Button>
                    )}
                  </div>
                </>
              )}

              {/* ── MIND MAP ── */}
              {aiDialog === "mindmap" && (() => {
                const updateBranch = (id: string, patch: Partial<MindMapBranch>) =>
                  setMmBranches(prev => prev.map(b => b.id === id ? { ...b, ...patch } : b));
                const updateItem = (branchId: string, itemId: string, text: string) =>
                  setMmBranches(prev => prev.map(b => b.id === branchId
                    ? { ...b, items: b.items.map(i => i.id === itemId ? { ...i, text } : i) }
                    : b));
                const removeItem = (branchId: string, itemId: string) =>
                  setMmBranches(prev => prev.map(b => b.id === branchId
                    ? { ...b, items: b.items.filter(i => i.id !== itemId) }
                    : b));
                const moveItem = (branchId: string, index: number, delta: -1 | 1) =>
                  setMmBranches(prev => prev.map(b => b.id === branchId
                    ? { ...b, items: swapAt(b.items, index, index + delta) }
                    : b));
                const addItem = (branchId: string) =>
                  setMmBranches(prev => prev.map(b => b.id === branchId
                    ? { ...b, items: [...b.items, { id: `i-${Date.now()}`, text: "Nouvel élément" }] }
                    : b));
                const removeBranch = (id: string) =>
                  setMmBranches(prev => prev.filter(b => b.id !== id));
                const moveBranch = (index: number, delta: -1 | 1) =>
                  setMmBranches(prev => swapAt(prev, index, index + delta));
                const addBranch = () => {
                  const used = new Set(mmBranches.map(b => b.color));
                  const color = MINDMAP_COLORS.find(c => !used.has(c)) ?? MINDMAP_COLORS[mmBranches.length % MINDMAP_COLORS.length];
                  setMmBranches(prev => [...prev, { id: `b-${Date.now()}`, title: "Nouvelle branche", color, items: [] }]);
                };
                const exportMindMap = () => {
                  const content = `# ${mmTitle}\n\n` +
                    mmBranches.map(b => `## ${b.title}\n${b.items.map(i => `- ${i.text}`).join("\n") || "_(vide)_"}`).join("\n\n");
                  triggerDownload(new Blob([content], { type: "text/markdown;charset=utf-8" }), `${baseFileName}-mindmap.md`);
                  toast.success("Mind Map exportée");
                };
                const totalItems = mmBranches.reduce((sum, b) => sum + b.items.length, 0);
                return (
                  <>
                    <div className="bg-gradient-to-r from-pink-500/10 to-rose-500/10 border-b px-6 py-4 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-pink-500/20"><NetworkIcon className="h-4 w-4 text-pink-500" /></div>
                        <div>
                          <h2 className="font-semibold text-sm">Mind Map — Édition</h2>
                          <p className="text-[10px] text-muted-foreground">{mmBranches.length} branches · {totalItems} éléments</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => setAiDialog(null)}><XIcon className="h-4 w-4" /></Button>
                    </div>
                    <div className="p-6 overflow-y-auto">
                      <div className="rounded-xl border bg-muted/20 p-5 space-y-4">
                        {/* Editable central topic */}
                        <div className="flex justify-center">
                          <input
                            value={mmTitle}
                            onChange={e => setMmTitle(e.target.value)}
                            placeholder="Sujet central"
                            className="rounded-full bg-pink-500 px-4 py-2 text-xs font-bold text-white shadow text-center min-w-[160px] max-w-[300px] outline-none focus:ring-2 focus:ring-pink-300/60 placeholder:text-white/60"
                            style={{ width: `${Math.max(mmTitle.length, 12) * 8}px` }}
                          />
                        </div>

                        {/* Branches */}
                        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                          {mmBranches.map((branch, bi) => (
                            <div key={branch.id} className="group/branch flex flex-col items-center gap-1.5">
                              {/* Branch header: reorder + editable title + delete */}
                              <div className="flex items-center gap-1 w-full">
                                <div className="flex flex-col opacity-0 group-hover/branch:opacity-100 transition-opacity">
                                  <button
                                    type="button"
                                    disabled={bi === 0}
                                    onClick={() => moveBranch(bi, -1)}
                                    className="leading-none disabled:opacity-20 hover:text-pink-500 transition-colors"
                                    title="Déplacer à gauche"
                                  >
                                    <ChevronUpIcon className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={bi === mmBranches.length - 1}
                                    onClick={() => moveBranch(bi, 1)}
                                    className="leading-none disabled:opacity-20 hover:text-pink-500 transition-colors"
                                    title="Déplacer à droite"
                                  >
                                    <ChevronDownIcon className="h-3 w-3" />
                                  </button>
                                </div>
                                <input
                                  value={branch.title}
                                  onChange={e => updateBranch(branch.id, { title: e.target.value })}
                                  placeholder="Titre de branche"
                                  className={`flex-1 rounded-full ${branch.color} px-3 py-1.5 text-[10px] font-semibold text-white shadow-sm text-center outline-none focus:ring-2 focus:ring-white/60 placeholder:text-white/60 min-w-0`}
                                />
                                <button
                                  type="button"
                                  onClick={() => removeBranch(branch.id)}
                                  className="opacity-0 group-hover/branch:opacity-100 text-muted-foreground/40 hover:text-rose-500 transition-all"
                                  title="Supprimer la branche"
                                >
                                  <XIcon className="h-3 w-3" />
                                </button>
                              </div>

                              {/* Items */}
                              <div className="flex flex-col gap-1 w-full">
                                {branch.items.map((item, ii) => (
                                  <div key={item.id} className="group/item flex items-center gap-1 rounded-md border bg-background px-1.5 py-1 text-[10px] hover:border-violet-500/30 transition-colors">
                                    <div className="flex flex-col opacity-0 group-hover/item:opacity-100 transition-opacity">
                                      <button
                                        type="button"
                                        disabled={ii === 0}
                                        onClick={() => moveItem(branch.id, ii, -1)}
                                        className="leading-none disabled:opacity-20 hover:text-violet-500"
                                        title="Monter"
                                      >
                                        <ChevronUpIcon className="h-2.5 w-2.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={ii === branch.items.length - 1}
                                        onClick={() => moveItem(branch.id, ii, 1)}
                                        className="leading-none disabled:opacity-20 hover:text-violet-500"
                                        title="Descendre"
                                      >
                                        <ChevronDownIcon className="h-2.5 w-2.5" />
                                      </button>
                                    </div>
                                    <input
                                      value={item.text}
                                      onChange={e => updateItem(branch.id, item.id, e.target.value)}
                                      onKeyDown={e => {
                                        if (e.key === "Enter") { e.preventDefault(); addItem(branch.id); }
                                      }}
                                      className="flex-1 bg-transparent outline-none text-foreground/80 text-center min-w-0"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => removeItem(branch.id, item.id)}
                                      className="opacity-0 group-hover/item:opacity-100 text-muted-foreground/40 hover:text-rose-500 transition-all"
                                      title="Supprimer"
                                    >
                                      <XIcon className="h-2.5 w-2.5" />
                                    </button>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => addItem(branch.id)}
                                  className="flex items-center justify-center gap-1 rounded-md border border-dashed border-border/50 px-1.5 py-1 text-[10px] text-muted-foreground hover:border-violet-500/40 hover:text-violet-500 hover:bg-violet-500/5 transition-colors"
                                >
                                  <PlusIcon className="h-2.5 w-2.5" /> Ajouter
                                </button>
                              </div>
                            </div>
                          ))}

                          {/* Add branch tile */}
                          <button
                            type="button"
                            onClick={addBranch}
                            className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border/40 p-3 hover:border-pink-500/40 hover:bg-pink-500/5 transition-colors min-h-[100px]"
                          >
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted/40">
                              <PlusIcon className="h-3.5 w-3.5 text-muted-foreground" />
                            </div>
                            <span className="text-[10px] font-medium text-muted-foreground">Nouvelle branche</span>
                          </button>
                        </div>

                        <p className="text-[9px] text-muted-foreground/70 text-center pt-1">
                          Survolez une branche ou un élément pour réordonner ou supprimer · <kbd className="rounded border px-1 text-[8px]">Entrée</kbd> ajoute un élément
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-between gap-2 border-t px-6 py-4">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => { setMmTitle(DEFAULT_MINDMAP.title); setMmBranches(cloneMindMap(DEFAULT_MINDMAP)); }}
                        title="Réinitialiser"
                      >
                        Réinitialiser
                      </Button>
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setAiDialog(null)}>Fermer</Button>
                        <Button
                          className="gap-1.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white"
                          disabled={mmBranches.length === 0}
                          onClick={exportMindMap}
                        >
                          <DownloadIcon className="h-3 w-3" /> Exporter
                        </Button>
                      </div>
                    </div>
                  </>
                );
              })()}

              {/* ── CONNECTOR ── */}
              {aiDialog === "connector" && (
                <>
                  <div className="bg-gradient-to-r from-indigo-500/10 to-violet-500/10 border-b px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20"><FileTextIcon className="h-4 w-4 text-indigo-500" /></div>
                      <h2 className="font-semibold text-sm">Envoyer vers un service</h2>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setAiDialog(null)}><XIcon className="h-4 w-4" /></Button>
                  </div>
                  <div className="p-6 space-y-3 overflow-y-auto">
                    <p className="text-xs text-muted-foreground">Connectez la transcription à un outil externe :</p>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { name: "Notion", emoji: "📝" },
                        { name: "Slack", emoji: "💬" },
                        { name: "Google Docs", emoji: "📄" },
                        { name: "Trello", emoji: "📋" },
                        { name: "Linear", emoji: "📐" },
                        { name: "Confluence", emoji: "📘" },
                      ].map(c => (
                        <button key={c.name}
                          onClick={() => { setAiDialog(null); toast.success(`Envoyé vers ${c.name}`); }}
                          className="flex items-center gap-2 rounded-lg border border-border/50 bg-background px-3 py-2.5 text-xs font-medium hover:border-indigo-500/40 hover:bg-indigo-500/5 transition-all">
                          <span className="text-base">{c.emoji}</span>
                          <span className="flex-1 text-left">{c.name}</span>
                          <ChevronRightIcon className="h-3 w-3 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 border-t px-6 py-4">
                    <Button variant="outline" onClick={() => setAiDialog(null)}>{t("speech_to_text.cancel")}</Button>
                  </div>
                </>
              )}

              {/* ── QUIZ ── */}
              {aiDialog === "quiz" && (
                <>
                  <div className="bg-gradient-to-r from-orange-500/10 to-amber-500/10 border-b px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/20"><ZapIcon className="h-4 w-4 text-orange-500" /></div>
                      <div>
                        <h2 className="font-semibold text-sm">Quiz {quizSubmitted ? "— Résultats" : `(${QUIZ_QUESTIONS.length} questions)`}</h2>
                        {!quizSubmitted && (
                          <p className="text-[10px] text-muted-foreground">{Object.keys(quizAnswers).length} / {QUIZ_QUESTIONS.length} répondues</p>
                        )}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setAiDialog(null)}><XIcon className="h-4 w-4" /></Button>
                  </div>

                  {/* Score banner — shown after submit */}
                  {quizSubmitted && (() => {
                    const tone =
                      quizScorePct >= 80 ? { ring: "stroke-emerald-500", text: "text-emerald-600", bg: "from-emerald-500/10 to-teal-500/5", label: "Excellent !" } :
                      quizScorePct >= 50 ? { ring: "stroke-amber-500",   text: "text-amber-600",   bg: "from-amber-500/10 to-orange-500/5", label: "Pas mal" } :
                                           { ring: "stroke-rose-500",    text: "text-rose-600",    bg: "from-rose-500/10 to-red-500/5",     label: "À retravailler" };
                    const dash = (quizScorePct / 100) * 188.5; // 2π·30
                    return (
                      <div className={`bg-gradient-to-r ${tone.bg} border-b px-6 py-4 flex items-center gap-4`}>
                        <div className="relative h-20 w-20 flex-shrink-0">
                          <svg viewBox="0 0 70 70" className="h-20 w-20 -rotate-90">
                            <circle cx="35" cy="35" r="30" fill="none" className="stroke-muted/40" strokeWidth="6" />
                            <motion.circle
                              cx="35" cy="35" r="30" fill="none" className={tone.ring} strokeWidth="6" strokeLinecap="round"
                              initial={{ strokeDasharray: "0 188.5" }}
                              animate={{ strokeDasharray: `${dash} 188.5` }}
                              transition={{ duration: 0.9, ease: "easeOut" }}
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className={`text-xl font-bold ${tone.text}`}>{quizScorePct}%</span>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-semibold ${tone.text}`}>{tone.label}</p>
                          <p className="text-xs text-muted-foreground">
                            {quizCorrectCount} / {QUIZ_QUESTIONS.length} bonnes réponses
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="p-6 overflow-y-auto space-y-3">
                    {QUIZ_QUESTIONS.map((item, i) => {
                      const selected = quizAnswers[i];
                      return (
                        <div key={i} className="rounded-lg border bg-muted/20 p-3">
                          <p className="text-xs font-semibold mb-2">{i + 1}. {item.q}</p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {item.choices.map((c, ci) => {
                              const isSelected = selected === ci;
                              const isCorrect = ci === item.correct;
                              const reveal = quizSubmitted;
                              const cls = reveal
                                ? isCorrect
                                  ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium"
                                  : isSelected
                                    ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                                    : "border-border/40 text-muted-foreground/60"
                                : isSelected
                                  ? "border-violet-500/50 bg-violet-500/10 text-violet-700 dark:text-violet-300 font-medium"
                                  : "border-border/40 text-foreground/80 hover:border-violet-500/30 hover:bg-violet-500/5";
                              return (
                                <button
                                  key={ci}
                                  type="button"
                                  disabled={quizSubmitted}
                                  onClick={() => setQuizAnswers(prev => ({ ...prev, [i]: ci }))}
                                  className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-[10px] text-left transition-all ${cls} ${quizSubmitted ? "cursor-default" : "cursor-pointer"}`}
                                >
                                  <span className="font-mono opacity-60 flex-shrink-0">{String.fromCharCode(65 + ci)}.</span>
                                  <span className="flex-1 min-w-0">{c}</span>
                                  {reveal && isCorrect && <CheckIcon className="h-3 w-3 text-emerald-500 flex-shrink-0" />}
                                  {reveal && isSelected && !isCorrect && <XIcon className="h-3 w-3 text-rose-500 flex-shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-between gap-2 border-t px-6 py-4">
                    <Button variant="outline" onClick={() => setAiDialog(null)}>Fermer</Button>
                    {quizSubmitted ? (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          className="gap-1.5"
                          onClick={() => { setQuizAnswers({}); setQuizSubmitted(false); }}
                        >
                          Réessayer
                        </Button>
                        <Button
                          className="gap-1.5"
                          onClick={() => {
                            const content = `Quiz — Score ${quizCorrectCount}/${QUIZ_QUESTIONS.length} (${quizScorePct}%)\n\n` +
                              QUIZ_QUESTIONS.map((q, i) => {
                                const choicesStr = q.choices
                                  .map((c, ci) => {
                                    const marks = [
                                      ci === q.correct ? "✓" : "",
                                      quizAnswers[i] === ci && ci !== q.correct ? "✗" : "",
                                    ].filter(Boolean).join(" ");
                                    return `   ${String.fromCharCode(65 + ci)}. ${c}${marks ? ` ${marks}` : ""}`;
                                  })
                                  .join("\n");
                                return `${i + 1}. ${q.q}\n${choicesStr}`;
                              }).join("\n\n");
                            triggerDownload(new Blob([content], { type: "text/plain;charset=utf-8" }), `${baseFileName}-quiz.txt`);
                            toast.success("Quiz téléchargé");
                          }}
                        >
                          <DownloadIcon className="h-3 w-3" /> Télécharger
                        </Button>
                      </div>
                    ) : (
                      <Button
                        className="gap-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white"
                        disabled={!quizAllAnswered}
                        onClick={() => setQuizSubmitted(true)}
                      >
                        <CheckIcon className="h-3 w-3" /> Soumettre
                      </Button>
                    )}
                  </div>
                </>
              )}

              {/* ── EXTRACT TASKS → KANBAN ── */}
              {aiDialog === "tasks" && (
                <>
                  <div className="bg-gradient-to-r from-violet-500/10 to-pink-500/10 border-b px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/20"><SquareKanbanIcon className="h-4 w-4 text-violet-500" /></div>
                      <div>
                        <h2 className="font-semibold text-sm">{t("speech_to_text.extract_tasks_kanban")}</h2>
                        <p className="text-[10px] text-muted-foreground">{t("speech_to_text.tasks_extracted", { count: extractedTasks.length })}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setAiDialog(null)}><XIcon className="h-4 w-4" /></Button>
                  </div>
                  <div className="p-6 overflow-y-auto space-y-2">
                    {extractedTasks.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-6">Aucune tâche détectée.</p>
                    ) : extractedTasks.map((task, i) => (
                      <div key={task.id}
                        className={`flex items-start gap-3 rounded-lg border p-3 transition-all ${task.selected ? "border-violet-500/30 bg-violet-500/5" : "border-border/40 bg-muted/10 opacity-60"}`}>
                        <input type="checkbox" checked={task.selected}
                          onChange={() => setExtractedTasks(prev => prev.map((tk, idx) => idx === i ? { ...tk, selected: !tk.selected } : tk))}
                          className="mt-0.5 h-4 w-4 rounded border-border accent-violet-500" />
                        <div className="flex-1 min-w-0">
                          <input
                            type="text" value={task.title}
                            onChange={e => setExtractedTasks(prev => prev.map((tk, idx) => idx === i ? { ...tk, title: e.target.value } : tk))}
                            className="w-full bg-transparent text-xs font-medium outline-none border-b border-transparent focus:border-violet-500/40 py-0.5" />
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            {task.assignee && <Badge variant="outline" className="text-[9px] gap-1"><UsersIcon className="h-2.5 w-2.5" /> {task.assignee}</Badge>}
                            {task.due && <Badge variant="outline" className="text-[9px] gap-1"><ClockIcon className="h-2.5 w-2.5" /> {task.due}</Badge>}
                            <Badge className={`text-[9px] ${task.priority === "high" ? "bg-red-500/10 text-red-600" : task.priority === "medium" ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600"}`}>
                              {task.priority === "high" ? "Haute" : task.priority === "medium" ? "Moyenne" : "Basse"}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between gap-2 border-t px-6 py-4">
                    <span className="text-[10px] text-muted-foreground self-center">
                      {extractedTasks.filter(t => t.selected).length} / {extractedTasks.length} sélectionnées
                    </span>
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={() => setAiDialog(null)}>{t("speech_to_text.cancel")}</Button>
                      <Button
                        disabled={extractedTasks.filter(t => t.selected).length === 0}
                        className="gap-1.5 bg-gradient-to-r from-violet-500 to-pink-500 hover:from-violet-600 hover:to-pink-600 text-white"
                        onClick={() => {
                          const count = extractedTasks.filter(t => t.selected).length;
                          setAiDialog(null);
                          toast.success(t("speech_to_text.tasks_sent_kanban", { count }));
                        }}>
                        <SquareKanbanIcon className="h-3 w-3" /> {t("speech_to_text.send_to_kanban")}
                      </Button>
                    </div>
                  </div>
                </>
              )}

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Email composer (reuses email module's MailDialog) ── */}
      <MailDialog
        mode="compose"
        open={emailDialogOpen}
        onOpenChange={setEmailDialogOpen}
        initialSubject={audioFile || "Transcription"}
        initialBody={buildPlainText()}
      />

      {/* ── Note creator (reuses notes module's AddNoteModal) ── */}
      <AddNoteModal
        open={noteModalOpen}
        onOpenChange={setNoteModalOpen}
        initialTitle={audioFile || "Transcription"}
        initialContent={buildPlainText()}
      />
    </div>
  );
}
