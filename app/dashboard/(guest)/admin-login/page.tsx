"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocalePath } from "@/hooks/use-locale";
import {
  LockIcon,
  MailIcon,
  EyeIcon,
  EyeOffIcon,
  ShieldCheckIcon,
  CheckCircle2Icon,
  LoaderIcon,
  AlertCircleIcon,
  SparklesIcon,
  RocketIcon,
  StarIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// ─── Confetti Particle ────────────────────────────────────────────────────────

function ConfettiParticle({ delay, color, x, size }: { delay: number; color: string; x: number; size: number }) {
  return (
    <motion.div
      initial={{ y: -20, x, opacity: 1, rotate: 0, scale: 0 }}
      animate={{
        y: typeof window !== "undefined" ? window.innerHeight + 100 : 900,
        x: x + (Math.random() - 0.5) * 300,
        opacity: [1, 1, 1, 0],
        rotate: Math.random() * 720 - 360,
        scale: [0, 1, 1, 0.5],
      }}
      transition={{ delay, duration: 2.5 + Math.random() * 1.5, ease: "easeOut" }}
      className="fixed z-[60] pointer-events-none"
      style={{ left: 0, top: 0 }}
    >
      <div
        className="rounded-sm"
        style={{
          width: size,
          height: size * (Math.random() > 0.5 ? 1 : 2.5),
          backgroundColor: color,
        }}
      />
    </motion.div>
  );
}

// ─── Floating Star ────────────────────────────────────────────────────────────

function FloatingStar({ delay, x, y }: { delay: number; x: string; y: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: [0, 1, 0], scale: [0, 1.5, 0], rotate: [0, 180] }}
      transition={{ delay, duration: 1.5, ease: "easeOut" }}
      className="fixed z-[60] pointer-events-none"
      style={{ left: x, top: y }}
    >
      <StarIcon className="h-6 w-6 text-yellow-400 fill-yellow-400 drop-shadow-lg" />
    </motion.div>
  );
}

// ─── Glowing Ring ─────────────────────────────────────────────────────────────

function GlowingRing({ delay }: { delay: number }) {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0.8 }}
      animate={{ scale: [0, 3, 5], opacity: [0.8, 0.3, 0] }}
      transition={{ delay, duration: 1.8, ease: "easeOut" }}
      className="fixed z-[55] pointer-events-none left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
    >
      <div className="h-40 w-40 rounded-full border-4 border-emerald-400/50" />
    </motion.div>
  );
}

// ─── Success Celebration ──────────────────────────────────────────────────────

function SuccessCelebration({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState(0); // 0=burst, 1=message, 2=redirect

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 600);
    const t2 = setTimeout(() => setPhase(2), 2200);
    const t3 = setTimeout(onComplete, 3500);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onComplete]);

  const confettiColors = [
    "#10b981", "#6366f1", "#f59e0b", "#ec4899", "#06b6d4",
    "#8b5cf6", "#f97316", "#14b8a6", "#ef4444", "#3b82f6",
    "#a855f7", "#22c55e", "#eab308", "#e879f9",
  ];

  const confettiParticles = Array.from({ length: 80 }, (_, i) => ({
    id: i,
    delay: Math.random() * 0.8,
    color: confettiColors[i % confettiColors.length],
    x: Math.random() * (typeof window !== "undefined" ? window.innerWidth : 1400),
    size: 6 + Math.random() * 8,
  }));

  const stars = [
    { delay: 0.2, x: "20%", y: "25%" },
    { delay: 0.4, x: "75%", y: "20%" },
    { delay: 0.3, x: "15%", y: "60%" },
    { delay: 0.5, x: "80%", y: "55%" },
    { delay: 0.6, x: "50%", y: "15%" },
    { delay: 0.35, x: "35%", y: "75%" },
    { delay: 0.45, x: "65%", y: "70%" },
    { delay: 0.55, x: "45%", y: "35%" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 overflow-hidden"
    >
      {/* Backdrop gradient */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="absolute inset-0 bg-gradient-to-br from-emerald-950/90 via-background/95 to-violet-950/90 backdrop-blur-md"
      />

      {/* Glowing rings */}
      <GlowingRing delay={0.1} />
      <GlowingRing delay={0.4} />
      <GlowingRing delay={0.7} />

      {/* Confetti */}
      {confettiParticles.map(p => (
        <ConfettiParticle key={p.id} {...p} />
      ))}

      {/* Floating stars */}
      {stars.map((s, i) => (
        <FloatingStar key={i} {...s} />
      ))}

      {/* Center content */}
      <div className="relative z-[60] flex h-full items-center justify-center">
        <div className="text-center">
          {/* Animated checkmark */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", damping: 8, stiffness: 100, delay: 0.2 }}
            className="mx-auto mb-6"
          >
            <div className="relative">
              {/* Outer glow */}
              <motion.div
                animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0.2, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute inset-0 rounded-full bg-emerald-400/30 blur-xl"
                style={{ width: 120, height: 120, left: -10, top: -10 }}
              />
              {/* Main circle */}
              <motion.div
                initial={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
                className="relative flex h-24 w-24 items-center justify-center rounded-full shadow-2xl shadow-emerald-500/30"
                style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
              >
                <motion.div
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ delay: 0.5, duration: 0.6 }}
                >
                  <CheckCircle2Icon className="h-12 w-12 text-white drop-shadow-lg" />
                </motion.div>
              </motion.div>
              {/* Sparkle orbits */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0"
                style={{ width: 120, height: 120, left: -10, top: -10 }}
              >
                <SparklesIcon className="absolute -top-1 left-1/2 h-4 w-4 text-yellow-400" />
                <SparklesIcon className="absolute -bottom-1 left-1/2 h-3 w-3 text-emerald-300" />
                <SparklesIcon className="absolute top-1/2 -left-1 h-3 w-3 text-violet-400" />
              </motion.div>
            </div>
          </motion.div>

          {/* Title */}
          <AnimatePresence>
            {phase >= 1 && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", damping: 12 }}
              >
                <motion.h1
                  className="text-4xl font-bold text-white mb-2"
                  initial={{ letterSpacing: "0.5em", opacity: 0 }}
                  animate={{ letterSpacing: "0.05em", opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.8 }}
                >
                  Bienvenue !
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="text-lg text-white/70 mb-8"
                >
                  Connexion en tant qu&apos;administrateur
                </motion.p>

                {/* Rocket animation */}
                <motion.div
                  initial={{ y: 0 }}
                  animate={{ y: [-5, 5, -5] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="flex items-center justify-center gap-2 mb-6"
                >
                  <RocketIcon className="h-5 w-5 text-emerald-400" />
                  <span className="text-sm text-emerald-400 font-medium">Préparation du tableau de bord...</span>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Progress bar */}
          <AnimatePresence>
            {phase >= 1 && (
              <motion.div
                initial={{ opacity: 0, scaleX: 0 }}
                animate={{ opacity: 1, scaleX: 1 }}
                className="mx-auto w-64"
              >
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ delay: 0.3, duration: 2, ease: "easeInOut" }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-violet-400"
                  />
                </div>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ delay: 1.5, duration: 1.5 }}
                  className="flex justify-center gap-1 mt-3"
                >
                  {[0, 1, 2].map(i => (
                    <motion.div
                      key={i}
                      animate={{ scale: [1, 1.5, 1] }}
                      transition={{ delay: 1.5 + i * 0.15, duration: 0.5, repeat: Infinity, repeatDelay: 0.5 }}
                      className="h-1.5 w-1.5 rounded-full bg-white/50"
                    />
                  ))}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Login Page ──────────────────────────────────────────────────────────

export default function AdminLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const localePath = useLocalePath();
  const { login, isAuthenticated } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  /** After login, send the user back to the URL they were trying to reach.
   *  Falls back to the default dashboard when no redirect target is set. */
  const handleRedirect = useCallback(() => {
    const redirectTarget = searchParams.get("redirect");
    router.push(redirectTarget || localePath("/dashboard/default"));
  }, [router, searchParams, localePath]);

  // If the user is already logged in, don't make them look at the login page
  // — send them straight to wherever they were heading.
  useEffect(() => {
    if (isAuthenticated) handleRedirect();
  }, [isAuthenticated, handleRedirect]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Veuillez remplir tous les champs");
      return;
    }

    setIsLoading(true);
    const result = await login(email.trim(), password);

    if (result.ok) {
      // success overlay handles the redirect via onComplete → handleRedirect
      setSuccess(true);
      toast.success("Connexion réussie", {
        description: "Content de te revoir ! Préparation de ton espace…",
      });
      return;
    }

    setIsLoading(false);
    switch (result.error) {
      case "invalid_credentials":
        setError("Email ou mot de passe incorrect. Vérifie et réessaie.");
        break;
      case "account_locked":
        setError("Ton compte est suspendu ou bloqué. Contacte un administrateur pour le réactiver.");
        break;
      case "rate_limited":
        setError("Trop de tentatives de connexion. Attends quelques minutes avant de réessayer.");
        break;
      case "network_error":
        setError("Impossible de contacter le serveur. Vérifie ta connexion internet et réessaie.");
        break;
      default:
        setError(result.message || "Un problème est survenu. Réessaie dans un instant.");
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary via-violet-600 to-indigo-700 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 h-64 w-64 rounded-full bg-white/5" />
          <div className="absolute bottom-32 right-16 h-80 w-80 rounded-full bg-white/5" />
          <div className="absolute top-1/2 left-1/3 h-40 w-40 rounded-full bg-white/10" />
        </div>

        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="flex items-center gap-3 mb-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
              <ShieldCheckIcon className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Jaido</h2>
              <p className="text-sm text-white/70">Back Office Admin</p>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <h1 className="text-4xl font-bold leading-tight mb-4">
              Panneau<br />d&apos;administration
            </h1>
            <p className="text-lg text-white/80 max-w-md">
              Gérez votre plateforme, surveillez les performances et prenez le contrôle de votre écosystème.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right side - Login form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-background">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
              <ShieldCheckIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Jaido</h2>
              <p className="text-xs text-muted-foreground">Back Office Admin</p>
            </div>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight">Connexion Admin</h1>
            <p className="text-sm text-muted-foreground mt-1">Entrez vos identifiants pour accéder au panneau d&apos;administration</p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <AnimatePresence>
              {error && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 px-4 py-3">
                  <AlertCircleIcon className="h-4 w-4 text-red-500 flex-shrink-0" />
                  <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-2">
              <label className="text-sm font-medium">Adresse email</label>
              <div className="relative">
                <MailIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(""); }} placeholder="votre.email@jaido.ia" className="pl-10 h-11" autoComplete="email" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Mot de passe</label>
                <Link href={localePath("/dashboard/admin-forgot-password")} className="text-xs text-primary hover:underline">
                  Mot de passe oublié ?
                </Link>
              </div>
              <div className="relative">
                <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input type={showPassword ? "text" : "password"} value={password} onChange={e => { setPassword(e.target.value); setError(""); }} placeholder="••••••••" className="pl-10 pr-10 h-11" autoComplete="current-password" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setRememberMe(!rememberMe)}
                className={`h-4 w-4 rounded border transition-colors flex items-center justify-center ${rememberMe ? "bg-primary border-primary" : "border-muted-foreground/30"}`}>
                {rememberMe && <CheckCircle2Icon className="h-3 w-3 text-white" />}
              </button>
              <span className="text-sm text-muted-foreground">Se souvenir de moi</span>
            </div>

            <Button type="submit" className="w-full h-11 gap-2 text-sm font-semibold" disabled={isLoading || success}>
              {isLoading ? (
                <><LoaderIcon className="h-4 w-4 animate-spin" /> Connexion en cours...</>
              ) : (
                <><LockIcon className="h-4 w-4" /> Se connecter</>
              )}
            </Button>
          </form>

          <p className="text-center text-[10px] text-muted-foreground mt-8">© 2026 Jaido — Accès réservé aux administrateurs</p>
        </motion.div>
      </div>

      {/* Success Celebration Overlay */}
      <AnimatePresence>
        {success && <SuccessCelebration onComplete={handleRedirect} />}
      </AnimatePresence>
    </div>
  );
}
