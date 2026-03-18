"use client";

import { motion } from "motion/react";
import {
  Brain,
  KanbanSquare,
  Calendar,
  Mail,
  Image,
  FileText,
  GraduationCap,
  Zap,
  MessageSquare,
  ListTodo,
  BarChart3
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Bar,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart";

const moduleData = [
  { name: "Chat IA", sessions: 4720, icon: Brain, color: "#10b981" },
  { name: "Kanban", sessions: 3400, icon: KanbanSquare, color: "#3b82f6" },
  { name: "Email", sessions: 2850, icon: Mail, color: "#f59e0b" },
  { name: "Agenda", sessions: 2200, icon: Calendar, color: "#a855f7" },
  { name: "Images IA", sessions: 1840, icon: Image, color: "#ec4899" },
  { name: "Notes", sessions: 1520, icon: FileText, color: "#06b6d4" },
  { name: "Tâches", sessions: 1380, icon: ListTodo, color: "#14b8a6" },
  { name: "Academy", sessions: 1050, icon: GraduationCap, color: "#8b5cf6" },
  { name: "Chat", sessions: 980, icon: MessageSquare, color: "#6366f1" },
  { name: "Automation", sessions: 820, icon: Zap, color: "#f97316" }
];

const chartData = moduleData.map(m => ({
  module: m.name,
  sessions: m.sessions
}));

const chartConfig = {
  sessions: {
    label: "Sessions",
    color: "var(--primary)"
  }
} satisfies ChartConfig;

const maxSessions = moduleData[0].sessions;

export function AdminModuleUsageChart() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.7, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
                Top modules les plus utilisés
              </CardTitle>
              <CardDescription className="mt-1">
                Sessions cette semaine — tous les utilisateurs
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Visual bar list */}
          <div className="space-y-2.5">
            {moduleData.map((mod, index) => (
              <motion.div
                key={mod.name}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.04 * index }}
                className="flex items-center gap-3"
              >
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${mod.color}15` }}
                >
                  <mod.icon className="h-4 w-4" style={{ color: mod.color }} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{mod.name}</span>
                    <span className="text-xs text-muted-foreground font-mono">
                      {mod.sessions.toLocaleString("fr-FR")}
                    </span>
                  </div>
                  <div className="bg-muted mt-1.5 h-2 w-full overflow-hidden rounded-full">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: mod.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${(mod.sessions / maxSessions) * 100}%` }}
                      transition={{ duration: 0.8, delay: 0.2 + index * 0.05 }}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
