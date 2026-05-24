"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  VideoIcon,
  VideoOffIcon,
  MicIcon,
  MicOffIcon,
  ScreenShareIcon,
  PhoneOffIcon,
  MessageSquareIcon,
  UsersIcon,
  SettingsIcon,
  HandIcon,
  SmileIcon,
  XIcon,
  RadioIcon,
  MaximizeIcon,
  MinimizeIcon,
  SendIcon,
  StarIcon,
  CheckIcon,
  SparklesIcon,
  Loader2Icon,
  AlertCircleIcon,
  ShieldOffIcon,
  CopyIcon,
  RefreshCwIcon,
  WifiIcon,
  ChevronDownIcon,
  Volume2Icon,
  PlayIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  MEETING_FORMATS,
  type ScheduledMeeting,
} from "./reunions-data";

// ─── Party info — generic "person on the call" — used for both the remote
// participant and the local user. Decouples MeetingRoom from any specific
// role so the same component renders for client AND agent perspectives.

export interface PartyInfo {
  name: string;
  initials: string;
  /** Tailwind gradient (e.g. "from-fuchsia-500 to-pink-500") used for avatars. */
  accent: string;
  /** Optional job title or context line shown under the name. */
  title?: string;
  /** Optional role label for the participants panel ("Client", "Hôte"…). */
  roleLabel?: string;
}

// Sensible default for the local user when the caller doesn't supply one.
const DEFAULT_LOCAL: PartyInfo = {
  name: "Toi",
  initials: "VS",
  accent: "from-violet-500 to-purple-600",
  roleLabel: "Client",
};

// ═══════════════════════════════════════════════════════════════════════════
//                              TYPES + DATA
// ═══════════════════════════════════════════════════════════════════════════

type Phase = "permission-pending" | "lobby" | "joining" | "in-call" | "ended" | "permission-denied";

interface FloatingReaction {
  id: number;
  emoji: string;
  /** Horizontal jitter so multiple reactions don't perfectly overlap. */
  offsetX: number;
}

interface ChatMessage {
  id: number;
  /** Who sent it — local user or the other party. */
  from: "you" | "remote";
  /** Display name — kept simple. */
  author: string;
  text: string;
  /** ISO time stamp; rendered as HH:mm. */
  ts: string;
}

const REACTION_EMOJIS = ["👍", "🎉", "❤️", "😂", "🤔", "👏", "🚀", "🔥"];

/** Build seed messages from the remote party — runs once per room open. */
function buildSeedChat(remoteFirstName: string): ChatMessage[] {
  return [
    {
      id: 1,
      from: "remote",
      author: remoteFirstName,
      text: "Bonjour ! Je suis prêt·e quand tu veux 👋",
      ts: new Date(Date.now() - 60_000).toISOString(),
    },
    {
      id: 2,
      from: "remote",
      author: remoteFirstName,
      text: "J'ai bien reçu le brief — on prend les choses dans l'ordre.",
      ts: new Date(Date.now() - 30_000).toISOString(),
    },
  ];
}

// ═══════════════════════════════════════════════════════════════════════════
//                          MEDIA HOOK (getUserMedia)
// ═══════════════════════════════════════════════════════════════════════════

interface MediaState {
  stream: MediaStream | null;
  error: string | null;
  /** Specific reason code so the UI can show targeted help. */
  errorKind: "in-use" | "denied" | "not-found" | "insecure" | "constraint" | "unknown" | null;
  /** Pending = first request not resolved yet; falls through to denied or ready. */
  status: "idle" | "pending" | "ready" | "denied";
}

/**
 * Acquire the user's camera + microphone via getUserMedia. The stream stays
 * alive for the lifetime of the hook; mute/cam toggles flip individual
 * `track.enabled` flags instead of re-requesting permission.
 *
 * Tracks are stopped only on unmount (cleanup) — never between phases — so
 * users don't get a re-prompt when transitioning lobby → in-call.
 *
 * Error handling is granular: `NotReadableError` typically means another tab
 * already holds the device (very common in our app where Transcription audio
 * grabs the mic), and we want the UI to say so explicitly.
 */
function useUserMedia(audio: boolean, video: boolean) {
  const [state, setState] = useState<MediaState>({ stream: null, error: null, errorKind: null, status: "idle" });
  const streamRef = useRef<MediaStream | null>(null);

  const request = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setState({
        stream: null,
        error: "Ce navigateur ne supporte pas l'accès média. Essaie Chrome ou Firefox récent.",
        errorKind: "insecure",
        status: "denied",
      });
      return;
    }
    setState((s) => ({ ...s, status: "pending", error: null, errorKind: null }));
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio, video });
      streamRef.current = stream;
      setState({ stream, error: null, errorKind: null, status: "ready" });
    } catch (err) {
      let kind: MediaState["errorKind"] = "unknown";
      let message = "Échec de l'accès média.";
      if (err instanceof DOMException) {
        switch (err.name) {
          case "NotAllowedError":
          case "SecurityError":
            kind = "denied";
            message =
              "Chrome bloque l'accès pour ce site. Clique sur l'icône caméra/cadenas à gauche de la barre d'URL, choisis « Toujours autoriser », puis recharge la page.";
            break;
          case "NotFoundError":
          case "DevicesNotFoundError":
            kind = "not-found";
            message = "Aucune caméra ou micro détecté sur ce poste.";
            break;
          case "NotReadableError":
          case "TrackStartError":
            // The classic "another tab is using the camera/mic" case.
            kind = "in-use";
            message =
              "Ta caméra ou ton micro est déjà utilisé par un autre onglet ou logiciel (Transcription audio, Zoom, Meet…). Ferme les autres usages et réessaie.";
            break;
          case "OverconstrainedError":
          case "ConstraintNotSatisfiedError":
            kind = "constraint";
            message = "Aucun device ne correspond aux contraintes demandées. Branche un casque/webcam et réessaie.";
            break;
          default:
            kind = "unknown";
            message = `Erreur ${err.name} : ${err.message}`;
        }
      } else if (err instanceof Error) {
        message = err.message;
      }
      setState({ stream: null, error: message, errorKind: kind, status: "denied" });
    }
  }, [audio, video]);

  useEffect(() => {
    request();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-retry when the user grants permission post-denial via the URL bar's
  // permission panel. Chrome won't push the new state to our existing
  // getUserMedia state — but `navigator.permissions.query()` emits a 'change'
  // event we can listen to. Re-fires getUserMedia once both camera + mic
  // are granted.
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.permissions?.query) return;

    let camStatus: PermissionStatus | null = null;
    let micStatus: PermissionStatus | null = null;

    const handler = () => {
      if (
        camStatus?.state === "granted" &&
        micStatus?.state === "granted" &&
        !streamRef.current
      ) {
        request();
      }
    };

    // The Permissions API typing doesn't include "camera"/"microphone" in
    // the standard `PermissionName` union, but Chrome/Firefox accept them.
    // We cast to keep TS happy.
    (async () => {
      try {
        camStatus = await navigator.permissions.query({ name: "camera" as PermissionName });
        micStatus = await navigator.permissions.query({ name: "microphone" as PermissionName });
        camStatus.addEventListener("change", handler);
        micStatus.addEventListener("change", handler);
      } catch {
        // Permissions API doesn't support these names on this browser — silent.
      }
    })();

    return () => {
      camStatus?.removeEventListener("change", handler);
      micStatus?.removeEventListener("change", handler);
    };
  }, [request]);

  // Safety net 1 — Chrome's permission change event isn't always reliable.
  // When the user closes the permission popup (or comes back to the tab),
  // `focus` and `visibilitychange` fire — that's a great moment to retry.
  useEffect(() => {
    if (state.status !== "denied" || streamRef.current) return;

    const tryAgain = () => {
      if (!streamRef.current) request();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") tryAgain();
    };

    window.addEventListener("focus", tryAgain);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", tryAgain);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [state.status, request]);

  // Safety net 2 — slow poll. Some browsers / Chrome versions miss BOTH the
  // permission-change event and the focus event, especially when the
  // permission panel is closed by clicking outside it. Re-attempt every 2s
  // while we're stuck in denied, until either a stream lands or unmount.
  useEffect(() => {
    if (state.status !== "denied" || streamRef.current) return;
    const id = setInterval(() => {
      if (!streamRef.current) request();
    }, 2000);
    return () => clearInterval(id);
  }, [state.status, request]);

  /**
   * On-demand acquisition of a single track kind ("audio" or "video"), used
   * when the user clicks the mic/cam toggle from inside the call without
   * having a track for that kind yet. Returns true on success.
   *
   * If we already have a stream, the new track is added to it so existing
   * <video> bindings keep working. Otherwise we initialize the stream.
   */
  const acquire = useCallback(async (kind: "audio" | "video"): Promise<boolean> => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return false;
    // Already have this kind alive? Bail.
    const existing = streamRef.current?.getTracks().find((t) => t.kind === kind && t.readyState === "live");
    if (existing) return true;

    try {
      const newStream = await navigator.mediaDevices.getUserMedia(
        kind === "audio" ? { audio: true, video: false } : { audio: false, video: true },
      );
      const newTracks = newStream.getTracks();
      if (streamRef.current) {
        // Splice the new tracks onto the existing stream so the bound <video>
        // doesn't need to be re-attached.
        newTracks.forEach((t) => streamRef.current!.addTrack(t));
        // Force a state re-render so consumers re-read tracks/audio level.
        setState((s) => ({ ...s, stream: streamRef.current, status: "ready", error: null, errorKind: null }));
      } else {
        streamRef.current = newStream;
        setState({ stream: newStream, error: null, errorKind: null, status: "ready" });
      }
      return true;
    } catch (err) {
      const message =
        err instanceof DOMException && err.name === "NotReadableError"
          ? "Le device est déjà utilisé par un autre onglet ou logiciel."
          : err instanceof DOMException && err.name === "NotAllowedError"
            ? "Permission refusée. Autorise depuis la barre d'URL."
            : err instanceof Error
              ? err.message
              : "Acquisition impossible.";
      // Toast surface — handler-level rather than full denial screen, since
      // the user is already in the call and we just couldn't get this one track.
      import("sonner").then(({ toast }) => toast.error("Activation impossible", { description: message })).catch(() => { /* ignore */ });
      return false;
    }
  }, []);

  return { ...state, retry: request, acquire };
}

// ═══════════════════════════════════════════════════════════════════════════
//                       AUDIO LEVEL ANALYSER (Web Audio API)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Polls the local mic for a normalized 0..100 audio level using an
 * AnalyserNode. Used to draw the speaking indicator + lobby mic meter.
 *
 * Returns 0 when the stream isn't ready or when the mic is muted via
 * `track.enabled = false` (the analyser still reads zeros).
 */
function useAudioLevel(stream: MediaStream | null, enabled: boolean): number {
  const [level, setLevel] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!stream || !enabled) {
      setLevel(0);
      return;
    }
    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) return;

    // Use a 'webkit' fallback for Safari. We type via a narrow window cast.
    const Ctx =
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ||
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;

    const ctx = new Ctx();
    // Need to resume in case the context starts suspended (autoplay policies).
    ctx.resume().catch(() => { /* ignore */ });
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.6;
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const avg = sum / data.length; // 0..255
      // Map to a perceptually friendly 0..100 with a soft floor cut.
      const normalized = Math.min(100, Math.max(0, (avg - 4) * 1.6));
      setLevel(normalized);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      source.disconnect();
      ctx.close().catch(() => { /* ignore */ });
    };
  }, [stream, enabled]);

  return level;
}

// ═══════════════════════════════════════════════════════════════════════════
//                       DEVICE ENUMERATION (Settings)
// ═══════════════════════════════════════════════════════════════════════════

interface DeviceList {
  cameras: MediaDeviceInfo[];
  mics: MediaDeviceInfo[];
  speakers: MediaDeviceInfo[];
}

function useDevices(streamReady: boolean) {
  const [devices, setDevices] = useState<DeviceList>({ cameras: [], mics: [], speakers: [] });

  useEffect(() => {
    // Only enumerate after a stream is alive — pre-permission, labels are empty.
    if (!streamReady || !navigator.mediaDevices?.enumerateDevices) return;
    let cancelled = false;
    navigator.mediaDevices.enumerateDevices().then((list) => {
      if (cancelled) return;
      setDevices({
        cameras: list.filter((d) => d.kind === "videoinput"),
        mics: list.filter((d) => d.kind === "audioinput"),
        speakers: list.filter((d) => d.kind === "audiooutput"),
      });
    }).catch(() => { /* ignore */ });
    return () => {
      cancelled = true;
    };
  }, [streamReady]);

  return devices;
}

// ═══════════════════════════════════════════════════════════════════════════
//                         SMALL VISUAL HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/** Vertical mic level meter — 10 bars that light up based on level (0..100). */
function MicLevelMeter({ level, vertical = false }: { level: number; vertical?: boolean }) {
  const bars = 12;
  const active = Math.round((level / 100) * bars);
  return (
    <span className={cn("inline-flex items-end gap-0.5", vertical && "flex-col")} aria-hidden>
      {Array.from({ length: bars }).map((_, i) => {
        const on = i < active;
        const colorStop =
          i >= bars - 2 ? "bg-rose-500" : i >= bars - 5 ? "bg-amber-500" : "bg-emerald-500";
        return (
          <span
            key={i}
            className={cn(
              "w-1 rounded-full transition-colors",
              on ? colorStop : "bg-white/15",
            )}
            style={{ height: `${5 + i * 1.4}px` }}
          />
        );
      })}
    </span>
  );
}

/** Horizontal speaking bar — flat row of 5 bars under the user's name. */
function SpeakingBars({ level }: { level: number }) {
  return (
    <span className="inline-flex items-end gap-0.5 h-2" aria-hidden>
      {[20, 40, 60, 80, 100].map((threshold, i) => (
        <span
          key={i}
          className={cn(
            "w-0.5 rounded-full transition-all",
            level > threshold - 10 ? "bg-emerald-400" : "bg-white/20",
          )}
          style={{ height: level > threshold - 10 ? `${50 + i * 10}%` : "30%" }}
        />
      ))}
    </span>
  );
}

/** Format seconds as HH:MM:SS (or M:SS for short calls). */
function formatElapsed(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

// ═══════════════════════════════════════════════════════════════════════════
//                     DENIED HELP — tailored guidance per error
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Renders the correct help block based on WHY the media request failed.
 * The most common in this app is "in-use" — a sibling tab (typically the
 * Transcription audio feature) already holds the mic.
 */
function DeniedHelp({
  errorKind,
  error,
  onRetry,
}: {
  errorKind: MediaState["errorKind"];
  error: string | null;
  onRetry: () => void;
}) {
  // Build a kind-specific bundle: icon, title, action label, bullet checklist.
  const config = useMemo(() => {
    switch (errorKind) {
      case "in-use":
        return {
          icon: AlertCircleIcon,
          tone: "amber",
          title: "Caméra ou micro déjà utilisé",
          tips: [
            "Ferme l'onglet **Transcription audio** s'il est ouvert",
            "Quitte Zoom, Meet ou Teams en arrière-plan",
            "Aucun autre onglet Dalenda ne doit être dans la salle",
          ],
        };
      case "denied":
        return {
          icon: ShieldOffIcon,
          tone: "rose",
          title: "Permission refusée par le navigateur",
          tips: [
            "Clique l'icône 🎥 ou 🔒 à gauche de la barre d'URL",
            "Mets caméra **et** micro sur « Toujours autoriser »",
            "Recharge la page (F5) puis réessaie",
          ],
        };
      case "not-found":
        return {
          icon: MicOffIcon,
          tone: "rose",
          title: "Aucun device détecté",
          tips: [
            "Branche un casque ou une webcam USB",
            "Vérifie que ton micro intégré n'est pas désactivé",
            "Redémarre le navigateur si tu viens de le brancher",
          ],
        };
      case "insecure":
        return {
          icon: ShieldOffIcon,
          tone: "rose",
          title: "Navigateur incompatible",
          tips: [
            "Utilise Chrome, Edge ou Firefox récent",
            "L'accès média nécessite un contexte sécurisé (HTTPS ou localhost)",
          ],
        };
      case "constraint":
        return {
          icon: SettingsIcon,
          tone: "amber",
          title: "Aucun device compatible",
          tips: ["Branche un casque ou une webcam et réessaie"],
        };
      default:
        return {
          icon: AlertCircleIcon,
          tone: "rose",
          title: "Accès média impossible",
          tips: ["Réessaie · si ça persiste, recharge la page"],
        };
    }
  }, [errorKind]);
  const Icon = config.icon;
  const toneClasses =
    config.tone === "amber"
      ? "bg-amber-500/10 text-amber-400"
      : "bg-rose-500/10 text-rose-400";

  return (
    <div className="text-center max-w-sm px-6">
      <div className={cn("mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl", toneClasses)}>
        <Icon className="h-7 w-7" />
      </div>
      <p className="mt-4 text-sm font-semibold text-white">{config.title}</p>
      {error && <p className="mt-1 text-xs text-white/70 leading-relaxed">{error}</p>}
      <ul className="mt-4 space-y-1.5 text-left text-[11px] text-white/70">
        {config.tips.map((tip, i) => (
          <li key={i} className="flex items-start gap-2">
            <CheckIcon className="h-3 w-3 mt-0.5 shrink-0 text-emerald-400" />
            <span dangerouslySetInnerHTML={{ __html: tip.replace(/\*\*(.+?)\*\*/g, '<strong class="text-white">$1</strong>') }} />
          </li>
        ))}
      </ul>
      {/* Hint for the common "just granted permission" case */}
      <div className="mt-3 inline-flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/[0.06] px-3 py-2 text-left text-[10px] text-emerald-200">
        <SparklesIcon className="h-3 w-3 mt-0.5 shrink-0 text-emerald-400" />
        <span>
          Si tu viens d'autoriser depuis la barre d'URL, l'app détecte le changement automatiquement.
          Sinon clique <strong className="text-white">Réessayer</strong> ou recharge avec F5.
        </span>
      </div>
      <div className="mt-4 flex justify-center gap-2">
        <Button onClick={onRetry} variant="outline" className="gap-1.5 border-white/20 bg-white/5 text-white hover:bg-white/10">
          <RefreshCwIcon className="h-3.5 w-3.5" />
          Réessayer
        </Button>
        <Button
          onClick={() => window.location.reload()}
          variant="outline"
          className="gap-1.5 border-white/20 bg-white/5 text-white hover:bg-white/10"
        >
          Recharger la page
        </Button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//                          PHASE: LOBBY (pre-join)
// ═══════════════════════════════════════════════════════════════════════════

function LobbyScreen({
  meeting,
  remote,
  local,
  stream,
  status,
  error,
  errorKind,
  retry,
  micOn,
  camOn,
  onToggleMic,
  onToggleCam,
  onJoin,
  onClose,
}: {
  meeting: ScheduledMeeting;
  remote: PartyInfo;
  local: PartyInfo;
  stream: MediaStream | null;
  status: MediaState["status"];
  error: string | null;
  errorKind: MediaState["errorKind"];
  retry: () => void;
  micOn: boolean;
  camOn: boolean;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onJoin: () => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const level = useAudioLevel(stream, micOn);
  const format = MEETING_FORMATS.find((f) => f.id === meeting.formatId) ?? MEETING_FORMATS[1];

  // Attach stream to <video> when it lands — also re-runs when `camOn`
  // flips, because the <video> is conditionally rendered (it unmounts on
  // cam-off and remounts on cam-on, losing its srcObject otherwise).
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream, camOn]);

  const denied = status === "denied";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", damping: 26, stiffness: 280 }}
        className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 shadow-2xl"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20"
          aria-label="Annuler"
        >
          <XIcon className="h-4 w-4" />
        </button>

        <div className="grid md:grid-cols-[1.4fr_1fr]">
          {/* LEFT — Camera preview */}
          <div className="relative h-[420px] md:h-auto bg-gradient-to-br from-zinc-900 via-zinc-950 to-black overflow-hidden">
            {/* Ambient gradient blobs */}
            <motion.div
              animate={{ x: [0, 16, 0], y: [0, -10, 0] }}
              transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute -right-24 -top-24 h-60 w-60 rounded-full bg-violet-600/20 blur-3xl"
            />
            <motion.div
              animate={{ x: [0, -12, 0], y: [0, 10, 0] }}
              transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl"
            />

            {/* Video preview */}
            {status === "ready" && camOn ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="absolute inset-0 h-full w-full object-cover scale-x-[-1]"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                {status === "pending" && (
                  <div className="text-center text-white/70">
                    <Loader2Icon className="mx-auto h-8 w-8 animate-spin" />
                    <p className="mt-3 text-sm">Demande d'autorisation caméra/micro…</p>
                  </div>
                )}
                {status === "ready" && !camOn && (
                  <div className="text-center">
                    <Avatar className="mx-auto h-24 w-24 ring-4 ring-white/10">
                      <AvatarFallback className={cn("text-3xl font-bold bg-gradient-to-br text-white", local.accent)}>
                        {local.initials}
                      </AvatarFallback>
                    </Avatar>
                    <p className="mt-4 text-sm text-white/70 inline-flex items-center gap-1.5">
                      <VideoOffIcon className="h-4 w-4" />
                      Caméra désactivée
                    </p>
                  </div>
                )}
                {denied && (
                  <DeniedHelp errorKind={errorKind} error={error} onRetry={retry} />
                )}
              </div>
            )}

            {/* Live mic level (bottom-left) */}
            {status === "ready" && (
              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 backdrop-blur-md">
                <MicIcon className={cn("h-3.5 w-3.5", micOn ? "text-emerald-400" : "text-rose-400")} />
                <MicLevelMeter level={micOn ? level : 0} />
                {!micOn && <span className="text-[10px] font-semibold text-rose-400 uppercase">Muet</span>}
              </div>
            )}

            {/* Pre-join controls */}
            {status === "ready" && (
              <div className="absolute bottom-4 right-4 flex items-center gap-2">
                <button
                  onClick={onToggleMic}
                  className={cn(
                    "inline-flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition-all",
                    micOn ? "bg-white/15 text-white hover:bg-white/25" : "bg-rose-500 text-white shadow-lg shadow-rose-500/40",
                  )}
                  title={micOn ? "Couper le micro" : "Activer le micro"}
                >
                  {micOn ? <MicIcon className="h-4 w-4" /> : <MicOffIcon className="h-4 w-4" />}
                </button>
                <button
                  onClick={onToggleCam}
                  className={cn(
                    "inline-flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition-all",
                    camOn ? "bg-white/15 text-white hover:bg-white/25" : "bg-rose-500 text-white shadow-lg shadow-rose-500/40",
                  )}
                  title={camOn ? "Couper la caméra" : "Activer la caméra"}
                >
                  {camOn ? <VideoIcon className="h-4 w-4" /> : <VideoOffIcon className="h-4 w-4" />}
                </button>
              </div>
            )}
          </div>

          {/* RIGHT — Meeting info + Join */}
          <div className="relative bg-zinc-950 text-white p-6 md:p-8 flex flex-col">
            <Badge variant="outline" className="self-start gap-1 border-violet-500/40 bg-violet-500/10 text-violet-300">
              <SparklesIcon className="h-3 w-3" />
              Pré-rejoindre
            </Badge>

            <h2 className="mt-4 text-2xl font-bold tracking-tight">{meeting.title}</h2>
            <p className="text-sm text-white/60 mt-1">Vérifie ton équipement, puis rejoins la salle quand tu es prêt·e.</p>

            {/* Remote party card */}
            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
              <div className="relative shrink-0">
                <Avatar className="h-11 w-11 ring-2 ring-white/10">
                  <AvatarFallback className={cn("text-xs font-bold text-white bg-gradient-to-br", remote.accent)}>
                    {remote.initials}
                  </AvatarFallback>
                </Avatar>
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-zinc-950" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{remote.name}</p>
                {remote.title && <p className="text-[11px] text-white/60 truncate">{remote.title}</p>}
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-white/50">Format</p>
                <p className="text-xs font-semibold inline-flex items-center gap-1">
                  <format.icon className="h-3 w-3" />
                  {format.label}
                </p>
              </div>
            </div>

            {/* Brief recap */}
            {meeting.brief && (
              <div className="mt-3 rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/50 mb-1.5">
                  Brief envoyé
                </p>
                <p className="text-xs text-white/85 leading-relaxed line-clamp-3">{meeting.brief}</p>
              </div>
            )}

            {/* Tips */}
            <ul className="mt-4 space-y-2 text-[11px] text-white/60">
              <li className="flex items-start gap-2">
                <CheckIcon className="h-3 w-3 mt-0.5 shrink-0 text-emerald-400" />
                <span>Casque/écouteurs recommandés pour éviter l'écho.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckIcon className="h-3 w-3 mt-0.5 shrink-0 text-emerald-400" />
                <span>Tu peux activer le partage d'écran à tout moment depuis la salle.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckIcon className="h-3 w-3 mt-0.5 shrink-0 text-emerald-400" />
                <span>Un résumé IA et le replay arrivent automatiquement après l'appel.</span>
              </li>
            </ul>

            <div className="flex-1" />

            {/* Join button — works even when permissions are denied;
                the user can activate camera/mic from inside the room. */}
            <div className="mt-6 space-y-2">
              <Button
                onClick={onJoin}
                disabled={status === "pending"}
                size="lg"
                className="w-full gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {status === "pending" ? (
                  <>
                    <Loader2Icon className="h-4 w-4 animate-spin" />
                    Préparation…
                  </>
                ) : status === "denied" ? (
                  <>
                    <VideoOffIcon className="h-4 w-4" />
                    Rejoindre sans caméra
                  </>
                ) : (
                  <>
                    <VideoIcon className="h-4 w-4" />
                    Rejoindre maintenant
                  </>
                )}
              </Button>
              {status === "denied" && (
                <p className="text-center text-[10px] text-white/50 leading-relaxed">
                  Tu pourras activer caméra et micro une fois dans la salle.
                </p>
              )}
              <Button onClick={onClose} variant="outline" className="w-full border-white/20 bg-transparent text-white hover:bg-white/10">
                Annuler
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//                          PHASE: IN-CALL
// ═══════════════════════════════════════════════════════════════════════════

function InCallScreen({
  meeting,
  remote,
  local,
  stream,
  screenStream,
  micOn,
  camOn,
  handRaised,
  onToggleMic,
  onToggleCam,
  onToggleScreen,
  onToggleHand,
  onEnd,
  onReaction,
  reactions,
  chatMessages,
  unreadCount,
  onSendChat,
  chatOpen,
  setChatOpen,
  participantsOpen,
  setParticipantsOpen,
  settingsOpen,
  setSettingsOpen,
  elapsed,
}: {
  meeting: ScheduledMeeting;
  remote: PartyInfo;
  local: PartyInfo;
  stream: MediaStream | null;
  screenStream: MediaStream | null;
  micOn: boolean;
  camOn: boolean;
  handRaised: boolean;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleScreen: () => Promise<void>;
  onToggleHand: () => void;
  onEnd: () => void;
  onReaction: (emoji: string) => void;
  reactions: FloatingReaction[];
  chatMessages: ChatMessage[];
  unreadCount: number;
  onSendChat: (text: string) => void;
  chatOpen: boolean;
  setChatOpen: (b: boolean) => void;
  participantsOpen: boolean;
  setParticipantsOpen: (b: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (b: boolean) => void;
  elapsed: number;
}) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);
  const audioLevel = useAudioLevel(stream, micOn);
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-hide controls after 4s of mouse inactivity
  useEffect(() => {
    const onMove = () => {
      setControlsVisible(true);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => setControlsVisible(false), 4_000);
    };
    onMove();
    window.addEventListener("mousemove", onMove);
    return () => {
      window.removeEventListener("mousemove", onMove);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  // Keyboard shortcuts: M (mute), V (cam), E (end), C (chat)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (e.key === "m" || e.key === "M") onToggleMic();
      else if (e.key === "v" || e.key === "V") onToggleCam();
      else if (e.key === "c" || e.key === "C") setChatOpen(!chatOpen);
      else if (e.key === "Escape") setReactionsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onToggleMic, onToggleCam, chatOpen, setChatOpen]);

  // Bind streams to video elements — `camOn` is part of the deps because the
  // local <video> is conditionally rendered: it unmounts on cam-off and
  // remounts on cam-on, losing its srcObject if we only listen to `stream`.
  useEffect(() => {
    if (localVideoRef.current && stream) localVideoRef.current.srcObject = stream;
  }, [stream, camOn]);
  useEffect(() => {
    if (screenVideoRef.current && screenStream) screenVideoRef.current.srcObject = screenStream;
  }, [screenStream]);

  const speaking = audioLevel > 18 && micOn;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] bg-black"
    >
      {/* ─── Main video area ─── */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Remote / screen share / agent placeholder */}
        {screenStream ? (
          <div className="absolute inset-0 bg-black">
            <video
              ref={screenVideoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 h-full w-full object-contain"
            />
            <Badge className="absolute left-4 top-4 gap-1.5 border-emerald-500/40 bg-emerald-500/20 text-emerald-300 backdrop-blur-sm">
              <ScreenShareIcon className="h-3 w-3" />
              Tu partages ton écran
            </Badge>
          </div>
        ) : (
          // Decorative "agent" tile — simulates the remote participant
          <div className={cn("absolute inset-0 bg-gradient-to-br", remote.accent)}>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(255,255,255,0.25),transparent_55%)]" />
            {/* Floating particles for a "live" feel */}
            <FloatingParticles />
            {/* Agent avatar large center */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.04, 1] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="relative"
              >
                {speaking && (
                  <motion.span
                    animate={{ scale: [1, 1.18, 1], opacity: [0.4, 0, 0.4] }}
                    transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
                    className="absolute inset-[-12px] rounded-full bg-white/40"
                  />
                )}
                <Avatar className="h-40 w-40 ring-4 ring-white/30 shadow-2xl">
                  <AvatarFallback className="text-5xl font-bold text-white bg-gradient-to-br from-zinc-700 to-zinc-900">
                    {remote.initials}
                  </AvatarFallback>
                </Avatar>
              </motion.div>
            </div>
            {/* Agent label */}
            <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between">
              <div className="inline-flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 backdrop-blur-md text-white">
                <span className="text-sm font-semibold">{remote.name}</span>
                <span className="text-[10px] text-white/60">·</span>
                <span className="text-[10px] text-white/70">{remote.title}</span>
                <SpeakingBars level={audioLevel} />
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-md text-white text-[10px]">
                <MicIcon className="h-2.5 w-2.5 text-emerald-400" />
                <span className="font-medium">HD</span>
              </div>
            </div>
          </div>
        )}

        {/* Local PIP — bottom-right, draggable visually.
            Shows the live video only when both `camOn` AND a live video track
            exist (covers the "joined without permission" case). */}
        <motion.div
          drag
          dragMomentum={false}
          dragConstraints={{ top: 60, bottom: -120, left: -800, right: 0 }}
          initial={{ y: 0 }}
          className="absolute right-6 bottom-28 w-52 aspect-video overflow-hidden rounded-2xl border-2 border-white/20 shadow-2xl bg-zinc-900 cursor-move"
        >
          {camOn && stream?.getVideoTracks().some((t) => t.readyState === "live") ? (
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-cover scale-x-[-1]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950">
              <Avatar className="h-16 w-16">
                <AvatarFallback className={cn("text-xl font-bold bg-gradient-to-br text-white", local.accent)}>
                  {local.initials}
                </AvatarFallback>
              </Avatar>
            </div>
          )}
          {/* Mute icon overlay if mic off */}
          {!micOn && (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white shadow-md">
              <MicOffIcon className="h-2.5 w-2.5" />
              Muet
            </span>
          )}
          {/* Speaking indicator */}
          {speaking && (
            <motion.span
              animate={{ opacity: [0.7, 0.3, 0.7] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="absolute inset-0 ring-4 ring-emerald-400/80 rounded-2xl pointer-events-none"
            />
          )}
          <span className="absolute bottom-2 left-2 right-2 flex items-center justify-between rounded-md bg-black/40 backdrop-blur-sm px-1.5 py-0.5">
            <span className="text-[10px] font-semibold text-white">Toi</span>
            <SpeakingBars level={micOn ? audioLevel : 0} />
          </span>
        </motion.div>
      </div>

      {/* ─── Top bar ─── */}
      <AnimatePresence>
        {controlsVisible && (
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute top-0 inset-x-0 z-20 px-4 py-3 bg-gradient-to-b from-black/60 to-transparent backdrop-blur-sm"
          >
            <div className="flex items-center justify-between gap-4 text-white">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-sm font-semibold truncate max-w-xs">{meeting.title}</h2>
                <Badge variant="outline" className="border-white/20 bg-white/5 text-white text-[10px]">
                  <RadioIcon className="h-2.5 w-2.5 mr-1 text-rose-400 animate-pulse" />
                  REC
                </Badge>
              </div>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md px-3 py-1">
                  <span className="font-mono text-xs tabular-nums">{formatElapsed(elapsed)}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md px-2.5 py-1 text-[10px]">
                  <WifiIcon className="h-3 w-3 text-emerald-400" />
                  Excellent · 42ms
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Floating reactions layer ─── */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        <AnimatePresence>
          {reactions.map((r) => (
            <motion.span
              key={r.id}
              initial={{ y: 0, opacity: 1, scale: 0.6 }}
              animate={{ y: -400, opacity: 0, scale: 1.4, rotate: r.offsetX > 0 ? 8 : -8 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 3, ease: "easeOut" }}
              className="absolute text-4xl"
              style={{ left: `calc(50% + ${r.offsetX}px)`, bottom: 100 }}
            >
              {r.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      {/* ─── Hand-raised banner ─── */}
      <AnimatePresence>
        {handRaised && (
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0 }}
            className="absolute top-16 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 rounded-full bg-amber-500 px-3 py-1.5 text-white text-xs font-semibold shadow-xl"
          >
            <HandIcon className="h-3.5 w-3.5" />
            Tu as levé la main · Sara est notifiée
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Bottom controls bar ─── */}
      <AnimatePresence>
        {controlsVisible && (
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute bottom-4 inset-x-0 z-20 flex justify-center px-4"
          >
            <div className="relative inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-zinc-950/80 backdrop-blur-xl shadow-2xl px-3 py-2">
              {/* Mic */}
              <ControlButton
                active={micOn}
                onClick={onToggleMic}
                title={micOn ? "Couper le micro (M)" : "Activer le micro (M)"}
                activeIcon={MicIcon}
                inactiveIcon={MicOffIcon}
              />
              {/* Cam */}
              <ControlButton
                active={camOn}
                onClick={onToggleCam}
                title={camOn ? "Couper la caméra (V)" : "Activer la caméra (V)"}
                activeIcon={VideoIcon}
                inactiveIcon={VideoOffIcon}
              />
              {/* Screen share */}
              <button
                onClick={() => onToggleScreen()}
                className={cn(
                  "inline-flex h-11 w-11 items-center justify-center rounded-full transition-all",
                  screenStream ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/40" : "bg-white/10 text-white hover:bg-white/20",
                )}
                title={screenStream ? "Arrêter le partage" : "Partager l'écran"}
              >
                <ScreenShareIcon className="h-4 w-4" />
              </button>

              {/* Divider */}
              <span className="h-6 w-px bg-white/10 mx-1" aria-hidden />

              {/* Reactions */}
              <div className="relative">
                <button
                  onClick={() => setReactionsOpen((v) => !v)}
                  className={cn(
                    "inline-flex h-11 w-11 items-center justify-center rounded-full transition-all",
                    reactionsOpen ? "bg-amber-500 text-white" : "bg-white/10 text-white hover:bg-white/20",
                  )}
                  title="Envoyer une réaction"
                >
                  <SmileIcon className="h-4 w-4" />
                </button>
                <AnimatePresence>
                  {reactionsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute bottom-14 left-1/2 -translate-x-1/2 flex gap-1 rounded-2xl border border-white/10 bg-zinc-950 px-2 py-1.5 shadow-2xl"
                    >
                      {REACTION_EMOJIS.map((e) => (
                        <button
                          key={e}
                          onClick={() => {
                            onReaction(e);
                            setReactionsOpen(false);
                          }}
                          className="text-2xl px-1.5 py-1 rounded-md transition-all hover:bg-white/10 hover:scale-125"
                        >
                          {e}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Hand raise */}
              <button
                onClick={onToggleHand}
                className={cn(
                  "inline-flex h-11 w-11 items-center justify-center rounded-full transition-all",
                  handRaised ? "bg-amber-500 text-white shadow-lg shadow-amber-500/40" : "bg-white/10 text-white hover:bg-white/20",
                )}
                title={handRaised ? "Baisser la main" : "Lever la main"}
              >
                <HandIcon className="h-4 w-4" />
              </button>

              {/* Chat */}
              <button
                onClick={() => setChatOpen(!chatOpen)}
                className={cn(
                  "relative inline-flex h-11 w-11 items-center justify-center rounded-full transition-all",
                  chatOpen ? "bg-violet-500 text-white" : "bg-white/10 text-white hover:bg-white/20",
                )}
                title="Chat (C)"
              >
                <MessageSquareIcon className="h-4 w-4" />
                {unreadCount > 0 && !chatOpen && (
                  <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white shadow-md">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Participants */}
              <button
                onClick={() => setParticipantsOpen(!participantsOpen)}
                className={cn(
                  "inline-flex h-11 w-11 items-center justify-center rounded-full transition-all",
                  participantsOpen ? "bg-blue-500 text-white" : "bg-white/10 text-white hover:bg-white/20",
                )}
                title="Participants"
              >
                <UsersIcon className="h-4 w-4" />
              </button>

              {/* Settings */}
              <button
                onClick={() => setSettingsOpen(!settingsOpen)}
                className={cn(
                  "inline-flex h-11 w-11 items-center justify-center rounded-full transition-all",
                  settingsOpen ? "bg-slate-500 text-white" : "bg-white/10 text-white hover:bg-white/20",
                )}
                title="Paramètres"
              >
                <SettingsIcon className="h-4 w-4" />
              </button>

              {/* Divider */}
              <span className="h-6 w-px bg-white/10 mx-1" aria-hidden />

              {/* End call */}
              <button
                onClick={onEnd}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-rose-500 px-4 text-sm font-semibold text-white shadow-lg shadow-rose-500/40 transition-all hover:bg-rose-600 hover:-translate-y-0.5"
                title="Quitter l'appel"
              >
                <PhoneOffIcon className="h-4 w-4" />
                Quitter
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Side panels ─── */}
      <ChatPanel
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        messages={chatMessages}
        onSend={onSendChat}
        remoteName={remote.name}
        remoteAccent={remote.accent}
        localAccent={local.accent}
        localInitials={local.initials}
      />
      <ParticipantsPanel
        open={participantsOpen}
        onClose={() => setParticipantsOpen(false)}
        remote={remote}
        local={local}
        audioLevel={audioLevel}
        micOn={micOn}
        camOn={camOn}
        handRaised={handRaised}
      />
      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        stream={stream}
      />
    </motion.div>
  );
}

/** Generic mute/unmute control button (mic + cam share this pattern). */
function ControlButton({
  active,
  onClick,
  title,
  activeIcon: ActiveIcon,
  inactiveIcon: InactiveIcon,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  activeIcon: typeof MicIcon;
  inactiveIcon: typeof MicOffIcon;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex h-11 w-11 items-center justify-center rounded-full transition-all",
        active ? "bg-white/10 text-white hover:bg-white/20" : "bg-rose-500 text-white shadow-lg shadow-rose-500/40 hover:bg-rose-600",
      )}
      title={title}
    >
      {active ? <ActiveIcon className="h-4 w-4" /> : <InactiveIcon className="h-4 w-4" />}
    </button>
  );
}

/** Floating decorative particles in the main video area — adds life. */
function FloatingParticles() {
  const particles = useMemo(() => Array.from({ length: 14 }, (_, i) => ({
    id: i,
    left: (i * 53) % 100,
    delay: (i * 0.4) % 5,
    duration: 6 + (i % 4),
    size: 4 + (i % 3) * 2,
  })), []);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {particles.map((p) => (
        <motion.span
          key={p.id}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: "-20%", opacity: [0, 0.7, 0] }}
          transition={{ duration: p.duration, repeat: Infinity, delay: p.delay, ease: "easeOut" }}
          className="absolute rounded-full bg-white/40"
          style={{ left: `${p.left}%`, width: p.size, height: p.size }}
        />
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//                     SIDE PANEL: CHAT
// ═══════════════════════════════════════════════════════════════════════════

function ChatPanel({
  open,
  onClose,
  messages,
  onSend,
  remoteName,
  remoteAccent,
  localAccent,
  localInitials,
}: {
  open: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  onSend: (text: string) => void;
  remoteName: string;
  remoteAccent: string;
  localAccent: string;
  localInitials: string;
}) {
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages]);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", damping: 30, stiffness: 320 }}
          className="absolute right-0 top-0 bottom-0 z-30 flex w-full max-w-sm flex-col border-l border-white/10 bg-zinc-950 text-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div>
              <h3 className="text-sm font-bold tracking-tight">Chat de la réunion</h3>
              <p className="text-[10px] text-white/50">Les messages s'effacent à la fin de l'appel</p>
            </div>
            <button onClick={onClose} className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10">
              <XIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.length === 0 ? (
              <p className="text-center text-xs text-white/40 py-8">
                Encore aucun message · le premier brise la glace 👋
              </p>
            ) : (
              messages.map((m) => {
                const isYou = m.from === "you";
                return (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn("flex gap-2", isYou && "flex-row-reverse")}
                  >
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarFallback className={cn(
                        "text-[9px] font-bold text-white bg-gradient-to-br",
                        isYou ? localAccent : remoteAccent,
                      )}>
                        {isYou ? localInitials : m.author.slice(0, 1).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className={cn("max-w-[78%]", isYou && "text-right")}>
                      <p className="text-[10px] text-white/50 mb-0.5">
                        {isYou ? "Toi" : m.author} · {new Date(m.ts).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      <p
                        className={cn(
                          "inline-block rounded-2xl px-3 py-2 text-sm leading-snug",
                          isYou
                            ? cn("bg-gradient-to-br text-white rounded-tr-md", localAccent)
                            : "bg-white/10 text-white rounded-tl-md",
                        )}
                      >
                        {m.text}
                      </p>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const text = draft.trim();
              if (!text) return;
              onSend(text);
              setDraft("");
            }}
            className="border-t border-white/10 p-3 flex items-center gap-2"
          >
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Écris à l'équipe…"
              className="flex-1 bg-white/5 border-white/10 text-white placeholder:text-white/40"
            />
            <Button
              type="submit"
              disabled={!draft.trim()}
              size="icon"
              className="bg-gradient-to-r from-violet-500 to-purple-600 text-white hover:opacity-90"
            >
              <SendIcon className="h-4 w-4" />
            </Button>
          </form>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//                     SIDE PANEL: PARTICIPANTS
// ═══════════════════════════════════════════════════════════════════════════

function ParticipantsPanel({
  open,
  onClose,
  remote,
  local,
  audioLevel,
  micOn,
  camOn,
  handRaised,
}: {
  open: boolean;
  onClose: () => void;
  remote: PartyInfo;
  local: PartyInfo;
  audioLevel: number;
  micOn: boolean;
  camOn: boolean;
  handRaised: boolean;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", damping: 30, stiffness: 320 }}
          className="absolute right-0 top-0 bottom-0 z-30 flex w-full max-w-sm flex-col border-l border-white/10 bg-zinc-950 text-white shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div>
              <h3 className="text-sm font-bold tracking-tight">Participants (2)</h3>
              <p className="text-[10px] text-white/50">Tout le monde est connecté</p>
            </div>
            <button onClick={onClose} className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10">
              <XIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
            {/* Local user */}
            <ParticipantRow
              name="Toi"
              role={local.roleLabel ?? "Participant"}
              accent={local.accent}
              initials={local.initials}
              micOn={micOn}
              camOn={camOn}
              audioLevel={micOn ? audioLevel : 0}
              handRaised={handRaised}
              host={local.roleLabel === "Hôte"}
            />
            {/* Remote */}
            <ParticipantRow
              name={remote.name}
              role={remote.title ?? remote.roleLabel ?? "Participant"}
              accent={remote.accent}
              initials={remote.initials}
              micOn
              camOn
              audioLevel={Math.max(0, 30 - audioLevel)}
              handRaised={false}
              host={remote.roleLabel === "Hôte"}
            />
          </div>

          {/* Invite */}
          <div className="border-t border-white/10 p-3">
            <button
              onClick={() => {
                navigator.clipboard?.writeText("https://meet.dalenda.app/abc-defg-hij");
                toast.success("Lien copié dans le presse-papier");
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors"
            >
              <CopyIcon className="h-3.5 w-3.5" />
              Copier le lien d'invitation
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function ParticipantRow({
  name,
  role,
  accent,
  initials,
  micOn,
  camOn,
  audioLevel,
  handRaised,
  host,
}: {
  name: string;
  role: string;
  accent: string;
  initials: string;
  micOn: boolean;
  camOn: boolean;
  audioLevel: number;
  handRaised: boolean;
  host: boolean;
}) {
  const speaking = audioLevel > 18;
  return (
    <div className={cn(
      "flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 transition-colors",
      speaking && "border-emerald-500/40 bg-emerald-500/5",
    )}>
      <div className="relative shrink-0">
        <Avatar className="h-9 w-9">
          <AvatarFallback className={cn("text-xs font-bold text-white bg-gradient-to-br", accent)}>
            {initials}
          </AvatarFallback>
        </Avatar>
        {speaking && (
          <motion.span
            animate={{ scale: [1, 1.2, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
            className="absolute inset-[-3px] rounded-full ring-2 ring-emerald-400"
          />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-semibold truncate">{name}</p>
          {host && <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-400 text-[9px]">HÔTE</Badge>}
          {handRaised && <span className="text-amber-400">✋</span>}
        </div>
        <p className="text-[11px] text-white/50 truncate">{role}</p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <span className={cn("inline-flex h-7 w-7 items-center justify-center rounded-full", micOn ? "bg-white/5 text-white" : "bg-rose-500/15 text-rose-400")}>
          {micOn ? <MicIcon className="h-3.5 w-3.5" /> : <MicOffIcon className="h-3.5 w-3.5" />}
        </span>
        <span className={cn("inline-flex h-7 w-7 items-center justify-center rounded-full", camOn ? "bg-white/5 text-white" : "bg-rose-500/15 text-rose-400")}>
          {camOn ? <VideoIcon className="h-3.5 w-3.5" /> : <VideoOffIcon className="h-3.5 w-3.5" />}
        </span>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//                     SIDE PANEL: SETTINGS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Play a soft test tone through the default speaker output (Web Audio API).
 * Useful for checking that sound actually comes out of the right device.
 */
function playTestTone() {
  if (typeof window === "undefined") return;
  try {
    const Ctx =
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ||
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    // Pleasant C5 tone — short attack/decay so it doesn't pop.
    osc.frequency.value = 523.25;
    gain.gain.value = 0.0001;
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
    setTimeout(() => ctx.close().catch(() => { /* ignore */ }), 1000);
  } catch {
    /* ignore — audio context can fail on autoplay policies */
  }
}

function SettingsPanel({
  open,
  onClose,
  stream,
}: {
  open: boolean;
  onClose: () => void;
  stream: MediaStream | null;
}) {
  const devices = useDevices(!!stream);
  // Real-time mic level — reflects what the agent hears from you right now.
  const micLevel = useAudioLevel(stream, true);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", damping: 30, stiffness: 320 }}
          className="absolute right-0 top-0 bottom-0 z-30 flex w-full max-w-sm flex-col border-l border-white/10 bg-zinc-950 text-white shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <h3 className="text-sm font-bold tracking-tight">Paramètres</h3>
            <button onClick={onClose} className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10">
              <XIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">

            {/* ── PÉRIPHÉRIQUES ───────────────────────────────────────────── */}
            <SectionLabel>Périphériques</SectionLabel>

            <SettingSelect
              label="Caméra"
              icon={VideoIcon}
              options={devices.cameras.length > 0 ? devices.cameras : [{ deviceId: "default", label: "Caméra par défaut" } as MediaDeviceInfo]}
              defaultLabel="Caméra par défaut"
            />

            {/* Mic with live level — see your own input in real time */}
            <div className="space-y-1.5">
              <SettingSelect
                label="Microphone"
                icon={MicIcon}
                options={devices.mics.length > 0 ? devices.mics : [{ deviceId: "default", label: "Micro par défaut" } as MediaDeviceInfo]}
                defaultLabel="Micro par défaut"
              />
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                <span className="text-[10px] uppercase tracking-wider text-white/50 shrink-0">Niveau</span>
                <MicLevelMeter level={micLevel} />
                <span className="ml-auto text-[10px] text-white/40">parle pour tester</span>
              </div>
            </div>

            {/* Speaker with test tone */}
            <div className="space-y-1.5">
              <SettingSelect
                label="Haut-parleurs"
                icon={Volume2Icon}
                options={devices.speakers.length > 0 ? devices.speakers : [{ deviceId: "default", label: "Sortie par défaut" } as MediaDeviceInfo]}
                defaultLabel="Sortie par défaut"
              />
              <button
                onClick={playTestTone}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/85 transition-all hover:bg-white/10 hover:border-white/20"
              >
                <PlayIcon className="h-3 w-3" />
                Tester le son
              </button>
            </div>

            <Divider />

            {/* ── RACCOURCIS ───────────────────────────────────────────── */}
            <div>
              <SectionLabel>Raccourcis clavier</SectionLabel>
              <ul className="space-y-1.5 text-xs text-white/70 mt-2">
                <li className="flex items-center justify-between">
                  <span>Couper / activer micro</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">M</kbd>
                </li>
                <li className="flex items-center justify-between">
                  <span>Couper / activer caméra</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">V</kbd>
                </li>
                <li className="flex items-center justify-between">
                  <span>Ouvrir / fermer le chat</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">C</kbd>
                </li>
                <li className="flex items-center justify-between">
                  <span>Fermer le panneau actif</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd>
                </li>
              </ul>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/50">
      {children}
    </p>
  );
}

function Divider() {
  return <div className="h-px bg-white/10" />;
}

function SettingSelect({
  label,
  icon: Icon,
  options,
  defaultLabel,
}: {
  label: string;
  icon: typeof VideoIcon;
  options: MediaDeviceInfo[];
  defaultLabel: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5 text-white/60" />
        <label className="text-[11px] font-semibold uppercase tracking-wider text-white/60">{label}</label>
      </div>
      <div className="relative">
        <select className="w-full appearance-none rounded-lg border border-white/10 bg-white/5 px-3 py-2 pr-8 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40">
          {options.map((d, i) => (
            <option key={d.deviceId || i} value={d.deviceId} className="bg-zinc-900 text-white">
              {d.label || defaultLabel}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/50" />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//                          PHASE: ENDED (summary)
// ═══════════════════════════════════════════════════════════════════════════

function EndedScreen({
  meeting: _meeting,
  remote,
  durationSeconds,
  onClose,
}: {
  meeting: ScheduledMeeting;
  remote: PartyInfo;
  durationSeconds: number;
  onClose: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    if (rating === 0) {
      toast.message("Choisis une note pour finaliser");
      return;
    }
    setSubmitted(true);
    toast.success(`Merci ! ${rating}/5 envoyé à ${remote.name.split(" ")[0]}`);
    setTimeout(onClose, 1000);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", damping: 26 }}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border bg-background shadow-2xl"
      >
        {/* Decorative gradient header */}
        <div className="relative h-32 overflow-hidden bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500">
          <motion.div
            animate={{ x: [0, 14, 0], y: [0, -8, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-white/20 blur-2xl"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
            <SparklesIcon className="h-7 w-7" />
            <p className="text-xs font-semibold uppercase tracking-wider mt-1 opacity-90">Appel terminé</p>
          </div>
          <button
            onClick={onClose}
            className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-md hover:bg-white/30"
            aria-label="Fermer"
          >
            <XIcon className="h-4 w-4 text-white" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          <div className="text-center">
            <h2 className="text-xl font-bold tracking-tight">Bien joué !</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Tu as discuté <span className="font-semibold text-foreground">{formatElapsed(durationSeconds)}</span> avec {remote.name.split(" ")[0]}
            </p>
          </div>

          {/* AI summary preview */}
          <div className="rounded-2xl border bg-muted/30 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-600 mb-2 inline-flex items-center gap-1">
              <SparklesIcon className="h-3 w-3" />
              Résumé IA · en cours d'écriture
            </p>
            <ul className="space-y-1.5 text-xs">
              {[
                "Migration en 2 phases planifiée — audit puis migration des databases",
                "Permissions équipe identifiées comme bloquant à résoudre en priorité",
                "Action items envoyés par email dans les 5 minutes",
              ].map((b, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <CheckIcon className="h-3 w-3 shrink-0 mt-0.5 text-emerald-500" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Star rating */}
          <div>
            <p className="text-sm font-semibold text-center mb-2">
              Comment s'est passé l'échange ?
            </p>
            <div className="flex justify-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  onMouseEnter={() => setHover(n)}
                  onMouseLeave={() => setHover(0)}
                  onClick={() => setRating(n)}
                  className="p-1 transition-transform hover:scale-110"
                  aria-label={`Note ${n} étoile${n > 1 ? "s" : ""}`}
                >
                  <StarIcon
                    className={cn(
                      "h-9 w-9 transition-colors",
                      (hover || rating) >= n ? "text-amber-400 fill-current" : "text-muted-foreground/30",
                    )}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2">
            <Button
              onClick={handleSubmit}
              disabled={submitted}
              className="w-full gap-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-md"
            >
              {submitted ? <CheckIcon className="h-4 w-4" /> : <SendIcon className="h-4 w-4" />}
              {submitted ? "Envoyé · merci !" : "Envoyer le retour"}
            </Button>
            <Button onClick={onClose} variant="outline" className="w-full">
              Fermer
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//                          MAIN: MeetingRoom
// ═══════════════════════════════════════════════════════════════════════════

export function MeetingRoom({
  meeting,
  remote,
  local,
  onClose,
}: {
  meeting: ScheduledMeeting;
  /** Person on the other end of the call. */
  remote: PartyInfo;
  /** Local user identity. Defaults to a generic "Toi" / "Client". */
  local?: PartyInfo;
  onClose: () => void;
}) {
  const localParty = local ?? DEFAULT_LOCAL;
  const media = useUserMedia(true, true);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [handRaised, setHandRaised] = useState(false);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const reactionIdRef = useRef(0);
  // Seed messages depend on the remote name, so we build them once on mount.
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    buildSeedChat(remote.name.split(" ")[0]),
  );
  const [chatOpen, setChatOpen] = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [endedDuration, setEndedDuration] = useState(0);

  // Lock body scroll while the room is open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // ── Track enabled toggles — keep the device but mute the stream ──────────
  // Flipping enabled mutes/unmutes without releasing the device permission.
  useEffect(() => {
    media.stream?.getAudioTracks().forEach((t) => { t.enabled = micOn; });
  }, [micOn, media.stream]);
  useEffect(() => {
    media.stream?.getVideoTracks().forEach((t) => { t.enabled = camOn; });
  }, [camOn, media.stream]);

  // ── Sync UI toggles with actual track availability ─────────────────────
  // If the user joined without granting permission, there's no audio/video
  // track. Force the toggle to the "muted" visual state so the button shows
  // a red mic-off icon — clicking it then triggers an on-demand acquire.
  useEffect(() => {
    if (phase !== "in-call") return;
    const hasAudio = media.stream?.getAudioTracks().some((t) => t.readyState === "live") ?? false;
    const hasVideo = media.stream?.getVideoTracks().some((t) => t.readyState === "live") ?? false;
    if (!hasAudio && micOn) setMicOn(false);
    if (!hasVideo && camOn) setCamOn(false);
  }, [phase, media.stream, micOn, camOn]);

  // ── In-call elapsed timer ─────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== "in-call") return;
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  // ── Mark chat unread when the panel is closed ─────────────────────────────
  useEffect(() => {
    if (chatOpen) setUnreadCount(0);
  }, [chatOpen]);

  // ── Simulate an incoming remote message every ~25s during the call ────────
  useEffect(() => {
    if (phase !== "in-call") return;
    const fillers = [
      "Je viens d'ajouter un récap dans le doc partagé 📝",
      "Tu peux me montrer ta config Slack ?",
      "Je note ça dans les action items 👌",
      "Pas de souci, je suis avec toi.",
    ];
    const id = setInterval(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          from: "remote",
          author: remote.name.split(" ")[0],
          text: fillers[Math.floor(Math.random() * fillers.length)],
          ts: new Date().toISOString(),
        },
      ]);
      if (!chatOpen) setUnreadCount((c) => c + 1);
    }, 25_000);
    return () => clearInterval(id);
  }, [phase, remote.name, chatOpen]);

  // ── Permissions denied — bump to denied phase so the lobby shows the help
  // screen, but ONLY when the user is still in lobby/pending. Once they've
  // chosen to join (joining/in-call/ended), the retry polling will keep
  // status fluctuating between pending/denied — we must NOT keep yanking
  // them back to the lobby denial screen.
  useEffect(() => {
    if (media.status === "denied" && (phase === "lobby" || phase === "permission-pending")) {
      setPhase("permission-denied");
    } else if (media.status === "ready" && phase === "permission-pending") {
      setPhase("lobby");
    }
  }, [media.status, phase]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleJoin = () => {
    setPhase("joining");
    setTimeout(() => setPhase("in-call"), 1100);
  };

  // Mic/cam toggles are smart: if no live track exists for that kind we try
  // to acquire it on-demand (useful when the user joined without permission
  // and now wants to enable a device from inside the room).
  const handleToggleMic = async () => {
    const live = media.stream?.getAudioTracks().some((t) => t.readyState === "live");
    if (!live) {
      const ok = await media.acquire("audio");
      if (ok) setMicOn(true);
      return;
    }
    setMicOn((v) => !v);
  };

  const handleToggleCam = async () => {
    const live = media.stream?.getVideoTracks().some((t) => t.readyState === "live");
    if (!live) {
      const ok = await media.acquire("video");
      if (ok) setCamOn(true);
      return;
    }
    setCamOn((v) => !v);
  };

  const handleEnd = () => {
    setEndedDuration(elapsed);
    // Stop everything cleanly.
    media.stream?.getTracks().forEach((t) => t.stop());
    screenStream?.getTracks().forEach((t) => t.stop());
    setScreenStream(null);
    setPhase("ended");
  };

  const handleToggleScreen = async () => {
    if (screenStream) {
      screenStream.getTracks().forEach((t) => t.stop());
      setScreenStream(null);
      toast.message("Partage d'écran arrêté");
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      toast.error("Ce navigateur ne supporte pas le partage d'écran");
      return;
    }
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: true });
      // When the user clicks the browser's "Stop sharing" button, the track
      // emits 'ended' — we listen and clean up our state.
      s.getVideoTracks()[0]?.addEventListener("ended", () => {
        setScreenStream(null);
        toast.message("Partage d'écran arrêté");
      });
      setScreenStream(s);
      toast.success("Partage d'écran activé");
    } catch {
      // User cancelled the picker — silent.
    }
  };

  const handleReaction = (emoji: string) => {
    const id = ++reactionIdRef.current;
    const offsetX = (Math.random() * 240 - 120) | 0;
    setReactions((prev) => [...prev, { id, emoji, offsetX }]);
    // Cleanup after the animation ends so the array doesn't grow forever.
    setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== id));
    }, 3_200);
  };

  const handleToggleHand = () => {
    setHandRaised((v) => {
      const next = !v;
      if (next) toast.message(`${remote.name.split(" ")[0]} a été notifié·e`);
      return next;
    });
  };

  const handleSendChat = (text: string) => {
    setChatMessages((prev) => [
      ...prev,
      { id: Date.now(), from: "you", author: "Toi", text, ts: new Date().toISOString() },
    ]);
  };

  // Opening one side panel auto-closes the others so they don't overlap.
  const openChat = (b: boolean) => {
    setChatOpen(b);
    if (b) { setParticipantsOpen(false); setSettingsOpen(false); }
  };
  const openParticipants = (b: boolean) => {
    setParticipantsOpen(b);
    if (b) { setChatOpen(false); setSettingsOpen(false); }
  };
  const openSettings = (b: boolean) => {
    setSettingsOpen(b);
    if (b) { setChatOpen(false); setParticipantsOpen(false); }
  };

  // ── Render by phase ──────────────────────────────────────────────────────

  return (
    <AnimatePresence mode="wait">
      {phase === "lobby" && (
        <LobbyScreen
          key="lobby"
          meeting={meeting}
          remote={remote}
          local={localParty}
          stream={media.stream}
          status={media.status}
          error={media.error}
          errorKind={media.errorKind}
          retry={media.retry}
          micOn={micOn}
          camOn={camOn}
          onToggleMic={() => setMicOn((v) => !v)}
          onToggleCam={() => setCamOn((v) => !v)}
          onJoin={handleJoin}
          onClose={onClose}
        />
      )}

      {phase === "permission-denied" && (
        <LobbyScreen
          key="denied"
          meeting={meeting}
          remote={remote}
          local={localParty}
          stream={null}
          status="denied"
          error={media.error}
          errorKind={media.errorKind}
          retry={media.retry}
          micOn={micOn}
          camOn={camOn}
          onToggleMic={() => setMicOn((v) => !v)}
          onToggleCam={() => setCamOn((v) => !v)}
          onJoin={handleJoin}
          onClose={onClose}
        />
      )}

      {phase === "joining" && (
        <motion.div
          key="joining"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black"
        >
          <div className="text-center text-white">
            <motion.div
              animate={{ scale: [1, 1.06, 1] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-2xl shadow-emerald-500/50"
            >
              <VideoIcon className="h-10 w-10 text-white" />
            </motion.div>
            <p className="text-lg font-semibold">Connexion à la salle…</p>
            <p className="text-sm text-white/60 mt-1">Préparation des flux audio et vidéo</p>
          </div>
        </motion.div>
      )}

      {phase === "in-call" && (
        <InCallScreen
          key="in-call"
          meeting={meeting}
          remote={remote}
          local={localParty}
          stream={media.stream}
          screenStream={screenStream}
          micOn={micOn}
          camOn={camOn}
          handRaised={handRaised}
          onToggleMic={handleToggleMic}
          onToggleCam={handleToggleCam}
          onToggleScreen={handleToggleScreen}
          onToggleHand={handleToggleHand}
          onEnd={handleEnd}
          onReaction={handleReaction}
          reactions={reactions}
          chatMessages={chatMessages}
          unreadCount={unreadCount}
          onSendChat={handleSendChat}
          chatOpen={chatOpen}
          setChatOpen={openChat}
          participantsOpen={participantsOpen}
          setParticipantsOpen={openParticipants}
          settingsOpen={settingsOpen}
          setSettingsOpen={openSettings}
          elapsed={elapsed}
        />
      )}

      {phase === "ended" && (
        <EndedScreen
          key="ended"
          meeting={meeting}
          remote={remote}
          durationSeconds={endedDuration}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  );
}
