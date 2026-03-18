"use client";

import { motion } from "motion/react";
import {
  CheckCircle2,
  MessageSquare,
  FileUp,
  Image,
  GitBranch,
  Mail,
  Lightbulb,
  Zap
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const activities = [
  {
    user: "Vous",
    avatar: "/images/avatars/01.png",
    action: "avez terminé la tâche",
    target: "Intégration API Auth",
    icon: CheckCircle2,
    iconColor: "text-emerald-500",
    time: "Il y a 15 min"
  },
  {
    user: "Sarah M.",
    avatar: "/images/avatars/02.png",
    action: "a commenté sur",
    target: "Design system v2",
    icon: MessageSquare,
    iconColor: "text-blue-500",
    time: "Il y a 45 min"
  },
  {
    user: "Vous",
    avatar: "/images/avatars/01.png",
    action: "avez uploadé",
    target: "3 fichiers dans /assets",
    icon: FileUp,
    iconColor: "text-amber-500",
    time: "Il y a 1h"
  },
  {
    user: "IA",
    avatar: "",
    action: "a généré",
    target: "4 images pour la landing page",
    icon: Image,
    iconColor: "text-purple-500",
    time: "Il y a 2h"
  },
  {
    user: "Karim D.",
    avatar: "/images/avatars/03.png",
    action: "a proposé l'idée",
    target: "Chat vocal intégré",
    icon: Lightbulb,
    iconColor: "text-yellow-500",
    time: "Il y a 3h"
  },
  {
    user: "Automatisation",
    avatar: "",
    action: "a envoyé",
    target: "Rapport hebdomadaire par email",
    icon: Zap,
    iconColor: "text-orange-500",
    time: "Il y a 4h"
  }
];

export function ActivityTimelineCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-sm font-medium">Activité récente</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {activities.map((activity, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.08 }}
            className="flex items-start gap-3"
          >
            <div className="relative shrink-0">
              {activity.avatar ? (
                <Avatar className="h-8 w-8">
                  <AvatarImage src={activity.avatar} />
                  <AvatarFallback>{activity.user[0]}</AvatarFallback>
                </Avatar>
              ) : (
                <div className="bg-muted flex h-8 w-8 items-center justify-center rounded-full">
                  <activity.icon className={`h-4 w-4 ${activity.iconColor}`} />
                </div>
              )}
              {index < activities.length - 1 && (
                <div className="bg-border absolute left-1/2 top-9 h-4 w-px -translate-x-1/2" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                <span className="font-medium">{activity.user}</span>{" "}
                <span className="text-muted-foreground">{activity.action}</span>{" "}
                <span className="font-medium">{activity.target}</span>
              </p>
              <p className="text-muted-foreground text-[11px]">{activity.time}</p>
            </div>
            <activity.icon className={`h-4 w-4 shrink-0 ${activity.iconColor}`} />
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}
