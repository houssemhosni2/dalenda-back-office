"use client";

import { motion } from "motion/react";
import { Calendar, Clock, MapPin, Video } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const events = [
  {
    title: "Sprint Planning",
    time: "09:00 - 10:00",
    date: "Aujourd'hui",
    type: "meeting",
    location: "Google Meet",
    color: "bg-blue-500"
  },
  {
    title: "Review design system",
    time: "14:00 - 15:30",
    date: "Aujourd'hui",
    type: "meeting",
    location: "Salle B12",
    color: "bg-purple-500"
  },
  {
    title: "Deadline - Livraison module IA",
    time: "23:59",
    date: "Demain",
    type: "deadline",
    location: "",
    color: "bg-red-500"
  },
  {
    title: "Formation React Avancé",
    time: "10:00 - 12:00",
    date: "Mercredi",
    type: "formation",
    location: "En ligne",
    color: "bg-emerald-500"
  }
];

const typeLabels: Record<string, { label: string; variant: string }> = {
  meeting: { label: "Réunion", variant: "info" },
  deadline: { label: "Deadline", variant: "destructive" },
  formation: { label: "Formation", variant: "success" }
};

export function UpcomingEventsCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Prochains événements</CardTitle>
          <Calendar className="text-muted-foreground h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {events.map((event, index) => (
          <motion.div
            key={event.title}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + index * 0.1 }}
            className="group flex gap-3"
          >
            <div className="flex flex-col items-center">
              <div className={`h-2.5 w-2.5 rounded-full ${event.color}`} />
              {index < events.length - 1 && (
                <div className="bg-border mt-1 w-px flex-1" />
              )}
            </div>
            <div className="flex-1 space-y-1 pb-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium leading-tight">{event.title}</p>
                <Badge
                  variant={typeLabels[event.type]?.variant as any}
                  className="shrink-0 text-[10px]"
                >
                  {typeLabels[event.type]?.label}
                </Badge>
              </div>
              <div className="text-muted-foreground flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {event.date} · {event.time}
                </span>
                {event.location && (
                  <span className="flex items-center gap-1">
                    {event.type === "meeting" && event.location.includes("Meet") ? (
                      <Video className="h-3 w-3" />
                    ) : (
                      <MapPin className="h-3 w-3" />
                    )}
                    {event.location}
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}
