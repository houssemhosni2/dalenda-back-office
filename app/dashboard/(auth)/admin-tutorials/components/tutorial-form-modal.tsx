"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  XIcon,
  PlayCircleIcon,
  FileTextIcon,
  StarIcon,
  SparklesIcon,
  Loader2Icon,
  TrashIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  TUTORIAL_CATEGORIES,
  type Tutorial,
  type TutorialCategoryId,
} from "./tutorials-data";
import { slugify, uniqueSlug } from "./tutorials-store";

interface TutorialFormModalProps {
  /** When undefined the modal is in "create" mode. */
  tutorial?: Tutorial;
  /** All existing tutorials — used to detect slug collisions on create. */
  existingTutorials: Tutorial[];
  saving?: boolean;
  onSave: (t: Tutorial) => void;
  onDelete?: (slug: string) => void;
  onClose: () => void;
}

const LEVELS: { id: Tutorial["level"]; label: string }[] = [
  { id: "debutant", label: "Débutant" },
  { id: "intermediaire", label: "Intermédiaire" },
  { id: "avance", label: "Avancé" },
];

export function TutorialFormModal({
  tutorial,
  existingTutorials,
  saving = false,
  onSave,
  onDelete,
  onClose,
}: TutorialFormModalProps) {
  const isEdit = !!tutorial;

  const [title, setTitle] = useState(tutorial?.title ?? "");
  const [description, setDescription] = useState(tutorial?.description ?? "");
  const [stepsText, setStepsText] = useState((tutorial?.steps ?? []).join("\n"));
  const [category, setCategory] = useState<TutorialCategoryId>(tutorial?.category ?? "dashboard");
  const [type, setType] = useState<Tutorial["type"]>(tutorial?.type ?? "article");
  const [duration, setDuration] = useState(tutorial?.duration ?? "5 min");
  const [level, setLevel] = useState<Tutorial["level"]>(tutorial?.level ?? "debutant");
  const [deepLink, setDeepLink] = useState(tutorial?.deepLink ?? "");
  const [isFeatured, setIsFeatured] = useState(!!tutorial?.isFeatured);
  const [isNew, setIsNew] = useState(!!tutorial?.isNew);
  const [error, setError] = useState<string | null>(null);

  // Lock body scroll while open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const handleSave = () => {
    setError(null);
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    if (!trimmedTitle) { setError("Le titre est obligatoire"); return; }
    if (!trimmedDescription) { setError("La description est obligatoire"); return; }

    const steps = stepsText
      .split("\n")
      .map(s => s.trim())
      .filter(Boolean);

    if (steps.length === 0) { setError("Ajoute au moins une étape"); return; }

    const slug = isEdit
      ? tutorial!.slug
      : uniqueSlug(trimmedTitle, existingTutorials);

    const next: Tutorial = {
      slug,
      title: trimmedTitle,
      description: trimmedDescription,
      steps,
      category,
      type,
      duration: duration.trim() || "5 min",
      level,
      deepLink: deepLink.trim() || undefined,
      isFeatured: isFeatured || undefined,
      isNew: isNew || undefined,
    };

    onSave(next);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md">
              <SparklesIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">
                {isEdit ? "Modifier le tutoriel" : "Nouveau tutoriel"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isEdit ? "Met à jour le contenu et les métadonnées" : "Ajoute un guide ou une vidéo au catalogue"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={saving}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-muted transition-colors disabled:opacity-50"
            aria-label="Fermer"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="tut-title">Titre *</Label>
            <Input
              id="tut-title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Ex: Modérer un utilisateur (suspend / ban / mute)"
              autoFocus={!isEdit}
            />
            {!isEdit && title && (
              <p className="text-[10px] text-muted-foreground">
                Slug : <code className="rounded bg-muted px-1 py-0.5">{slugify(title) || "tutoriel"}</code>
              </p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="tut-desc">Description courte *</Label>
            <Textarea
              id="tut-desc"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Une phrase qui apparaîtra sur la carte du tutoriel"
              rows={2}
            />
          </div>

          {/* Steps */}
          <div className="space-y-1.5">
            <Label htmlFor="tut-steps">Étapes — une par ligne *</Label>
            <Textarea
              id="tut-steps"
              value={stepsText}
              onChange={e => setStepsText(e.target.value)}
              placeholder={"Suspend : temporaire, l'utilisateur peut être réactivé\nBan : sévère, action explicite Débannir requise\nMute : peut se connecter mais ne peut plus poster"}
              rows={5}
              className="font-mono text-xs"
            />
            <p className="text-[10px] text-muted-foreground">
              Chaque ligne devient une étape numérotée dans le drawer de détail.
            </p>
          </div>

          {/* Type + Level row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Type de contenu</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType("video")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg border p-2.5 text-xs font-medium transition-all",
                    type === "video"
                      ? "border-violet-500 bg-violet-500/10 text-violet-600"
                      : "border-border hover:border-foreground/30",
                  )}
                >
                  <PlayCircleIcon className="h-4 w-4" />
                  Vidéo
                </button>
                <button
                  type="button"
                  onClick={() => setType("article")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg border p-2.5 text-xs font-medium transition-all",
                    type === "article"
                      ? "border-violet-500 bg-violet-500/10 text-violet-600"
                      : "border-border hover:border-foreground/30",
                  )}
                >
                  <FileTextIcon className="h-4 w-4" />
                  Article
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Niveau</Label>
              <div className="grid grid-cols-3 gap-1">
                {LEVELS.map(l => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLevel(l.id)}
                    className={cn(
                      "rounded-lg border p-2.5 text-[11px] font-medium transition-all",
                      level === l.id
                        ? "border-violet-500 bg-violet-500/10 text-violet-600"
                        : "border-border hover:border-foreground/30",
                    )}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category + Duration row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="tut-cat">Catégorie</Label>
              <select
                id="tut-cat"
                value={category}
                onChange={e => setCategory(e.target.value as TutorialCategoryId)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {TUTORIAL_CATEGORIES.map(c => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tut-dur">Durée</Label>
              <Input
                id="tut-dur"
                value={duration}
                onChange={e => setDuration(e.target.value)}
                placeholder="5 min"
              />
            </div>
          </div>

          {/* Deep link */}
          <div className="space-y-1.5">
            <Label htmlFor="tut-deeplink">Lien vers le module (optionnel)</Label>
            <Input
              id="tut-deeplink"
              value={deepLink}
              onChange={e => setDeepLink(e.target.value)}
              placeholder="/dashboard/admin-users"
            />
            <p className="text-[10px] text-muted-foreground">
              Bouton &quot;Ouvrir le module&quot; dans le drawer — utile pour passer directement à la pratique.
            </p>
          </div>

          {/* Flags */}
          <div className="rounded-lg border bg-muted/20 p-3 space-y-2.5">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">Mise en avant</p>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={e => setIsFeatured(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-input"
              />
              <div className="flex-1">
                <p className="text-sm font-medium flex items-center gap-1.5">
                  <StarIcon className="h-3.5 w-3.5 text-amber-500 fill-current" />
                  À la une (hero card)
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Un seul tutoriel à la fois — activer ici désactive la mise en avant des autres.
                </p>
              </div>
            </label>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isNew}
                onChange={e => setIsNew(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-input"
              />
              <div className="flex-1">
                <p className="text-sm font-medium flex items-center gap-1.5">
                  <SparklesIcon className="h-3.5 w-3.5 text-emerald-500" />
                  Marquer comme nouveau
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Affiche un badge &quot;Nouveau&quot; sur la carte. Pense à le retirer après quelques semaines.
                </p>
              </div>
            </label>
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t bg-muted/20 px-6 py-3">
          <div>
            {isEdit && onDelete && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onDelete(tutorial!.slug)}
                disabled={saving}
                className="text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 gap-1.5"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                Supprimer
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Annuler
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="gap-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white hover:opacity-90"
            >
              {saving ? <Loader2Icon className="h-4 w-4 animate-spin" /> : null}
              {isEdit ? "Enregistrer" : "Créer le tutoriel"}
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
