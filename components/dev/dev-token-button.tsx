"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { KeyRoundIcon, CheckIcon, Loader2Icon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { AUTH_STORAGE_KEY } from "@/lib/constants";

/**
 * Dev-only floating button that refreshes the JWT and copies it to the clipboard,
 * prefixed with "Bearer " so you can paste it straight into Swagger's Authorize dialog.
 *
 * Only renders when NODE_ENV === "development". Silent in production.
 */
export function DevTokenButton() {
  const { refreshNow, isAuthenticated } = useAuth();
  const [copying, setCopying] = useState(false);
  const [justCopied, setJustCopied] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (process.env.NODE_ENV !== "development") return null;
  if (dismissed) return null;

  const copyFreshToken = async () => {
    if (copying) return;
    setCopying(true);
    try {
      // Force a refresh first so the token is guaranteed fresh
      await refreshNow();
      // Read the latest token from localStorage
      const raw = typeof window !== "undefined" ? localStorage.getItem(AUTH_STORAGE_KEY) : null;
      if (!raw) throw new Error("Pas de session active. Reconnecte-toi.");
      const parsed = JSON.parse(raw) as { access_token?: string };
      const token = parsed.access_token;
      if (!token) throw new Error("Token introuvable dans la session.");
      const bearer = `Bearer ${token}`;
      await navigator.clipboard.writeText(bearer);
      setJustCopied(true);
      toast.success("Token frais copié dans le presse-papier", {
        description: "Colle-le dans Swagger → bouton Authorize. Le préfixe \"Bearer \" est déjà inclus.",
        duration: 4000,
      });
      setTimeout(() => setJustCopied(false), 2000);
    } catch (e) {
      toast.error("Impossible de copier le token", {
        description: e instanceof Error ? e.message : "Vérifie que tu es connecté et que ton navigateur autorise l'accès au presse-papier.",
      });
    } finally {
      setCopying(false);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="fixed bottom-6 right-6 z-[9999] flex items-center gap-2"
    >
      <button
        onClick={copyFreshToken}
        disabled={copying}
        title="Copie un token frais dans le presse-papier (dev only)"
        className={`group relative flex h-11 items-center gap-2 rounded-full border-2 px-4 shadow-lg transition-all hover:scale-[1.03] active:scale-[0.98] ${
          justCopied
            ? "border-emerald-500 bg-emerald-500 text-white"
            : "border-violet-500/30 bg-gradient-to-r from-violet-600 to-purple-600 text-white hover:shadow-xl hover:border-violet-400"
        } disabled:opacity-60 disabled:cursor-not-allowed`}
      >
        {copying ? (
          <Loader2Icon className="h-4 w-4 animate-spin" />
        ) : justCopied ? (
          <CheckIcon className="h-4 w-4" />
        ) : (
          <KeyRoundIcon className="h-4 w-4" />
        )}
        <span className="text-xs font-semibold">
          {copying ? "Refresh…" : justCopied ? "Copié !" : "Copy token"}
        </span>

        {/* Small dev badge */}
        <span className="absolute -top-1.5 -right-1.5 flex h-4 items-center rounded-full bg-background border px-1 text-[8px] font-bold uppercase tracking-wider text-violet-600 shadow">
          dev
        </span>
      </button>

      {/* Dismiss button */}
      <button
        onClick={() => setDismissed(true)}
        title="Masquer pour cette session"
        className="flex h-6 w-6 items-center justify-center rounded-full border bg-background text-muted-foreground hover:bg-muted hover:text-foreground transition-colors shadow"
      >
        <XIcon className="h-3 w-3" />
      </button>
    </motion.div>
  );
}
