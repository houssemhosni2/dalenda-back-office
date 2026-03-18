export interface AIModel {
  id: string;
  name: string;
  provider: string;
  dotColor: string;
  dotShape?: "circle" | "square";
  isJaido?: boolean;
}

export const AI_MODELS: AIModel[] = [
  // ── Jaido IA (internal) ──────────────────────────────────────────────────
  { id: "jaido-ia",          name: "Jaido IA",           provider: "Assistant interne optimisé",      dotColor: "#f59e0b",  isJaido: true },

  // ── OpenAI ──────────────────────────────────────────────────────────────
  { id: "gpt-4o",            name: "GPT-4o",             provider: "OpenAI — Raisonnement avancé",    dotColor: "#10b981" },
  { id: "gpt-4-turbo",       name: "GPT-4 Turbo",        provider: "OpenAI — Puissant & rapide",      dotColor: "#34d399" },
  { id: "o1",                name: "o1",                 provider: "OpenAI — Réflexion approfondie",  dotColor: "#6ee7b7" },
  { id: "o3",                name: "o3",                 provider: "OpenAI — Ultime raisonnement",    dotColor: "#a7f3d0" },

  // ── Anthropic ────────────────────────────────────────────────────────────
  { id: "claude-4-opus",     name: "Claude 4 Opus",      provider: "Anthropic — Analyse & rédaction", dotColor: "#f97316" },
  { id: "claude-3-5-sonnet", name: "Claude 3.5 Sonnet",  provider: "Anthropic — Précis & créatif",    dotColor: "#fb923c" },
  { id: "claude-3-haiku",    name: "Claude 3 Haiku",     provider: "Anthropic — Léger & rapide",      dotColor: "#fdba74" },

  // ── Google ───────────────────────────────────────────────────────────────
  { id: "gemini-2-5-pro",    name: "Gemini 2.5 Pro",     provider: "Google — Multimodal avancé",      dotColor: "#3b82f6" },
  { id: "gemini-2-flash",    name: "Gemini 2.0 Flash",   provider: "Google — Ultra rapide",           dotColor: "#60a5fa" },
  { id: "gemini-1-5-pro",    name: "Gemini 1.5 Pro",     provider: "Google — Contexte long",          dotColor: "#93c5fd" },

  // ── Mistral ──────────────────────────────────────────────────────────────
  { id: "mistral-large",     name: "Mistral Large",      provider: "Mistral AI — Rapide & précis",    dotColor: "#f43f5e", dotShape: "square" },
  { id: "mistral-nemo",      name: "Mistral Nemo",       provider: "Mistral AI — Léger & efficace",   dotColor: "#fb7185", dotShape: "square" },

  // ── Meta ─────────────────────────────────────────────────────────────────
  { id: "llama-3-1",         name: "Llama 3.1",          provider: "Meta — Open source",              dotColor: "#1d4ed8" },
  { id: "llama-3-2",         name: "Llama 3.2",          provider: "Meta — Multimodal",               dotColor: "#3b5bdb" },

  // ── Others ───────────────────────────────────────────────────────────────
  { id: "deepseek-r1",       name: "DeepSeek R1",        provider: "DeepSeek — Raisonnement",         dotColor: "#4f46e5" },
  { id: "command-r-plus",    name: "Command R+",         provider: "Cohere — RAG optimisé",           dotColor: "#0d9488" },
  { id: "perplexity",        name: "Perplexity",         provider: "Perplexity AI — Recherche web",   dotColor: "#06b6d4" },
];

export const DEFAULT_MODEL_ID = "jaido-ia";
