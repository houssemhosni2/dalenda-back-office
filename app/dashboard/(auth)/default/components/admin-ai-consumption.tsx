"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Brain,
  MessageSquare,
  Image,
  Coins,
  TrendingUp
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Bar,
  BarChart,
  XAxis,
  CartesianGrid
} from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart";

const consumptionData = [
  { day: "Lun", tokens: 2400000, images: 340, conversations: 1200 },
  { day: "Mar", tokens: 2800000, images: 410, conversations: 1450 },
  { day: "Mer", tokens: 2200000, images: 280, conversations: 1100 },
  { day: "Jeu", tokens: 3100000, images: 520, conversations: 1600 },
  { day: "Ven", tokens: 2900000, images: 460, conversations: 1500 },
  { day: "Sam", tokens: 1200000, images: 180, conversations: 600 },
  { day: "Dim", tokens: 800000, images: 120, conversations: 400 }
];

const chartConfig = {
  tokens: {
    label: "Tokens (M)",
    color: "var(--primary)"
  },
  conversations: {
    label: "Conversations",
    color: "var(--chart-2)"
  }
} satisfies ChartConfig;

const chartDataFormatted = consumptionData.map(d => ({
  day: d.day,
  tokens: Math.round(d.tokens / 100000),
  conversations: Math.round(d.conversations / 10)
}));

interface AiStatProps {
  icon: typeof Brain;
  label: string;
  value: string;
  subValue: string;
  color: string;
  delay: number;
}

function AiStat({ icon: Icon, label, value, subValue, color, delay }: AiStatProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="flex items-center gap-3 rounded-lg border p-3"
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ backgroundColor: `${color}15` }}>
        <Icon className="h-4 w-4" style={{ color }} />
      </div>
      <div>
        <p className="text-lg font-bold">{value}</p>
        <p className="text-[11px] text-muted-foreground">{label} • {subValue}</p>
      </div>
    </motion.div>
  );
}

export function AdminAiConsumption() {
  const totalTokens = consumptionData.reduce((s, d) => s + d.tokens, 0);
  const totalImages = consumptionData.reduce((s, d) => s + d.images, 0);
  const totalConversations = consumptionData.reduce((s, d) => s + d.conversations, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.55, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Brain className="h-4 w-4 text-muted-foreground" />
              Consommation IA globale
            </CardTitle>
            <div className="flex items-center gap-1 rounded-full bg-purple-500/10 px-2 py-1 text-xs font-medium text-purple-500">
              <TrendingUp className="h-3 w-3" />
              +18% cette semaine
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-2 mb-4">
            <AiStat
              icon={Coins}
              label="Tokens"
              value={`${(totalTokens / 1000000).toFixed(1)}M`}
              subValue="cette semaine"
              color="#8b5cf6"
              delay={0.3}
            />
            <AiStat
              icon={Image}
              label="Images"
              value={totalImages.toLocaleString("fr-FR")}
              subValue="générées"
              color="#ec4899"
              delay={0.35}
            />
            <AiStat
              icon={MessageSquare}
              label="Conversations"
              value={totalConversations.toLocaleString("fr-FR")}
              subValue="cette semaine"
              color="#10b981"
              delay={0.4}
            />
          </div>

          <ChartContainer className="h-[160px] w-full" config={chartConfig}>
            <BarChart data={chartDataFormatted} barGap={4}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted/30" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="tokens" fill="var(--color-tokens)" radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Bar dataKey="conversations" fill="var(--color-conversations)" radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
}
