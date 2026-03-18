"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RiCalendarLine, RiDeleteBinLine } from "@remixicon/react";
import { CalendarDays, Clock, DownloadIcon, MapPin, Mic, PenSquare, PlusIcon, PlugIcon, CheckIcon, XIcon } from "lucide-react";
import { format, isBefore } from "date-fns";

import type { CalendarEvent, EventColor, ReminderOption, SaveTarget } from "./";
import { exportEventAsIcs } from "../utils";
import { useMcpConnections } from "../use-mcp-connections";
import { useVoiceToText } from "@/app/dashboard/(auth)/apps/mail/use-voice-to-text";
import { VoiceWaveform } from "@/components/ui/voice-waveform";
import { DefaultEndHour, DefaultStartHour } from "../constants";
import { useCalendarSettings } from "../use-calendar-settings";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

// ── Mapbox autocomplete ──────────────────────────────────────────────────────
const MAPBOX_TOKEN = "***REMOVED_MAPBOX_TOKEN***";

async function fetchAddressSuggestions(query: string): Promise<string[]> {
  if (!query.trim()) return [];
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${MAPBOX_TOKEN}&autocomplete=true&limit=5`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.features as { place_name: string }[]).map((f) => f.place_name);
}

interface EventDialogProps {
  event: CalendarEvent | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: CalendarEvent) => void;
  onDelete: (eventId: string) => void;
}

export function EventDialog({ event, isOpen, onClose, onSave, onDelete }: EventDialogProps) {
  const { startHour: StartHour, endHour: EndHour } = useCalendarSettings();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [startTime, setStartTime] = useState(`${DefaultStartHour}:00`);
  const [endTime, setEndTime] = useState(`${DefaultEndHour}:00`);
  const [allDay, setAllDay] = useState(false);
  const [location, setLocation] = useState("");
  const [locationSuggestions, setLocationSuggestions] = useState<string[]>([]);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const locationDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [color, setColor] = useState<EventColor>("sky");
  const [reminder, setReminder] = useState<ReminderOption>("15min");
  const [saveTargets, setSaveTargets] = useState<SaveTarget[]>(["local"]);
  const [mcpTargets, setMcpTargets] = useState<string[]>([]);
  const [mcpPopoverOpen, setMcpPopoverOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"view" | "edit">("edit");

  const { apps: mcpApps, connect: mcpConnect, disconnect: mcpDisconnect } = useMcpConnections();
  const connectedMcpApps = mcpApps.filter((a) => a.connected);
  const [startDateOpen, setStartDateOpen] = useState(false);
  const [endDateOpen, setEndDateOpen] = useState(false);

  const { isListening, isSupported, interim, analyser, start, stop } = useVoiceToText({
    lang: "fr-FR",
    onResult: (transcript) => {
      setDescription((prev) => (prev ? prev + " " + transcript : transcript));
    },
  });

  const toggleVoice = () => {
    if (isListening) {
      stop();
    } else {
      start();
    }
  };

  // Debug log to check what event is being passed
  useEffect(() => {
    console.log("EventDialog received event:", event);
  }, [event]);

  useEffect(() => {
    if (event) {
      setTitle(event.title || "");
      setDescription(event.description || "");

      const start = new Date(event.start);
      const end = new Date(event.end);

      setStartDate(start);
      setEndDate(end);
      setStartTime(formatTimeForInput(start));
      setEndTime(formatTimeForInput(end));
      setAllDay(event.allDay || false);
      setLocation(event.location || "");
      setColor((event.color as EventColor) || "sky");
      setReminder(event.reminder || "15min");
      setSaveTargets(event.saveTargets || ["local"]);
      setMcpTargets(event.mcpTargets || []);
      setError(null);
      setViewMode(event.id ? "view" : "edit");
    } else {
      resetForm();
      setViewMode("edit");
    }
  }, [event]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStartDate(new Date());
    setEndDate(new Date());
    setStartTime(`${DefaultStartHour}:00`);
    setEndTime(`${DefaultEndHour}:00`);
    setAllDay(false);
    setLocation("");
    setColor("sky");
    setReminder("15min");
    setSaveTargets(["local"]);
    setMcpTargets([]);
    setError(null);
  };

  const formatTimeForInput = (date: Date) => {
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = Math.floor(date.getMinutes() / 15) * 15;
    return `${hours}:${minutes.toString().padStart(2, "0")}`;
  };

  // Memoize time options so they're only calculated once
  const timeOptions = useMemo(() => {
    const options = [];
    for (let hour = StartHour; hour <= EndHour; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const formattedHour = hour.toString().padStart(2, "0");
        const formattedMinute = minute.toString().padStart(2, "0");
        const value = `${formattedHour}:${formattedMinute}`;
        // Use a fixed date to avoid unnecessary date object creations
        const date = new Date(2000, 0, 1, hour, minute);
        const label = format(date, "h:mm a");
        options.push({ value, label });
      }
    }
    return options;
  }, []); // Empty dependency array ensures this only runs once

  const handleSave = () => {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (!allDay) {
      const [startHours = 0, startMinutes = 0] = startTime.split(":").map(Number);
      const [endHours = 0, endMinutes = 0] = endTime.split(":").map(Number);

      if (
        startHours < StartHour ||
        startHours > EndHour ||
        endHours < StartHour ||
        endHours > EndHour
      ) {
        setError(`Selected time must be between ${StartHour}:00 and ${EndHour}:00`);
        return;
      }

      start.setHours(startHours, startMinutes, 0);
      end.setHours(endHours, endMinutes, 0);
    } else {
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
    }

    // Validate that end date is not before start date
    if (isBefore(end, start)) {
      setError("End date cannot be before start date");
      return;
    }

    // Use generic title if empty
    const eventTitle = title.trim() ? title : "(no title)";

    onSave({
      id: event?.id || "",
      title: eventTitle,
      description,
      start,
      end,
      allDay,
      location,
      color,
      reminder,
      saveTargets,
      mcpTargets
    });
  };

  const handleDelete = () => {
    if (event?.id) {
      onDelete(event.id);
    }
  };

  const reminderOptions: Array<{ value: ReminderOption; label: string }> = [
    { value: "none", label: "Aucun" },
    { value: "5min", label: "5 min avant" },
    { value: "10min", label: "10 min avant" },
    { value: "15min", label: "15 min avant" },
    { value: "30min", label: "30 min avant" },
    { value: "1h", label: "1 heure avant" },
    { value: "2h", label: "2 heures avant" },
    { value: "1d", label: "1 jour avant" },
  ];

  const saveTargetOptions: Array<{ value: SaveTarget; label: string; prefix: string }> = [
    { value: "local", label: "Local (Jaido)", prefix: "💾" },
    { value: "google", label: "Google Calendar", prefix: "G" },
    { value: "outlook", label: "Outlook", prefix: "O" },
    { value: "apple", label: "Apple Calendar", prefix: "A" },
  ];

  const toggleMcpTarget = (id: string) => {
    setMcpTargets((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const toggleSaveTarget = (target: SaveTarget) => {
    setSaveTargets((prev) =>
      prev.includes(target)
        ? prev.length > 1 ? prev.filter((t) => t !== target) : prev
        : [...prev, target]
    );
  };

  // Updated color options to match types.ts
  const colorOptions: Array<{
    value: EventColor;
    label: string;
    bgClass: string;
    borderClass: string;
  }> = [
    {
      value: "sky",
      label: "Sky",
      bgClass: "bg-sky-400 data-[state=checked]:bg-sky-400",
      borderClass: "border-sky-400 data-[state=checked]:border-sky-400"
    },
    {
      value: "amber",
      label: "Amber",
      bgClass: "bg-amber-400 data-[state=checked]:bg-amber-400",
      borderClass: "border-amber-400 data-[state=checked]:border-amber-400"
    },
    {
      value: "violet",
      label: "Violet",
      bgClass: "bg-violet-400 data-[state=checked]:bg-violet-400",
      borderClass: "border-violet-400 data-[state=checked]:border-violet-400"
    },
    {
      value: "rose",
      label: "Rose",
      bgClass: "bg-rose-400 data-[state=checked]:bg-rose-400",
      borderClass: "border-rose-400 data-[state=checked]:border-rose-400"
    },
    {
      value: "emerald",
      label: "Emerald",
      bgClass: "bg-emerald-400 data-[state=checked]:bg-emerald-400",
      borderClass: "border-emerald-400 data-[state=checked]:border-emerald-400"
    },
    {
      value: "orange",
      label: "Orange",
      bgClass: "bg-orange-400 data-[state=checked]:bg-orange-400",
      borderClass: "border-orange-400 data-[state=checked]:border-orange-400"
    }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {viewMode === "view" ? "Détails de l'événement" : event?.id ? "Modifier l'événement" : "Nouvel événement"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {viewMode === "view" ? "Détails de l'événement" : event?.id ? "Modifier les détails de cet événement" : "Ajouter un nouvel événement"}
          </DialogDescription>
        </DialogHeader>

        {/* ── View mode (read-only) ── */}
        {viewMode === "view" && event?.id ? (
          <>
            <div className="space-y-4 py-2">
              <div>
                <h3 className="text-lg font-semibold">{title || "(sans titre)"}</h3>
                {description && (
                  <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{description}</p>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5 text-sm">
                  <CalendarDays className="size-4 text-muted-foreground shrink-0" />
                  <span>
                    {allDay
                      ? format(startDate, "PPP") + (format(startDate, "PPP") !== format(endDate, "PPP") ? ` — ${format(endDate, "PPP")}` : "") + " · Journée entière"
                      : `${format(startDate, "PPP")} · ${startTime} — ${endTime}`
                    }
                  </span>
                </div>

                {location && (
                  <div className="flex items-center gap-2.5 text-sm">
                    <MapPin className="size-4 text-muted-foreground shrink-0" />
                    <span>{location}</span>
                  </div>
                )}

                {reminder && reminder !== "none" && (
                  <div className="flex items-center gap-2.5 text-sm">
                    <Clock className="size-4 text-muted-foreground shrink-0" />
                    <span>Rappel : {reminderOptions.find((r) => r.value === reminder)?.label}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className={cn("size-3 rounded-full", colorOptions.find((c) => c.value === color)?.bgClass)} />
                <div className="flex flex-wrap gap-1.5">
                  {saveTargets.map((t) => {
                    const opt = saveTargetOptions.find((o) => o.value === t);
                    return opt ? (
                      <span key={t} className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                        {opt.prefix} {opt.label}
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
            </div>

            <DialogFooter className="flex-row sm:justify-between">
              <div className="flex gap-1">
                <Button variant="outline" size="icon" onClick={handleDelete} aria-label="Supprimer">
                  <RiDeleteBinLine size={16} aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => exportEventAsIcs({ ...event, title: title || event.title, description, location, color, start: startDate, end: endDate, allDay })}
                  aria-label="Télécharger en .ics">
                  <DownloadIcon size={16} aria-hidden="true" />
                </Button>
              </div>
              <div className="flex flex-1 justify-end gap-2">
                <Button variant="outline" onClick={onClose}>
                  Fermer
                </Button>
                <Button onClick={() => setViewMode("edit")}>
                  <PenSquare className="-ms-1 opacity-60" size={16} aria-hidden="true" />
                  Modifier
                </Button>
              </div>
            </DialogFooter>
          </>
        ) : (
        <>
        {error && (
          <div className="bg-destructive/15 text-destructive rounded-md px-3 py-2 text-sm">
            {error}
          </div>
        )}
        <div className="grid gap-4 py-4">
          <div className="*:not-first:mt-1.5">
            <Label htmlFor="title">Titre</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Réunion, Call, Workshop..." />
          </div>

          <div className="*:not-first:mt-1.5">
            <Label htmlFor="description">Description</Label>
            <div className="relative">
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Notes, ordre du jour..."
                className="pr-10"
              />
              {isSupported && (
                <div className="absolute right-2 bottom-2 flex items-center gap-2">
                  {isListening && <VoiceWaveform analyser={analyser} />}
                  {isListening && interim && (
                    <span className="max-w-28 truncate text-xs text-muted-foreground italic">{interim}</span>
                  )}
                  <button
                    type="button"
                    onClick={toggleVoice}
                    className={cn(
                      "rounded-full p-1.5 transition-colors",
                      isListening
                        ? "bg-red-500 text-white"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}>
                    <Mic className="size-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-1 *:not-first:mt-1.5">
              <Label htmlFor="start-date">Date</Label>
              <Popover open={startDateOpen} onOpenChange={setStartDateOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="start-date"
                    variant={"outline"}
                    className={cn(
                      "group bg-background hover:bg-background border-input w-full justify-between px-3 font-normal outline-offset-0 outline-none focus-visible:outline-[3px]",
                      !startDate && "text-muted-foreground"
                    )}>
                    <span className={cn("truncate", !startDate && "text-muted-foreground")}>
                      {startDate ? format(startDate, "PPP") : "Pick a date"}
                    </span>
                    <RiCalendarLine
                      size={16}
                      className="text-muted-foreground/80 shrink-0"
                      aria-hidden="true"
                    />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-2" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    defaultMonth={startDate}
                    onSelect={(date) => {
                      if (date) {
                        setStartDate(date);
                        // If end date is before the new start date, update it to match the start date
                        if (isBefore(endDate, date)) {
                          setEndDate(date);
                        }
                        setError(null);
                        setStartDateOpen(false);
                      }
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>

            {!allDay && (
              <div className="min-w-28 *:not-first:mt-1.5">
                <Label htmlFor="start-time">Début</Label>
                <Select value={startTime} onValueChange={setStartTime}>
                  <SelectTrigger id="start-time">
                    <SelectValue placeholder="Select time" />
                  </SelectTrigger>
                  <SelectContent>
                    {timeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="flex gap-4">
            <div className="flex-1 *:not-first:mt-1.5">
              <Label htmlFor="end-date">Fin</Label>
              <Popover open={endDateOpen} onOpenChange={setEndDateOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="end-date"
                    variant={"outline"}
                    className={cn(
                      "group bg-background hover:bg-background border-input w-full justify-between px-3 font-normal outline-offset-0 outline-none focus-visible:outline-[3px]",
                      !endDate && "text-muted-foreground"
                    )}>
                    <span className={cn("truncate", !endDate && "text-muted-foreground")}>
                      {endDate ? format(endDate, "PPP") : "Pick a date"}
                    </span>
                    <RiCalendarLine
                      size={16}
                      className="text-muted-foreground/80 shrink-0"
                      aria-hidden="true"
                    />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-2" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    defaultMonth={endDate}
                    disabled={{ before: startDate }}
                    onSelect={(date) => {
                      if (date) {
                        setEndDate(date);
                        setError(null);
                        setEndDateOpen(false);
                      }
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>

            {!allDay && (
              <div className="min-w-28 *:not-first:mt-1.5">
                <Label htmlFor="end-time">Fin</Label>
                <Select value={endTime} onValueChange={setEndTime}>
                  <SelectTrigger id="end-time">
                    <SelectValue placeholder="Select time" />
                  </SelectTrigger>
                  <SelectContent>
                    {timeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="all-day"
              checked={allDay}
              onCheckedChange={(checked) => setAllDay(checked === true)}
            />
            <Label htmlFor="all-day">All day</Label>
          </div>

          <div className="*:not-first:mt-1.5">
            <Label htmlFor="location">Lieu</Label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none z-10" />
              <Input
                id="location"
                value={location}
                className="pl-9"
                autoComplete="off"
                placeholder="Bureau, Zoom, Salle 3B..."
                onChange={(e) => {
                  const val = e.target.value;
                  setLocation(val);
                  if (locationDebounceRef.current) clearTimeout(locationDebounceRef.current);
                  if (!val.trim()) { setLocationSuggestions([]); setShowLocationSuggestions(false); return; }
                  locationDebounceRef.current = setTimeout(async () => {
                    const suggestions = await fetchAddressSuggestions(val);
                    setLocationSuggestions(suggestions);
                    setShowLocationSuggestions(suggestions.length > 0);
                  }, 300);
                }}
                onBlur={() => setTimeout(() => setShowLocationSuggestions(false), 150)}
                onFocus={() => locationSuggestions.length > 0 && setShowLocationSuggestions(true)}
              />
              {showLocationSuggestions && (
                <ul className="absolute z-20 mt-1 w-full rounded-md border bg-popover shadow-md max-h-40 overflow-y-auto">
                  {locationSuggestions.map((s) => (
                    <li
                      key={s}
                      onMouseDown={() => { setLocation(s); setShowLocationSuggestions(false); setLocationSuggestions([]); }}
                      className="flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-muted"
                    >
                      <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="flex gap-4">
            <div className="flex-1 *:not-first:mt-1.5">
              <Label htmlFor="reminder">Rappel</Label>
              <Select value={reminder} onValueChange={(v: ReminderOption) => setReminder(v)}>
                <SelectTrigger id="reminder">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {reminderOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <fieldset className="flex-1 space-y-1.5">
              <legend className="text-foreground text-sm leading-none font-medium">Couleur</legend>
              <RadioGroup
                className="flex gap-1.5 pt-1"
                defaultValue={colorOptions[0]?.value}
                value={color}
                onValueChange={(value: EventColor) => setColor(value)}>
                {colorOptions.map((colorOption) => (
                  <RadioGroupItem
                    key={colorOption.value}
                    id={`color-${colorOption.value}`}
                    value={colorOption.value}
                    aria-label={colorOption.label}
                    className={cn("size-6 shadow-none", colorOption.bgClass, colorOption.borderClass)}
                  />
                ))}
              </RadioGroup>
            </fieldset>
          </div>

          <div className="*:not-first:mt-1.5">
            <div className="flex items-center justify-between">
              <Label>Enregistrer dans</Label>
              <Popover open={mcpPopoverOpen} onOpenChange={setMcpPopoverOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="relative inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
                    <PlugIcon className="size-3.5" />
                    MCP
                    {connectedMcpApps.length > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-emerald-500" />
                    )}
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-72 p-2" align="end">
                  <p className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                    Applications MCP
                  </p>
                  <div className="flex flex-col gap-0.5">
                    {mcpApps.map((app) => (
                      <div key={app.id} className="flex items-center justify-between rounded-md px-2 py-2 hover:bg-accent">
                        <div className="flex items-center gap-2">
                          <span className="flex size-7 items-center justify-center rounded-md bg-muted text-xs font-bold">
                            {app.icon}
                          </span>
                          <div>
                            <p className="text-xs font-medium">{app.name}</p>
                            <p className="text-xs text-muted-foreground">{app.description}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => app.connected ? mcpDisconnect(app.id) : mcpConnect(app.id)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                            app.connected
                              ? "bg-emerald-500/10 text-emerald-600 hover:bg-red-500/10 hover:text-red-500"
                              : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
                          )}>
                          {app.connected ? <><CheckIcon className="size-3" />Connecté</> : "Connecter"}
                        </button>
                      </div>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            <div className="flex flex-wrap gap-2">
              {saveTargetOptions.map((opt) => {
                const active = saveTargets.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleSaveTarget(opt.value)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-input text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}>
                    <span className="text-xs">{opt.prefix}</span>
                    {opt.label}
                  </button>
                );
              })}
              {connectedMcpApps.map((app) => {
                const active = mcpTargets.includes(app.id);
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => toggleMcpTarget(app.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-600"
                        : "border-input text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}>
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    {app.name}
                    {active && <XIcon className="size-3 opacity-60" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <DialogFooter className="flex-row sm:justify-between">
          {event?.id && (
            <div className="flex gap-1">
              <Button variant="outline" size="icon" onClick={handleDelete} aria-label="Supprimer">
                <RiDeleteBinLine size={16} aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => exportEventAsIcs({ ...event, title: title || event.title, description, location, color, start: startDate, end: endDate, allDay })}
                aria-label="Télécharger en .ics">
                <DownloadIcon size={16} aria-hidden="true" />
              </Button>
            </div>
          )}
          <div className="flex flex-1 justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button onClick={handleSave}>
              <PlusIcon className="-ms-1 opacity-60" size={16} aria-hidden="true" />
              {event?.id ? "Enregistrer" : "Créer l'événement"}
            </Button>
          </div>
        </DialogFooter>
        </>
        )}
      </DialogContent>
    </Dialog>
  );
}
