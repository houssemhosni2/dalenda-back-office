"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useMotionValue, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Shared visual effects + tiny helpers used by both the client and the
 * support views. Kept in one file so the two big content components stay
 * focused on their own structure.
 */

// ─── MeshBackdrop — ambient animated gradient blobs ────────────────────────
//
// Drops three soft blobs that lazily drift behind the page content. Adds a
// "premium app" feel without distracting from the foreground (very low
// opacity, big blur, slow motion). Position is fixed so it covers the
// viewport even when the user scrolls.

export function MeshBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <motion.div
        className="absolute -top-1/4 -left-1/4 h-[60vh] w-[60vh] rounded-full bg-violet-500/[0.07] blur-3xl"
        animate={{ x: [0, 80, 0], y: [0, 60, 0] }}
        transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -bottom-1/4 -right-1/4 h-[55vh] w-[55vh] rounded-full bg-emerald-500/[0.06] blur-3xl"
        animate={{ x: [0, -60, 0], y: [0, -40, 0] }}
        transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-1/3 left-1/2 h-[45vh] w-[45vh] -translate-x-1/2 rounded-full bg-pink-500/[0.05] blur-3xl"
        animate={{ x: [0, 50, -40, 0], y: [0, -50, 30, 0] }}
        transition={{ duration: 32, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

// ─── CursorGlow — a soft gradient that follows the mouse inside a container ─
//
// Wrap a hero card with `<CursorGlow>...</CursorGlow>`; the children render
// in front, the glow renders behind them but inside the container. Inspired
// by Linear and Vercel hero cards. Uses motion springs so the glow has a
// subtle inertia that feels like physical material instead of CSS-jank.

export function CursorGlow({
  children,
  className,
  /** Tailwind color name for the glow (default: violet). */
  color = "rgba(168, 85, 247, 0.18)",
}: {
  children: ReactNode;
  className?: string;
  color?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 200, damping: 25, mass: 0.4 });
  const springY = useSpring(mouseY, { stiffness: 200, damping: 25, mass: 0.4 });
  const background = useTransform(
    [springX, springY],
    ([x, y]) => `radial-gradient(420px circle at ${x}px ${y}px, ${color}, transparent 60%)`,
  );
  const [hovered, setHovered] = useState(false);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn("relative overflow-hidden", className)}
    >
      <motion.div
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
        style={{ background, opacity: hovered ? 1 : 0 }}
        aria-hidden
      />
      {/* Children wrapper inherits the outer height so child `h-full` works. */}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

// ─── SectionReveal — fade-up on scroll into view ───────────────────────────
//
// Drop-in wrapper that fades + slides children up when they enter the
// viewport. Triggers once; subsequent scrolls don't replay. Cheaper than
// orchestrating per-page entry animations everywhere.

export function SectionReveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ─── Time-aware greeting helper ────────────────────────────────────────────
//
// Returns ("Bon matin" / "Bon après-midi" / "Bonsoir" / "Bonne nuit") + an
// emoji that fits the time of day. Re-evaluates every minute so it follows
// real time without a page reload.

export interface Greeting {
  text: string;
  emoji: string;
  /** A 0..1 "warmth" value — useful if a consumer wants to tint colors. */
  warmth: number;
}

export function useTimeGreeting(): Greeting {
  const [g, setG] = useState<Greeting>(() => greetingForNow());
  useEffect(() => {
    const id = setInterval(() => setG(greetingForNow()), 60_000);
    return () => clearInterval(id);
  }, []);
  return g;
}

function greetingForNow(): Greeting {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return { text: "Bon matin", emoji: "☀️", warmth: 0.75 };
  if (h >= 12 && h < 18) return { text: "Bon après-midi", emoji: "🌤️", warmth: 0.9 };
  if (h >= 18 && h < 23) return { text: "Bonsoir", emoji: "🌙", warmth: 0.4 };
  return { text: "Tu veilles tard", emoji: "🌌", warmth: 0.2 };
}

// ─── Tiny number "ticker" that animates count-up on mount ──────────────────
//
// More polished than the existing AnimatedCounter — uses motion's spring for
// natural deceleration instead of a setInterval.

export function NumberTicker({
  value,
  duration = 1.2,
  className,
  suffix = "",
}: {
  value: number;
  duration?: number;
  className?: string;
  suffix?: string;
}) {
  const motionValue = useMotionValue(0);
  const spring = useSpring(motionValue, { duration: duration * 1000, bounce: 0 });
  const [display, setDisplay] = useState("0");

  useEffect(() => {
    motionValue.set(value);
    const unsub = spring.on("change", (v) => {
      const rounded = value % 1 === 0 ? Math.round(v) : v;
      setDisplay(typeof rounded === "number" && !Number.isInteger(rounded) ? rounded.toFixed(1) : String(Math.round(rounded)));
    });
    return () => unsub();
  }, [value, motionValue, spring]);

  return <span className={className}>{display}{suffix}</span>;
}

// ─── useTiltHover — 3D tilt effect that follows the cursor ─────────────────
//
// Returns refs + style for a container to tilt in 3D when the user hovers
// over it. Uses motion springs so the tilt has inertia. The effect is subtle
// (max ~10°) — enough to feel responsive without looking gimmicky.

export function useTiltHover(maxTilt = 8) {
  const ref = useRef<HTMLDivElement>(null);
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const springX = useSpring(tiltX, { stiffness: 200, damping: 18, mass: 0.5 });
  const springY = useSpring(tiltY, { stiffness: 200, damping: 18, mass: 0.5 });

  const transform = useTransform(
    [springX, springY],
    ([x, y]) => `perspective(1000px) rotateY(${x}deg) rotateX(${y}deg)`,
  );

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = e.clientX - rect.left - rect.width / 2;
    const cy = e.clientY - rect.top - rect.height / 2;
    tiltX.set((cx / (rect.width / 2)) * maxTilt);
    tiltY.set(-(cy / (rect.height / 2)) * maxTilt);
  };
  const onLeave = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  return { ref, onMouseMove: onMove, onMouseLeave: onLeave, style: { transform, transformStyle: "preserve-3d" as const } };
}

// ─── MagneticBtn — wraps content; subtly follows the cursor on hover ───────
//
// The element translates slightly toward where the cursor is over it. Adds a
// "physical" feel to CTAs. Use sparingly — too many magnetic things on the
// page becomes distracting.

export function MagneticBtn({
  children,
  strength = 18,
  className,
  asChild = false,
}: {
  children: ReactNode;
  /** Max translation in pixels (default 18). */
  strength?: number;
  className?: string;
  /** If true, render no wrapper element — children must handle motion themselves.
   *  Default false renders a motion.div wrapper. */
  asChild?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const springX = useSpring(tx, { stiffness: 240, damping: 16, mass: 0.4 });
  const springY = useSpring(ty, { stiffness: 240, damping: 16, mass: 0.4 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = e.clientX - rect.left - rect.width / 2;
    const cy = e.clientY - rect.top - rect.height / 2;
    tx.set((cx / rect.width) * strength * 2);
    ty.set((cy / rect.height) * strength * 2);
  };
  const onLeave = () => {
    tx.set(0);
    ty.set(0);
  };

  if (asChild) {
    return (
      <motion.div
        ref={ref}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        style={{ x: springX, y: springY }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }
  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ x: springX, y: springY }}
      className={cn("inline-block", className)}
    >
      {children}
    </motion.div>
  );
}

// ─── AnimatedBorder — slow conic gradient border that rotates ──────────────
//
// Wraps content with a 1-2px animated rainbow border via a conic-gradient
// background that rotates on a CSS keyframe. The inside is a normal card.
// Subtle enough to feel like "live edge" without being a neon sign.

export function AnimatedBorder({
  children,
  className,
  rounded = "rounded-3xl",
  speed = 8,
}: {
  children: ReactNode;
  className?: string;
  rounded?: string;
  /** Seconds for a full rotation. Lower = faster. */
  speed?: number;
}) {
  return (
    <div className={cn("relative isolate p-px overflow-hidden", rounded, className)}>
      {/* Rotating conic gradient layer */}
      <motion.span
        aria-hidden
        className="absolute inset-[-100%] -z-10"
        style={{
          background:
            "conic-gradient(from 0deg, rgba(168,85,247,0.7), rgba(236,72,153,0.6), rgba(99,102,241,0.6), rgba(168,85,247,0.7))",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: speed, repeat: Infinity, ease: "linear" }}
      />
      {/* Card surface */}
      <div className={cn("relative bg-card", rounded)}>{children}</div>
    </div>
  );
}

// ─── Shimmer — light sweep on hover ────────────────────────────────────────
//
// Wraps a card; on hover, a diagonal white-ish gradient sweeps across once.
// The sweep is purely cosmetic — the parent stays clickable. Great for
// recording cards, async inbox cards, anything that should feel "alive".

export function Shimmer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [hover, setHover] = useState(false);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className={cn("relative overflow-hidden", className)}
    >
      {children}
      <motion.span
        key={hover ? "in" : "out"}
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 z-20 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-20deg]"
        initial={{ x: "-100%" }}
        animate={hover ? { x: "400%" } : { x: "-100%" }}
        transition={{ duration: hover ? 0.95 : 0, ease: "easeOut" }}
      />
    </div>
  );
}

// ─── HeartbeatDot — pulsing dot with an irregular "thump-thump" pattern ────
//
// Most "pulse" animations are a uniform sine wave. A real heartbeat has two
// thumps close together followed by a longer pause — that's what this does,
// giving live indicators a more natural feel.

export function HeartbeatDot({
  className,
  color = "bg-rose-500",
  size = "h-2.5 w-2.5",
}: {
  className?: string;
  color?: string;
  size?: string;
}) {
  return (
    <span className={cn("relative inline-flex", size, className)} aria-hidden>
      {/* Two staggered pings that mimic the two-beat cardiac rhythm. */}
      <motion.span
        className={cn("absolute inset-0 rounded-full", color, "opacity-50")}
        animate={{ scale: [1, 2.2, 1, 2.2, 1], opacity: [0.5, 0, 0.5, 0, 0.5] }}
        transition={{
          duration: 1.4,
          times: [0, 0.12, 0.24, 0.36, 1],
          repeat: Infinity,
          ease: "easeOut",
        }}
      />
      <span className={cn("relative inline-flex rounded-full", size, color)} />
    </span>
  );
}

// ─── SparkleField — random sparkles that appear inside a container ─────────
//
// Drop this absolutely-positioned overlay into a container; emoji sparkles
// fade in/out at random spots. Used for the AI Prep card — feels like the AI
// is actively thinking.

export function SparkleField({ count = 6 }: { count?: number }) {
  const sparkles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: ((i * 53) % 90) + 5,
        top: ((i * 37) % 80) + 10,
        delay: (i % 4) * 0.7,
        duration: 1.8 + (i % 3) * 0.6,
        size: 8 + (i % 3) * 4,
      })),
    [count],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {sparkles.map((s) => (
        <motion.span
          key={s.id}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: [0, 1, 0], scale: [0, 1, 0], rotate: 180 }}
          transition={{ duration: s.duration, delay: s.delay, repeat: Infinity, ease: "easeOut", repeatDelay: 2 }}
          className="absolute text-violet-400"
          style={{ left: `${s.left}%`, top: `${s.top}%`, fontSize: `${s.size}px` }}
        >
          ✦
        </motion.span>
      ))}
    </div>
  );
}
