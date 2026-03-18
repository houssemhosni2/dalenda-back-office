"use client";

import { motion } from "motion/react";
import { FileText, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const notes = [
  {
    title: "Notes de réunion - Sprint 14",
    preview: "Décisions prises : migration API v2, nouveau design system...",
    date: "Il y a 2h",
    color: "bg-blue-500"
  },
  {
    title: "Idées refonte dashboard",
    preview: "Ajouter des widgets personnalisables, graphiques temps réel...",
    date: "Il y a 5h",
    color: "bg-amber-500"
  },
  {
    title: "Checklist déploiement production",
    preview: "1. Tests E2E 2. Migration DB 3. Cache invalidation...",
    date: "Hier",
    color: "bg-emerald-500"
  },
  {
    title: "Architecture module Academy",
    preview: "Structure des cours, système de progression, certificats...",
    date: "Il y a 2j",
    color: "bg-purple-500"
  }
];

export function RecentNotesCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Notes récentes</CardTitle>
          <FileText className="text-muted-foreground h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {notes.map((note, index) => (
          <motion.div
            key={note.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.08 }}
            className="hover:bg-muted/50 group cursor-pointer rounded-lg border p-3 transition-all hover:shadow-sm"
          >
            <div className="flex items-start gap-3">
              <div className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${note.color}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{note.title}</p>
                <p className="text-muted-foreground mt-0.5 line-clamp-1 text-xs">
                  {note.preview}
                </p>
                <div className="text-muted-foreground mt-1.5 flex items-center gap-1 text-[10px]">
                  <Clock className="h-3 w-3" />
                  {note.date}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}
