"use client";

import { useEffect, useState, useRef } from "react";
import { motion } from "motion/react";
import {
  Users,
  UserPlus,
  UserCheck,
  Building2,
  TrendingDown,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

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

const kpiData: KpiCardData[] = [
  {
    id: "total-users",
    title: "Utilisateurs inscrits",
    value: 12847,
    change: 12.5,
    changeLabel: "vs mois dernier",
    icon: Users,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    details: [
      { label: "Actifs", value: "10,234" },
      { label: "Inactifs", value: "2,613" }
    ]
  },
  {
    id: "active-users",
    title: "Utilisateurs actifs",
    value: 10234,
    change: 8.3,
    changeLabel: "cette semaine",
    icon: UserCheck,
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10",
    details: [
      { label: "Aujourd'hui", value: "1,847" },
      { label: "7 jours", value: "6,423" }
    ]
  },
  {
    id: "new-registrations",
    title: "Nouveaux inscrits",
    value: 384,
    change: 23.1,
    changeLabel: "vs semaine dernière",
    icon: UserPlus,
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
    details: [
      { label: "Aujourd'hui", value: "47" },
      { label: "Semaine", value: "384" },
      { label: "Mois", value: "1,205" }
    ]
  },
  {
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
      { label: "Standard", value: "1,280" }
    ]
  },
  {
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
      { label: "Récupérés", value: "23" }
    ]
  }
];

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
  const changeColor = isPositiveChange ? "text-emerald-500" : "text-rose-500";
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

export function AdminKpiCards() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {kpiData.map((kpi, index) => (
        <KpiCard key={kpi.id} data={kpi} index={index} />
      ))}
    </div>
  );
}
