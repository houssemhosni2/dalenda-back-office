"use client";

import { motion } from "motion/react";
import {
  UserPlus,
  FileUp,
  MessageSquare,
  Image,
  Settings,
  CreditCard,
  Shield,
  Zap,
  Trash2,
  Download,
  LogIn,
  Mail,
  CheckCircle2,
  AlertTriangle,
  GitBranch,
  Lightbulb,
  Eye,
  BookOpen,
  Globe,
  Database
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ActivityItem {
  id: number;
  user: string;
  initials: string;
  action: string;
  target: string;
  icon: typeof UserPlus;
  iconColor: string;
  time: string;
  type: "info" | "success" | "warning" | "error";
}

const activities: ActivityItem[] = [
  { id: 1, user: "Ahmed B.", initials: "AB", action: "s'est inscrit", target: "via Google OAuth", icon: UserPlus, iconColor: "text-blue-500", time: "Il y a 2 min", type: "success" },
  { id: 2, user: "Sara M.", initials: "SM", action: "a généré", target: "15 images avec DALL-E", icon: Image, iconColor: "text-purple-500", time: "Il y a 5 min", type: "info" },
  { id: 3, user: "Karim D.", initials: "KD", action: "a mis à jour", target: "les paramètres du workspace", icon: Settings, iconColor: "text-gray-500", time: "Il y a 8 min", type: "info" },
  { id: 4, user: "Système", initials: "SY", action: "alerte:", target: "Email SMTP latence élevée (520ms)", icon: AlertTriangle, iconColor: "text-amber-500", time: "Il y a 12 min", type: "warning" },
  { id: 5, user: "Lina F.", initials: "LF", action: "a payé", target: "abonnement Premium (49€/mois)", icon: CreditCard, iconColor: "text-emerald-500", time: "Il y a 15 min", type: "success" },
  { id: 6, user: "Omar T.", initials: "OT", action: "a lancé", target: "3 nouvelles automatisations", icon: Zap, iconColor: "text-orange-500", time: "Il y a 20 min", type: "info" },
  { id: 7, user: "Nadia R.", initials: "NR", action: "a uploadé", target: "12 fichiers (45 MB)", icon: FileUp, iconColor: "text-cyan-500", time: "Il y a 25 min", type: "info" },
  { id: 8, user: "Admin", initials: "AD", action: "a modifié", target: "les permissions du rôle Éditeur", icon: Shield, iconColor: "text-red-500", time: "Il y a 30 min", type: "warning" },
  { id: 9, user: "Youssef K.", initials: "YK", action: "a terminé", target: "la formation React Avancé", icon: BookOpen, iconColor: "text-indigo-500", time: "Il y a 35 min", type: "success" },
  { id: 10, user: "Fatima Z.", initials: "FZ", action: "a envoyé", target: "campagne email à 2,340 contacts", icon: Mail, iconColor: "text-pink-500", time: "Il y a 40 min", type: "info" },
  { id: 11, user: "Système", initials: "SY", action: "backup complété:", target: "Base de données (2.3 GB)", icon: Database, iconColor: "text-emerald-500", time: "Il y a 45 min", type: "success" },
  { id: 12, user: "Amine H.", initials: "AH", action: "a créé", target: "un nouveau workspace 'Marketing Q2'", icon: Globe, iconColor: "text-blue-500", time: "Il y a 50 min", type: "info" },
  { id: 13, user: "Rachid M.", initials: "RM", action: "a eu", target: "47 conversations IA aujourd'hui", icon: MessageSquare, iconColor: "text-violet-500", time: "Il y a 55 min", type: "info" },
  { id: 14, user: "Système", initials: "SY", action: "CDN cache purgé:", target: "assets statiques mis à jour", icon: Globe, iconColor: "text-teal-500", time: "Il y a 1h", type: "info" },
  { id: 15, user: "Leila B.", initials: "LB", action: "a supprimé", target: "le workspace 'Test Ancien'", icon: Trash2, iconColor: "text-red-500", time: "Il y a 1h10", type: "warning" },
  { id: 16, user: "Mehdi S.", initials: "MS", action: "s'est connecté", target: "depuis Casablanca, Maroc", icon: LogIn, iconColor: "text-green-500", time: "Il y a 1h15", type: "info" },
  { id: 17, user: "Imane A.", initials: "IA", action: "a proposé", target: "l'idée 'Intégration Slack'", icon: Lightbulb, iconColor: "text-yellow-500", time: "Il y a 1h20", type: "info" },
  { id: 18, user: "Tariq N.", initials: "TN", action: "a exporté", target: "rapport analytique PDF", icon: Download, iconColor: "text-slate-500", time: "Il y a 1h30", type: "info" },
  { id: 19, user: "Système", initials: "SY", action: "tâche cron:", target: "nettoyage sessions expirées (342 supprimées)", icon: CheckCircle2, iconColor: "text-emerald-500", time: "Il y a 1h45", type: "success" },
  { id: 20, user: "Hana M.", initials: "HM", action: "a rejoint", target: "le workspace 'Design Team'", icon: UserPlus, iconColor: "text-blue-500", time: "Il y a 2h", type: "success" }
];

const typeColors = {
  info: "border-l-blue-500/50",
  success: "border-l-emerald-500/50",
  warning: "border-l-amber-500/50",
  error: "border-l-red-500/50"
};

export function AdminActivityFeed() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Eye className="h-4 w-4 text-muted-foreground" />
              20 dernières actions — tous les utilisateurs
            </CardTitle>
            <Badge variant="outline" className="text-xs">
              En direct
              <span className="ml-1.5 relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[480px] px-6 pb-4">
            <div className="space-y-1">
              {activities.map((activity, index) => (
                <motion.div
                  key={activity.id}
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * index, duration: 0.3 }}
                  className={`flex items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 transition-colors hover:bg-muted/50 ${typeColors[activity.type]}`}
                >
                  <Avatar className="h-7 w-7 shrink-0">
                    <AvatarFallback className="text-[10px] font-medium bg-primary/10 text-primary">
                      {activity.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm truncate">
                      <span className="font-medium">{activity.user}</span>{" "}
                      <span className="text-muted-foreground">{activity.action}</span>{" "}
                      <span className="font-medium">{activity.target}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <activity.icon className={`h-3.5 w-3.5 ${activity.iconColor}`} />
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">{activity.time}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </motion.div>
  );
}
