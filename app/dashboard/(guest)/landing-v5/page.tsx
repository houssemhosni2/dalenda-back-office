"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import { useLocalePath } from "@/hooks/use-locale";
import {
  HeartIcon,
  ArrowRightIcon,
  SendIcon,
  SparklesIcon,
  CheckIcon,
  CalendarIcon,
  MailIcon,
  ZapIcon,
  StarIcon,
  BrainCircuitIcon,
  SunIcon,
  ShieldCheckIcon,
  ClockIcon,
  SmileIcon,
  ArrowUpIcon,
} from "lucide-react";

// ─── Concept: CONVERSATIONAL LANDING PAGE ─────────────────────────────────────
// The entire landing page IS a live conversation with the AI.
// The user scrolls and the AI "responds" with features, demos, and CTAs.
// Inspired by ChatGPT, Perplexity, v0 — but as a LANDING PAGE.

type Msg = {
  id: number;
  role: "ai" | "user" | "system";
  content: string;
  typing?: boolean;
  component?: "features" | "demo" | "pricing" | "testimonials" | "cta";
  delay: number;
};

const conversation: Msg[] = [
  { id: 0, role: "system", content: "", delay: 0 },
  { id: 1, role: "ai", content: "Bonjour 👋", delay: 1500 },
  { id: 2, role: "ai", content: "Je suis Jaido, votre assistant IA personnel. Je gère vos emails, votre agenda, vos tâches — pendant que vous vivez votre vie.", delay: 3000 },
  { id: 3, role: "user", content: "Qu'est-ce que tu sais faire exactement ?", delay: 5500 },
  { id: 4, role: "ai", content: "", component: "features", delay: 6500 },
  { id: 5, role: "user", content: "Montre-moi comment ça marche", delay: 9500 },
  { id: 6, role: "ai", content: "", component: "demo", delay: 10500 },
  { id: 7, role: "ai", content: "Et ce n'est qu'un aperçu. Chaque jour, je traite en moyenne 23 emails, 3 réunions et 14 tâches pour chaque utilisateur. En silence. Sans erreur.", delay: 15000 },
  { id: 8, role: "user", content: "Combien ça coûte ?", delay: 18000 },
  { id: 9, role: "ai", content: "", component: "pricing", delay: 19000 },
  { id: 10, role: "user", content: "Les gens sont satisfaits ?", delay: 23000 },
  { id: 11, role: "ai", content: "", component: "testimonials", delay: 24000 },
  { id: 12, role: "ai", content: "", component: "cta", delay: 28000 },
];

// ─── Feature Card ─────────────────────────────────────────────────────────────

function FeatureGrid() {
  const features = [
    { icon: CalendarIcon, title: "Planning intelligent", desc: "Détecte les conflits, déplace les réunions, envoie les invitations.", color: "from-blue-500 to-cyan-500" },
    { icon: MailIcon, title: "Emails automatiques", desc: "Rédige, envoie, trie. Le bon ton, à la bonne personne.", color: "from-emerald-500 to-teal-500" },
    { icon: ZapIcon, title: "Automatisations", desc: "Workflows sans code. If this then that, en 100x plus puissant.", color: "from-amber-500 to-orange-500" },
    { icon: ShieldCheckIcon, title: "Modération IA", desc: "Détecte spam, contenu toxique et NSFW automatiquement.", color: "from-red-500 to-rose-500" },
    { icon: SparklesIcon, title: "Multi-modèles IA", desc: "GPT-4o, Claude, Mistral — le meilleur modèle pour chaque tâche.", color: "from-violet-500 to-purple-500" },
    { icon: SmileIcon, title: "Zéro charge mentale", desc: "Plus rien à retenir. L'IA anticipe et gère.", color: "from-pink-500 to-rose-500" },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
      {features.map((f, i) => (
        <motion.div key={i} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: i * 0.08, type: "spring", damping: 20 }}
          className="group rounded-xl border border-white/[0.04] bg-white/[0.015] p-3 hover:bg-white/[0.03] transition-all hover:-translate-y-0.5 cursor-default">
          <div className={`h-8 w-8 rounded-lg bg-gradient-to-br ${f.color} flex items-center justify-center mb-2 group-hover:scale-110 transition-transform`}>
            <f.icon className="h-3.5 w-3.5 text-white" />
          </div>
          <h4 className="text-[11px] font-bold text-white/70 mb-0.5">{f.title}</h4>
          <p className="text-[9px] text-white/25 leading-relaxed">{f.desc}</p>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Live Demo ────────────────────────────────────────────────────────────────

function LiveDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = [
      setTimeout(() => setStep(1), 500),
      setTimeout(() => setStep(2), 1800),
      setTimeout(() => setStep(3), 3200),
      setTimeout(() => setStep(4), 4500),
    ];
    return () => t.forEach(clearTimeout);
  }, []);

  const steps = [
    { text: "Analyse de votre agenda...", icon: CalendarIcon, color: "text-blue-400/50" },
    { text: "3 réunions détectées. 1 conflit résolu.", icon: CheckIcon, color: "text-emerald-400/50" },
    { text: "12 emails triés. 3 urgents résumés.", icon: MailIcon, color: "text-amber-400/50" },
    { text: "Votre journée est prête. 0 surprise.", icon: SparklesIcon, color: "text-violet-400/50" },
  ];

  return (
    <div className="mt-3 rounded-xl border border-white/[0.04] bg-[#08080E] p-4 overflow-hidden">
      <div className="flex items-center gap-2 mb-3">
        <div className="flex gap-1"><div className="h-2 w-2 rounded-full bg-red-500/40" /><div className="h-2 w-2 rounded-full bg-amber-500/40" /><div className="h-2 w-2 rounded-full bg-green-500/40" /></div>
        <span className="text-[8px] text-white/15 font-mono ml-2">jaido — live</span>
      </div>
      <div className="space-y-2">
        {steps.map((s, i) => (
          step > i && (
            <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}
              className="flex items-center gap-2">
              <s.icon className={`h-3 w-3 flex-shrink-0 ${s.color}`} />
              <span className="text-[10px] text-white/30">{s.text}</span>
            </motion.div>
          )
        ))}
        {step < 4 && (
          <div className="flex items-center gap-1">
            {[0,1,2].map(i => <motion.div key={i} animate={{ opacity: [0.2, 0.8, 0.2] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }} className="h-1.5 w-1.5 rounded-full bg-violet-400/40" />)}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Pricing ──────────────────────────────────────────────────────────────────

function PricingCards() {
  const plans = [
    { name: "Starter", price: "9€", features: ["3K requêtes/mois", "5 Go stockage", "5 agents IA"], pop: false },
    { name: "Pro", price: "29€", features: ["Illimité", "25 Go stockage", "10 agents IA", "API"], pop: true },
    { name: "Enterprise", price: "99€", features: ["Tout illimité", "100 Go", "Agents custom", "SLA"], pop: false },
  ];
  return (
    <div className="grid grid-cols-3 gap-2 mt-3">
      {plans.map((p, i) => (
        <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
          className={`rounded-xl border p-3 text-center ${p.pop ? "border-violet-500/20 bg-violet-500/[0.04]" : "border-white/[0.03] bg-white/[0.01]"}`}>
          {p.pop && <span className="text-[7px] font-bold text-violet-400 bg-violet-500/10 rounded-full px-2 py-0.5">POPULAIRE</span>}
          <p className="text-[11px] font-bold text-white/70 mt-1">{p.name}</p>
          <p className="text-lg font-bold text-white/90">{p.price}<span className="text-[9px] text-white/25">/mo</span></p>
          <div className="mt-2 space-y-1">
            {p.features.map((f, j) => <p key={j} className="text-[8px] text-white/20 flex items-center gap-1 justify-center"><CheckIcon className="h-2 w-2 text-emerald-400/40" />{f}</p>)}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Testimonials ─────────────────────────────────────────────────────────────

function Testimonials() {
  return (
    <div className="mt-3 space-y-2">
      {[
        { n: "Sofia M.", r: "CEO", t: "Mes soirées m'appartiennent de nouveau. Jaido gère tout.", s: 5 },
        { n: "Karim B.", r: "CTO", t: "Le premier outil qui ressemble à un vrai partenaire.", s: 5 },
        { n: "Nadia K.", r: "Fondatrice", t: "Magique. Le matin, tout est prêt. Sans rien demander.", s: 5 },
      ].map((v, i) => (
        <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.12 }}
          className="rounded-xl border border-white/[0.03] bg-white/[0.01] p-3">
          <div className="flex gap-0.5 mb-1.5">{[0,1,2,3,4].map(j => <StarIcon key={j} className="h-2.5 w-2.5 text-amber-400 fill-amber-400" />)}</div>
          <p className="text-[10px] text-white/30 leading-relaxed italic">&quot;{v.t}&quot;</p>
          <p className="text-[8px] text-white/12 mt-1.5">{v.n} — {v.r}</p>
        </motion.div>
      ))}
    </div>
  );
}

// ─── CTA Block ────────────────────────────────────────────────────────────────

function CtaBlock() {
  const localePath = useLocalePath();
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
      className="mt-3 rounded-2xl border border-white/[0.04] bg-gradient-to-b from-white/[0.02] to-transparent p-6 text-center">
      <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 4, repeat: Infinity }}
        className="inline-flex h-12 w-12 items-center justify-center rounded-xl mb-4"
        style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4, #A78BFA)" }}>
        <HeartIcon className="h-5 w-5 text-white" />
      </motion.div>
      <h3 className="text-base font-bold text-white/80 mb-1">Prêt à commencer ?</h3>
      <p className="text-[11px] text-white/20 mb-4">Gratuit. Sans carte. En 30 secondes.</p>
      <Link href={localePath("/dashboard/admin-login")}
        className="group inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-[12px] font-semibold transition-all hover:-translate-y-0.5 overflow-hidden"
        style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4, #A78BFA)" }}>
        <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
        <span className="relative">Commencer maintenant</span>
        <ArrowRightIcon className="relative h-3 w-3 group-hover:translate-x-1 transition-transform" />
      </Link>
    </motion.div>
  );
}

// ─── Typing Indicator ─────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      {[0,1,2].map(i => (
        <motion.div key={i} animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0.8, 0.3] }}
          transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.15 }}
          className="h-1.5 w-1.5 rounded-full bg-violet-400/50" />
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN PAGE
// ═══════════════════════════════════════════════════════════════════════════════

export default function LandingV5() {
  const localePath = useLocalePath();
  const [visibleMsgs, setVisibleMsgs] = useState<number[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [userQuestions, setUserQuestions] = useState<{ id: number; text: string }[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [visibleMsgs, isTyping, userQuestions]);

  // Play conversation
  useEffect(() => {
    if (!mounted) return;
    const timers: NodeJS.Timeout[] = [];

    conversation.forEach((msg) => {
      if (msg.role === "system") return;

      // Show typing before AI messages
      if (msg.role === "ai") {
        timers.push(setTimeout(() => setIsTyping(true), msg.delay - 800));
      }

      timers.push(setTimeout(() => {
        setIsTyping(false);
        setVisibleMsgs(prev => [...prev, msg.id]);
      }, msg.delay));
    });

    return () => timers.forEach(clearTimeout);
  }, [mounted]);

  // Handle user input
  const handleSend = useCallback(() => {
    if (!inputValue.trim()) return;
    const id = Date.now();
    setUserQuestions(prev => [...prev, { id, text: inputValue.trim() }]);
    setInputValue("");

    // AI responds
    setTimeout(() => setIsTyping(true), 500);
    setTimeout(() => {
      setIsTyping(false);
      setUserQuestions(prev => [...prev, { id: id + 1, text: "AI_RESPONSE:C'est une excellente question ! Pour une réponse personnalisée, essayez Jaido gratuitement — je m'adapterai à vos besoins en quelques minutes. 💜" }]);
    }, 2000);
  }, [inputValue]);

  const allMsgs = conversation.filter(m => visibleMsgs.includes(m.id));

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <motion.header initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
        className="sticky top-0 z-50 bg-[#0A0A0F]/80 backdrop-blur-2xl border-b border-white/[0.03]">
        <div className="mx-auto max-w-2xl flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <motion.div animate={{ rotate: [0, 3, -3, 0] }} transition={{ duration: 8, repeat: Infinity }}
              className="h-8 w-8 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4, #A78BFA)" }}>
              <BrainCircuitIcon className="h-4 w-4 text-white" />
            </motion.div>
            <div>
              <span className="font-bold text-sm">Jaido</span>
              <div className="flex items-center gap-1">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[9px] text-white/25">en ligne</span>
              </div>
            </div>
          </div>
          <Link href={localePath("/dashboard/admin-login")}
            className="rounded-full px-4 py-1.5 text-[11px] font-medium transition-all hover:-translate-y-0.5"
            style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4, #A78BFA)" }}>
            Essayer gratuitement
          </Link>
        </div>
      </motion.header>

      {/* ── Chat Area ──────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl px-4 py-8 space-y-4">

          {/* Welcome */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
            className="text-center py-12">
            <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 5, repeat: Infinity }}
              className="inline-flex h-16 w-16 items-center justify-center rounded-2xl mb-6"
              style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4, #A78BFA)", boxShadow: "0 15px 50px rgba(251,191,122,0.08)" }}>
              <BrainCircuitIcon className="h-7 w-7 text-white" />
            </motion.div>
            <h1 className="text-2xl font-bold text-white/80 mb-2">Jaido AI</h1>
            <p className="text-[12px] text-white/20">Votre assistant personnel intelligent</p>
          </motion.div>

          {/* Messages */}
          {allMsgs.map((msg) => {
            if (msg.role === "system") return null;

            return (
              <motion.div key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div className={`max-w-[85%] ${msg.role === "user" ? "" : ""}`}>
                  {/* Avatar + message */}
                  <div className={`flex gap-2.5 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                    {/* Avatar */}
                    <div className={`h-7 w-7 rounded-full flex-shrink-0 flex items-center justify-center ${
                      msg.role === "ai"
                        ? "bg-gradient-to-br from-violet-500 to-purple-600"
                        : "bg-white/[0.06]"
                    }`}>
                      {msg.role === "ai" ? <BrainCircuitIcon className="h-3.5 w-3.5 text-white" /> : <span className="text-[10px] text-white/40">Vous</span>}
                    </div>

                    {/* Bubble */}
                    <div className={`rounded-2xl px-4 py-3 ${
                      msg.role === "user"
                        ? "bg-violet-500/10 border border-violet-500/10"
                        : "bg-white/[0.03] border border-white/[0.04]"
                    }`}>
                      {msg.content && <p className="text-[13px] text-white/60 leading-relaxed">{msg.content}</p>}
                      {msg.component === "features" && <FeatureGrid />}
                      {msg.component === "demo" && <LiveDemo />}
                      {msg.component === "pricing" && <PricingCards />}
                      {msg.component === "testimonials" && <Testimonials />}
                      {msg.component === "cta" && <CtaBlock />}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}

          {/* User custom questions */}
          {userQuestions.map((q) => (
            <motion.div key={q.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className={`flex ${q.text.startsWith("AI_RESPONSE:") ? "justify-start" : "justify-end"}`}>
              <div className="max-w-[85%]">
                <div className={`flex gap-2.5 ${q.text.startsWith("AI_RESPONSE:") ? "" : "flex-row-reverse"}`}>
                  <div className={`h-7 w-7 rounded-full flex-shrink-0 flex items-center justify-center ${q.text.startsWith("AI_RESPONSE:") ? "bg-gradient-to-br from-violet-500 to-purple-600" : "bg-white/[0.06]"}`}>
                    {q.text.startsWith("AI_RESPONSE:") ? <BrainCircuitIcon className="h-3.5 w-3.5 text-white" /> : <span className="text-[10px] text-white/40">Vous</span>}
                  </div>
                  <div className={`rounded-2xl px-4 py-3 ${q.text.startsWith("AI_RESPONSE:") ? "bg-white/[0.03] border border-white/[0.04]" : "bg-violet-500/10 border border-violet-500/10"}`}>
                    <p className="text-[13px] text-white/60 leading-relaxed">{q.text.replace("AI_RESPONSE:", "")}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}

          {/* Typing indicator */}
          <AnimatePresence>
            {isTyping && (
              <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="flex justify-start">
                <div className="flex gap-2.5">
                  <div className="h-7 w-7 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                    <BrainCircuitIcon className="h-3.5 w-3.5 text-white" />
                  </div>
                  <div className="rounded-2xl bg-white/[0.03] border border-white/[0.04]">
                    <TypingDots />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Input Bar ──────────────────────────────────────────────── */}
      <div className="sticky bottom-0 bg-[#0A0A0F]/80 backdrop-blur-2xl border-t border-white/[0.03] px-4 py-4">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-2.5">
            <input
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSend()}
              placeholder="Posez une question à Jaido..."
              className="flex-1 bg-transparent text-[13px] text-white/70 placeholder:text-white/15 outline-none"
            />
            <button onClick={handleSend}
              className={`h-8 w-8 rounded-xl flex items-center justify-center transition-all ${inputValue.trim() ? "bg-gradient-to-br from-violet-500 to-purple-600 hover:scale-105" : "bg-white/[0.04]"}`}>
              <ArrowUpIcon className={`h-4 w-4 ${inputValue.trim() ? "text-white" : "text-white/20"}`} />
            </button>
          </div>
          <p className="text-center text-[9px] text-white/8 mt-2">Jaido peut faire des erreurs. Vérifiez les informations importantes.</p>
        </div>
      </div>
    </div>
  );
}
