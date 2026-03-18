"use client";

import { motion } from "motion/react";
import {
  Area,
  AreaChart,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer
} from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Users } from "lucide-react";

const chartData = [
  { month: "Sep", actifs: 7200, inactifs: 1800 },
  { month: "Oct", actifs: 7800, inactifs: 1950 },
  { month: "Nov", actifs: 8400, inactifs: 2100 },
  { month: "Déc", actifs: 8900, inactifs: 2200 },
  { month: "Jan", actifs: 9400, inactifs: 2350 },
  { month: "Fév", actifs: 9800, inactifs: 2500 },
  { month: "Mar", actifs: 10234, inactifs: 2613 }
];

const chartConfig = {
  actifs: {
    label: "Actifs",
    color: "var(--primary)"
  },
  inactifs: {
    label: "Inactifs",
    color: "var(--chart-4)"
  }
} satisfies ChartConfig;

export function AdminUsersChart() {
  const latestActive = chartData[chartData.length - 1].actifs;
  const prevActive = chartData[chartData.length - 2].actifs;
  const growth = ((latestActive - prevActive) / prevActive * 100).toFixed(1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <Users className="h-4 w-4 text-muted-foreground" />
                Utilisateurs actifs vs inactifs
              </CardTitle>
              <CardDescription className="mt-1">
                Évolution sur les 7 derniers mois
              </CardDescription>
            </div>
            <Badge variant="outline" className="gap-1 bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
              <TrendingUp className="h-3 w-3" />
              +{growth}%
            </Badge>
          </div>
          <div className="flex items-center gap-4 pt-2 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full bg-primary" />
              <span className="text-muted-foreground">Actifs ({latestActive.toLocaleString("fr-FR")})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--chart-4)" }} />
              <span className="text-muted-foreground">Inactifs ({chartData[chartData.length - 1].inactifs.toLocaleString("fr-FR")})</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <ChartContainer className="h-[250px] w-full" config={chartConfig}>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="fillActifs" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-actifs)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--color-actifs)" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="fillInactifs" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-inactifs)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--color-inactifs)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted/30" />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                fontSize={12}
                className="text-muted-foreground"
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                fontSize={11}
                tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                className="text-muted-foreground"
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                dataKey="actifs"
                type="monotone"
                fill="url(#fillActifs)"
                stroke="var(--color-actifs)"
                strokeWidth={2}
              />
              <Area
                dataKey="inactifs"
                type="monotone"
                fill="url(#fillInactifs)"
                stroke="var(--color-inactifs)"
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
}
