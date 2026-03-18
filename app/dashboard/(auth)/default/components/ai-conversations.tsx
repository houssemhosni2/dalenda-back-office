"use client";

import { motion } from "motion/react";
import { MessageSquare, ArrowRight, Bot } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const conversations = [
  {
    title: "Optimisation requête SQL",
    lastMessage: "Voici une version optimisée avec des index...",
    model: "Claude 3.5",
    time: "Il y a 20 min",
    messages: 12
  },
  {
    title: "Rédaction email client",
    lastMessage: "Bien sûr, voici une version plus formelle du mail...",
    model: "GPT-4",
    time: "Il y a 2h",
    messages: 6
  },
  {
    title: "Debug composant React",
    lastMessage: "Le problème vient du useEffect qui se déclenche...",
    model: "Claude 3.5",
    time: "Hier",
    messages: 18
  }
];

export function AIConversationsCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Dernières conversations IA</CardTitle>
          <MessageSquare className="text-muted-foreground h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {conversations.map((conv, index) => (
          <motion.div
            key={conv.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.1 }}
            className="hover:bg-muted/50 group cursor-pointer rounded-lg border p-3 transition-all"
          >
            <div className="flex items-start gap-3">
              <div className="bg-emerald-500/10 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                <Bot className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="truncate text-sm font-medium">{conv.title}</p>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <p className="text-muted-foreground mt-0.5 line-clamp-1 text-xs">{conv.lastMessage}</p>
                <div className="text-muted-foreground mt-1.5 flex items-center gap-2 text-[10px]">
                  <span className="rounded bg-muted px-1.5 py-0.5">{conv.model}</span>
                  <span>{conv.messages} messages</span>
                  <span>· {conv.time}</span>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}
