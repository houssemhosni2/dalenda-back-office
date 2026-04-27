"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useInView } from "motion/react";
import Link from "next/link";
import { useLocalePath } from "@/hooks/use-locale";
import {
  HeartIcon,
  ArrowRightIcon,
  CheckIcon,
  StarIcon,
  PlayIcon,
  ChevronDownIcon,
  CalendarIcon,
  MailIcon,
  SunIcon,
  MoonIcon,
  ShieldCheckIcon,
  SparklesIcon,
  ClockIcon,
  SmileIcon,
  UsersIcon,
  MessageSquareIcon,
  BrainCircuitIcon,
  CloudIcon,
  CoffeeIcon,
  BellIcon,
} from "lucide-react";

// ─── Palette: Peach + Deep Blue + Soft Violet ─────────────────────────────────
// BG: #050510   Warm: peach-300 #FBBF7A   Soft violet: #A78BFA   Deep blue: #1E3A5F

// ─── Typewriter ───────────────────────────────────────────────────────────────

function TypeEffect({ texts }: { texts: string[] }) {
  const [idx, setIdx] = useState(0);
  const [text, setText] = useState("");
  const [del, setDel] = useState(false);
  useEffect(() => {
    const cur = texts[idx];
    const t = setTimeout(() => {
      if (!del) {
        setText(cur.slice(0, text.length + 1));
        if (text.length === cur.length) setTimeout(() => setDel(true), 3000);
      } else {
        setText(cur.slice(0, text.length - 1));
        if (text.length === 0) { setDel(false); setIdx((idx + 1) % texts.length); }
      }
    }, del ? 20 : 65);
    return () => clearTimeout(t);
  }, [text, del, idx, texts]);
  return <span className="bg-gradient-to-r from-[#FBBF7A] via-[#F9A8D4] to-[#A78BFA] bg-clip-text text-transparent">{text}<span className="animate-pulse text-[#FBBF7A]/40">|</span></span>;
}

// ─── Reveal ───────────────────────────────────────────────────────────────────

function R({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef(null);
  const v = useInView(ref, { once: true, margin: "-60px" });
  return <motion.div ref={ref} initial={{ opacity: 0, y: 30 }} animate={v ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>{children}</motion.div>;
}

// ─── Soft Glow ────────────────────────────────────────────────────────────────

function G({ s, c, x, y, d }: { s: number; c: string; x: string; y: string; d: number }) {
  return <motion.div className="absolute rounded-full pointer-events-none" style={{ width: s, height: s, left: x, top: y, background: c, filter: "blur(130px)" }}
    animate={{ scale: [1, 1.06, 1], opacity: [0.5, 0.8, 0.5] }} transition={{ duration: 10 + d, repeat: Infinity, ease: "easeInOut" }} />;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  LANDING V3 — HUMAN PRESENCE
// ═══════════════════════════════════════════════════════════════════════════════

export default function LandingV3() {
  const localePath = useLocalePath();
  const { scrollYProgress } = useScroll();
  const hScale = useTransform(scrollYProgress, [0, 0.08], [1, 0.98]);
  const hOp = useTransform(scrollYProgress, [0, 0.08], [1, 0.8]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Assistant "notifications" that appear one by one
  const [visibleNotifs, setVisibleNotifs] = useState(0);
  useEffect(() => {
    if (!mounted) return;
    const timers = [
      setTimeout(() => setVisibleNotifs(1), 2500),
      setTimeout(() => setVisibleNotifs(2), 4000),
      setTimeout(() => setVisibleNotifs(3), 5500),
      setTimeout(() => setVisibleNotifs(4), 7000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [mounted]);

  return (
    <div className="min-h-screen bg-[#050510] text-white overflow-x-hidden selection:bg-[#FBBF7A]/15">

      {/* ── NAV ────────────────────────────────────────────────────── */}
      <motion.nav initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}
        className="fixed top-0 inset-x-0 z-50 bg-[#050510]/40 backdrop-blur-2xl border-b border-white/[0.02]">
        <div className="mx-auto max-w-5xl flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#FBBF7A] to-[#F9A8D4] flex items-center justify-center shadow-lg shadow-[#FBBF7A]/10">
              <HeartIcon className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-semibold tracking-tight text-[15px]">Jaido</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-[12px] text-white/25 tracking-wide">
            <a href="#day" className="hover:text-white/60 transition-colors duration-500">Votre journée</a>
            <a href="#feel" className="hover:text-white/60 transition-colors duration-500">Ressentez</a>
            <a href="#voices" className="hover:text-white/60 transition-colors duration-500">Voix</a>
          </div>
          <Link href={localePath("/dashboard/admin-login")}
            className="rounded-full bg-white/[0.04] border border-white/[0.06] px-5 py-2 text-[12px] font-medium hover:bg-white/[0.08] transition-all text-white/60 hover:text-white">
            Respirez, je gère
          </Link>
        </div>
      </motion.nav>

      {/* ══════════════════════════════════════════════════════════════
          HERO — Human Presence, Breathing, Alive
      ══════════════════════════════════════════════════════════════ */}
      <motion.section style={{ scale: hScale, opacity: hOp }}
        className="relative min-h-screen flex items-center justify-center pt-16 overflow-hidden">

        {/* Ambient */}
        <div className="absolute inset-0">
          <G s={600} c="rgba(251,191,122,0.03)" x="-5%" y="8%" d={0} />
          <G s={500} c="rgba(167,139,250,0.025)" x="60%" y="-5%" d={3} />
          <G s={400} c="rgba(249,168,212,0.02)" x="35%" y="50%" d={6} />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(251,191,122,0.015),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,#050510_100%)]" />
        </div>

        <div className="relative z-10 mx-auto max-w-5xl px-6 w-full">
          {/* Centered layout — text above, portrait below */}
          <div className="text-center">
            {/* Whisper tagline */}
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}
              className="text-[11px] text-white/15 tracking-[0.35em] uppercase mb-8">
              Votre assistant personnel. Toujours là. En silence.
            </motion.p>

            <motion.h1 initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 1.2 }}
              className="text-[3rem] sm:text-[4rem] lg:text-[5rem] font-bold leading-[1.05] tracking-tight mb-6">
              Respirez.<br/>
              <TypeEffect texts={["Je m'occupe de tout.", "Votre journée est prête.", "Je veille sur vous.", "Vivez, je gère."]} />
            </motion.h1>

            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}
              className="text-[15px] text-white/20 max-w-md mx-auto leading-[1.9] mb-10">
              Jaido n&apos;est pas un logiciel. C&apos;est une présence calme et intelligente
              qui organise votre vie pendant que vous la vivez.
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.9 }}
              className="flex items-center justify-center gap-4 mb-20">
              <Link href={localePath("/dashboard/admin-login")}
                className="group relative flex items-center gap-2.5 rounded-full px-8 py-3.5 text-[13px] font-semibold overflow-hidden transition-all hover:-translate-y-0.5"
                style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4, #A78BFA)" }}>
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <HeartIcon className="relative h-3.5 w-3.5" />
                <span className="relative text-white">Laissez-moi gérer votre journée</span>
              </Link>
              <button className="flex items-center gap-2 text-[12px] text-white/20 hover:text-white/50 transition-colors">
                <div className="h-8 w-8 rounded-full border border-white/[0.06] flex items-center justify-center"><PlayIcon className="h-3 w-3 ml-0.5" /></div>
              </button>
            </motion.div>
          </div>

          {/* ── THE HUMAN PORTRAIT ── */}
          <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2, duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex justify-center">

            <div className="relative w-[320px] sm:w-[380px]">
              {/* Warm ambient glow behind */}
              <motion.div animate={{ opacity: [0.15, 0.3, 0.15], scale: [0.95, 1.05, 0.95] }}
                transition={{ duration: 7, repeat: Infinity }}
                className="absolute top-[5%] left-1/2 -translate-x-1/2 w-[350px] h-[350px] rounded-full"
                style={{ background: "radial-gradient(circle, rgba(251,191,122,0.12), rgba(249,168,212,0.08), rgba(167,139,250,0.06), transparent 70%)" }} />

              {/* The Human — breathing */}
              <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>

                {/* Head — natural proportions */}
                <div className="relative flex flex-col items-center">
                  {/* Hair top */}
                  <div className="w-[140px] h-[30px] rounded-t-[70%] bg-gradient-to-b from-[#1A1525] to-[#12101C] mx-auto -mb-1" />

                  {/* Face — warm, human */}
                  <div className="w-[155px] h-[190px] sm:w-[170px] sm:h-[205px] rounded-[50%] bg-gradient-to-b from-[#17131F] via-[#130F1A] to-[#0D0A12] border border-[#FBBF7A]/[0.04] relative overflow-hidden"
                    style={{ boxShadow: "0 25px 80px rgba(0,0,0,0.4), inset 0 -20px 40px rgba(0,0,0,0.2)" }}>

                    {/* Soft face lighting */}
                    <div className="absolute inset-0 bg-gradient-to-br from-[#FBBF7A]/[0.015] via-transparent to-[#A78BFA]/[0.01]" />
                    <div className="absolute top-0 inset-x-0 h-1/4 bg-gradient-to-b from-white/[0.008] to-transparent" />

                    {/* Forehead space */}
                    <div className="h-[55px] sm:h-[60px]" />

                    {/* Eyes area — natural human eyes */}
                    <div className="flex items-center justify-center gap-[38px] sm:gap-[42px]">
                      {/* Left eye */}
                      <div className="relative">
                        {/* Eyelid */}
                        <div className="w-[22px] h-[12px] sm:w-[24px] sm:h-[13px] rounded-[50%] bg-gradient-to-b from-[#1A1520]/80 to-transparent overflow-hidden flex items-end justify-center">
                          {/* Iris */}
                          <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 5, repeat: Infinity }}
                            className="w-[10px] h-[10px] sm:w-[11px] sm:h-[11px] rounded-full bg-gradient-to-br from-[#8B7355] to-[#5C4A32] border border-black/30 flex items-center justify-center relative">
                            {/* Pupil */}
                            <div className="w-[4px] h-[4px] rounded-full bg-[#0A0808]" />
                            {/* Light reflection */}
                            <div className="absolute top-[2px] right-[2px] w-[2px] h-[2px] rounded-full bg-white/60" />
                          </motion.div>
                        </div>
                        {/* Under-eye soft shadow */}
                        <div className="w-[18px] h-[2px] rounded-full bg-[#0A0810]/30 mx-auto mt-0.5" />
                      </div>

                      {/* Right eye */}
                      <div className="relative">
                        <div className="w-[22px] h-[12px] sm:w-[24px] sm:h-[13px] rounded-[50%] bg-gradient-to-b from-[#1A1520]/80 to-transparent overflow-hidden flex items-end justify-center">
                          <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 5, repeat: Infinity, delay: 0.3 }}
                            className="w-[10px] h-[10px] sm:w-[11px] sm:h-[11px] rounded-full bg-gradient-to-br from-[#8B7355] to-[#5C4A32] border border-black/30 flex items-center justify-center relative">
                            <div className="w-[4px] h-[4px] rounded-full bg-[#0A0808]" />
                            <div className="absolute top-[2px] right-[2px] w-[2px] h-[2px] rounded-full bg-white/60" />
                          </motion.div>
                        </div>
                        <div className="w-[18px] h-[2px] rounded-full bg-[#0A0810]/30 mx-auto mt-0.5" />
                      </div>
                    </div>

                    {/* Eyebrows — soft arches */}
                    <div className="absolute top-[48px] sm:top-[52px] left-1/2 -translate-x-1/2 flex gap-[34px] sm:gap-[38px]">
                      <div className="w-[20px] h-[2px] rounded-full bg-[#1E1828]/60 -rotate-3" />
                      <div className="w-[20px] h-[2px] rounded-full bg-[#1E1828]/60 rotate-3" />
                    </div>

                    {/* Nose — minimal */}
                    <div className="flex justify-center mt-3">
                      <div className="w-[6px] h-[14px] bg-gradient-to-b from-transparent via-white/[0.02] to-white/[0.01] rounded-full" />
                    </div>

                    {/* Lips — gentle closed smile */}
                    <div className="flex justify-center mt-2">
                      <div className="w-[20px] h-[4px] rounded-full" style={{ background: "linear-gradient(90deg, transparent, rgba(200,140,130,0.08), rgba(200,140,130,0.12), rgba(200,140,130,0.08), transparent)" }} />
                    </div>
                    <div className="flex justify-center mt-px">
                      <div className="w-[14px] h-[2px] border-b border-white/[0.02] rounded-b-full" />
                    </div>

                    {/* The LIGHT MASK — translucent, barely there, just a glow across the eyes */}
                    <motion.div animate={{ opacity: [0.15, 0.35, 0.15] }}
                      transition={{ duration: 4, repeat: Infinity }}
                      className="absolute top-[48px] sm:top-[52px] left-1/2 -translate-x-1/2 w-[130px] sm:w-[145px] h-[28px] sm:h-[30px] rounded-[14px]"
                      style={{ background: "linear-gradient(90deg, rgba(167,139,250,0.08), rgba(251,191,122,0.12), rgba(249,168,212,0.1), rgba(167,139,250,0.08))", boxShadow: "0 0 30px rgba(251,191,122,0.05)" }} />
                  </div>

                  {/* Ears */}
                  <div className="absolute top-[65px] -left-[6px] w-[10px] h-[20px] rounded-[40%] bg-gradient-to-r from-[#110E18] to-[#130F1A] border-l border-white/[0.01]" />
                  <div className="absolute top-[65px] -right-[6px] w-[10px] h-[20px] rounded-[40%] bg-gradient-to-l from-[#110E18] to-[#130F1A] border-r border-white/[0.01]" />

                  {/* Neck */}
                  <div className="w-[28px] h-[12px] bg-gradient-to-b from-[#0D0A12] to-[#0A0810] mx-auto -mt-1" />

                  {/* Shoulders */}
                  <div className="w-[200px] sm:w-[240px] h-[70px] rounded-t-[50%] bg-gradient-to-b from-[#0E0B14] to-[#080610] border-t border-x border-white/[0.015] -mt-1"
                    style={{ boxShadow: "0 -5px 30px rgba(0,0,0,0.3)" }}>
                    {/* Collar light line */}
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 w-10 h-px bg-gradient-to-r from-transparent via-[#FBBF7A]/[0.04] to-transparent" />
                  </div>
                </div>
              </motion.div>

              {/* ── Live Notifications — appearing one by one ── */}
              {mounted && (
                <>
                  {visibleNotifs >= 1 && (
                    <motion.div initial={{ opacity: 0, x: -30, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute left-[-90px] sm:left-[-110px] top-[10%]">
                      <motion.div animate={{ y: [0, -3, 0] }} transition={{ duration: 5, repeat: Infinity }}>
                        <div className="rounded-2xl bg-[#0A0815]/80 backdrop-blur-2xl border border-white/[0.03] px-4 py-3 shadow-2xl shadow-black/40" style={{ boxShadow: "0 0 20px rgba(251,191,122,0.02)" }}>
                          <div className="flex items-center gap-2.5">
                            <div className="h-7 w-7 rounded-lg bg-[#FBBF7A]/[0.08] flex items-center justify-center"><SunIcon className="h-3.5 w-3.5 text-[#FBBF7A]/60" /></div>
                            <div><p className="text-[10px] text-white/50 font-medium">Votre journée est prête</p><p className="text-[8px] text-white/15">Il y a un instant</p></div>
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                  {visibleNotifs >= 2 && (
                    <motion.div initial={{ opacity: 0, x: 30, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-[-80px] sm:right-[-100px] top-[15%]">
                      <motion.div animate={{ y: [0, -3, 0] }} transition={{ duration: 4.5, repeat: Infinity, delay: 0.5 }}>
                        <div className="rounded-2xl bg-[#0A0815]/80 backdrop-blur-2xl border border-white/[0.03] px-4 py-3 shadow-2xl shadow-black/40">
                          <div className="flex items-center gap-2.5">
                            <div className="h-7 w-7 rounded-lg bg-[#A78BFA]/[0.08] flex items-center justify-center"><CalendarIcon className="h-3.5 w-3.5 text-[#A78BFA]/60" /></div>
                            <div><p className="text-[10px] text-white/50 font-medium">Réunion confirmée</p><p className="text-[8px] text-white/15">14h — Sofia, Karim</p></div>
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                  {visibleNotifs >= 3 && (
                    <motion.div initial={{ opacity: 0, x: -30, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute left-[-70px] sm:left-[-90px] top-[50%]">
                      <motion.div animate={{ y: [0, -3, 0] }} transition={{ duration: 5.5, repeat: Infinity, delay: 1 }}>
                        <div className="rounded-2xl bg-[#0A0815]/80 backdrop-blur-2xl border border-white/[0.03] px-4 py-3 shadow-2xl shadow-black/40">
                          <div className="flex items-center gap-2.5">
                            <div className="h-7 w-7 rounded-lg bg-emerald-500/[0.08] flex items-center justify-center"><MailIcon className="h-3.5 w-3.5 text-emerald-400/60" /></div>
                            <div><p className="text-[10px] text-white/50 font-medium">8 emails traités</p><p className="text-[8px] text-white/15">2 en attente de vous</p></div>
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                  {visibleNotifs >= 4 && (
                    <motion.div initial={{ opacity: 0, x: 30, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-[-65px] sm:right-[-85px] top-[52%]">
                      <motion.div animate={{ y: [0, -3, 0] }} transition={{ duration: 4, repeat: Infinity, delay: 1.5 }}>
                        <div className="rounded-2xl bg-[#0A0815]/80 backdrop-blur-2xl border border-white/[0.03] px-4 py-3 shadow-2xl shadow-black/40">
                          <div className="flex items-center gap-2.5">
                            <div className="h-7 w-7 rounded-lg bg-[#F9A8D4]/[0.08] flex items-center justify-center"><HeartIcon className="h-3.5 w-3.5 text-[#F9A8D4]/60" /></div>
                            <div><p className="text-[10px] text-white/50 font-medium">Tout va bien</p><p className="text-[8px] text-white/15">0 urgences</p></div>
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}

                  {/* Ambient sparkles — very subtle */}
                  {[0,1,2,3].map(i => (
                    <motion.div key={i} animate={{ y: [0, -15, 0], opacity: [0, 0.2, 0] }}
                      transition={{ duration: 4 + i, repeat: Infinity, delay: i * 1.2 }}
                      className="absolute" style={{ left: `${25 + i * 17}%`, top: `${20 + (i % 2) * 35}%` }}>
                      <div className="h-1 w-1 rounded-full bg-[#FBBF7A]/30" />
                    </motion.div>
                  ))}
                </>
              )}
            </div>
          </motion.div>
        </div>

        <motion.div animate={{ y: [0, 5, 0] }} transition={{ duration: 3, repeat: Infinity }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2">
          <ChevronDownIcon className="h-4 w-4 text-white/8" />
        </motion.div>
      </motion.section>

      {/* ── A DAY WITH YOUR ASSISTANT ──────────────────────────────── */}
      <section id="day" className="relative py-32 px-6">
        <div className="absolute inset-0"><G s={400} c="rgba(167,139,250,0.015)" x="65%" y="15%" d={5} /></div>
        <div className="relative mx-auto max-w-2xl">
          <R>
            <div className="text-center mb-20">
              <p className="text-[10px] text-[#FBBF7A]/25 tracking-[0.35em] uppercase mb-5">Votre journée</p>
              <h2 className="text-3xl sm:text-4xl lg:text-[2.8rem] font-bold leading-tight">
                Vous vivez.<br/><span className="text-white/15">Je m&apos;occupe du reste.</span>
              </h2>
            </div>
          </R>

          {[
            { t: "Matin", icon: SunIcon, title: "Tout est prêt avant vous", desc: "Votre briefing, vos priorités, vos messages importants — résumés et triés. Votre café est la seule chose à préparer.", c: "from-[#FBBF7A] to-[#F59E0B]" },
            { t: "Journée", icon: ShieldCheckIcon, title: "Rien ne vous échappe", desc: "Conflits d'agenda résolus, relances envoyées, réunions confirmées. Vous restez concentré sur l'essentiel.", c: "from-[#A78BFA] to-[#8B5CF6]" },
            { t: "Focus", icon: ClockIcon, title: "Votre temps est sacré", desc: "Mode focus activé. Les notifications attendent. Deux heures de calme absolu pour créer, penser, avancer.", c: "from-emerald-400 to-teal-500" },
            { t: "Soir", icon: MoonIcon, title: "Dormez tranquille", desc: "Bilan envoyé. Demain préparé. Zéro surprise. Bonne nuit.", c: "from-[#F9A8D4] to-[#EC4899]" },
          ].map((item, i) => (
            <R key={i} delay={i * 0.08}>
              <div className="flex gap-5 mb-14 last:mb-0">
                <div className="flex flex-col items-center">
                  <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${item.c} flex items-center justify-center shadow-lg flex-shrink-0`}>
                    <item.icon className="h-4 w-4 text-white" />
                  </div>
                  {i < 3 && <div className="flex-1 w-px bg-gradient-to-b from-white/[0.04] to-transparent mt-3" />}
                </div>
                <div>
                  <p className="text-[9px] text-white/10 tracking-[0.2em] uppercase font-medium">{item.t}</p>
                  <h4 className="text-base font-bold text-white/80 mt-1">{item.title}</h4>
                  <p className="text-[13px] text-white/25 mt-1.5 leading-[1.8] max-w-sm">{item.desc}</p>
                </div>
              </div>
            </R>
          ))}
        </div>
      </section>

      {/* ── FEEL — Benefits as emotions ─────────────────────────────── */}
      <section id="feel" className="py-32 px-6 relative">
        <div className="absolute inset-0"><G s={300} c="rgba(249,168,212,0.012)" x="20%" y="30%" d={8} /></div>
        <div className="relative mx-auto max-w-4xl">
          <R>
            <div className="text-center mb-16">
              <p className="text-[10px] text-[#F9A8D4]/25 tracking-[0.35em] uppercase mb-5">Ressentez</p>
              <h2 className="text-3xl sm:text-4xl font-bold">Ce que Jaido change<br/><span className="text-white/15">dans votre quotidien.</span></h2>
            </div>
          </R>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: ClockIcon, title: "2 heures de liberté", desc: "Chaque jour, l'invisible est absorbé. Votre temps vous appartient à nouveau.", g: "from-[#FBBF7A] to-[#F59E0B]" },
              { icon: SmileIcon, title: "L'esprit léger", desc: "Plus rien à retenir, plus rien à craindre d'oublier. Jaido veille.", g: "from-[#A78BFA] to-[#7C3AED]" },
              { icon: MessageSquareIcon, title: "Le bon mot", desc: "Vos emails partent à temps, dans le bon ton. Naturellement.", g: "from-[#67E8F9] to-[#06B6D4]" },
              { icon: ShieldCheckIcon, title: "Zéro surprise", desc: "Deadlines, relances, conflits — résolus avant de devenir des problèmes.", g: "from-emerald-400 to-emerald-600" },
              { icon: SparklesIcon, title: "Il apprend de vous", desc: "Plus vous travaillez ensemble, plus il comprend votre rythme et votre style.", g: "from-[#F9A8D4] to-[#EC4899]" },
              { icon: UsersIcon, title: "Votre équipe aussi", desc: "Chaque membre a son assistant. La collaboration devient silencieuse et fluide.", g: "from-[#818CF8] to-[#6366F1]" },
            ].map((b, i) => (
              <R key={i} delay={i * 0.05}>
                <div className="group rounded-2xl border border-white/[0.02] bg-white/[0.01] p-6 hover:bg-white/[0.02] transition-all duration-500 hover:-translate-y-0.5">
                  <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${b.g} flex items-center justify-center shadow-lg mb-4 group-hover:scale-105 transition-transform duration-300`}>
                    <b.icon className="h-4 w-4 text-white" />
                  </div>
                  <h4 className="font-semibold text-white/80 text-[14px] mb-1.5">{b.title}</h4>
                  <p className="text-[12px] text-white/20 leading-[1.8]">{b.desc}</p>
                </div>
              </R>
            ))}
          </div>
        </div>
      </section>

      {/* ── VOICES ─────────────────────────────────────────────────── */}
      <section id="voices" className="py-32 px-6">
        <div className="mx-auto max-w-4xl">
          <R><div className="text-center mb-16">
            <p className="text-[10px] text-emerald-400/20 tracking-[0.35em] uppercase mb-5">Voix</p>
            <h2 className="text-3xl sm:text-4xl font-bold">Ils ont changé<br/><span className="text-white/15">leur quotidien.</span></h2>
          </div></R>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { n: "Sofia M.", r: "CEO, TechVibe", t: "Je ne savais pas qu'on pouvait déléguer autant. Mes soirées m'appartiennent de nouveau." },
              { n: "Karim B.", r: "CTO, DataFlow", t: "C'est la première fois qu'un outil me donne le sentiment d'avoir un vrai partenaire." },
              { n: "Nadia K.", r: "Fondatrice, Lumina", t: "Jaido ne me demande rien. Il comprend. Et le matin, tout est prêt. C'est magique." },
            ].map((v, i) => (
              <R key={i} delay={i * 0.1}>
                <div className="rounded-2xl border border-white/[0.02] bg-white/[0.008] p-6 hover:bg-white/[0.015] transition-all">
                  <div className="flex gap-0.5 mb-4">{[0,1,2,3,4].map(j => <StarIcon key={j} className="h-3 w-3 text-[#FBBF7A] fill-[#FBBF7A]" />)}</div>
                  <p className="text-[12px] text-white/30 leading-[1.9] mb-5">&quot;{v.t}&quot;</p>
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#FBBF7A] to-[#F9A8D4] flex items-center justify-center text-[9px] font-bold text-white">{v.n.split(" ").map(w=>w[0]).join("")}</div>
                    <div><p className="text-[11px] font-semibold text-white/60">{v.n}</p><p className="text-[9px] text-white/15">{v.r}</p></div>
                  </div>
                </div>
              </R>
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ──────────────────────────────────────────────── */}
      <section className="py-32 px-6 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full"
            style={{ background: "radial-gradient(circle, rgba(251,191,122,0.04), rgba(167,139,250,0.03), transparent 70%)" }} />
        </div>
        <div className="relative mx-auto max-w-xl text-center">
          <R>
            <motion.div animate={{ scale: [1, 1.03, 1] }} transition={{ duration: 6, repeat: Infinity }}
              className="inline-flex h-16 w-16 items-center justify-center rounded-2xl mb-8 shadow-2xl"
              style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4, #A78BFA)", boxShadow: "0 15px 40px rgba(251,191,122,0.08)" }}>
              <HeartIcon className="h-7 w-7 text-white" />
            </motion.div>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight mb-4">
              Respirez.<br/>Je suis là.
            </h2>
            <p className="text-white/15 text-[15px] mb-10 leading-relaxed max-w-xs mx-auto">
              Arrêtez de tout gérer seul. Laissez quelqu&apos;un veiller sur votre temps.
            </p>
            <Link href={localePath("/dashboard/admin-login")}
              className="group inline-flex items-center gap-2.5 rounded-full px-10 py-4 text-[14px] font-semibold transition-all hover:-translate-y-0.5 overflow-hidden"
              style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4, #A78BFA)", boxShadow: "0 10px 30px rgba(251,191,122,0.08)" }}>
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/15 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              <HeartIcon className="relative h-4 w-4" />
              <span className="relative">Respirez, je gère</span>
              <ArrowRightIcon className="relative h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <p className="text-[9px] text-white/8 mt-6">Gratuit. Sans carte. Sans engagement.</p>
          </R>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────── */}
      <footer className="border-t border-white/[0.015] py-8 px-6">
        <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded-md bg-gradient-to-br from-[#FBBF7A] to-[#F9A8D4] flex items-center justify-center">
              <HeartIcon className="h-2.5 w-2.5 text-white" />
            </div>
            <span className="font-semibold text-[11px]">Jaido</span>
            <span className="text-white/8 text-[9px]">© 2026</span>
          </div>
          <div className="flex gap-6 text-[9px] text-white/10">
            <a href="#" className="hover:text-white/30 transition-colors">Confidentialité</a>
            <a href="#" className="hover:text-white/30 transition-colors">CGU</a>
            <a href="#" className="hover:text-white/30 transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
