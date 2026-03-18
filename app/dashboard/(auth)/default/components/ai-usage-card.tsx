"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Brain, MessageSquare, Image, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const aiStats = [
  {
    icon: MessageSquare,
    label: "Conversations",
    value: 47,
    max: 100,
    color: "#3b82f6"
  },
  {
    icon: Image,
    label: "Images générées",
    value: 23,
    max: 50,
    color: "#a855f7"
  },
  {
    icon: Sparkles,
    label: "Tokens utilisés",
    value: 68420,
    max: 100000,
    color: "#10b981"
  }
];

function CircularGauge({
  value,
  max,
  color,
  size = 80
}: {
  value: number;
  max: number;
  color: string;
  size?: number;
}) {
  const [animatedPercent, setAnimatedPercent] = useState(0);
  const percent = Math.round((value / max) * 100);
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedPercent / 100) * circumference;

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedPercent(percent), 200);
    return () => clearTimeout(timer);
  }, [percent]);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/30"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-bold">{percent}%</span>
      </div>
    </div>
  );
}

export function AIUsageCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Utilisation IA</CardTitle>
          <Brain className="text-muted-foreground h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-4">
          {aiStats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + index * 0.15 }}
              className="flex items-center gap-4"
            >
              <CircularGauge
                value={stat.value}
                max={stat.max}
                color={stat.color}
                size={56}
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <stat.icon className="h-3.5 w-3.5" style={{ color: stat.color }} />
                  <span className="text-sm font-medium">{stat.label}</span>
                </div>
                <p className="text-muted-foreground text-xs">
                  {stat.value.toLocaleString()} / {stat.max.toLocaleString()}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
