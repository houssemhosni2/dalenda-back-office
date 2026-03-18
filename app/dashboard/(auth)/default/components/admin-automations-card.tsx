"use client";

import { motion } from "motion/react";
import {
  Zap,
  Play,
  AlertCircle,
  Pause,
  CheckCircle2,
  Clock,
  RotateCcw
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Automation {
  name: string;
  status: "active" | "error" | "paused";
  lastRun: string;
  executions: number;
  successRate: number;
}

const automations: Automation[] = [
  { name: "Backup quotidien BDD", status: "active", lastRun: "Il y a 2h", executions: 365, successRate: 99.7 },
  { name: "Envoi rapport hebdo", status: "active", lastRun: "Il y a 1j", executions: 52, successRate: 100 },
  { name: "Sync CRM contacts", status: "error", lastRun: "Il y a 4h", executions: 180, successRate: 94.2 },
  { name: "Nettoyage sessions", status: "active", lastRun: "Il y a 30min", executions: 720, successRate: 100 },
  { name: "Notification expiration abo", status: "active", lastRun: "Il y a 6h", executions: 89, successRate: 98.5 },
  { name: "Import données analytics", status: "paused", lastRun: "Il y a 3j", executions: 45, successRate: 96.0 },
  { name: "Purge logs anciens", status: "error", lastRun: "Il y a 12h", executions: 156, successRate: 92.8 },
  { name: "Génération sitemap", status: "active", lastRun: "Il y a 1h", executions: 210, successRate: 100 }
];

const statusConfig: Record<string, { icon: typeof Play; color: string; bg: string; label: string }> = {
  active: { icon: Play, color: "text-emerald-500", bg: "bg-emerald-500/10", label: "Actif" },
  error: { icon: AlertCircle, color: "text-red-500", bg: "bg-red-500/10", label: "Erreur" },
  paused: { icon: Pause, color: "text-amber-500", bg: "bg-amber-500/10", label: "Pause" }
};

export function AdminAutomationsCard() {
  const activeCount = automations.filter(a => a.status === "active").length;
  const errorCount = automations.filter(a => a.status === "error").length;
  const pausedCount = automations.filter(a => a.status === "paused").length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.55, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Zap className="h-4 w-4 text-muted-foreground" />
              Automatisations
            </CardTitle>
            <div className="flex gap-2">
              <Badge variant="outline" className="gap-1 bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[10px]">
                <Play className="h-2.5 w-2.5" /> {activeCount}
              </Badge>
              {errorCount > 0 && (
                <Badge variant="outline" className="gap-1 bg-red-500/10 text-red-500 border-red-500/20 text-[10px]">
                  <AlertCircle className="h-2.5 w-2.5" /> {errorCount}
                </Badge>
              )}
              {pausedCount > 0 && (
                <Badge variant="outline" className="gap-1 bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px]">
                  <Pause className="h-2.5 w-2.5" /> {pausedCount}
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {automations.map((auto, index) => {
            const config = statusConfig[auto.status];
            return (
              <motion.div
                key={auto.name}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.04 * index }}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-muted/50 ${auto.status === "error" ? "bg-red-500/5" : ""}`}
              >
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${config.bg}`}>
                  {auto.status === "error" ? (
                    <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>
                      <config.icon className={`h-3.5 w-3.5 ${config.color}`} />
                    </motion.div>
                  ) : (
                    <config.icon className={`h-3.5 w-3.5 ${config.color}`} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{auto.name}</p>
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                    <span className="flex items-center gap-0.5">
                      <Clock className="h-2.5 w-2.5" /> {auto.lastRun}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5">
                      <RotateCcw className="h-2.5 w-2.5" /> {auto.executions}x
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className={`text-xs font-medium ${auto.successRate >= 99 ? "text-emerald-500" : auto.successRate >= 95 ? "text-amber-500" : "text-red-500"}`}>
                    {auto.successRate}%
                  </div>
                  <p className="text-[9px] text-muted-foreground">succès</p>
                </div>
              </motion.div>
            );
          })}
        </CardContent>
      </Card>
    </motion.div>
  );
}
