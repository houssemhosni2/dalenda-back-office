"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useInView } from "motion/react";
import Link from "next/link";
import { useLocalePath } from "@/hooks/use-locale";
import {
  SparklesIcon,
  HeartIcon,
  ArrowRightIcon,
  CheckIcon,
  StarIcon,
  PlayIcon,
  ChevronDownIcon,
  CalendarIcon,
  MailIcon,
  ClockIcon,
  SunIcon,
  MoonIcon,
  SmileIcon,
  UsersIcon,
  ShieldCheckIcon,
  MessageSquareIcon,
  BrainCircuitIcon,
} from "lucide-react";

// ─── Palette: Deep Night + Warm Amber/Rose ────────────────────────────────────
// BG: #06060B   Accent: amber-400, orange-400, rose-400
// Mask gradient: violet→magenta→amber→orange

// ─── Typewriter ───────────────────────────────────────────────────────────────

function Typewriter({ texts }: { texts: string[] }) {
  const [idx, setIdx] = useState(0);
  const [text, setText] = useState("");
  const [del, setDel] = useState(false);
  useEffect(() => {
    const cur = texts[idx];
    const t = setTimeout(() => {
      if (!del) {
        setText(cur.slice(0, text.length + 1));
        if (text.length === cur.length) setTimeout(() => setDel(true), 2800);
      } else {
        setText(cur.slice(0, text.length - 1));
        if (text.length === 0) { setDel(false); setIdx((idx + 1) % texts.length); }
      }
    }, del ? 25 : 70);
    return () => clearTimeout(t);
  }, [text, del, idx, texts]);
  return <span className="bg-gradient-to-r from-amber-300 via-rose-400 to-violet-400 bg-clip-text text-transparent">{text}<span className="animate-pulse text-amber-300/60">|</span></span>;
}

// ─── Reveal on scroll ─────────────────────────────────────────────────────────

function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 35 }} animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>
      {children}
    </motion.div>
  );
}

// ─── Ambient Glow ─────────────────────────────────────────────────────────────

function Glow({ size, color, x, y, dur }: { size: number; color: string; x: string; y: string; dur: number }) {
  return (
    <motion.div className="absolute rounded-full pointer-events-none" style={{ width: size, height: size, left: x, top: y, background: color, filter: "blur(120px)" }}
      animate={{ scale: [1, 1.08, 1], opacity: [0.6, 1, 0.6] }}
      transition={{ duration: dur, repeat: Infinity, ease: "easeInOut" }} />
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  LANDING V2 — CINEMATIC HUMAN AI
// ═══════════════════════════════════════════════════════════════════════════════

export default function LandingV2() {
  const localePath = useLocalePath();
  const { scrollYProgress } = useScroll();
  const heroScale = useTransform(scrollYProgress, [0, 0.1], [1, 0.98]);
  const heroOp = useTransform(scrollYProgress, [0, 0.1], [1, 0.7]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="min-h-screen bg-[#06060B] text-white overflow-x-hidden selection:bg-amber-400/20">

      {/* ── NAV ────────────────────────────────────────────────────── */}
      <motion.nav initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }}
        className="fixed top-0 inset-x-0 z-50 bg-[#06060B]/50 backdrop-blur-2xl border-b border-white/[0.02]">
        <div className="mx-auto max-w-6xl flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-amber-400 to-rose-500 flex items-center justify-center shadow-lg shadow-amber-500/15">
              <BrainCircuitIcon className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold tracking-tight">Jaido</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-[13px] text-white/30">
            <a href="#story" className="hover:text-white/80 transition-colors duration-500">Histoire</a>
            <a href="#benefits" className="hover:text-white/80 transition-colors duration-500">Avantages</a>
            <a href="#voices" className="hover:text-white/80 transition-colors duration-500">Voix</a>
          </div>
          <Link href={localePath("/dashboard/admin-login")}
            className="rounded-full bg-white/[0.06] border border-white/[0.08] px-5 py-2 text-[13px] font-medium hover:bg-white/[0.1] transition-all">
            Rencontrer Jaido
          </Link>
        </div>
      </motion.nav>

      {/* ══════════════════════════════════════════════════════════════
          HERO — Cinematic Human Portrait with AI Mask
      ══════════════════════════════════════════════════════════════ */}
      <motion.section style={{ scale: heroScale, opacity: heroOp }}
        className="relative min-h-screen flex items-center justify-center pt-16 overflow-hidden">

        {/* Ambient lighting */}
        <div className="absolute inset-0">
          <Glow size={700} color="rgba(251,146,60,0.04)" x="-10%" y="5%" dur={8} />
          <Glow size={500} color="rgba(139,92,246,0.035)" x="65%" y="-5%" dur={10} />
          <Glow size={400} color="rgba(244,114,182,0.03)" x="30%" y="55%" dur={12} />
          {/* Vignette */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,#06060B_100%)]" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-6 w-full">
          {/* Top centered text */}
          <div className="text-center mb-16">
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}
              className="text-[12px] text-white/20 tracking-[0.3em] uppercase mb-6">
              Intelligence qui vous ressemble
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 1 }}
              className="text-5xl sm:text-6xl lg:text-[5.5rem] font-bold leading-[1.02] tracking-tight mb-5">
              Votre temps<br/>mérite de{" "}
              <Typewriter texts={["respirer.", "créer.", "rêver.", "vivre."]} />
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}
              className="text-base text-white/25 max-w-lg mx-auto leading-relaxed mb-10">
              Jaido est un compagnon IA qui comprend vos journées, anticipe vos besoins
              et gère l&apos;invisible — pour que chaque minute compte.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.8 }}
              className="flex items-center justify-center gap-4">
              <Link href={localePath("/dashboard/admin-login")}
                className="group relative flex items-center gap-2.5 rounded-full bg-gradient-to-r from-amber-400 via-rose-400 to-violet-500 px-8 py-3.5 text-sm font-bold shadow-2xl shadow-amber-500/10 hover:shadow-amber-500/25 transition-all hover:-translate-y-0.5 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <HeartIcon className="relative h-4 w-4" />
                <span className="relative">Laissez votre temps respirer</span>
              </Link>
              <button className="flex items-center gap-2 text-[13px] text-white/30 hover:text-white/60 transition-colors">
                <div className="h-8 w-8 rounded-full border border-white/10 flex items-center justify-center"><PlayIcon className="h-3 w-3 ml-0.5" /></div>
                2 min
              </button>
            </motion.div>
          </div>

          {/* ── THE PORTRAIT ── */}
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2, duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex justify-center">

            {/* Portrait container — cinematic */}
            <div className="relative w-[340px] h-[420px] sm:w-[400px] sm:h-[480px]">

              {/* Soft back-glow behind face */}
              <motion.div animate={{ opacity: [0.3, 0.6, 0.3], scale: [0.95, 1.05, 0.95] }}
                transition={{ duration: 5, repeat: Infinity }}
                className="absolute top-[10%] left-1/2 -translate-x-1/2 w-[300px] h-[300px] rounded-full"
                style={{ background: "radial-gradient(circle, rgba(251,146,60,0.15), rgba(139,92,246,0.1), transparent 70%)" }} />

              {/* The Human Face — large oval */}
              <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                className="relative flex flex-col items-center pt-6">

                {/* Head shape — realistic proportions */}
                <div className="relative">
                  <div className="w-[180px] h-[220px] sm:w-[200px] sm:h-[240px] rounded-[50%] bg-gradient-to-b from-[#1A1520] via-[#151020] to-[#0D0A14] border border-white/[0.04] flex flex-col items-center justify-center relative overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.5)]">

                    {/* Skin-like warm ambient light on face */}
                    <div className="absolute inset-0 bg-gradient-to-tr from-amber-500/[0.02] via-transparent to-rose-500/[0.02]" />
                    <div className="absolute top-0 inset-x-0 h-1/3 bg-gradient-to-b from-white/[0.01] to-transparent" />

                    {/* Hair suggestion — top of head */}
                    <div className="absolute top-0 inset-x-4 h-16 rounded-t-full bg-gradient-to-b from-[#1E1525]/80 to-transparent" />

                    {/* ════ THE MASK ════ */}
                    {/* Positioned over the eye area — the centerpiece */}
                    <motion.div animate={{ scale: [1, 1.01, 1] }} transition={{ duration: 5, repeat: Infinity }}
                      className="relative w-[150px] sm:w-[165px] h-[55px] sm:h-[60px] rounded-[22px] overflow-hidden -mt-2"
                      style={{ background: "linear-gradient(135deg, #8B5CF6 0%, #D946EF 25%, #F59E0B 50%, #FB923C 75%, #F472B6 100%)", boxShadow: "0 8px 32px rgba(139,92,246,0.2), 0 4px 16px rgba(251,146,60,0.15), inset 0 1px 0 rgba(255,255,255,0.1)" }}>

                      {/* Glass reflection on mask */}
                      <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-transparent h-1/2" />

                      {/* Breathing light */}
                      <motion.div animate={{ opacity: [0.1, 0.3, 0.1] }}
                        transition={{ duration: 4, repeat: Infinity }}
                        className="absolute inset-0 bg-gradient-to-r from-violet-400/10 via-amber-300/10 to-rose-400/10" />

                      {/* Premium shine sweep */}
                      <motion.div animate={{ x: ["-120%", "350%"] }}
                        transition={{ duration: 5, repeat: Infinity, repeatDelay: 5, ease: [0.4, 0, 0.2, 1] }}
                        className="absolute inset-0 w-1/6 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12" />

                      {/* Eyes — human-like, calm, intelligent */}
                      <div className="absolute inset-0 flex items-center justify-center gap-12 sm:gap-14">
                        <div className="relative">
                          <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 5, repeat: Infinity }}
                            className="w-[14px] h-[16px] sm:w-4 sm:h-[18px] rounded-full bg-white shadow-[0_0_15px_rgba(255,255,255,0.4)]" />
                          {/* Iris dot */}
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-400/60" />
                        </div>
                        <div className="relative">
                          <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 5, repeat: Infinity, delay: 0.3 }}
                            className="w-[14px] h-[16px] sm:w-4 sm:h-[18px] rounded-full bg-white shadow-[0_0_15px_rgba(255,255,255,0.4)]" />
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-400/60" />
                        </div>
                      </div>
                    </motion.div>

                    {/* Nose — subtle line */}
                    <div className="w-px h-5 bg-gradient-to-b from-white/[0.04] to-transparent mt-3" />

                    {/* Lips — gentle smile */}
                    <div className="mt-1 w-10 h-[5px] rounded-full bg-gradient-to-r from-transparent via-rose-400/[0.08] to-transparent" />
                    <div className="mt-0.5 w-7 h-[3px] border-b border-white/[0.04] rounded-b-full" />
                  </div>

                  {/* Ear suggestions */}
                  <div className="absolute top-[35%] -left-2 w-4 h-8 rounded-l-full bg-[#151020] border-l border-white/[0.02]" />
                  <div className="absolute top-[35%] -right-2 w-4 h-8 rounded-r-full bg-[#151020] border-r border-white/[0.02]" />
                </div>

                {/* Neck + Shoulders */}
                <div className="relative -mt-1">
                  <div className="w-10 h-6 bg-gradient-to-b from-[#151020] to-[#0E0B16] mx-auto" />
                  <div className="w-[220px] sm:w-[260px] h-[100px] rounded-t-[60%] bg-gradient-to-b from-[#12101E] to-[#0A0810] border-t border-x border-white/[0.02] -mt-1" >
                    {/* Collar detail */}
                    <div className="absolute top-6 left-1/2 -translate-x-1/2 w-12 h-px bg-gradient-to-r from-transparent via-amber-400/[0.08] to-transparent" />
                  </div>
                </div>
              </motion.div>

              {/* ── Floating UI Elements around portrait ── */}
              {mounted && (
                <>
                  {/* Left side */}
                  <motion.div initial={{ opacity: 0, x: -25 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.2, duration: 0.8 }}
                    className="absolute left-[-80px] sm:left-[-100px] top-[15%]">
                    <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 5, repeat: Infinity }}>
                      <div className="rounded-2xl bg-white/[0.025] backdrop-blur-xl border border-white/[0.04] px-4 py-2.5 shadow-2xl">
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 rounded-lg bg-amber-500/10 flex items-center justify-center"><CalendarIcon className="h-3 w-3 text-amber-400" /></div>
                          <div><p className="text-[9px] text-white/50 font-medium">Réunion 14h</p><p className="text-[8px] text-white/20">Déplacée automatiquement</p></div>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, x: -25 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.6, duration: 0.8 }}
                    className="absolute left-[-60px] sm:left-[-80px] top-[45%]">
                    <motion.div animate={{ y: [0, -3, 0] }} transition={{ duration: 4, repeat: Infinity, delay: 0.8 }}>
                      <div className="rounded-2xl bg-white/[0.025] backdrop-blur-xl border border-white/[0.04] px-4 py-2.5 shadow-2xl">
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 rounded-lg bg-emerald-500/10 flex items-center justify-center"><CheckIcon className="h-3 w-3 text-emerald-400" /></div>
                          <div><p className="text-[9px] text-white/50 font-medium">12 emails traités</p><p className="text-[8px] text-white/20">3 nécessitent attention</p></div>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>

                  {/* Right side */}
                  <motion.div initial={{ opacity: 0, x: 25 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.4, duration: 0.8 }}
                    className="absolute right-[-80px] sm:right-[-100px] top-[20%]">
                    <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 4.5, repeat: Infinity, delay: 0.4 }}>
                      <div className="rounded-2xl bg-white/[0.025] backdrop-blur-xl border border-white/[0.04] px-4 py-2.5 shadow-2xl">
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 rounded-lg bg-violet-500/10 flex items-center justify-center"><SparklesIcon className="h-3 w-3 text-violet-400" /></div>
                          <div><p className="text-[9px] text-white/50 font-medium">Rapport généré</p><p className="text-[8px] text-white/20">24 pages → 5 points</p></div>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, x: 25 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.8, duration: 0.8 }}
                    className="absolute right-[-60px] sm:right-[-80px] top-[50%]">
                    <motion.div animate={{ y: [0, -3, 0] }} transition={{ duration: 5, repeat: Infinity, delay: 1.2 }}>
                      <div className="rounded-2xl bg-white/[0.025] backdrop-blur-xl border border-white/[0.04] px-4 py-2.5 shadow-2xl">
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 rounded-lg bg-rose-500/10 flex items-center justify-center"><HeartIcon className="h-3 w-3 text-rose-400" /></div>
                          <div><p className="text-[9px] text-white/50 font-medium">Mode focus activé</p><p className="text-[8px] text-white/20">2h de deep work</p></div>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>

                  {/* Ambient sparkles */}
                  {[0,1,2,3,4].map(i => (
                    <motion.div key={i}
                      animate={{ y: [0, -20, 0], opacity: [0, 0.4, 0] }}
                      transition={{ duration: 3 + i*0.4, repeat: Infinity, delay: i*0.6 }}
                      className="absolute" style={{ left: `${20 + i*15}%`, top: `${15 + (i%3)*25}%` }}>
                      <SparklesIcon className="h-2 w-2 text-amber-400/20" />
                    </motion.div>
                  ))}
                </>
              )}
            </div>
          </motion.div>
        </div>

        <motion.div animate={{ y: [0, 6, 0] }} transition={{ duration: 3, repeat: Infinity }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2">
          <ChevronDownIcon className="h-4 w-4 text-white/10" />
        </motion.div>
      </motion.section>

      {/* ── STORY — A Day ──────────────────────────────────────────── */}
      <section id="story" className="relative py-32 px-6">
        <div className="absolute inset-0"><Glow size={400} color="rgba(139,92,246,0.025)" x="70%" y="20%" dur={10} /></div>
        <div className="relative mx-auto max-w-3xl">
          <Reveal>
            <div className="text-center mb-20">
              <p className="text-[11px] text-amber-400/40 tracking-[0.3em] uppercase mb-4">Une journée avec Jaido</p>
              <h2 className="text-4xl lg:text-5xl font-bold leading-tight">
                Pendant que vous vivez,<br/><span className="text-white/20">Jaido veille.</span>
              </h2>
            </div>
          </Reveal>

          {[
            { time: "07:00", icon: SunIcon, title: "Votre briefing attend", desc: "3 réunions, 12 emails importants, 1 deadline. Résumé prêt avant votre café.", color: "from-amber-400 to-orange-500", delay: 0 },
            { time: "10:00", icon: CalendarIcon, title: "Conflit résolu", desc: "Un créneau impossible. Jaido a déplacé, prévenu tout le monde, ajouté l'ordre du jour.", color: "from-blue-400 to-cyan-500", delay: 0.1 },
            { time: "14:00", icon: ShieldCheckIcon, title: "Votre focus protégé", desc: "Mode concentration activé. Distractions bloquées. 2 heures rien qu'à vous.", color: "from-emerald-400 to-teal-500", delay: 0.2 },
            { time: "18:00", icon: MoonIcon, title: "Bilan de soirée", desc: "14 tâches terminées. 2 emails en attente. Demain est déjà préparé. Bonne soirée.", color: "from-violet-400 to-purple-500", delay: 0.3 },
          ].map((item, i) => (
            <Reveal key={i} delay={item.delay}>
              <div className="flex gap-6 mb-12 last:mb-0">
                <div className="flex flex-col items-center">
                  <div className={`h-11 w-11 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center shadow-lg flex-shrink-0`}>
                    <item.icon className="h-5 w-5 text-white" />
                  </div>
                  {i < 3 && <div className="flex-1 w-px bg-gradient-to-b from-white/[0.06] to-transparent mt-3" />}
                </div>
                <div className="pb-4">
                  <p className="text-[10px] text-white/15 tracking-widest font-medium">{item.time}</p>
                  <h4 className="text-lg font-bold text-white/90 mt-1">{item.title}</h4>
                  <p className="text-sm text-white/30 mt-1 leading-relaxed max-w-md">{item.desc}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── BENEFITS ───────────────────────────────────────────────── */}
      <section id="benefits" className="py-32 px-6 relative">
        <div className="absolute inset-0"><Glow size={350} color="rgba(251,146,60,0.02)" x="15%" y="40%" dur={12} /></div>
        <div className="relative mx-auto max-w-5xl">
          <Reveal>
            <div className="text-center mb-16">
              <p className="text-[11px] text-rose-400/40 tracking-[0.3em] uppercase mb-4">Ce que vous retrouvez</p>
              <h2 className="text-4xl lg:text-5xl font-bold">Pas des fonctionnalités.<br/><span className="text-white/20">Du temps de vie.</span></h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: ClockIcon, title: "2 heures retrouvées", desc: "Chaque jour, Jaido absorbe l'invisible — les tâches qui mangent votre temps sans que vous le voyiez.", gradient: "from-amber-400 to-orange-500" },
              { icon: SmileIcon, title: "Zéro charge mentale", desc: "Vous n'avez plus à tout retenir. Jaido pense, anticipe et vous rappelle juste au bon moment.", gradient: "from-violet-400 to-purple-500" },
              { icon: MessageSquareIcon, title: "Le bon mot, au bon moment", desc: "Vos emails arrivent à l'heure, dans le bon ton. Votre communication devient fluide et naturelle.", gradient: "from-blue-400 to-cyan-500" },
              { icon: ShieldCheckIcon, title: "Rien n'est oublié", desc: "Deadlines, suivis, relances — Jaido surveille en silence et agit avant les problèmes.", gradient: "from-emerald-400 to-teal-500" },
              { icon: SparklesIcon, title: "Il vous connaît", desc: "Plus vous travaillez ensemble, plus il comprend votre rythme, vos préférences, votre manière de penser.", gradient: "from-pink-400 to-rose-500" },
              { icon: UsersIcon, title: "Votre équipe, amplifiée", desc: "Chaque collaborateur a son compagnon IA. Les workflows deviennent invisibles.", gradient: "from-indigo-400 to-violet-500" },
            ].map((b, i) => (
              <Reveal key={i} delay={i * 0.06}>
                <div className="group rounded-3xl border border-white/[0.03] bg-white/[0.015] p-7 hover:bg-white/[0.03] transition-all duration-500 hover:-translate-y-1">
                  <div className={`h-11 w-11 rounded-2xl bg-gradient-to-br ${b.gradient} flex items-center justify-center shadow-lg mb-5 group-hover:scale-110 transition-transform duration-300`}>
                    <b.icon className="h-5 w-5 text-white" />
                  </div>
                  <h4 className="font-bold text-white/90 mb-2">{b.title}</h4>
                  <p className="text-[13px] text-white/30 leading-relaxed">{b.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── VOICES ─────────────────────────────────────────────────── */}
      <section id="voices" className="py-32 px-6">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <div className="text-center mb-16">
              <p className="text-[11px] text-emerald-400/40 tracking-[0.3em] uppercase mb-4">Voix</p>
              <h2 className="text-4xl lg:text-5xl font-bold">Des humains qui ont<br/><span className="text-white/20">retrouvé leurs journées.</span></h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              { name: "Sofia M.", role: "CEO, TechVibe", text: "Je ne savais pas que je pouvais déléguer autant. Jaido gère mon quotidien. J'ai retrouvé mes soirées et mon énergie créative." },
              { name: "Karim B.", role: "CTO, DataFlow", text: "C'est comme avoir un second cerveau. Il comprend notre contexte technique et anticipe ce dont j'ai besoin." },
              { name: "Nadia K.", role: "Fondatrice, Lumina", text: "Mon assistant qui ne dort jamais. Depuis Jaido, je me concentre sur la vision. Le reste est géré." },
            ].map((t, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <div className="rounded-3xl border border-white/[0.03] bg-white/[0.01] p-7 hover:bg-white/[0.025] transition-all">
                  <div className="flex gap-0.5 mb-5">{[0,1,2,3,4].map(j => <StarIcon key={j} className="h-3 w-3 text-amber-400 fill-amber-400" />)}</div>
                  <p className="text-[13px] text-white/40 leading-[1.9] mb-6">&quot;{t.text}&quot;</p>
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-gradient-to-br from-amber-400 to-rose-500 flex items-center justify-center text-[10px] font-bold text-white shadow-lg shadow-amber-500/10">
                      {t.name.split(" ").map(n => n[0]).join("")}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white/80">{t.name}</p>
                      <p className="text-[10px] text-white/20">{t.role}</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ──────────────────────────────────────────────── */}
      <section className="py-32 px-6 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full"
            style={{ background: "radial-gradient(circle, rgba(251,146,60,0.06), rgba(139,92,246,0.04), transparent 70%)" }} />
        </div>
        <div className="relative mx-auto max-w-2xl text-center">
          <Reveal>
            <motion.div animate={{ scale: [1, 1.04, 1] }} transition={{ duration: 5, repeat: Infinity }}
              className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400 to-rose-500 mb-8 shadow-2xl shadow-amber-500/10">
              <HeartIcon className="h-8 w-8 text-white" />
            </motion.div>
            <h2 className="text-4xl lg:text-[3rem] font-bold leading-tight mb-4">
              Votre temps est<br/>précieux.
            </h2>
            <p className="text-white/25 text-lg mb-10 leading-relaxed max-w-sm mx-auto">
              Arrêtez de courir. Commencez à respirer.<br/>Jaido s&apos;occupe du reste.
            </p>
            <Link href={localePath("/dashboard/admin-login")}
              className="group inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-amber-400 via-rose-400 to-violet-500 px-10 py-4 text-base font-bold shadow-2xl shadow-amber-500/10 hover:shadow-amber-500/25 transition-all hover:-translate-y-0.5">
              <HeartIcon className="h-4 w-4" />
              Rencontrer mon compagnon IA
              <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <p className="text-[10px] text-white/12 mt-6">Gratuit. Sans carte bancaire. Sans engagement.</p>
          </Reveal>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────── */}
      <footer className="border-t border-white/[0.02] py-10 px-6">
        <div className="mx-auto max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-gradient-to-br from-amber-400 to-rose-500 flex items-center justify-center">
              <BrainCircuitIcon className="h-3 w-3 text-white" />
            </div>
            <span className="font-bold text-xs">Jaido</span>
            <span className="text-white/10 text-[10px]">© 2026</span>
          </div>
          <div className="flex gap-6 text-[10px] text-white/15">
            <a href="#" className="hover:text-white/40 transition-colors">Confidentialité</a>
            <a href="#" className="hover:text-white/40 transition-colors">CGU</a>
            <a href="#" className="hover:text-white/40 transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
