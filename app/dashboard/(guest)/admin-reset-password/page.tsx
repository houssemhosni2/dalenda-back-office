"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LockIcon,
  EyeIcon,
  EyeOffIcon,
  ShieldCheckIcon,
  LoaderIcon,
  AlertCircleIcon,
  CheckCircle2Icon,
  ArrowLeftIcon,
  KeyRoundIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { resetPassword } from "@/lib/api/auth";
import { useLocalePath } from "@/hooks/use-locale";
import {
  MIN_PASSWORD_STRENGTH_SCORE,
  PASSWORD_RESET_REDIRECT_DELAY_MS,
} from "@/lib/constants";

/** Minimal client-side password strength. The backend has the final word —
 *  this is purely to help the user not hit 400 over and over. */
function checkPasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  color: string;
  feedback: string[];
} {
  const feedback: string[] = [];
  let score = 0;

  if (password.length >= 8) score++;
  else feedback.push("Au moins 8 caractères");

  if (/[A-Z]/.test(password)) score++;
  else feedback.push("Au moins une majuscule");

  if (/[a-z]/.test(password)) score++;
  else feedback.push("Au moins une minuscule");

  if (/[0-9]/.test(password)) score++;
  else feedback.push("Au moins un chiffre");

  if (/[^A-Za-z0-9]/.test(password)) score = Math.min(4, score + 1) as 0 | 1 | 2 | 3 | 4;

  const labels = ["Très faible", "Faible", "Moyen", "Bon", "Excellent"];
  const colors = ["bg-red-500", "bg-orange-500", "bg-amber-500", "bg-lime-500", "bg-emerald-500"];

  return {
    score: Math.min(4, score) as 0 | 1 | 2 | 3 | 4,
    label: labels[Math.min(4, score)],
    color: colors[Math.min(4, score)],
    feedback,
  };
}

export default function AdminResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const localePath = useLocalePath();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const strength = useMemo(() => checkPasswordStrength(password), [password]);
  const passwordsMatch = password && confirmPassword && password === confirmPassword;

  // Auto-redirect to login after successful reset
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => {
      router.replace(localePath("/dashboard/admin-login"));
    }, PASSWORD_RESET_REDIRECT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [success, router, localePath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Lien invalide ou expiré. Relance la procédure.");
      return;
    }
    if (!password || !confirmPassword) {
      setError("Remplis les deux champs");
      return;
    }
    if (password !== confirmPassword) {
      setError("Les deux mots de passe ne correspondent pas");
      return;
    }
    if (strength.score < MIN_PASSWORD_STRENGTH_SCORE) {
      setError("Le mot de passe est trop faible. " + strength.feedback.join(", ") + ".");
      return;
    }

    setIsLoading(true);
    const result = await resetPassword(token, password);
    setIsLoading(false);

    if (result.ok) {
      setSuccess(true);
      toast.success("Mot de passe réinitialisé", {
        description: "Tu peux maintenant te connecter avec ton nouveau mot de passe.",
      });
      return;
    }

    switch (result.error) {
      case "invalid_token":
        setError("Ce lien de réinitialisation n'est plus valide. Les liens expirent rapidement pour des raisons de sécurité — relance la procédure depuis \"Mot de passe oublié\".");
        break;
      case "weak_password":
        setError(result.message || "Le mot de passe est trop simple. Utilise au moins 8 caractères avec majuscule, minuscule, chiffre et caractère spécial.");
        break;
      case "rate_limited":
        setError("Trop de tentatives. Attends quelques minutes avant de réessayer.");
        break;
      case "network_error":
        setError("Impossible de contacter le serveur. Vérifie ta connexion internet et réessaie.");
        break;
      default:
        setError(result.message || "Un problème est survenu. Réessaie dans un instant.");
    }
  };

  // Missing token in URL — short-circuit to an error state
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md text-center"
        >
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <AlertCircleIcon className="h-8 w-8 text-red-600 dark:text-red-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight mb-2">Lien invalide</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Ce lien de réinitialisation est incomplet ou mal formé. Relance la procédure depuis la page de connexion.
          </p>
          <Link href={localePath("/dashboard/admin-forgot-password")}>
            <Button className="w-full h-11 gap-2 text-sm">
              <KeyRoundIcon className="h-4 w-4" />
              Relancer la procédure
            </Button>
          </Link>
          <Link href={localePath("/dashboard/admin-login")}>
            <Button variant="ghost" className="w-full h-11 gap-2 text-sm mt-2">
              <ArrowLeftIcon className="h-4 w-4" />
              Retour à la connexion
            </Button>
          </Link>
        </motion.div>
      </div>
    );
  }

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
              Nouveau<br />mot de passe
            </h1>
            <p className="text-lg text-white/80 max-w-md">
              Choisis un mot de passe fort pour sécuriser ton compte administrateur.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-background">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="w-full max-w-md">
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
              <ShieldCheckIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Jaido</h2>
              <p className="text-xs text-muted-foreground">Back Office Admin</p>
            </div>
          </div>

          {!success ? (
            <>
              <div className="mb-8">
                <h1 className="text-2xl font-bold tracking-tight">Nouveau mot de passe</h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Choisis un mot de passe fort que tu pourras retenir.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 px-4 py-3"
                    >
                      <AlertCircleIcon className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* New password */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nouveau mot de passe</label>
                  <div className="relative">
                    <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(""); }}
                      placeholder="••••••••"
                      className="pl-10 pr-10 h-11"
                      autoComplete="new-password"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Strength indicator */}
                  {password && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex gap-1">
                        {[0, 1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className={`h-1 flex-1 rounded-full transition-colors ${
                              i <= strength.score ? strength.color : "bg-muted"
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Force : <strong className="text-foreground">{strength.label}</strong></span>
                        {strength.feedback.length > 0 && (
                          <span className="text-muted-foreground">{strength.feedback[0]}</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm password */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Confirmer le mot de passe</label>
                  <div className="relative">
                    <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => { setConfirmPassword(e.target.value); setError(""); }}
                      placeholder="••••••••"
                      className="pl-10 pr-10 h-11"
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showConfirmPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmPassword && (
                    <p className={`text-xs ${passwordsMatch ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                      {passwordsMatch ? "✓ Les mots de passe correspondent" : "Les mots de passe ne correspondent pas"}
                    </p>
                  )}
                </div>

                <Button type="submit" className="w-full h-11 gap-2 text-sm font-semibold" disabled={isLoading}>
                  {isLoading ? (
                    <><LoaderIcon className="h-4 w-4 animate-spin" /> Réinitialisation...</>
                  ) : (
                    <><KeyRoundIcon className="h-4 w-4" /> Réinitialiser le mot de passe</>
                  )}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <Link href={localePath("/dashboard/admin-login")} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
                  <ArrowLeftIcon className="h-3.5 w-3.5" />
                  Retour à la connexion
                </Link>
              </div>
            </>
          ) : (
            /* Success state */
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", damping: 10 }}
                className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/30"
              >
                <CheckCircle2Icon className="h-10 w-10 text-white" />
              </motion.div>

              <h1 className="text-2xl font-bold tracking-tight mb-2">Mot de passe mis à jour</h1>
              <p className="text-sm text-muted-foreground mb-6">
                Ton mot de passe a été réinitialisé avec succès. Tu vas être redirigé vers la page de connexion dans quelques secondes.
              </p>

              <Link href={localePath("/dashboard/admin-login")}>
                <Button className="w-full h-11 gap-2 text-sm">
                  <ShieldCheckIcon className="h-4 w-4" />
                  Se connecter maintenant
                </Button>
              </Link>
            </motion.div>
          )}

          <p className="text-center text-[10px] text-muted-foreground mt-8">© 2026 Jaido — Accès réservé aux administrateurs</p>
        </motion.div>
      </div>
    </div>
  );
}
