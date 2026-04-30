"use client";

import { useEffect, useState, useRef } from "react";
import { motion } from "motion/react";
import {
  Users,
  UserPlus,
  UserCheck,
  Building2,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getUserStats, type ApiUserStats } from "@/lib/api/admin-stats";

interface KpiCardData {
  id: string;
  title: string;
  value: number;
  suffix?: string;
  prefix?: string;
  change: number;
  changeLabel: string;
  icon: typeof Users;
  color: string;
  bgColor: string;
  details?: { label: string; value: string }[];
}

// Workspaces and churn are not exposed by the user APIs yet — keep mock so the
// dashboard layout stays the same. Swap them when /admin/stats/workspaces
// and /admin/stats/churn ship.
const MOCK_WORKSPACES_CARD: KpiCardData = {
  id: "active-workspaces",
  title: "Workspaces actifs",
  value: 2156,
  change: 5.7,
  changeLabel: "vs mois dernier",
  icon: Building2,
  color: "text-amber-500",
  bgColor: "bg-amber-500/10",
  details: [
    { label: "Premium", value: "876" },
    { label: "Standard", value: "1,280" },
  ],
};

const MOCK_CHURN_CARD: KpiCardData = {
  id: "churn-rate",
  title: "Taux de churn",
  value: 2.4,
  suffix: "%",
  change: -0.8,
  changeLabel: "vs mois dernier",
  icon: TrendingDown,
  color: "text-rose-500",
  bgColor: "bg-rose-500/10",
  details: [
    { label: "Perdus ce mois", value: "89" },
    { label: "Récupérés", value: "23" },
  ],
};

function fr(n: number): string {
  return n.toLocaleString("fr-FR");
}

function buildUserCards(stats: ApiUserStats): KpiCardData[] {
  // Match the /admin-users page semantics:
  //   "Inactif" = backend status "active" but never logged in.
  // active_real = users with status=active that have logged in at least once.
  // inactive    = never_logged_in (regardless of status, since suspended/banned
  //                 also don't count as "active").
  const statusActive = stats.by_status?.active ?? 0;
  const neverLogged = stats.never_logged_in ?? 0;
  const activeReal = Math.max(statusActive - neverLogged, 0);

  return [
    {
      id: "total-users",
      title: "Utilisateurs inscrits",
      value: stats.total,
      // The API doesn't expose a month-over-month delta yet — show the
      // share of newly-registered users this month as a proxy signal.
      change: stats.total > 0
        ? Number(((stats.registered_this_month / stats.total) * 100).toFixed(1))
        : 0,
      changeLabel: "ce mois",
      icon: Users,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      details: [
        { label: "Actifs", value: fr(activeReal) },
        { label: "Inactifs", value: fr(neverLogged) },
      ],
    },
    {
      id: "active-users",
      title: "Utilisateurs actifs",
      value: activeReal,
      change: stats.total > 0
        ? Number(((stats.active_last_7_days / Math.max(stats.total, 1)) * 100).toFixed(1))
        : 0,
      changeLabel: "actifs 7 j",
      icon: UserCheck,
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
      details: [
        { label: "24 h", value: fr(stats.active_last_24h) },
        { label: "7 jours", value: fr(stats.active_last_7_days) },
      ],
    },
    {
      id: "new-registrations",
      title: "Nouveaux inscrits",
      value: stats.registered_this_week,
      // Compare this week to the daily-average over the month as a
      // crude trend signal until the backend exposes WoW/MoM deltas.
      change: stats.registered_this_month > 0
        ? Number(
            ((stats.registered_this_week / Math.max(stats.registered_this_month / 4, 1) - 1) * 100).toFixed(1),
          )
        : 0,
      changeLabel: "vs moy. hebdo.",
      icon: UserPlus,
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
      details: [
        { label: "Aujourd'hui", value: fr(stats.registered_today) },
        { label: "Semaine", value: fr(stats.registered_this_week) },
        { label: "Mois", value: fr(stats.registered_this_month) },
      ],
    },
  ];
}

function AnimatedCounter({ target, suffix = "", prefix = "" }: { target: number; suffix?: string; prefix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const duration = 1500;
    const steps = 60;
    const increment = target / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [target]);

  const formatted = target % 1 !== 0
    ? count.toFixed(1)
    : count.toLocaleString("fr-FR");

  return (
    <span ref={ref} className="text-2xl font-bold tracking-tight">
      {prefix}{formatted}{suffix}
    </span>
  );
}

function KpiCard({ data, index }: { data: KpiCardData; index: number }) {
  const isPositiveChange = data.id === "churn-rate" ? data.change < 0 : data.change > 0;
  const ChangeTrendIcon = isPositiveChange ? ArrowUpRight : ArrowDownRight;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.08, duration: 0.4 }}
    >
      <Card className="group relative overflow-hidden transition-all hover:shadow-lg hover:-translate-y-0.5">
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className="space-y-3">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                {data.title}
              </p>
              <AnimatedCounter target={data.value} suffix={data.suffix} prefix={data.prefix} />
              <div className="flex items-center gap-1.5">
                <div className={`flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium ${isPositiveChange ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"}`}>
                  <ChangeTrendIcon className="h-3 w-3" />
                  {Math.abs(data.change)}%
                </div>
                <span className="text-[11px] text-muted-foreground">{data.changeLabel}</span>
              </div>
            </div>
            <motion.div
              whileHover={{ scale: 1.1, rotate: 5 }}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${data.bgColor} transition-colors`}
            >
              <data.icon className={`h-5 w-5 ${data.color}`} />
            </motion.div>
          </div>

          {data.details && (
            <div className="mt-4 flex gap-3 border-t pt-3">
              {data.details.map((detail) => (
                <div key={detail.label} className="flex-1">
                  <p className="text-[10px] text-muted-foreground">{detail.label}</p>
                  <p className="text-xs font-semibold">{detail.value}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>

        {/* Subtle gradient overlay on hover */}
        <div className={`absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100 pointer-events-none bg-gradient-to-br ${data.bgColor.replace("/10", "/5")} to-transparent`} />
      </Card>
    </motion.div>
  );
}

function KpiSkeleton({ index }: { index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 + index * 0.05, duration: 0.3 }}
    >
      <Card>
        <CardContent className="p-5 space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-20" />
          <Skeleton className="h-3 w-28" />
          <div className="flex gap-3 border-t pt-3">
            <Skeleton className="h-6 flex-1" />
            <Skeleton className="h-6 flex-1" />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function AdminKpiCards() {
  const [stats, setStats] = useState<ApiUserStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    getUserStats()
      .then((data) => { if (!cancelled) setStats(data); })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Erreur de chargement");
      });
    return () => { cancelled = true; };
  }, []);

  // While loading: 5 skeletons matching the final layout.
  if (!stats && !error) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => <KpiSkeleton key={i} index={i} />)}
      </div>
    );
  }

  // On error, fall back to the workspaces/churn mocks so the layout still
  // renders something — bubbling the error to the user is the consumer
  // page's job (we don't have toast access here without adding sonner).
  const userCards: KpiCardData[] = stats ? buildUserCards(stats) : [];
  const cards = [...userCards, MOCK_WORKSPACES_CARD, MOCK_CHURN_CARD];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {cards.map((kpi, index) => (
        <KpiCard key={kpi.id} data={kpi} index={index} />
      ))}
    </div>
  );
}
