"use client";

import { useState, useRef } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import type { CalendarEvent, EventColor } from "../types";

const ACCOUNTS = [
  { id: "google", letter: "G", label: "Google Calendar", description: "Synchroniser en temps r\u00e9el", color: "bg-red-500 text-white" },
  { id: "outlook", letter: "O", label: "Outlook Calendar", description: "Microsoft 365 / Exchange", color: "bg-blue-600 text-white" },
  { id: "apple", letter: "A", label: "Apple Calendar", description: "iCloud CalDAV", color: "bg-gray-500 text-white" },
];

const MCP_APPS = [
  { id: "notion", letter: "N", label: "Notion", description: "Notes, bases de donn\u00e9es, wikis", color: "bg-black text-white" },
  { id: "todoist", letter: "T", label: "Todoist", description: "T\u00e2ches et \u00e9ch\u00e9ances synchronis\u00e9es", color: "bg-red-500 text-white" },
  { id: "linear", letter: "L", label: "Linear", description: "Cycles, sprints et deadlines", color: "bg-indigo-600 text-white" },
  { id: "clickup", letter: "C", label: "ClickUp", description: "T\u00e2ches, dates et vues calendrier", color: "bg-violet-500 text-white" },
  { id: "asana", letter: "A", label: "Asana", description: "Projets, jalons et timeline", color: "bg-orange-500 text-white" },
  { id: "trello", letter: "T", label: "Trello", description: "Cartes avec dates d\u2019\u00e9ch\u00e9ance", color: "bg-blue-500 text-white" },
  { id: "jira", letter: "J", label: "Jira", description: "Sprints et planning Agile", color: "bg-blue-700 text-white" },
  { id: "calcom", letter: "C", label: "Cal.com", description: "Cr\u00e9neaux de r\u00e9servation open-source", color: "bg-gray-700 text-white" },
  { id: "calendly", letter: "C", label: "Calendly", description: "Rendez-vous et disponibilit\u00e9s", color: "bg-blue-500 text-white" },
  { id: "cron", letter: "C", label: "Cron (Notion Calendar)", description: "Calendrier pour \u00e9quipes", color: "bg-gray-600 text-white" },
];

const EVENT_COLORS: EventColor[] = ["sky", "amber", "violet", "rose", "emerald", "orange"];

function parseIcsDate(value: string): Date {
  // Handle formats: 20240915T100000Z, 20240915T100000, 20240915
  const clean = value.replace(/[^0-9T]/g, "");
  if (clean.length >= 15) {
    // YYYYMMDDTHHMMSS
    const y = parseInt(clean.slice(0, 4));
    const m = parseInt(clean.slice(4, 6)) - 1;
    const d = parseInt(clean.slice(6, 8));
    const h = parseInt(clean.slice(9, 11));
    const min = parseInt(clean.slice(11, 13));
    const s = parseInt(clean.slice(13, 15));
    return value.endsWith("Z") ? new Date(Date.UTC(y, m, d, h, min, s)) : new Date(y, m, d, h, min, s);
  }
  if (clean.length >= 8) {
    // YYYYMMDD (all-day)
    return new Date(parseInt(clean.slice(0, 4)), parseInt(clean.slice(4, 6)) - 1, parseInt(clean.slice(6, 8)));
  }
  return new Date(value);
}

function parseIcsContent(content: string): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  const blocks = content.split("BEGIN:VEVENT");

  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i].split("END:VEVENT")[0];
    const lines = block.replace(/\r\n /g, "").split(/\r?\n/);

    let uid = "";
    let title = "";
    let description = "";
    let location = "";
    let startStr = "";
    let endStr = "";
    let allDay = false;

    for (const line of lines) {
      if (line.startsWith("UID")) uid = line.split(":").slice(1).join(":");
      else if (line.startsWith("SUMMARY")) title = line.split(":").slice(1).join(":");
      else if (line.startsWith("DESCRIPTION")) description = line.split(":").slice(1).join(":");
      else if (line.startsWith("LOCATION")) location = line.split(":").slice(1).join(":");
      else if (line.startsWith("DTSTART")) {
        startStr = line.split(":").slice(1).join(":");
        if (line.includes("VALUE=DATE") && !line.includes("VALUE=DATE-TIME")) allDay = true;
      }
      else if (line.startsWith("DTEND")) endStr = line.split(":").slice(1).join(":");
    }

    if (title && startStr) {
      const start = parseIcsDate(startStr);
      const end = endStr ? parseIcsDate(endStr) : new Date(start.getTime() + 3600000);
      events.push({
        id: uid || `ics-${Date.now()}-${i}`,
        title: title.replace(/\\n/g, " ").replace(/\\,/g, ","),
        description: description ? description.replace(/\\n/g, "\n").replace(/\\,/g, ",") : undefined,
        location: location ? location.replace(/\\,/g, ",") : undefined,
        start,
        end,
        allDay,
        color: EVENT_COLORS[i % EVENT_COLORS.length],
      });
    }
  }

  return events;
}

interface ImportCalendarDialogProps {
  onEventAdd?: (event: CalendarEvent) => void;
  existingEvents?: CalendarEvent[];
}

export function ImportCalendarDialog({ onEventAdd, existingEvents = [] }: ImportCalendarDialogProps) {
  const [open, setOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 max-[479px]:h-8">
          <Upload className="opacity-60 sm:-ms-1" size={16} aria-hidden="true" />
          <span className="max-sm:sr-only">Importer</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px] gap-0 p-0 max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
          <DialogTitle>Importer un agenda</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Synchronisez un compte, une application MCP ou importez un fichier
          </p>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 px-6 pb-6">
          {/* Comptes */}
          <div className="space-y-2 mt-4">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Comptes</span>
            <div className="space-y-1">
              {ACCOUNTS.map((account) => (
                <button
                  key={account.id}
                  type="button"
                  className="flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent"
                >
                  <div className={cn("flex size-9 items-center justify-center rounded-lg font-semibold text-sm", account.color)}>
                    {account.letter}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{account.label}</p>
                    <p className="text-xs text-muted-foreground">{account.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Applications MCP */}
          <div className="space-y-2 mt-5">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Applications (MCP)</span>
            <div className="space-y-1">
              {MCP_APPS.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  className="flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent"
                >
                  <div className={cn("flex size-9 items-center justify-center rounded-lg font-semibold text-sm", app.color)}>
                    {app.letter}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{app.label}</p>
                    <p className="text-xs text-muted-foreground">{app.description}</p>
                  </div>
                  <Badge variant="outline" className="text-xs shrink-0">MCP</Badge>
                </button>
              ))}
            </div>
          </div>

          <Separator className="my-5" />

          {/* Fichier */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Fichier</span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors hover:bg-accent/50"
            >
              <Upload className="size-6 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Importer un fichier .ics / .ical</p>
                <p className="text-xs text-muted-foreground">Compatible avec la plupart des agendas</p>
              </div>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".ics,.ical"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    const content = ev.target?.result as string;
                    if (content) {
                      const toMinute = (d: Date | string) => Math.floor(new Date(d).getTime() / 60000);
                      const toDay = (d: Date | string) => {
                        const dt = new Date(d);
                        return `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
                      };
                      const parsed = parseIcsContent(content);
                      const newEvents = parsed.filter((e) =>
                        !existingEvents.some((ex) => {
                          if (ex.title.trim() !== e.title.trim()) return false;
                          if (e.allDay || ex.allDay) return toDay(ex.start) === toDay(e.start);
                          return toMinute(ex.start) === toMinute(e.start);
                        })
                      );
                      if (parsed.length > 0 && onEventAdd) {
                        newEvents.forEach((event) => onEventAdd(event));
                        const skipped = parsed.length - newEvents.length;
                        if (newEvents.length > 0) {
                          toast.success(
                            `${newEvents.length} événement${newEvents.length > 1 ? "s" : ""} importé${newEvents.length > 1 ? "s" : ""}` +
                            (skipped > 0 ? `, ${skipped} doublon${skipped > 1 ? "s" : ""} ignoré${skipped > 1 ? "s" : ""}` : "")
                          );
                        } else {
                          toast.info(`Aucun nouvel événement — ${skipped} doublon${skipped > 1 ? "s" : ""} ignoré${skipped > 1 ? "s" : ""}`);
                        }
                      } else if (parsed.length === 0) {
                        toast.error("Aucun événement trouvé dans le fichier");
                      }
                    }
                    setOpen(false);
                  };
                  reader.readAsText(file);
                }
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
            />
          </div>
        </div>

        <div className="border-t px-6 py-3 shrink-0 flex justify-end">
          <Button variant="outline" onClick={() => setOpen(false)}>Fermer</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
