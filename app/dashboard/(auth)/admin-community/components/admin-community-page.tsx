"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BarChart3Icon,
  ShieldAlertIcon,
  UsersIcon,
  MessageSquareHeartIcon,
  FlagIcon,
  BanIcon,
  TrendingUpIcon,
  SettingsIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CommunityStatsOverview } from "./community-stats-overview";
import { PostModeration } from "./post-moderation";
import { CommunityManagement } from "./community-management";
import { UserManagement } from "./user-management";
import { ReportsQueue } from "./reports-queue";
import { BannedWordsManager } from "./banned-words-manager";
import { TrendingManager } from "./trending-manager";

const tabs = [
  { id: "overview", label: "Vue d'ensemble", icon: BarChart3Icon, badge: null },
  { id: "moderation", label: "Modération", icon: ShieldAlertIcon, badge: "8" },
  { id: "communities", label: "Communautés", icon: MessageSquareHeartIcon, badge: null },
  { id: "users", label: "Utilisateurs", icon: UsersIcon, badge: null },
  { id: "reports", label: "Signalements", icon: FlagIcon, badge: "5" },
  { id: "banned-words", label: "Filtres", icon: BanIcon, badge: null },
  { id: "trending", label: "Tendances", icon: TrendingUpIcon, badge: null },
] as const;

type TabId = (typeof tabs)[number]["id"];

export function AdminCommunityPage() {
  const [activeTab, setActiveTab] = useState<TabId>("overview");

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col gap-1"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-lg shadow-rose-500/20">
            <MessageSquareHeartIcon className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">Admin Communauté</h1>
              <Badge variant="outline" className="gap-1 border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-400">
                <SettingsIcon className="h-3 w-3" />
                Admin
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Modération des posts, gestion des communautés et suivi de l&apos;activité sociale
            </p>
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="flex items-center gap-1 overflow-x-auto rounded-xl border bg-muted/30 p-1"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50"
              }`}
            >
              <tab.icon className={`h-4 w-4 ${isActive ? "text-rose-500" : ""}`} />
              <span className="hidden sm:inline">{tab.label}</span>
              {tab.badge && (
                <Badge
                  variant={isActive ? "default" : "secondary"}
                  className={`h-5 min-w-5 justify-center px-1.5 text-[10px] ${
                    isActive ? "bg-rose-500 text-white" : ""
                  }`}
                >
                  {tab.badge}
                </Badge>
              )}
              {isActive && (
                <motion.div
                  layoutId="community-tab-indicator"
                  className="absolute inset-0 rounded-lg bg-background shadow-sm -z-10"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
            </button>
          );
        })}
      </motion.div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25 }}
        >
          {activeTab === "overview" && <CommunityStatsOverview />}
          {activeTab === "moderation" && <PostModeration />}
          {activeTab === "communities" && <CommunityManagement />}
          {activeTab === "users" && <UserManagement />}
          {activeTab === "reports" && <ReportsQueue />}
          {activeTab === "banned-words" && <BannedWordsManager />}
          {activeTab === "trending" && <TrendingManager />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
