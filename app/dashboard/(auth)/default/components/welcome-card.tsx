"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  CheckCircle2,
  Calendar,
  Mail,
  Brain,
  Sparkles
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const greetingByTime = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Bonjour";
  if (hour < 18) return "Bon après-midi";
  return "Bonsoir";
};

const summaryItems = [
  { icon: CheckCircle2, label: "5 tâches à faire", color: "text-blue-500" },
  { icon: Calendar, label: "2 événements", color: "text-purple-500" },
  { icon: Mail, label: "8 emails non lus", color: "text-amber-500" },
  { icon: Brain, label: "12 conversations IA", color: "text-emerald-500" }
];

export function WelcomeCard() {
  const [currentDate, setCurrentDate] = useState("");

  useEffect(() => {
    setCurrentDate(
      new Date().toLocaleDateString("fr-FR", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
      })
    );
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="overflow-hidden border-none bg-gradient-to-br from-primary/10 via-primary/5 to-transparent">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="flex items-center gap-2"
              >
                <h2 className="text-2xl font-bold tracking-tight lg:text-3xl">
                  {greetingByTime()} !
                </h2>
                <motion.div
                  animate={{ rotate: [0, 14, -8, 14, -4, 10, 0] }}
                  transition={{ duration: 1.5, delay: 0.5 }}
                >
                  <Sparkles className="h-6 w-6 text-amber-400" />
                </motion.div>
              </motion.div>
              <p className="text-muted-foreground text-sm capitalize">
                {currentDate}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              {summaryItems.map((item, index) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className="bg-background/80 flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm backdrop-blur-sm"
                >
                  <item.icon className={`h-4 w-4 ${item.color}`} />
                  <span className="text-muted-foreground">{item.label}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
