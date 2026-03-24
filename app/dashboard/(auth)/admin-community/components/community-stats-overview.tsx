"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  MessageSquareIcon,
  UsersIcon,
  FlagIcon,
  TrendingUpIcon,
  HeartIcon,
  EyeIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  MessageCircleIcon,
  Share2Icon,
  UserPlusIcon,
  ShieldAlertIcon,
  ActivityIcon,
  CalendarIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

// ─── Mock Data ──────────────────────────────────────────────────────────────

const kpis = [
  {
    label: "POSTS AUJOURD'HUI",
    value: "156",
    change: "+23%",
    up: true,
    vs: "vs hier",
    icon: MessageSquareIcon,
    color: "text-blue-500",
    bg: "bg-blue-50 dark:bg-blue-950/40",
    iconBg: "bg-blue-100 dark:bg-blue-900/40",
  },
  {
    label: "UTILISATEURS ACTIFS",
    value: "2,847",
    change: "+12%",
    up: true,
    vs: "vs semaine dernière",
    icon: UsersIcon,
    color: "text-emerald-500",
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    iconBg: "bg-emerald-100 dark:bg-emerald-900/40",
  },
  {
    label: "SIGNALEMENTS EN ATTENTE",
    value: "5",
    change: "-40%",
    up: false,
    vs: "vs semaine dernière",
    icon: FlagIcon,
    color: "text-orange-500",
    bg: "bg-orange-50 dark:bg-orange-950/40",
    iconBg: "bg-orange-100 dark:bg-orange-900/40",
  },
  {
    label: "TAUX D'ENGAGEMENT",
    value: "8.7%",
    change: "+1.2%",
    up: true,
    vs: "vs mois dernier",
    icon: TrendingUpIcon,
    color: "text-violet-500",
    bg: "bg-violet-50 dark:bg-violet-950/40",
    iconBg: "bg-violet-100 dark:bg-violet-900/40",
  },
];

const postsPerDay = [
  { day: "Lun", posts: 134, comments: 412, likes: 1823 },
  { day: "Mar", posts: 156, comments: 389, likes: 2101 },
  { day: "Mer", posts: 189, comments: 521, likes: 2450 },
  { day: "Jeu", posts: 201, comments: 498, likes: 2890 },
  { day: "Ven", posts: 178, comments: 456, likes: 2230 },
  { day: "Sam", posts: 145, comments: 378, likes: 1950 },
  { day: "Dim", posts: 112, comments: 301, likes: 1680 },
];

const engagementData = [
  { name: "Likes", value: 45, color: "#ef4444" },
  { name: "Commentaires", value: 28, color: "#3b82f6" },
  { name: "Partages", value: 15, color: "#10b981" },
  { name: "Signalements", value: 2, color: "#f59e0b" },
  { name: "Reposts", value: 10, color: "#8b5cf6" },
];

const communityGrowth = [
  { week: "Sem 10", members: 2420, communities: 42 },
  { week: "Sem 11", members: 2510, communities: 44 },
  { week: "Sem 12", members: 2630, communities: 47 },
  { week: "Sem 13", members: 2720, communities: 49 },
  { week: "Sem 14", members: 2847, communities: 52 },
  { week: "Sem 15", members: 2910, communities: 54 },
];

const topCommunities = [
  { name: "React Developers", members: 12400, posts: 342, growth: "+8%", color: "bg-blue-500" },
  { name: "UI/UX Design", members: 8750, posts: 218, growth: "+12%", color: "bg-pink-500" },
  { name: "Open Source", members: 5320, posts: 156, growth: "+5%", color: "bg-emerald-500" },
  { name: "Career Advice", members: 3100, posts: 198, growth: "+15%", color: "bg-violet-500" },
  { name: "JavaScript Wizards", members: 2800, posts: 134, growth: "+9%", color: "bg-amber-500" },
];

const recentActivity = [
  { type: "post", user: "Sofia Martin", action: "a publié un nouveau post", time: "Il y a 2 min", icon: MessageSquareIcon, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/40" },
  { type: "report", user: "Système", action: "Nouveau signalement sur un post", time: "Il y a 5 min", icon: ShieldAlertIcon, color: "text-red-500", bg: "bg-red-50 dark:bg-red-950/40" },
  { type: "join", user: "Hugo P.", action: "a rejoint React Developers", time: "Il y a 12 min", icon: UserPlusIcon, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-950/40" },
  { type: "comment", user: "Lisa K.", action: "a commenté un post trending", time: "Il y a 18 min", icon: MessageCircleIcon, color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-950/40" },
  { type: "share", user: "Mattias R.", action: "a partagé un post dans 3 communautés", time: "Il y a 25 min", icon: Share2Icon, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/40" },
  { type: "like", user: "Nadia B.", action: "a liké 12 posts aujourd'hui", time: "Il y a 30 min", icon: HeartIcon, color: "text-pink-500", bg: "bg-pink-50 dark:bg-pink-950/40" },
];

// ─── Component ──────────────────────────────────────────────────────────────

export function CommunityStatsOverview() {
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
                      <span className={`flex items-center gap-0.5 text-xs font-medium ${kpi.up ? "text-emerald-600" : "text-orange-500"}`}>
                        {kpi.up ? <ArrowUpIcon className="h-3 w-3" /> : <ArrowDownIcon className="h-3 w-3" />}
                        {kpi.change}
                      </span>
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
                  <p className="text-xs text-muted-foreground mt-0.5">Posts, commentaires et likes cette semaine</p>
                </div>
                <Badge variant="outline" className="gap-1 text-emerald-600 border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400">
                  <TrendingUpIcon className="h-3 w-3" />
                  +18%
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[280px]">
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
                  </BarChart>
                </ResponsiveContainer>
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
              </div>
              <div className="grid grid-cols-2 gap-1.5 mt-1">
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
              <p className="text-xs text-muted-foreground">Membres et communautés actives</p>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={communityGrowth}>
                    <defs>
                      <linearGradient id="memberGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid hsl(var(--border))",
                        fontSize: "12px",
                      }}
                    />
                    <Area type="monotone" dataKey="members" name="Membres" stroke="#8b5cf6" fillOpacity={1} fill="url(#memberGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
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
              {topCommunities.map((c, i) => (
                <div key={c.name} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                  <div className={`h-2 w-2 rounded-full ${c.color}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{c.name}</p>
                    <p className="text-[11px] text-muted-foreground">{c.members.toLocaleString()} membres</p>
                  </div>
                  <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400">
                    {c.growth}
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
              {recentActivity.map((activity, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 + i * 0.05 }}
                  className="flex items-start gap-3"
                >
                  <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${activity.bg}`}>
                    <activity.icon className={`h-3.5 w-3.5 ${activity.color}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-tight">
                      <span className="font-medium">{activity.user}</span>{" "}
                      <span className="text-muted-foreground">{activity.action}</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{activity.time}</p>
                  </div>
                </motion.div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
