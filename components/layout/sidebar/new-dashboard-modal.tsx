"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { XIcon, CheckIcon, SparklesIcon, CopyIcon, FileIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCustomDashboards } from "@/lib/custom-dashboards";
import { DASHBOARD_ICONS, DASHBOARD_COLORS } from "@/lib/dashboard-icons";
import { toast } from "sonner";

interface NewDashboardModalProps {
  open: boolean;
  onClose: () => void;
}

export function NewDashboardModal({ open, onClose }: NewDashboardModalProps) {
  const router = useRouter();
  const { create } = useCustomDashboards();
  const [name, setName] = useState("");
  const [iconId, setIconId] = useState(DASHBOARD_ICONS[0].id);
  const [colorId, setColorId] = useState(DASHBOARD_COLORS[0].id);
  const [template, setTemplate] = useState<"empty" | "default">("empty");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setName("");
    setIconId(DASHBOARD_ICONS[0].id);
    setColorId(DASHBOARD_COLORS[0].id);
    setTemplate("empty");
    setSubmitting(false);
  };

  const handleClose = () => {
    if (submitting) return;
    reset();
    onClose();
  };

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) { toast.error("Le nom est requis"); return; }
    setSubmitting(true);
    const created = create({
      name: trimmed,
      icon: iconId,
      color: colorId,
      template,
    });
    toast.success(`Dashboard "${trimmed}" créé`);
    reset();
    onClose();
    router.push(`/dashboard/custom/${created.id}`);
  };

  const selectedIcon = DASHBOARD_ICONS.find(i => i.id === iconId) ?? DASHBOARD_ICONS[0];
  const selectedColor = DASHBOARD_COLORS.find(c => c.id === colorId) ?? DASHBOARD_COLORS[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ type: "spring", damping: 20 }}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-hidden rounded-2xl border bg-background shadow-2xl flex flex-col"
          >
            {/* Header with preview */}
            <div className="relative overflow-hidden border-b">
              <div className={`absolute inset-0 opacity-10 ${selectedColor.class}`} />
              <div className="relative flex items-center justify-between px-6 py-4">
                <div className="flex items-center gap-3">
                  <motion.div
                    key={`${iconId}-${colorId}`}
                    initial={{ scale: 0.8, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 200 }}
                    className={`flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-lg ${selectedColor.class}`}
                  >
                    <selectedIcon.icon className="h-6 w-6" />
                  </motion.div>
                  <div>
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      <SparklesIcon className="h-4 w-4 text-primary" />
                      Nouveau dashboard
                    </h2>
                    <p className="text-xs text-muted-foreground">Crée un espace personnalisé à ton image</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={handleClose} disabled={submitting}>
                  <XIcon className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Name */}
              <div>
                <label className="text-xs font-semibold tracking-wider text-muted-foreground">NOM *</label>
                <Input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Mon dashboard marketing"
                  className="mt-1.5"
                  maxLength={40}
                  autoFocus
                  disabled={submitting}
                  onKeyDown={e => { if (e.key === "Enter" && name.trim()) handleSubmit(); }}
                />
                <p className="mt-1 text-[10px] text-muted-foreground">{name.length}/40</p>
              </div>

              {/* Color picker */}
              <div>
                <label className="text-xs font-semibold tracking-wider text-muted-foreground">COULEUR</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {DASHBOARD_COLORS.map(c => {
                    const active = c.id === colorId;
                    return (
                      <motion.button
                        key={c.id}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setColorId(c.id)}
                        disabled={submitting}
                        className={`h-10 w-10 rounded-xl shadow-md transition-all ${c.class} ${active ? `ring-2 ring-offset-2 ring-offset-background ${c.ring}` : ""}`}
                      >
                        {active && <CheckIcon className="h-5 w-5 text-white mx-auto" />}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Icon picker */}
              <div>
                <label className="text-xs font-semibold tracking-wider text-muted-foreground">ICÔNE</label>
                <div className="mt-2 grid grid-cols-10 gap-2">
                  {DASHBOARD_ICONS.map(i => {
                    const active = i.id === iconId;
                    const Icon = i.icon;
                    return (
                      <motion.button
                        key={i.id}
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setIconId(i.id)}
                        disabled={submitting}
                        title={i.label}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all ${
                          active
                            ? "border-primary bg-primary/10 text-primary shadow-sm"
                            : "border-border/60 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Template picker */}
              <div>
                <label className="text-xs font-semibold tracking-wider text-muted-foreground">POINT DE DÉPART</label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <motion.button
                    whileHover={{ y: -2 }}
                    onClick={() => setTemplate("empty")}
                    disabled={submitting}
                    className={`relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all ${
                      template === "empty"
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-border/60 hover:border-primary/30"
                    }`}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                      <FileIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">Vide</p>
                      <p className="text-[11px] text-muted-foreground">Pars de zéro et ajoute tes widgets</p>
                    </div>
                    {template === "empty" && (
                      <CheckIcon className="absolute right-3 top-3 h-4 w-4 text-primary" />
                    )}
                  </motion.button>

                  <motion.button
                    whileHover={{ y: -2 }}
                    onClick={() => setTemplate("default")}
                    disabled={submitting}
                    className={`relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all ${
                      template === "default"
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-border/60 hover:border-primary/30"
                    }`}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <CopyIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">Copier Tableau de bord</p>
                      <p className="text-[11px] text-muted-foreground">Récupère les widgets par défaut</p>
                    </div>
                    {template === "default" && (
                      <CheckIcon className="absolute right-3 top-3 h-4 w-4 text-primary" />
                    )}
                  </motion.button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 border-t px-6 py-4 bg-muted/20">
              <Button variant="outline" onClick={handleClose} disabled={submitting}>Annuler</Button>
              <Button
                onClick={handleSubmit}
                disabled={!name.trim() || submitting}
                className={`gap-2 ${selectedColor.class} text-white hover:opacity-90`}
              >
                {submitting ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <CheckIcon className="h-4 w-4" />}
                Créer le dashboard
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
