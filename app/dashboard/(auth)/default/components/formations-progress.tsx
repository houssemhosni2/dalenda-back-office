"use client";

import { motion } from "motion/react";
import { GraduationCap, Play, Award, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const formations = [
  {
    title: "React Avancé - Hooks & Patterns",
    progress: 75,
    totalLessons: 24,
    completedLessons: 18,
    duration: "2h restantes",
    category: "Développement",
    image: "🚀"
  },
  {
    title: "UI/UX Design - Principes fondamentaux",
    progress: 45,
    totalLessons: 16,
    completedLessons: 7,
    duration: "5h restantes",
    category: "Design",
    image: "🎨"
  },
  {
    title: "Intelligence Artificielle - Les bases",
    progress: 20,
    totalLessons: 20,
    completedLessons: 4,
    duration: "8h restantes",
    category: "IA",
    image: "🤖"
  }
];

const stats = [
  { icon: GraduationCap, label: "En cours", value: "3" },
  { icon: Award, label: "Certificats", value: "5" },
  { icon: Clock, label: "Heures", value: "42h" }
];

export function FormationsProgressCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Mes formations</CardTitle>
          <GraduationCap className="text-muted-foreground h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.1 }}
              className="bg-muted/50 rounded-lg p-2.5 text-center"
            >
              <stat.icon className="text-primary mx-auto mb-1 h-4 w-4" />
              <p className="text-lg font-bold">{stat.value}</p>
              <p className="text-muted-foreground text-[10px]">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="space-y-3">
          {formations.map((formation, index) => (
            <motion.div
              key={formation.title}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + index * 0.1 }}
              className="group flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/30"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-lg">
                {formation.image}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium leading-tight">
                    {formation.title}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Play className="h-3 w-3" />
                  </Button>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <Progress value={formation.progress} className="h-1.5 flex-1" />
                  <span className="text-muted-foreground shrink-0 text-[11px]">
                    {formation.progress}%
                  </span>
                </div>
                <div className="text-muted-foreground mt-1 flex items-center justify-between text-[10px]">
                  <span>
                    {formation.completedLessons}/{formation.totalLessons} leçons
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-2.5 w-2.5" />
                    {formation.duration}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
