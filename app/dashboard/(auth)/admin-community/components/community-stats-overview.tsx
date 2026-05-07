"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  MessageSquareIcon,
  UsersIcon,
  FlagIcon,
  TrendingUpIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  AlertCircleIcon,
  RefreshCwIcon,
  ActivityIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import {
  getCommunityDashboard,
  getCommunityActivity,
  type CommunityDashboard,
  type CommunityActivity,
  type CommunityActivityType,
} from "@/lib/api/community/dashboard";

// ─── Display helpers ──────────────────────────────────────────────────────────

/** Format a number with French thousand separators. */
function fr(n: number): string {
  return n.toLocaleString("fr-FR");
}

/** Backend returns `change_pct: 12.5` — render as "+12.5%" / "-3.2%". */
function formatChange(pct: number): string {
  const rounded = Math.abs(pct) >= 10 ? pct.toFixed(0) : pct.toFixed(1);
  return `${pct >= 0 ? "+" : ""}${rounded}%`;
}

/** Pick a tone for an activity type → drives the icon background color. */
const ACTIVITY_TONE: Record<CommunityActivityType, { color: string; bg: string }> = {
  post_created: { color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/40" },
  post_approved: { color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-950/40" },
  post_rejected: { color: "text-rose-500", bg: "bg-rose-50 dark:bg-rose-950/40" },
  comment_added: { color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-950/40" },
  repost_created: { color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/40" },
  user_followed: { color: "text-pink-500", bg: "bg-pink-50 dark:bg-pink-950/40" },
  community_joined: { color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-950/40" },
  community_left: { color: "text-slate-500", bg: "bg-slate-50 dark:bg-slate-900/40" },
  community_created: { color: "text-cyan-500", bg: "bg-cyan-50 dark:bg-cyan-950/40" },
  post_voted: { color: "text-pink-500", bg: "bg-pink-50 dark:bg-pink-950/40" },
  post_saved: { color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/40" },
  user_registered: { color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/40" },
};

/** Time-ago formatter — mirrors what we already do elsewhere ("Il y a 5 min"). */
function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 0) return "À l'instant";
  const s = Math.floor(ms / 1000);
  if (s < 60) return `Il y a ${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `Il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `Il y a ${d} j`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

// Color rotation for the top-communities bullets — server doesn't ship colors.
const TOP_COMMUNITY_COLORS = [
  "bg-blue-500",
  "bg-pink-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-cyan-500",
  "bg-rose-500",
];

// ─── Component ──────────────────────────────────────────────────────────────

export function CommunityStatsOverview() {
  const [dashboard, setDashboard] = useState<CommunityDashboard | null>(null);
  const [activity, setActivity] = useState<CommunityActivity[]>([]);
  const [activityCursor, setActivityCursor] = useState<string | number | null>(null);
  const [activityHasMore, setActivityHasMore] = useState(false);
  const [loadingMoreActivity, setLoadingMoreActivity] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      getCommunityDashboard(),
      getCommunityActivity({ limit: 8 }).catch((err) => {
        // The activity feed is non-critical — log and degrade silently so the
        // KPIs still render even if /v1/admin/activity is unavailable.
        if (!cancelled) console.warn("Community activity feed unavailable:", err);
        return { items: [], next_cursor: null, has_more: false };
      }),
    ])
      .then(([dash, act]) => {
        if (cancelled) return;
        setDashboard(dash);
        // Defensive: some backend builds return { items: null } or use a
        // different key; keep it as an array no matter what.
        setActivity(Array.isArray(act?.items) ? act.items : []);
        setActivityCursor(act?.next_cursor ?? null);
        setActivityHasMore(Boolean(act?.has_more));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Erreur de chargement du tableau de bord");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [reloadKey]);

  const loadMoreActivity = async () => {
    if (loadingMoreActivity || !activityHasMore || activityCursor === null) return;
    setLoadingMoreActivity(true);
    try {
      const page = await getCommunityActivity({ limit: 8, cursor: activityCursor });
      setActivity(prev => {
        const seen = new Set(prev.map(a => a.uuid));
        return [...prev, ...(page.items ?? []).filter(a => !seen.has(a.uuid))];
      });
      setActivityCursor(page.next_cursor ?? null);
      setActivityHasMore(Boolean(page.has_more));
    } catch (err) {
      console.warn("Activity load-more failed:", err);
    } finally {
      setLoadingMoreActivity(false);
    }
  };

  // ─── KPI cards ─────────────────────────────────────────────────────────────
  // All accesses are null-safe because some early backend builds ship
  // partial payloads (e.g. `engagement_rate` missing, or `pending_reports`
  // returned as `null`). We fall back to 0 / "—" so the layout stays intact
  // and the admin can still see the working KPIs.
  const kpis = useMemo(() => {
    if (!dashboard?.overview) return [];
    const o = dashboard.overview;
    const card = (c: typeof o.posts_today | undefined) => ({
      value: c?.value ?? 0,
      change: c?.change_pct ?? null,
    });
    const postsToday = card(o.posts_today);
    const activeUsers = card(o.active_users_week);
    const engagement = card(o.engagement_rate);
    const pending = o.pending_reports ?? 0;

    return [
      {
        label: "POSTS AUJOURD'HUI",
        value: fr(postsToday.value),
        change: postsToday.change !== null ? formatChange(postsToday.change) : null,
        up: (postsToday.change ?? 0) >= 0,
        vs: "vs hier",
        icon: MessageSquareIcon,
        color: "text-blue-500",
        iconBg: "bg-blue-100 dark:bg-blue-900/40",
      },
      {
        label: "UTILISATEURS ACTIFS",
        value: fr(activeUsers.value),
        change: activeUsers.change !== null ? formatChange(activeUsers.change) : null,
        up: (activeUsers.change ?? 0) >= 0,
        vs: "vs semaine dernière",
        icon: UsersIcon,
        color: "text-emerald-500",
        iconBg: "bg-emerald-100 dark:bg-emerald-900/40",
      },
      {
        label: "SIGNALEMENTS EN ATTENTE",
        value: fr(pending),
        change: null as string | null,
        up: false,
        vs: pending > 0 ? "à traiter" : "tout à jour",
        icon: FlagIcon,
        color: "text-orange-500",
        iconBg: "bg-orange-100 dark:bg-orange-900/40",
      },
      {
        label: "TAUX D'ENGAGEMENT",
        value: `${engagement.value.toFixed(1)}%`,
        change: engagement.change !== null ? formatChange(engagement.change) : null,
        up: (engagement.change ?? 0) >= 0,
        vs: "vs mois dernier",
        icon: TrendingUpIcon,
        color: "text-violet-500",
        iconBg: "bg-violet-100 dark:bg-violet-900/40",
      },
    ];
  }, [dashboard]);

  // ─── Chart datasets ────────────────────────────────────────────────────────
  // Memoized so its identity is stable for the dependent useMemo below.
  const postsPerDay = useMemo(() => dashboard?.weekly_activity ?? [], [dashboard]);
  const engagementData = useMemo(() => {
    const e = dashboard?.engagement;
    if (!e) return [];
    return [
      { name: "Likes", value: Math.round(e.votes_pct ?? 0), color: "#ef4444" },
      { name: "Commentaires", value: Math.round(e.comments_pct ?? 0), color: "#3b82f6" },
      { name: "Reposts", value: Math.round(e.reposts_pct ?? 0), color: "#8b5cf6" },
    ];
  }, [dashboard]);
  const communityGrowth = useMemo(() => {
    const list = dashboard?.community_growth;
    if (!Array.isArray(list)) return [];
    return list.map(g => ({
      // Short label "29/04" for the X axis. The server gives full ISO date.
      label: new Date(g.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
      members: g.new_members ?? 0,
      communities: g.new_communities ?? 0,
    }));
  }, [dashboard]);
  const topCommunities = dashboard?.top_communities ?? [];

  // Weekly trend % — sum of posts this week vs naive baseline = average.
  const weeklyTrendPct = useMemo(() => {
    if (postsPerDay.length === 0) return null;
    const total = postsPerDay.reduce((acc, d) => acc + d.posts + d.comments + d.reposts, 0);
    const last = postsPerDay[postsPerDay.length - 1];
    const lastDay = last.posts + last.comments + last.reposts;
    const avg = total / postsPerDay.length;
    if (avg === 0) return null;
    return ((lastDay / avg) - 1) * 100;
  }, [postsPerDay]);

  // ─── Loading / error states ────────────────────────────────────────────────
  if (loading && !dashboard) return <OverviewSkeleton />;

  if (error && !dashboard) {
    return (
      <Card className="border-rose-500/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <AlertCircleIcon className="h-10 w-10 text-rose-500" />
          <p className="text-sm font-medium">Impossible de charger le tableau de bord</p>
          <p className="max-w-md text-xs text-muted-foreground">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setReloadKey(k => k + 1)} className="gap-2 mt-2">
            <RefreshCwIcon className="h-3.5 w-3.5" />
            Réessayer
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi, i) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.4 }}
          >
            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {kpi.label}
                    </p>
                    <p className="text-3xl font-bold tracking-tight">{kpi.value}</p>
                    <div className="flex items-center gap-1.5">
                      {kpi.change && (
                        <span className={`flex items-center gap-0.5 text-xs font-medium ${kpi.up ? "text-emerald-600" : "text-orange-500"}`}>
                          {kpi.up ? <ArrowUpIcon className="h-3 w-3" /> : <ArrowDownIcon className="h-3 w-3" />}
                          {kpi.change}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">{kpi.vs}</span>
                    </div>
                  </div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${kpi.iconBg}`}>
                    <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Posts per day - bar chart */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="lg:col-span-8"
        >
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">Activité / semaine</CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">Posts, commentaires et reposts cette semaine</p>
                </div>
                {weeklyTrendPct !== null && (
                  <Badge
                    variant="outline"
                    className={
                      weeklyTrendPct >= 0
                        ? "gap-1 text-emerald-600 border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400"
                        : "gap-1 text-orange-600 border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950/30 dark:text-orange-400"
                    }
                  >
                    {weeklyTrendPct >= 0
                      ? <TrendingUpIcon className="h-3 w-3" />
                      : <ArrowDownIcon className="h-3 w-3" />}
                    {formatChange(weeklyTrendPct)}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[280px]">
                {postsPerDay.length === 0 ? (
                  <ChartEmpty />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={postsPerDay} barGap={4}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid hsl(var(--border))",
                          boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="posts" name="Posts" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="comments" name="Commentaires" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="reposts" name="Reposts" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Engagement breakdown - pie chart */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="lg:col-span-4"
        >
          <Card className="border-0 shadow-sm h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Répartition engagement</CardTitle>
              <p className="text-xs text-muted-foreground">Types d&apos;interactions cette semaine</p>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="h-[180px]">
                {engagementData.length === 0 || (dashboard?.engagement?.total ?? 0) === 0 ? (
                  <ChartEmpty label="Aucune interaction cette semaine" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={engagementData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {engagementData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: "10px",
                          border: "1px solid hsl(var(--border))",
                          fontSize: "12px",
                        }}
                        formatter={(value: number) => [`${value}%`, ""]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              <div className="grid grid-cols-1 gap-1.5 mt-1">
                {engagementData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-[11px] text-muted-foreground">{item.name}</span>
                    <span className="text-[11px] font-semibold ml-auto">{item.value}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Community growth chart */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.4 }}
          className="lg:col-span-5"
        >
          <Card className="border-0 shadow-sm h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Croissance communautés</CardTitle>
              <p className="text-xs text-muted-foreground">Nouveaux membres par jour</p>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[220px]">
                {communityGrowth.length === 0 ? (
                  <ChartEmpty />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={communityGrowth}>
                      <defs>
                        <linearGradient id="memberGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "10px",
                          border: "1px solid hsl(var(--border))",
                          fontSize: "12px",
                        }}
                      />
                      <Area type="monotone" dataKey="members" name="Nouveaux membres" stroke="#8b5cf6" fillOpacity={1} fill="url(#memberGrad)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Top communities */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.4 }}
          className="lg:col-span-3"
        >
          <Card className="border-0 shadow-sm h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Top communautés</CardTitle>
              <p className="text-xs text-muted-foreground">Par nombre de membres</p>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              {topCommunities.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">
                  Aucune communauté pour le moment
                </p>
              ) : topCommunities.map((c, i) => (
                <div key={c.id} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                  <div className={`h-2 w-2 rounded-full ${TOP_COMMUNITY_COLORS[i % TOP_COMMUNITY_COLORS.length]}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{c.name}</p>
                    <p className="text-[11px] text-muted-foreground">{fr(c.member_count)} membres</p>
                  </div>
                  <Badge variant="outline" className="text-[10px] capitalize">
                    {c.visibility}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Activity Feed */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.4 }}
          className="lg:col-span-4"
        >
          <Card className="border-0 shadow-sm h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Activité récente</CardTitle>
                <div className="flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  <span className="text-[11px] text-emerald-600 font-medium">En direct</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              {(activity?.length ?? 0) === 0 ? (
                <div className="flex flex-col items-center gap-2 py-6 text-center">
                  <ActivityIcon className="h-6 w-6 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">Aucune activité récente</p>
                </div>
              ) : activity!.map((a, i) => {
                const tone = ACTIVITY_TONE[a.type] ?? { color: "text-slate-500", bg: "bg-slate-50 dark:bg-slate-900/40" };
                return (
                  <motion.div
                    key={a.uuid}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.7 + i * 0.05 }}
                    className="flex items-start gap-3"
                  >
                    <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tone.bg}`}>
                      <ActivityIcon className={`h-3.5 w-3.5 ${tone.color}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-tight text-foreground/90 line-clamp-2">
                        {a.description}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{timeAgo(a.created_at)}</p>
                    </div>
                  </motion.div>
                );
              })}
              {activityHasMore && (
                <button
                  onClick={loadMoreActivity}
                  disabled={loadingMoreActivity}
                  className="w-full text-center text-[11px] font-medium text-violet-600 hover:text-violet-700 hover:underline disabled:opacity-50 pt-1"
                >
                  {loadingMoreActivity ? "Chargement…" : "Charger plus d'activité"}
                </button>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

// ─── Skeleton + empty placeholders ────────────────────────────────────────────

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="border-0 shadow-sm">
            <CardContent className="p-5 space-y-3">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8 border-0 shadow-sm">
          <CardContent className="p-6"><Skeleton className="h-[280px] w-full" /></CardContent>
        </Card>
        <Card className="lg:col-span-4 border-0 shadow-sm">
          <CardContent className="p-6"><Skeleton className="h-[220px] w-full" /></CardContent>
        </Card>
      </div>
    </div>
  );
}

function ChartEmpty({ label = "Aucune donnée" }: { label?: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 text-muted-foreground">
      <ActivityIcon className="h-6 w-6 opacity-40" />
      <p className="text-xs">{label}</p>
    </div>
  );
}
