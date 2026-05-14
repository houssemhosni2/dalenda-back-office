"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Lightbulb,
  Heart,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  Crown,
  Medal,
  Award,
  ArrowUpRight,
  Star,
  Flag,
  Sparkles
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Bar,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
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
import { statusConfig, categoryConfig, type IdeaStatus, type IdeaCategory } from "./ideas-shared-data";
import {
  useAdminIdeasOverview,
  useAdminTopVoted,
  useAdminRecentIdeas,
  useAdminStatusDistribution,
  useAdminCategoryDistribution,
  useAdminModerationSummary,
  useAdminFlaggedIdeas,
} from "@/hooks/use-admin-ideas";
import { adaptIdea } from "./adapt-idea";

// ─── KPIs ────────────────────────────────────────────────────────────────────

function AnimatedCounter({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const steps = 50;
    const inc = target / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += inc;
      if (current >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(current));
    }, 20);
    return () => clearInterval(timer);
  }, [target]);
  return <span className="text-2xl font-bold">{count.toLocaleString("fr-FR")}{suffix}</span>;
}

interface KpiCard {
  title: string;
  value: number;
  change: number;
  icon: typeof Lightbulb;
  color: string;
  bg: string;
}

// ─── Chart static config (color mapping only — values come from API) ────────

const statusColors: Record<string, string> = {
  Nouvelle: "#3b82f6",
  "En cours": "#f59e0b",
  Planifiée: "#a855f7",
  Réalisée: "#10b981",
  Rejetée: "#ef4444"
};

const categoryChartConfig = {
  value: { label: "Idées", color: "var(--primary)" }
} satisfies ChartConfig;

const rankIcons = [Crown, Medal, Award];
const rankColors = ["text-amber-500", "text-gray-400", "text-amber-700"];

// ─── Component ───────────────────────────────────────────────────────────────

export function IdeasOverview({ onViewIdea }: { onViewIdea: (id: string) => void }) {
  // Live data from the ideas-box backend. Each panel falls back to the
  // mock-derived view-model when the corresponding endpoint fails or returns
  // an empty payload — that way the page never looks broken during dev.
  const overview = useAdminIdeasOverview();
  const topVoted = useAdminTopVoted();
  const recent = useAdminRecentIdeas();
  const statusDist = useAdminStatusDistribution();
  const catDist = useAdminCategoryDistribution();
  const moderation = useAdminModerationSummary();
  const flagged = useAdminFlaggedIdeas();
  const live = overview.data;

  // All KPIs default to 0 / 0% when the API hasn't returned yet. The
  // overview hook drives the entire panel — no mock fallbacks.
  const kpis: KpiCard[] = [
    {
      title: "Total idées",
      value: live?.total_ideas?.total ?? 0,
      change: live?.total_ideas?.percentage_change ?? 0,
      icon: Lightbulb, color: "text-amber-500", bg: "bg-amber-500/10",
    },
    {
      title: "Votes cumulés",
      value: live?.total_votes?.total ?? 0,
      change: live?.total_votes?.percentage_change ?? 0,
      icon: Heart, color: "text-rose-500", bg: "bg-rose-500/10",
    },
    {
      title: "Réalisées",
      value: live?.done_count?.total ?? 0,
      change: live?.done_count?.percentage_change ?? 0,
      icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-500/10",
    },
    {
      title: "Nouvelles à traiter",
      value: live?.pending_count?.total ?? 0,
      change: live?.pending_count?.percentage_change ?? 0,
      icon: Clock, color: "text-blue-500", bg: "bg-blue-500/10",
    },
  ];

  // ─── Derived view-models — empty when API hasn't returned ───────────────
  const top3 = (topVoted.data ?? []).slice(0, 3).map(adaptIdea);

  const recentIdeas = (recent.data ?? []).slice(0, 5).map(adaptIdea);

  // Status distribution: API returns `{ status, count }[]`. We map to the
  // same `{ name, value }` shape the chart expects, going through statusConfig
  // for the localized label.
  const statusBreakdown = (statusDist.data ?? [])
    .map((item) => {
      const key = (item.status || (item.key as IdeaStatus)) as IdeaStatus;
      const cfg = statusConfig[key];
      return cfg ? { name: cfg.label, value: item.count } : null;
    })
    .filter((x): x is { name: string; value: number } => x !== null);

  // Category distribution: API returns `{ category, count }[]`. Same dance,
  // but a category not in our local config is shown with its raw key.
  const categoryBreakdown = (catDist.data ?? [])
    .map((item) => {
      const key = (item.category || item.key || "") as IdeaCategory;
      const label = categoryConfig[key]?.label ?? (item.category || item.key || "Autre");
      return { name: label, value: item.count };
    })
    .sort((a, b) => b.value - a.value);

  // Moderation panel: live counts only, default to 0.
  const flaggedList = (flagged.data ?? []).map(adaptIdea);
  const flaggedCount = moderation.data?.flagged ?? flaggedList.length;
  const unansweredCount = moderation.data?.unanswered_by_admin ?? 0;
  const unassignedCount = moderation.data?.unassigned ?? 0;
  const featuredCount = moderation.data?.featured ?? 0;

  return (
    <div className="space-y-6">
      {/* API connection status — temporary banner. Remove once every panel
        below reads from the live service. Counts the endpoints currently
        succeeding so we can see at a glance which pieces are live. */}
      {(() => {
        const endpoints = [
          { name: "overview", status: overview.status, error: overview.error },
          { name: "top-voted", status: topVoted.status, error: topVoted.error },
          { name: "recent", status: recent.status, error: recent.error },
          { name: "status-distribution", status: statusDist.status, error: statusDist.error },
          { name: "category-distribution", status: catDist.status, error: catDist.error },
          { name: "moderation", status: moderation.status, error: moderation.error },
          { name: "flagged", status: flagged.status, error: flagged.error },
        ];
        const okCount = endpoints.filter(e => e.status === "success").length;
        const loadingCount = endpoints.filter(e => e.status === "loading").length;
        const errorCount = endpoints.filter(e => e.status === "error").length;
        const total = endpoints.length;
        const firstError = endpoints.find(e => e.status === "error");
        return (
          <div className="flex items-center gap-2 text-[11px]">
            {loadingCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-muted bg-muted/30 px-2.5 py-1 text-muted-foreground">
                <Sparkles className="h-3 w-3 animate-pulse" />
                Connexion à l&apos;API… ({okCount}/{total})
              </span>
            )}
            {loadingCount === 0 && errorCount === 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-600 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                API connectée · {okCount}/{total} endpoints
              </span>
            )}
            {loadingCount === 0 && errorCount > 0 && (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 dark:text-amber-300"
                title={firstError?.error ?? undefined}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                {okCount}/{total} OK · {errorCount} en erreur ({firstError?.name})
              </span>
            )}
          </div>
        );
      })()}

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi, index) => (
          <motion.div key={kpi.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}>
            <Card className="group hover:shadow-lg transition-all hover:-translate-y-0.5">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{kpi.title}</p>
                    <AnimatedCounter target={kpi.value} />
                    <div className="flex items-center gap-1.5">
                      <div className={`flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium ${kpi.change > 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"}`}>
                        {kpi.change > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                        {Math.abs(kpi.change)}%
                      </div>
                      <span className="text-[11px] text-muted-foreground">ce mois</span>
                    </div>
                  </div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${kpi.bg}`}>
                    <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Top 3 + Status breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Top 3 Popular */}
        <motion.div className="lg:col-span-7" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                  Top 3 idées les plus votées
                </CardTitle>
                <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-[10px]">
                  Populaires
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {top3.map((idea, index) => {
                const RankIcon = rankIcons[index];
                const status = statusConfig[idea.status];
                const cat = categoryConfig[idea.category];
                return (
                  <motion.div
                    key={idea.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 * index }}
                    onClick={() => onViewIdea(idea.id)}
                    className="flex items-start gap-4 rounded-xl border p-4 transition-all hover:shadow-md hover:bg-muted/30 cursor-pointer group"
                  >
                    <div className="flex flex-col items-center gap-1 shrink-0">
                      <RankIcon className={`h-6 w-6 ${rankColors[index]}`} />
                      <div className="flex items-center gap-1 text-rose-500">
                        <Heart className="h-3.5 w-3.5 fill-rose-500" />
                        <span className="text-sm font-bold">{idea.votes}</span>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="text-sm font-semibold">{idea.title}</h3>
                        <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${status.bg} ${status.color}`}>
                          {status.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-1 mb-2">{idea.summary}</p>
                      <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Avatar className="h-4 w-4"><AvatarFallback className="text-[7px] bg-primary/10 text-primary">{idea.authorInitials}</AvatarFallback></Avatar>
                          {idea.author}
                        </span>
                        <span>{idea.comments} commentaires</span>
                        <span>{idea.views} vues</span>
                        <Badge variant="outline" className={`text-[8px] px-1 py-0 ${cat.bg} ${cat.color}`}>{cat.label}</Badge>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-1" />
                  </motion.div>
                );
              })}
            </CardContent>
          </Card>
        </motion.div>

        {/* Status Breakdown Pie */}
        <motion.div className="lg:col-span-5" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Répartition par statut</CardTitle>
              <CardDescription>Pipeline des idées</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center">
                <ChartContainer className="h-[180px] w-full" config={{ value: { label: "Idées" } }}>
                  <PieChart>
                    <Pie data={statusBreakdown} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                      {statusBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={statusColors[entry.name] || "#6b7280"} />
                      ))}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                  </PieChart>
                </ChartContainer>
                <div className="mt-3 flex flex-wrap justify-center gap-3">
                  {statusBreakdown.map((item) => (
                    <div key={item.name} className="flex items-center gap-1.5 text-xs">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: statusColors[item.name] || "#6b7280" }} />
                      <span className="text-muted-foreground">{item.name}</span>
                      <span className="font-bold">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Category chart + Recent + Flagged */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Category bar chart */}
        <motion.div className="lg:col-span-5" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Idées par catégorie</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer className="h-[280px] w-full" config={categoryChartConfig}>
                <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 80, right: 20, top: 5, bottom: 5 }}>
                  <CartesianGrid horizontal={false} strokeDasharray="3 3" className="stroke-muted/30" />
                  <XAxis type="number" tickLine={false} axisLine={false} fontSize={10} />
                  <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} fontSize={11} width={75} tick={{ fill: "var(--foreground)", fontWeight: 500 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={22}>
                    {categoryBreakdown.map((entry, index) => {
                      const colors = ["#8b5cf6", "#f59e0b", "#ec4899", "#3b82f6", "#10b981", "#14b8a6"];
                      return <Cell key={index} fill={colors[index % colors.length]} />;
                    })}
                  </Bar>
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent ideas */}
        <motion.div className="lg:col-span-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          <Card className="h-full">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <Sparkles className="h-4 w-4 text-blue-500" />
                Idées récentes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {recentIdeas.map((idea, index) => {
                const status = statusConfig[idea.status];
                return (
                  <motion.div
                    key={idea.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * index }}
                    onClick={() => onViewIdea(idea.id)}
                    className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{idea.authorInitials}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{idea.title}</p>
                      <p className="text-[10px] text-muted-foreground">{idea.author} • {idea.createdAt}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className={`h-2 w-2 rounded-full ${status.dot}`} />
                      <span className="text-[10px] text-muted-foreground">{idea.votes} votes</span>
                    </div>
                  </motion.div>
                );
              })}
            </CardContent>
          </Card>
        </motion.div>

        {/* Moderation alerts */}
        <motion.div className="lg:col-span-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card className="h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <Flag className="h-4 w-4 text-red-500" />
                  Modération
                </CardTitle>
                {flaggedCount > 0 && (
                  <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20 text-[10px]">
                    {flaggedCount} signalé{flaggedCount > 1 ? "s" : ""}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {flaggedList.map((idea) => (
                <div key={idea.id} className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                  <p className="text-sm font-medium">{idea.title}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{idea.author} • {idea.createdAt}</p>
                  <div className="flex gap-2 mt-2">
                    <Button variant="outline" size="sm" className="h-7 text-xs gap-1 text-red-500" onClick={() => onViewIdea(idea.id)}>
                      <XCircle className="h-3 w-3" /> Supprimer
                    </Button>
                    <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => onViewIdea(idea.id)}>
                      <Eye className="h-3 w-3" /> Voir
                    </Button>
                  </div>
                </div>
              ))}
              {flaggedList.length === 0 && (
                <div className="text-center py-4">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500/50 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">Aucun contenu signalé</p>
                </div>
              )}
              {/* Quick stats */}
              <div className="rounded-lg border p-3 space-y-2 mt-2">
                <p className="text-xs font-medium text-muted-foreground">Résumé modération</p>
                <div className="flex justify-between text-xs">
                  <span>Sans réponse admin</span>
                  <span className="font-bold text-amber-500">{unansweredCount}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span>Non assignées</span>
                  <span className="font-bold text-blue-500">{unassignedCount}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span>Mises en avant</span>
                  <span className="font-bold text-amber-500">{featuredCount}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
