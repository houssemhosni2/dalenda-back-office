"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  VideoIcon,
  CalendarClockIcon,
  SparklesIcon,
  PhoneIcon,
  PlayCircleIcon,
  ClockIcon,
  CheckIcon,
  StarIcon,
  SendIcon,
  XIcon,
  Wand2Icon,
  ChevronRightIcon,
  RadioIcon,
  MicIcon,
  HeartIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  CircleDotIcon,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  MEETING_FORMATS,
  SUPPORT_AGENTS,
  UPCOMING_MEETINGS,
  TIMELINE_BLOCKS,
  SMART_SLOTS,
  LIVE_NOW,
  LIVE_AGENTS_NOW,
  AI_PREP_BY_MEETING,
  MOODS,
  RECORDINGS,
  ACCOUNT_STATS,
  type MeetingFormat,
  type SupportAgent,
  type ScheduledMeeting,
  type Recording,
  type SmartSlot,
  type MoodId,
} from "./reunions-data";
import { MeetingRoom } from "./meeting-room";
import {
  MeshBackdrop,
  CursorGlow,
  SectionReveal,
  useTimeGreeting,
  useTiltHover,
  MagneticBtn,
  AnimatedBorder,
  Shimmer,
  HeartbeatDot,
  SparkleField,
} from "./reunions-fx";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function agentById(id: string): SupportAgent {
  return SUPPORT_AGENTS.find((a) => a.id === id) ?? SUPPORT_AGENTS[0];
}

/** Format a duration in minutes as "1h 24min" / "23 min". */
function formatDuration(mins: number): string {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

/** Live countdown — re-renders every second. */
function useNowTick(intervalMs = 1000) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
}

// ─── A tiny confetti burst (no dep, pure CSS particles) ─────────────────────

function ConfettiBurst({ trigger }: { trigger: number }) {
  // Reset particle keys every trigger so the animation re-runs.
  const particles = useMemo(() => {
    return Array.from({ length: 26 }, (_, i) => ({
      key: `${trigger}-${i}`,
      left: 50 + (Math.cos((i / 26) * Math.PI * 2) * 30 + (i % 5 - 2) * 4),
      dx: Math.cos((i / 26) * Math.PI * 2) * (60 + (i % 7) * 8),
      dy: -40 - Math.sin((i / 26) * Math.PI * 2) * 60 - (i % 4) * 8,
      rot: (i * 47) % 360,
      hue: (i * 360) / 26,
      delay: (i % 5) * 0.02,
    }));
  }, [trigger]);

  if (!trigger) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">
      {particles.map((p) => (
        <motion.span
          key={p.key}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
          animate={{ x: p.dx, y: p.dy + 280, opacity: 0, rotate: p.rot, scale: 0.6 }}
          transition={{ duration: 1.4, delay: p.delay, ease: [0.22, 1, 0.36, 1] }}
          className="absolute h-2.5 w-2.5 rounded-sm"
          style={{
            left: `${p.left}%`,
            top: "60%",
            background: `hsl(${p.hue} 90% 60%)`,
          }}
        />
      ))}
    </div>
  );
}

// ─── Animated sound-bar trio (used on "in call" indicators) ─────────────────

function SoundBars({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-end gap-0.5", className)} aria-hidden>
      {[0.35, 0.7, 0.45].map((delay, i) => (
        <motion.span
          key={i}
          className="block w-0.5 rounded-full bg-current"
          animate={{ height: ["35%", "100%", "60%", "85%", "35%"] }}
          transition={{ duration: 1.2, repeat: Infinity, delay, ease: "easeInOut" }}
          style={{ height: "60%" }}
        />
      ))}
    </span>
  );
}

// ─── Circular confidence meter (used on smart slots) ─────────────────────────

function ConfidenceRing({ value, size = 36 }: { value: number; size?: number }) {
  // value 0..1
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  const dash = c * value;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} className="fill-none stroke-muted" strokeWidth={3} />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        className="fill-none stroke-emerald-500"
        strokeWidth={3}
        strokeLinecap="round"
        initial={{ strokeDasharray: `0 ${c}` }}
        animate={{ strokeDasharray: `${dash} ${c}` }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

// ─── Section : Live ribbon ──────────────────────────────────────────────────

function LiveNowRibbon() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-r from-emerald-500/[0.04] via-teal-500/[0.06] to-emerald-500/[0.04] px-4 py-3 backdrop-blur-sm"
    >
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <HeartbeatDot color="bg-emerald-500" />
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            En direct maintenant
          </span>
          <span className="text-[10px] text-emerald-600/80">·</span>
          <span className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">{LIVE_NOW.length} appels</span>
        </div>

        <div className="flex flex-1 items-center gap-3 overflow-x-auto scrollbar-none">
          {LIVE_NOW.map((blip, i) => {
            const agent = agentById(blip.agentId);
            return (
              <motion.div
                key={blip.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.08 }}
                className="group flex shrink-0 items-center gap-2 rounded-full border border-border/60 bg-background/70 px-2 py-1 transition-shadow hover:shadow-md"
              >
                <Avatar className="h-6 w-6 shrink-0">
                  <AvatarFallback className={cn("text-[9px] font-bold text-white bg-gradient-to-br", agent.accent)}>
                    {agent.initials}
                  </AvatarFallback>
                </Avatar>
                <span className="text-[11px] font-medium">{agent.name.split(" ")[0]}</span>
                <span className="text-[10px] text-muted-foreground">·</span>
                <span className="text-[11px] text-muted-foreground truncate max-w-[120px]">{blip.topic}</span>
                <SoundBars className="ml-1 h-3 text-emerald-500" />
                <span className="text-[10px] tabular-nums text-emerald-600/80">{blip.elapsedMinutes}min</span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Section: Hero — next meeting ───────────────────────────────────────────

function NextMeetingHero({
  meeting,
  onJoin,
  onReschedule,
}: {
  meeting: ScheduledMeeting;
  onJoin: () => void;
  onReschedule: () => void;
}) {
  useNowTick(1000);
  const agent = agentById(meeting.agentId);
  const format = MEETING_FORMATS.find((f) => f.id === meeting.formatId) ?? MEETING_FORMATS[1];
  const minutes = meeting.startsInMinutes;
  const isStartingSoon = minutes > 0 && minutes <= 15;
  const isLive = minutes <= 0;
  const isFar = minutes > 60;

  // Countdown breakdown — fall back to "Maintenant !" when live.
  const display = useMemo(() => {
    if (isLive) return { big: "Maintenant", small: "Rejoins quand tu veux" };
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return { big: `${m} min`, small: "On y est presque" };
    if (h < 24) return { big: `${h}h ${m}min`, small: "Plus tard dans la journée" };
    const d = Math.floor(h / 24);
    return { big: `${d} j`, small: "Garde-le bien au chaud" };
  }, [minutes, isLive]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative h-full overflow-hidden rounded-3xl border border-white/10 shadow-xl"
      style={{
        background: isLive
          ? "linear-gradient(135deg, #0d9488 0%, #14b8a6 35%, #06b6d4 75%, #6366f1 100%)"
          : isStartingSoon
            ? "linear-gradient(135deg, #f59e0b 0%, #f97316 35%, #ef4444 75%, #dc2626 100%)"
            : "linear-gradient(135deg, #4f46e5 0%, #7c3aed 40%, #a855f7 75%, #ec4899 100%)",
      }}
    >
      {/* Floating ambient orbs — breathe slowly to suggest a living surface */}
      <motion.div
        animate={{ x: [0, 18, 0], y: [0, -12, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/15 blur-3xl"
        aria-hidden
      />
      <motion.div
        animate={{ x: [0, -14, 0], y: [0, 10, 0], scale: [1, 1.05, 1] }}
        transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-white/10 blur-3xl"
        aria-hidden
      />

      {/* Pulsing ring when live — adds depth */}
      {isLive && (
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0, 0.35] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeOut" }}
          className="pointer-events-none absolute right-[-8%] top-[-20%] h-[180%] w-[60%] rounded-full bg-white/30 blur-3xl"
          aria-hidden
        />
      )}

      <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
        {/* LEFT — meta + brief */}
        <div className="space-y-5 text-white">
          <div className="flex flex-wrap items-center gap-2">
            {isLive ? (
              <Badge className="gap-1.5 border-white/40 bg-white/20 backdrop-blur-sm text-white hover:bg-white/30">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                </span>
                EN COURS
              </Badge>
            ) : isStartingSoon ? (
              <Badge className="gap-1.5 border-white/40 bg-white/20 text-white hover:bg-white/30">
                <SparklesIcon className="h-3 w-3" />
                COMMENCE BIENTÔT
              </Badge>
            ) : (
              <Badge className="gap-1.5 border-white/30 bg-white/15 text-white hover:bg-white/20">
                <CalendarClockIcon className="h-3 w-3" />
                PROCHAIN RDV
              </Badge>
            )}
            <Badge variant="outline" className="gap-1 border-white/30 bg-white/10 text-white hover:bg-white/20">
              <format.icon className="h-3 w-3" />
              {format.label} · {format.duration}
            </Badge>
            {meeting.tags?.map((tag) => (
              <Badge key={tag} variant="outline" className="border-white/20 bg-white/10 text-[10px] uppercase text-white/80">
                {tag}
              </Badge>
            ))}
          </div>

          <h1 className="max-w-2xl text-2xl font-bold tracking-tight sm:text-3xl">
            {meeting.title}
          </h1>

          {/* Agent line */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar className="h-10 w-10 ring-2 ring-white/40">
                <AvatarFallback className={cn("text-xs font-bold text-white bg-gradient-to-br", agent.accent)}>
                  {agent.initials}
                </AvatarFallback>
              </Avatar>
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white/95" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">{agent.name}</p>
              <p className="text-[11px] text-white/70">{agent.title} · répond en {agent.avgResponseMin} min en moyenne</p>
            </div>
          </div>

          {/* Brief — glassmorphism panel */}
          {meeting.brief && (
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/70 mb-1">Brief envoyé</p>
              <p className="text-sm text-white/95 leading-relaxed">{meeting.brief}</p>
            </div>
          )}

          {/* CTAs — primary is magnetic so it tracks the cursor */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <MagneticBtn strength={14}>
              <Button
                onClick={onJoin}
                size="lg"
                className={cn(
                  "gap-2 bg-white text-foreground hover:bg-white/90 shadow-lg transition-all hover:-translate-y-0.5",
                  (isLive || isStartingSoon) && "animate-pulse-soft",
                )}
              >
                <VideoIcon className="h-4 w-4" />
                {isLive ? "Rejoindre maintenant" : isStartingSoon ? "Rejoindre la salle" : "Tester ma config"}
              </Button>
            </MagneticBtn>
            <Button onClick={onReschedule} variant="outline" className="gap-2 border-white/40 bg-white/10 text-white hover:bg-white/20">
              <CalendarClockIcon className="h-4 w-4" />
              Reprogrammer
            </Button>
          </div>
        </div>

        {/* RIGHT — countdown card */}
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 220 }}
          className={cn(
            "relative shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-white/15 p-5 backdrop-blur-md min-w-[220px]",
            isStartingSoon && "animate-pulse-soft",
          )}
        >
          <div className="text-center text-white">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/70">
              {isLive ? "En direct" : "Commence dans"}
            </p>
            <p className={cn("font-bold tabular-nums", isLive ? "text-3xl mt-1" : "text-4xl mt-1")}>
              {display.big}
            </p>
            <p className="mt-1 text-[11px] text-white/70">{display.small}</p>
            <div className="mt-3 h-px bg-white/20" />
            <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-white/85">
              <ClockIcon className="h-3 w-3" />
              {formatDuration(meeting.durationMinutes)}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Local CSS for the soft pulse */}
      <style jsx>{`
        @keyframes pulse-soft {
          0%, 100% { box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.4); }
          50% { box-shadow: 0 0 0 8px rgba(255, 255, 255, 0); }
        }
        .animate-pulse-soft {
          animation: pulse-soft 2.2s ease-in-out infinite;
        }
      `}</style>
    </motion.div>
  );
}

// ─── Section: Featured agent (right rail) ───────────────────────────────────

function FeaturedAgent({
  agent,
  onBook,
}: {
  agent: SupportAgent;
  onBook: (agentId: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      className="relative h-full overflow-hidden rounded-3xl border bg-background"
    >
      {/* Gradient top — pulses softly */}
      <motion.div
        className={cn("absolute inset-x-0 top-0 h-32 bg-gradient-to-br", agent.accent)}
        animate={{ opacity: [0.85, 1, 0.85] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="absolute inset-x-0 top-0 h-32 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.3),transparent_60%)]" />

      <div className="relative px-5 pt-4 pb-5">
        <Badge variant="outline" className="gap-1 border-white/30 bg-white/20 text-white backdrop-blur-sm hover:bg-white/30">
          <StarIcon className="h-3 w-3 fill-current" />
          AGENT DU JOUR
        </Badge>

        {/* Avatar with breathing halo */}
        <div className="relative mt-6 flex justify-center">
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className={cn("absolute h-24 w-24 rounded-full blur-xl opacity-50 bg-gradient-to-br", agent.accent)}
          />
          <Avatar className="relative h-20 w-20 ring-4 ring-background">
            <AvatarFallback className={cn("text-xl font-bold text-white bg-gradient-to-br", agent.accent)}>
              {agent.initials}
            </AvatarFallback>
          </Avatar>
          <span
            className={cn(
              "absolute right-[calc(50%-46px)] bottom-1 h-4 w-4 rounded-full ring-2 ring-background",
              agent.status === "online" ? "bg-emerald-500" : agent.status === "busy" ? "bg-amber-500" : "bg-slate-400",
            )}
          />
        </div>

        <div className="mt-4 text-center">
          <h3 className="text-lg font-bold tracking-tight">{agent.name}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{agent.title}</p>
        </div>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground italic px-2">
          « {agent.bio} »
        </p>

        {/* Quick stats */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border bg-muted/30 p-3">
          <div className="text-center">
            <p className="text-base font-bold tabular-nums">{agent.rating}</p>
            <p className="text-[9px] uppercase tracking-wider text-muted-foreground">Note</p>
          </div>
          <div className="text-center border-x">
            <p className="text-base font-bold tabular-nums">{agent.resolvedThisWeek}</p>
            <p className="text-[9px] uppercase tracking-wider text-muted-foreground">Cas résolus</p>
          </div>
          <div className="text-center">
            <p className="text-base font-bold tabular-nums">{agent.avgResponseMin}<span className="text-xs font-normal">min</span></p>
            <p className="text-[9px] uppercase tracking-wider text-muted-foreground">Réponse</p>
          </div>
        </div>

        {/* Specialties */}
        <div className="mt-4 flex flex-wrap justify-center gap-1">
          {agent.specialties.slice(0, 3).map((s) => (
            <span key={s} className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">{s}</span>
          ))}
        </div>

        {/* Languages */}
        <div className="mt-2 flex justify-center gap-1">
          {agent.languages.map((l) => (
            <span key={l} className={cn("rounded-md px-1.5 py-0.5 text-[9px] font-bold text-white bg-gradient-to-br", agent.accent)}>
              {l}
            </span>
          ))}
        </div>

        <MagneticBtn strength={10} className="mt-4 w-full">
          <Button
            onClick={() => onBook(agent.id)}
            className={cn("w-full gap-2 text-white shadow-md bg-gradient-to-r", agent.accent)}
          >
            <CalendarClockIcon className="h-4 w-4" />
            Réserver avec {agent.name.split(" ")[0]}
          </Button>
        </MagneticBtn>
      </div>
    </motion.div>
  );
}

// ─── Section: Format cards ──────────────────────────────────────────────────

function FormatCards({ onPick }: { onPick: (format: MeetingFormat) => void }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {MEETING_FORMATS.map((f, i) => (
        <FormatCardItem key={f.id} format={f} index={i} onPick={onPick} />
      ))}
    </div>
  );
}

/**
 * Single format card with a 3D tilt that follows the cursor. Each card needs
 * its own `useTiltHover` hook so the tilt state is independent — that's why
 * we extracted this out of the map.
 */
function FormatCardItem({
  format: f,
  index: i,
  onPick,
}: {
  format: MeetingFormat;
  index: number;
  onPick: (format: MeetingFormat) => void;
}) {
  const tilt = useTiltHover(7);
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * i, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      whileTap={{ scale: 0.97 }}
      style={tilt.style}
      ref={tilt.ref}
      onMouseMove={tilt.onMouseMove}
      onMouseLeave={tilt.onMouseLeave}
      className="will-change-transform"
    >
      <button
        type="button"
        onClick={() => onPick(f)}
        className={cn(
          "group relative w-full text-left overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-2xl",
          "ring-2 ring-transparent hover:ring-2",
          f.ring,
        )}
      >
        {/* Top accent strip */}
        <motion.div
          className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r", f.gradient)}
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: i * 0.2 }}
        />

        {/* Subtle glow halo behind the card on hover */}
        <span
          className={cn(
            "pointer-events-none absolute -inset-1 -z-10 rounded-2xl opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-30 bg-gradient-to-br",
            f.gradient,
          )}
          aria-hidden
        />

        {/* Icon + badge — icon translates forward in 3D space on hover */}
        <div className="flex items-start justify-between">
          <motion.div
            whileHover={{ rotate: 12, scale: 1.15, z: 30 }}
            transition={{ type: "spring", stiffness: 300, damping: 14 }}
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-2xl shadow-md bg-gradient-to-br text-white",
              f.gradient,
            )}
            style={{ transformStyle: "preserve-3d" }}
          >
            <f.icon className="h-6 w-6" />
          </motion.div>
          {f.badge && (
            <Badge variant="outline" className={cn("text-[9px] font-bold uppercase", f.bg, f.text, "border-current/20")}>
              {f.badge}
            </Badge>
          )}
        </div>

        <div className="mt-4">
          <p className={cn("text-[10px] font-semibold uppercase tracking-wider", f.text)}>{f.duration}</p>
          <h3 className="mt-0.5 text-base font-bold tracking-tight">{f.label}</h3>
          <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{f.blurb}</p>
        </div>

        {/* Best for + arrow */}
        <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3">
          <span className="text-[10px] text-muted-foreground line-clamp-1">{f.bestFor}</span>
          <ChevronRightIcon className={cn("h-3.5 w-3.5 transition-transform group-hover:translate-x-1", f.text)} />
        </div>
      </button>
    </motion.div>
  );
}

// ─── Section: Smart slots ───────────────────────────────────────────────────

function SmartSlots({ onPick }: { onPick: (slot: SmartSlot) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="rounded-2xl border bg-card p-5 h-full"
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm">
          <Wand2Icon className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-bold tracking-tight">Suggestions IA</h3>
          <p className="text-[11px] text-muted-foreground">Basé sur ton historique et la dispo des agents</p>
        </div>
        <Badge variant="outline" className="gap-1 bg-violet-500/10 text-violet-600 border-violet-500/30 text-[9px]">
          <SparklesIcon className="h-2.5 w-2.5" />
          BETA
        </Badge>
      </div>

      <div className="space-y-2">
        {SMART_SLOTS.map((slot, i) => {
          const agent = agentById(slot.agentId);
          return (
            <motion.button
              key={slot.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 + i * 0.07 }}
              whileHover={{ x: 4 }}
              onClick={() => onPick(slot)}
              className="group w-full text-left flex items-center gap-3 rounded-xl border border-border/60 bg-background p-3 transition-all hover:border-violet-500/40 hover:bg-violet-500/[0.02] hover:shadow-md"
            >
              {/* Confidence ring with percentage */}
              <div className="relative flex h-9 w-9 items-center justify-center shrink-0">
                <ConfidenceRing value={slot.confidence} />
                <span className="absolute text-[9px] font-bold tabular-nums">{Math.round(slot.confidence * 100)}</span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Avatar className="h-4 w-4 shrink-0">
                    <AvatarFallback className={cn("text-[7px] text-white bg-gradient-to-br", agent.accent)}>
                      {agent.initials}
                    </AvatarFallback>
                  </Avatar>
                  <p className="text-sm font-semibold truncate">{slot.label}</p>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">{slot.sublabel}</p>
                <p className="text-[10px] text-muted-foreground/80 italic mt-1 line-clamp-1">
                  💡 {slot.reason}
                </p>
              </div>

              <ChevronRightIcon className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}

// ─── Section: Today timeline ────────────────────────────────────────────────

function TodayTimeline() {
  // 9h → 18h covered. Compute "now" line position based on the current hour.
  const startHour = 9;
  const endHour = 18;
  const totalMinutes = (endHour - startHour) * 60;
  const [nowPct, setNowPct] = useState(0);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();
      if (h < startHour) return setNowPct(0);
      if (h >= endHour) return setNowPct(100);
      const elapsed = (h - startHour) * 60 + m;
      setNowPct((elapsed / totalMinutes) * 100);
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  const blockColor = (kind: "yours" | "agent" | "free", agentId?: string) => {
    if (kind === "free") return "bg-dashed border-2 border-dashed border-emerald-500/40 bg-emerald-500/5 text-emerald-700 hover:bg-emerald-500/10";
    if (kind === "yours") {
      const agent = agentId ? agentById(agentId) : null;
      return agent
        ? cn("bg-gradient-to-r text-white shadow-sm", agent.accent)
        : "bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-sm";
    }
    return "bg-muted/70 text-muted-foreground/80 border border-border/40";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="rounded-2xl border bg-card p-5 h-full"
    >
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold tracking-tight">Timeline du jour</h3>
          <p className="text-[11px] text-muted-foreground">
            {TIMELINE_BLOCKS.filter(b => b.kind === "yours").length} RDV · {TIMELINE_BLOCKS.filter(b => b.kind === "free").length} créneaux libres
          </p>
        </div>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-pink-500" />
            <span className="text-muted-foreground">Tes RDV</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
            <span className="text-muted-foreground">Agent occupé</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full border-2 border-emerald-500" />
            <span className="text-muted-foreground">Libre</span>
          </span>
        </div>
      </div>

      {/* The timeline track */}
      <div className="relative pt-7 pb-6">
        {/* Hour ticks */}
        <div className="absolute inset-x-0 top-0 flex justify-between text-[10px] text-muted-foreground/70 font-mono">
          {Array.from({ length: endHour - startHour + 1 }, (_, i) => (
            <span key={i}>{(startHour + i).toString().padStart(2, "0")}h</span>
          ))}
        </div>

        {/* Track baseline */}
        <div className="relative h-12 rounded-xl bg-muted/30 overflow-hidden">
          {/* Hour grid lines */}
          {Array.from({ length: endHour - startHour }, (_, i) => (
            <span
              key={i}
              className="absolute top-0 bottom-0 w-px bg-border/40"
              style={{ left: `${((i + 1) / (endHour - startHour)) * 100}%` }}
            />
          ))}

          {/* Now marker — animated vertical line */}
          {nowPct > 0 && nowPct < 100 && (
            <motion.div
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              className="absolute top-0 bottom-0 z-20 w-0.5 origin-bottom bg-rose-500"
              style={{ left: `${nowPct}%` }}
            >
              <span className="absolute -top-1 -left-1.5 h-3 w-3 rounded-full bg-rose-500 ring-2 ring-background animate-pulse" />
              <span className="absolute -top-6 -translate-x-1/2 rounded-md bg-rose-500 px-1.5 py-0.5 text-[9px] font-bold text-white whitespace-nowrap">
                MAINTENANT
              </span>
            </motion.div>
          )}

          {/* Blocks */}
          {TIMELINE_BLOCKS.map((block, i) => {
            const startMinutes = (block.hour - startHour) * 60 + block.minute;
            const leftPct = (startMinutes / totalMinutes) * 100;
            const widthPct = (block.durationMinutes / totalMinutes) * 100;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, scaleX: 0 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ delay: 0.3 + i * 0.05, duration: 0.4 }}
                title={`${block.label} · ${formatDuration(block.durationMinutes)}`}
                className={cn(
                  "absolute top-1 bottom-1 origin-left rounded-md text-[10px] font-medium px-2 flex items-center overflow-hidden truncate cursor-pointer transition-transform hover:scale-y-110",
                  blockColor(block.kind, block.agentId),
                )}
                style={{ left: `${leftPct}%`, width: `${widthPct}%`, minWidth: "32px" }}
              >
                {block.kind === "free" && <span className="text-[10px]">+</span>}
                <span className="truncate ml-1">{block.label}</span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Section: Recordings ─────────────────────────────────────────────────────

function RecordingsGrid() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
    >
      <div className="mb-4 flex items-end justify-between">
        <div>
          <h2 className="text-base font-bold tracking-tight">Tes enregistrements</h2>
          <p className="text-xs text-muted-foreground">
            Rejoue chaque réunion, lis le résumé IA, télécharge le transcript
          </p>
        </div>
        <Button variant="outline" size="sm" className="gap-1 text-xs">
          Voir tout
          <ChevronRightIcon className="h-3 w-3" />
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {RECORDINGS.map((rec, i) => (
          <RecordingCard key={rec.id} recording={rec} index={i} />
        ))}
      </div>
    </motion.div>
  );
}

function RecordingCard({ recording, index }: { recording: Recording; index: number }) {
  const agent = agentById(recording.agentId);
  const format = MEETING_FORMATS.find((f) => f.id === recording.formatId) ?? MEETING_FORMATS[1];
  const sentimentColor =
    recording.sentiment === "great" ? "bg-emerald-500/10 text-emerald-600"
    : recording.sentiment === "good" ? "bg-blue-500/10 text-blue-600"
    : "bg-amber-500/10 text-amber-600";
  const sentimentLabel =
    recording.sentiment === "great" ? "Très satisfait"
    : recording.sentiment === "good" ? "Satisfait"
    : "Mitigé";

  return (
    <Shimmer className="rounded-2xl">
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 + index * 0.05 }}
      whileHover={{ y: -4 }}
      className="group relative overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-xl"
    >
      {/* Thumbnail */}
      <div className={cn("relative h-32 overflow-hidden bg-gradient-to-br", recording.thumbGradient)}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(255,255,255,0.3),transparent_55%)]" />
        {/* Animated play button */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          className="absolute inset-0 flex items-center justify-center"
          title="Lire l'enregistrement"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-foreground shadow-2xl transition-transform group-hover:scale-110">
            <PlayCircleIcon className="h-9 w-9 fill-current" />
          </span>
        </motion.button>

        {/* Duration chip */}
        <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
          <ClockIcon className="h-2.5 w-2.5" />
          {formatDuration(recording.durationMinutes)}
        </span>

        {/* Sentiment chip */}
        <span className={cn("absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase", sentimentColor)}>
          <HeartIcon className="h-2.5 w-2.5 fill-current" />
          {sentimentLabel}
        </span>

        {/* Format chip */}
        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold uppercase text-foreground">
          <format.icon className="h-2.5 w-2.5" />
          {format.label}
        </span>
      </div>

      {/* Body */}
      <div className="space-y-3 p-4">
        <h3 className="text-sm font-bold tracking-tight line-clamp-2">{recording.title}</h3>

        {/* AI bullets — gradient bar on left */}
        <div className="relative rounded-lg border bg-muted/30 p-2.5 pl-3">
          <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-gradient-to-b from-violet-500 to-purple-600" />
          <p className="text-[9px] font-semibold uppercase tracking-wider text-violet-600 mb-1">RÉSUMÉ IA</p>
          <ul className="space-y-1">
            {recording.bullets.slice(0, 3).map((b, i) => (
              <li key={i} className="flex items-start gap-1.5 text-[11px] leading-snug">
                <CheckIcon className="h-3 w-3 shrink-0 mt-0.5 text-emerald-500" />
                <span className="line-clamp-2 text-muted-foreground">{b}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer — agent + watch count */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <Avatar className="h-5 w-5 shrink-0">
              <AvatarFallback className={cn("text-[8px] font-bold text-white bg-gradient-to-br", agent.accent)}>
                {agent.initials}
              </AvatarFallback>
            </Avatar>
            <span className="text-[10px] text-muted-foreground truncate">{agent.name}</span>
            <span className="text-[10px] text-muted-foreground/60 shrink-0">· il y a {recording.daysAgo}j</span>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
            <PlayCircleIcon className="h-3 w-3" />
            <span className="tabular-nums">{recording.watchCount}</span>
          </span>
        </div>
      </div>
    </motion.article>
    </Shimmer>
  );
}

// ─── Section: Stats footer ──────────────────────────────────────────────────

function StatsStrip() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
    >
      {ACCOUNT_STATS.map((s, i) => (
        <motion.div
          key={s.label}
          whileHover={{ y: -2 }}
          className="rounded-2xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
        >
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{s.label}</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <p className="text-xl font-bold tabular-nums">{s.value}</p>
            {s.trend && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                  s.trendPositive ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600",
                )}
              >
                {s.trendPositive ? <TrendingUpIcon className="h-2.5 w-2.5" /> : <TrendingDownIcon className="h-2.5 w-2.5" />}
                {s.trend}
              </span>
            )}
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}

// ─── Booking modal — the "joyful scheduling" experience ─────────────────────

function BookingModal({
  open,
  format,
  agent,
  slotLabel,
  onClose,
  onConfirm,
}: {
  open: boolean;
  format?: MeetingFormat;
  agent?: SupportAgent;
  slotLabel?: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [brief, setBrief] = useState("");
  const [urgency, setUrgency] = useState<"normal" | "high" | "critical">("normal");
  const [mood, setMood] = useState<MoodId | null>(null);

  // Lock body scroll while open + Esc to close.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || !format) return null;
  const a = agent ?? SUPPORT_AGENTS[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg overflow-hidden rounded-3xl border bg-background shadow-2xl"
          >
            {/* Header — colorful */}
            <div className={cn("relative px-6 pt-6 pb-12 text-white overflow-hidden bg-gradient-to-br", format.gradient)}>
              <motion.div
                animate={{ x: [0, 16, 0], y: [0, -8, 0] }}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/15 blur-2xl"
              />
              <button
                onClick={onClose}
                className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm transition-colors hover:bg-white/30"
                aria-label="Fermer"
              >
                <XIcon className="h-4 w-4" />
              </button>
              <div className="relative flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-md">
                  <format.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                    {format.label} · {format.duration}
                  </p>
                  <h2 className="text-xl font-bold tracking-tight">Réserver ta réunion</h2>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-5 -mt-6">
              {/* Slot + agent card */}
              <div className="relative rounded-2xl border bg-card p-4 shadow-md">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Créneau & agent
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <Avatar className="h-10 w-10 ring-2 ring-background">
                    <AvatarFallback className={cn("text-xs font-bold text-white bg-gradient-to-br", a.accent)}>
                      {a.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold">{slotLabel ?? "Premier créneau disponible"}</p>
                    <p className="text-[11px] text-muted-foreground">avec {a.name} · {a.title}</p>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-medium">
                    <CheckIcon className="h-3 w-3" />
                    Confirmé
                  </div>
                </div>
              </div>

              {/* Brief */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold flex items-center justify-between">
                  <span>Décris ton sujet</span>
                  <span className="text-[10px] font-normal text-muted-foreground">{brief.length} / 500</span>
                </label>
                <Textarea
                  value={brief}
                  onChange={(e) => setBrief(e.target.value.slice(0, 500))}
                  placeholder="Ex: J'essaie de connecter Stripe mais le webhook signature échoue avec un 401..."
                  rows={3}
                  className="resize-none text-sm"
                />
                <p className="text-[10px] text-muted-foreground">
                  💡 Plus c'est précis, plus on arrive préparé.
                </p>
              </div>

              {/* Mood selector — signal your state so the agent arrives prepared */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold">Comment tu te sens ?</p>
                  <span className="text-[10px] text-muted-foreground">optionnel</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {MOODS.map((m) => {
                    const active = mood === m.id;
                    return (
                      <motion.button
                        key={m.id}
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        whileHover={{ y: -2 }}
                        onClick={() => setMood(active ? null : m.id)}
                        title={m.blurb}
                        className={cn(
                          "relative flex flex-col items-center gap-1 rounded-xl border bg-background px-2 py-2 transition-all",
                          active
                            ? cn("border-transparent ring-2 shadow-md", m.ring)
                            : "border-border hover:bg-muted/30",
                        )}
                      >
                        <span className={cn("text-2xl transition-transform", active && "scale-110")}>
                          {m.emoji}
                        </span>
                        <span className={cn("text-[9px] font-semibold uppercase tracking-wider", active ? "text-foreground" : "text-muted-foreground")}>
                          {m.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
                {mood && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-[10px] italic text-muted-foreground"
                  >
                    💡 {MOODS.find((m) => m.id === mood)?.blurb}
                  </motion.p>
                )}
              </div>

              {/* Urgency */}
              <div className="space-y-2">
                <p className="text-xs font-semibold">Urgence</p>
                <div className="grid grid-cols-3 gap-2">
                  {(["normal", "high", "critical"] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUrgency(u)}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-xs font-medium transition-all",
                        urgency === u
                          ? u === "critical"
                            ? "border-rose-500/40 bg-rose-500/10 text-rose-600 ring-2 ring-rose-500/20"
                            : u === "high"
                              ? "border-amber-500/40 bg-amber-500/10 text-amber-600 ring-2 ring-amber-500/20"
                              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 ring-2 ring-emerald-500/20"
                          : "border-border bg-background text-muted-foreground hover:bg-muted/30",
                      )}
                    >
                      {u === "normal" ? "🌿 Normal" : u === "high" ? "⚡ Haute" : "🚨 Critique"}
                    </button>
                  ))}
                </div>
              </div>

              {/* CTAs */}
              <div className="flex items-center gap-2 pt-2">
                <Button variant="outline" onClick={onClose} className="flex-1">
                  Annuler
                </Button>
                <Button
                  onClick={onConfirm}
                  className={cn("flex-1 gap-2 text-white shadow-md bg-gradient-to-r", format.gradient)}
                >
                  <SendIcon className="h-4 w-4" />
                  Confirmer le RDV
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Async video recorder modal — short "leave a message" experience ────────

function AsyncRecorderModal({
  open,
  onClose,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  onSend: () => void;
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!open) {
      setIsRecording(false);
      setSeconds(0);
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
  }, [open]);

  const toggleRecord = () => {
    if (isRecording) {
      setIsRecording(false);
      if (intervalRef.current) clearInterval(intervalRef.current);
    } else {
      setIsRecording(true);
      setSeconds(0);
      intervalRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    }
  };

  if (!open) return null;
  const mm = Math.floor(seconds / 60).toString().padStart(2, "0");
  const ss = (seconds % 60).toString().padStart(2, "0");

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          transition={{ type: "spring", damping: 26, stiffness: 280 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md overflow-hidden rounded-3xl border bg-background shadow-2xl"
        >
          <button
            onClick={onClose}
            className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-muted/60 backdrop-blur-sm hover:bg-muted transition-colors"
            aria-label="Fermer"
          >
            <XIcon className="h-4 w-4" />
          </button>

          <div className="px-6 py-6 text-center">
            <Badge variant="outline" className="gap-1 bg-emerald-500/10 text-emerald-600 border-emerald-500/30">
              <SparklesIcon className="h-3 w-3" />
              VIDÉO ASYNC
            </Badge>
            <h2 className="mt-3 text-xl font-bold tracking-tight">Laisse-nous un message vidéo</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              On t'enverra une réponse vidéo personnalisée sous 4h ouvrées.
            </p>

            {/* Big record button */}
            <div className="my-8 flex flex-col items-center gap-3">
              <motion.button
                onClick={toggleRecord}
                whileTap={{ scale: 0.95 }}
                className={cn(
                  "relative flex h-28 w-28 items-center justify-center rounded-full text-white shadow-2xl transition-all",
                  isRecording
                    ? "bg-rose-500 shadow-rose-500/40"
                    : "bg-gradient-to-br from-emerald-500 to-teal-500 shadow-emerald-500/40 hover:-translate-y-1",
                )}
              >
                {isRecording && (
                  <>
                    <motion.span
                      animate={{ scale: [1, 1.3], opacity: [0.5, 0] }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
                      className="absolute inset-0 rounded-full bg-rose-500"
                    />
                    <motion.span
                      animate={{ scale: [1, 1.5], opacity: [0.3, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut", delay: 0.4 }}
                      className="absolute inset-0 rounded-full bg-rose-500"
                    />
                  </>
                )}
                {isRecording ? (
                  <span className="relative h-8 w-8 rounded-md bg-white" />
                ) : (
                  <VideoIcon className="relative h-10 w-10" />
                )}
              </motion.button>
              <p className="text-sm font-medium">
                {isRecording ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
                    </span>
                    Enregistrement…
                  </span>
                ) : "Appuie pour enregistrer"}
              </p>
              <p className="font-mono text-2xl tabular-nums font-bold">{mm}:{ss}</p>
            </div>

            <Button
              onClick={onSend}
              disabled={seconds === 0 || isRecording}
              className="w-full gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md"
            >
              <SendIcon className="h-4 w-4" />
              Envoyer le message ({seconds > 0 ? `${mm}:${ss}` : "vide"})
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Header bar ──────────────────────────────────────────────────────────────

function Header() {
  const greeting = useTimeGreeting();
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-wrap items-start justify-between gap-3"
    >
      <div className="flex items-center gap-3">
        <motion.div
          whileHover={{ rotate: -5, scale: 1.05 }}
          transition={{ type: "spring", stiffness: 300 }}
          className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg shadow-purple-500/30"
        >
          <VideoIcon className="h-5 w-5" />
          {/* Tiny pulsing dot to suggest the room is "alive" */}
          <span className="absolute -top-1 -right-1 inline-flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-background" />
          </span>
        </motion.div>
        <div>
          <p className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
            <span>{greeting.emoji}</span>
            <span>{greeting.text}, Mootaz</span>
          </p>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <span className="bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent">
              Salle de réunion
            </span>
            <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-[10px]">
              <CircleDotIcon className="h-2.5 w-2.5 mr-1 animate-pulse" />
              Studio
            </Badge>
          </h1>
          <p className="text-sm text-muted-foreground">
            Réserve, rejoins ou rejoue tes échanges avec l'équipe support
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="outline" className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-700">
          <StarIcon className="h-3 w-3 fill-current" />
          Plan Premium
        </Badge>
        <Badge variant="outline" className="gap-1">
          <CalendarClockIcon className="h-3 w-3" />
          3 RDV à venir
        </Badge>
      </div>
    </motion.div>
  );
}

// ─── LiveAgentsNow — "see who's free right now" reassurance widget ──────────

function LiveAgentsNow({ onPickAgent }: { onPickAgent: (agentId: string) => void }) {
  const onlineCount = LIVE_AGENTS_NOW.filter((a) => a.status === "online").length;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.05 }}
      className="relative overflow-hidden rounded-2xl border bg-card p-4"
    >
      {/* Soft tint */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-500/[0.04] via-transparent to-violet-500/[0.04]" />

      <div className="relative flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm">
            <span className="text-lg">👋</span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-tight">
              {onlineCount} agent{onlineCount > 1 ? "s" : ""} disponible{onlineCount > 1 ? "s" : ""} maintenant
            </p>
            <p className="text-[11px] text-muted-foreground">
              Clique sur un avatar pour réserver direct · vert = libre, ambre = en appel
            </p>
          </div>
        </div>

        <div className="flex items-center -space-x-2">
          {LIVE_AGENTS_NOW.map((blip, i) => {
            const agent = SUPPORT_AGENTS.find((a) => a.id === blip.agentId);
            if (!agent) return null;
            const free = blip.status === "online";
            return (
              <motion.button
                key={blip.agentId}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 + i * 0.06, type: "spring", stiffness: 240 }}
                whileHover={{ y: -3, zIndex: 10 }}
                onClick={() => onPickAgent(agent.id)}
                title={`${agent.name} · ${free ? "Disponible" : blip.activity ?? "En appel"}`}
                className="relative group"
              >
                <Avatar className="h-10 w-10 ring-2 ring-background shadow-md transition-shadow group-hover:shadow-xl">
                  <AvatarFallback className={cn("text-xs font-bold text-white bg-gradient-to-br", agent.accent)}>
                    {agent.initials}
                  </AvatarFallback>
                </Avatar>
                <span
                  className={cn(
                    "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-background",
                    free ? "bg-emerald-500" : "bg-amber-500",
                  )}
                >
                  {free && (
                    <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75" />
                  )}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

// ─── AIPrepCard — pre-meeting AI brief shown next to the hero ──────────────

function AIPrepCard({ meeting }: { meeting: ScheduledMeeting }) {
  const prep = AI_PREP_BY_MEETING[meeting.id];
  if (!prep) return null;
  return (
    <AnimatedBorder rounded="rounded-3xl" speed={12}>
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15 }}
      className="relative overflow-hidden rounded-3xl bg-card"
    >
      {/* Random sparkles fading in/out — reinforces the "AI is thinking" vibe */}
      <SparkleField count={5} />

      <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(168,85,247,0.07),transparent_55%)] pointer-events-none" />

      <div className="relative p-5 space-y-4">
        <div className="flex items-start gap-3">
          <motion.div
            animate={{ rotate: [0, 4, -4, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shadow-violet-500/30"
          >
            <SparklesIcon className="h-5 w-5" />
          </motion.div>
          <div className="flex-1 min-w-0">
            <Badge variant="outline" className="border-violet-500/30 bg-violet-500/10 text-violet-600 text-[9px]">
              <Wand2Icon className="h-2.5 w-2.5 mr-1" />
              AI PREP · LIVE
            </Badge>
            <p className="mt-1.5 text-sm font-bold leading-tight">L'IA t'a préparé</p>
            <p className="text-[11px] text-muted-foreground leading-relaxed">{prep.intro}</p>
          </div>
        </div>

        <ul className="space-y-2">
          {prep.bullets.map((b, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 + i * 0.07 }}
              className="flex items-start gap-2 text-xs leading-relaxed"
            >
              <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-br from-violet-500 to-purple-600" />
              <span className="text-foreground/85">{b}</span>
            </motion.li>
          ))}
        </ul>

        <div className="relative rounded-xl border border-dashed border-violet-500/30 bg-violet-500/[0.04] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-600 mb-1 inline-flex items-center gap-1">
            <SparklesIcon className="h-2.5 w-2.5" />
            Première question attendue
          </p>
          <p className="text-xs italic text-foreground/85">« {prep.firstQuestion} »</p>
        </div>
      </div>
    </motion.div>
    </AnimatedBorder>
  );
}

// ─── Floating "instant meeting" CTA ─────────────────────────────────────────

function InstantCTA({ onClick }: { onClick: () => void }) {
  const [showHint, setShowHint] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-40">
      <AnimatePresence>
        {showHint && (
          <motion.div
            initial={{ opacity: 0, x: 10, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 10, scale: 0.9 }}
            className="absolute right-16 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl border bg-background px-3 py-2 shadow-xl"
          >
            <p className="text-xs font-semibold">Besoin d'aide tout de suite ?</p>
            <p className="text-[10px] text-muted-foreground">Un agent te rejoint en 2 min</p>
            <span className="absolute right-[-6px] top-1/2 -translate-y-1/2 h-3 w-3 rotate-45 border-r border-t bg-background" />
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button
        onClick={onClick}
        onMouseEnter={() => setShowHint(true)}
        onMouseLeave={() => setShowHint(false)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-2xl shadow-purple-500/40 hover:shadow-purple-500/60 transition-shadow"
        aria-label="Démarrer une réunion instantanée"
      >
        <motion.span
          animate={{ scale: [1, 1.15], opacity: [0.4, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
          className="absolute inset-0 rounded-full bg-violet-500"
        />
        <motion.span
          animate={{ scale: [1, 1.4], opacity: [0.25, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut", delay: 0.5 }}
          className="absolute inset-0 rounded-full bg-violet-500"
        />
        <PhoneIcon className="relative h-6 w-6" />
      </motion.button>
    </div>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────

export function ReunionsContent() {
  const nextMeeting = UPCOMING_MEETINGS[0];
  const featuredAgent = SUPPORT_AGENTS[0];

  // Modals
  const [bookingState, setBookingState] = useState<{
    open: boolean;
    format?: MeetingFormat;
    agent?: SupportAgent;
    slotLabel?: string;
  }>({ open: false });
  const [asyncOpen, setAsyncOpen] = useState(false);

  // Live meeting room state — opened when the user clicks "Rejoindre la salle"
  // on the hero or starts an instant call. The agent is on the OTHER side of
  // the call from the client's perspective, so we pass them as `remote`.
  const [activeRoom, setActiveRoom] = useState<{ meeting: ScheduledMeeting; agent: SupportAgent } | null>(null);

  // Confetti trigger — increments to re-fire the burst on each successful booking.
  const [confettiKey, setConfettiKey] = useState(0);

  // ── Handlers ──────────────────────────────────────────────────────────
  const handlePickFormat = (format: MeetingFormat) => {
    if (format.id === "async") {
      setAsyncOpen(true);
      return;
    }
    setBookingState({ open: true, format, agent: featuredAgent });
  };

  const handlePickSlot = (slot: SmartSlot) => {
    const a = agentById(slot.agentId);
    // Default to "standard" format if the slot doesn't dictate one. Could be
    // refined by parsing the sublabel — kept simple here.
    setBookingState({
      open: true,
      format: MEETING_FORMATS.find((f) => f.id === "standard") ?? MEETING_FORMATS[1],
      agent: a,
      slotLabel: slot.label,
    });
  };

  const handleBookAgent = (agentId: string) => {
    setBookingState({
      open: true,
      format: MEETING_FORMATS.find((f) => f.id === "standard") ?? MEETING_FORMATS[1],
      agent: agentById(agentId),
    });
  };

  const handleConfirmBooking = () => {
    setBookingState({ open: false });
    setConfettiKey((k) => k + 1);
    toast.success("Réunion confirmée !", {
      description: "Tu recevras un rappel 10 min avant le RDV.",
    });
  };

  const handleSendAsync = () => {
    setAsyncOpen(false);
    setConfettiKey((k) => k + 1);
    toast.success("Message vidéo envoyé", {
      description: "Réponse de notre agent sous 4h ouvrées.",
    });
  };

  const handleJoinHero = () => {
    setActiveRoom({ meeting: nextMeeting, agent: agentById(nextMeeting.agentId) });
  };

  const handleInstant = () => {
    // Synthesize a quick instant-meeting with the featured agent.
    const instantMeeting: ScheduledMeeting = {
      ...nextMeeting,
      id: `INST-${Date.now()}`,
      title: "Réunion instantanée",
      brief: "Demande d'aide immédiate — l'agent te rejoint dans la salle.",
      startsInMinutes: 0,
      status: "live",
    };
    setActiveRoom({ meeting: instantMeeting, agent: featuredAgent });
  };

  return (
    <div className="relative space-y-6 pb-16">
      <MeshBackdrop />
      <Header />
      <LiveNowRibbon />

      {/* Top fold: hero + featured agent. Both stretch to the row height so
          there's no vertical gap below the shorter one. */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px] items-stretch">
        <CursorGlow className="rounded-3xl h-full" color="rgba(255, 255, 255, 0.15)">
          <NextMeetingHero
            meeting={nextMeeting}
            onJoin={handleJoinHero}
            onReschedule={() => toast.message("Reprogrammation à venir")}
          />
        </CursorGlow>
        <FeaturedAgent agent={featuredAgent} onBook={handleBookAgent} />
      </div>

      {/* "Intel band" — AI Prep + Live Agents side by side. AI prep takes ~2/3
          (more content), agents widget takes ~1/3. */}
      <SectionReveal>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1fr]">
          <AIPrepCard meeting={nextMeeting} />
          <LiveAgentsNow onPickAgent={handleBookAgent} />
        </div>
      </SectionReveal>

      {/* Format picker */}
      <SectionReveal className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold tracking-tight">Comment veux-tu nous rencontrer ?</h2>
          <Badge variant="outline" className="text-[10px]">4 formats</Badge>
        </div>
        <FormatCards onPick={handlePickFormat} />
      </SectionReveal>

      {/* Smart slots + timeline */}
      <SectionReveal>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
          <SmartSlots onPick={handlePickSlot} />
          <TodayTimeline />
        </div>
      </SectionReveal>

      {/* Recordings library */}
      <SectionReveal>
        <RecordingsGrid />
      </SectionReveal>

      {/* Account stats */}
      <SectionReveal>
        <StatsStrip />
      </SectionReveal>

      {/* Floating CTA */}
      <InstantCTA onClick={handleInstant} />

      {/* Modals + confetti */}
      <BookingModal
        open={bookingState.open}
        format={bookingState.format}
        agent={bookingState.agent}
        slotLabel={bookingState.slotLabel}
        onClose={() => setBookingState({ open: false })}
        onConfirm={handleConfirmBooking}
      />
      <AsyncRecorderModal
        open={asyncOpen}
        onClose={() => setAsyncOpen(false)}
        onSend={handleSendAsync}
      />
      <ConfettiBurst trigger={confettiKey} />

      {/* Live meeting room — full-screen overlay when active.
          On the client side, the support agent is the remote participant. */}
      {activeRoom && (
        <MeetingRoom
          meeting={activeRoom.meeting}
          remote={{
            name: activeRoom.agent.name,
            initials: activeRoom.agent.initials,
            accent: activeRoom.agent.accent,
            title: activeRoom.agent.title,
            roleLabel: "Hôte",
          }}
          local={{
            name: "Toi",
            initials: "VS",
            accent: "from-violet-500 to-purple-600",
            roleLabel: "Client",
          }}
          onClose={() => setActiveRoom(null)}
        />
      )}
    </div>
  );
}
