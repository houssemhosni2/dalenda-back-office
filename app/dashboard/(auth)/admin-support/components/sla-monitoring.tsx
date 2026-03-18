"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  TrendingUp,
  TrendingDown,
  Timer,
  Target,
  Zap,
  BarChart3
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Line,
  LineChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Bar,
  BarChart
} from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart";

// ─── SLA Data ────────────────────────────────────────────────────────────────

interface SlaRule {
  id: string;
  name: string;
  description: string;
  target: string;
  currentValue: string;
  compliance: number;
  trend: number;
  status: "on_track" | "at_risk" | "breached";
  icon: typeof Clock;
}

const slaRules: SlaRule[] = [
  {
    id: "first-response",
    name: "Première réponse",
    description: "Temps avant la première réponse d'un agent",
    target: "< 2h",
    currentValue: "1h 24min",
    compliance: 94,
    trend: 2.3,
    status: "on_track",
    icon: Timer
  },
  {
    id: "resolution-critical",
    name: "Résolution — Critique",
    description: "Temps de résolution pour tickets critiques",
    target: "< 4h",
    currentValue: "3h 12min",
    compliance: 88,
    trend: -1.5,
    status: "at_risk",
    icon: Zap
  },
  {
    id: "resolution-high",
    name: "Résolution — Haute",
    description: "Temps de résolution pour tickets haute priorité",
    target: "< 8h",
    currentValue: "5h 48min",
    compliance: 92,
    trend: 3.1,
    status: "on_track",
    icon: AlertTriangle
  },
  {
    id: "resolution-medium",
    name: "Résolution — Moyenne",
    description: "Temps de résolution pour tickets moyenne priorité",
    target: "< 24h",
    currentValue: "14h 30min",
    compliance: 96,
    trend: 1.8,
    status: "on_track",
    icon: Clock
  },
  {
    id: "resolution-low",
    name: "Résolution — Basse",
    description: "Temps de résolution pour tickets basse priorité",
    target: "< 48h",
    currentValue: "28h 15min",
    compliance: 98,
    trend: 0.5,
    status: "on_track",
    icon: Target
  },
  {
    id: "customer-satisfaction",
    name: "Satisfaction client",
    description: "Score moyen de satisfaction après résolution",
    target: "> 90%",
    currentValue: "94.2%",
    compliance: 94.2,
    trend: 1.8,
    status: "on_track",
    icon: CheckCircle2
  }
];

const statusStyles: Record<string, { label: string; color: string; bg: string; icon: typeof CheckCircle2 }> = {
  on_track: { label: "Respecté", color: "text-emerald-600", bg: "bg-emerald-500/10", icon: CheckCircle2 },
  at_risk: { label: "À risque", color: "text-amber-600", bg: "bg-amber-500/10", icon: AlertTriangle },
  breached: { label: "Dépassé", color: "text-red-600", bg: "bg-red-500/10", icon: XCircle }
};

// Weekly response time trend
const responseTimeTrend = [
  { week: "Sem 10", critique: 3.8, haute: 6.2, moyenne: 16, basse: 32 },
  { week: "Sem 11", critique: 3.5, haute: 5.8, moyenne: 15, basse: 30 },
  { week: "Sem 12", critique: 4.1, haute: 6.5, moyenne: 17, basse: 35 },
  { week: "Sem 13", critique: 3.2, haute: 5.5, moyenne: 14, basse: 28 },
  { week: "Sem 14", critique: 3.0, haute: 5.2, moyenne: 13, basse: 26 },
  { week: "Sem 15", critique: 3.2, haute: 5.8, moyenne: 14.5, basse: 28 }
];

const trendConfig = {
  critique: { label: "Critique", color: "#ef4444" },
  haute: { label: "Haute", color: "#f97316" },
  moyenne: { label: "Moyenne", color: "#f59e0b" },
  basse: { label: "Basse", color: "#6b7280" }
} satisfies ChartConfig;

// Compliance by day
const complianceByDay = [
  { day: "Lun", compliance: 96 },
  { day: "Mar", compliance: 94 },
  { day: "Mer", compliance: 92 },
  { day: "Jeu", compliance: 88 },
  { day: "Ven", compliance: 90 },
  { day: "Sam", compliance: 97 },
  { day: "Dim", compliance: 98 }
];

const complianceConfig = {
  compliance: { label: "Compliance %", color: "var(--primary)" }
} satisfies ChartConfig;

// Breached tickets
const breachedTickets = [
  { id: "TK-1051", subject: "AI Chat ne répond plus", priority: "critical", sla: "Première réponse", exceeded: "2h 45min", target: "2h" },
  { id: "TK-1050", subject: "Automatisation cron bloquée", priority: "high", sla: "Résolution", exceeded: "9h 20min", target: "8h" },
  { id: "TK-1043", subject: "Erreur import contacts", priority: "critical", sla: "Résolution", exceeded: "5h 10min", target: "4h" }
];

// ─── Component ───────────────────────────────────────────────────────────────

function AnimatedBar({ target, color, delay }: { target: number; color: string; delay: number }) {
  return (
    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={{ width: 0 }}
        animate={{ width: `${target}%` }}
        transition={{ duration: 0.8, delay }}
      />
    </div>
  );
}

export function SlaMonitoring() {
  const onTrack = slaRules.filter(r => r.status === "on_track").length;
  const atRisk = slaRules.filter(r => r.status === "at_risk").length;
  const breached = slaRules.filter(r => r.status === "breached").length;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "SLA respectés", count: onTrack, total: slaRules.length, color: "text-emerald-500", bg: "bg-emerald-500/10", icon: CheckCircle2 },
          { label: "À risque", count: atRisk, total: slaRules.length, color: "text-amber-500", bg: "bg-amber-500/10", icon: AlertTriangle },
          { label: "Dépassés", count: breached, total: slaRules.length, color: "text-red-500", bg: "bg-red-500/10", icon: XCircle }
        ].map((item, index) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
          >
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.bg}`}>
                    <item.icon className={`h-5 w-5 ${item.color}`} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{item.count}<span className="text-sm text-muted-foreground font-normal">/{item.total}</span></p>
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* SLA Rules */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Règles SLA</CardTitle>
            <CardDescription>Temps de réponse moyen et conformité</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {slaRules.map((rule, index) => {
              const statusStyle = statusStyles[rule.status];
              const isPositive = rule.trend > 0;
              const complianceColor = rule.compliance >= 95 ? "#10b981" : rule.compliance >= 90 ? "#f59e0b" : "#ef4444";
              return (
                <motion.div
                  key={rule.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * index }}
                  className="flex items-center gap-4 rounded-lg border p-4 hover:bg-muted/30 transition-colors"
                >
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${statusStyle.bg}`}>
                    <rule.icon className={`h-4 w-4 ${statusStyle.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{rule.name}</p>
                      <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${statusStyle.bg} ${statusStyle.color}`}>
                        {statusStyle.label}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{rule.description}</p>
                    <div className="mt-2">
                      <AnimatedBar target={rule.compliance} color={complianceColor} delay={0.3 + index * 0.05} />
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="text-sm font-bold">{rule.currentValue}</p>
                    <p className="text-[10px] text-muted-foreground">Objectif: {rule.target}</p>
                    <div className={`flex items-center justify-end gap-0.5 text-[10px] ${isPositive ? "text-emerald-500" : "text-rose-500"}`}>
                      {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {Math.abs(rule.trend)}%
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-bold" style={{ color: complianceColor }}>{rule.compliance}%</p>
                    <p className="text-[9px] text-muted-foreground">conformité</p>
                  </div>
                </motion.div>
              );
            })}
          </CardContent>
        </Card>
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Response Time Trends */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Temps de résolution (heures)</CardTitle>
              <CardDescription>Tendance par priorité — 6 semaines</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer className="h-[220px] w-full" config={trendConfig}>
                <LineChart data={responseTimeTrend}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted/30" />
                  <XAxis dataKey="week" tickLine={false} axisLine={false} fontSize={10} />
                  <YAxis tickLine={false} axisLine={false} fontSize={10} tickFormatter={(v) => `${v}h`} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line dataKey="critique" stroke="#ef4444" strokeWidth={2} dot={false} />
                  <Line dataKey="haute" stroke="#f97316" strokeWidth={2} dot={false} />
                  <Line dataKey="moyenne" stroke="#f59e0b" strokeWidth={2} dot={false} />
                  <Line dataKey="basse" stroke="#6b7280" strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
                </LineChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Compliance by Day */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Conformité SLA par jour</CardTitle>
              <CardDescription>Pourcentage de respect cette semaine</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer className="h-[220px] w-full" config={complianceConfig}>
                <BarChart data={complianceByDay}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted/30" />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis tickLine={false} axisLine={false} fontSize={10} domain={[80, 100]} tickFormatter={(v) => `${v}%`} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="compliance" fill="var(--color-compliance)" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Breached Tickets */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <XCircle className="h-4 w-4 text-red-500" />
                Tickets hors SLA
              </CardTitle>
              <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20">
                {breachedTickets.length} tickets
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {breachedTickets.map((ticket, index) => (
                <motion.div
                  key={ticket.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * index }}
                  className="flex items-center gap-4 rounded-lg border border-red-500/20 bg-red-500/5 p-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground">{ticket.id}</span>
                      <span className="text-sm font-medium truncate">{ticket.subject}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      SLA: {ticket.sla} • Objectif: {ticket.target}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-red-500">{ticket.exceeded}</p>
                    <p className="text-[10px] text-muted-foreground">temps écoulé</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
