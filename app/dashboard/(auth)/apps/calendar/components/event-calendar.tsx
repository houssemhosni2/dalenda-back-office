"use client";

import { useEffect, useMemo, useState } from "react";
import { RiCalendarCheckLine } from "@remixicon/react";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfWeek,
  format,
  isSameMonth,
  startOfWeek,
  subMonths,
  subWeeks
} from "date-fns";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon, PlusIcon, CalendarIcon, CalendarRangeIcon } from "lucide-react";
import { startOfISOWeek, getISOWeek, getYear, setISOWeek } from "date-fns";
import { toast } from "sonner";

import {
  addHoursToDate,
  AgendaDaysToShow,
  AgendaView,
  CalendarDndProvider,
  CalendarEvent,
  CalendarView,
  DayView,
  EventDialog,
  EventGap,
  EventHeight,
  MonthView,
  WeekCellsHeight,
  WeekView
} from "./";
import { ImportCalendarDialog } from "./import-calendar-dialog";
import { CalendarSettingsDialog } from "./calendar-settings-dialog";
import { exportCalendarAsIcs } from "../utils";
import { useCalendarSettings } from "../use-calendar-settings";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface EventCalendarProps {
  events?: CalendarEvent[];
  onEventAdd?: (event: CalendarEvent) => void;
  onEventUpdate?: (event: CalendarEvent) => void;
  onEventDelete?: (eventId: string) => void;
  className?: string;
  initialView?: CalendarView;
}

export function EventCalendar({
  events = [],
  onEventAdd,
  onEventUpdate,
  onEventDelete,
  className,
  initialView = "month"
}: EventCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<CalendarView>(initialView);
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const { startHour, endHour } = useCalendarSettings();
  const pad = (n: number) => String(n).padStart(2, "0");

  // Export popover state
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFrom, setExportFrom] = useState(format(new Date(), "yyyy-MM-dd"));
  const [exportFromTime, setExportFromTime] = useState(`${pad(startHour)}:00`);
  const [exportTo, setExportTo] = useState(format(addMonths(new Date(), 1), "yyyy-MM-dd"));
  const [exportToTime, setExportToTime] = useState(`${pad(endHour)}:00`);

  const handleExport = () => {
    const [fH, fM] = exportFromTime.split(":").map(Number);
    const [tH, tM] = exportToTime.split(":").map(Number);
    const from = new Date(exportFrom);
    from.setHours(fH ?? 0, fM ?? 0, 0, 0);
    const to = new Date(exportTo);
    to.setHours(tH ?? 23, tM ?? 59, 59, 999);
    const filtered = events.filter((e) => {
      const start = new Date(e.start);
      return start >= from && start <= to;
    });
    if (filtered.length === 0) {
      toast.info("Aucun événement dans cette période");
      return;
    }
    exportCalendarAsIcs(filtered);
    setExportOpen(false);
  };

  // Go-to popover state
  const [gotoOpen, setGotoOpen] = useState(false);
  const [gotoMode, setGotoMode] = useState<"date" | "week" | "month">("date");
  const [gotoDate, setGotoDate] = useState("");
  const [gotoWeek, setGotoWeek] = useState(String(getISOWeek(new Date())));
  const [gotoYear, setGotoYear] = useState(String(getYear(new Date())));
  const [gotoMonth, setGotoMonth] = useState(String(new Date().getMonth() + 1));
  const [gotoMonthYear, setGotoMonthYear] = useState(String(getYear(new Date())));

  const handleGoto = () => {
    if (gotoMode === "date" && gotoDate) {
      setCurrentDate(new Date(gotoDate));
      setView("day");
    } else if (gotoMode === "week" && gotoWeek && gotoYear) {
      const weekDate = startOfISOWeek(setISOWeek(new Date(Number(gotoYear), 0, 4), Number(gotoWeek)));
      setCurrentDate(weekDate);
      setView("week");
    } else if (gotoMode === "month" && gotoMonth && gotoMonthYear) {
      setCurrentDate(new Date(Number(gotoMonthYear), Number(gotoMonth) - 1, 1));
      setView("month");
    }
    setGotoOpen(false);
  };

  // Add keyboard shortcuts for view switching
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Skip if user is typing in an input, textarea or contentEditable element
      // or if the event dialog is open
      if (
        isEventDialogOpen ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case "m":
          setView("month");
          break;
        case "w":
          setView("week");
          break;
        case "d":
          setView("day");
          break;
        case "a":
          setView("agenda");
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isEventDialogOpen]);

  const handlePrevious = () => {
    if (view === "month") {
      setCurrentDate(subMonths(currentDate, 1));
    } else if (view === "week") {
      setCurrentDate(subWeeks(currentDate, 1));
    } else if (view === "day") {
      setCurrentDate(addDays(currentDate, -1));
    } else if (view === "agenda") {
      // For agenda view, go back 30 days (a full month)
      setCurrentDate(addDays(currentDate, -AgendaDaysToShow));
    }
  };

  const handleNext = () => {
    if (view === "month") {
      setCurrentDate(addMonths(currentDate, 1));
    } else if (view === "week") {
      setCurrentDate(addWeeks(currentDate, 1));
    } else if (view === "day") {
      setCurrentDate(addDays(currentDate, 1));
    } else if (view === "agenda") {
      // For agenda view, go forward 30 days (a full month)
      setCurrentDate(addDays(currentDate, AgendaDaysToShow));
    }
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleEventSelect = (event: CalendarEvent) => {
    console.log("Event selected:", event); // Debug log
    setSelectedEvent(event);
    setIsEventDialogOpen(true);
  };

  const handleEventCreate = (startTime: Date) => {
    console.log("Creating new event at:", startTime); // Debug log

    // Snap to 15-minute intervals
    const minutes = startTime.getMinutes();
    const remainder = minutes % 15;
    if (remainder !== 0) {
      if (remainder < 7.5) {
        // Round down to nearest 15 min
        startTime.setMinutes(minutes - remainder);
      } else {
        // Round up to nearest 15 min
        startTime.setMinutes(minutes + (15 - remainder));
      }
      startTime.setSeconds(0);
      startTime.setMilliseconds(0);
    }

    const newEvent: CalendarEvent = {
      id: "",
      title: "",
      start: startTime,
      end: addHoursToDate(startTime, 1),
      allDay: false
    };
    setSelectedEvent(newEvent);
    setIsEventDialogOpen(true);
  };

  const handleEventSave = (event: CalendarEvent) => {
    if (event.id) {
      onEventUpdate?.(event);
      // Show toast notification when an event is updated
      toast(`Event "${event.title}" updated`, {
        description: format(new Date(event.start), "MMM d, yyyy"),
        position: "bottom-left"
      });
    } else {
      onEventAdd?.({
        ...event,
        id: Math.random().toString(36).substring(2, 11)
      });
      // Show toast notification when an event is added
      toast(`Event "${event.title}" added`, {
        description: format(new Date(event.start), "MMM d, yyyy"),
        position: "bottom-left"
      });
    }
    setIsEventDialogOpen(false);
    setSelectedEvent(null);
  };

  const handleEventDelete = (eventId: string) => {
    const deletedEvent = events.find((e) => e.id === eventId);
    onEventDelete?.(eventId);
    setIsEventDialogOpen(false);
    setSelectedEvent(null);

    // Show toast notification when an event is deleted
    if (deletedEvent) {
      toast(`Event "${deletedEvent.title}" deleted`, {
        description: format(new Date(deletedEvent.start), "MMM d, yyyy"),
        position: "bottom-left"
      });
    }
  };

  const handleEventUpdate = (updatedEvent: CalendarEvent) => {
    onEventUpdate?.(updatedEvent);

    // Show toast notification when an event is updated via drag and drop
    toast(`Event "${updatedEvent.title}" moved`, {
      description: format(new Date(updatedEvent.start), "MMM d, yyyy"),
      position: "bottom-left"
    });
  };

  const viewTitle = useMemo(() => {
    if (view === "month") {
      return format(currentDate, "MMMM yyyy");
    } else if (view === "week") {
      const start = startOfWeek(currentDate, { weekStartsOn: 0 });
      const end = endOfWeek(currentDate, { weekStartsOn: 0 });
      if (isSameMonth(start, end)) {
        return format(start, "MMMM yyyy");
      } else {
        return `${format(start, "MMM")} - ${format(end, "MMM yyyy")}`;
      }
    } else if (view === "day") {
      return (
        <>
          <span className="min-[480px]:hidden" aria-hidden="true">
            {format(currentDate, "MMM d, yyyy")}
          </span>
          <span className="max-[479px]:hidden min-md:hidden" aria-hidden="true">
            {format(currentDate, "MMMM d, yyyy")}
          </span>
          <span className="max-md:hidden">{format(currentDate, "EEE MMMM d, yyyy")}</span>
        </>
      );
    } else if (view === "agenda") {
      // Show the month range for agenda view
      const start = currentDate;
      const end = addDays(currentDate, AgendaDaysToShow - 1);

      if (isSameMonth(start, end)) {
        return format(start, "MMMM yyyy");
      } else {
        return `${format(start, "MMM")} - ${format(end, "MMM yyyy")}`;
      }
    } else {
      return format(currentDate, "MMMM yyyy");
    }
  }, [currentDate, view]);

  return (
    <div
      className="flex min-h-[calc(100vh-var(--header-height)-3rem)] flex-col rounded-lg border has-data-[slot=month-view]:flex-1 overflow-hidden"
      style={
        {
          "--event-height": `${EventHeight}px`,
          "--event-gap": `${EventGap}px`,
          "--week-cells-height": `${WeekCellsHeight}px`
        } as React.CSSProperties
      }>
      <CalendarDndProvider onEventUpdate={handleEventUpdate}>
        <div className={cn("flex flex-wrap items-center justify-between gap-2 p-2 sm:p-4", className)}>
          <div className="flex items-center gap-1 sm:gap-4">
            <Button
              variant="outline"
              className="max-[479px]:aspect-square max-[479px]:p-0!"
              onClick={handleToday}>
              <RiCalendarCheckLine className="min-[480px]:hidden" size={16} aria-hidden="true" />
              <span className="max-[479px]:sr-only">Today</span>
            </Button>
            <div className="flex items-center sm:gap-2">
              <Button variant="ghost" size="icon" onClick={handlePrevious} aria-label="Previous">
                <ChevronLeftIcon size={16} aria-hidden="true" />
              </Button>
              <Button variant="ghost" size="icon" onClick={handleNext} aria-label="Next">
                <ChevronRightIcon size={16} aria-hidden="true" />
              </Button>
            </div>
            <Popover open={gotoOpen} onOpenChange={setGotoOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon" className="max-[479px]:h-8 max-[479px]:w-8">
                  <CalendarIcon size={16} aria-hidden="true" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-3" align="start">
                <div className="space-y-3">
                  <div className="flex rounded-md border p-0.5">
                    <button
                      type="button"
                      onClick={() => setGotoMode("date")}
                      className={cn(
                        "flex-1 rounded-sm px-3 py-1 text-xs font-medium transition-colors",
                        gotoMode === "date"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}>
                      Date
                    </button>
                    <button
                      type="button"
                      onClick={() => setGotoMode("week")}
                      className={cn(
                        "flex-1 rounded-sm px-3 py-1 text-xs font-medium transition-colors",
                        gotoMode === "week"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}>
                      Semaine
                    </button>
                    <button
                      type="button"
                      onClick={() => setGotoMode("month")}
                      className={cn(
                        "flex-1 rounded-sm px-3 py-1 text-xs font-medium transition-colors",
                        gotoMode === "month"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}>
                      Mois
                    </button>
                  </div>

                  {gotoMode === "date" && (
                    <div className="space-y-2">
                      <Input
                        type="date"
                        value={gotoDate}
                        onChange={(e) => setGotoDate(e.target.value)}
                        className="text-sm"
                      />
                      <Button className="w-full" size="sm" onClick={handleGoto} disabled={!gotoDate}>
                        Aller
                      </Button>
                    </div>
                  )}

                  {gotoMode === "week" && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 space-y-1">
                          <label className="text-xs text-muted-foreground">Semaine</label>
                          <Input
                            type="number"
                            min={1}
                            max={53}
                            value={gotoWeek}
                            onChange={(e) => setGotoWeek(e.target.value)}
                            className="text-sm"
                          />
                        </div>
                        <div className="flex-1 space-y-1">
                          <label className="text-xs text-muted-foreground">Année</label>
                          <Select value={gotoYear} onValueChange={setGotoYear}>
                            <SelectTrigger className="text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: 11 }, (_, i) => {
                                const y = new Date().getFullYear() - 5 + i;
                                return (
                                  <SelectItem key={y} value={String(y)}>
                                    {y}
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <Button className="w-full" size="sm" onClick={handleGoto} disabled={!gotoWeek || !gotoYear}>
                        Aller
                      </Button>
                    </div>
                  )}

                  {gotoMode === "month" && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 space-y-1">
                          <label className="text-xs text-muted-foreground">Mois</label>
                          <Select value={gotoMonth} onValueChange={setGotoMonth}>
                            <SelectTrigger className="text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: 12 }, (_, i) => (
                                <SelectItem key={i + 1} value={String(i + 1)}>
                                  {format(new Date(2000, i, 1), "MMMM")}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex-1 space-y-1">
                          <label className="text-xs text-muted-foreground">Année</label>
                          <Select value={gotoMonthYear} onValueChange={setGotoMonthYear}>
                            <SelectTrigger className="text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: 11 }, (_, i) => {
                                const y = new Date().getFullYear() - 5 + i;
                                return (
                                  <SelectItem key={y} value={String(y)}>
                                    {y}
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <Button className="w-full" size="sm" onClick={handleGoto} disabled={!gotoMonth || !gotoMonthYear}>
                        Aller
                      </Button>
                    </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>
            <h2 className="text-sm font-semibold sm:text-lg md:text-xl">{viewTitle}</h2>
          </div>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-1.5 max-[479px]:h-8">
                  <span>
                    <span className="min-[480px]:hidden" aria-hidden="true">
                      {view.charAt(0).toUpperCase()}
                    </span>
                    <span className="max-[479px]:sr-only">
                      {view.charAt(0).toUpperCase() + view.slice(1)}
                    </span>
                  </span>
                  <ChevronDownIcon className="-me-1 opacity-60" size={16} aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-32">
                <DropdownMenuItem onClick={() => setView("month")}>
                  Month <DropdownMenuShortcut>M</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView("week")}>
                  Week <DropdownMenuShortcut>W</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView("day")}>
                  Day <DropdownMenuShortcut>D</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView("agenda")}>
                  Agenda <DropdownMenuShortcut>A</DropdownMenuShortcut>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <CalendarSettingsDialog />
            <ImportCalendarDialog onEventAdd={onEventAdd} existingEvents={events} />
            <Popover open={exportOpen} onOpenChange={setExportOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 max-[479px]:aspect-square max-[479px]:p-0!"
                  disabled={events.length === 0}>
                  <CalendarRangeIcon className="opacity-60 sm:-ms-1" size={16} aria-hidden="true" />
                  <span className="max-sm:sr-only">Exporter</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-72 p-4" align="end">
                <p className="text-sm font-medium mb-3">Exporter en .ics</p>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Du</label>
                    <div className="flex gap-2">
                      <Input
                        type="date"
                        value={exportFrom}
                        onChange={(e) => setExportFrom(e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        type="time"
                        value={exportFromTime}
                        onChange={(e) => setExportFromTime(e.target.value)}
                        className="w-24"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Au</label>
                    <div className="flex gap-2">
                      <Input
                        type="date"
                        value={exportTo}
                        min={exportFrom}
                        onChange={(e) => setExportTo(e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        type="time"
                        value={exportToTime}
                        onChange={(e) => setExportToTime(e.target.value)}
                        className="w-24"
                      />
                    </div>
                  </div>
                  <Button className="w-full" size="sm" onClick={handleExport} disabled={!exportFrom || !exportTo}>
                    <DownloadIcon size={14} className="mr-1.5 opacity-70" />
                    Télécharger
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
            <Button
              className="max-[479px]:aspect-square max-[479px]:p-0!"
              size="sm"
              onClick={() => {
                setSelectedEvent(null); // Ensure we're creating a new event
                setIsEventDialogOpen(true);
              }}>
              <PlusIcon className="opacity-60 sm:-ms-1" size={16} aria-hidden="true" />
              <span className="max-sm:sr-only">New event</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-1 flex-col">
          {view === "month" && (
            <MonthView
              currentDate={currentDate}
              events={events}
              onEventSelect={handleEventSelect}
              onEventCreate={handleEventCreate}
            />
          )}
          {view === "week" && (
            <WeekView
              currentDate={currentDate}
              events={events}
              onEventSelect={handleEventSelect}
              onEventCreate={handleEventCreate}
            />
          )}
          {view === "day" && (
            <DayView
              currentDate={currentDate}
              events={events}
              onEventSelect={handleEventSelect}
              onEventCreate={handleEventCreate}
            />
          )}
          {view === "agenda" && (
            <AgendaView
              currentDate={currentDate}
              events={events}
              onEventSelect={handleEventSelect}
            />
          )}
        </div>

        <EventDialog
          event={selectedEvent}
          isOpen={isEventDialogOpen}
          onClose={() => {
            setIsEventDialogOpen(false);
            setSelectedEvent(null);
          }}
          onSave={handleEventSave}
          onDelete={handleEventDelete}
        />
      </CalendarDndProvider>
    </div>
  );
}
