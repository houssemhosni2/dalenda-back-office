"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import {
  MailIcon,
  ShieldCheckIcon,
  LoaderIcon,
  AlertCircleIcon,
  CheckCircle2Icon,
  ArrowLeftIcon,
  SendIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { forgotPassword } from "@/lib/api/auth";
import { useLocalePath } from "@/hooks/use-locale";

export default function AdminForgotPasswordPage() {
  const localePath = useLocalePath();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Veuillez entrer votre adresse email");
      return;
    }

    setIsLoading(true);
    const result = await forgotPassword(email.trim());
    setIsLoading(false);

    if (result.ok) {
      // Enumeration-safe: always show the same confirmation whether or not
      // the email actually exists on the backend.
      setSuccess(true);
      toast.success("Email envoyé", {
        description: "Regarde ta boîte mail dans un instant.",
      });
      return;
    }

    switch (result.error) {
      case "rate_limited":
        setError("Trop de demandes en peu de temps. Attends quelques minutes avant de réessayer.");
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
      {/* Left side - Branding (matches admin-login) */}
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
              Récupération<br />de compte
            </h1>
            <p className="text-lg text-white/80 max-w-md">
              Entrez l&apos;adresse email associée à votre compte administrateur et nous vous enverrons un lien pour réinitialiser votre mot de passe.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right side - Form */}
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

          {!success ? (
            <>
              <div className="mb-8">
                <h1 className="text-2xl font-bold tracking-tight">Mot de passe oublié ?</h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Entrez votre email, nous vous enverrons un lien pour réinitialiser votre mot de passe.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 px-4 py-3"
                    >
                      <AlertCircleIcon className="h-4 w-4 text-red-500 flex-shrink-0" />
                      <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Adresse email</label>
                  <div className="relative">
                    <MailIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setError(""); }}
                      placeholder="votre.email@jaido.ia"
                      className="pl-10 h-11"
                      autoComplete="email"
                      autoFocus
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full h-11 gap-2 text-sm font-semibold" disabled={isLoading}>
                  {isLoading ? (
                    <><LoaderIcon className="h-4 w-4 animate-spin" /> Envoi en cours...</>
                  ) : (
                    <><SendIcon className="h-4 w-4" /> Envoyer le lien</>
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
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                <CheckCircle2Icon className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              </div>

              <h1 className="text-2xl font-bold tracking-tight mb-2">Vérifie ta boîte mail</h1>
              <p className="text-sm text-muted-foreground mb-6">
                Si un compte avec l&apos;adresse <strong className="text-foreground">{email}</strong> existe, nous avons envoyé un lien de réinitialisation.
                Le lien est valide quelques minutes — pense à vérifier tes spams.
              </p>

              <div className="rounded-lg border bg-muted/30 p-4 mb-6 text-left">
                <p className="text-xs font-semibold text-muted-foreground mb-1">Pas reçu d&apos;email ?</p>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>• Vérifie l&apos;orthographe de l&apos;adresse</li>
                  <li>• Regarde dans tes spams</li>
                  <li>• Attends 1-2 minutes</li>
                </ul>
              </div>

              <div className="space-y-2">
                <Button variant="outline" className="w-full h-11 text-sm" onClick={() => { setSuccess(false); setEmail(""); }}>
                  Renvoyer vers une autre adresse
                </Button>
                <Link href={localePath("/dashboard/admin-login")}>
                  <Button variant="ghost" className="w-full h-11 gap-2 text-sm">
                    <ArrowLeftIcon className="h-4 w-4" />
                    Retour à la connexion
                  </Button>
                </Link>
              </div>
            </motion.div>
          )}

          <p className="text-center text-[10px] text-muted-foreground mt-8">© 2026 Jaido — Accès réservé aux administrateurs</p>
        </motion.div>
      </div>
    </div>
  );
}
