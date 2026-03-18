"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Ticket,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  Users,
  Star,
  MessageSquare,
  Timer,
  XCircle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Bar,
  BarChart,
  XAxis,
  CartesianGrid,
  Area,
  AreaChart,
  Line,
  LineChart,
  Cell,
  Pie,
  PieChart
} from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart";

// ─── KPI Data ────────────────────────────────────────────────────────────────

interface KpiData {
  title: string;
  value: number;
  suffix?: string;
  change: number;
  changeLabel: string;
  icon: typeof Ticket;
  color: string;
  bgColor: string;
}

const kpis: KpiData[] = [
  {
    title: "Tickets ouverts",
    value: 12,
    change: -15,
    changeLabel: "vs semaine dernière",
    icon: Ticket,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10"
  },
  {
    title: "Temps moyen de réponse",
    value: 2.4,
    suffix: "h",
    change: -8.5,
    changeLabel: "vs mois dernier",
    icon: Timer,
    color: "text-amber-500",
    bgColor: "bg-amber-500/10"
  },
  {
    title: "Résolu cette semaine",
    value: 47,
    change: 22,
    changeLabel: "vs semaine dernière",
    icon: CheckCircle2,
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10"
  },
  {
    title: "Satisfaction client",
    value: 94.2,
    suffix: "%",
    change: 1.8,
    changeLabel: "vs mois dernier",
    icon: Star,
    color: "text-purple-500",
    bgColor: "bg-purple-500/10"
  }
];

// ─── Charts Data ─────────────────────────────────────────────────────────────

const weeklyTickets = [
  { week: "Sem 10", ouverts: 18, resolus: 15, en_cours: 8 },
  { week: "Sem 11", ouverts: 22, resolus: 20, en_cours: 10 },
  { week: "Sem 12", ouverts: 15, resolus: 19, en_cours: 6 },
  { week: "Sem 13", ouverts: 28, resolus: 24, en_cours: 12 },
  { week: "Sem 14", ouverts: 20, resolus: 22, en_cours: 10 },
  { week: "Sem 15", ouverts: 12, resolus: 18, en_cours: 6 }
];

const ticketsChartConfig = {
  ouverts: { label: "Ouverts", color: "var(--chart-1)" },
  resolus: { label: "Résolus", color: "var(--chart-2)" },
  en_cours: { label: "En cours", color: "var(--chart-4)" }
} satisfies ChartConfig;

const satisfactionData = [
  { month: "Oct", score: 88 },
  { month: "Nov", score: 90 },
  { month: "Déc", score: 87 },
  { month: "Jan", score: 92 },
  { month: "Fév", score: 93 },
  { month: "Mar", score: 94.2 }
];

const satisfactionConfig = {
  score: { label: "Satisfaction %", color: "var(--primary)" }
} satisfies ChartConfig;

const categoryBreakdown = [
  { name: "Bug", value: 35, color: "#ef4444" },
  { name: "Facturation", value: 20, color: "#f59e0b" },
  { name: "Fonctionnalité", value: 18, color: "#8b5cf6" },
  { name: "AI Chat", value: 15, color: "#3b82f6" },
  { name: "Général", value: 12, color: "#6b7280" }
];

const recentTickets = [
  { id: "TK-1056", subject: "Impossible de se connecter", user: "Ahmed B.", initials: "AB", status: "open", priority: "critical", time: "Il y a 10 min", assignee: "Non assigné" },
  { id: "TK-1055", subject: "Erreur paiement Stripe", user: "Lina F.", initials: "LF", status: "open", priority: "high", time: "Il y a 25 min", assignee: "Sara M." },
  { id: "TK-1054", subject: "Export CSV échoue", user: "Karim D.", initials: "KD", status: "in_progress", priority: "medium", time: "Il y a 1h", assignee: "Omar T." },
  { id: "TK-1053", subject: "Question sur le plan Premium", user: "Nadia R.", initials: "NR", status: "in_progress", priority: "low", time: "Il y a 2h", assignee: "Sara M." },
  { id: "TK-1052", subject: "Slack déconnecté", user: "Youssef K.", initials: "YK", status: "open", priority: "high", time: "Il y a 3h", assignee: "Non assigné" }
];

const statusConfig: Record<string, { label: string; color: string; dot: string }> = {
  open: { label: "Ouvert", color: "text-blue-500", dot: "bg-blue-500" },
  in_progress: { label: "En cours", color: "text-amber-500", dot: "bg-amber-500" },
  resolved: { label: "Résolu", color: "text-emerald-500", dot: "bg-emerald-500" },
  closed: { label: "Fermé", color: "text-gray-500", dot: "bg-gray-500" }
};

const priorityConfig: Record<string, { label: string; color: string }> = {
  low: { label: "Basse", color: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400" },
  medium: { label: "Moyenne", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  high: { label: "Haute", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  critical: { label: "Critique", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" }
};

const topAgents = [
  { name: "Sara M.", initials: "SM", resolved: 18, avgTime: "1.8h", satisfaction: 96 },
  { name: "Omar T.", initials: "OT", resolved: 15, avgTime: "2.1h", satisfaction: 94 },
  { name: "Fatima Z.", initials: "FZ", resolved: 12, avgTime: "2.5h", satisfaction: 92 },
  { name: "Mehdi S.", initials: "MS", resolved: 8, avgTime: "3.2h", satisfaction: 89 }
];

// ─── Animated Counter ────────────────────────────────────────────────────────

function AnimatedCounter({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const steps = 50;
    const inc = target / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += inc;
      if (current >= target) { setCount(target); clearInterval(timer); }
      else setCount(target % 1 !== 0 ? parseFloat(current.toFixed(1)) : Math.floor(current));
    }, 25);
    return () => clearInterval(timer);
  }, [target]);
  const display = target % 1 !== 0 ? count.toFixed(1) : count.toLocaleString("fr-FR");
  return <span className="text-2xl font-bold">{display}{suffix}</span>;
}

// ─── Component ───────────────────────────────────────────────────────────────

export function SupportOverview({ onViewTicket }: { onViewTicket: (id: string) => void }) {
  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi, index) => {
          const isPositive = kpi.title === "Temps moyen de réponse" || kpi.title === "Tickets ouverts"
            ? kpi.change < 0
            : kpi.change > 0;
          return (
            <motion.div
              key={kpi.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
            >
              <Card className="group hover:shadow-lg transition-all hover:-translate-y-0.5">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        {kpi.title}
                      </p>
                      <AnimatedCounter target={kpi.value} suffix={kpi.suffix} />
                      <div className="flex items-center gap-1.5">
                        <div className={`flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium ${
                          isPositive ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                        }`}>
                          {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          {Math.abs(kpi.change)}%
                        </div>
                        <span className="text-[11px] text-muted-foreground">{kpi.changeLabel}</span>
                      </div>
                    </div>
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${kpi.bgColor}`}>
                      <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Weekly Tickets Chart */}
        <motion.div
          className="lg:col-span-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Tickets / semaine</CardTitle>
              <CardDescription>Évolution sur les 6 dernières semaines</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer className="h-[250px] w-full" config={ticketsChartConfig}>
                <BarChart data={weeklyTickets} barGap={4}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted/30" />
                  <XAxis dataKey="week" tickLine={false} axisLine={false} fontSize={11} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="ouverts" fill="var(--color-ouverts)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="resolus" fill="var(--color-resolus)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="en_cours" fill="var(--color-en_cours)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Category Breakdown */}
        <motion.div
          className="lg:col-span-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Par catégorie</CardTitle>
              <CardDescription>Répartition des tickets</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center">
                <ChartContainer className="h-[160px] w-full" config={{ value: { label: "Tickets" } }}>
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                  </PieChart>
                </ChartContainer>
                <div className="mt-2 flex flex-wrap justify-center gap-3">
                  {categoryBreakdown.map((cat) => (
                    <div key={cat.name} className="flex items-center gap-1.5 text-xs">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span className="text-muted-foreground">{cat.name}</span>
                      <span className="font-medium">{cat.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Bottom Row: Recent Tickets + Satisfaction + Top Agents */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Recent Tickets */}
        <motion.div
          className="lg:col-span-7"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Derniers tickets</CardTitle>
                <Badge variant="outline" className="text-xs">
                  En direct
                  <span className="ml-1.5 relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              {recentTickets.map((ticket, index) => {
                const status = statusConfig[ticket.status];
                const priority = priorityConfig[ticket.priority];
                return (
                  <motion.div
                    key={ticket.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * index }}
                    onClick={() => onViewTicket(ticket.id)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted/50 cursor-pointer group"
                  >
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback className="text-[10px] font-medium bg-primary/10 text-primary">
                        {ticket.initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-muted-foreground">{ticket.id}</span>
                        <span className="text-sm font-medium truncate">{ticket.subject}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-muted-foreground">{ticket.user}</span>
                        <span className="text-[11px] text-muted-foreground">•</span>
                        <span className="text-[11px] text-muted-foreground">{ticket.time}</span>
                        <span className="text-[11px] text-muted-foreground">•</span>
                        <span className="text-[11px] text-muted-foreground">{ticket.assignee}</span>
                      </div>
                    </div>
                    <Badge variant="outline" className={`text-[9px] ${priority.color}`}>
                      {priority.label}
                    </Badge>
                    <div className="flex items-center gap-1.5">
                      <div className={`h-2 w-2 rounded-full ${status.dot}`} />
                      <span className={`text-xs font-medium ${status.color}`}>{status.label}</span>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </motion.div>
                );
              })}
            </CardContent>
          </Card>
        </motion.div>

        {/* Right Column: Satisfaction + Top Agents */}
        <div className="lg:col-span-5 space-y-4">
          {/* Satisfaction Trend */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
          >
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium">Satisfaction client</CardTitle>
                  <Badge variant="outline" className="gap-1 bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
                    <TrendingUp className="h-3 w-3" />
                    +1.8%
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <ChartContainer className="h-[120px] w-full" config={satisfactionConfig}>
                  <AreaChart data={satisfactionData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="fillSat" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--color-score)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="var(--color-score)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={10} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Area dataKey="score" type="monotone" fill="url(#fillSat)" stroke="var(--color-score)" strokeWidth={2} />
                  </AreaChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </motion.div>

          {/* Top Agents */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">Top agents cette semaine</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {topAgents.map((agent, index) => (
                  <motion.div
                    key={agent.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * index }}
                    className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/50 transition-colors"
                  >
                    <span className="text-xs font-bold text-muted-foreground w-4">#{index + 1}</span>
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                        {agent.initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{agent.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {agent.resolved} résolus • {agent.avgTime} moy.
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-xs">
                      <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                      <span className="font-medium">{agent.satisfaction}%</span>
                    </div>
                  </motion.div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
