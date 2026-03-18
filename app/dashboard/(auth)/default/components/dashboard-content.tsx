"use client";

import { DashboardBackgroundProvider } from "./dashboard-background";
import { WelcomeCard } from "./welcome-card";
import { QuickActionsBar } from "./quick-actions";
import { DashboardGrid } from "./dashboard-grid";

export function DashboardContent() {
  return (
    <DashboardBackgroundProvider>
      <div className="space-y-4">
        {/* Welcome - always visible */}
        <WelcomeCard />

        {/* Quick Actions Bar - always visible, easy access */}
        <QuickActionsBar />

        {/* Customizable widget grid */}
        <DashboardGrid />
      </div>
    </DashboardBackgroundProvider>
  );
}
