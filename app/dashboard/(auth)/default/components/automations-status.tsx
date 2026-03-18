"use client";

import { motion } from "motion/react";
import { Zap, CheckCircle2, AlertTriangle, Clock, Play } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const automations = [
  {
    name: "Rapport hebdo par email",
    status: "active",
    lastRun: "Il y a 2h",
    nextRun: "Lundi 09:00",
    runs: 24,
    icon: "📧"
  },
  {
    name: "Backup fichiers quotidien",
    status: "active",
    lastRun: "Il y a 6h",
    nextRun: "Demain 02:00",
    runs: 89,
    icon: "💾"
  },
  {
    name: "Notification nouveau membre",
    status: "error",
    lastRun: "Hier",
    nextRun: "En pause",
    runs: 12,
    icon: "🔔"
  },
  {
    name: "Sync données CRM",
    status: "paused",
    lastRun: "Il y a 3j",
    nextRun: "—",
    runs: 45,
    icon: "🔄"
  }
];

const statusConfig: Record<string, { label: string; variant: string; icon: any }> = {
  active: { label: "Actif", variant: "success", icon: CheckCircle2 },
  error: { label: "Erreur", variant: "destructive", icon: AlertTriangle },
  paused: { label: "En pause", variant: "secondary", icon: Clock }
};

export function AutomationsStatusCard() {
  const activeCount = automations.filter((a) => a.status === "active").length;

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-medium">Automatisations</CardTitle>
            <Badge variant="success" className="text-[10px]">
              {activeCount} actives
            </Badge>
          </div>
          <Zap className="text-muted-foreground h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {automations.map((auto, index) => {
          const config = statusConfig[auto.status];
          const StatusIcon = config.icon;

          return (
            <motion.div
              key={auto.name}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + index * 0.08 }}
              className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/30"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-lg">
                {auto.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium">{auto.name}</p>
                  <Badge variant={config.variant as any} className="shrink-0 text-[10px]">
                    <StatusIcon className="mr-1 h-3 w-3" />
                    {config.label}
                  </Badge>
                </div>
                <div className="text-muted-foreground mt-1 flex items-center gap-3 text-[10px]">
                  <span>Dernier : {auto.lastRun}</span>
                  <span>·</span>
                  <span>Prochain : {auto.nextRun}</span>
                  <span>·</span>
                  <span>{auto.runs} exécutions</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </CardContent>
    </Card>
  );
}
