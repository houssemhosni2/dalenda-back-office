"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useMotionValueEvent, useInView } from "motion/react";
import Link from "next/link";
import { useLocalePath } from "@/hooks/use-locale";
import {
  HeartIcon,
  ArrowRightIcon,
  CheckIcon,
  StarIcon,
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
  PlayIcon,
  BrainCircuitIcon,
  EyeIcon,
} from "lucide-react";

// ─── Palette: Obsidian + Peach Gold + Soft Lavender ───────────────────────────

function R({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef(null);
  const v = useInView(ref, { once: true, margin: "-50px" });
  return <motion.div ref={ref} initial={{ opacity: 0, y: 25 }} animate={v ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>{children}</motion.div>;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  LANDING V4 — CINEMATIC SCROLL EXPERIENCE
// ═══════════════════════════════════════════════════════════════════════════════

export default function LandingV4() {
  const localePath = useLocalePath();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Scroll-driven time of day
  const { scrollYProgress } = useScroll();
  const [timePhase, setTimePhase] = useState(0); // 0=night, 1=dawn, 2=morning, 3=day, 4=evening
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (v < 0.15) setTimePhase(0);
    else if (v < 0.3) setTimePhase(1);
    else if (v < 0.5) setTimePhase(2);
    else if (v < 0.7) setTimePhase(3);
    else setTimePhase(4);
  });

  // Background color transitions based on scroll
  const bgColor = useTransform(scrollYProgress, [0, 0.15, 0.3, 0.5, 0.7, 1], [
    "#040408", "#0A0812", "#080610", "#060510", "#050410", "#040408"
  ]);

  // Ambient glow color shift
  const glowColor = useTransform(scrollYProgress, [0, 0.2, 0.4, 0.6, 0.8], [
    "rgba(167,139,250,0.04)",
    "rgba(251,191,122,0.06)",
    "rgba(251,191,122,0.04)",
    "rgba(167,139,250,0.04)",
    "rgba(249,168,212,0.04)",
  ]);

  // Hero scale
  const heroScale = useTransform(scrollYProgress, [0, 0.1], [1, 0.96]);
  const heroOp = useTransform(scrollYProgress, [0, 0.1], [1, 0]);

  // Cinematic bars
  const barHeight = useTransform(scrollYProgress, [0, 0.05], [40, 0]);

  // Assistant messages that appear over time
  const [msgs, setMsgs] = useState(0);
  useEffect(() => {
    if (!mounted) return;
    const t = [
      setTimeout(() => setMsgs(1), 3000),
      setTimeout(() => setMsgs(2), 5500),
      setTimeout(() => setMsgs(3), 8000),
    ];
    return () => t.forEach(clearTimeout);
  }, [mounted]);

  return (
    <motion.div style={{ backgroundColor: bgColor }} className="min-h-screen text-white overflow-x-hidden selection:bg-[#FBBF7A]/10">

      {/* Cinematic top bar */}
      <motion.div style={{ height: barHeight }} className="fixed top-0 inset-x-0 z-[60] bg-black" />
      <motion.div style={{ height: barHeight }} className="fixed bottom-0 inset-x-0 z-[60] bg-black" />

      {/* ── NAV ────────────────────────────────────────────────────── */}
      <motion.nav initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}
        className="fixed top-0 inset-x-0 z-50 pt-[40px]">
        <div className="mx-auto max-w-5xl flex items-center justify-between px-6 py-4">
          <motion.div initial={{ x: -20 }} animate={{ x: 0 }} transition={{ delay: 1.8 }}
            className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4)" }}>
              <HeartIcon className="h-3 w-3 text-white" />
            </div>
            <span className="font-semibold text-sm text-white/80">Jaido</span>
          </motion.div>
          <motion.div initial={{ x: 20 }} animate={{ x: 0 }} transition={{ delay: 1.8 }}>
            <Link href={localePath("/dashboard/admin-login")}
              className="rounded-full bg-white/[0.03] border border-white/[0.05] px-5 py-1.5 text-[11px] text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition-all">
              Entrer
            </Link>
          </motion.div>
        </div>
      </motion.nav>

      {/* ══════════════════════════════════════════════════════════════
          HERO — Cinematic Opening
      ══════════════════════════════════════════════════════════════ */}
      <motion.section style={{ scale: heroScale, opacity: heroOp }}
        className="relative min-h-screen flex items-center justify-center overflow-hidden">

        {/* Central ambient glow */}
        <motion.div style={{ background: glowColor }}
          className="absolute top-[30%] left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full blur-[150px] pointer-events-none" />

        {/* The scene */}
        <div className="relative z-10 text-center px-6 max-w-3xl mx-auto">
          {/* Fade in sequence — cinematic */}
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2, duration: 2 }}
            className="text-[10px] text-white/10 tracking-[0.5em] uppercase mb-12">
            Une nouvelle façon de vivre votre temps
          </motion.p>

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.8, duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
            className="text-[2.8rem] sm:text-[4rem] lg:text-[5.5rem] font-bold leading-[1] tracking-tight mb-8">
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3, duration: 1 }}
              className="block text-white/90">Je suis là.</motion.span>
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 4, duration: 1.5 }}
              className="block mt-1 bg-gradient-to-r from-[#FBBF7A] via-[#F9A8D4] to-[#A78BFA] bg-clip-text text-transparent">
              Respirez.
            </motion.span>
          </motion.h1>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 5.5, duration: 1.5 }}
            className="text-[14px] text-white/15 max-w-sm mx-auto leading-[2] mb-14">
            Pendant que vous lisez ces mots, je prépare déjà votre journée.
            Vos emails sont triés. Votre agenda est optimisé. Tout est prêt.
          </motion.p>

          {/* CTA — appears last */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 7, duration: 1 }}>
            <Link href={localePath("/dashboard/admin-login")}
              className="group relative inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-[13px] font-medium overflow-hidden transition-all hover:-translate-y-0.5"
              style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4, #A78BFA)", boxShadow: "0 15px 50px rgba(251,191,122,0.06)" }}>
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              <HeartIcon className="relative h-3.5 w-3.5" />
              <span className="relative">Laissez-moi m&apos;occuper de vous</span>
            </Link>
          </motion.div>

          {/* Live assistant whispers */}
          {mounted && (
            <div className="mt-20 space-y-3">
              {[
                { msg: "Votre agenda de demain est organisé.", icon: CalendarIcon, show: msgs >= 1 },
                { msg: "6 emails traités pendant que vous étiez ici.", icon: MailIcon, show: msgs >= 2 },
                { msg: "Tout va bien. Zéro urgence.", icon: HeartIcon, show: msgs >= 3 },
              ].map((m, i) => (
                m.show && (
                  <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1 }}
                    className="flex items-center justify-center gap-2">
                    <m.icon className="h-3 w-3 text-white/10" />
                    <span className="text-[11px] text-white/15 italic">{m.msg}</span>
                  </motion.div>
                )
              ))}
            </div>
          )}
        </div>

        <motion.div animate={{ y: [0, 5, 0] }} transition={{ duration: 3, repeat: Infinity }}
          className="absolute bottom-16 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
          <span className="text-[8px] text-white/8 tracking-widest uppercase">Découvrir</span>
          <ChevronDownIcon className="h-3 w-3 text-white/8" />
        </motion.div>
      </motion.section>

      {/* ══════════════════════════════════════════════════════════════
          ACT 1 — The Morning (scroll-revealed)
      ══════════════════════════════════════════════════════════════ */}
      <section className="relative py-40 px-6">
        <div className="mx-auto max-w-2xl text-center">
          <R>
            <p className="text-[9px] text-[#FBBF7A]/15 tracking-[0.5em] uppercase mb-6">Acte I</p>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.8rem] font-bold leading-[1.15]">
              <span className="text-white/80">Le matin,</span><br/>
              <span className="text-white/15">avant même votre réveil.</span>
            </h2>
          </R>
          <R delay={0.2}>
            <p className="text-[13px] text-white/12 leading-[2.2] mt-8 max-w-md mx-auto">
              Pendant que vous dormiez, j&apos;ai analysé vos 23 emails.
              8 étaient importants — résumés en 3 lignes chacun.
              Les 15 autres sont traités.
              Votre premier rendez-vous est à 9h30.
              J&apos;ai prévenu tout le monde.
            </p>
          </R>

          {/* Visual: Morning briefing card */}
          <R delay={0.4}>
            <div className="mt-16 relative max-w-sm mx-auto">
              <motion.div animate={{ opacity: [0.1, 0.2, 0.1] }} transition={{ duration: 6, repeat: Infinity }}
                className="absolute inset-[-20px] rounded-3xl bg-gradient-to-br from-[#FBBF7A]/[0.03] to-[#A78BFA]/[0.02] blur-[40px]" />
              <div className="relative rounded-2xl border border-white/[0.03] bg-white/[0.01] backdrop-blur-sm p-6 text-left">
                <div className="flex items-center gap-2 mb-5">
                  <SunIcon className="h-4 w-4 text-[#FBBF7A]/40" />
                  <span className="text-[10px] text-white/25 font-medium tracking-wider">BRIEFING DU MATIN</span>
                </div>
                {[
                  { label: "Emails", value: "23 reçus · 8 importants", done: true },
                  { label: "Agenda", value: "3 réunions · 0 conflit", done: true },
                  { label: "Tâches", value: "2 deadlines aujourd'hui", done: true },
                  { label: "Urgences", value: "Aucune", done: true },
                ].map((item, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }} transition={{ delay: 0.5 + i * 0.15 }}
                    className="flex items-center justify-between py-2.5 border-b border-white/[0.02] last:border-0">
                    <span className="text-[11px] text-white/30">{item.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-white/15">{item.value}</span>
                      <CheckIcon className="h-3 w-3 text-emerald-500/40" />
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </R>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          ACT 2 — The Day
      ══════════════════════════════════════════════════════════════ */}
      <section className="relative py-40 px-6">
        <div className="mx-auto max-w-2xl text-center">
          <R>
            <p className="text-[9px] text-[#A78BFA]/15 tracking-[0.5em] uppercase mb-6">Acte II</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-[1.15]">
              <span className="text-white/80">La journée,</span><br/>
              <span className="text-white/15">sans une seule interruption.</span>
            </h2>
          </R>
          <R delay={0.2}>
            <p className="text-[13px] text-white/12 leading-[2.2] mt-8 max-w-md mx-auto">
              14h — Un conflit d&apos;agenda. Résolu en silence.
              15h30 — Un email urgent. Répondu avec votre ton habituel.
              16h — Mode focus activé. 2 heures de calme absolu.
              Personne ne vous a dérangé. Tout a été géré.
            </p>
          </R>

          {/* Visual: Timeline */}
          <R delay={0.4}>
            <div className="mt-16 max-w-xs mx-auto text-left">
              {[
                { time: "09:30", text: "Réunion équipe — tout le monde prévenu", color: "bg-[#A78BFA]/30" },
                { time: "14:00", text: "Conflit résolu — créneau déplacé", color: "bg-[#FBBF7A]/30" },
                { time: "15:30", text: "Email urgent — répondu automatiquement", color: "bg-emerald-500/30" },
                { time: "16:00", text: "Mode focus — 2h de silence", color: "bg-[#F9A8D4]/30" },
              ].map((item, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -15 }} whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }} transition={{ delay: i * 0.12 }}
                  className="flex gap-4 mb-6 last:mb-0">
                  <div className="flex flex-col items-center">
                    <div className={`h-2 w-2 rounded-full ${item.color}`} />
                    {i < 3 && <div className="flex-1 w-px bg-white/[0.03] mt-1" />}
                  </div>
                  <div className="-mt-1">
                    <span className="text-[9px] text-white/10 font-mono">{item.time}</span>
                    <p className="text-[11px] text-white/25 mt-0.5">{item.text}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </R>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          ACT 3 — The Evening
      ══════════════════════════════════════════════════════════════ */}
      <section className="relative py-40 px-6">
        <div className="mx-auto max-w-2xl text-center">
          <R>
            <p className="text-[9px] text-[#F9A8D4]/15 tracking-[0.5em] uppercase mb-6">Acte III</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-[1.15]">
              <span className="text-white/80">Le soir,</span><br/>
              <span className="text-white/15">l&apos;esprit en paix.</span>
            </h2>
          </R>
          <R delay={0.2}>
            <p className="text-[13px] text-white/12 leading-[2.2] mt-8 max-w-md mx-auto">
              14 tâches terminées. 0 oubli. 0 stress.
              Demain est déjà préparé.
              Votre soirée vous appartient.
            </p>
          </R>

          {/* Visual: End of day summary */}
          <R delay={0.4}>
            <div className="mt-16 max-w-xs mx-auto">
              <div className="rounded-2xl border border-white/[0.03] bg-white/[0.008] p-6">
                <MoonIcon className="h-5 w-5 text-[#F9A8D4]/20 mx-auto mb-4" />
                <p className="text-[11px] text-white/20 text-center leading-[1.8]">
                  Bilan : 14 tâches terminées<br/>
                  Emails : 23 traités<br/>
                  Réunions : 3 complétées<br/>
                  Urgences : 0<br/>
                  <span className="text-[#FBBF7A]/25 mt-3 block">Demain est prêt. Bonne nuit.</span>
                </p>
              </div>
            </div>
          </R>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          WHAT CHANGES — Benefits
      ══════════════════════════════════════════════════════════════ */}
      <section className="py-32 px-6">
        <div className="mx-auto max-w-4xl">
          <R><div className="text-center mb-20">
            <p className="text-[9px] text-emerald-400/15 tracking-[0.5em] uppercase mb-6">Ce qui change</p>
            <h2 className="text-3xl sm:text-4xl font-bold">Pas un outil.<br/><span className="text-white/12">Une libération.</span></h2>
          </div></R>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: ClockIcon, title: "2 heures retrouvées", desc: "Chaque jour. L'invisible est absorbé. Votre temps revient.", g: "from-[#FBBF7A] to-[#F59E0B]" },
              { icon: SmileIcon, title: "L'esprit libre", desc: "Plus rien à retenir. Plus rien à craindre d'oublier.", g: "from-[#A78BFA] to-[#7C3AED]" },
              { icon: ShieldCheckIcon, title: "Zéro oubli", desc: "Deadlines, relances, suivis — tout est sous contrôle.", g: "from-emerald-400 to-emerald-600" },
              { icon: SparklesIcon, title: "Il vous connaît", desc: "Il apprend votre rythme. Il anticipe. Il comprend.", g: "from-[#F9A8D4] to-[#EC4899]" },
              { icon: UsersIcon, title: "Votre équipe aussi", desc: "Chaque collaborateur a son assistant. Le travail coule.", g: "from-[#818CF8] to-[#6366F1]" },
              { icon: HeartIcon, title: "Vous redevenez vous", desc: "Moins de gestion. Plus de création. Plus de vie.", g: "from-[#FBBF7A] to-[#F9A8D4]" },
            ].map((b, i) => (
              <R key={i} delay={i * 0.05}>
                <div className="group rounded-2xl border border-white/[0.02] bg-white/[0.008] p-6 hover:bg-white/[0.015] transition-all duration-500 hover:-translate-y-0.5">
                  <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${b.g} flex items-center justify-center mb-4 shadow-lg group-hover:scale-105 transition-transform`}>
                    <b.icon className="h-4 w-4 text-white" />
                  </div>
                  <h4 className="font-bold text-white/70 text-[13px] mb-1">{b.title}</h4>
                  <p className="text-[11px] text-white/15 leading-[1.8]">{b.desc}</p>
                </div>
              </R>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          VOICES — Minimal
      ══════════════════════════════════════════════════════════════ */}
      <section className="py-32 px-6">
        <div className="mx-auto max-w-3xl">
          <R><div className="text-center mb-16">
            <p className="text-[9px] text-white/8 tracking-[0.5em] uppercase mb-6">Ils ont essayé</p>
          </div></R>
          <div className="space-y-8">
            {[
              { text: "Je ne savais pas qu'on pouvait déléguer autant. Mes soirées m'appartiennent de nouveau.", name: "Sofia M.", role: "CEO" },
              { text: "C'est la première fois qu'un outil me donne le sentiment d'avoir un vrai partenaire.", name: "Karim B.", role: "CTO" },
              { text: "Jaido ne me demande rien. Il comprend. Et le matin, tout est prêt.", name: "Nadia K.", role: "Fondatrice" },
            ].map((v, i) => (
              <R key={i} delay={i * 0.1}>
                <div className="text-center">
                  <p className="text-[14px] text-white/20 leading-[2] italic max-w-lg mx-auto">&quot;{v.text}&quot;</p>
                  <p className="text-[10px] text-white/8 mt-4">{v.name} — {v.role}</p>
                </div>
                {i < 2 && <div className="w-8 h-px bg-white/[0.03] mx-auto mt-8" />}
              </R>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          FINAL — The Invitation
      ══════════════════════════════════════════════════════════════ */}
      <section className="py-40 px-6 relative overflow-hidden">
        <div className="absolute inset-0">
          <motion.div animate={{ opacity: [0.03, 0.08, 0.03] }} transition={{ duration: 8, repeat: Infinity }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full"
            style={{ background: "radial-gradient(circle, rgba(251,191,122,0.06), rgba(167,139,250,0.04), transparent 70%)" }} />
        </div>
        <div className="relative mx-auto max-w-lg text-center">
          <R>
            <motion.div animate={{ scale: [1, 1.02, 1] }} transition={{ duration: 6, repeat: Infinity }}
              className="inline-flex h-14 w-14 items-center justify-center rounded-2xl mb-10"
              style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4, #A78BFA)", boxShadow: "0 10px 40px rgba(251,191,122,0.04)" }}>
              <HeartIcon className="h-6 w-6 text-white" />
            </motion.div>

            <h2 className="text-3xl sm:text-4xl font-bold leading-tight mb-5">
              Je suis prêt<br/>quand vous l&apos;êtes.
            </h2>
            <p className="text-[13px] text-white/12 leading-[2] mb-12 max-w-xs mx-auto">
              Pas de configuration. Pas d&apos;apprentissage.
              Juste vous, et quelqu&apos;un qui veille.
            </p>
            <Link href={localePath("/dashboard/admin-login")}
              className="group relative inline-flex items-center gap-2 rounded-full px-10 py-4 text-[14px] font-medium overflow-hidden transition-all hover:-translate-y-0.5"
              style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4, #A78BFA)", boxShadow: "0 15px 50px rgba(251,191,122,0.05)" }}>
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/15 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              <span className="relative">Commencer à vivre mon temps</span>
              <ArrowRightIcon className="relative h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <p className="text-[8px] text-white/5 mt-8">Gratuit. Sans carte. Sans engagement.</p>
          </R>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────── */}
      <footer className="border-t border-white/[0.01] py-8 px-6">
        <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <div className="h-4 w-4 rounded-sm" style={{ background: "linear-gradient(135deg, #FBBF7A, #F9A8D4)" }} />
            <span className="text-[10px] text-white/15">Jaido © 2026</span>
          </div>
          <div className="flex gap-5 text-[8px] text-white/8">
            <a href="#" className="hover:text-white/20 transition-colors">Confidentialité</a>
            <a href="#" className="hover:text-white/20 transition-colors">CGU</a>
          </div>
        </div>
      </footer>
    </motion.div>
  );
}
