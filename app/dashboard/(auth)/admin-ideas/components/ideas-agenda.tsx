"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CalendarIcon,
  LightbulbIcon,
  ClockIcon,
  EyeIcon,
  HeartIcon,
  MessageSquareIcon,
  StarIcon,
  ArrowUpRightIcon,
  SparklesIcon,
  FilterIcon,
  TrendingUpIcon,
  ZapIcon,
  CalendarDaysIcon,
  LayoutGridIcon,
  ListIcon,
  UserIcon,
  FlagIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  statusConfig,
  categoryConfig,
  targetConfig,
  type AdminIdea,
  type IdeaStatus,
} from "./ideas-shared-data";
import { useAdminIdeasList } from "@/hooks/use-admin-ideas";
import { adaptIdea, type AdaptedIdea } from "./adapt-idea";

// Project an AdaptedIdea (the live-API view-model) onto the legacy AdminIdea
// shape that this calendar view was written against. Only the fields the
// calendar actually reads are filled; the rest stay safe defaults.
function toAdminIdea(a: AdaptedIdea): AdminIdea {
  return {
    id: a.id,
    title: a.title,
    summary: a.summary,
    author: a.author,
    authorEmail: a.authorEmail ?? "",
    authorInitials: a.authorInitials,
    category: a.category,
    tags: a.tags,
    status: a.status,
    votes: a.votes,
    comments: a.comments,
    views: a.views,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt ?? a.createdAt,
    adminResponse: a.adminResponse ?? null,
    assignedTo: a.assignedTo ?? null,
    featured: a.featured,
    flagged: a.flagged,
    target: a.target,
    countries: a.countries,
    content: a.content,
    categories: a.categories,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const MONTHS_FR = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const DAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function getDaysInMonth(year: number, month: number) { return new Date(year, month + 1, 0).getDate(); }
function getFirstDayOfMonth(year: number, month: number) { const d = new Date(year, month, 1).getDay(); return d === 0 ? 6 : d - 1; }

function parseDate(dateStr: string): Date | null {
  const monthMap: Record<string, number> = { "jan": 0, "fév": 1, "feb": 1, "mar": 2, "avr": 3, "apr": 3, "mai": 4, "may": 4, "juin": 5, "jun": 5, "juil": 6, "jul": 6, "aoû": 7, "aug": 7, "sep": 8, "oct": 9, "nov": 10, "déc": 11, "dec": 11 };
  const parts = dateStr.toLowerCase().split(" ");
  if (parts.length >= 3) { const day = parseInt(parts[0]); const mk = parts[1].slice(0, 3); const year = parseInt(parts[2]); if (!isNaN(day) && !isNaN(year) && monthMap[mk] !== undefined) return new Date(year, monthMap[mk], day); }
  const d = new Date(dateStr); return isNaN(d.getTime()) ? null : d;
}

function getIdeasWithDates(sourceIdeas: AdminIdea[]): (AdminIdea & { calendarDate: Date })[] {
  const now = new Date();
  return sourceIdeas.map((idea, i) => {
    let calDate: Date;
    if (idea.publishDate) { const p = parseDate(idea.publishDate); calDate = p || new Date(now.getFullYear(), now.getMonth(), 10 + i); }
    else if (idea.createdAt) { const p = parseDate(idea.createdAt); calDate = p || new Date(now.getFullYear(), now.getMonth(), 5 + i * 2); }
    else calDate = new Date(now.getFullYear(), now.getMonth(), 5 + i * 2);
    return { ...idea, calendarDate: calDate };
  });
}

const statusDotColors: Record<IdeaStatus, string> = { nouvelle: "bg-blue-500", en_cours: "bg-amber-500", planifiee: "bg-purple-500", realisee: "bg-emerald-500", rejetee: "bg-red-500" };
const statusDotRing: Record<IdeaStatus, string> = { nouvelle: "ring-blue-500/30", en_cours: "ring-amber-500/30", planifiee: "ring-purple-500/30", realisee: "ring-emerald-500/30", rejetee: "ring-red-500/30" };

// Heatmap intensity
function getHeatColor(count: number): string {
  if (count === 0) return "";
  if (count === 1) return "bg-violet-500/5";
  if (count === 2) return "bg-violet-500/10";
  if (count <= 4) return "bg-violet-500/15";
  return "bg-violet-500/25";
}

// ═══════════════════════════════════════════════════════════════════════════════

export function IdeasAgenda({ onViewIdea }: { onViewIdea: (id: string) => void }) {
  // Fetch live ideas directly — no more prop drilling from a mock-seeded
  // parent. The hook caches in-component, so re-mounts during tab switches
  // are cheap.
  const list = useAdminIdeasList({ sort_by: "most_recent", page: 1, size: 100 });
  const sourceIdeas: AdminIdea[] = useMemo(
    () => (list.data?.items ?? []).map(adaptIdea).map(toAdminIdea),
    [list.data],
  );
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [selectedDay, setSelectedDay] = useState<number | null>(new Date().getDate());
  const [statusFilter, setStatusFilter] = useState<IdeaStatus | "all">("all");
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const now = new Date(); const day = now.getDay(); return new Date(now.getFullYear(), now.getMonth(), now.getDate() - (day === 0 ? 6 : day - 1));
  });

  const ideasWithDates = useMemo(() => getIdeasWithDates(sourceIdeas), [sourceIdeas]);
  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
  const today = new Date();
  const isCurrentMonth = today.getMonth() === currentMonth && today.getFullYear() === currentYear;

  const monthIdeas = useMemo(() =>
    ideasWithDates.filter(i => i.calendarDate.getMonth() === currentMonth && i.calendarDate.getFullYear() === currentYear)
      .filter(i => statusFilter === "all" || i.status === statusFilter),
    [ideasWithDates, currentMonth, currentYear, statusFilter]);

  const dayIdeas = useMemo(() => selectedDay ? monthIdeas.filter(i => i.calendarDate.getDate() === selectedDay) : [], [monthIdeas, selectedDay]);

  const ideasByDay = useMemo(() => {
    const map: Record<number, (AdminIdea & { calendarDate: Date })[]> = {};
    monthIdeas.forEach(i => { const d = i.calendarDate.getDate(); if (!map[d]) map[d] = []; map[d].push(i); });
    return map;
  }, [monthIdeas]);

  // Week view ideas
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(currentWeekStart); d.setDate(d.getDate() + i);
      const dayIdeasList = ideasWithDates.filter(idea => idea.calendarDate.toDateString() === d.toDateString())
        .filter(i => statusFilter === "all" || i.status === statusFilter);
      return { date: d, ideas: dayIdeasList };
    });
  }, [currentWeekStart, ideasWithDates, statusFilter]);

  const maxIdeasInDay = useMemo(() => Math.max(1, ...Object.values(ideasByDay).map(arr => arr.length)), [ideasByDay]);
  const totalThisMonth = monthIdeas.length;
  const plannedThisMonth = monthIdeas.filter(i => i.status === "planifiee").length;
  const newThisMonth = monthIdeas.filter(i => i.status === "nouvelle").length;
  const inProgressThisMonth = monthIdeas.filter(i => i.status === "en_cours").length;

  const prevMonth = useCallback(() => { if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(y => y - 1); } else setCurrentMonth(m => m - 1); setSelectedDay(null); }, [currentMonth]);
  const nextMonth = useCallback(() => { if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(y => y + 1); } else setCurrentMonth(m => m + 1); setSelectedDay(null); }, [currentMonth]);
  const prevWeek = useCallback(() => setCurrentWeekStart(d => { const n = new Date(d); n.setDate(n.getDate() - 7); return n; }), []);
  const nextWeek = useCallback(() => setCurrentWeekStart(d => { const n = new Date(d); n.setDate(n.getDate() + 7); return n; }), []);
  const goToToday = useCallback(() => {
    setCurrentMonth(today.getMonth()); setCurrentYear(today.getFullYear()); setSelectedDay(today.getDate());
    const day = today.getDay(); setCurrentWeekStart(new Date(today.getFullYear(), today.getMonth(), today.getDate() - (day === 0 ? 6 : day - 1)));
  }, []);

  return (
    <div className="space-y-5">

      {/* ── Stats bar with animated counters ── */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: "Ce mois", value: totalThisMonth, icon: CalendarIcon, color: "text-violet-500", bg: "bg-violet-500/10", gradient: "from-violet-500 to-purple-500" },
          { label: "Planifiées", value: plannedThisMonth, icon: ClockIcon, color: "text-purple-500", bg: "bg-purple-500/10", gradient: "from-purple-500 to-indigo-500" },
          { label: "En cours", value: inProgressThisMonth, icon: ZapIcon, color: "text-amber-500", bg: "bg-amber-500/10", gradient: "from-amber-500 to-orange-500" },
          { label: "Nouvelles", value: newThisMonth, icon: SparklesIcon, color: "text-blue-500", bg: "bg-blue-500/10", gradient: "from-blue-500 to-cyan-500" },
          { label: "Aujourd'hui", value: isCurrentMonth ? (ideasByDay[today.getDate()]?.length || 0) : 0, icon: StarIcon, color: "text-amber-500", bg: "bg-amber-500/10", gradient: "from-amber-400 to-yellow-500" },
        ].map((s, si) => (
          <div key={s.label}>
            <Card className="border-border/50 overflow-hidden group hover:shadow-lg transition-all">
              <div className={`h-0.5 bg-gradient-to-r ${s.gradient}`} />
              <CardContent className="p-4 flex items-center gap-3">
                <motion.div whileHover={{ rotate: 10, scale: 1.1 }} className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.bg} flex-shrink-0`}>
                  <s.icon className={`h-5 w-5 ${s.color}`} />
                </motion.div>
                <div>
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-[10px] text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>

      {/* ── Controls: Filter + View mode + Today ── */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <FilterIcon className="h-3.5 w-3.5 text-muted-foreground" />
          {(["all", "nouvelle", "en_cours", "planifiee", "realisee", "rejetee"] as const).map(s => {
            const config = s === "all" ? { label: "Toutes", dot: "bg-foreground" } : statusConfig[s];
            const count = s === "all" ? totalThisMonth : monthIdeas.filter(i => i.status === s).length;
            return (
              <motion.button key={s} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                onClick={() => setStatusFilter(s)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all ${statusFilter === s
                  ? "bg-foreground text-background shadow-sm"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}>
                <span className={`h-2 w-2 rounded-full ${config.dot}`} />
                {config.label}
                <span className="text-[9px] opacity-60">{count}</span>
              </motion.button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="text-xs h-7 gap-1" onClick={goToToday}>
            <CalendarDaysIcon className="h-3 w-3" /> Aujourd&apos;hui
          </Button>
          <div className="flex items-center rounded-lg border border-border/60 bg-muted/20 p-0.5">
            <button onClick={() => setViewMode("month")}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-medium transition-all ${viewMode === "month" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}>
              <LayoutGridIcon className="h-3 w-3" /> Mois
            </button>
            <button onClick={() => setViewMode("week")}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-medium transition-all ${viewMode === "week" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}>
              <ListIcon className="h-3 w-3" /> Semaine
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-5">

        {/* ══ CALENDAR ═══════════════════════════════════════════════ */}
        <Card className="border-border/50 overflow-hidden">
          <CardContent className="p-0">
            {/* Month header */}
            <div className="flex items-center justify-between px-5 py-4 border-b bg-gradient-to-r from-violet-500/5 via-transparent to-pink-500/5">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={viewMode === "month" ? prevMonth : prevWeek}>
                <ChevronLeftIcon className="h-4 w-4" />
              </Button>
              <motion.div key={`${currentMonth}-${currentYear}`} initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-center">
                <h2 className="text-lg font-bold">{viewMode === "month" ? `${MONTHS_FR[currentMonth]} ${currentYear}` : `Semaine du ${currentWeekStart.getDate()} ${MONTHS_FR[currentWeekStart.getMonth()]}`}</h2>
                <p className="text-[10px] text-muted-foreground">{viewMode === "month" ? `${totalThisMonth} idée${totalThisMonth > 1 ? "s" : ""} ce mois` : `${weekDays.reduce((a, d) => a + d.ideas.length, 0)} idées cette semaine`}</p>
              </motion.div>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={viewMode === "month" ? nextMonth : nextWeek}>
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </div>

            <AnimatePresence mode="wait">
              {viewMode === "month" ? (
                <motion.div key="month" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {/* Day headers */}
                  <div className="grid grid-cols-7 border-b">
                    {DAYS_FR.map(d => (
                      <div key={d} className="py-2.5 text-center text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{d}</div>
                    ))}
                  </div>

                  {/* Calendar grid */}
                  <div className="grid grid-cols-7">
                    {Array.from({ length: firstDay }).map((_, i) => (
                      <div key={`e-${i}`} className="h-[88px] border-b border-r border-border/20 bg-muted/5" />
                    ))}
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                      const day = i + 1;
                      const dayList = ideasByDay[day] || [];
                      const isToday = isCurrentMonth && day === today.getDate();
                      const isSelected = selectedDay === day;
                      const isHovered = hoveredDay === day;
                      const heatBg = getHeatColor(dayList.length);
                      const intensity = dayList.length / maxIdeasInDay;

                      return (
                        <motion.button key={day}
                          onMouseEnter={() => setHoveredDay(day)} onMouseLeave={() => setHoveredDay(null)}
                          onClick={() => setSelectedDay(selectedDay === day ? null : day)}
                          className={`relative h-[88px] border-b border-r border-border/20 p-1.5 text-left transition-all ${heatBg} ${
                            isSelected ? "ring-2 ring-violet-500/40 ring-inset bg-violet-500/10" :
                            isHovered ? "bg-violet-500/5" : ""}`}>

                          {/* Intensity bar left */}
                          {dayList.length > 0 && (
                            <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full overflow-hidden">
                              <motion.div initial={{ height: 0 }} animate={{ height: `${intensity * 100}%` }} transition={{ duration: 0.5, delay: i * 0.02 }}
                                className="absolute bottom-0 w-full rounded-full bg-gradient-to-t from-violet-500 to-pink-400" />
                            </div>
                          )}

                          {/* Day number */}
                          <div className="flex items-center justify-between">
                            <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                              isToday ? "bg-violet-500 text-white font-bold shadow-lg shadow-violet-500/30" :
                              isSelected ? "bg-violet-500/20 text-violet-600 font-bold" :
                              "text-foreground/70"}`}>
                              {day}
                            </span>
                            {dayList.length > 0 && (
                              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: i * 0.015 }}
                                className="flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-500 px-1 text-[7px] font-bold text-white">
                                {dayList.length}
                              </motion.span>
                            )}
                          </div>

                          {/* Today pulse */}
                          {isToday && (
                            <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }} transition={{ duration: 2, repeat: Infinity }}
                              className="absolute top-1.5 left-1.5 h-6 w-6 rounded-full bg-violet-500/20" />
                          )}

                          {/* Idea dots with ring */}
                          {dayList.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-[3px]">
                              {dayList.slice(0, 5).map((idea, ii) => (
                                <motion.div key={idea.id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: ii * 0.04 + i * 0.01 }}
                                  className={`h-2.5 w-2.5 rounded-full ring-1 ${statusDotColors[idea.status]} ${statusDotRing[idea.status]}`}
                                  title={idea.title} />
                              ))}
                              {dayList.length > 5 && <span className="text-[7px] text-muted-foreground font-bold ml-0.5">+{dayList.length - 5}</span>}
                            </div>
                          )}

                          {/* Hover preview tooltip */}
                          <AnimatePresence>
                            {isHovered && dayList.length > 0 && !isSelected && (
                              <motion.div initial={{ opacity: 0, y: 5, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                                className="absolute z-30 left-1/2 -translate-x-1/2 top-full mt-1 w-48 rounded-xl border bg-background shadow-xl p-2.5 pointer-events-none">
                                {dayList.slice(0, 3).map(idea => (
                                  <div key={idea.id} className="flex items-center gap-1.5 py-1">
                                    <span className={`h-2 w-2 rounded-full flex-shrink-0 ${statusDotColors[idea.status]}`} />
                                    <span className="text-[9px] font-medium truncate">{idea.title}</span>
                                  </div>
                                ))}
                                {dayList.length > 3 && <p className="text-[8px] text-muted-foreground text-center mt-1">+{dayList.length - 3} autres</p>}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.button>
                      );
                    })}
                    {Array.from({ length: (7 - (firstDay + daysInMonth) % 7) % 7 }).map((_, i) => (
                      <div key={`a-${i}`} className="h-[88px] border-b border-r border-border/20 bg-muted/5" />
                    ))}
                  </div>
                </motion.div>
              ) : (
                /* ══ WEEK VIEW ═══════════════════════════════════════════ */
                <motion.div key="week" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="divide-y">
                  {weekDays.map((wd, wi) => {
                    const isToday = wd.date.toDateString() === today.toDateString();
                    return (
                      <motion.div key={wi} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: wi * 0.05 }}
                        className={`flex gap-4 p-4 ${isToday ? "bg-violet-500/5" : "hover:bg-muted/20"} transition-all`}>
                        {/* Day column */}
                        <div className="w-16 flex flex-col items-center flex-shrink-0">
                          <span className="text-[10px] text-muted-foreground uppercase">{DAYS_FR[wi]}</span>
                          <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold mt-1 ${isToday ? "bg-violet-500 text-white shadow-lg shadow-violet-500/30" : "text-foreground/70"}`}>
                            {wd.date.getDate()}
                          </span>
                          {isToday && <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.5, repeat: Infinity }} className="text-[8px] text-violet-500 font-semibold mt-0.5">Aujourd&apos;hui</motion.span>}
                        </div>
                        {/* Ideas */}
                        <div className="flex-1 space-y-2 min-h-[60px]">
                          {wd.ideas.length > 0 ? wd.ideas.map((idea, ii) => {
                            const st = statusConfig[idea.status];
                            const cat = categoryConfig[idea.category];
                            return (
                              <motion.div key={idea.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: wi * 0.05 + ii * 0.03 }}
                                className="flex items-center gap-3 rounded-xl border border-border/40 p-2.5 hover:shadow-md hover:border-violet-500/20 transition-all cursor-pointer group"
                                onClick={() => { setSelectedDay(wd.date.getDate()); setCurrentMonth(wd.date.getMonth()); setCurrentYear(wd.date.getFullYear()); onViewIdea(idea.id); }}>
                                <div className={`h-2 w-2 rounded-full flex-shrink-0 ring-2 ${statusDotColors[idea.status]} ${statusDotRing[idea.status]}`} />
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-semibold truncate group-hover:text-violet-600 transition-colors">{idea.title}</p>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <Badge className={`${st.bg} ${st.color} text-[7px] h-3.5 px-1`}>{st.label}</Badge>
                                    <Badge variant="outline" className={`${cat.bg} ${cat.color} text-[7px] h-3.5 px-1`}>{cat.label.split(" ")[0]}</Badge>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 text-[9px] text-muted-foreground">
                                  <span className="flex items-center gap-0.5"><HeartIcon className="h-2.5 w-2.5 text-rose-400" />{idea.votes}</span>
                                  <ArrowUpRightIcon className="h-3 w-3 opacity-0 group-hover:opacity-100 text-violet-500 transition-all" />
                                </div>
                              </motion.div>
                            );
                          }) : (
                            <div className="flex items-center justify-center h-full">
                              <p className="text-[10px] text-muted-foreground/40">Aucune idée</p>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Legend */}
            <div className="flex items-center justify-between px-5 py-3 border-t bg-muted/5">
              <div className="flex items-center gap-4">
                {(["nouvelle", "en_cours", "planifiee", "realisee", "rejetee"] as IdeaStatus[]).map(s => (
                  <span key={s} className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
                    <span className={`h-2 w-2 rounded-full ring-1 ${statusDotColors[s]} ${statusDotRing[s]}`} />
                    {statusConfig[s].label}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1 text-[8px] text-muted-foreground/50">
                <span className="w-3 h-3 rounded bg-violet-500/5" /> faible
                <span className="w-3 h-3 rounded bg-violet-500/15" /> moyen
                <span className="w-3 h-3 rounded bg-violet-500/25" /> dense
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ══ SIDEBAR ════════════════════════════════════════════════ */}
        <div className="space-y-4">
          {/* Selected day detail */}
          <Card className={`border-border/50 overflow-hidden transition-all ${selectedDay ? "border-violet-500/30 shadow-lg shadow-violet-500/5" : ""}`}>
            <div className={`h-1 ${selectedDay ? "bg-gradient-to-r from-violet-500 via-pink-500 to-violet-500" : "bg-muted"}`} />
            <CardContent className="p-4">
              {selectedDay ? (
                <div>
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3 mb-4">
                    <motion.div whileHover={{ rotate: 5 }} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 shadow-lg shadow-violet-500/20">
                      <span className="text-lg font-bold text-white">{selectedDay}</span>
                    </motion.div>
                    <div>
                      <p className="text-sm font-bold">{selectedDay} {MONTHS_FR[currentMonth]} {currentYear}</p>
                      <p className="text-[10px] text-muted-foreground">{dayIdeas.length} idée{dayIdeas.length > 1 ? "s" : ""}</p>
                    </div>
                  </motion.div>

                  {dayIdeas.length > 0 ? (
                    <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                      <AnimatePresence>
                        {dayIdeas.map((idea, ii) => {
                          const st = statusConfig[idea.status]; const cat = categoryConfig[idea.category];
                          return (
                            <motion.div key={idea.id} initial={{ opacity: 0, x: 15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: ii * 0.06, type: "spring" }}
                              className="rounded-xl border border-border/50 p-3 hover:shadow-md hover:border-violet-500/20 transition-all cursor-pointer group"
                              onClick={() => onViewIdea(idea.id)}>
                              <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                                <Badge className={`${st.bg} ${st.color} text-[8px] h-4 gap-0.5`}><span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} /> {st.label}</Badge>
                                <Badge variant="outline" className={`${cat.bg} ${cat.color} text-[8px] h-4`}>{cat.label}</Badge>
                                {idea.target && <Badge variant="outline" className={`${targetConfig[idea.target].bg} ${targetConfig[idea.target].color} text-[8px] h-4`}>{targetConfig[idea.target].label}</Badge>}
                                {idea.featured && <StarIcon className="h-3 w-3 text-amber-400 fill-amber-400" />}
                              </div>
                              <p className="text-sm font-semibold leading-tight group-hover:text-violet-600 transition-colors">{idea.title}</p>
                              <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">{idea.summary}</p>
                              <div className="flex items-center gap-3 mt-2.5 pt-2 border-t border-border/30">
                                <div className="flex items-center gap-1.5">
                                  <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-[7px] font-bold text-primary">{idea.authorInitials}</div>
                                  <span className="text-[10px] text-muted-foreground">{idea.author}</span>
                                </div>
                                <span className="flex items-center gap-0.5 text-[10px] text-rose-400"><HeartIcon className="h-2.5 w-2.5" />{idea.votes}</span>
                                <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground"><MessageSquareIcon className="h-2.5 w-2.5" />{idea.comments}</span>
                                <ArrowUpRightIcon className="h-3 w-3 text-muted-foreground/30 ml-auto group-hover:text-violet-500 transition-colors" />
                              </div>
                              {idea.countries && idea.countries.length > 0 && (
                                <div className="flex items-center gap-0.5 mt-2">
                                  {idea.countries.slice(0, 5).map(c => {
                                    const cm: Record<string, string> = { fr: "fr", en: "gb", de: "de", es: "es", it: "it", pt: "pt", nl: "nl", pl: "pl" };
                                    return (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img key={c} src={`https://flagcdn.com/16x12/${cm[c] || c}.png`} alt={c} className="h-3 w-4 rounded-[1px] object-cover" />
                                    );
                                  })}
                                  {idea.countries.length > 5 && <span className="text-[8px] text-muted-foreground">+{idea.countries.length - 5}</span>}
                                </div>
                              )}
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 2, repeat: Infinity }}>
                        <LightbulbIcon className="h-8 w-8 text-muted-foreground/15 mx-auto" />
                      </motion.div>
                      <p className="text-xs text-muted-foreground mt-2">Aucune idée ce jour</p>
                      <p className="text-[10px] text-muted-foreground/50 mt-0.5">Les jours avec des idées affichent des dots colorés</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-10">
                  <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ duration: 3, repeat: Infinity }}>
                    <CalendarIcon className="h-10 w-10 text-muted-foreground/15 mx-auto" />
                  </motion.div>
                  <p className="text-sm font-medium text-muted-foreground mt-3">Sélectionnez un jour</p>
                  <p className="text-[10px] text-muted-foreground/50 mt-1">Cliquez sur un jour du calendrier</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming planned */}
          <Card className="border-border/50">
            <CardContent className="p-4">
              <h3 className="text-xs font-semibold mb-3 flex items-center gap-2 uppercase tracking-wider text-muted-foreground">
                <TrendingUpIcon className="h-3.5 w-3.5 text-purple-500" /> Prochaines planifiées
              </h3>
              <div className="space-y-2">
                {monthIdeas.filter(i => i.status === "planifiee").sort((a, b) => a.calendarDate.getTime() - b.calendarDate.getTime()).slice(0, 5).map((idea, ii) => (
                  <motion.div key={idea.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: ii * 0.05 }}
                    className="flex items-center gap-2.5 rounded-lg p-2 hover:bg-muted/30 cursor-pointer transition-all group"
                    onClick={() => { setSelectedDay(idea.calendarDate.getDate()); onViewIdea(idea.id); }}>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10 text-[10px] font-bold text-purple-500 flex-shrink-0">
                      {idea.calendarDate.getDate()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate group-hover:text-violet-600 transition-colors">{idea.title}</p>
                      <p className="text-[9px] text-muted-foreground">{idea.author}</p>
                    </div>
                    <HeartIcon className="h-3 w-3 text-rose-300" />
                    <span className="text-[9px] text-muted-foreground">{idea.votes}</span>
                  </motion.div>
                ))}
                {monthIdeas.filter(i => i.status === "planifiee").length === 0 && (
                  <p className="text-[10px] text-muted-foreground text-center py-3">Aucune planifiée ce mois</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Top contributors */}
          <Card className="border-border/50">
            <CardContent className="p-4">
              <h3 className="text-xs font-semibold mb-3 flex items-center gap-2 uppercase tracking-wider text-muted-foreground">
                <UserIcon className="h-3.5 w-3.5 text-blue-500" /> Top contributeurs
              </h3>
              <div className="space-y-2">
                {(() => {
                  const authorMap: Record<string, { count: number; votes: number; initials: string }> = {};
                  monthIdeas.forEach(i => {
                    if (!authorMap[i.author]) authorMap[i.author] = { count: 0, votes: 0, initials: i.authorInitials };
                    authorMap[i.author].count++; authorMap[i.author].votes += i.votes;
                  });
                  return Object.entries(authorMap).sort((a, b) => b[1].count - a[1].count).slice(0, 5).map(([name, data], i) => (
                    <motion.div key={name} initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-2.5">
                      <span className={`text-[9px] font-bold w-4 text-center ${i === 0 ? "text-amber-500" : "text-muted-foreground/40"}`}>{i === 0 ? "🥇" : i + 1}</span>
                      <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[8px] font-bold text-primary">{data.initials}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-medium truncate">{name}</p>
                      </div>
                      <span className="text-[9px] text-muted-foreground">{data.count} idées</span>
                      <span className="text-[9px] text-rose-400 flex items-center gap-0.5"><HeartIcon className="h-2.5 w-2.5" />{data.votes}</span>
                    </motion.div>
                  ));
                })()}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
