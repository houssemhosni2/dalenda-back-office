"use client";

import { motion } from "motion/react";
import {
  Brain,
  KanbanSquare,
  Calendar,
  Mail,
  FileText,
  Image,
  GraduationCap,
  Zap
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const modules = [
  { icon: Brain, name: "Chat IA", usage: 85, sessions: 47, color: "#10b981" },
  { icon: KanbanSquare, name: "Kanban", usage: 72, sessions: 34, color: "#3b82f6" },
  { icon: Mail, name: "Email", usage: 65, sessions: 28, color: "#f59e0b" },
  { icon: Calendar, name: "Agenda", usage: 58, sessions: 22, color: "#a855f7" },
  { icon: Image, name: "AI Images", usage: 45, sessions: 18, color: "#ec4899" },
  { icon: FileText, name: "Notes", usage: 40, sessions: 15, color: "#06b6d4" },
  { icon: GraduationCap, name: "Academy", usage: 30, sessions: 10, color: "#8b5cf6" },
  { icon: Zap, name: "Automation", usage: 25, sessions: 8, color: "#f97316" }
];

export function ModuleUsageCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-sm font-medium">Modules les plus utilisés</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {modules.map((mod, index) => (
          <motion.div
            key={mod.name}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 * index }}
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
                <span className="text-muted-foreground text-xs">{mod.sessions} sessions</span>
              </div>
              <div className="bg-muted mt-1.5 h-1.5 w-full overflow-hidden rounded-full">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: mod.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${mod.usage}%` }}
                  transition={{ duration: 0.8, delay: 0.2 + index * 0.05 }}
                />
              </div>
            </div>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}
