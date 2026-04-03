"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useInView, AnimatePresence } from "motion/react";
import Link from "next/link";
import {
  BrainCircuitIcon,
  SparklesIcon,
  ShieldCheckIcon,
  ZapIcon,
  UsersIcon,
  BarChart3Icon,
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
  LayersIcon,
  LockIcon,
  CreditCardIcon,
  BellIcon,
  CalendarIcon,
  FileTextIcon,
  DatabaseIcon,
  ActivityIcon,
  TrendingUpIcon,
  MousePointerClickIcon,
} from "lucide-react";

// ─── Animated Counter ─────────────────────────────────────────────────────────

function AnimatedCounter({ target, suffix = "", prefix = "" }: { target: number; suffix?: string; prefix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (!isInView) return;
    const duration = 2000;
    const steps = 60;
    const increment = target / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(current));
    }, duration / steps);
    return () => clearInterval(timer);
  }, [isInView, target]);

  return <span ref={ref}>{prefix}{count.toLocaleString()}{suffix}</span>;
}

// ─── Floating Particle ────────────────────────────────────────────────────────

function FloatingOrb({ size, color, x, y, delay }: { size: number; color: string; x: string; y: string; delay: number }) {
  return (
    <motion.div
      className="absolute rounded-full blur-3xl pointer-events-none"
      style={{ width: size, height: size, left: x, top: y, background: color }}
      animate={{ y: [0, -30, 0, 30, 0], x: [0, 20, 0, -20, 0], scale: [1, 1.1, 1, 0.9, 1] }}
      transition={{ duration: 8 + delay, repeat: Infinity, ease: "easeInOut", delay }}
    />
  );
}

// ─── Feature Card ─────────────────────────────────────────────────────────────

function FeatureCard({ icon: Icon, title, description, color, delay }: { icon: React.ElementType; title: string; description: string; color: string; delay: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay, duration: 0.6, ease: "easeOut" }}
      className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-6 hover:bg-white/10 transition-all duration-500 hover:-translate-y-1"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <div className={`relative flex h-12 w-12 items-center justify-center rounded-xl ${color} mb-4`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
      <h3 className="relative text-lg font-bold text-white mb-2">{title}</h3>
      <p className="relative text-sm text-white/60 leading-relaxed">{description}</p>
    </motion.div>
  );
}

// ─── Agent Card (like ClickUp Super Agent) ────────────────────────────────────

function AgentCard({ name, role, gradient, icon: Icon, stats, delay }: { name: string; role: string; gradient: string; icon: React.ElementType; stats: string; delay: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-30px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, scale: 0.8, rotateY: -15 }}
      animate={isInView ? { opacity: 1, scale: 1, rotateY: 0 } : {}}
      transition={{ delay, duration: 0.7, type: "spring" }}
      whileHover={{ scale: 1.05, rotateY: 5 }}
      className="relative group cursor-pointer"
      style={{ perspective: 1000 }}
    >
      <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${gradient} opacity-20 blur-xl group-hover:opacity-40 transition-opacity duration-500`} />
      <div className="relative rounded-2xl border border-white/10 bg-black/40 backdrop-blur-xl p-6 overflow-hidden">
        {/* Shine effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />

        <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} mb-4 shadow-lg`}>
          <Icon className="h-7 w-7 text-white" />
        </div>
        <h4 className="text-white font-bold text-lg">{name}</h4>
        <p className="text-white/50 text-sm mt-1">{role}</p>
        <div className="mt-4 flex items-center gap-2">
          <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-emerald-400 text-xs font-medium">{stats}</span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Pricing Card ─────────────────────────────────────────────────────────────

function PricingCard({ name, price, features, popular, delay }: { name: string; price: string; features: string[]; popular?: boolean; delay: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-30px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay, duration: 0.6 }}
      className={`relative rounded-2xl border p-8 ${popular ? "border-violet-500/50 bg-gradient-to-b from-violet-500/10 to-transparent scale-105" : "border-white/10 bg-white/5"}`}
    >
      {popular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="rounded-full bg-gradient-to-r from-violet-500 to-purple-500 px-4 py-1 text-xs font-bold text-white">Populaire</span>
        </div>
      )}
      <h3 className="text-xl font-bold text-white">{name}</h3>
      <div className="mt-4 mb-6">
        <span className="text-4xl font-bold text-white">{price}</span>
        {price !== "Sur devis" && <span className="text-white/50 text-sm">/mois</span>}
      </div>
      <ul className="space-y-3 mb-8">
        {features.map((f, i) => (
          <li key={i} className="flex items-center gap-2 text-sm text-white/70">
            <CheckIcon className="h-4 w-4 text-emerald-400 flex-shrink-0" />
            {f}
          </li>
        ))}
      </ul>
      <button className={`w-full rounded-xl py-3 text-sm font-bold transition-all ${popular ? "bg-gradient-to-r from-violet-500 to-purple-500 text-white hover:shadow-lg hover:shadow-violet-500/30" : "bg-white/10 text-white hover:bg-white/20"}`}>
        Commencer
      </button>
    </motion.div>
  );
}

// ─── Main Landing Page ────────────────────────────────────────────────────────

export default function LandingPage() {
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.15], [1, 0.95]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white overflow-x-hidden">
      {/* ═══════════════════════════════════════════════════════════════
          NAVBAR
      ═══════════════════════════════════════════════════════════════ */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-[#0a0a0f]/80 backdrop-blur-xl"
      >
        <div className="mx-auto max-w-7xl flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-600">
              <BrainCircuitIcon className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-bold">Jaido</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-white/60">
            <a href="#features" className="hover:text-white transition-colors">Fonctions</a>
            <a href="#agents" className="hover:text-white transition-colors">IA Agents</a>
            <a href="#pricing" className="hover:text-white transition-colors">Tarifs</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/fr/dashboard/admin-login" className="text-sm text-white/60 hover:text-white transition-colors">Connexion</Link>
            <Link href="/fr/dashboard/admin-login" className="rounded-lg bg-gradient-to-r from-violet-500 to-purple-600 px-5 py-2 text-sm font-semibold hover:shadow-lg hover:shadow-violet-500/30 transition-all">
              Commencer
            </Link>
          </div>
        </div>
      </motion.nav>

      {/* ═══════════════════════════════════════════════════════════════
          HERO SECTION — Super Agent Style
      ═══════════════════════════════════════════════════════════════ */}
      <motion.section style={{ opacity: heroOpacity, scale: heroScale }} className="relative min-h-screen flex items-center pt-20 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0">
          <FloatingOrb size={500} color="rgba(139, 92, 246, 0.12)" x="5%" y="15%" delay={0} />
          <FloatingOrb size={400} color="rgba(59, 130, 246, 0.08)" x="75%" y="5%" delay={2} />
          <FloatingOrb size={300} color="rgba(236, 72, 153, 0.08)" x="60%" y="65%" delay={4} />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:80px_80px]" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-6 w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* LEFT — Text content */}
          <div>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
              className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 mb-6">
              <SparklesIcon className="h-3.5 w-3.5 text-violet-400" />
              <span className="text-xs font-medium text-violet-300">Votre Secrétaire IA</span>
            </motion.div>

            <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 0.8 }}
              className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-[0.95] tracking-tight mb-6">
              <span className="block">Jaido</span>
              <span className="block mt-2 bg-gradient-to-r from-violet-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                Super Agent
              </span>
            </motion.h1>

            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }}
              className="max-w-lg text-lg text-white/50 mb-8 leading-relaxed">
              Votre assistant IA qui gère votre entreprise 24/7. Chat, images, code, modération, facturation — déléguez tout.
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }}
              className="flex flex-col sm:flex-row gap-4 mb-10">
              <Link href="/fr/dashboard/admin-login" className="group flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 px-8 py-4 text-base font-bold shadow-2xl shadow-violet-500/25 hover:shadow-violet-500/40 transition-all hover:-translate-y-0.5">
                Créer votre agent
                <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <button className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-8 py-4 text-base font-medium hover:bg-white/10 transition-all">
                <PlayIcon className="h-4 w-4" /> Voir la démo
              </button>
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }}
              className="flex gap-10 flex-wrap">
              {[
                { value: 12847, suffix: "+", label: "Utilisateurs" },
                { value: 99, suffix: ".9%", label: "Uptime" },
                { value: 10, suffix: "", label: "Agents IA" },
              ].map((stat, i) => (
                <div key={i}>
                  <p className="text-2xl font-bold text-white"><AnimatedCounter target={stat.value} suffix={stat.suffix} /></p>
                  <p className="text-xs text-white/40 mt-1">{stat.label}</p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* RIGHT — Super Agent Character */}
          <div className="relative flex items-center justify-center lg:justify-end">
            {/* Glow behind character */}
            <motion.div
              animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
              transition={{ duration: 4, repeat: Infinity }}
              className="absolute w-[500px] h-[500px] rounded-full bg-gradient-to-br from-violet-500/20 via-purple-500/15 to-pink-500/20 blur-3xl"
            />

            {/* Character container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.8, duration: 1, type: "spring" }}
              className="relative"
            >
              {/* Orbiting ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute inset-[-40px] rounded-full border border-violet-500/10"
              >
                <div className="absolute -top-1.5 left-1/2 h-3 w-3 rounded-full bg-violet-500 shadow-lg shadow-violet-500/50" />
                <div className="absolute -bottom-1.5 left-1/2 h-2 w-2 rounded-full bg-pink-500 shadow-lg shadow-pink-500/50" />
              </motion.div>

              {/* Second orbit */}
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                className="absolute inset-[-70px] rounded-full border border-pink-500/5"
              >
                <div className="absolute top-1/2 -right-1.5 h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400/50" />
              </motion.div>

              {/* Main Agent Body */}
              <motion.div
                animate={{ y: [0, -12, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="relative"
              >
                {/* Head + Body */}
                <div className="relative w-72 h-80 flex flex-col items-center">
                  {/* Head glow */}
                  <div className="absolute top-8 w-40 h-40 rounded-full bg-gradient-to-br from-violet-500/30 to-purple-600/30 blur-2xl" />

                  {/* Head */}
                  <motion.div className="relative z-10">
                    {/* Face circle */}
                    <div className="w-36 h-36 rounded-full bg-gradient-to-b from-[#1a1a2e] to-[#16162a] border-2 border-violet-500/20 flex items-center justify-center relative overflow-hidden shadow-2xl shadow-violet-500/20">
                      {/* Inner glow */}
                      <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-transparent" />

                      {/* Visor / Eyes — Gradient glasses like ClickUp */}
                      <motion.div
                        animate={{ scale: [1, 1.02, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="relative w-28 h-12 rounded-2xl overflow-hidden"
                        style={{ background: "linear-gradient(135deg, #f97316, #ec4899, #8b5cf6, #3b82f6)" }}
                      >
                        {/* Shine sweep */}
                        <motion.div
                          animate={{ x: ["-100%", "200%"] }}
                          transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
                          className="absolute inset-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12"
                        />
                        {/* Eyes */}
                        <div className="absolute inset-0 flex items-center justify-center gap-8">
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
                            className="w-4 h-5 rounded-full bg-white/90 shadow-lg shadow-white/30"
                          />
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ duration: 3, repeat: Infinity, delay: 0.7 }}
                            className="w-4 h-5 rounded-full bg-white/90 shadow-lg shadow-white/30"
                          />
                        </div>
                      </motion.div>
                    </div>

                    {/* Antenna / top glow */}
                    <motion.div
                      animate={{ opacity: [0.5, 1, 0.5], scale: [0.8, 1, 0.8] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-violet-400 shadow-xl shadow-violet-400/60 flex items-center justify-center"
                    >
                      <div className="w-2 h-2 rounded-full bg-white" />
                    </motion.div>
                  </motion.div>

                  {/* Body */}
                  <div className="relative -mt-4 z-0">
                    <div className="w-44 h-36 rounded-3xl bg-gradient-to-b from-[#1a1a2e] to-[#0f0f1a] border border-violet-500/15 flex items-center justify-center shadow-2xl">
                      {/* Chest glow */}
                      <motion.div
                        animate={{ opacity: [0.3, 0.7, 0.3], scale: [0.9, 1.1, 0.9] }}
                        transition={{ duration: 3, repeat: Infinity }}
                        className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-xl shadow-violet-500/40"
                      >
                        <BrainCircuitIcon className="h-8 w-8 text-white" />
                      </motion.div>
                    </div>

                    {/* Arms */}
                    <motion.div
                      animate={{ rotate: [0, -8, 0, 8, 0] }}
                      transition={{ duration: 4, repeat: Infinity }}
                      className="absolute -left-8 top-4 w-8 h-24 rounded-full bg-gradient-to-b from-[#1a1a2e] to-[#16162a] border border-violet-500/10"
                    />
                    <motion.div
                      animate={{ rotate: [0, 8, 0, -8, 0] }}
                      transition={{ duration: 4, repeat: Infinity }}
                      className="absolute -right-8 top-4 w-8 h-24 rounded-full bg-gradient-to-b from-[#1a1a2e] to-[#16162a] border border-violet-500/10"
                    />
                  </div>
                </div>

                {/* Badge: Super Agent */}
                <motion.div
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1.5, type: "spring" }}
                  className="absolute top-2 left-1/2 -translate-x-1/2 -translate-y-full"
                >
                  <div className="flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 px-4 py-1.5 shadow-2xl">
                    <BrainCircuitIcon className="h-3.5 w-3.5 text-violet-400" />
                    <span className="text-xs font-bold text-white">Super Agent</span>
                  </div>
                </motion.div>
              </motion.div>

              {/* Floating Tags around character */}
              {/* Left tags */}
              <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.8 }}
                className="absolute left-[-140px] top-[15%]">
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 0.2 }}>
                  <div className="flex items-center gap-2 rounded-xl bg-white/5 backdrop-blur border border-white/10 px-3 py-2 shadow-xl">
                    <span className="text-lg">💬</span>
                    <div>
                      <p className="text-[10px] font-bold text-white uppercase tracking-wider">AI CHAT</p>
                      <p className="text-[9px] text-white/40">24/7</p>
                    </div>
                  </div>
                  <svg className="absolute -right-6 top-1/2 -translate-y-1/2 w-6 h-px"><line x1="0" y1="0" x2="24" y2="0" stroke="rgba(139,92,246,0.3)" strokeDasharray="4 4" /></svg>
                </motion.div>
              </motion.div>

              <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.1 }}
                className="absolute left-[-160px] top-[50%]">
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 0.8 }}>
                  <div className="flex items-center gap-2 rounded-xl bg-white/5 backdrop-blur border border-white/10 px-3 py-2 shadow-xl">
                    <span className="text-lg">🛡️</span>
                    <div>
                      <p className="text-[10px] font-bold text-white uppercase tracking-wider">SÉCURITÉ</p>
                      <p className="text-[9px] text-white/40">99.9%</p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>

              <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.4 }}
                className="absolute left-[-130px] bottom-[10%]">
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 1.4 }}>
                  <div className="flex items-center gap-2 rounded-xl bg-white/5 backdrop-blur border border-white/10 px-3 py-2 shadow-xl">
                    <span className="text-lg">⚡</span>
                    <div>
                      <p className="text-[10px] font-bold text-white uppercase tracking-wider">AUTOMATISE</p>
                      <p className="text-[9px] text-white/40">Tout</p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>

              {/* Right tags */}
              <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.9 }}
                className="absolute right-[-150px] top-[10%]">
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}>
                  <div className="flex items-center gap-2 rounded-xl bg-white/5 backdrop-blur border border-white/10 px-3 py-2 shadow-xl">
                    <span className="text-lg">🎨</span>
                    <div>
                      <p className="text-[10px] font-bold text-white uppercase tracking-wider">IMAGES</p>
                      <p className="text-[9px] text-white/40">DALL-E 3</p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>

              <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.2 }}
                className="absolute right-[-140px] top-[45%]">
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 1.1 }}>
                  <div className="flex items-center gap-2 rounded-xl bg-white/5 backdrop-blur border border-white/10 px-3 py-2 shadow-xl">
                    <span className="text-lg">💻</span>
                    <div>
                      <p className="text-[10px] font-bold text-white uppercase tracking-wider">CODE</p>
                      <p className="text-[9px] text-white/40">Codestral</p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>

              <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.5 }}
                className="absolute right-[-160px] bottom-[15%]">
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity, delay: 1.7 }}>
                  <div className="flex items-center gap-2 rounded-xl bg-white/5 backdrop-blur border border-white/10 px-3 py-2 shadow-xl">
                    <span className="text-lg">🌍</span>
                    <div>
                      <p className="text-[10px] font-bold text-white uppercase tracking-wider">TRADUIT</p>
                      <p className="text-[9px] text-white/40">5 langues</p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>

              {/* Particle sparkles */}
              {mounted && [0,1,2,3,4,5].map(i => (
                <motion.div
                  key={i}
                  animate={{ y: [0, -40, 0], opacity: [0, 1, 0], x: [0, (i%2===0?1:-1)*20, 0] }}
                  transition={{ duration: 2 + i*0.3, repeat: Infinity, delay: i*0.5 }}
                  className="absolute"
                  style={{ left: `${20 + i*12}%`, top: `${30 + (i%3)*20}%` }}
                >
                  <SparklesIcon className="h-3 w-3 text-violet-400/60" />
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>

        {/* Scroll indicator */}
        <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2">
          <ChevronDownIcon className="h-6 w-6 text-white/20" />
        </motion.div>
      </motion.section>

      {/* ═══════════════════════════════════════════════════════════════
          FEATURES SECTION
      ═══════════════════════════════════════════════════════════════ */}
      <section id="features" className="relative py-32 px-6">
        <div className="mx-auto max-w-7xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-violet-400 text-sm font-semibold tracking-wider uppercase">Fonctionnalités</span>
            <h2 className="text-4xl lg:text-5xl font-bold mt-3 mb-4">Tout ce dont vous avez besoin</h2>
            <p className="text-white/50 max-w-xl mx-auto">Une plateforme complète pour gérer votre entreprise avec l&apos;intelligence artificielle.</p>
          </motion.div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard icon={MessageSquareIcon} title="AI Chat" description="Chatbot intelligent qui comprend le contexte et répond en plusieurs langues." color="bg-gradient-to-br from-blue-500 to-cyan-500" delay={0} />
            <FeatureCard icon={ImageIcon} title="Génération d'Images" description="Créez des visuels uniques à partir de simples descriptions textuelles." color="bg-gradient-to-br from-pink-500 to-rose-500" delay={0.1} />
            <FeatureCard icon={CodeIcon} title="Assistant Code" description="Aide au développement, debugging et refactoring avec l'IA." color="bg-gradient-to-br from-emerald-500 to-green-500" delay={0.2} />
            <FeatureCard icon={ShieldCheckIcon} title="Modération IA" description="Détection automatique de spam, contenu toxique et NSFW." color="bg-gradient-to-br from-red-500 to-orange-500" delay={0.3} />
            <FeatureCard icon={GlobeIcon} title="Traduction Multi-langues" description="Traduction instantanée entre FR, EN, AR, ES, DE." color="bg-gradient-to-br from-indigo-500 to-blue-500" delay={0.4} />
            <FeatureCard icon={ZapIcon} title="Automatisations" description="Workflows intelligents qui s'exécutent automatiquement." color="bg-gradient-to-br from-amber-500 to-orange-500" delay={0.5} />
            <FeatureCard icon={BarChart3Icon} title="Analytics Temps Réel" description="Tableaux de bord avec KPIs, graphiques et alertes." color="bg-gradient-to-br from-violet-500 to-purple-500" delay={0.6} />
            <FeatureCard icon={UsersIcon} title="Gestion d'Équipe" description="Rôles, permissions et collaboration en temps réel." color="bg-gradient-to-br from-cyan-500 to-teal-500" delay={0.7} />
            <FeatureCard icon={LockIcon} title="Sécurité Enterprise" description="2FA, IP whitelist, audit logs et conformité RGPD." color="bg-gradient-to-br from-slate-500 to-gray-600" delay={0.8} />
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          AI AGENTS SECTION (inspired by ClickUp Super Agent)
      ═══════════════════════════════════════════════════════════════ */}
      <section id="agents" className="relative py-32 px-6 overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-violet-500/5 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-emerald-400 text-sm font-semibold tracking-wider uppercase">Super Agents</span>
            <h2 className="text-4xl lg:text-5xl font-bold mt-3 mb-4">
              10 agents IA
              <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent"> travaillent pour vous</span>
            </h2>
            <p className="text-white/50 max-w-xl mx-auto">Chaque agent est spécialisé, entraîné et optimisé pour sa tâche. Ils ne dorment jamais.</p>
          </motion.div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <AgentCard name="Chat" role="Assistant conversationnel" gradient="from-blue-500 to-cyan-500" icon={MessageSquareIcon} stats="3 420 req/jour" delay={0} />
            <AgentCard name="Vision" role="Génération d'images" gradient="from-pink-500 to-rose-500" icon={ImageIcon} stats="450 images/jour" delay={0.1} />
            <AgentCard name="Guard" role="Modération contenu" gradient="from-red-500 to-orange-500" icon={ShieldCheckIcon} stats="99.9% précision" delay={0.2} />
            <AgentCard name="Coder" role="Assistant développeur" gradient="from-emerald-500 to-green-500" icon={CodeIcon} stats="780 assists/jour" delay={0.3} />
            <AgentCard name="Lingua" role="Traduction multi-langues" gradient="from-indigo-500 to-violet-500" icon={GlobeIcon} stats="5 langues" delay={0.4} />
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 mt-6">
            <AgentCard name="Scan" role="Détection de spam" gradient="from-amber-500 to-orange-500" icon={ActivityIcon} stats="4 200 scans/jour" delay={0.5} />
            <AgentCard name="Summary" role="Résumé de documents" gradient="from-violet-500 to-purple-500" icon={FileTextIcon} stats="180 docs/jour" delay={0.6} />
            <AgentCard name="Embed" role="Vectorisation RAG" gradient="from-orange-500 to-red-500" icon={DatabaseIcon} stats="8 900 vec/jour" delay={0.7} />
            <AgentCard name="Voice" role="Texte vers voix" gradient="from-teal-500 to-emerald-500" icon={BellIcon} stats="HD Quality" delay={0.8} />
            <AgentCard name="Mail" role="Rédaction d'emails" gradient="from-cyan-500 to-blue-500" icon={CalendarIcon} stats="Ton adaptatif" delay={0.9} />
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          SOCIAL PROOF
      ═══════════════════════════════════════════════════════════════ */}
      <section className="py-20 px-6 border-t border-white/5">
        <div className="mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="grid grid-cols-2 gap-8 sm:grid-cols-4 text-center"
          >
            {[
              { value: 12847, label: "Utilisateurs", suffix: "+" },
              { value: 2, label: "Requêtes IA", suffix: "M+" },
              { value: 156, label: "Entreprises", suffix: "+" },
              { value: 99, label: "Satisfaction", suffix: "%" },
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <p className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">
                  <AnimatedCounter target={stat.value} suffix={stat.suffix} />
                </p>
                <p className="text-sm text-white/40 mt-2">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          PRICING SECTION
      ═══════════════════════════════════════════════════════════════ */}
      <section id="pricing" className="relative py-32 px-6">
        <div className="mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-amber-400 text-sm font-semibold tracking-wider uppercase">Tarifs</span>
            <h2 className="text-4xl lg:text-5xl font-bold mt-3 mb-4">Simple et transparent</h2>
            <p className="text-white/50 max-w-xl mx-auto">Pas de frais cachés. Commencez gratuitement et évoluez selon vos besoins.</p>
          </motion.div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <PricingCard name="Free" price="0€" delay={0} features={["150 requêtes AI/mois", "1 workspace", "0.5 Go stockage", "Chat Assistant"]} />
            <PricingCard name="Starter" price="9€" delay={0.1} features={["3 000 requêtes AI/mois", "3 workspaces", "5 Go stockage", "5 Agents IA", "Support email"]} />
            <PricingCard name="Pro" price="29€" delay={0.2} popular features={["Requêtes AI illimitées", "10 workspaces", "25 Go stockage", "10 Agents IA", "Support prioritaire", "API Access"]} />
            <PricingCard name="Enterprise" price="Sur devis" delay={0.3} features={["Tout illimité", "Workspaces illimités", "100 Go stockage", "Agents personnalisés", "SLA 99.99%", "Account Manager"]} />
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          FINAL CTA
      ═══════════════════════════════════════════════════════════════ */}
      <section className="relative py-32 px-6 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gradient-to-r from-violet-500/20 to-pink-500/20 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity }}
              className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 mb-8 shadow-2xl shadow-violet-500/30"
            >
              <RocketIcon className="h-10 w-10 text-white" />
            </motion.div>
            <h2 className="text-4xl lg:text-5xl font-bold mb-4">Prêt à transformer votre entreprise ?</h2>
            <p className="text-white/50 text-lg mb-8">Rejoignez les 12 000+ entreprises qui utilisent Jaido pour automatiser leur quotidien.</p>
            <Link href="/fr/dashboard/admin-login" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 px-10 py-4 text-lg font-bold shadow-2xl shadow-violet-500/25 hover:shadow-violet-500/40 transition-all hover:-translate-y-0.5">
              Commencer maintenant
              <ArrowRightIcon className="h-5 w-5" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          FOOTER
      ═══════════════════════════════════════════════════════════════ */}
      <footer className="border-t border-white/5 py-12 px-6">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-600">
              <BrainCircuitIcon className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-bold">Jaido</span>
            <span className="text-white/30 text-sm ml-2">© 2026</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-white/40">
            <a href="#" className="hover:text-white transition-colors">Confidentialité</a>
            <a href="#" className="hover:text-white transition-colors">CGU</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
