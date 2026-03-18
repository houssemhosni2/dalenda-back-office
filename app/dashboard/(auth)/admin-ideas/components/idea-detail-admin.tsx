"use client";

import { useState, useRef } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Send,
  Paperclip,
  Heart,
  MessageSquare,
  Eye,
  Clock,
  User,
  Tag,
  Star,
  Flag,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Trash2,
  Shield,
  Sparkles,
  ChevronRight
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
import { allIdeas, statusConfig, statusFlow, categoryConfig, type IdeaStatus } from "./ideas-shared-data";

const mockComments = [
  { id: 1, author: "Sofia Martin", initials: "SM", content: "J'adore cette idée ! Ça changerait vraiment notre façon de travailler.", date: "Il y a 2h", isAdmin: false },
  { id: 2, author: "Karim D.", initials: "KD", content: "Est-ce que ça pourrait aussi fonctionner avec les tâches récurrentes ?", date: "Il y a 5h", isAdmin: false },
  { id: 3, author: "Admin", initials: "AD", content: "Merci pour vos retours ! Nous étudions activement cette proposition.", date: "Il y a 1h", isAdmin: true }
];

export function IdeaDetailAdmin({ ideaId, onBack }: { ideaId: string; onBack: () => void }) {
  const idea = allIdeas.find(i => i.id === ideaId) || allIdeas[0];
  const cat = categoryConfig[idea.category];

  const [currentStatus, setCurrentStatus] = useState<IdeaStatus>(idea.status);
  const [adminResponse, setAdminResponse] = useState(idea.adminResponse || "");
  const [isFeatured, setIsFeatured] = useState(idea.featured);
  const [isFlagged, setIsFlagged] = useState(idea.flagged);
  const [comments, setComments] = useState(mockComments);
  const [newComment, setNewComment] = useState("");
  const [assignedTo, setAssignedTo] = useState(idea.assignedTo || "");

  const status = statusConfig[currentStatus];
  const currentFlowIndex = statusFlow.indexOf(currentStatus);

  const handleStatusChange = (newStatus: IdeaStatus) => {
    setCurrentStatus(newStatus);
    toast.success(`Statut → ${statusConfig[newStatus].label}`);
  };

  const handleNextStatus = () => {
    if (status.next) {
      handleStatusChange(status.next);
    }
  };

  const handleSaveResponse = () => {
    if (!adminResponse.trim()) return;
    toast.success("Réponse officielle enregistrée");
  };

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    setComments(prev => [...prev, {
      id: prev.length + 1,
      author: "Admin",
      initials: "AD",
      content: newComment,
      date: "À l'instant",
      isAdmin: true
    }]);
    setNewComment("");
    toast.success("Commentaire ajouté");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAddComment();
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-start gap-4">
        <Button variant="ghost" size="icon" onClick={onBack} className="shrink-0 mt-1">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs font-mono text-muted-foreground">{idea.id}</span>
            {isFeatured && <Star className="h-4 w-4 text-amber-400 fill-amber-400" />}
            {isFlagged && <Badge variant="outline" className="text-[9px] bg-red-500/10 text-red-500 border-red-500/20 gap-1"><Flag className="h-3 w-3" />Signalé</Badge>}
            <Badge variant="outline" className={`text-[9px] ${cat.bg} ${cat.color}`}>{cat.label}</Badge>
          </div>
          <h2 className="text-xl font-bold">{idea.title}</h2>
          <p className="text-sm text-muted-foreground mt-1">{idea.summary}</p>
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            {idea.tags.map(tag => (
              <Badge key={tag} variant="outline" className="text-[10px]">{tag}</Badge>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Stats bar */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex items-center gap-6 rounded-xl border p-4">
        <div className="flex items-center gap-2">
          <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
          <span className="text-sm font-bold">{idea.votes}</span>
          <span className="text-xs text-muted-foreground">votes</span>
        </div>
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-blue-500" />
          <span className="text-sm font-bold">{comments.length}</span>
          <span className="text-xs text-muted-foreground">commentaires</span>
        </div>
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-bold">{idea.views}</span>
          <span className="text-xs text-muted-foreground">vues</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Avatar className="h-6 w-6"><AvatarFallback className="text-[9px] bg-primary/10 text-primary">{idea.authorInitials}</AvatarFallback></Avatar>
          <span className="text-sm">{idea.author}</span>
          <span className="text-xs text-muted-foreground">• {idea.createdAt}</span>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Status workflow + Admin Response + Comments */}
        <div className="lg:col-span-8 space-y-4">
          {/* Status workflow visual */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">Pipeline de statut</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-1">
                  {statusFlow.map((s, i) => {
                    const cfg = statusConfig[s];
                    const isActive = s === currentStatus;
                    const isPast = statusFlow.indexOf(currentStatus) > i;
                    const isRejected = currentStatus === "rejetee";
                    return (
                      <div key={s} className="flex items-center flex-1">
                        <button
                          onClick={() => handleStatusChange(s)}
                          className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-2.5 text-xs font-medium transition-all ${
                            isActive
                              ? `${cfg.bg} ${cfg.color} border-current shadow-sm`
                              : isPast
                              ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800"
                              : "border-muted text-muted-foreground hover:border-muted-foreground/30"
                          }`}
                        >
                          {isPast && !isActive ? <CheckCircle2 className="h-3.5 w-3.5" /> : <div className={`h-2.5 w-2.5 rounded-full ${isActive ? cfg.dot : "bg-muted-foreground/30"}`} />}
                          {cfg.label}
                        </button>
                        {i < statusFlow.length - 1 && <ChevronRight className="h-4 w-4 text-muted-foreground/40 shrink-0 mx-0.5" />}
                      </div>
                    );
                  })}
                  {/* Reject button */}
                  <div className="flex items-center">
                    <div className="w-px h-6 bg-muted mx-2" />
                    <button
                      onClick={() => handleStatusChange("rejetee")}
                      className={`flex items-center gap-1.5 rounded-lg border-2 px-3 py-2.5 text-xs font-medium transition-all ${
                        currentStatus === "rejetee"
                          ? "bg-red-50 text-red-600 border-red-200 shadow-sm dark:bg-red-900/20 dark:border-red-800"
                          : "border-muted text-muted-foreground hover:border-red-300 hover:text-red-500"
                      }`}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Rejetée
                    </button>
                  </div>
                </div>
                {status.next && currentStatus !== "rejetee" && (
                  <div className="mt-3 flex justify-end">
                    <Button size="sm" className="gap-1.5" onClick={handleNextStatus}>
                      Passer à : {statusConfig[status.next].label}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Admin Official Response */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="border-primary/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <Shield className="h-4 w-4 text-primary" />
                  Réponse officielle de l&apos;admin
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={adminResponse}
                  onChange={(e) => setAdminResponse(e.target.value)}
                  placeholder="Écrire la réponse officielle visible par l'auteur et la communauté..."
                  className="min-h-[100px] mb-3"
                />
                <div className="flex items-center justify-between">
                  <p className="text-[10px] text-muted-foreground">Cette réponse sera visible publiquement sur l&apos;idée.</p>
                  <Button size="sm" className="gap-1.5" onClick={handleSaveResponse} disabled={!adminResponse.trim()}>
                    <Send className="h-3.5 w-3.5" />
                    Publier la réponse
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Comments */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                  Commentaires ({comments.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {comments.map((comment, index) => (
                  <motion.div
                    key={comment.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.03 * index }}
                    className={`flex gap-3 ${comment.isAdmin ? "bg-primary/5 rounded-lg p-3 border border-primary/10" : ""}`}
                  >
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarFallback className={`text-[10px] ${comment.isAdmin ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                        {comment.initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-medium">{comment.author}</span>
                        {comment.isAdmin && <Badge variant="outline" className="text-[8px] px-1 py-0 bg-primary/10 text-primary border-primary/20">Admin</Badge>}
                        <span className="text-[10px] text-muted-foreground">{comment.date}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{comment.content}</p>
                    </div>
                    {!comment.isAdmin && (
                      <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" title="Supprimer">
                        <Trash2 className="h-3 w-3 text-muted-foreground" />
                      </Button>
                    )}
                  </motion.div>
                ))}

                {/* Add comment */}
                <div className="flex gap-2 pt-2 border-t">
                  <Textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ajouter un commentaire admin..."
                    className="min-h-[60px] resize-none"
                  />
                </div>
                <div className="flex justify-end">
                  <Button size="sm" className="gap-1.5" onClick={handleAddComment} disabled={!newComment.trim()}>
                    <Send className="h-3.5 w-3.5" /> Commenter
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Right sidebar */}
        <div className="lg:col-span-4 space-y-4">
          {/* Info */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm font-medium">Informations</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1"><User className="h-3 w-3" />Auteur</span>
                  <div className="flex items-center gap-1.5">
                    <Avatar className="h-5 w-5"><AvatarFallback className="text-[8px] bg-primary/10 text-primary">{idea.authorInitials}</AvatarFallback></Avatar>
                    <span className="text-sm font-medium">{idea.author}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1"><Tag className="h-3 w-3" />Catégorie</span>
                  <Badge variant="outline" className={`text-[10px] ${cat.bg} ${cat.color}`}>{cat.label}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />Créé le</span>
                  <span className="text-xs">{idea.createdAt}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />Mis à jour</span>
                  <span className="text-xs">{idea.updatedAt}</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Actions */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm font-medium">Actions admin</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1.5 block">Assigner à une équipe</label>
                  <Select value={assignedTo || "unassigned"} onValueChange={setAssignedTo}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Choisir..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Non assigné</SelectItem>
                      <SelectItem value="Équipe IA">Équipe IA</SelectItem>
                      <SelectItem value="Équipe Frontend">Équipe Frontend</SelectItem>
                      <SelectItem value="Équipe Produit">Équipe Produit</SelectItem>
                      <SelectItem value="Équipe API">Équipe API</SelectItem>
                      <SelectItem value="Équipe Sécurité">Équipe Sécurité</SelectItem>
                      <SelectItem value="Équipe Marketplace">Équipe Marketplace</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="pt-2 space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className={`w-full gap-1.5 ${isFeatured ? "text-amber-500" : ""}`}
                    onClick={() => { setIsFeatured(!isFeatured); toast.success(isFeatured ? "Retiré de la une" : "Mis en avant"); }}
                  >
                    <Star className={`h-3.5 w-3.5 ${isFeatured ? "fill-amber-400 text-amber-400" : ""}`} />
                    {isFeatured ? "Retirer de la une" : "Mettre en avant"}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className={`w-full gap-1.5 ${isFlagged ? "text-red-500" : ""}`}
                    onClick={() => { setIsFlagged(!isFlagged); toast.success(isFlagged ? "Signalement retiré" : "Idée signalée"); }}
                  >
                    <Flag className={`h-3.5 w-3.5 ${isFlagged ? "text-red-500" : ""}`} />
                    {isFlagged ? "Retirer le signalement" : "Signaler"}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5 text-destructive"
                    onClick={() => { toast.success("Idée supprimée"); onBack(); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Supprimer l&apos;idée
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* AI Insight */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="border-violet-500/20 bg-violet-500/5">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium text-violet-600">
                  <Sparkles className="h-4 w-4" />
                  Analyse IA
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Sentiment</span>
                  <Badge variant="outline" className="text-[9px] bg-emerald-500/10 text-emerald-500">Très positif</Badge>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Impact estimé</span>
                  <span className="font-medium">Élevé</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Effort requis</span>
                  <span className="font-medium">Moyen (~2 sprints)</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Idées similaires</span>
                  <span className="font-medium">2 trouvées</span>
                </div>
                <p className="text-[11px] text-muted-foreground pt-2 border-t">
                  Cette idée a un fort engagement communautaire et s&apos;aligne avec la roadmap produit Q2.
                  Recommandation : prioriser.
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
