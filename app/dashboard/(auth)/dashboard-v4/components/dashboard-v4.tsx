"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useInView } from "motion/react";
import {
  TrendingUpIcon,
  UsersIcon,
  CreditCardIcon,
  BrainCircuitIcon,
  ActivityIcon,
  SparklesIcon,
  ArrowUpRightIcon,
  ArrowDownRightIcon,
  CalendarIcon,
  MailIcon,
  ShieldCheckIcon,
  EyeIcon,
  MessageSquareIcon,
  ImageIcon,
  ClockIcon,
  CheckCircleIcon,
  BarChart3Icon,
  TrendingDownIcon,
  ZapIcon,
  BellIcon,
  ChevronRightIcon,
  FilterIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminAiAssistant } from "@/app/dashboard/(auth)/default/components/admin-ai-assistant";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

// ─── Animated Number ──────────────────────────────────────────────────────────

function Num({ target, prefix = "", suffix = "" }: { target: number; prefix?: string; suffix?: string }) {
  const [val, setVal] = useState(0);
  const ref = useRef(null);
  const v = useInView(ref, { once: true });
  useEffect(() => {
    if (!v) return;
    let cur = 0;
    const step = target / 30;
    const t = setInterval(() => { cur += step; if (cur >= target) { setVal(target); clearInterval(t); } else setVal(Math.floor(cur)); }, 25);
    return () => clearInterval(t);
  }, [v, target]);
  return <span ref={ref}>{prefix}{val.toLocaleString()}{suffix}</span>;
}

function R({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const v = useInView(ref, { once: true, margin: "-20px" });
  return <motion.div ref={ref} initial={{ opacity: 0, y: 12 }} animate={v ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>{children}</motion.div>;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const reachData = [
  { m: "Jan", reach: 45, paid: 32, organic: 13 },
  { m: "Fév", reach: 52, paid: 38, organic: 14 },
  { m: "Mar", reach: 48, paid: 35, organic: 13 },
  { m: "Avr", reach: 61, paid: 42, organic: 19 },
  { m: "Mai", reach: 55, paid: 40, organic: 15 },
  { m: "Jun", reach: 67, paid: 48, organic: 19 },
  { m: "Jul", reach: 72, paid: 52, organic: 20 },
  { m: "Aoû", reach: 68, paid: 49, organic: 19 },
  { m: "Sep", reach: 78, paid: 55, organic: 23 },
  { m: "Oct", reach: 85, paid: 60, organic: 25 },
  { m: "Nov", reach: 92, paid: 65, organic: 27 },
  { m: "Déc", reach: 98, paid: 68, organic: 30 },
];

const revenueMonthly = [
  { m: "Jan", v: 2800 }, { m: "Fév", v: 3100 }, { m: "Mar", v: 3400 },
  { m: "Avr", v: 3900 }, { m: "Mai", v: 4200 }, { m: "Jun", v: 4800 },
  { m: "Jul", v: 5100 }, { m: "Aoû", v: 4900 }, { m: "Sep", v: 5400 },
  { m: "Oct", v: 5800 }, { m: "Nov", v: 6200 },
];

const donutData = [
  { name: "AI Chat", value: 45, color: "#818CF8" },
  { name: "Images", value: 25, color: "#F472B6" },
  { name: "Embed", value: 15, color: "#34D399" },
  { name: "Autres", value: 15, color: "#94A3B8" },
];

const topChannels = [
  { name: "AI Chat", visits: "12.8K", growth: "+12%", pct: 85, color: "bg-violet-500" },
  { name: "Communauté", visits: "8.4K", growth: "+8%", pct: 65, color: "bg-pink-500" },
  { name: "Images IA", visits: "6.2K", growth: "+15%", pct: 50, color: "bg-cyan-500" },
  { name: "Automatisations", visits: "4.1K", growth: "+23%", pct: 35, color: "bg-amber-500" },
  { name: "Support", visits: "2.3K", growth: "+5%", pct: 20, color: "bg-emerald-500" },
];

const weeklyActivity = [
  { d: "Lun", v: 820 }, { d: "Mar", v: 932 }, { d: "Mer", v: 780 },
  { d: "Jeu", v: 1050 }, { d: "Ven", v: 890 }, { d: "Sam", v: 450 }, { d: "Dim", v: 320 },
];

const recentProjects = [
  { name: "Campagne email Mars", owner: "Sofia Martin", date: "05/03/2026", status: "Complété", statusColor: "bg-emerald-100 text-emerald-700" },
  { name: "Migration base de données", owner: "Karim Benzaoui", date: "28/03/2026", status: "En cours", statusColor: "bg-amber-100 text-amber-700" },
  { name: "Landing page V2", owner: "Nadia Boukhris", date: "01/04/2026", status: "Complété", statusColor: "bg-emerald-100 text-emerald-700" },
  { name: "Intégration Stripe V3", owner: "Mattias Renard", date: "04/04/2026", status: "En cours", statusColor: "bg-amber-100 text-amber-700" },
  { name: "Refonte chatbot IA", owner: "Toby Belhome", date: "06/04/2026", status: "Planifié", statusColor: "bg-blue-100 text-blue-700" },
];

const todayEvents = [
  { time: "09:00", title: "Standup équipe", color: "bg-violet-500" },
  { time: "10:30", title: "Review design", color: "bg-pink-500" },
  { time: "14:00", title: "Call investisseur", color: "bg-amber-500" },
  { time: "16:00", title: "Demo client", color: "bg-emerald-500" },
];

// ─── Greeting ─────────────────────────────────────────────────────────────────

function getGreeting() {
  const h = new Date().getHours();
  return h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir";
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DASHBOARD V4 — LIGHT PREMIUM STYLE
// ═══════════════════════════════════════════════════════════════════════════════

export function DashboardV4() {
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const today = mounted ? new Date() : new Date(2026, 3, 6);
  const dayNames = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
  const currentDay = today.getDate();

  return (
    <div className="space-y-6 pb-8">

      {/* ══ Unified AI Assistant + Quick Access ═════════════════════ */}
      <AdminAiAssistant />

      {/* ══ HEADER — User greeting with avatar ═══════════════════════ */}
      <R>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-lg font-bold text-white shadow-lg shadow-violet-500/20">
              TB
            </div>
            <div>
              <h1 className="text-xl font-bold">{getGreeting()}, Admin</h1>
              <p className="text-sm text-muted-foreground">Consultez vos activités dans ce tableau de bord</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs rounded-full"><BellIcon className="h-3.5 w-3.5" /> 3</Button>
            <Button variant="outline" size="sm" className="gap-1.5 text-xs rounded-full"><FilterIcon className="h-3.5 w-3.5" /> Filtres</Button>
          </div>
        </div>
      </R>

      {/* ══ KPI CARDS — Colorful with icons ══════════════════════════ */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Revenus totaux", value: 62000, prefix: "$", suffix: "", trend: "+12.5%", up: true, icon: CreditCardIcon, iconBg: "bg-violet-100 dark:bg-violet-900/30", iconColor: "text-violet-600" },
          { label: "Utilisateurs", value: 12847, prefix: "", suffix: "", trend: "+8.3%", up: true, icon: UsersIcon, iconBg: "bg-cyan-100 dark:bg-cyan-900/30", iconColor: "text-cyan-600" },
          { label: "Projets actifs", value: 15, prefix: "", suffix: "", trend: "+10.8%", up: true, icon: BarChart3Icon, iconBg: "bg-amber-100 dark:bg-amber-900/30", iconColor: "text-amber-600" },
          { label: "Tokens IA", value: 15, prefix: "", suffix: "M", trend: "+18%", up: true, icon: BrainCircuitIcon, iconBg: "bg-pink-100 dark:bg-pink-900/30", iconColor: "text-pink-600" },
        ].map((kpi, i) => (
          <R key={i} delay={i * 0.06}>
            <Card className="rounded-2xl shadow-sm hover:shadow-md transition-shadow border-border/50">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${kpi.iconBg}`}>
                    <kpi.icon className={`h-5 w-5 ${kpi.iconColor}`} />
                  </div>
                  <span className={`flex items-center gap-0.5 text-[11px] font-semibold ${kpi.up ? "text-emerald-600" : "text-rose-500"}`}>
                    {kpi.up ? <ArrowUpRightIcon className="h-3 w-3" /> : <ArrowDownRightIcon className="h-3 w-3" />}
                    {kpi.trend}
                  </span>
                </div>
                <p className="text-2xl font-bold"><Num target={kpi.value} prefix={kpi.prefix} suffix={kpi.suffix} /></p>
                <p className="text-xs text-muted-foreground mt-0.5">{kpi.label}</p>
              </CardContent>
            </Card>
          </R>
        ))}
      </div>

      {/* ══ MAIN ROW — Multi-line Chart + Donut ══════════════════════ */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Multi-line Chart */}
        <R className="lg:col-span-8">
          <Card className="rounded-2xl shadow-sm border-border/50">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-semibold">Aperçu global</h3>
                  <p className="text-xs text-muted-foreground">Croissance des utilisateurs sur 12 mois</p>
                </div>
                <div className="flex items-center rounded-full bg-muted/50 p-0.5">
                  {(["daily", "weekly", "monthly"] as const).map(p => (
                    <button key={p} onClick={() => setPeriod(p)}
                      className={`rounded-full px-3 py-1 text-[10px] font-medium transition-all ${period === p ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                      {p === "daily" ? "Jour" : p === "weekly" ? "Semaine" : "Mois"}
                    </button>
                  ))}
                </div>
              </div>

              {/* KPIs inline */}
              <div className="flex gap-6 mb-4">
                {[
                  { label: "Total", value: "98K", color: "bg-violet-500" },
                  { label: "Payants", value: "68K", color: "bg-cyan-500" },
                  { label: "Organiques", value: "30K", color: "bg-emerald-500" },
                ].map((s, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className={`h-2.5 w-2.5 rounded-full ${s.color}`} />
                    <span className="text-xs text-muted-foreground">{s.label}</span>
                    <span className="text-xs font-bold">{s.value}</span>
                  </div>
                ))}
              </div>

              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={reachData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" vertical={false} />
                    <XAxis dataKey="m" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#999" }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#999" }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.05)", boxShadow: "0 10px 30px rgba(0,0,0,0.08)", fontSize: 11 }} />
                    <Line type="monotone" dataKey="reach" stroke="#818CF8" strokeWidth={2.5} dot={false} />
                    <Line type="monotone" dataKey="paid" stroke="#22D3EE" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="organic" stroke="#34D399" strokeWidth={2} dot={false} strokeDasharray="5 5" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </R>

        {/* Right column — Donut + Calendar */}
        <div className="lg:col-span-4 space-y-4">
          {/* Donut */}
          <R delay={0.1}>
            <Card className="rounded-2xl shadow-sm border-border/50">
              <CardContent className="p-5">
                <h3 className="font-semibold mb-1">Répartition IA</h3>
                <p className="text-xs text-muted-foreground mb-3">Consommation par service</p>
                <div className="relative h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={donutData} dataKey="value" innerRadius={50} outerRadius={70} paddingAngle={4} strokeWidth={0}>
                        {donutData.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center"><p className="text-xl font-bold">82.3%</p><p className="text-[8px] text-muted-foreground">Efficacité</p></div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 mt-2">
                  {donutData.map((d, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <div className="h-2 w-2 rounded-full" style={{ background: d.color }} />
                      <span className="text-[10px] text-muted-foreground">{d.name}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </R>

          {/* Mini Calendar + Events */}
          <R delay={0.15}>
            <Card className="rounded-2xl shadow-sm border-border/50">
              <CardContent className="p-5">
                <h3 className="font-semibold mb-3">Aujourd&apos;hui</h3>
                {/* Week strip */}
                <div className="flex gap-1.5 mb-4">
                  {Array.from({ length: 7 }, (_, i) => {
                    const d = new Date(today);
                    d.setDate(currentDay - today.getDay() + i);
                    const isToday = d.getDate() === currentDay;
                    return (
                      <div key={i} className={`flex-1 rounded-xl py-2 text-center transition-all ${isToday ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" : "bg-muted/40"}`}>
                        <p className="text-[8px] font-medium opacity-60">{dayNames[i]}</p>
                        <p className={`text-sm font-bold ${isToday ? "" : "text-muted-foreground"}`}>{String(d.getDate()).padStart(2, "0")}</p>
                      </div>
                    );
                  })}
                </div>
                {/* Events */}
                <div className="space-y-2">
                  {todayEvents.map((ev, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                      transition={{ delay: i * 0.06 }}
                      className="flex items-center gap-3 rounded-xl bg-muted/30 px-3 py-2.5 hover:bg-muted/50 transition-colors">
                      <div className={`h-8 w-1 rounded-full ${ev.color}`} />
                      <div>
                        <p className="text-[11px] font-semibold">{ev.title}</p>
                        <p className="text-[9px] text-muted-foreground">{ev.time}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </R>
        </div>
      </div>

      {/* ══ SECOND ROW — Revenue Bar + Top Channels ══════════════════ */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Revenue bars */}
        <R className="lg:col-span-7">
          <Card className="rounded-2xl shadow-sm border-border/50">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-semibold">Revenus</h3>
                  <p className="text-xs text-muted-foreground">MRR mensuel</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold">$6,200</p>
                  <p className="text-[10px] text-emerald-600 flex items-center gap-0.5 justify-end"><TrendingUpIcon className="h-3 w-3" />+15%</p>
                </div>
              </div>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueMonthly} barSize={24}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.03)" vertical={false} />
                    <XAxis dataKey="m" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: "#999" }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.05)", boxShadow: "0 10px 30px rgba(0,0,0,0.08)", fontSize: 11 }} />
                    <Bar dataKey="v" radius={[6, 6, 0, 0]}>
                      {revenueMonthly.map((_, i) => (
                        <Cell key={i} fill={i === revenueMonthly.length - 1 ? "#818CF8" : "rgba(129,140,248,0.3)"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </R>

        {/* Top Channels */}
        <R delay={0.08} className="lg:col-span-5">
          <Card className="rounded-2xl shadow-sm border-border/50 h-full">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-semibold">Top Modules</h3>
                <button className="text-xs text-primary font-medium flex items-center gap-0.5 hover:underline">Voir détails <ChevronRightIcon className="h-3 w-3" /></button>
              </div>
              <div className="space-y-4">
                {topChannels.map((ch, i) => (
                  <motion.div key={i} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <div className={`h-3 w-3 rounded-full ${ch.color}`} />
                        <span className="text-xs font-medium">{ch.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold">{ch.visits}</span>
                        <span className="text-[10px] text-emerald-600">{ch.growth}</span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted/50 overflow-hidden">
                      <motion.div initial={{ width: 0 }} whileInView={{ width: `${ch.pct}%` }} viewport={{ once: true }}
                        transition={{ delay: 0.3 + i * 0.08, duration: 0.8 }}
                        className={`h-full rounded-full ${ch.color}`} />
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </R>
      </div>

      {/* ══ PROJECTS TABLE ═══════════════════════════════════════════ */}
      <R>
        <Card className="rounded-2xl shadow-sm border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-semibold">Projets récents</h3>
              <Button variant="outline" size="sm" className="text-xs rounded-full h-7">Voir tout</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2.5 text-xs font-medium text-muted-foreground">Projet</th>
                    <th className="text-left py-2.5 text-xs font-medium text-muted-foreground">Responsable</th>
                    <th className="text-left py-2.5 text-xs font-medium text-muted-foreground hidden sm:table-cell">Date</th>
                    <th className="text-right py-2.5 text-xs font-medium text-muted-foreground">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {recentProjects.map((p, i) => (
                    <motion.tr key={i} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
                      transition={{ delay: i * 0.05 }}
                      className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="py-3 text-xs font-medium">{p.name}</td>
                      <td className="py-3 text-xs text-muted-foreground">{p.owner}</td>
                      <td className="py-3 text-xs text-muted-foreground hidden sm:table-cell">{p.date}</td>
                      <td className="py-3 text-right">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-medium ${p.statusColor}`}>{p.status}</span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </R>
    </div>
  );
}
