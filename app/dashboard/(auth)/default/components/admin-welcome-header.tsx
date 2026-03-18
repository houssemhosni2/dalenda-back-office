"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Shield,
  Activity,
  Users,
  Server,
  Clock
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const greetingByTime = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Bonjour";
  if (hour < 18) return "Bon après-midi";
  return "Bonsoir";
};

const liveStats = [
  { icon: Users, label: "342 en ligne", color: "text-emerald-500", bg: "bg-emerald-500/10" },
  { icon: Server, label: "Tous services OK", color: "text-blue-500", bg: "bg-blue-500/10" },
  { icon: Activity, label: "99.97% uptime", color: "text-purple-500", bg: "bg-purple-500/10" },
  { icon: Clock, label: "42ms latence", color: "text-amber-500", bg: "bg-amber-500/10" }
];

export function AdminWelcomeHeader() {
  const [currentDate, setCurrentDate] = useState("");
  const [currentTime, setCurrentTime] = useState("");

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      setCurrentDate(
        now.toLocaleDateString("fr-FR", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric"
        })
      );
      setCurrentTime(
        now.toLocaleTimeString("fr-FR", {
          hour: "2-digit",
          minute: "2-digit"
        })
      );
    };
    updateDateTime();
    const interval = setInterval(updateDateTime, 60000);
    return () => clearInterval(interval);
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
                className="flex items-center gap-3"
              >
                <h2 className="text-2xl font-bold tracking-tight lg:text-3xl">
                  {greetingByTime()}, Admin
                </h2>
                <Badge variant="outline" className="gap-1.5 border-primary/30 bg-primary/5">
                  <Shield className="h-3 w-3 text-primary" />
                  <span className="text-xs font-medium">Super Admin</span>
                </Badge>
              </motion.div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="capitalize">{currentDate}</span>
                <span>•</span>
                <span>{currentTime}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {liveStats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm backdrop-blur-sm ${stat.bg}`}
                >
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity, delay: index * 0.5 }}
                  >
                    <stat.icon className={`h-3.5 w-3.5 ${stat.color}`} />
                  </motion.div>
                  <span className="text-xs font-medium">{stat.label}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
