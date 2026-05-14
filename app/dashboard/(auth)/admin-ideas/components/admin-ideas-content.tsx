"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BarChart3,
  Lightbulb,
  List,
  Tag,
  Shield,
  Plus,
  Trash,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IdeasOverview } from "./ideas-overview";
import { IdeasTable } from "./ideas-table";
import { IdeaDetailAdmin } from "./idea-detail-admin";
import { CategoriesManager } from "./categories-manager";
import { IdeasAgenda } from "./ideas-agenda";
import { CreateIdeaDialog } from "./create-idea-dialog";
import { DeletedIdeasTab } from "./deleted-ideas-tab";
import { CalendarDays } from "lucide-react";

const tabs = [
  { id: "agenda", label: "Agenda", icon: CalendarDays },
  { id: "overview", label: "Vue d'ensemble", icon: BarChart3 },
  { id: "ideas", label: "Toutes les idées", icon: List },
  { id: "categories", label: "Catégories & Tags", icon: Tag },
  { id: "trash", label: "Corbeille", icon: Trash },
];

export function AdminIdeasContent() {
  const [activeTab, setActiveTab] = useState("agenda");
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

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
        <Button onClick={() => setCreateDialogOpen(true)} className="gap-1.5 self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Nouvelle idée
        </Button>
      </motion.div>

      <CreateIdeaDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreated={() => {
          // Force the listing tab to refresh next time the user lands on it.
          // The IdeasTable / overview hooks refetch on mount, so simply
          // navigating to that tab is enough — we just close the dialog here.
          setActiveTab("ideas");
        }}
      />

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
          {activeTab === "agenda" && <IdeasAgenda onViewIdea={handleViewIdea} />}
          {activeTab === "overview" && <IdeasOverview onViewIdea={handleViewIdea} />}
          {activeTab === "ideas" && <IdeasTable onViewIdea={handleViewIdea} />}
          {activeTab === "idea-detail" && selectedIdeaId && (
            <IdeaDetailAdmin ideaId={selectedIdeaId} onBack={handleBackToList} />
          )}
          {activeTab === "categories" && <CategoriesManager />}
          {activeTab === "trash" && <DeletedIdeasTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
