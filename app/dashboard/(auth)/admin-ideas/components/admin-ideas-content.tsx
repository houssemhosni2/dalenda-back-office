"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BarChart3,
  Lightbulb,
  List,
  Tag,
  Shield,
  MessageSquare
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { IdeasOverview } from "./ideas-overview";
import { IdeasTable } from "./ideas-table";
import { IdeaDetailAdmin } from "./idea-detail-admin";
import { CategoriesManager } from "./categories-manager";
import { IdeasAgenda } from "./ideas-agenda";
import { CalendarDays } from "lucide-react";
import { allIdeas, type AdminIdea } from "./ideas-shared-data";

const tabs = [
  { id: "agenda", label: "Agenda", icon: CalendarDays },
  { id: "overview", label: "Vue d'ensemble", icon: BarChart3 },
  { id: "ideas", label: "Toutes les idées", icon: List, badge: "24" },
  { id: "categories", label: "Catégories & Tags", icon: Tag }
];

export function AdminIdeasContent() {
  const [activeTab, setActiveTab] = useState("agenda");
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);
  const [sharedIdeas, setSharedIdeas] = useState<AdminIdea[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("jaido-admin-ideas");
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as AdminIdea[];
          // Merge: keep user-created ideas + add any new ones from code that don't exist in localStorage
          const savedIds = new Set(parsed.map((i: AdminIdea) => i.id));
          const newFromCode = allIdeas.filter(i => !savedIds.has(i.id));
          if (newFromCode.length > 0) return [...parsed, ...newFromCode];
          return parsed;
        } catch { /* ignore */ }
      }
    }
    return allIdeas;
  });

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem("jaido-admin-ideas", JSON.stringify(sharedIdeas));
  }, [sharedIdeas]);

  const handleIdeasChange = useCallback((ideas: AdminIdea[]) => {
    setSharedIdeas(ideas);
  }, []);

  const handleViewIdea = (ideaId: string) => {
    setSelectedIdeaId(ideaId);
    setActiveTab("idea-detail");
  };

  const handleBackToList = () => {
    setSelectedIdeaId(null);
    setActiveTab("ideas");
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
            <Lightbulb className="h-5 w-5 text-amber-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Admin Boîte à Idées</h1>
            <p className="text-sm text-muted-foreground">
              Modérer, répondre et gérer les idées de la communauté
            </p>
          </div>
          <Badge variant="outline" className="ml-2 gap-1 border-amber-500/30 bg-amber-500/5">
            <Shield className="h-3 w-3 text-amber-500" />
            <span className="text-xs">Admin</span>
          </Badge>
        </div>
      </motion.div>

      {/* Tabs */}
      {activeTab !== "idea-detail" && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-1 overflow-x-auto rounded-xl border bg-muted/30 p-1"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {tab.badge && (
                <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted-foreground/20 text-muted-foreground"
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </motion.div>
      )}

      {/* Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === "agenda" && <IdeasAgenda onViewIdea={handleViewIdea} ideas={sharedIdeas} />}
          {activeTab === "overview" && <IdeasOverview onViewIdea={handleViewIdea} />}
          {activeTab === "ideas" && <IdeasTable onViewIdea={handleViewIdea} onIdeasChange={handleIdeasChange} />}
          {activeTab === "idea-detail" && selectedIdeaId && (
            <IdeaDetailAdmin ideaId={selectedIdeaId} onBack={handleBackToList} />
          )}
          {activeTab === "categories" && <CategoriesManager />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
