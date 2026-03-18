"use client";

import { motion, AnimatePresence } from "motion/react";
import {
  AlertTriangle,
  XCircle,
  Clock,
  HardDrive,
  Shield,
  CheckCircle2,
  Info,
  Bell,
  ChevronRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type AlertSeverity = "critical" | "warning" | "info" | "resolved";

interface SystemAlert {
  id: number;
  title: string;
  description: string;
  severity: AlertSeverity;
  time: string;
  icon: typeof AlertTriangle;
}

const alerts: SystemAlert[] = [
  {
    id: 1,
    title: "Latence SMTP élevée",
    description: "Le service email affiche une latence de 520ms (seuil: 200ms). Vérifier le provider.",
    severity: "warning",
    time: "Il y a 12 min",
    icon: Clock
  },
  {
    id: 2,
    title: "Stockage workspace #1847 à 92%",
    description: "Le workspace 'MediaCorp' approche sa limite de stockage (4.6/5 GB utilisés).",
    severity: "warning",
    time: "Il y a 30 min",
    icon: HardDrive
  },
  {
    id: 3,
    title: "3 tâches cron en retard",
    description: "Les tâches de nettoyage sessions, purge logs et sync analytics n'ont pas été exécutées.",
    severity: "critical",
    time: "Il y a 45 min",
    icon: XCircle
  },
  {
    id: 4,
    title: "Tentatives de connexion suspectes",
    description: "15 tentatives échouées depuis la même IP (102.x.x.x) en 5 minutes.",
    severity: "critical",
    time: "Il y a 1h",
    icon: Shield
  },
  {
    id: 5,
    title: "Pic d'utilisation IA détecté",
    description: "La consommation de tokens IA a augmenté de 45% par rapport à la moyenne. Surveiller les quotas.",
    severity: "info",
    time: "Il y a 1h30",
    icon: Info
  },
  {
    id: 6,
    title: "Certificat SSL renouvelé",
    description: "Le certificat SSL du domaine principal a été renouvelé avec succès. Expire le 18/09/2026.",
    severity: "resolved",
    time: "Il y a 2h",
    icon: CheckCircle2
  }
];

const severityConfig: Record<AlertSeverity, { color: string; bg: string; border: string; badge: string }> = {
  critical: {
    color: "text-red-500",
    bg: "bg-red-500/5",
    border: "border-l-red-500",
    badge: "bg-red-500/10 text-red-500 border-red-500/20"
  },
  warning: {
    color: "text-amber-500",
    bg: "bg-amber-500/5",
    border: "border-l-amber-500",
    badge: "bg-amber-500/10 text-amber-500 border-amber-500/20"
  },
  info: {
    color: "text-blue-500",
    bg: "bg-blue-500/5",
    border: "border-l-blue-500",
    badge: "bg-blue-500/10 text-blue-500 border-blue-500/20"
  },
  resolved: {
    color: "text-emerald-500",
    bg: "bg-emerald-500/5",
    border: "border-l-emerald-500",
    badge: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
  }
};

const severityLabels: Record<AlertSeverity, string> = {
  critical: "Critique",
  warning: "Attention",
  info: "Info",
  resolved: "Résolu"
};

export function AdminSystemAlerts() {
  const criticalCount = alerts.filter(a => a.severity === "critical").length;
  const warningCount = alerts.filter(a => a.severity === "warning").length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.75, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Bell className="h-4 w-4 text-muted-foreground" />
              Alertes système
            </CardTitle>
            <div className="flex items-center gap-2">
              {criticalCount > 0 && (
                <Badge variant="outline" className="gap-1 bg-red-500/10 text-red-500 border-red-500/20">
                  <XCircle className="h-3 w-3" />
                  {criticalCount} critique{criticalCount > 1 ? "s" : ""}
                </Badge>
              )}
              {warningCount > 0 && (
                <Badge variant="outline" className="gap-1 bg-amber-500/10 text-amber-500 border-amber-500/20">
                  <AlertTriangle className="h-3 w-3" />
                  {warningCount} attention
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <AnimatePresence>
            {alerts.map((alert, index) => {
              const config = severityConfig[alert.severity];
              return (
                <motion.div
                  key={alert.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * index }}
                  className={`group relative rounded-lg border-l-3 p-3 transition-colors hover:bg-muted/30 ${config.bg} ${config.border}`}
                  style={{ borderLeftWidth: "3px" }}
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 shrink-0 ${config.color}`}>
                      {alert.severity === "critical" && (
                        <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>
                          <alert.icon className="h-4 w-4" />
                        </motion.div>
                      )}
                      {alert.severity !== "critical" && <alert.icon className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{alert.title}</p>
                        <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${config.badge}`}>
                          {severityLabels[alert.severity]}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                        {alert.description}
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground">{alert.time}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  );
}
