"use client";

import { motion } from "motion/react";
import { AdminWelcomeHeader } from "./admin-welcome-header";
import { AdminKpiCards } from "./admin-kpi-cards";
import { AdminUsersChart } from "./admin-users-chart";
import { AdminServiceHealth } from "./admin-service-health";
import { AdminApiMetrics, AdminUptimeCard, AdminStorageOverview } from "./admin-api-metrics";
import { AdminAiConsumption } from "./admin-ai-consumption";
import { AdminAutomationsCard } from "./admin-automations-card";
import { AdminActivityFeed } from "./admin-activity-feed";
import { AdminTopUsers } from "./admin-top-users";
import { AdminModuleUsageChart } from "./admin-module-usage-chart";
import { AdminActivityHeatmap } from "./admin-activity-heatmap";
import { AdminSystemAlerts } from "./admin-system-alerts";

function SectionHeader({ title, delay = 0 }: { title: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="flex items-center gap-3"
    >
      <div className="h-5 w-1 rounded-full bg-primary" />
      <h3 className="text-base font-semibold tracking-tight">{title}</h3>
    </motion.div>
  );
}

export function DashboardContent() {
  return (
    <div className="space-y-6 pb-8">
      {/* ── Welcome Header ─────────────────────────────────────────── */}
      <AdminWelcomeHeader />

      {/* ── Section 1: KPIs Globaux ────────────────────────────────── */}
      <section className="space-y-4">
        <SectionHeader title="KPIs Globaux" delay={0.1} />
        <AdminKpiCards />

        {/* Users chart - full width */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AdminUsersChart />
          <AdminAiConsumption />
        </div>
      </section>

      {/* ── Section 2: Monitoring Système ──────────────────────────── */}
      <section className="space-y-4">
        <SectionHeader title="Monitoring Système" delay={0.3} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Service health - takes 5 columns */}
          <div className="lg:col-span-5">
            <AdminServiceHealth />
          </div>
          {/* API metrics + Uptime + Storage - takes 7 columns */}
          <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <AdminApiMetrics />
            <AdminUptimeCard />
            <AdminStorageOverview />
          </div>
        </div>
        {/* Automations row */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AdminAutomationsCard />
          <AdminSystemAlerts />
        </div>
      </section>

      {/* ── Section 3: Activité ────────────────────────────────────── */}
      <section className="space-y-4">
        <SectionHeader title="Activité" delay={0.5} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Activity feed - takes 7 columns */}
          <div className="lg:col-span-7">
            <AdminActivityFeed />
          </div>
          {/* Top users - takes 5 columns */}
          <div className="lg:col-span-5">
            <AdminTopUsers />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AdminModuleUsageChart />
          <AdminActivityHeatmap />
        </div>
      </section>
    </div>
  );
}
