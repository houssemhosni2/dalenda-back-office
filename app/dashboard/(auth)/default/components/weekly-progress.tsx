"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bar, BarChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart";
import { TrendingUp, TrendingDown } from "lucide-react";

const chartData = [
  { day: "Lun", completed: 8, created: 5 },
  { day: "Mar", completed: 12, created: 7 },
  { day: "Mer", completed: 6, created: 9 },
  { day: "Jeu", completed: 15, created: 8 },
  { day: "Ven", completed: 10, created: 6 },
  { day: "Sam", completed: 4, created: 2 },
  { day: "Dim", completed: 2, created: 1 }
];

const chartConfig = {
  completed: {
    label: "Terminées",
    color: "var(--primary)"
  },
  created: {
    label: "Créées",
    color: "var(--chart-2)"
  }
} satisfies ChartConfig;

const totalCompleted = chartData.reduce((sum, d) => sum + d.completed, 0);
const totalCreated = chartData.reduce((sum, d) => sum + d.created, 0);
const productivity = totalCompleted > totalCreated;

export function WeeklyProgressChart() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-sm font-medium">Productivité hebdomadaire</CardTitle>
            <CardDescription className="mt-1">
              <span className="flex items-center gap-1">
                {productivity ? (
                  <>
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-emerald-500 font-medium">+{Math.round(((totalCompleted - totalCreated) / totalCreated) * 100)}%</span>
                    <span className="text-muted-foreground"> vs semaine dernière</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="h-3.5 w-3.5 text-red-500" />
                    <span className="text-red-500 font-medium">En baisse</span>
                  </>
                )}
              </span>
            </CardDescription>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="bg-primary h-2.5 w-2.5 rounded-full" />
              <span className="text-muted-foreground">Terminées ({totalCompleted})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--chart-2)" }} />
              <span className="text-muted-foreground">Créées ({totalCreated})</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ChartContainer className="h-[200px] w-full" config={chartConfig}>
          <BarChart data={chartData} barGap={4}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted/30" />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              className="text-muted-foreground"
              fontSize={12}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar
              dataKey="completed"
              fill="var(--color-completed)"
              radius={[6, 6, 0, 0]}
              maxBarSize={32}
            />
            <Bar
              dataKey="created"
              fill="var(--color-created)"
              radius={[6, 6, 0, 0]}
              maxBarSize={32}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
