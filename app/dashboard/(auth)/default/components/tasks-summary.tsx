"use client";

import { motion } from "motion/react";
import { CheckCircle2, Circle, Clock, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

const kanbanStats = [
  { label: "À faire", count: 8, color: "bg-slate-500", icon: Circle },
  { label: "En cours", count: 5, color: "bg-blue-500", icon: Clock },
  { label: "Terminé", count: 12, color: "bg-emerald-500", icon: CheckCircle2 },
  { label: "Urgent", count: 2, color: "bg-red-500", icon: AlertCircle }
];

const todayTasks = [
  { title: "Finaliser maquette landing page", priority: "high", done: false },
  { title: "Review PR #142 - Auth module", priority: "medium", done: true },
  { title: "Réunion sprint planning", priority: "medium", done: true },
  { title: "Corriger bug sidebar mobile", priority: "high", done: false },
  { title: "Mettre à jour documentation API", priority: "low", done: false }
];

const completedCount = todayTasks.filter((t) => t.done).length;
const progressPercent = Math.round((completedCount / todayTasks.length) * 100);

const priorityColors: Record<string, string> = {
  high: "destructive",
  medium: "warning",
  low: "secondary"
};

export function TasksSummaryCard() {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Tâches du jour</CardTitle>
          <span className="text-muted-foreground text-xs">
            {completedCount}/{todayTasks.length} terminées
          </span>
        </div>
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="origin-left"
        >
          <Progress value={progressPercent} className="h-2" />
        </motion.div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-4 gap-2">
          {kanbanStats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.1 }}
              className="text-center"
            >
              <div
                className={`mx-auto mb-1 flex h-10 w-10 items-center justify-center rounded-xl ${stat.color}/10`}
              >
                <stat.icon className={`h-5 w-5 ${stat.color.replace("bg-", "text-")}`} />
              </div>
              <p className="text-lg font-bold">{stat.count}</p>
              <p className="text-muted-foreground text-[10px]">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="space-y-2">
          {todayTasks.map((task, index) => (
            <motion.div
              key={task.title}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + index * 0.05 }}
              className={`flex items-center gap-3 rounded-lg border p-2.5 transition-colors ${
                task.done ? "bg-muted/50 opacity-60" : "hover:bg-muted/30"
              }`}
            >
              {task.done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              ) : (
                <Circle className="text-muted-foreground h-4 w-4 shrink-0" />
              )}
              <span
                className={`flex-1 text-sm ${
                  task.done ? "text-muted-foreground line-through" : ""
                }`}
              >
                {task.title}
              </span>
              <Badge
                variant={priorityColors[task.priority] as any}
                className="text-[10px]"
              >
                {task.priority === "high"
                  ? "Urgent"
                  : task.priority === "medium"
                    ? "Moyen"
                    : "Bas"}
              </Badge>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
