"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Gauge,
  Clock,
  ArrowUp,
  HardDrive,
  FileImage,
  FileText,
  FileVideo,
  File
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis
} from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart";

// API Response Time data (last 24h, per hour)
const responseTimeData = [
  { hour: "00h", temps: 38 }, { hour: "02h", temps: 35 },
  { hour: "04h", temps: 32 }, { hour: "06h", temps: 34 },
  { hour: "08h", temps: 45 }, { hour: "10h", temps: 52 },
  { hour: "12h", temps: 48 }, { hour: "14h", temps: 55 },
  { hour: "16h", temps: 50 }, { hour: "18h", temps: 47 },
  { hour: "20h", temps: 42 }, { hour: "22h", temps: 39 }
];

const chartConfig = {
  temps: {
    label: "Temps de réponse",
    color: "var(--primary)"
  }
} satisfies ChartConfig;

// Uptime data
const uptimeMonths = [
  { month: "Oct", uptime: 99.95 },
  { month: "Nov", uptime: 99.98 },
  { month: "Déc", uptime: 99.92 },
  { month: "Jan", uptime: 99.97 },
  { month: "Fév", uptime: 100 },
  { month: "Mar", uptime: 99.97 }
];

// Storage breakdown
const storageItems = [
  { icon: FileImage, label: "Images IA", size: "128 GB", percent: 32, color: "#3b82f6" },
  { icon: FileVideo, label: "Vidéos", size: "96 GB", percent: 24, color: "#a855f7" },
  { icon: FileText, label: "Documents", size: "64 GB", percent: 16, color: "#10b981" },
  { icon: File, label: "Sauvegardes", size: "48 GB", percent: 12, color: "#f59e0b" },
  { icon: File, label: "Autres", size: "64 GB", percent: 16, color: "#6b7280" }
];

const totalUsed = 400;
const totalCapacity = 1000;

function AnimatedValue({ target, suffix = "ms" }: { target: number; suffix?: string }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const duration = 1200;
    const steps = 40;
    const inc = target / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += inc;
      if (current >= target) {
        setValue(target);
        clearInterval(timer);
      } else {
        setValue(Math.round(current));
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [target]);
  return <span>{value}{suffix}</span>;
}

export function AdminApiMetrics() {
  const avgResponseTime = Math.round(responseTimeData.reduce((s, d) => s + d.temps, 0) / responseTimeData.length);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Gauge className="h-4 w-4 text-muted-foreground" />
            Temps de réponse API
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-primary">
              <AnimatedValue target={avgResponseTime} />
            </span>
            <span className="text-xs text-muted-foreground">moyenne 24h</span>
          </div>
          <ChartContainer className="h-[120px] w-full" config={chartConfig}>
            <LineChart data={responseTimeData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
              <XAxis dataKey="hour" tickLine={false} axisLine={false} fontSize={10} className="text-muted-foreground" />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                dataKey="temps"
                type="monotone"
                stroke="var(--color-temps)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2 }}
              />
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function AdminUptimeCard() {
  const currentUptime = uptimeMonths[uptimeMonths.length - 1].uptime;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.45, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <ArrowUp className="h-4 w-4 text-muted-foreground" />
            Uptime plateforme
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-500">{currentUptime}%</span>
            <span className="text-xs text-muted-foreground">ce mois</span>
          </div>

          <div className="space-y-2">
            {uptimeMonths.map((item, index) => (
              <motion.div
                key={item.month}
                initial={{ opacity: 0, scaleX: 0 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ delay: 0.3 + index * 0.06, duration: 0.4 }}
                style={{ transformOrigin: "left" }}
                className="flex items-center gap-3"
              >
                <span className="w-8 text-xs text-muted-foreground">{item.month}</span>
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: item.uptime >= 99.95 ? "#10b981" : item.uptime >= 99.9 ? "#f59e0b" : "#ef4444"
                    }}
                    initial={{ width: 0 }}
                    animate={{ width: `${(item.uptime / 100) * 100}%` }}
                    transition={{ duration: 0.8, delay: 0.4 + index * 0.06 }}
                  />
                </div>
                <span className="text-xs font-mono font-medium w-14 text-right">{item.uptime}%</span>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function AdminStorageOverview() {
  const usedPercent = Math.round((totalUsed / totalCapacity) * 100);
  const [animatedPercent, setAnimatedPercent] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedPercent(usedPercent), 300);
    return () => clearTimeout(timer);
  }, [usedPercent]);

  const size = 130;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedPercent / 100) * circumference;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <HardDrive className="h-4 w-4 text-muted-foreground" />
            Stockage global
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-4">
            <div className="relative" style={{ width: size, height: size }}>
              <svg width={size} height={size} className="-rotate-90">
                <circle
                  cx={size / 2} cy={size / 2} r={radius}
                  fill="none" stroke="currentColor" strokeWidth={strokeWidth}
                  className="text-muted/30"
                />
                <motion.circle
                  cx={size / 2} cy={size / 2} r={radius}
                  fill="none"
                  stroke={usedPercent > 80 ? "#ef4444" : usedPercent > 60 ? "#f59e0b" : "#10b981"}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 1.2, ease: "easeOut" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold">{totalUsed} GB</span>
                <span className="text-muted-foreground text-[10px]">sur {totalCapacity} GB</span>
              </div>
            </div>

            <div className="w-full space-y-2">
              {storageItems.map((item, index) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + index * 0.08 }}
                  className="flex items-center gap-3"
                >
                  <item.icon className="h-3.5 w-3.5 shrink-0" style={{ color: item.color }} />
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs">
                      <span>{item.label}</span>
                      <span className="text-muted-foreground font-mono">{item.size}</span>
                    </div>
                    <div className="bg-muted mt-1 h-1.5 w-full overflow-hidden rounded-full">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: item.color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${item.percent}%` }}
                        transition={{ duration: 0.8, delay: 0.6 + index * 0.08 }}
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
