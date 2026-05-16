"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  HeadphonesIcon,
  ZapIcon,
  CalendarClockIcon,
  RadioIcon,
  PauseIcon,
  PhoneOffIcon,
  CheckCircle2Icon,
  XCircleIcon,
  SparklesIcon,
  AlertTriangleIcon,
  ClockIcon,
  PlayCircleIcon,
  MicIcon,
  MicOffIcon,
  VideoIcon,
  VideoOffIcon,
  ScreenShareIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  RouteIcon,
  CrownIcon,
  StarIcon,
  EyeIcon,
  CircleDotIcon,
  GaugeIcon,
  Wand2Icon,
  SendIcon,
  CoffeeIcon,
  BatteryMediumIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  AGENT_PRESENCE,
  INCOMING_REQUESTS,
  AGENT_TODAY,
  ASYNC_INBOX,
  AGENT_KPIS,
  AGENT_ACTIVITY,
  RESPONSE_TEMPLATES,
  MEETING_FORMATS,
  SUPPORT_AGENTS,
  TEAM_PRESENCE,
  REQUEST_MOOD,
  MOODS,
  type AgentPresence,
  type IncomingRequest,
  type AgentSlot,
  type AsyncMessage,
  type AgentKPI,
  type ResponseTemplate,
  type MeetingFormat,
  type ScheduledMeeting,
} from "./reunions-data";
import { MeetingRoom, type PartyInfo } from "./meeting-room";
import {
  MeshBackdrop,
  SectionReveal,
  useTimeGreeting,
  HeartbeatDot,
  Shimmer,
  MagneticBtn,
} from "./reunions-fx";

// ─── Tiny shared visual helpers (kept local — also defined in client view) ──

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

function MatchRing({ value, size = 32 }: { value: number; size?: number }) {
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  const dash = c * value;
  const stroke = value > 0.85 ? "stroke-emerald-500" : value > 0.7 ? "stroke-blue-500" : "stroke-amber-500";
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} className="fill-none stroke-muted" strokeWidth={3} />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        className={cn("fill-none", stroke)}
        strokeWidth={3}
        strokeLinecap="round"
        initial={{ strokeDasharray: `0 ${c}` }}
        animate={{ strokeDasharray: `${dash} ${c}` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

// Pure-CSS confetti — fires when accepting a critical request
function ConfettiBurst({ trigger }: { trigger: number }) {
  const particles = useMemo(() => {
    return Array.from({ length: 22 }, (_, i) => ({
      key: `${trigger}-${i}`,
      left: 50 + (Math.cos((i / 22) * Math.PI * 2) * 28),
      dx: Math.cos((i / 22) * Math.PI * 2) * (52 + (i % 5) * 6),
      dy: -50 - Math.sin((i / 22) * Math.PI * 2) * 50,
      rot: (i * 43) % 360,
      hue: (i * 360) / 22,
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
          animate={{ x: p.dx, y: p.dy + 240, opacity: 0, rotate: p.rot, scale: 0.6 }}
          transition={{ duration: 1.3, delay: p.delay, ease: [0.22, 1, 0.36, 1] }}
          className="absolute h-2 w-2 rounded-sm"
          style={{ left: `${p.left}%`, top: "55%", background: `hsl(${p.hue} 90% 60%)` }}
        />
      ))}
    </div>
  );
}

// ─── Tiny utility: re-render every minute for live SLA counters ─────────────

function useMinuteTick() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);
}

// ─── Section: Presence + workload header ────────────────────────────────────

function PresenceBar({
  presence,
  onChange,
  workload,
}: {
  presence: AgentPresence;
  onChange: (next: AgentPresence) => void;
  workload: number;
}) {
  const active = AGENT_PRESENCE.find((p) => p.id === presence) ?? AGENT_PRESENCE[0];
  // Donut for the workload — single arc, animated.
  const donut = useMemo(() => {
    const size = 60;
    const r = size / 2 - 4;
    const c = 2 * Math.PI * r;
    const dash = c * (workload / 100);
    return { size, r, c, dash };
  }, [workload]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-3xl border bg-card shadow-sm"
    >
      {/* Soft tinted backdrop matching presence */}
      <div className={cn("absolute inset-0 opacity-[0.04] bg-gradient-to-br pointer-events-none", active.gradient)} />

      <div className="relative grid gap-4 p-5 md:grid-cols-[1fr_auto_auto] md:items-center">
        {/* LEFT — presence pills */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm">
              <HeadphonesIcon className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold tracking-tight">Cockpit Agent</h2>
              <p className="text-[11px] text-muted-foreground">{active.sublabel}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <FlowStateBadge streak={5} />
              <EnergyMeter value={Math.max(20, 100 - workload)} />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {AGENT_PRESENCE.map((p) => {
              const isActive = p.id === presence;
              return (
                <motion.button
                  key={p.id}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onChange(p.id)}
                  className={cn(
                    "relative inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
                    isActive
                      ? cn("text-white shadow-md border-transparent bg-gradient-to-r", p.gradient)
                      : "bg-background hover:bg-muted/50 text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className={cn("relative flex h-2 w-2 rounded-full", isActive ? "bg-white" : p.dot)}>
                    {isActive && (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                    )}
                  </span>
                  {p.label}
                </motion.button>
              );
            })}
          </div>

          {/* Mapping chip — what the CLIENT sees right now */}
          <div className="inline-flex items-start gap-2 rounded-xl border border-dashed border-violet-500/30 bg-violet-500/[0.04] px-3 py-2 text-[11px]">
            <EyeIcon className="h-3.5 w-3.5 text-violet-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-violet-700 dark:text-violet-400">Le client voit : </span>
              <span className="text-muted-foreground">{active.clientSeesAs}</span>
            </div>
          </div>
        </div>

        {/* MIDDLE — workload donut */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center">
            <svg width={donut.size} height={donut.size} className="-rotate-90">
              <circle cx={donut.size / 2} cy={donut.size / 2} r={donut.r} className="fill-none stroke-muted" strokeWidth={5} />
              <motion.circle
                cx={donut.size / 2}
                cy={donut.size / 2}
                r={donut.r}
                className={cn(
                  "fill-none",
                  workload > 80 ? "stroke-rose-500" : workload > 60 ? "stroke-amber-500" : "stroke-emerald-500",
                )}
                strokeWidth={5}
                strokeLinecap="round"
                initial={{ strokeDasharray: `0 ${donut.c}` }}
                animate={{ strokeDasharray: `${donut.dash} ${donut.c}` }}
                transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <span className="absolute text-sm font-bold tabular-nums">{workload}%</span>
          </div>
          <div className="text-left">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Charge</p>
            <p className="text-xs font-medium">5 / 8 créneaux</p>
            <p className="text-[10px] text-muted-foreground">Jusqu'à 18h00</p>
          </div>
        </div>

        {/* RIGHT — mini KPIs */}
        <div className="flex divide-x divide-border rounded-xl border bg-muted/30">
          {AGENT_KPIS.slice(0, 3).map((k) => (
            <div key={k.label} className="px-4 py-2 text-center">
              <p className="text-base font-bold tabular-nums">{k.value}</p>
              <p className="text-[9px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">{k.label}</p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Section: Live call hero (top) ──────────────────────────────────────────

function LiveCallHero({ slot, onExpand }: { slot: AgentSlot; onExpand: () => void }) {
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [share, setShare] = useState(false);
  const format = MEETING_FORMATS.find((f) => f.id === slot.formatId) ?? MEETING_FORMATS[1];

  // Elapsed time in seconds — ticks every second
  const [elapsed, setElapsed] = useState(847); // ~14 min already
  useEffect(() => {
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const mm = Math.floor(elapsed / 60).toString().padStart(2, "0");
  const ss = (elapsed % 60).toString().padStart(2, "0");

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-3xl border border-emerald-500/20 shadow-xl"
      style={{
        background: "linear-gradient(135deg, #0d9488 0%, #14b8a6 35%, #22c55e 75%, #16a34a 100%)",
      }}
    >
      {/* Pulsing ambient layer */}
      <motion.div
        animate={{ x: [0, 14, 0], y: [0, -10, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-white/15 blur-3xl"
      />
      <motion.div
        animate={{ scale: [1, 1.04, 1], opacity: [0.5, 0.3, 0.5] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.18),transparent_55%)]"
      />

      <div className="relative grid gap-5 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
        {/* LEFT — current call info */}
        <div className="space-y-4 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="gap-1.5 border-white/40 bg-white/20 backdrop-blur-sm text-white hover:bg-white/30">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
              </span>
              EN APPEL
              <SoundBars className="ml-0.5 h-3 text-white" />
            </Badge>
            <Badge variant="outline" className="gap-1 border-white/30 bg-white/10 text-white">
              <format.icon className="h-3 w-3" />
              {format.label} · {format.duration}
            </Badge>
            <Badge variant="outline" className="gap-1 border-white/30 bg-white/10 text-white">
              <ClockIcon className="h-3 w-3" />
              {mm}:{ss}
            </Badge>
          </div>

          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{slot.topic}</h1>

          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 ring-2 ring-white/40">
              <AvatarFallback className={cn("text-xs font-bold text-white bg-gradient-to-br", slot.clientAccent ?? "from-slate-500 to-slate-600")}>
                {slot.clientInitials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold">{slot.clientName}</p>
              <p className="text-[11px] text-white/75">en visioconférence · partage actif depuis 4 min</p>
            </div>
          </div>

          {/* Live controls */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={() => setMic((v) => !v)}
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm transition-all",
                mic ? "bg-white/20 text-white hover:bg-white/30" : "bg-rose-500 text-white shadow-lg shadow-rose-500/40",
              )}
              title={mic ? "Couper le micro" : "Activer le micro"}
            >
              {mic ? <MicIcon className="h-4 w-4" /> : <MicOffIcon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setCam((v) => !v)}
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm transition-all",
                cam ? "bg-white/20 text-white hover:bg-white/30" : "bg-rose-500 text-white shadow-lg shadow-rose-500/40",
              )}
              title={cam ? "Couper la caméra" : "Activer la caméra"}
            >
              {cam ? <VideoIcon className="h-4 w-4" /> : <VideoOffIcon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setShare((v) => !v)}
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm transition-all",
                share ? "bg-white text-emerald-600 shadow-lg" : "bg-white/20 text-white hover:bg-white/30",
              )}
              title={share ? "Arrêter le partage" : "Partager l'écran"}
            >
              <ScreenShareIcon className="h-4 w-4" />
            </button>
            <Button
              onClick={onExpand}
              className="ml-1 gap-2 bg-white text-emerald-700 hover:bg-white/90 shadow-md"
            >
              <VideoIcon className="h-4 w-4" />
              Ouvrir la salle
            </Button>
            <Button
              variant="outline"
              className="gap-2 border-rose-300 bg-rose-500/95 text-white hover:bg-rose-500"
              onClick={() => toast.success("Appel terminé · résumé IA en cours…")}
            >
              <PhoneOffIcon className="h-4 w-4" />
              Terminer
            </Button>
          </div>

          {/* Mapping chip */}
          <div className="inline-flex items-start gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-[11px] backdrop-blur-sm">
            <EyeIcon className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Le client voit : </span>
              <span className="text-white/85">
                « En cours · partage écran actif · agent {slot.clientName?.split(" ")[0]} ({mic ? "🎙️" : "🔇"} {cam ? "📹" : "📷"}) »
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT — quick context card */}
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: "spring", stiffness: 220 }}
          className="shrink-0 rounded-2xl border border-white/20 bg-white/15 p-4 backdrop-blur-md min-w-[220px]"
        >
          <p className="text-[10px] font-semibold uppercase tracking-wider text-white/70">Connexion</p>
          <div className="mt-2 space-y-2 text-white">
            <div className="flex items-center justify-between text-xs">
              <span className="opacity-80">Latence</span>
              <span className="font-bold tabular-nums">42 ms</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="opacity-80">Qualité audio</span>
              <span className="inline-flex items-center gap-1 font-bold">
                <SoundBars className="h-3" />
                HD
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="opacity-80">Réseau</span>
              <span className="font-bold inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Excellent
              </span>
            </div>
            <div className="my-1 h-px bg-white/20" />
            <p className="text-[10px] uppercase tracking-wider text-white/70">Résumé IA en direct</p>
            <p className="text-[11px] text-white/90 leading-snug">
              Migration en 2 phases discutée. Permissions équipe identifiées comme bloquant.
            </p>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ─── Section: Incoming queue ────────────────────────────────────────────────

function IncomingQueue({
  onAccept,
  onReschedule,
  onDecline,
}: {
  onAccept: (req: IncomingRequest) => void;
  onReschedule: (req: IncomingRequest) => void;
  onDecline: (req: IncomingRequest) => void;
}) {
  useMinuteTick();
  const [expandedId, setExpandedId] = useState<string | null>(INCOMING_REQUESTS[0]?.id ?? null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border bg-card"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b">
        <div>
          <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
            File d'attente
            <Badge className="bg-rose-500 hover:bg-rose-500 text-white animate-pulse">
              {INCOMING_REQUESTS.filter(r => r.urgency === "critical").length} critique{INCOMING_REQUESTS.filter(r => r.urgency === "critical").length > 1 ? "s" : ""}
            </Badge>
          </h2>
          <p className="text-[11px] text-muted-foreground">
            Triée par urgence × match IA · le client attend en temps réel
          </p>
        </div>
        <Badge variant="outline" className="gap-1.5">
          <HeartbeatDot color="bg-rose-500" size="h-2 w-2" />
          {INCOMING_REQUESTS.length} en attente
        </Badge>
      </div>

      <div className="divide-y">
        {INCOMING_REQUESTS.map((req, i) => (
          <IncomingRow
            key={req.id}
            req={req}
            index={i}
            expanded={expandedId === req.id}
            onExpand={() => setExpandedId(expandedId === req.id ? null : req.id)}
            onAccept={() => onAccept(req)}
            onReschedule={() => onReschedule(req)}
            onDecline={() => onDecline(req)}
          />
        ))}
      </div>
    </motion.div>
  );
}

function IncomingRow({
  req,
  index,
  expanded,
  onExpand,
  onAccept,
  onReschedule,
  onDecline,
}: {
  req: IncomingRequest;
  index: number;
  expanded: boolean;
  onExpand: () => void;
  onAccept: () => void;
  onReschedule: () => void;
  onDecline: () => void;
}) {
  const format = MEETING_FORMATS.find((f) => f.id === req.formatId) ?? MEETING_FORMATS[1];
  const slaBreached = req.slaMinutesLeft < 0;
  const slaTight = req.slaMinutesLeft >= 0 && req.slaMinutesLeft < 10;
  const urgencyMeta = {
    critical: { label: "🚨 CRITIQUE", bg: "bg-rose-500/10", text: "text-rose-600", border: "border-rose-500/30", ring: "ring-rose-500/40" },
    high: { label: "⚡ HAUTE", bg: "bg-amber-500/10", text: "text-amber-600", border: "border-amber-500/30", ring: "ring-amber-500/40" },
    normal: { label: "🌿 NORMAL", bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500/30", ring: "ring-emerald-500/40" },
  }[req.urgency];
  const planMeta = {
    Enterprise: { color: "text-violet-700 bg-violet-500/10 border-violet-500/30", crown: true },
    Premium: { color: "text-amber-700 bg-amber-500/10 border-amber-500/30", crown: true },
    Pro: { color: "text-blue-700 bg-blue-500/10 border-blue-500/30", crown: false },
    Free: { color: "text-slate-700 bg-slate-500/10 border-slate-500/30", crown: false },
  }[req.plan];

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.04 * index }}
      className={cn(
        "relative transition-colors",
        req.urgency === "critical" && "bg-rose-500/[0.025]",
      )}
    >
      {/* Critical rows get a soft red breathing tint to draw the eye */}
      {req.urgency === "critical" && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-rose-500"
          animate={{ opacity: [0, 0.05, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <div className="relative flex items-center gap-4 px-5 py-4">
        {/* Avatar with plan crown */}
        <div className="relative shrink-0">
          <Avatar className="h-10 w-10">
            <AvatarFallback className={cn("text-xs font-bold text-white bg-gradient-to-br", req.clientAccent)}>
              {req.clientInitials}
            </AvatarFallback>
          </Avatar>
          {planMeta.crown && (
            <span className="absolute -top-1 -right-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-white shadow-sm">
              <CrownIcon className="h-2.5 w-2.5" />
            </span>
          )}
        </div>

        {/* Main info */}
        <button onClick={onExpand} className="flex-1 min-w-0 text-left group">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold truncate">{req.clientName}</span>
            <span className={cn("inline-flex rounded-full border px-1.5 py-0 text-[9px] font-bold uppercase tracking-wider", planMeta.color)}>
              {req.plan}
            </span>
            <span className="text-[10px] text-muted-foreground">{req.locale}</span>
            {req.pastSessions > 0 && (
              <span className="text-[10px] text-muted-foreground/80">· {req.pastSessions}e session</span>
            )}
          </div>
          <p className="text-sm text-foreground/90 line-clamp-1 mt-0.5 group-hover:text-foreground">
            {req.topic}
          </p>
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <span className={cn("inline-flex items-center gap-1 rounded-full border px-1.5 py-0 text-[9px] font-bold uppercase", urgencyMeta.bg, urgencyMeta.text, urgencyMeta.border)}>
              {urgencyMeta.label}
            </span>
            <MoodChip requestId={req.id} />
            <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 px-1.5 py-0 text-[10px]">
              <format.icon className="h-2.5 w-2.5" />
              {format.label}
            </span>
            {req.tags.map((t) => (
              <span key={t} className="rounded-full bg-muted/50 px-1.5 py-0 text-[9px] text-muted-foreground">
                #{t}
              </span>
            ))}
          </div>
        </button>

        {/* SLA + match score */}
        <div className="hidden sm:flex items-center gap-4 shrink-0">
          {/* Match ring */}
          <div className="relative flex flex-col items-center">
            <div className="relative flex h-8 w-8 items-center justify-center">
              <MatchRing value={req.matchScore} size={32} />
              <span className="absolute text-[9px] font-bold tabular-nums">{Math.round(req.matchScore * 100)}</span>
            </div>
            <span className="text-[9px] text-muted-foreground mt-0.5">match</span>
          </div>

          {/* Waiting + SLA */}
          <div className="text-right min-w-[100px]">
            <p className="text-xs font-semibold tabular-nums">
              <ClockIcon className="inline h-3 w-3 mr-0.5 -mt-0.5" />
              {req.waitingMinutes} min en attente
            </p>
            <p
              className={cn(
                "text-[10px] font-bold tabular-nums mt-0.5",
                slaBreached ? "text-rose-600" : slaTight ? "text-amber-600" : "text-emerald-600",
              )}
            >
              {slaBreached ? (
                <span className="inline-flex items-center gap-1">
                  <AlertTriangleIcon className="h-3 w-3" />
                  SLA dépassé · −{Math.abs(req.slaMinutesLeft)} min
                </span>
              ) : (
                <>SLA dans {req.slaMinutesLeft} min</>
              )}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <MagneticBtn strength={8}>
            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.95 }}
              onClick={onAccept}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-white shadow-md transition-all hover:shadow-lg bg-gradient-to-r",
                req.urgency === "critical" ? "from-rose-500 to-pink-500" : "from-emerald-500 to-teal-500",
              )}
              title="Accepter — démarrer la salle dans 5 min"
            >
              <ZapIcon className="h-3.5 w-3.5" />
              Accepter
            </motion.button>
          </MagneticBtn>
          <button
            onClick={onReschedule}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-background text-muted-foreground hover:bg-blue-500/10 hover:text-blue-600 hover:border-blue-500/40 transition-colors"
            title="Reprogrammer · proposer 3 créneaux"
          >
            <CalendarClockIcon className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onDecline}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-background text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 hover:border-rose-500/40 transition-colors"
            title="Décliner · passer à un collègue"
          >
            <XCircleIcon className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onExpand}
            className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            title={expanded ? "Réduire" : "Détails"}
          >
            <ChevronDownIcon className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} />
          </button>
        </div>
      </div>

      {/* Expanded details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 grid gap-3 lg:grid-cols-[1fr_280px]">
              {/* Brief */}
              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Brief envoyé par {req.clientName.split(" ")[0]}
                </p>
                <p className="text-sm leading-relaxed">{req.brief}</p>

                {/* Mapping chip */}
                <div className="mt-3 inline-flex items-start gap-2 rounded-lg border border-dashed border-violet-500/30 bg-violet-500/[0.04] px-3 py-2 text-[11px]">
                  <EyeIcon className="h-3.5 w-3.5 text-violet-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-violet-700 dark:text-violet-400">Le client voit : </span>
                    <span className="text-muted-foreground italic">
                      « En attente d'un agent · place dans la file : {index + 1} · ETA estimé : {Math.max(2, Math.round(req.waitingMinutes / 4))} min »
                    </span>
                  </div>
                </div>
              </div>

              {/* AI templates */}
              <div className="rounded-xl border bg-background p-3">
                <div className="flex items-center gap-1.5 mb-2">
                  <Wand2Icon className="h-3.5 w-3.5 text-violet-600" />
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-400">
                    Réponses IA suggérées
                  </p>
                </div>
                <div className="space-y-1.5">
                  {RESPONSE_TEMPLATES.slice(0, 3).map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => toast.success(`« ${tpl.label} » envoyé à ${req.clientName.split(" ")[0]}`)}
                      className="group w-full text-left flex items-center gap-2 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs transition-all hover:border-violet-500/40 hover:bg-violet-500/[0.04]"
                    >
                      <span className="text-base shrink-0">{tpl.emoji}</span>
                      <span className="flex-1 min-w-0">
                        <span className="font-semibold block truncate">{tpl.label}</span>
                        <span className="text-[10px] text-muted-foreground truncate block">{tpl.blurb}</span>
                      </span>
                      <SendIcon className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Section: Today's agenda (right rail, vertical timeline) ────────────────

function TodayAgendaRail() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="rounded-2xl border bg-card overflow-hidden"
    >
      <div className="px-4 py-3 border-b">
        <h3 className="text-sm font-bold tracking-tight">Ton agenda · aujourd'hui</h3>
        <p className="text-[11px] text-muted-foreground">
          {AGENT_TODAY.filter((s) => s.kind === "scheduled").length} RDV planifiés
        </p>
      </div>

      <div className="relative max-h-[400px] overflow-y-auto">
        {/* Vertical timeline line */}
        <span className="absolute left-[44px] top-0 bottom-0 w-px bg-border/60" aria-hidden />

        <ul className="py-2">
          {AGENT_TODAY.map((slot, i) => (
            <AgendaItem key={slot.id} slot={slot} index={i} />
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

function AgendaItem({ slot, index }: { slot: AgentSlot; index: number }) {
  const format = slot.formatId ? MEETING_FORMATS.find((f) => f.id === slot.formatId) : null;
  const isMeeting = slot.kind === "scheduled";
  const isBreak = slot.kind === "break";

  return (
    <motion.li
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.05 * index }}
      className="relative flex gap-3 px-4 py-2"
    >
      {/* Time */}
      <div className="w-10 shrink-0 text-right">
        <p className="text-[11px] font-mono tabular-nums text-muted-foreground">{slot.startsAt}</p>
      </div>

      {/* Dot */}
      <div className="relative shrink-0 flex items-center pt-1">
        {slot.isLive ? (
          <span className="relative flex h-3 w-3 z-10">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-background" />
          </span>
        ) : slot.isNext ? (
          <span className="relative flex h-3 w-3 z-10">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-500 ring-2 ring-background" />
          </span>
        ) : isBreak ? (
          <span className="relative inline-flex h-3 w-3 rounded-full bg-slate-300 ring-2 ring-background z-10" />
        ) : isMeeting ? (
          <span className={cn("relative inline-flex h-3 w-3 rounded-full ring-2 ring-background z-10 bg-gradient-to-br", slot.clientAccent ?? "from-slate-400 to-slate-600")} />
        ) : (
          <span className="relative inline-flex h-2 w-2 rounded-full border border-border bg-background z-10" />
        )}
      </div>

      {/* Body */}
      <div className="flex-1 min-w-0 pb-1">
        {isMeeting ? (
          <div
            className={cn(
              "rounded-lg border px-2.5 py-1.5 transition-shadow hover:shadow-md cursor-pointer",
              slot.isLive ? "border-emerald-500/40 bg-emerald-500/5" : slot.isNext ? "border-amber-500/40 bg-amber-500/5" : "border-border/60 bg-background",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold truncate">{slot.topic}</p>
              {format && <format.icon className="h-3 w-3 shrink-0 text-muted-foreground" />}
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <Avatar className="h-4 w-4">
                <AvatarFallback className={cn("text-[7px] font-bold text-white bg-gradient-to-br", slot.clientAccent ?? "from-slate-400 to-slate-600")}>
                  {slot.clientInitials}
                </AvatarFallback>
              </Avatar>
              <span className="text-[10px] text-muted-foreground truncate">{slot.clientName}</span>
              <span className="text-[10px] text-muted-foreground/60 shrink-0">· {slot.durationMinutes}min</span>
              {slot.isLive && (
                <span className="ml-auto inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600">
                  <SoundBars className="h-2.5" />
                  EN COURS
                </span>
              )}
              {slot.isNext && (
                <span className="ml-auto inline-flex items-center gap-1 text-[9px] font-bold text-amber-600">
                  PROCHAIN
                </span>
              )}
            </div>
          </div>
        ) : isBreak ? (
          <p className="text-[11px] text-muted-foreground italic">🍽️ Pause · {slot.durationMinutes}min</p>
        ) : (
          <p className="text-[11px] text-muted-foreground">Créneau libre · {slot.durationMinutes}min</p>
        )}
      </div>
    </motion.li>
  );
}

// ─── Section: Activity feed (right rail) ────────────────────────────────────

function ActivityFeed() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="rounded-2xl border bg-card overflow-hidden"
    >
      <div className="px-4 py-3 border-b flex items-center justify-between">
        <h3 className="text-sm font-bold tracking-tight">Activité récente</h3>
        <Badge variant="outline" className="gap-1 text-[9px]">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
          LIVE
        </Badge>
      </div>
      <ul className="py-1 max-h-[260px] overflow-y-auto">
        {AGENT_ACTIVITY.map((ev, i) => (
          <motion.li
            key={ev.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 * i }}
            className="flex items-start gap-3 px-4 py-2 text-xs hover:bg-muted/30 transition-colors"
          >
            <span className="text-base shrink-0">{ev.emoji}</span>
            <div className="flex-1 min-w-0">
              <p className="text-foreground line-clamp-2">{ev.text}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">il y a {ev.minutesAgo} min</p>
            </div>
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}

// ─── Section: Async inbox ───────────────────────────────────────────────────

function AsyncInbox() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
    >
      <div className="mb-3 flex items-end justify-between">
        <div>
          <h2 className="text-base font-bold tracking-tight">Messages vidéo en attente</h2>
          <p className="text-[11px] text-muted-foreground">
            Réponds en vidéo · SLA 4h ouvrées
          </p>
        </div>
        <Badge variant="outline" className="gap-1">
          <PlayCircleIcon className="h-3 w-3" />
          {ASYNC_INBOX.filter(m => !m.watched).length} non lus
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {ASYNC_INBOX.map((msg, i) => (
          <AsyncCard key={msg.id} msg={msg} index={i} />
        ))}
      </div>
    </motion.div>
  );
}

function AsyncCard({ msg, index }: { msg: AsyncMessage; index: number }) {
  const slaBreach = msg.slaHoursLeft <= 0;
  const slaTight = msg.slaHoursLeft > 0 && msg.slaHoursLeft < 1.5;
  const mm = Math.floor(msg.durationSeconds / 60).toString().padStart(2, "0");
  const ss = (msg.durationSeconds % 60).toString().padStart(2, "0");

  return (
    <Shimmer className="rounded-2xl">
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 + index * 0.05 }}
      whileHover={{ y: -3 }}
      className={cn(
        "group relative overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-xl",
        !msg.watched && "ring-1 ring-rose-500/20",
      )}
    >
      {/* Unwatched badge */}
      {!msg.watched && (
        <span className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white shadow-md">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
          </span>
          Nouveau
        </span>
      )}

      {/* Thumbnail */}
      <button className={cn("relative block h-24 w-full overflow-hidden bg-gradient-to-br", msg.thumbGradient)}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(255,255,255,0.3),transparent_55%)]" />
        <motion.span
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-foreground shadow-xl transition-transform group-hover:scale-110">
            <PlayCircleIcon className="h-7 w-7 fill-current" />
          </span>
        </motion.span>
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/50 px-1.5 py-0.5 text-[10px] font-mono text-white backdrop-blur-sm">
          {mm}:{ss}
        </span>
      </button>

      {/* Body */}
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2">
          <Avatar className="h-6 w-6 shrink-0">
            <AvatarFallback className={cn("text-[8px] font-bold text-white bg-gradient-to-br", msg.clientAccent)}>
              {msg.clientInitials}
            </AvatarFallback>
          </Avatar>
          <span className="text-xs font-semibold truncate">{msg.clientName}</span>
          <span className="text-[10px] text-muted-foreground/70">· {msg.hoursAgo}h</span>
        </div>

        <p className="text-[13px] font-semibold tracking-tight line-clamp-2">{msg.topic}</p>

        {/* Transcript teaser */}
        <p className="text-[11px] text-muted-foreground italic line-clamp-2">
          « {msg.transcriptTeaser} »
        </p>

        {/* SLA + action */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t">
          <span
            className={cn(
              "text-[10px] font-bold tabular-nums",
              slaBreach ? "text-rose-600" : slaTight ? "text-amber-600" : "text-emerald-600",
            )}
          >
            {slaBreach ? (
              <span className="inline-flex items-center gap-1">
                <AlertTriangleIcon className="h-2.5 w-2.5" />
                SLA dépassé
              </span>
            ) : (
              <>SLA {msg.slaHoursLeft.toFixed(1)}h</>
            )}
          </span>
          <button
            onClick={() => toast.message("Studio d'enregistrement vidéo en préparation…")}
            className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            <VideoIcon className="h-2.5 w-2.5" />
            Répondre
          </button>
        </div>
      </div>
    </motion.article>
    </Shimmer>
  );
}

// ─── Section: Performance KPIs ──────────────────────────────────────────────

function PerformanceFooter() {
  const toneMap: Record<AgentKPI["tone"], { bg: string; text: string; icon: typeof CheckCircle2Icon }> = {
    emerald: { bg: "bg-emerald-500/10", text: "text-emerald-600", icon: CheckCircle2Icon },
    blue: { bg: "bg-blue-500/10", text: "text-blue-600", icon: ClockIcon },
    violet: { bg: "bg-violet-500/10", text: "text-violet-600", icon: StarIcon },
    amber: { bg: "bg-amber-500/10", text: "text-amber-600", icon: GaugeIcon },
    rose: { bg: "bg-rose-500/10", text: "text-rose-600", icon: AlertTriangleIcon },
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
    >
      {AGENT_KPIS.map((k, i) => {
        const tone = toneMap[k.tone];
        const Icon = tone.icon;
        return (
          <motion.div
            key={k.label}
            whileHover={{ y: -2 }}
            transition={{ delay: 0.04 * i }}
            className="rounded-2xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{k.label}</p>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <p className="text-xl font-bold tabular-nums">{k.value}</p>
                  {k.sublabel && <span className="text-[11px] text-muted-foreground">{k.sublabel}</span>}
                </div>
                {k.trend && (
                  <span
                    className={cn(
                      "mt-1.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                      k.trendPositive ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600",
                    )}
                  >
                    {k.trendPositive ? <TrendingUpIcon className="h-2.5 w-2.5" /> : <TrendingDownIcon className="h-2.5 w-2.5" />}
                    {k.trend}
                  </span>
                )}
              </div>
              <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", tone.bg)}>
                <Icon className={cn("h-5 w-5", tone.text)} />
              </div>
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

// ─── Section: Mirror panel — show what client sees in real time ─────────────

function ClientMirrorPanel({ presence }: { presence: AgentPresence }) {
  const meta = AGENT_PRESENCE.find((p) => p.id === presence) ?? AGENT_PRESENCE[0];
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
      className="relative overflow-hidden rounded-2xl border border-dashed border-violet-500/30 bg-gradient-to-br from-violet-500/[0.04] via-purple-500/[0.05] to-fuchsia-500/[0.04] p-4"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm shrink-0">
          <EyeIcon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold tracking-tight">Vue client en temps réel</h3>
            <Badge variant="outline" className="gap-1 bg-violet-500/10 text-violet-600 border-violet-500/30 text-[9px]">
              <SparklesIcon className="h-2.5 w-2.5" />
              MIRROR
            </Badge>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Voici exactement ce que voit le client à propos de toi.
          </p>

          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg border bg-background/80 p-3 backdrop-blur-sm">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Ton statut</p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className={cn("h-2 w-2 rounded-full", meta.dot)} />
                <span className={cn("text-xs font-semibold", meta.text)}>{meta.label}</span>
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">{meta.clientSeesAs}</p>
            </div>
            <div className="rounded-lg border bg-background/80 p-3 backdrop-blur-sm">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Ton ETA visible</p>
              <p className="mt-1 text-xs font-semibold">~ 8 min</p>
              <p className="text-[10px] text-muted-foreground">Calculé depuis ta charge actuelle</p>
            </div>
            <div className="rounded-lg border bg-background/80 p-3 backdrop-blur-sm">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Ton match-score affiché</p>
              <p className="mt-1 text-xs font-semibold inline-flex items-center gap-1">
                ⭐ 4.9 / 5 <span className="text-muted-foreground font-normal">· FR · EN · ES</span>
              </p>
              <p className="text-[10px] text-muted-foreground">Sur 217 sessions</p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Header ──────────────────────────────────────────────────────────────────

function AgentHeader() {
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
          className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/30"
        >
          <HeadphonesIcon className="h-5 w-5" />
          {/* Live indicator dot */}
          <span className="absolute -top-1 -right-1 inline-flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-background" />
          </span>
        </motion.div>
        <div>
          <p className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
            <span>{greeting.emoji}</span>
            <span>{greeting.text}, Sara</span>
          </p>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
              Cockpit Support
            </span>
            <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-[10px]">
              <RouteIcon className="h-2.5 w-2.5 mr-1" />
              Agent
            </Badge>
          </h1>
          <p className="text-sm text-muted-foreground">
            Ta file, ta journée, tes perfs — orchestrés pour toi.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="outline" className="gap-1">
          <RadioIcon className="h-3 w-3 text-emerald-500" />
          {INCOMING_REQUESTS.length} en file
        </Badge>
        <Badge variant="outline" className="gap-1 border-rose-500/30 bg-rose-500/10 text-rose-600">
          <AlertTriangleIcon className="h-3 w-3" />
          {INCOMING_REQUESTS.filter(r => r.slaMinutesLeft < 0).length} SLA dépassé
        </Badge>
      </div>
    </motion.div>
  );
}

// ─── FlowStateBadge — "you're on a streak" delight ────────────────────────

function FlowStateBadge({ streak }: { streak: number }) {
  const fire = streak >= 5;
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.2, type: "spring", stiffness: 280 }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
        fire
          ? "border-orange-500/40 bg-gradient-to-r from-orange-500/15 to-amber-500/15 text-orange-600"
          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
      )}
    >
      <motion.span
        animate={fire ? { scale: [1, 1.2, 1], rotate: [0, -6, 6, 0] } : {}}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        className="text-sm"
      >
        {fire ? "🔥" : "✨"}
      </motion.span>
      <span>Série · {streak} résolu{streak > 1 ? "s" : ""}</span>
    </motion.div>
  );
}

// ─── EnergyMeter — gentle "take a break" hint when the day grinds on ──────

function EnergyMeter({ value }: { value: number }) {
  // value 0..100, lower = needs a break
  const lowEnergy = value < 35;
  return (
    <div className="flex items-center gap-2">
      <BatteryMediumIcon
        className={cn(
          "h-3.5 w-3.5 shrink-0",
          lowEnergy ? "text-rose-500" : value < 65 ? "text-amber-500" : "text-emerald-500",
        )}
      />
      <div className="relative h-1.5 w-20 rounded-full bg-muted overflow-hidden">
        <motion.div
          className={cn(
            "absolute inset-y-0 left-0 rounded-full",
            lowEnergy ? "bg-rose-500" : value < 65 ? "bg-amber-500" : "bg-emerald-500",
          )}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <span className="text-[10px] font-semibold tabular-nums text-muted-foreground">{value}%</span>
      {lowEnergy && (
        <motion.span
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-[10px] inline-flex items-center gap-1 text-rose-600"
        >
          <CoffeeIcon className="h-3 w-3" />
          Pause ?
        </motion.span>
      )}
    </div>
  );
}

// ─── TeamPresenceRibbon — see your colleagues' status at a glance ─────────

function TeamPresenceRibbon() {
  const statusMeta = {
    online: { label: "Disponible", dot: "bg-emerald-500", text: "text-emerald-600" },
    busy: { label: "En appel", dot: "bg-amber-500", text: "text-amber-600" },
    away: { label: "Pause", dot: "bg-slate-400", text: "text-slate-500" },
    offline: { label: "Hors ligne", dot: "bg-rose-500", text: "text-rose-600" },
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.05 }}
      className="relative overflow-hidden rounded-2xl border bg-card p-3"
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-500/[0.03] via-transparent to-violet-500/[0.03]" />
      <div className="relative flex items-center gap-3">
        <p className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Équipe
        </p>
        <div className="flex flex-1 items-center gap-2 overflow-x-auto scrollbar-none">
          {TEAM_PRESENCE.map((p, i) => {
            const agent = SUPPORT_AGENTS.find((a) => a.id === p.agentId);
            if (!agent) return null;
            const meta = statusMeta[p.status];
            return (
              <motion.div
                key={p.agentId}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.08 + i * 0.05 }}
                className="group flex shrink-0 items-center gap-2 rounded-full border border-border/60 bg-background/70 px-2 py-1 transition-shadow hover:shadow-md"
                title={`${agent.name} · ${meta.label}`}
              >
                <div className="relative">
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className={cn("text-[9px] font-bold text-white bg-gradient-to-br", agent.accent)}>
                      {agent.initials}
                    </AvatarFallback>
                  </Avatar>
                  <span
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-background",
                      meta.dot,
                    )}
                  >
                    {p.status === "online" && (
                      <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75" />
                    )}
                  </span>
                </div>
                <span className="text-[11px] font-medium">{agent.name.split(" ")[0]}</span>
                <span className={cn("text-[10px]", meta.text)}>·</span>
                <span className="text-[10px] text-muted-foreground truncate max-w-[140px]">
                  {p.context}
                </span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

// ─── MoodChip — sentiment of an incoming request, shown next to urgency ───

function MoodChip({ requestId }: { requestId: string }) {
  const moodId = REQUEST_MOOD[requestId];
  if (!moodId) return null;
  const mood = MOODS.find((m) => m.id === moodId);
  if (!mood) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0 text-[9px] font-bold uppercase",
        mood.ring.replace("ring-", "border-"),
        "bg-muted/40",
      )}
      title={`Sentiment détecté par l'IA : ${mood.label} — ${mood.blurb}`}
    >
      <span>{mood.emoji}</span>
      <span className="text-muted-foreground">{mood.label}</span>
    </span>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────

export function ReunionsAgentContent() {
  const [presence, setPresence] = useState<AgentPresence>("busy");
  const [confettiKey, setConfettiKey] = useState(0);

  // Live meeting room state. From the agent's perspective the CLIENT is the
  // remote participant; the agent (us) is local. The room reuses the same
  // MeetingRoom component as the client view via the PartyInfo abstraction.
  const [activeRoom, setActiveRoom] = useState<{
    meeting: ScheduledMeeting;
    remote: PartyInfo;
  } | null>(null);

  const liveSlot = AGENT_TODAY.find((s) => s.isLive);

  // "Self" — the agent currently logged in. We default to the first support
  // agent for the demo; in real wiring this comes from the auth session.
  const selfAgent = SUPPORT_AGENTS[0];
  const localAsAgent: PartyInfo = {
    name: selfAgent.name,
    initials: selfAgent.initials,
    accent: selfAgent.accent,
    title: selfAgent.title,
    roleLabel: "Hôte",
  };

  const handleAccept = (req: IncomingRequest) => {
    if (req.urgency === "critical") setConfettiKey((k) => k + 1);
    // Build a synthetic ScheduledMeeting from the request (start = now).
    const formatDuration = req.formatId === "quick" ? 15 : req.formatId === "deep" ? 60 : 30;
    const meeting: ScheduledMeeting = {
      id: req.id,
      title: req.topic,
      startsInMinutes: 0,
      durationMinutes: formatDuration,
      agentId: selfAgent.id,
      formatId: req.formatId,
      brief: req.brief,
      tags: req.tags,
      status: "live",
    };
    setActiveRoom({
      meeting,
      remote: {
        name: req.clientName,
        initials: req.clientInitials,
        accent: req.clientAccent,
        title: `${req.plan} · ${req.locale}`,
        roleLabel: "Client",
      },
    });
    toast.success(`Tu rejoins ${req.clientName.split(" ")[0]}`, {
      description: "Le client est notifié que tu arrives.",
    });
  };

  const handleOpenLiveSlot = (slot: AgentSlot) => {
    // Reconstruct a meeting + remote party from the live slot.
    const meeting: ScheduledMeeting = {
      id: slot.id,
      title: slot.topic ?? "Réunion en cours",
      startsInMinutes: 0,
      durationMinutes: slot.durationMinutes,
      agentId: selfAgent.id,
      formatId: slot.formatId ?? "standard",
      status: "live",
    };
    setActiveRoom({
      meeting,
      remote: {
        name: slot.clientName ?? "Client",
        initials: slot.clientInitials ?? "CL",
        accent: slot.clientAccent ?? "from-slate-500 to-slate-600",
        roleLabel: "Client",
      },
    });
  };

  const handleReschedule = (req: IncomingRequest) => {
    toast.message(`Reprogrammation envoyée à ${req.clientName.split(" ")[0]}`, {
      description: "3 créneaux proposés via email",
    });
  };

  const handleDecline = (req: IncomingRequest) => {
    toast.message(`Demande passée à un collègue`, {
      description: `${req.clientName.split(" ")[0]} est notifié et placé dans la file de l'agent suivant`,
    });
  };

  // Workload reflects current presence — busy = high, available = current capacity
  const workload = presence === "busy" ? 78 : presence === "available" ? 62 : presence === "away" ? 30 : 0;

  return (
    <div className="relative space-y-5 pb-24">
      <MeshBackdrop />
      <AgentHeader />
      <TeamPresenceRibbon />
      <PresenceBar presence={presence} onChange={setPresence} workload={workload} />

      {liveSlot && <LiveCallHero slot={liveSlot} onExpand={() => handleOpenLiveSlot(liveSlot)} />}

      {/* Main grid: queue + right rail */}
      <SectionReveal>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <IncomingQueue
              onAccept={handleAccept}
              onReschedule={handleReschedule}
              onDecline={handleDecline}
            />
          </div>
          <div className="space-y-4">
            <TodayAgendaRail />
            <ActivityFeed />
          </div>
        </div>
      </SectionReveal>

      {/* Mirror panel — what the client sees */}
      <SectionReveal>
        <ClientMirrorPanel presence={presence} />
      </SectionReveal>

      {/* Async messages */}
      <SectionReveal>
        <AsyncInbox />
      </SectionReveal>

      {/* Performance footer */}
      <SectionReveal>
        <PerformanceFooter />
      </SectionReveal>

      {/* Confetti on critical accept */}
      <ConfettiBurst trigger={confettiKey} />

      {/* Full-screen meeting room when the agent enters a call.
          Agent is local, client is remote. */}
      {activeRoom && (
        <MeetingRoom
          meeting={activeRoom.meeting}
          remote={activeRoom.remote}
          local={localAsAgent}
          onClose={() => setActiveRoom(null)}
        />
      )}
    </div>
  );
}
