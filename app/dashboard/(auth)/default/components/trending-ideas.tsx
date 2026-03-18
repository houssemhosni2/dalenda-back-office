"use client";

import { motion } from "motion/react";
import { Lightbulb, ThumbsUp, MessageCircle, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const ideas = [
  {
    title: "Intégration WhatsApp Business",
    author: "Sarah M.",
    avatar: "/images/avatars/02.png",
    votes: 24,
    comments: 8,
    category: "Intégration",
    status: "trending"
  },
  {
    title: "Mode hors-ligne pour les notes",
    author: "Karim D.",
    avatar: "/images/avatars/03.png",
    votes: 19,
    comments: 5,
    category: "UX",
    status: "new"
  },
  {
    title: "Tableau de bord personnalisable",
    author: "Vous",
    avatar: "/images/avatars/01.png",
    votes: 15,
    comments: 12,
    category: "Feature",
    status: "hot"
  }
];

const statusConfig: Record<string, { label: string; variant: string }> = {
  trending: { label: "Tendance", variant: "success" },
  new: { label: "Nouveau", variant: "info" },
  hot: { label: "Populaire", variant: "warning" }
};

export function TrendingIdeasCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Idées tendances</CardTitle>
          <Lightbulb className="text-muted-foreground h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {ideas.map((idea, index) => (
          <motion.div
            key={idea.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.1 }}
            className="hover:bg-muted/50 cursor-pointer rounded-lg border p-3 transition-all hover:shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium leading-tight">{idea.title}</p>
              <Badge
                variant={statusConfig[idea.status]?.variant as any}
                className="shrink-0 text-[10px]"
              >
                {statusConfig[idea.status]?.label}
              </Badge>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Avatar className="h-5 w-5">
                  <AvatarImage src={idea.avatar} />
                  <AvatarFallback className="text-[8px]">{idea.author[0]}</AvatarFallback>
                </Avatar>
                <span className="text-muted-foreground text-xs">{idea.author}</span>
              </div>
              <div className="text-muted-foreground flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1">
                  <ThumbsUp className="h-3 w-3" />
                  {idea.votes}
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle className="h-3 w-3" />
                  {idea.comments}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}
