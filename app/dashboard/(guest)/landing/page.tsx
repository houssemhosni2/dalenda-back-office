"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useInView } from "motion/react";
import Link from "next/link";
import { useLocalePath } from "@/hooks/use-locale";
import {
  BrainCircuitIcon,
  SparklesIcon,
  ShieldCheckIcon,
  ZapIcon,
  CalendarIcon,
  MailIcon,
  MessageSquareIcon,
  ImageIcon,
  CodeIcon,
  GlobeIcon,
  RocketIcon,
  ArrowRightIcon,
  CheckIcon,
  StarIcon,
  PlayIcon,
  ChevronDownIcon,
  BarChart3Icon,
  UsersIcon,
  ClockIcon,
  MousePointerClickIcon,
  SendIcon,
  BotIcon,
  Wand2Icon,
  EyeIcon,
  HeartIcon,
  TrendingUpIcon,
  LockIcon,
  LayersIcon,
} from "lucide-react";

// ─── Animated Counter ─────────────────────────────────────────────────────────

function Counter({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  useEffect(() => {
    if (!isInView) return;
    let current = 0;
    const step = target / 50;
    const timer = setInterval(() => {
      current += step;
      if (current >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(current));
    }, 40);
    return () => clearInterval(timer);
  }, [isInView, target]);
  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

// ─── Typewriter ───────────────────────────────────────────────────────────────

function Typewriter({ texts }: { texts: string[] }) {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = texts[index];
    const timeout = setTimeout(() => {
      if (!deleting) {
        setText(current.slice(0, text.length + 1));
        if (text.length === current.length) setTimeout(() => setDeleting(true), 2000);
      } else {
        setText(current.slice(0, text.length - 1));
        if (text.length === 0) { setDeleting(false); setIndex((index + 1) % texts.length); }
      }
    }, deleting ? 30 : 80);
    return () => clearTimeout(timeout);
  }, [text, deleting, index, texts]);

  return (
    <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
      {text}<span className="animate-pulse text-violet-400">|</span>
    </span>
  );
}

// ─── Floating Orb ─────────────────────────────────────────────────────────────

function Orb({ size, color, x, y, delay }: { size: number; color: string; x: string; y: string; delay: number }) {
  return (
    <motion.div
      className="absolute rounded-full blur-3xl pointer-events-none"
      style={{ width: size, height: size, left: x, top: y, background: color }}
      animate={{ y: [0, -25, 0, 25, 0], x: [0, 15, 0, -15, 0] }}
      transition={{ duration: 8 + delay, repeat: Infinity, ease: "easeInOut", delay }}
    />
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.section
      ref={ref}
      id={id}
      initial={{ opacity: 0, y: 50 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

// ─── AI Demo Simulation ───────────────────────────────────────────────────────

function AiDemoSection() {
  const [step, setStep] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (!isInView) return;
    const timers = [
      setTimeout(() => setStep(1), 800),
      setTimeout(() => setStep(2), 2200),
      setTimeout(() => setStep(3), 3800),
      setTimeout(() => setStep(4), 5500),
    ];
    return () => timers.forEach(clearTimeout);
  }, [isInView]);

  const messages = [
    { role: "user", text: "Planifie une réunion avec l'équipe marketing demain à 14h" },
    { role: "ai", text: "Réunion créée pour demain 14h00. J'ai envoyé les invitations à Sofia, Karim et Nadia. Ordre du jour ajouté au calendrier." },
    { role: "user", text: "Envoie un résumé du rapport Q4 à toute l'équipe" },
    { role: "ai", text: "J'ai analysé le rapport (24 pages), créé un résumé en 5 points clés et envoyé par email à 12 membres. Temps : 3.2 secondes." },
  ];

  return (
    <div ref={ref} className="relative max-w-2xl mx-auto">
      {/* Terminal window */}
      <div className="rounded-2xl border border-white/10 bg-black/60 backdrop-blur-xl overflow-hidden shadow-2xl shadow-violet-500/10">
        {/* Title bar */}
        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-white/5">
          <div className="flex gap-1.5">
            <div className="h-3 w-3 rounded-full bg-red-500/80" />
            <div className="h-3 w-3 rounded-full bg-amber-500/80" />
            <div className="h-3 w-3 rounded-full bg-green-500/80" />
          </div>
          <div className="flex-1 text-center">
            <span className="text-[10px] text-white/30 font-mono">jaido-super-agent — conversation</span>
          </div>
        </div>

        {/* Messages */}
        <div className="p-6 space-y-4 min-h-[300px]">
          {messages.map((msg, i) => (
            step > i && (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 15, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.4 }}
                className={`flex gap-3 ${msg.role === "user" ? "" : ""}`}
              >
                <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${msg.role === "user" ? "bg-blue-500/20" : "bg-gradient-to-br from-violet-500 to-purple-600"}`}>
                  {msg.role === "user" ? <UsersIcon className="h-4 w-4 text-blue-400" /> : <BrainCircuitIcon className="h-4 w-4 text-white" />}
                </div>
                <div className={`flex-1 rounded-xl px-4 py-3 text-sm leading-relaxed ${msg.role === "user" ? "bg-white/5 text-white/80" : "bg-violet-500/10 border border-violet-500/20 text-white/90"}`}>
                  {msg.text}
                  {msg.role === "ai" && (
                    <div className="flex items-center gap-1 mt-2"><CheckIcon className="h-3 w-3 text-emerald-400" /><span className="text-[10px] text-emerald-400">Terminé</span></div>
                  )}
                </div>
              </motion.div>
            )
          ))}
          {step < 4 && step > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <BrainCircuitIcon className="h-4 w-4 text-white" />
              </div>
              <div className="flex items-center gap-1 px-4 py-3">
                {[0, 1, 2].map(i => (
                  <motion.div key={i} animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                    className="h-2 w-2 rounded-full bg-violet-400/60" />
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Testimonial Card ─────────────────────────────────────────────────────────

function TestimonialCard({ name, role, text, delay }: { name: string; role: string; text: string; delay: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-30px" });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 30 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ delay, duration: 0.6 }}
      className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-6 hover:bg-white/8 transition-all">
      <div className="flex gap-1 mb-4">{[0,1,2,3,4].map(i => <StarIcon key={i} className="h-4 w-4 text-amber-400 fill-amber-400" />)}</div>
      <p className="text-sm text-white/70 leading-relaxed mb-4">&quot;{text}&quot;</p>
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-xs font-bold text-white">
          {name.split(" ").map(n => n[0]).join("")}
        </div>
        <div>
          <p className="text-sm font-semibold text-white">{name}</p>
          <p className="text-xs text-white/40">{role}</p>
        </div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN LANDING PAGE V2
// ═══════════════════════════════════════════════════════════════════════════════

export default function LandingPageV2() {
  const localePath = useLocalePath();
  const { scrollYProgress } = useScroll();
  const heroY = useTransform(scrollYProgress, [0, 0.2], [0, -80]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="min-h-screen bg-[#08080d] text-white overflow-x-hidden selection:bg-violet-500/30">

      {/* ── NAVBAR ─────────────────────────────────────────────────── */}
      <motion.nav initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}
        className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-[#08080d]/70 backdrop-blur-2xl">
        <div className="mx-auto max-w-7xl flex items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ duration: 6, repeat: Infinity }}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/20">
              <BrainCircuitIcon className="h-4.5 w-4.5 text-white" />
            </motion.div>
            <span className="text-lg font-bold tracking-tight">Jaido</span>
            <span className="text-[10px] text-violet-400 font-medium bg-violet-500/10 rounded-full px-2 py-0.5">AI</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-[13px] text-white/50">
            <a href="#how" className="hover:text-white transition-colors">Comment ça marche</a>
            <a href="#features" className="hover:text-white transition-colors">Fonctions</a>
            <a href="#demo" className="hover:text-white transition-colors">Démo</a>
            <a href="#pricing" className="hover:text-white transition-colors">Tarifs</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href={localePath("/dashboard/admin-login")} className="text-[13px] text-white/50 hover:text-white transition-colors hidden sm:block">Connexion</Link>
            <Link href={localePath("/dashboard/admin-login")}
              className="rounded-full bg-gradient-to-r from-violet-500 to-purple-600 px-5 py-2 text-[13px] font-semibold hover:shadow-lg hover:shadow-violet-500/25 transition-all hover:-translate-y-0.5">
              Essai gratuit
            </Link>
          </div>
        </div>
      </motion.nav>

      {/* ── HERO ───────────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center pt-20 overflow-hidden">
        <div className="absolute inset-0">
          <Orb size={500} color="rgba(139,92,246,0.1)" x="0%" y="10%" delay={0} />
          <Orb size={400} color="rgba(59,130,246,0.07)" x="70%" y="0%" delay={2} />
          <Orb size={300} color="rgba(236,72,153,0.06)" x="50%" y="60%" delay={4} />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(139,92,246,0.05),transparent_70%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:80px_80px]" />
        </div>

        <motion.div style={{ y: heroY }} className="relative z-10 mx-auto max-w-7xl px-6 w-full grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left */}
          <div>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
              className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/5 px-4 py-1.5 mb-8">
              <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 2, repeat: Infinity }}
                className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-[11px] font-medium text-white/60">Votre secrétaire IA — toujours en ligne</span>
            </motion.div>

            <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.8 }}
              className="text-[3.2rem] sm:text-6xl lg:text-[4.5rem] font-bold leading-[1.05] tracking-tight mb-6">
              Déléguez.{" "}
              <br className="hidden sm:block" />
              <Typewriter texts={["Automatisez.", "Simplifiez.", "Accélérez.", "Dominez."]} />
            </motion.h1>

            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }}
              className="max-w-lg text-base text-white/40 mb-10 leading-relaxed">
              Jaido est votre assistant IA qui gère réunions, emails, tâches et workflows.
              Il travaille 24/7, ne dort jamais et coûte moins qu&apos;un café par jour.
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5 }}
              className="flex flex-col sm:flex-row gap-3 mb-12">
              <Link href={localePath("/dashboard/admin-login")}
                className="group relative flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-purple-600 px-8 py-3.5 text-sm font-bold shadow-2xl shadow-violet-500/20 hover:shadow-violet-500/40 transition-all hover:-translate-y-0.5 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <span className="relative">Commencer gratuitement</span>
                <ArrowRightIcon className="relative h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <button className="flex items-center justify-center gap-2 rounded-full border border-white/10 px-8 py-3.5 text-sm font-medium hover:bg-white/5 transition-all">
                <PlayIcon className="h-3.5 w-3.5" /> Voir en 2 min
              </button>
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}
              className="flex gap-8">
              {[
                { icon: UsersIcon, value: "12K+", label: "Utilisateurs" },
                { icon: ZapIcon, value: "2M+", label: "Tâches auto." },
                { icon: StarIcon, value: "4.9", label: "Note" },
              ].map((s, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-white/5 flex items-center justify-center">
                    <s.icon className="h-3.5 w-3.5 text-white/40" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{s.value}</p>
                    <p className="text-[10px] text-white/30">{s.label}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right — Holographic AI Agent */}
          <div className="relative flex items-center justify-center">
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.6, duration: 1.2, type: "spring" }}
              className="relative">

              {/* Hologram base glow */}
              <motion.div animate={{ scale: [1, 1.15, 1], opacity: [0.2, 0.4, 0.2] }} transition={{ duration: 5, repeat: Infinity }}
                className="absolute inset-[-60px] rounded-full bg-gradient-to-br from-violet-500/15 via-purple-500/10 to-cyan-500/15 blur-3xl" />

              {/* Hologram rings */}
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                className="absolute inset-[-50px] rounded-full border border-violet-500/10">
                <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 2, repeat: Infinity }}
                  className="absolute -top-1 left-1/2 h-2.5 w-2.5 rounded-full bg-violet-400 shadow-lg shadow-violet-400/60" />
              </motion.div>
              <motion.div animate={{ rotate: -360 }} transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
                className="absolute inset-[-90px] rounded-full border border-cyan-500/5">
                <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 2.5, repeat: Infinity }}
                  className="absolute top-1/2 -right-1 h-2 w-2 rounded-full bg-pink-400 shadow-lg shadow-pink-400/60" />
              </motion.div>

              {/* Main Agent — Floating */}
              <motion.div animate={{ y: [0, -15, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>

                {/* Head */}
                <div className="relative w-72 h-[340px] flex flex-col items-center">
                  {/* Face */}
                  <div className="relative z-10">
                    <div className="w-40 h-40 rounded-full bg-gradient-to-b from-[#12122a] to-[#0c0c1a] border border-violet-500/15 flex items-center justify-center shadow-2xl shadow-violet-500/10 relative overflow-hidden">
                      {/* Ambient light */}
                      <div className="absolute inset-0 bg-gradient-to-tr from-violet-500/5 via-transparent to-cyan-500/5" />

                      {/* Visor — Gradient glasses */}
                      <motion.div animate={{ scale: [1, 1.02, 1] }} transition={{ duration: 3, repeat: Infinity }}
                        className="relative w-[120px] h-[48px] rounded-2xl overflow-hidden shadow-xl shadow-purple-500/20"
                        style={{ background: "linear-gradient(135deg, #f97316, #ec4899, #8b5cf6, #3b82f6, #06b6d4)" }}>
                        {/* Shine */}
                        <motion.div animate={{ x: ["-100%", "250%"] }} transition={{ duration: 3, repeat: Infinity, repeatDelay: 3, ease: "easeInOut" }}
                          className="absolute inset-0 w-1/4 bg-gradient-to-r from-transparent via-white/50 to-transparent skew-x-12" />
                        {/* Eyes */}
                        <div className="absolute inset-0 flex items-center justify-center gap-10">
                          <motion.div animate={{ scale: [1, 1.3, 1], opacity: [0.8, 1, 0.8] }} transition={{ duration: 3, repeat: Infinity }}
                            className="w-3.5 h-4 rounded-full bg-white shadow-lg shadow-white/50" />
                          <motion.div animate={{ scale: [1, 1.3, 1], opacity: [0.8, 1, 0.8] }} transition={{ duration: 3, repeat: Infinity, delay: 0.2 }}
                            className="w-3.5 h-4 rounded-full bg-white shadow-lg shadow-white/50" />
                        </div>
                      </motion.div>

                      {/* Smile */}
                      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-8 h-4 border-b-2 border-white/10 rounded-b-full" />
                    </div>

                    {/* Top indicator */}
                    <motion.div animate={{ opacity: [0.4, 1, 0.4], boxShadow: ["0 0 10px rgba(139,92,246,0.3)", "0 0 25px rgba(139,92,246,0.6)", "0 0 10px rgba(139,92,246,0.3)"] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="absolute -top-3 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center">
                      <SparklesIcon className="h-3 w-3 text-white" />
                    </motion.div>
                  </div>

                  {/* Neck */}
                  <div className="w-6 h-4 bg-gradient-to-b from-[#12122a] to-[#0e0e1e] -mt-1 z-0" />

                  {/* Body */}
                  <div className="relative -mt-1 z-0">
                    <div className="w-48 h-[150px] rounded-[2rem] bg-gradient-to-b from-[#12122a] to-[#0a0a14] border border-violet-500/10 flex items-start justify-center pt-6 shadow-2xl">
                      {/* Chest core */}
                      <motion.div animate={{ opacity: [0.5, 1, 0.5], scale: [0.95, 1.05, 0.95] }} transition={{ duration: 3, repeat: Infinity }}
                        className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-xl shadow-violet-500/30">
                        <BrainCircuitIcon className="h-7 w-7 text-white" />
                      </motion.div>
                      {/* Body lines */}
                      <div className="absolute bottom-4 left-6 right-6 space-y-1.5">
                        <div className="h-px bg-gradient-to-r from-transparent via-violet-500/15 to-transparent" />
                        <div className="h-px bg-gradient-to-r from-transparent via-violet-500/10 to-transparent" />
                      </div>
                    </div>

                    {/* Arms */}
                    <motion.div animate={{ rotate: [-3, 5, -3] }} transition={{ duration: 5, repeat: Infinity }}
                      className="absolute -left-7 top-3 w-7 h-[90px] rounded-full bg-gradient-to-b from-[#12122a] to-[#0e0e1e] border border-violet-500/5" />
                    <motion.div animate={{ rotate: [3, -5, 3] }} transition={{ duration: 5, repeat: Infinity }}
                      className="absolute -right-7 top-3 w-7 h-[90px] rounded-full bg-gradient-to-b from-[#12122a] to-[#0e0e1e] border border-violet-500/5" />
                  </div>

                  {/* "Super Agent" badge */}
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5, type: "spring" }}
                    className="absolute -top-8 left-1/2 -translate-x-1/2">
                    <div className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-500/20 to-purple-500/20 backdrop-blur-xl border border-violet-500/30 px-5 py-2 shadow-2xl shadow-violet-500/10">
                      <BrainCircuitIcon className="h-3.5 w-3.5 text-violet-400" />
                      <span className="text-[11px] font-bold bg-gradient-to-r from-violet-300 to-purple-300 bg-clip-text text-transparent">SUPER AGENT</span>
                    </div>
                  </motion.div>
                </div>

                {/* Floating capability tags */}
                {mounted && (
                  <>
                    {/* Left tags */}
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.1 }}
                      className="absolute" style={{ left: -15, top: 30 }}>
                      <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 0.3 }}>
                        <div className="flex items-center gap-2 rounded-xl bg-white/[0.03] backdrop-blur border border-white/[0.06] px-3 py-2">
                          <span className="text-base">{"📅"}</span>
                          <div><p className="text-[9px] font-bold text-white/70 tracking-wider">PLANNING</p><p className="text-[8px] text-white/30">Auto</p></div>
                        </div>
                      </motion.div>
                    </motion.div>
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.4 }}
                      className="absolute" style={{ left: -5, top: 130 }}>
                      <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 0.9 }}>
                        <div className="flex items-center gap-2 rounded-xl bg-white/[0.03] backdrop-blur border border-white/[0.06] px-3 py-2">
                          <span className="text-base">{"✉️"}</span>
                          <div><p className="text-[9px] font-bold text-white/70 tracking-wider">EMAILS</p><p className="text-[8px] text-white/30">Smart</p></div>
                        </div>
                      </motion.div>
                    </motion.div>
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.7 }}
                      className="absolute" style={{ left: 10, top: 230 }}>
                      <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 1.5 }}>
                        <div className="flex items-center gap-2 rounded-xl bg-white/[0.03] backdrop-blur border border-white/[0.06] px-3 py-2">
                          <span className="text-base">{"⚡"}</span>
                          <div><p className="text-[9px] font-bold text-white/70 tracking-wider">WORKFLOWS</p><p className="text-[8px] text-white/30">24/7</p></div>
                        </div>
                      </motion.div>
                    </motion.div>
                    {/* Right tags */}
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.2 }}
                      className="absolute" style={{ right: -15, top: 20 }}>
                      <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}>
                        <div className="flex items-center gap-2 rounded-xl bg-white/[0.03] backdrop-blur border border-white/[0.06] px-3 py-2">
                          <span className="text-base">{"🎨"}</span>
                          <div><p className="text-[9px] font-bold text-white/70 tracking-wider">CRÉATIF</p><p className="text-[8px] text-white/30">DALL-E</p></div>
                        </div>
                      </motion.div>
                    </motion.div>
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.5 }}
                      className="absolute" style={{ right: -5, top: 120 }}>
                      <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 1.1 }}>
                        <div className="flex items-center gap-2 rounded-xl bg-white/[0.03] backdrop-blur border border-white/[0.06] px-3 py-2">
                          <span className="text-base">{"💬"}</span>
                          <div><p className="text-[9px] font-bold text-white/70 tracking-wider">CHAT</p><p className="text-[8px] text-white/30">GPT-4o</p></div>
                        </div>
                      </motion.div>
                    </motion.div>
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.8 }}
                      className="absolute" style={{ right: 10, top: 220 }}>
                      <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 1.7 }}>
                        <div className="flex items-center gap-2 rounded-xl bg-white/[0.03] backdrop-blur border border-white/[0.06] px-3 py-2">
                          <span className="text-base">{"🔒"}</span>
                          <div><p className="text-[9px] font-bold text-white/70 tracking-wider">SÉCURISÉ</p><p className="text-[8px] text-white/30">99.9%</p></div>
                        </div>
                      </motion.div>
                    </motion.div>
                  </>
                )}

                {/* Sparkle particles */}
                {mounted && [0,1,2,3,4,5,6,7].map(i => (
                  <motion.div key={i}
                    animate={{ y: [0, -30 - i*5, 0], opacity: [0, 0.6, 0], scale: [0.5, 1, 0.5] }}
                    transition={{ duration: 2 + i*0.2, repeat: Infinity, delay: i*0.4 }}
                    className="absolute" style={{ left: `${15 + i*10}%`, top: `${20 + (i%4)*18}%` }}>
                    <SparklesIcon className="h-2.5 w-2.5 text-violet-400/40" />
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
          <span className="text-[10px] text-white/20">Scroll</span>
          <ChevronDownIcon className="h-4 w-4 text-white/20" />
        </motion.div>
      </section>

      {/* ── HOW IT WORKS ───────────────────────────────────────────── */}
      <Section id="how" className="py-32 px-6">
        <div className="mx-auto max-w-5xl text-center mb-16">
          <span className="text-violet-400 text-xs font-semibold tracking-[0.2em] uppercase">Comment ça marche</span>
          <h2 className="text-4xl lg:text-5xl font-bold mt-4 mb-4">Trois étapes. C&apos;est tout.</h2>
          <p className="text-white/40 max-w-lg mx-auto">Pas de configuration complexe. Parlez à Jaido comme à un collègue.</p>
        </div>
        <div className="mx-auto max-w-4xl grid grid-cols-1 gap-8 md:grid-cols-3">
          {[
            { step: "01", icon: MousePointerClickIcon, title: "Demandez", desc: "Dites ce que vous voulez en langage naturel. Jaido comprend le contexte.", color: "from-blue-500 to-cyan-500" },
            { step: "02", icon: BrainCircuitIcon, title: "L'IA agit", desc: "Jaido exécute : emails, planning, rapports, modération, code.", color: "from-violet-500 to-purple-500" },
            { step: "03", icon: CheckIcon, title: "C'est fait", desc: "Résultat livré en secondes. Vous validez ou l'IA continue.", color: "from-emerald-500 to-green-500" },
          ].map((item, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.15 }}
              className="relative text-center group">
              <div className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${item.color} shadow-lg group-hover:scale-110 transition-transform`}>
                <item.icon className="h-7 w-7 text-white" />
              </div>
              <span className="text-[10px] font-bold text-white/20 tracking-widest">{item.step}</span>
              <h3 className="text-xl font-bold mt-1 mb-2 text-white">{item.title}</h3>
              <p className="text-sm text-white/40 leading-relaxed">{item.desc}</p>
              {i < 2 && <div className="hidden md:block absolute top-8 -right-4 w-8 border-t border-dashed border-white/10" />}
            </motion.div>
          ))}
        </div>
      </Section>

      {/* ── FEATURES ───────────────────────────────────────────────── */}
      <Section id="features" className="py-32 px-6 relative">
        <div className="absolute inset-0"><Orb size={400} color="rgba(139,92,246,0.06)" x="80%" y="20%" delay={1} /></div>
        <div className="relative mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <span className="text-pink-400 text-xs font-semibold tracking-[0.2em] uppercase">Superpowers</span>
            <h2 className="text-4xl lg:text-5xl font-bold mt-4 mb-4">Tout ce que fait votre agent</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: CalendarIcon, title: "Planning intelligent", desc: "Planifie réunions, détecte les conflits, envoie les invitations.", color: "bg-gradient-to-br from-blue-500 to-cyan-500" },
              { icon: MailIcon, title: "Emails automatiques", desc: "Rédige, envoie et trie vos emails. Ton professionnel adapté.", color: "bg-gradient-to-br from-emerald-500 to-teal-500" },
              { icon: Wand2Icon, title: "Automatisations", desc: "Workflows sans code. If this then that, mais en 100x plus puissant.", color: "bg-gradient-to-br from-violet-500 to-purple-500" },
              { icon: MessageSquareIcon, title: "Chat IA avancé", desc: "GPT-4o, Claude, Mistral — le meilleur modèle pour chaque tâche.", color: "bg-gradient-to-br from-amber-500 to-orange-500" },
              { icon: ImageIcon, title: "Génération d'images", desc: "DALL-E 3 intégré. Créez des visuels en une phrase.", color: "bg-gradient-to-br from-pink-500 to-rose-500" },
              { icon: CodeIcon, title: "Assistant code", desc: "Debug, refactor, explique. Codestral et GPT-4o à votre service.", color: "bg-gradient-to-br from-green-500 to-emerald-500" },
              { icon: ShieldCheckIcon, title: "Modération IA", desc: "Détecte spam, contenu toxique et NSFW automatiquement.", color: "bg-gradient-to-br from-red-500 to-orange-500" },
              { icon: GlobeIcon, title: "Multi-langues", desc: "FR, EN, AR, ES, DE — traduction instantanée bidirectionnelle.", color: "bg-gradient-to-br from-indigo-500 to-blue-500" },
            ].map((f, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
                className="group rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 hover:bg-white/[0.05] transition-all duration-300 hover:-translate-y-1">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${f.color} mb-3 group-hover:scale-110 transition-transform`}>
                  <f.icon className="h-5 w-5 text-white" />
                </div>
                <h4 className="font-semibold text-white text-sm mb-1">{f.title}</h4>
                <p className="text-xs text-white/40 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ── AI DEMO ────────────────────────────────────────────────── */}
      <Section id="demo" className="py-32 px-6 relative">
        <div className="absolute inset-0"><Orb size={350} color="rgba(16,185,129,0.05)" x="10%" y="30%" delay={3} /></div>
        <div className="relative mx-auto max-w-5xl">
          <div className="text-center mb-16">
            <span className="text-emerald-400 text-xs font-semibold tracking-[0.2em] uppercase">En action</span>
            <h2 className="text-4xl lg:text-5xl font-bold mt-4 mb-4">Voyez votre agent travailler</h2>
            <p className="text-white/40 max-w-md mx-auto">Une conversation réelle. Demandez. L&apos;IA exécute en temps réel.</p>
          </div>
          <AiDemoSection />
        </div>
      </Section>

      {/* ── TESTIMONIALS ───────────────────────────────────────────── */}
      <Section className="py-32 px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <span className="text-amber-400 text-xs font-semibold tracking-[0.2em] uppercase">Témoignages</span>
            <h2 className="text-4xl lg:text-5xl font-bold mt-4 mb-4">Ils nous font confiance</h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <TestimonialCard name="Sofia Martin" role="CEO @ TechVibe" text="Jaido a remplacé 3 outils. Mon équipe gagne 2h par jour. L'IA de modération est incroyable." delay={0} />
            <TestimonialCard name="Karim Benzaoui" role="CTO @ DataFlow" text="L'assistant code est bluffant. Il comprend notre codebase et propose des refactors pertinents." delay={0.1} />
            <TestimonialCard name="Nadia Boukhris" role="Head of Ops @ ScaleUp" text="Les automatisations ont transformé nos processus. Ce qui prenait 3h se fait en 3 secondes." delay={0.2} />
          </div>
        </div>
      </Section>

      {/* ── PRICING ────────────────────────────────────────────────── */}
      <Section id="pricing" className="py-32 px-6 relative">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-16">
            <span className="text-cyan-400 text-xs font-semibold tracking-[0.2em] uppercase">Tarifs</span>
            <h2 className="text-4xl lg:text-5xl font-bold mt-4 mb-4">Moins qu&apos;un café par jour</h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              { name: "Starter", price: "9€", features: ["3 000 requêtes AI/mois", "3 workspaces", "5 Agents IA", "5 Go stockage", "Support email"], popular: false },
              { name: "Pro", price: "29€", features: ["Requêtes illimitées", "10 workspaces", "10 Agents IA", "25 Go stockage", "Support prioritaire", "API Access"], popular: true },
              { name: "Enterprise", price: "99€", features: ["Tout illimité", "Workspaces illimités", "Agents personnalisés", "100 Go stockage", "SLA 99.99%", "Account Manager"], popular: false },
            ].map((plan, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className={`relative rounded-2xl border p-8 ${plan.popular ? "border-violet-500/40 bg-gradient-to-b from-violet-500/10 to-transparent scale-[1.02]" : "border-white/[0.06] bg-white/[0.02]"}`}>
                {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2"><span className="rounded-full bg-gradient-to-r from-violet-500 to-purple-500 px-4 py-1 text-[10px] font-bold text-white shadow-lg shadow-violet-500/20">Populaire</span></div>}
                <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                <div className="mt-3 mb-6"><span className="text-4xl font-bold text-white">{plan.price}</span><span className="text-white/40 text-sm">/mois</span></div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((f, j) => <li key={j} className="flex items-center gap-2 text-sm text-white/60"><CheckIcon className="h-4 w-4 text-emerald-400 flex-shrink-0" />{f}</li>)}
                </ul>
                <Link href={localePath("/dashboard/admin-login")} className={`block text-center rounded-full py-3 text-sm font-bold transition-all ${plan.popular ? "bg-gradient-to-r from-violet-500 to-purple-500 text-white hover:shadow-lg hover:shadow-violet-500/25" : "bg-white/5 text-white hover:bg-white/10"}`}>
                  Commencer
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ── FINAL CTA ──────────────────────────────────────────────── */}
      <Section className="py-32 px-6 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-gradient-to-r from-violet-500/15 to-pink-500/15 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-3xl text-center">
          <motion.div animate={{ rotate: [0, 3, -3, 0] }} transition={{ duration: 5, repeat: Infinity }}
            className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500 to-purple-600 mb-8 shadow-2xl shadow-violet-500/30">
            <RocketIcon className="h-9 w-9 text-white" />
          </motion.div>
          <h2 className="text-4xl lg:text-5xl font-bold mb-4">Votre agent vous attend</h2>
          <p className="text-white/40 text-lg mb-8 max-w-md mx-auto">Rejoignez 12 000+ professionnels qui ont délégué leur quotidien à l&apos;IA.</p>
          <Link href={localePath("/dashboard/admin-login")}
            className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-purple-600 px-10 py-4 text-lg font-bold shadow-2xl shadow-violet-500/20 hover:shadow-violet-500/40 transition-all hover:-translate-y-0.5">
            Créer mon agent gratuitement
            <ArrowRightIcon className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </Section>

      {/* ── FOOTER ─────────────────────────────────────────────────── */}
      <footer className="border-t border-white/5 py-10 px-6">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-600">
              <BrainCircuitIcon className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-bold text-sm">Jaido</span>
            <span className="text-white/20 text-xs">© 2026</span>
          </div>
          <div className="flex items-center gap-6 text-xs text-white/30">
            <a href="#" className="hover:text-white transition-colors">Confidentialité</a>
            <a href="#" className="hover:text-white transition-colors">CGU</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
            <a href="#" className="hover:text-white transition-colors">Blog</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
