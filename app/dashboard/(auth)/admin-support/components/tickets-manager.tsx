"use client";

import { useState, useMemo } from "react";
import { motion } from "motion/react";
import {
  Search,
  Filter,
  ArrowUpDown,
  ArrowUpRight,
  MoreHorizontal,
  UserPlus,
  CheckCircle2,
  XCircle,
  Clock,
  Ticket,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Data ────────────────────────────────────────────────────────────────────

export interface TicketData {
  id: string;
  subject: string;
  user: string;
  userEmail: string;
  initials: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  priority: "low" | "medium" | "high" | "critical";
  category: string;
  assignee: string | null;
  createdAt: string;
  lastReply: string;
  messages: number;
}

export const allTickets: TicketData[] = [
  { id: "TK-1056", subject: "Impossible de se connecter depuis Chrome", user: "Ahmed B.", userEmail: "ahmed@example.com", initials: "AB", status: "open", priority: "critical", category: "Bug", assignee: null, createdAt: "18 Mar 2026, 16:45", lastReply: "Il y a 10 min", messages: 1 },
  { id: "TK-1055", subject: "Erreur paiement Stripe - Carte refusée", user: "Lina F.", userEmail: "lina@example.com", initials: "LF", status: "open", priority: "high", category: "Facturation", assignee: "Sara M.", createdAt: "18 Mar 2026, 16:20", lastReply: "Il y a 25 min", messages: 3 },
  { id: "TK-1054", subject: "Export CSV échoue avec erreur 500", user: "Karim D.", userEmail: "karim@example.com", initials: "KD", status: "in_progress", priority: "medium", category: "Bug", assignee: "Omar T.", createdAt: "18 Mar 2026, 15:40", lastReply: "Il y a 1h", messages: 4 },
  { id: "TK-1053", subject: "Question sur le plan Premium vs Entreprise", user: "Nadia R.", userEmail: "nadia@example.com", initials: "NR", status: "in_progress", priority: "low", category: "Facturation", assignee: "Sara M.", createdAt: "18 Mar 2026, 14:50", lastReply: "Il y a 2h", messages: 2 },
  { id: "TK-1052", subject: "Intégration Slack déconnectée", user: "Youssef K.", userEmail: "youssef@example.com", initials: "YK", status: "open", priority: "high", category: "Intégrations", assignee: null, createdAt: "18 Mar 2026, 13:30", lastReply: "Il y a 3h", messages: 1 },
  { id: "TK-1051", subject: "AI Chat ne répond plus depuis hier", user: "Imane A.", userEmail: "imane@example.com", initials: "IA", status: "open", priority: "critical", category: "AI Chat", assignee: "Fatima Z.", createdAt: "18 Mar 2026, 11:00", lastReply: "Il y a 5h", messages: 5 },
  { id: "TK-1050", subject: "Automatisation cron ne s'exécute pas", user: "Rachid M.", userEmail: "rachid@example.com", initials: "RM", status: "in_progress", priority: "high", category: "Automatisation", assignee: "Mehdi S.", createdAt: "17 Mar 2026, 18:20", lastReply: "Il y a 8h", messages: 6 },
  { id: "TK-1049", subject: "Changement d'email sur le compte", user: "Hana M.", userEmail: "hana@example.com", initials: "HM", status: "resolved", priority: "low", category: "Général", assignee: "Sara M.", createdAt: "17 Mar 2026, 14:15", lastReply: "Il y a 12h", messages: 3 },
  { id: "TK-1048", subject: "Problème de permissions workspace", user: "Tariq N.", userEmail: "tariq@example.com", initials: "TN", status: "resolved", priority: "medium", category: "Bug", assignee: "Omar T.", createdAt: "17 Mar 2026, 10:00", lastReply: "Il y a 1j", messages: 4 },
  { id: "TK-1047", subject: "Demande de remboursement", user: "Leila B.", userEmail: "leila@example.com", initials: "LB", status: "closed", priority: "medium", category: "Facturation", assignee: "Sara M.", createdAt: "16 Mar 2026, 16:30", lastReply: "Il y a 2j", messages: 5 },
  { id: "TK-1046", subject: "Notifications email non reçues", user: "Amine H.", userEmail: "amine@example.com", initials: "AH", status: "resolved", priority: "medium", category: "Bug", assignee: "Fatima Z.", createdAt: "16 Mar 2026, 09:45", lastReply: "Il y a 2j", messages: 3 },
  { id: "TK-1045", subject: "Demande de fonctionnalité: dark mode calendar", user: "Omar T.", userEmail: "omar.t@example.com", initials: "OT", status: "closed", priority: "low", category: "Fonctionnalité", assignee: "Mehdi S.", createdAt: "15 Mar 2026, 14:00", lastReply: "Il y a 3j", messages: 2 }
];

const agents = ["Sara M.", "Omar T.", "Fatima Z.", "Mehdi S."];

const statusConfig: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  open: { label: "Ouvert", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/30", dot: "bg-blue-500" },
  in_progress: { label: "En cours", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500" },
  resolved: { label: "Résolu", color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/30", dot: "bg-emerald-500" },
  closed: { label: "Fermé", color: "text-gray-600", bg: "bg-gray-50 dark:bg-gray-900/30", dot: "bg-gray-500" }
};

const priorityConfig: Record<string, { label: string; color: string }> = {
  low: { label: "Basse", color: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400" },
  medium: { label: "Moyenne", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  high: { label: "Haute", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  critical: { label: "Critique", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" }
};

// ─── Component ───────────────────────────────────────────────────────────────

export function TicketsManager({ onViewTicket }: { onViewTicket: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [tickets, setTickets] = useState(allTickets);

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (search && !t.subject.toLowerCase().includes(search.toLowerCase()) && !t.id.toLowerCase().includes(search.toLowerCase()) && !t.user.toLowerCase().includes(search.toLowerCase())) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
      return true;
    });
  }, [tickets, search, statusFilter, priorityFilter, categoryFilter]);

  const handleAssign = (ticketId: string, agent: string) => {
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, assignee: agent, status: t.status === "open" ? "in_progress" as const : t.status } : t));
    toast.success(`Ticket ${ticketId} assigné à ${agent}`);
  };

  const handleStatusChange = (ticketId: string, newStatus: TicketData["status"]) => {
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status: newStatus } : t));
    toast.success(`Statut du ticket ${ticketId} mis à jour`);
  };

  const categories = [...new Set(allTickets.map(t => t.category))];

  const statusCounts = {
    all: tickets.length,
    open: tickets.filter(t => t.status === "open").length,
    in_progress: tickets.filter(t => t.status === "in_progress").length,
    resolved: tickets.filter(t => t.status === "resolved").length,
    closed: tickets.filter(t => t.status === "closed").length
  };

  return (
    <div className="space-y-4">
      {/* Status summary pills */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap gap-2"
      >
        {(["all", "open", "in_progress", "resolved", "closed"] as const).map((status) => {
          const config = status === "all" ? { label: "Tous", dot: "bg-primary" } : statusConfig[status];
          const count = statusCounts[status];
          return (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                statusFilter === status ? "bg-primary/10 border-primary/30 text-primary" : "hover:bg-muted/50"
              }`}
            >
              <div className={`h-2 w-2 rounded-full ${config.dot}`} />
              {config.label}
              <span className="font-bold">{count}</span>
            </button>
          );
        })}
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex flex-wrap items-center gap-3"
      >
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par ID, sujet ou utilisateur..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Priorité" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes priorités</SelectItem>
            <SelectItem value="critical">Critique</SelectItem>
            <SelectItem value="high">Haute</SelectItem>
            <SelectItem value="medium">Moyenne</SelectItem>
            <SelectItem value="low">Basse</SelectItem>
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Catégorie" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes catégories</SelectItem>
            {categories.map(cat => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </motion.div>

      {/* Tickets Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-left font-medium">Ticket</th>
                  <th className="px-4 py-3 text-left font-medium">Utilisateur</th>
                  <th className="px-4 py-3 text-left font-medium">Catégorie</th>
                  <th className="px-4 py-3 text-left font-medium">Priorité</th>
                  <th className="px-4 py-3 text-left font-medium">Statut</th>
                  <th className="px-4 py-3 text-left font-medium">Assigné à</th>
                  <th className="px-4 py-3 text-left font-medium">Dernière réponse</th>
                  <th className="px-4 py-3 text-left font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((ticket, index) => {
                  const status = statusConfig[ticket.status];
                  const priority = priorityConfig[ticket.priority];
                  return (
                    <motion.tr
                      key={ticket.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.02 * index }}
                      className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => onViewTicket(ticket.id)}
                    >
                      <td className="px-4 py-3">
                        <div>
                          <span className="text-xs font-mono text-muted-foreground">{ticket.id}</span>
                          <p className="text-sm font-medium truncate max-w-[250px]">{ticket.subject}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-[9px] bg-primary/10 text-primary">{ticket.initials}</AvatarFallback>
                          </Avatar>
                          <span className="text-sm">{ticket.user}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-muted-foreground">{ticket.category}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className={`text-[10px] ${priority.color}`}>
                          {priority.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <div className={`h-2 w-2 rounded-full ${status.dot}`} />
                          <span className={`text-xs font-medium ${status.color}`}>{status.label}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div onClick={(e) => e.stopPropagation()}>
                          <Select
                            value={ticket.assignee || "unassigned"}
                            onValueChange={(v) => handleAssign(ticket.id, v)}
                          >
                            <SelectTrigger className={`h-7 w-[130px] text-xs ${!ticket.assignee ? "text-muted-foreground border-dashed" : ""}`}>
                              <SelectValue placeholder="Assigner..." />
                            </SelectTrigger>
                            <SelectContent>
                              {agents.map(a => (
                                <SelectItem key={a} value={a}>{a}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-muted-foreground">{ticket.lastReply}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {ticket.status !== "resolved" && ticket.status !== "closed" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleStatusChange(ticket.id, "resolved")}
                              title="Marquer comme résolu"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                            </Button>
                          )}
                          {ticket.status === "resolved" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleStatusChange(ticket.id, "closed")}
                              title="Fermer le ticket"
                            >
                              <XCircle className="h-3.5 w-3.5 text-gray-500" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => onViewTicket(ticket.id)}
                            title="Voir le ticket"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Ticket className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">Aucun ticket trouvé</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
