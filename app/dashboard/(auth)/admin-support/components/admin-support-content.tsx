"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BarChart3,
  Ticket,
  BookOpen,
  HelpCircle,
  Clock,
  LifeBuoy,
  Shield,
  Video,
  Headphones
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SupportOverview } from "./support-overview";
import { TicketsManager } from "./tickets-manager";
import { TicketDetail } from "./ticket-detail";
import { SlaMonitoring } from "./sla-monitoring";
import { KnowledgeBaseManager } from "./knowledge-base-manager";
import { FaqManager } from "./faq-manager";
import { ReunionsContent } from "../../reunions/components/reunions-content";
import { ReunionsAgentContent } from "../../reunions/components/reunions-agent-content";

const tabs = [
  { id: "overview", label: "Vue d'ensemble", icon: BarChart3 },
  { id: "tickets", label: "Tickets", icon: Ticket, badge: "12" },
  { id: "sla", label: "SLA", icon: Clock },
  { id: "knowledge", label: "Base de connaissances", icon: BookOpen },
  { id: "faq", label: "FAQ", icon: HelpCircle },
  { id: "reunions-client", label: "Réunions Client", icon: Video },
  { id: "reunions-agent", label: "Réunions Support", icon: Headphones }
];

export function AdminSupportContent() {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const handleViewTicket = (ticketId: string) => {
    setSelectedTicketId(ticketId);
    setActiveTab("ticket-detail");
  };

  const handleBackToTickets = () => {
    setSelectedTicketId(null);
    setActiveTab("tickets");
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
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <LifeBuoy className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Admin Support</h1>
            <p className="text-sm text-muted-foreground">
              Gestion des tickets, FAQ et suivi de la qualité du support
            </p>
          </div>
          <Badge variant="outline" className="ml-2 gap-1 border-primary/30 bg-primary/5">
            <Shield className="h-3 w-3 text-primary" />
            <span className="text-xs">Admin</span>
          </Badge>
        </div>
      </motion.div>

      {/* Tabs */}
      {activeTab !== "ticket-detail" && (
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
              {activeTab === tab.id && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 rounded-lg bg-background shadow-sm -z-10"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                />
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
          {activeTab === "overview" && <SupportOverview onViewTicket={handleViewTicket} />}
          {activeTab === "tickets" && <TicketsManager onViewTicket={handleViewTicket} />}
          {activeTab === "ticket-detail" && selectedTicketId && (
            <TicketDetail ticketId={selectedTicketId} onBack={handleBackToTickets} />
          )}
          {activeTab === "sla" && <SlaMonitoring />}
          {activeTab === "knowledge" && <KnowledgeBaseManager />}
          {activeTab === "faq" && <FaqManager />}
          {activeTab === "reunions-client" && <ReunionsContent />}
          {activeTab === "reunions-agent" && <ReunionsAgentContent />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
