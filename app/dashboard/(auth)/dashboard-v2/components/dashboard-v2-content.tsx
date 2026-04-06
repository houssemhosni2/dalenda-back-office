"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useInView } from "motion/react";
import {
  TrendingUpIcon,
  TrendingDownIcon,
  UsersIcon,
  ZapIcon,
  CreditCardIcon,
  ActivityIcon,
  SparklesIcon,
  ArrowUpRightIcon,
  ArrowDownRightIcon,
  BrainCircuitIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  ClockIcon,
  CalendarIcon,
  MailIcon,
  ShieldCheckIcon,
  ServerIcon,
  DatabaseIcon,
  GlobeIcon,
  EyeIcon,
  MessageSquareIcon,
  ImageIcon,
  StarIcon,
  LightbulbIcon,
  BellIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// ─── Animated Number ──────────────────────────────────────────────────────────

function AnimNum({ target, prefix = "", suffix = "" }: { target: number; prefix?: string; suffix?: string }) {
  const [val, setVal] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return;
    let cur = 0;
    const step = target / 40;
    const t = setInterval(() => { cur += step; if (cur >= target) { setVal(target); clearInterval(t); } else setVal(Math.floor(cur)); }, 30);
    return () => clearInterval(t);
  }, [inView, target]);
  return <span ref={ref}>{prefix}{val.toLocaleString()}{suffix}</span>;
}

// ─── Reveal ───────────────────────────────────────────────────────────────────

function Rev({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const v = useInView(ref, { once: true, margin: "-30px" });
  return <motion.div ref={ref} initial={{ opacity: 0, y: 15 }} animate={v ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>{children}</motion.div>;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const revenueData = [
  { name: "Oct", value: 2800 }, { name: "Nov", value: 3200 }, { name: "Déc", value: 3600 },
  { name: "Jan", value: 4100 }, { name: "Fév", value: 4500 }, { name: "Mar", value: 5200 }, { name: "Avr", value: 5800 },
];

const usersData = [
  { name: "Lun", new: 47, active: 342 }, { name: "Mar", new: 52, active: 389 },
  { name: "Mer", new: 38, active: 412 }, { name: "Jeu", new: 65, active: 456 },
  { name: "Ven", new: 43, active: 398 }, { name: "Sam", new: 28, active: 234 }, { name: "Dim", new: 19, active: 189 },
];

const aiUsageData = [
  { name: "Lun", tokens: 2.4 }, { name: "Mar", tokens: 3.1 }, { name: "Mer", tokens: 2.8 },
  { name: "Jeu", tokens: 3.5 }, { name: "Ven", tokens: 3.2 }, { name: "Sam", tokens: 1.8 }, { name: "Dim", tokens: 1.2 },
];

const services = [
  { name: "API", status: "ok", latency: "42ms" },
  { name: "Database", status: "ok", latency: "8ms" },
  { name: "AI Service", status: "ok", latency: "340ms" },
  { name: "Storage", status: "ok", latency: "12ms" },
  { name: "Email", status: "warn", latency: "890ms" },
  { name: "Webhooks", status: "ok", latency: "23ms" },
];

const activityFeed = [
  { time: "Il y a 2 min", icon: UsersIcon, color: "text-blue-400", text: "Léa Dupont s'est inscrite", type: "user" },
  { time: "Il y a 8 min", icon: CreditCardIcon, color: "text-emerald-400", text: "Paiement reçu — 99€ Enterprise", type: "payment" },
  { time: "Il y a 15 min", icon: AlertTriangleIcon, color: "text-amber-400", text: "Email service: latence élevée (890ms)", type: "alert" },
  { time: "Il y a 23 min", icon: SparklesIcon, color: "text-violet-400", text: "15.4K tokens AI consommés (batch)", type: "ai" },
  { time: "Il y a 45 min", icon: ShieldCheckIcon, color: "text-red-400", text: "Post flaggé — spam score 0.89", type: "moderation" },
  { time: "Il y a 1h", icon: CalendarIcon, color: "text-cyan-400", text: "Automation: backup quotidien terminé", type: "auto" },
];

const aiInsights = [
  { icon: TrendingUpIcon, color: "text-emerald-400", bg: "bg-emerald-500/10", title: "Croissance utilisateurs", text: "Les inscriptions ont augmenté de 23% cette semaine. Principal driver : campagne email mardi." },
  { icon: AlertTriangleIcon, color: "text-amber-400", bg: "bg-amber-500/10", title: "Attention", text: "Le service Email montre une latence inhabituellement élevée (890ms vs 120ms habituel). Vérifier Sendgrid." },
  { icon: LightbulbIcon, color: "text-violet-400", bg: "bg-violet-500/10", title: "Suggestion", text: "34% des utilisateurs Free atteignent 80% de leur quota AI. Opportunité d'upgrade vers Starter." },
];

// ─── Time Greeting ────────────────────────────────────────────────────────────

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Bonjour";
  if (h < 18) return "Bon après-midi";
  return "Bonsoir";
}

function getDate() {
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date());
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DASHBOARD V2
// ═══════════════════════════════════════════════════════════════════════════════

export function DashboardV2Content() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="space-y-6 pb-8">

      {/* ── Smart Header ───────────────────────────────────────────── */}
      <Rev>
        <div className="rounded-2xl bg-gradient-to-r from-primary/5 via-violet-500/5 to-pink-500/5 border border-primary/10 p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(139,92,246,0.05),transparent_60%)]" />
          <div className="relative flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold tracking-tight">{getGreeting()}, Admin</h1>
                <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 3, repeat: Infinity }}
                  className="text-xl">👋</motion.div>
              </div>
              <p className="text-sm text-muted-foreground">{mounted ? getDate() : ""}</p>

              {/* AI Summary */}
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
                className="mt-4 flex items-start gap-2 rounded-xl bg-background/60 backdrop-blur border border-border/50 px-4 py-3 max-w-lg">
                <SparklesIcon className="h-4 w-4 text-violet-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-medium text-violet-600 dark:text-violet-400">Résumé IA</p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                    Votre plateforme performe bien. +12.5% d&apos;utilisateurs cette semaine.
                    1 alerte active sur le service Email. $5.2K de revenus ce mois (+15%).
                  </p>
                </div>
              </motion.div>
            </div>

            {/* Status pills */}
            <div className="hidden sm:flex flex-col gap-2">
              {[
                { label: "342 en ligne", color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/20", icon: UsersIcon },
                { label: "99.97% uptime", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/20", icon: ServerIcon },
                { label: "42ms latence", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/20", icon: ZapIcon },
              ].map((pill, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.1 }}
                  className={`flex items-center gap-2 rounded-full ${pill.bg} px-3 py-1.5`}>
                  <pill.icon className={`h-3 w-3 ${pill.color}`} />
                  <span className={`text-[11px] font-medium ${pill.color}`}>{pill.label}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </Rev>

      {/* ── KPI Cards — Asymmetric Layout ──────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Utilisateurs", value: 12847, trend: "+12.5%", up: true, icon: UsersIcon, color: "text-blue-500", bg: "bg-blue-500/10", spark: usersData.map(d => d.active) },
          { label: "Revenus MRR", value: 5200, prefix: "$", trend: "+15.2%", up: true, icon: CreditCardIcon, color: "text-emerald-500", bg: "bg-emerald-500/10", spark: revenueData.map(d => d.value) },
          { label: "Tokens AI", value: 15400000, suffix: "", trend: "+18%", up: true, icon: BrainCircuitIcon, color: "text-violet-500", bg: "bg-violet-500/10", spark: aiUsageData.map(d => d.tokens * 1000) },
          { label: "Taux de churn", value: 2.4, suffix: "%", trend: "-0.8%", up: false, icon: TrendingDownIcon, color: "text-rose-500", bg: "bg-rose-500/10", spark: [3.2, 3.0, 2.8, 2.6, 2.5, 2.4, 2.4] },
        ].map((kpi, i) => (
          <Rev key={i} delay={i * 0.08}>
            <Card className="group border-border/50 hover:shadow-md hover:border-border transition-all duration-300 overflow-hidden">
              <CardContent className="p-5 relative">
                {/* Mini sparkline background */}
                <div className="absolute bottom-0 right-0 w-24 h-12 opacity-20">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={kpi.spark.map((v, j) => ({ v }))}>
                      <Area type="monotone" dataKey="v" stroke="none" fill={kpi.up ? "rgb(16,185,129)" : "rgb(244,63,94)"} fillOpacity={0.4} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="relative">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.bg}`}>
                      <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
                    </div>
                    <span className={`flex items-center gap-0.5 text-[11px] font-semibold ${kpi.up ? "text-emerald-600" : "text-rose-500"}`}>
                      {kpi.up ? <ArrowUpRightIcon className="h-3 w-3" /> : <ArrowDownRightIcon className="h-3 w-3" />}
                      {kpi.trend}
                    </span>
                  </div>
                  <p className="text-2xl font-bold tracking-tight">
                    <AnimNum target={kpi.value} prefix={kpi.prefix} suffix={kpi.suffix} />
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{kpi.label}</p>
                </div>
              </CardContent>
            </Card>
          </Rev>
        ))}
      </div>

      {/* ── AI Insights Panel ──────────────────────────────────────── */}
      <Rev>
        <Card className="border-border/50 overflow-hidden">
          <CardContent className="p-0">
            <div className="flex items-center gap-2 px-5 pt-5 pb-3">
              <SparklesIcon className="h-4 w-4 text-violet-500" />
              <h3 className="text-sm font-semibold">Insights IA</h3>
              <span className="text-[10px] text-muted-foreground ml-auto">Mis à jour il y a 5 min</span>
            </div>
            <div className="divide-y divide-border/50">
              {aiInsights.map((insight, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-start gap-3 px-5 py-3.5 hover:bg-muted/30 transition-colors cursor-pointer">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${insight.bg} flex-shrink-0 mt-0.5`}>
                    <insight.icon className={`h-4 w-4 ${insight.color}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">{insight.title}</p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">{insight.text}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </Rev>

      {/* ── Charts Row ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Revenue Chart */}
        <Rev className="lg:col-span-7">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-sm font-semibold">Revenus mensuels</h3>
                  <p className="text-xs text-muted-foreground">Évolution sur 7 mois</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold">$5,200</p>
                  <p className="text-[10px] text-emerald-600 flex items-center gap-0.5 justify-end"><TrendingUpIcon className="h-3 w-3" /> +15.2%</p>
                </div>
              </div>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueData}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#999" }} />
                    <YAxis hide />
                    <Tooltip contentStyle={{ background: "rgba(0,0,0,0.8)", border: "none", borderRadius: 8, fontSize: 11, color: "#fff" }} />
                    <Area type="monotone" dataKey="value" stroke="#8B5CF6" strokeWidth={2} fill="url(#revGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </Rev>

        {/* AI Usage */}
        <Rev delay={0.1} className="lg:col-span-5">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-sm font-semibold">Consommation IA</h3>
                  <p className="text-xs text-muted-foreground">Tokens par jour (M)</p>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-emerald-600"><TrendingUpIcon className="h-3 w-3" /> +18%</div>
              </div>

              {/* Mini stat cards */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                {[
                  { label: "Tokens", value: "15.4M", color: "text-violet-500" },
                  { label: "Images", value: "2,310", color: "text-pink-500" },
                  { label: "Conversations", value: "7,850", color: "text-blue-500" },
                ].map((s, i) => (
                  <div key={i} className="rounded-lg bg-muted/30 p-2.5 text-center">
                    <p className={`text-sm font-bold ${s.color}`}>{s.value}</p>
                    <p className="text-[9px] text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>

              <div className="h-[120px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={aiUsageData}>
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: "#999" }} />
                    <Tooltip contentStyle={{ background: "rgba(0,0,0,0.8)", border: "none", borderRadius: 8, fontSize: 11, color: "#fff" }} />
                    <Bar dataKey="tokens" fill="#8B5CF6" radius={[4, 4, 0, 0]} opacity={0.8} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </Rev>
      </div>

      {/* ── Bottom Row: Services + Activity ─────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Service Health */}
        <Rev className="lg:col-span-4">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <ServerIcon className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold">Santé des services</h3>
              </div>
              <div className="space-y-2">
                {services.map((svc, i) => (
                  <motion.div key={i} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
                    transition={{ delay: i * 0.06 }}
                    className="flex items-center justify-between py-1.5">
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${svc.status === "ok" ? "bg-emerald-500" : "bg-amber-500 animate-pulse"}`} />
                      <span className="text-xs">{svc.name}</span>
                    </div>
                    <span className={`text-[10px] font-mono ${svc.status === "ok" ? "text-muted-foreground" : "text-amber-500 font-semibold"}`}>{svc.latency}</span>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </Rev>

        {/* Activity Feed */}
        <Rev delay={0.1} className="lg:col-span-8">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <ActivityIcon className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold">Activité en direct</h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] text-muted-foreground">En direct</span>
                </div>
              </div>
              <div className="space-y-1">
                {activityFeed.map((item, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                    transition={{ delay: i * 0.06 }}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted/30 transition-colors">
                    <div className={`flex h-7 w-7 items-center justify-center rounded-lg bg-muted/50 flex-shrink-0`}>
                      <item.icon className={`h-3.5 w-3.5 ${item.color}`} />
                    </div>
                    <p className="text-xs flex-1 truncate">{item.text}</p>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">{item.time}</span>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </Rev>
      </div>
    </div>
  );
}
