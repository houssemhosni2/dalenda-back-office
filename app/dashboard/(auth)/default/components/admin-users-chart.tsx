"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Bar,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Cell,
} from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingDown, TrendingUp, UserPlus, Sparkles } from "lucide-react";
import { getRegistrationsByMonth, type ApiRegistrationMonth } from "@/lib/api/admin-stats";

const MONTHS_TO_SHOW = 7;

const chartConfig = {
  inscriptions: {
    label: "Inscriptions",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

// Generate the rolling N most-recent month keys ending with the current month.
// Output ex: ["2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04"]
function rollingMonthKeys(count: number): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    keys.push(ym);
  }
  return keys;
}

// "2026-04" -> "Avr" — short French month, capitalized, no trailing dot.
function formatMonthLabel(ym: string): string {
  const [yearStr, monthStr] = ym.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr) - 1;
  if (Number.isNaN(year) || Number.isNaN(month)) return ym;
  const date = new Date(year, month, 1);
  const label = date.toLocaleDateString("fr-FR", { month: "short" }).replace(/\.$/, "");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function AdminUsersChart() {
  const [rawData, setRawData] = useState<ApiRegistrationMonth[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    getRegistrationsByMonth(MONTHS_TO_SHOW)
      .then((res) => { if (!cancelled) setRawData(res.data); })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Erreur de chargement");
      });
    return () => { cancelled = true; };
  }, []);

  // Pad missing months with 0 so the chart always has MONTHS_TO_SHOW buckets
  // — backend only returns months that actually had registrations.
  const chartData = useMemo(() => {
    if (!rawData) return [];
    const byKey = new Map(rawData.map(d => [d.month, d.count]));
    return rollingMonthKeys(MONTHS_TO_SHOW).map((ym, i, arr) => ({
      month: formatMonthLabel(ym),
      inscriptions: byKey.get(ym) ?? 0,
      isCurrent: i === arr.length - 1,
    }));
  }, [rawData]);

  const { latest, growth, total, peak } = useMemo(() => {
    if (chartData.length === 0) return { latest: 0, growth: 0, total: 0, peak: 0 };
    const last = chartData[chartData.length - 1].inscriptions;
    const before = chartData.length > 1 ? chartData[chartData.length - 2].inscriptions : 0;
    const g = before > 0 ? ((last - before) / before) * 100 : last > 0 ? 100 : 0;
    const sum = chartData.reduce((acc, d) => acc + d.inscriptions, 0);
    const max = chartData.reduce((acc, d) => Math.max(acc, d.inscriptions), 0);
    return { latest: last, growth: Number(g.toFixed(1)), total: sum, peak: max };
  }, [chartData]);

  const hasData = total > 0;
  const positive = growth >= 0;
  const TrendIcon = positive ? TrendingUp : TrendingDown;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.5 }}
    >
      <Card className="h-full overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm">
                  <UserPlus className="h-3.5 w-3.5" />
                </span>
                Inscriptions par mois
              </CardTitle>
              <CardDescription>
                Évolution sur les {MONTHS_TO_SHOW} derniers mois
              </CardDescription>
            </div>
            {hasData && chartData.length > 1 && (
              <Badge
                variant="outline"
                className={
                  positive
                    ? "gap-1 border-emerald-500/20 bg-emerald-500/10 text-emerald-500"
                    : "gap-1 border-rose-500/20 bg-rose-500/10 text-rose-500"
                }
              >
                <TrendIcon className="h-3 w-3" />
                {positive ? "+" : ""}{growth}%
              </Badge>
            )}
          </div>

          {/* Stat strip */}
          <div className="mt-3 grid grid-cols-3 gap-3 rounded-lg border bg-muted/30 p-3">
            <div className="space-y-0.5">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Ce mois</p>
              <p className="text-base font-bold tracking-tight">
                {latest.toLocaleString("fr-FR")}
              </p>
            </div>
            <div className="space-y-0.5 border-x px-3">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Total</p>
              <p className="text-base font-bold tracking-tight">
                {total.toLocaleString("fr-FR")}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Pic mensuel</p>
              <p className="text-base font-bold tracking-tight">
                {peak.toLocaleString("fr-FR")}
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          {error ? (
            <div className="flex h-[220px] items-center justify-center text-xs text-rose-500">
              {error}
            </div>
          ) : !rawData ? (
            <Skeleton className="h-[220px] w-full" />
          ) : !hasData ? (
            <div className="flex h-[220px] flex-col items-center justify-center gap-2 text-center">
              <Sparkles className="h-6 w-6 text-muted-foreground/40" />
              <p className="text-xs font-medium text-muted-foreground">Aucune inscription</p>
              <p className="text-[11px] text-muted-foreground/70">
                Les inscriptions apparaîtront ici dès qu'elles arriveront
              </p>
            </div>
          ) : (
            <ChartContainer className="h-[220px] w-full" config={chartConfig}>
              <BarChart data={chartData} margin={{ top: 16, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="fillInscriptions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-inscriptions)" stopOpacity={1} />
                    <stop offset="100%" stopColor="var(--color-inscriptions)" stopOpacity={0.4} />
                  </linearGradient>
                  <linearGradient id="fillInscriptionsCurrent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" stopOpacity={1} />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity={0.5} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted/30" />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  className="text-muted-foreground"
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  allowDecimals={false}
                  width={32}
                  className="text-muted-foreground"
                />
                <ChartTooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                  content={<ChartTooltipContent />}
                />
                <Bar dataKey="inscriptions" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {chartData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.isCurrent ? "url(#fillInscriptionsCurrent)" : "url(#fillInscriptions)"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
