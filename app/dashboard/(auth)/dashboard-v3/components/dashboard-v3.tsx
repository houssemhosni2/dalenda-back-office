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
  ServerIcon,
  ShieldCheckIcon,
  CalendarIcon,
  MailIcon,
  ImageIcon,
  MessageSquareIcon,
  RocketIcon,
  EyeIcon,
  LightbulbIcon,
  TargetIcon,
  GlobeIcon,
  StarIcon,
  BellIcon,
  ChevronRightIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// ─── Animated Number ──────────────────────────────────────────────────────────

function Num({ target, prefix = "", suffix = "" }: { target: number; prefix?: string; suffix?: string }) {
  const [val, setVal] = useState(0);
  const ref = useRef(null);
  const v = useInView(ref, { once: true });
  useEffect(() => {
    if (!v) return;
    let cur = 0;
    const step = target / 35;
    const t = setInterval(() => { cur += step; if (cur >= target) { setVal(target); clearInterval(t); } else setVal(Math.floor(cur)); }, 25);
    return () => clearInterval(t);
  }, [v, target]);
  return <span ref={ref}>{prefix}{val.toLocaleString()}{suffix}</span>;
}

// ─── Reveal ───────────────────────────────────────────────────────────────────

function R({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const v = useInView(ref, { once: true, margin: "-20px" });
  return <motion.div ref={ref} initial={{ opacity: 0, y: 12 }} animate={v ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>{children}</motion.div>;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const revenueData = [
  { m: "Sep", v: 2400 }, { m: "Oct", v: 2800 }, { m: "Nov", v: 3200 }, { m: "Déc", v: 3600 },
  { m: "Jan", v: 4100 }, { m: "Fév", v: 4500 }, { m: "Mar", v: 5200 }, { m: "Avr", v: 5800 },
];

const weeklyUsers = [
  { d: "L", n: 47, a: 342 }, { d: "M", n: 52, a: 389 }, { d: "Me", n: 38, a: 412 },
  { d: "J", n: 65, a: 456 }, { d: "V", n: 43, a: 398 }, { d: "S", n: 28, a: 234 }, { d: "D", n: 19, a: 189 },
];

const aiBreakdown = [
  { name: "Chat", value: 45, color: "#818CF8" },
  { name: "Images", value: 25, color: "#F472B6" },
  { name: "Embed", value: 15, color: "#34D399" },
  { name: "Code", value: 10, color: "#FBBF24" },
  { name: "Autres", value: 5, color: "#94A3B8" },
];

const forecast = [
  { m: "Avr", actual: 5800, predicted: null },
  { m: "Mai", actual: null, predicted: 6400 },
  { m: "Jun", actual: null, predicted: 7100 },
  { m: "Jul", actual: null, predicted: 7800 },
];

const timeline = [
  { t: "14:32", icon: UsersIcon, c: "text-blue-400", bg: "bg-blue-500/10", text: "Léa Dupont inscrite — Plan Starter", tag: "Inscription" },
  { t: "14:28", icon: CreditCardIcon, c: "text-emerald-400", bg: "bg-emerald-500/10", text: "Paiement Enterprise reçu — $99", tag: "Paiement" },
  { t: "14:15", icon: AlertTriangleIcon, c: "text-amber-400", bg: "bg-amber-500/10", text: "Service Email — latence 890ms", tag: "Alerte" },
  { t: "14:08", icon: BrainCircuitIcon, c: "text-violet-400", bg: "bg-violet-500/10", text: "Batch AI — 15.4K tokens traités", tag: "IA" },
  { t: "13:52", icon: ShieldCheckIcon, c: "text-red-400", bg: "bg-red-500/10", text: "Post communauté flaggé — spam 0.89", tag: "Modération" },
  { t: "13:30", icon: CalendarIcon, c: "text-cyan-400", bg: "bg-cyan-500/10", text: "Backup quotidien terminé — 2.4 Go", tag: "Auto" },
];

// ─── Time Greeting ────────────────────────────────────────────────────────────

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return { text: "Bonjour", emoji: "☀️", mood: "Votre plateforme démarre bien aujourd'hui" };
  if (h < 18) return { text: "Bon après-midi", emoji: "🚀", mood: "Votre plateforme est en pleine croissance" };
  return { text: "Bonsoir", emoji: "🌙", mood: "Bilan positif de la journée" };
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DASHBOARD V3 — BENTO GRID + AI COMMAND CENTER
// ═══════════════════════════════════════════════════════════════════════════════

export function DashboardV3() {
  const [mounted, setMounted] = useState(false);
  const [expandedInsight, setExpandedInsight] = useState<number | null>(null);
  useEffect(() => setMounted(true), []);

  const greeting = getGreeting();
  const now = mounted ? new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date()) : "";

  return (
    <div className="space-y-5 pb-8">

      {/* ══ HERO HEADER — AI Command Center ══════════════════════════ */}
      <R>
        <div className="relative rounded-2xl overflow-hidden">
          {/* Gradient bg */}
          <div className="absolute inset-0 bg-gradient-to-br from-violet-600/[0.08] via-primary/[0.05] to-pink-500/[0.06]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(139,92,246,0.06),transparent_50%)]" />

          <div className="relative p-6">
            {/* Top bar */}
            <div className="flex items-start justify-between mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{greeting.emoji}</span>
                  <h1 className="text-xl font-bold">{greeting.text}, Admin</h1>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{now}</p>
              </div>
              <div className="flex items-center gap-2">
                <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity }}
                  className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">Tous les systèmes OK</span>
                </motion.div>
              </div>
            </div>

            {/* AI Insight — Big card */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
              className="rounded-xl bg-background/70 backdrop-blur-xl border border-border/50 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex-shrink-0 shadow-lg shadow-violet-500/20">
                  <SparklesIcon className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-semibold">Jaido Intelligence</p>
                    <Badge variant="outline" className="text-[9px] h-4">Auto-généré</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {greeting.mood}. <span className="text-emerald-600 font-medium">+12.5% d&apos;utilisateurs</span> cette semaine.
                    Revenus MRR à <span className="text-violet-600 font-medium">$5,800</span> (+15%).
                    <span className="text-amber-600 font-medium"> 1 alerte active</span> : service Email (latence élevée).
                    Suggestion : <span className="text-blue-600 font-medium">34% des utilisateurs Free sont proches du quota</span> — campagne d&apos;upgrade recommandée.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </R>

      {/* ══ BENTO GRID — Asymmetric KPI Layout ═══════════════════════ */}
      <div className="grid grid-cols-6 gap-4">
        {/* KPI 1 — Large (2 cols) */}
        <R className="col-span-6 sm:col-span-3 lg:col-span-2">
          <Card className="border-border/50 group hover:shadow-md hover:border-primary/20 transition-all duration-300 h-full">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10"><UsersIcon className="h-5 w-5 text-blue-500" /></div>
                <Badge className="bg-emerald-500/10 text-emerald-600 border-0 text-[10px] gap-1"><ArrowUpRightIcon className="h-3 w-3" />+12.5%</Badge>
              </div>
              <p className="text-3xl font-bold tracking-tight"><Num target={12847} /></p>
              <p className="text-xs text-muted-foreground mt-1">Utilisateurs inscrits</p>
              <div className="mt-3 h-12 -mx-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weeklyUsers}>
                    <defs><linearGradient id="ugr" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} /><stop offset="95%" stopColor="#3B82F6" stopOpacity={0} /></linearGradient></defs>
                    <Area type="monotone" dataKey="a" stroke="#3B82F6" strokeWidth={1.5} fill="url(#ugr)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </R>

        {/* KPI 2 */}
        <R delay={0.06} className="col-span-3 lg:col-span-1">
          <Card className="border-border/50 group hover:shadow-md hover:border-primary/20 transition-all h-full">
            <CardContent className="p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 mb-3"><CreditCardIcon className="h-4 w-4 text-emerald-500" /></div>
              <p className="text-2xl font-bold"><Num target={5800} prefix="$" /></p>
              <p className="text-[10px] text-muted-foreground mt-0.5">MRR</p>
              <p className="text-[10px] text-emerald-600 mt-2 flex items-center gap-0.5"><ArrowUpRightIcon className="h-3 w-3" />+15.2%</p>
            </CardContent>
          </Card>
        </R>

        {/* KPI 3 */}
        <R delay={0.12} className="col-span-3 lg:col-span-1">
          <Card className="border-border/50 group hover:shadow-md hover:border-primary/20 transition-all h-full">
            <CardContent className="p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 mb-3"><BrainCircuitIcon className="h-4 w-4 text-violet-500" /></div>
              <p className="text-2xl font-bold"><Num target={15} suffix="M" /></p>
              <p className="text-[10px] text-muted-foreground mt-0.5">Tokens IA</p>
              <p className="text-[10px] text-violet-600 mt-2 flex items-center gap-0.5"><ArrowUpRightIcon className="h-3 w-3" />+18%</p>
            </CardContent>
          </Card>
        </R>

        {/* KPI 4 + 5 stacked */}
        <R delay={0.18} className="col-span-6 sm:col-span-3 lg:col-span-2">
          <div className="grid grid-rows-2 gap-4 h-full">
            <Card className="border-border/50 hover:shadow-md transition-all">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 flex-shrink-0"><ActivityIcon className="h-5 w-5 text-amber-500" /></div>
                <div>
                  <p className="text-lg font-bold"><Num target={342} /></p>
                  <p className="text-[10px] text-muted-foreground">En ligne maintenant</p>
                </div>
                <div className="ml-auto flex items-center gap-1"><div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /><span className="text-[9px] text-emerald-500">Live</span></div>
              </CardContent>
            </Card>
            <Card className="border-border/50 hover:shadow-md transition-all">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 flex-shrink-0"><TrendingDownIcon className="h-5 w-5 text-rose-500" /></div>
                <div>
                  <p className="text-lg font-bold"><Num target={2} suffix=".4%" /></p>
                  <p className="text-[10px] text-muted-foreground">Taux de churn</p>
                </div>
                <Badge className="ml-auto bg-emerald-500/10 text-emerald-600 border-0 text-[9px]">-0.8%</Badge>
              </CardContent>
            </Card>
          </div>
        </R>
      </div>

      {/* ══ MAIN GRID — Charts + Feed + Predictions ══════════════════ */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">

        {/* Revenue + Forecast — 8 cols */}
        <R className="lg:col-span-8">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-sm font-semibold">Revenus & Prévisions</h3>
                <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-violet-500" /> Réel</span>
                  <span className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-violet-500/30 border border-dashed border-violet-500" /> Prédit</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mb-4">MRR mensuel + prévision IA 3 mois</p>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={[...revenueData, ...forecast.slice(1)]}>
                    <defs>
                      <linearGradient id="rg3" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="m" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#888" }} />
                    <Tooltip contentStyle={{ background: "rgba(0,0,0,0.85)", border: "none", borderRadius: 10, fontSize: 11, color: "#fff", boxShadow: "0 10px 30px rgba(0,0,0,0.3)" }} />
                    <Area type="monotone" dataKey="v" stroke="#8B5CF6" strokeWidth={2} fill="url(#rg3)" dot={false} />
                    <Area type="monotone" dataKey="predicted" stroke="#8B5CF6" strokeWidth={2} strokeDasharray="6 4" fill="url(#rg3)" fillOpacity={0.3} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              {/* Prediction banner */}
              <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
                className="mt-3 flex items-center gap-2 rounded-lg bg-violet-500/5 border border-violet-500/10 px-3 py-2">
                <TargetIcon className="h-3.5 w-3.5 text-violet-500 flex-shrink-0" />
                <p className="text-[10px] text-muted-foreground">
                  <span className="text-violet-600 font-medium">Prévision IA :</span> $7,800 MRR estimé en juillet (+34% vs aujourd&apos;hui).
                  Basé sur la tendance actuelle et la saisonnalité.
                </p>
              </motion.div>
            </CardContent>
          </Card>
        </R>

        {/* AI Usage Donut — 4 cols */}
        <R delay={0.1} className="lg:col-span-4">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold mb-1">Répartition IA</h3>
              <p className="text-xs text-muted-foreground mb-4">Par type de service</p>
              <div className="h-[180px] relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={aiBreakdown} dataKey="value" innerRadius={55} outerRadius={80} paddingAngle={3} strokeWidth={0}>
                      {aiBreakdown.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "rgba(0,0,0,0.85)", border: "none", borderRadius: 10, fontSize: 11, color: "#fff" }} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center text */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-xl font-bold"><Num target={15} suffix="M" /></p>
                    <p className="text-[9px] text-muted-foreground">tokens</p>
                  </div>
                </div>
              </div>
              {/* Legend */}
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                {aiBreakdown.map((item, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full" style={{ background: item.color }} />
                    <span className="text-[10px] text-muted-foreground">{item.name} {item.value}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </R>
      </div>

      {/* ══ BOTTOM ROW — Activity + Insights + Services ══════════════ */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">

        {/* Activity Feed — 5 cols */}
        <R className="lg:col-span-5">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <ActivityIcon className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold">Activité en direct</h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[9px] text-muted-foreground">Live</span>
                </div>
              </div>
              <div className="space-y-1">
                {timeline.map((item, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-muted/30 transition-colors group cursor-default">
                    <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${item.bg} flex-shrink-0 group-hover:scale-105 transition-transform`}>
                      <item.icon className={`h-3.5 w-3.5 ${item.c}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] truncate">{item.text}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge variant="outline" className="text-[8px] h-4 hidden sm:flex">{item.tag}</Badge>
                      <span className="text-[9px] text-muted-foreground font-mono">{item.t}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </R>

        {/* AI Expandable Insights — 4 cols */}
        <R delay={0.08} className="lg:col-span-4">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <SparklesIcon className="h-4 w-4 text-violet-500" />
                <h3 className="text-sm font-semibold">Insights IA</h3>
              </div>
              <div className="space-y-2">
                {[
                  { icon: TrendingUpIcon, c: "text-emerald-500", bg: "bg-emerald-500/10", title: "Croissance accélérée", short: "+23% inscriptions cette semaine", long: "Les inscriptions ont bondi de 23% cette semaine, principalement mardi après la campagne email. Le taux de conversion essai→payant est de 34%, au-dessus de la moyenne de 28%." },
                  { icon: AlertTriangleIcon, c: "text-amber-500", bg: "bg-amber-500/10", title: "Service Email lent", short: "Latence 890ms (normal: 120ms)", long: "Le service Email Sendgrid montre une latence 7x supérieure à la normale depuis 2h. Impact : 3 relances de factures retardées. Recommandation : vérifier le status de Sendgrid ou basculer vers le backup." },
                  { icon: LightbulbIcon, c: "text-violet-500", bg: "bg-violet-500/10", title: "Opportunité upgrade", short: "34% des Free proches du quota", long: "423 utilisateurs Free ont consommé >80% de leur quota AI ce mois. Historiquement, 67% d'entre eux upgradent quand on les contacte. Revenus potentiels : $3,807/mois." },
                  { icon: RocketIcon, c: "text-blue-500", bg: "bg-blue-500/10", title: "Prévision revenus", short: "MRR $7.8K estimé en juillet", long: "Basé sur la croissance organique (+15%/mois), la rétention (97.6%) et les upgrades prévus. Scénario optimiste : $8.2K. Scénario pessimiste : $7.1K." },
                ].map((insight, i) => (
                  <motion.div key={i} layout
                    onClick={() => setExpandedInsight(expandedInsight === i ? null : i)}
                    className="rounded-xl border border-border/50 bg-muted/20 p-3 cursor-pointer hover:bg-muted/40 transition-all">
                    <div className="flex items-start gap-2.5">
                      <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${insight.bg} flex-shrink-0`}>
                        <insight.icon className={`h-3.5 w-3.5 ${insight.c}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-semibold">{insight.title}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{insight.short}</p>
                        {expandedInsight === i && (
                          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                            className="text-[10px] text-muted-foreground mt-2 leading-relaxed border-t border-border/50 pt-2">
                            {insight.long}
                          </motion.p>
                        )}
                      </div>
                      <ChevronRightIcon className={`h-3.5 w-3.5 text-muted-foreground/30 flex-shrink-0 transition-transform ${expandedInsight === i ? "rotate-90" : ""}`} />
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </R>

        {/* Services Health — 3 cols */}
        <R delay={0.16} className="lg:col-span-3">
          <Card className="border-border/50 h-full">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <ServerIcon className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold">Services</h3>
              </div>
              <div className="space-y-1.5">
                {[
                  { name: "API", status: "ok", ms: "42ms" },
                  { name: "Database", status: "ok", ms: "8ms" },
                  { name: "AI Service", status: "ok", ms: "340ms" },
                  { name: "Storage", status: "ok", ms: "12ms" },
                  { name: "Email", status: "warn", ms: "890ms" },
                  { name: "Webhooks", status: "ok", ms: "23ms" },
                  { name: "Auth", status: "ok", ms: "15ms" },
                  { name: "CDN", status: "ok", ms: "5ms" },
                ].map((svc, i) => (
                  <div key={i} className="flex items-center justify-between py-1">
                    <div className="flex items-center gap-2">
                      <div className={`h-1.5 w-1.5 rounded-full ${svc.status === "ok" ? "bg-emerald-500" : "bg-amber-500 animate-pulse"}`} />
                      <span className="text-[11px]">{svc.name}</span>
                    </div>
                    <span className={`text-[10px] font-mono ${svc.status === "ok" ? "text-muted-foreground" : "text-amber-500 font-semibold"}`}>{svc.ms}</span>
                  </div>
                ))}
              </div>
              {/* Uptime bar */}
              <div className="mt-4 pt-3 border-t border-border/50">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] text-muted-foreground">Uptime 30j</span>
                  <span className="text-[10px] font-semibold text-emerald-600">99.97%</span>
                </div>
                <div className="flex gap-px">
                  {Array.from({ length: 30 }, (_, i) => (
                    <div key={i} className={`h-4 flex-1 rounded-[2px] ${i === 22 ? "bg-amber-500/60" : "bg-emerald-500/40"}`} title={i === 22 ? "Incident: 12 min" : "100%"} />
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </R>
      </div>
    </div>
  );
}
