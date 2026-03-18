"use client";

import { motion } from "motion/react";
import {
  Server,
  Brain,
  HardDrive,
  Mail,
  Wifi,
  Database,
  Globe,
  Shield
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ServiceStatus = "operational" | "degraded" | "down";

interface Service {
  name: string;
  icon: typeof Server;
  status: ServiceStatus;
  latency?: string;
  uptime: string;
}

const services: Service[] = [
  { name: "API Principale", icon: Server, status: "operational", latency: "42ms", uptime: "99.97%" },
  { name: "Service IA", icon: Brain, status: "operational", latency: "180ms", uptime: "99.92%" },
  { name: "Stockage", icon: HardDrive, status: "operational", latency: "15ms", uptime: "99.99%" },
  { name: "Email / SMTP", icon: Mail, status: "degraded", latency: "520ms", uptime: "98.5%" },
  { name: "WebSocket", icon: Wifi, status: "operational", latency: "8ms", uptime: "99.95%" },
  { name: "Base de données", icon: Database, status: "operational", latency: "5ms", uptime: "99.99%" },
  { name: "CDN", icon: Globe, status: "operational", latency: "22ms", uptime: "99.98%" },
  { name: "Auth / SSO", icon: Shield, status: "operational", latency: "35ms", uptime: "99.96%" }
];

const statusConfig: Record<ServiceStatus, { color: string; bg: string; label: string; pulse: boolean }> = {
  operational: { color: "bg-emerald-500", bg: "bg-emerald-500/10", label: "Opérationnel", pulse: false },
  degraded: { color: "bg-amber-500", bg: "bg-amber-500/10", label: "Dégradé", pulse: true },
  down: { color: "bg-red-500", bg: "bg-red-500/10", label: "Hors service", pulse: true }
};

function ServiceRow({ service, index }: { service: Service; index: number }) {
  const config = statusConfig[service.status];

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.05 * index }}
      className={`flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors hover:bg-muted/50 ${service.status !== "operational" ? config.bg : ""}`}
    >
      <div className="flex items-center gap-3">
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${config.bg}`}>
          <service.icon className="h-4 w-4" style={{ color: config.color === "bg-emerald-500" ? "#10b981" : config.color === "bg-amber-500" ? "#f59e0b" : "#ef4444" }} />
        </div>
        <div>
          <p className="text-sm font-medium">{service.name}</p>
          <p className="text-[11px] text-muted-foreground">
            Uptime: {service.uptime}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {service.latency && (
          <span className="text-xs text-muted-foreground font-mono">
            {service.latency}
          </span>
        )}
        <div className="flex items-center gap-1.5">
          <div className="relative">
            <div className={`h-2.5 w-2.5 rounded-full ${config.color}`} />
            {config.pulse && (
              <div className={`absolute inset-0 h-2.5 w-2.5 rounded-full ${config.color} animate-ping opacity-75`} />
            )}
          </div>
          <span className="text-xs font-medium hidden sm:inline">{config.label}</span>
        </div>
      </div>
    </motion.div>
  );
}

export function AdminServiceHealth() {
  const operationalCount = services.filter(s => s.status === "operational").length;
  const totalCount = services.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Server className="h-4 w-4 text-muted-foreground" />
              Santé des services
            </CardTitle>
            <div className={`rounded-full px-2.5 py-1 text-xs font-medium ${operationalCount === totalCount ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"}`}>
              {operationalCount}/{totalCount} opérationnels
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-1">
          {services.map((service, index) => (
            <ServiceRow key={service.name} service={service} index={index} />
          ))}
        </CardContent>
      </Card>
    </motion.div>
  );
}
