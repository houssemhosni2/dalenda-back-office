"use client";

import { useState, useRef } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Send,
  Paperclip,
  Clock,
  User,
  Tag,
  AlertCircle,
  CheckCircle2,
  MessageSquare,
  Star,
  UserPlus,
  XCircle,
  RotateCcw,
  ImageIcon,
  Trash2
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { toast } from "sonner";
import { allTickets } from "./tickets-manager";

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

// Mock conversation for any ticket
const mockMessages = [
  { id: 1, sender: "Client", senderInitials: "CL", content: "Bonjour, j'ai un problème avec cette fonctionnalité. Quand j'essaie de l'utiliser, j'obtiens une erreur. Pouvez-vous m'aider ?", date: "18 Mar 2026, 14:00", isSupport: false, attachments: [] as string[] },
  { id: 2, sender: "Sara M.", senderInitials: "SM", content: "Bonjour ! Merci pour votre signalement. Nous avons identifié le problème et notre équipe technique travaille dessus. Pourriez-vous nous donner plus de détails sur votre navigateur et système ?", date: "18 Mar 2026, 14:23", isSupport: true, attachments: [] as string[] },
  { id: 3, sender: "Client", senderInitials: "CL", content: "J'utilise Chrome 120 sur Windows 11. Le problème se produit quand je clique sur le bouton 'Exporter'. J'ai essayé avec Firefox aussi et c'est le même résultat.", date: "18 Mar 2026, 14:45", isSupport: false, attachments: ["capture-erreur.png"] },
];

export function TicketDetail({ ticketId, onBack }: { ticketId: string; onBack: () => void }) {
  const ticket = allTickets.find(t => t.id === ticketId) || allTickets[0];
  const status = statusConfig[ticket.status];
  const priority = priorityConfig[ticket.priority];

  const [messages, setMessages] = useState(mockMessages);
  const [reply, setReply] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [currentStatus, setCurrentStatus] = useState(ticket.status);
  const [currentAssignee, setCurrentAssignee] = useState(ticket.assignee || "");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSendReply = () => {
    if (!reply.trim()) return;
    const newMessage = {
      id: messages.length + 1,
      sender: "Admin",
      senderInitials: "AD",
      content: reply,
      date: new Date().toLocaleString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }),
      isSupport: true,
      attachments: [...attachments]
    };
    setMessages(prev => [...prev, newMessage]);
    setReply("");
    setAttachments([]);
    toast.success("Réponse envoyée");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendReply();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const names = Array.from(files).map(f => f.name);
      setAttachments(prev => [...prev, ...names].slice(0, 5));
    }
  };

  const handleStatusUpdate = (newStatus: string) => {
    setCurrentStatus(newStatus as typeof currentStatus);
    toast.success(`Statut mis à jour: ${statusConfig[newStatus].label}`);
  };

  const handleAssign = (agent: string) => {
    setCurrentAssignee(agent);
    if (currentStatus === "open") setCurrentStatus("in_progress");
    toast.success(`Ticket assigné à ${agent}`);
  };

  const currentStatusConfig = statusConfig[currentStatus];

  return (
    <div className="space-y-4">
      {/* Back + Header */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex items-center gap-4"
      >
        <Button variant="ghost" size="icon" onClick={onBack} className="shrink-0">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-mono text-muted-foreground">{ticket.id}</span>
            <Badge variant="outline" className={`text-[10px] ${priority.color}`}>
              {priority.label}
            </Badge>
            <div className="flex items-center gap-1.5">
              <div className={`h-2 w-2 rounded-full ${currentStatusConfig.dot}`} />
              <span className={`text-xs font-medium ${currentStatusConfig.color}`}>{currentStatusConfig.label}</span>
            </div>
          </div>
          <h2 className="text-lg font-bold truncate">{ticket.subject}</h2>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Conversation */}
        <motion.div
          className="lg:col-span-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="h-full flex flex-col">
            <CardHeader className="pb-3 border-b">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                Conversation ({messages.length} messages)
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 p-4 space-y-4 overflow-y-auto max-h-[500px]">
              {messages.map((msg, index) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * index }}
                  className={`flex gap-3 ${msg.isSupport ? "flex-row-reverse" : ""}`}
                >
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className={`text-[10px] ${msg.isSupport ? "bg-primary/10 text-primary" : "bg-muted"}`}>
                      {msg.senderInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className={`max-w-[75%] ${msg.isSupport ? "text-right" : ""}`}>
                    <div className="flex items-center gap-2 mb-1">
                      {msg.isSupport && <Badge variant="outline" className="text-[9px] px-1.5 py-0">Support</Badge>}
                      <span className="text-xs font-medium">{msg.sender}</span>
                      <span className="text-[10px] text-muted-foreground">{msg.date}</span>
                    </div>
                    <div className={`rounded-xl px-4 py-3 text-sm ${
                      msg.isSupport
                        ? "bg-primary/10 text-foreground"
                        : "bg-muted"
                    }`}>
                      {msg.content}
                    </div>
                    {msg.attachments.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {msg.attachments.map((att) => (
                          <div key={att} className="flex items-center gap-1 rounded-md border px-2 py-1 text-[10px]">
                            <ImageIcon className="h-3 w-3 text-muted-foreground" />
                            {att}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </CardContent>

            {/* Reply Box */}
            <div className="border-t p-4">
              {attachments.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {attachments.map((att, i) => (
                    <div key={i} className="flex items-center gap-1 rounded-md border px-2 py-1 text-[10px]">
                      <Paperclip className="h-3 w-3" />
                      {att}
                      <button onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}>
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Textarea
                  placeholder="Écrire une réponse... (Entrée pour envoyer, Shift+Entrée pour nouvelle ligne)"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="min-h-[80px] resize-none"
                />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input type="file" ref={fileRef} className="hidden" multiple accept="image/*" onChange={handleFileChange} />
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => fileRef.current?.click()}>
                    <Paperclip className="h-3.5 w-3.5" />
                    Pièce jointe
                  </Button>
                </div>
                <Button size="sm" className="gap-1.5" onClick={handleSendReply} disabled={!reply.trim()}>
                  <Send className="h-3.5 w-3.5" />
                  Envoyer
                </Button>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Sidebar Info */}
        <motion.div
          className="lg:col-span-4 space-y-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          {/* Ticket Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Détails du ticket</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <User className="h-3 w-3" /> Client
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Avatar className="h-5 w-5">
                      <AvatarFallback className="text-[8px] bg-primary/10 text-primary">{ticket.initials}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium">{ticket.user}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Tag className="h-3 w-3" /> Catégorie
                  </span>
                  <span className="text-sm">{ticket.category}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Clock className="h-3 w-3" /> Créé le
                  </span>
                  <span className="text-xs">{ticket.createdAt}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <MessageSquare className="h-3 w-3" /> Messages
                  </span>
                  <span className="text-sm font-medium">{messages.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Assign */}
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block flex items-center gap-1">
                  <UserPlus className="h-3 w-3" /> Assigner à
                </label>
                <Select value={currentAssignee || "unassigned"} onValueChange={handleAssign}>
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue placeholder="Choisir un agent..." />
                  </SelectTrigger>
                  <SelectContent>
                    {agents.map(a => (
                      <SelectItem key={a} value={a}>{a}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Status */}
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> Changer le statut
                </label>
                <Select value={currentStatus} onValueChange={handleStatusUpdate}>
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Ouvert</SelectItem>
                    <SelectItem value="in_progress">En cours</SelectItem>
                    <SelectItem value="resolved">Résolu</SelectItem>
                    <SelectItem value="closed">Fermé</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Quick actions */}
              <div className="pt-2 space-y-2">
                {currentStatus !== "resolved" && (
                  <Button variant="outline" size="sm" className="w-full gap-1.5 text-emerald-600" onClick={() => handleStatusUpdate("resolved")}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Marquer résolu
                  </Button>
                )}
                {currentStatus === "resolved" && (
                  <Button variant="outline" size="sm" className="w-full gap-1.5" onClick={() => handleStatusUpdate("closed")}>
                    <XCircle className="h-3.5 w-3.5" />
                    Fermer le ticket
                  </Button>
                )}
                {(currentStatus === "resolved" || currentStatus === "closed") && (
                  <Button variant="outline" size="sm" className="w-full gap-1.5 text-amber-600" onClick={() => handleStatusUpdate("open")}>
                    <RotateCcw className="h-3.5 w-3.5" />
                    Réouvrir
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* SLA Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">SLA</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Première réponse</span>
                  <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> Respecté — 23 min
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Résolution</span>
                  <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">
                    <Clock className="h-3 w-3 mr-1" /> En cours — 2h / 6h
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
