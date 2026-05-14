"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  XIcon,
  CheckIcon,
  ChevronRightIcon,
  ImageIcon,
  VideoIcon,
  SparklesIcon,
  CalendarIcon,
  SaveIcon,
  Lightbulb,
  Loader2,
  Pencil,
  Shield,
} from "lucide-react";
import { AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { RichTextEditorDemo } from "@/components/ui/custom/tiptap/rich-text-editor";
import { useAdminCategories } from "@/hooks/use-admin-ideas";
import {
  adminIdeasService,
  fileIdFromMediaUrl,
  toProxiedMediaUrl,
  type IdeaCreateInput,
  type IdeaUpdateInput,
  type IdeaTarget,
} from "@/lib/services/admin-ideas-service";
import {
  categoryConfig,
  targetConfig,
  statusConfig,
  type IdeaStatus,
} from "./ideas-shared-data";
import type { AdaptedIdea } from "./adapt-idea";

type DialogMode = "create" | "edit";

interface IdeaWizardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existing?: AdaptedIdea | null;
  onSaved?: (ideaId: string) => void;
}

interface CreateIdeaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (ideaId: string) => void;
}

interface EditIdeaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existing: AdaptedIdea;
  onUpdated?: (ideaId: string) => void;
}

type ImageMethod = "image" | "video" | "ia";

interface WizardState {
  title: string;
  summary: string;
  categories: string[];
  target: IdeaTarget;
  publishDate: string;
  tags: string;
  content: string;
  imageMethod: ImageMethod;
  imagePrompt: string;
  /**
   * Uploaded media for this idea. `backendUrl` is what the API stored
   * (sent verbatim in the createIdea/updateIdea payload). `proxiedUrl` is
   * what the <img>/<video> tag uses. `uploading` shows a spinner during
   * the multipart POST; `name` is the original filename for the badge.
   */
  media: {
    fileId: string;
    backendUrl: string;
    proxiedUrl: string;
    type: "image" | "video";
    name: string;
    uploading: boolean;
  } | null;
  countries: string[];
  status: IdeaStatus;
  // Admin-only fields (edit mode). Persisted via dedicated endpoints
  // (PUT /admin/ideas/{id}/note + /assign) after the main update.
  adminNote: string;
  assignedTo: string;
}

const DEFAULT_STATE: WizardState = {
  title: "",
  summary: "",
  categories: [],
  target: "b2b2c",
  publishDate: "",
  tags: "",
  content: "",
  imageMethod: "ia",
  imagePrompt: "",
  media: null,
  countries: ["fr"],
  status: "nouvelle",
  adminNote: "",
  assignedTo: "",
};

// Reverse of the read-side normalization in adapt-idea.ts. The general
// PUT /ideas/{id} endpoint only accepts the English enum values, even though
// the dedicated /admin/ideas/{id}/status endpoint tolerates French.
const STATUS_TO_API: Record<IdeaStatus, string> = {
  nouvelle: "new",
  en_cours: "in_progress",
  planifiee: "planned",
  realisee: "done",
  rejetee: "rejected",
};

function stateFromExisting(existing: AdaptedIdea): WizardState {
  const rawCats =
    existing.rawCategories.length > 0
      ? existing.rawCategories
      : existing.category
        ? [existing.category]
        : [];
  // Hydrate the media block from the existing idea. base64 data: URLs come
  // from the old client-side IA generator and aren't real uploads — we keep
  // them visible but with no fileId so deletion just clears state locally.
  let media: WizardState["media"] = null;
  if (existing.mediaUrl) {
    const isDataUrl = existing.mediaUrl.startsWith("data:");
    const type = existing.mediaType === "video" ? "video" : "image";
    media = {
      fileId: isDataUrl ? "" : (fileIdFromMediaUrl(existing.mediaUrl) ?? ""),
      backendUrl: existing.mediaUrl,
      proxiedUrl: isDataUrl ? existing.mediaUrl : toProxiedMediaUrl(existing.mediaUrl),
      type,
      name: isDataUrl ? "media-existant" : (existing.mediaUrl.split("/").pop() ?? "media"),
      uploading: false,
    };
  }
  return {
    title: existing.title ?? "",
    summary: existing.summary ?? "",
    categories: rawCats,
    target: (existing.target ?? "b2b2c") as IdeaTarget,
    publishDate: "",
    tags: (existing.tags ?? []).join(", "),
    content: existing.content ?? "",
    imageMethod: media?.type ?? "ia",
    imagePrompt: "",
    media,
    countries: existing.countries ?? [],
    status: existing.status,
    adminNote: existing.adminNote ?? existing.adminResponse ?? "",
    assignedTo: existing.assignedTo ?? "",
  };
}

function IdeaWizardDialog({ open, onOpenChange, existing, onSaved }: IdeaWizardDialogProps) {
  const mode: DialogMode = existing ? "edit" : "create";
  const categoriesState = useAdminCategories();
  const apiCategories = categoriesState.data ?? [];
  const apiCategoryBySlug = useMemo(
    () => new Map(apiCategories.map((c) => [c.slug, c])),
    [apiCategories],
  );

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<WizardState>(DEFAULT_STATE);
  const [saving, setSaving] = useState(false);
  const [showAllCountries, setShowAllCountries] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(existing ? stateFromExisting(existing) : DEFAULT_STATE);
      setStep(1);
      setShowAllCountries(false);
    }
  }, [open, existing]);

  const stepNames = ["Titre & Catégorie", "Résumé", "Contenu", "Cible", "Confirmation"];
  const isSubmitted = step === 6;
  const canNext =
    step === 1
      ? form.title.length > 5 && form.categories.length > 0 && !form.media?.uploading
      : step === 2
        ? form.summary.length > 10
        : true;

  // ── Media upload / delete handlers ─────────────────────────────────────
  // Uploads happen the moment the user picks a file. We show an optimistic
  // preview via URL.createObjectURL while the multipart POST is in flight,
  // then swap to the real backend URL on success.
  const handleMediaPick = async (file: File, type: "image" | "video") => {
    // If there's already an uploaded file, delete it server-side first so we
    // don't leak orphans. base64 data: URLs (legacy IA path) have no fileId,
    // so we just clear them locally.
    if (form.media?.fileId) {
      try { await adminIdeasService.deleteMedia(form.media.fileId); }
      catch { /* non-blocking — proceed with the new upload */ }
    }

    const localPreview = URL.createObjectURL(file);
    setForm((p) => ({
      ...p,
      imageMethod: type,
      media: { fileId: "", backendUrl: "", proxiedUrl: localPreview, type, name: file.name, uploading: true },
    }));

    try {
      const res = await adminIdeasService.uploadMedia(file);
      const fileId = fileIdFromMediaUrl(res.url) ?? "";
      setForm((p) => ({
        ...p,
        media: {
          fileId,
          backendUrl: res.url,
          proxiedUrl: toProxiedMediaUrl(res.url),
          type,
          name: file.name,
          uploading: false,
        },
      }));
      // Free the blob URL now that the real URL is loaded.
      URL.revokeObjectURL(localPreview);
      toast.success(`${type === "image" ? "Image" : "Vidéo"} uploadée`);
    } catch (err) {
      setForm((p) => ({ ...p, media: null }));
      URL.revokeObjectURL(localPreview);
      toast.error(err instanceof Error ? err.message : "Échec de l'upload");
    }
  };

  const handleMediaRemove = async () => {
    const current = form.media;
    if (!current) return;
    if (current.fileId) {
      try { await adminIdeasService.deleteMedia(current.fileId); }
      catch (err) { toast.error(err instanceof Error ? err.message : "Échec de la suppression du média"); return; }
    }
    setForm((p) => ({ ...p, media: null }));
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) { toast.error("Le titre est requis"); return; }
    if (!form.summary.trim()) { toast.error("Le résumé est requis"); return; }
    if (form.categories.length === 0) { toast.error("Sélectionne au moins une catégorie"); return; }

    const fullContent = (form.content.trim() || form.summary.trim());
    const tagsFromInput = form.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    // Don't let the user submit while a media upload is still pending —
    // we'd otherwise send media_type without media_url, which is misleading.
    if (form.media?.uploading) {
      toast.error("Attendre la fin de l'upload du média");
      return;
    }

    // Media payload bits — keys are omitted entirely if there's no media,
    // so we don't send `media_type: "image"` without an actual URL.
    const mediaPayload: { media_url?: string; media_type?: "image" | "video" } = form.media
      ? { media_url: form.media.backendUrl, media_type: form.media.type }
      : {};

    setSaving(true);
    try {
      if (mode === "create") {
        const payload: IdeaCreateInput = {
          title: form.title.trim(),
          summary: form.summary.trim(),
          full_content: fullContent,
          category: form.categories,
          target: form.target,
          ...mediaPayload,
          ...(tagsFromInput.length > 0 && { tags: tagsFromInput }),
          ...(form.countries.length > 0 && { country: form.countries }),
        };
        const created = await adminIdeasService.createIdea(payload);
        toast.success(`Idée publiée · ${created.idea_code ?? created.id.slice(0, 8)}`);
        onSaved?.(created.id);
        setStep(6);
        setTimeout(() => onOpenChange(false), 1500);
      } else if (existing) {
        const payload: IdeaUpdateInput = {
          title: form.title.trim(),
          summary: form.summary.trim(),
          full_content: fullContent,
          category: form.categories,
          target: form.target,
          status: STATUS_TO_API[form.status],
          tags: tagsFromInput,
          ...mediaPayload,
          ...(form.countries.length > 0 && { country: form.countries }),
        };
        const updated = await adminIdeasService.updateIdea(existing.id, payload);

        // Admin-only fields go through dedicated endpoints. We only call them
        // if the value actually changed — keeps the request count down and
        // avoids spurious 422s if the user left them empty.
        const trimmedNote = form.adminNote.trim();
        const originalNote = (existing.adminNote ?? existing.adminResponse ?? "").trim();
        if (trimmedNote !== originalNote) {
          await adminIdeasService.addAdminNote(existing.id, trimmedNote);
        }

        const trimmedAssignee = form.assignedTo.trim();
        const originalAssignee = (existing.assignedTo ?? "").trim();
        if (trimmedAssignee !== originalAssignee) {
          await adminIdeasService.assignIdea(existing.id, trimmedAssignee || null);
        }

        toast.success(`Idée mise à jour · ${updated.idea_code ?? updated.id.slice(0, 8)}`);
        onSaved?.(updated.id);
        onOpenChange(false);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => { if (!saving && !isSubmitted) onOpenChange(false); }}
        />

        <div className={`relative z-10 w-full overflow-hidden rounded-2xl sm:rounded-3xl bg-background shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300 transition-all ${step === 3 ? "max-w-3xl" : "max-w-lg"}`}>
          {isSubmitted ? (
            <div className="flex flex-col items-center justify-center gap-4 px-6 py-12 animate-in zoom-in-50 fade-in duration-500">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30 animate-in zoom-in-0 duration-500">
                <CheckIcon className="h-10 w-10 text-green-600 dark:text-green-400" strokeWidth={3} />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold">Idée soumise !</h3>
                <p className="mt-1 text-sm text-muted-foreground">Votre idée est maintenant visible par la communauté</p>
              </div>
              <div className="mt-2 flex items-center gap-3">
                {[0, 1, 2].map(i => (
                  <span key={i} className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 0.2}s` }} />
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="relative overflow-hidden bg-gradient-to-br from-primary to-violet-600 px-6 py-5 text-white">
                <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/5 blur-xl" />
                <div className="relative z-10">
                  <div className="mb-1 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {mode === "edit" ? <Pencil className="h-5 w-5" /> : <Lightbulb className="h-5 w-5" />}
                      <span className="font-bold">
                        {mode === "edit"
                          ? `Modifier l'idée${existing?.ideaCode ? ` · ${existing.ideaCode}` : ""}`
                          : "Soumettre une idée"}
                      </span>
                    </div>
                    <button
                      onClick={() => onOpenChange(false)}
                      disabled={saving}
                      className="rounded-full p-1 hover:bg-white/20 transition-colors disabled:opacity-50"
                    >
                      <XIcon className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-white/70">
                    {mode === "edit" ? "Mets à jour les champs puis enregistre" : "Vos idées façonnent le produit"}
                  </p>
                </div>
                {/* Stepper */}
                <div className="relative z-10 mt-4 flex items-center gap-2">
                  {stepNames.map((name, si) => (
                    <React.Fragment key={si}>
                      <div className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition-all ${
                        step > si + 1 ? "bg-white text-primary" :
                        step === si + 1 ? "bg-white/30 text-white ring-2 ring-white" :
                        "bg-white/10 text-white/50"}`}>
                        {step > si + 1 ? <CheckIcon className="h-3 w-3" /> : si + 1}
                      </div>
                      <span className={`text-[10px] font-medium ${step === si + 1 ? "text-white" : "text-white/50"}`}>{name}</span>
                      {si < stepNames.length - 1 && <div className={`flex-1 h-px ${step > si + 1 ? "bg-white" : "bg-white/20"}`} />}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Form content */}
              <div className="p-6 max-h-[65vh] overflow-y-auto">
                {/* Step 1: Titre & Catégorie */}
                {step === 1 && (
                  <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Titre de l&apos;idée</label>
                      <Input
                        autoFocus
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Ex: Assistant IA pour automatiser les rapports hebdomadaires"
                        className="rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Catégorie <span className="font-normal text-muted-foreground/60">(multi-sélection)</span>
                      </label>
                      {categoriesState.status === "loading" && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5 mb-2">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Chargement des catégories…
                        </p>
                      )}
                      {categoriesState.status === "success" && apiCategories.length === 0 && (
                        <p className="text-xs text-amber-600 mb-2">
                          Aucune catégorie disponible. Crée-en une dans l&apos;onglet Catégories &amp; Tags d&apos;abord.
                        </p>
                      )}
                      <div className="grid grid-cols-3 gap-2">
                        {apiCategories.map((cat) => {
                          const isSelected = form.categories.includes(cat.slug);
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  categories: isSelected
                                    ? p.categories.filter((x) => x !== cat.slug)
                                    : [...p.categories, cat.slug],
                                }))
                              }
                              className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all hover:scale-105 ${
                                isSelected
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-border/60 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                              }`}
                            >
                              {isSelected && <CheckIcon className="h-3 w-3 inline mr-1" />}
                              {cat.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Image ou vidéo (optionnel)</label>

                      {/* Preview of the currently uploaded (or uploading) media. */}
                      {form.media && (
                        <div className="mb-2 relative rounded-xl border border-border/60 bg-muted/20 p-2">
                          <div className="flex items-center gap-3">
                            {form.media.type === "image" ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={form.media.proxiedUrl}
                                alt={form.media.name}
                                className={`h-20 w-28 rounded-lg object-cover border ${form.media.uploading ? "opacity-50" : ""}`}
                              />
                            ) : (
                              <video
                                src={form.media.proxiedUrl}
                                className={`h-20 w-28 rounded-lg object-cover border bg-black ${form.media.uploading ? "opacity-50" : ""}`}
                                muted
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium truncate">{form.media.name}</p>
                              {form.media.uploading ? (
                                <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-1">
                                  <Loader2 className="h-3 w-3 animate-spin" /> Upload en cours…
                                </p>
                              ) : form.media.fileId ? (
                                <p className="text-[10px] text-emerald-600 mt-1">✓ Uploadé sur le serveur</p>
                              ) : (
                                <p className="text-[10px] text-muted-foreground mt-1">Média existant</p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={handleMediaRemove}
                              disabled={form.media.uploading}
                              className="rounded-full p-1 hover:bg-destructive/10 hover:text-destructive transition-colors disabled:opacity-50"
                              title="Retirer le média"
                            >
                              <XIcon className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* The 3 picker buttons. Hidden when a media is already attached
                          to keep the API contract simple (one media per idea). */}
                      {!form.media && (
                        <>
                          <div className="grid grid-cols-3 gap-2">
                            {([
                              { id: "image" as const, accept: "image/*", label: "Image", icon: ImageIcon },
                              { id: "video" as const, accept: "video/*", label: "Vidéo", icon: VideoIcon },
                              { id: "ia" as const, accept: "", label: "IA", icon: SparklesIcon },
                            ]).map((m) => (
                              <label
                                key={m.id}
                                className={`flex flex-col items-center gap-2 rounded-xl border-2 border-dashed p-4 transition-all hover:scale-105 cursor-pointer ${
                                  form.imageMethod === m.id
                                    ? "border-primary/50 bg-primary/5"
                                    : "border-border/40 hover:border-border/60"
                                }`}
                              >
                                {m.id !== "ia" && (
                                  <input
                                    type="file"
                                    accept={m.accept}
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = ""; // allow re-picking the same file later
                                      if (file) void handleMediaPick(file, m.id);
                                    }}
                                  />
                                )}
                                <m.icon
                                  className={`h-6 w-6 ${form.imageMethod === m.id ? "text-primary" : "text-muted-foreground/30"}`}
                                  onClick={() => { if (m.id === "ia") setForm((p) => ({ ...p, imageMethod: "ia" })); }}
                                />
                                <span className={`text-[10px] font-medium ${form.imageMethod === m.id ? "text-primary" : "text-muted-foreground/50"}`}>
                                  {m.label}
                                </span>
                              </label>
                            ))}
                          </div>
                          {form.imageMethod === "ia" && (
                            <Input
                              value={form.imagePrompt}
                              onChange={(e) => setForm((p) => ({ ...p, imagePrompt: e.target.value }))}
                              placeholder="Décrivez l'image à générer (ou laissez vide pour utiliser le titre)"
                              className="mt-2 text-xs rounded-xl"
                            />
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Step 2: Résumé */}
                {step === 2 && (
                  <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Résumé de l&apos;idée</label>
                      <Textarea
                        autoFocus
                        value={form.summary}
                        onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                        placeholder="Décrivez le problème que ça résout et comment. Plus c'est précis, plus c'est impactant..."
                        className="min-h-[120px] rounded-xl resize-none"
                      />
                      <p className="mt-1 text-right text-[10px] text-muted-foreground">{form.summary.length} caractères</p>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tags (optionnel)</label>
                      <Input
                        value={form.tags}
                        onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
                        placeholder="Ex: IA, Productivité, Équipe"
                        className="rounded-xl"
                      />
                    </div>
                  </div>
                )}

                {/* Step 3: Contenu */}
                {step === 3 && (
                  <div className="space-y-3 animate-in slide-in-from-right-4 fade-in duration-300">
                    <div>
                      <label className="text-xs font-bold text-primary uppercase tracking-wider">Contenu détaillé</label>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Rédigez votre idée en détail. Vous pouvez ajouter des images, du texte formaté, des listes, etc.</p>
                    </div>
                    <RichTextEditorDemo
                      value={form.content}
                      onChange={(v) => setForm((p) => ({ ...p, content: typeof v === "string" ? v : "" }))}
                      output="html"
                      placeholder="Décrivez votre idée en détail : le problème, la solution, l'impact attendu... Ajoutez des images pour illustrer."
                      autofocus
                      className="rounded-xl min-h-[250px] max-h-[350px] border-border/60"
                      editorContentClassName="min-h-[200px] px-4 py-3 text-sm"
                    />
                  </div>
                )}

                {/* Step 4: Cible & Planification (+ Statut en mode édition) */}
                {step === 4 && (
                  <div className="space-y-5 animate-in slide-in-from-right-4 fade-in duration-300">
                    <div>
                      <label className="mb-2 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Cible de l&apos;idée</label>
                      <div className="grid grid-cols-3 gap-3">
                        {(["b2b", "b2c", "b2b2c"] as IdeaTarget[]).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, target: t }))}
                            className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition-all hover:scale-105 ${
                              form.target === t
                                ? `${targetConfig[t].bg} border-current ${targetConfig[t].color} shadow-md`
                                : "border-border/50 text-muted-foreground hover:border-border"
                            }`}
                          >
                            {t === "b2b" && <span className="text-2xl">🏢</span>}
                            {t === "b2c" && <span className="text-2xl">👤</span>}
                            {t === "b2b2c" && <span className="text-2xl">🌐</span>}
                            <span className="text-sm font-bold">{targetConfig[t].label}</span>
                            <span className="text-[10px] text-muted-foreground text-center">
                              {t === "b2b" ? "Entreprises & Professionnels" : t === "b2c" ? "Utilisateurs finaux" : "Les deux audiences"}
                            </span>
                            {form.target === t && <CheckIcon className="h-4 w-4" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    {mode === "edit" && (
                      <>
                        <div>
                          <label className="mb-2 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Statut</label>
                          <Select
                            value={form.status}
                            onValueChange={(v) => setForm((p) => ({ ...p, status: v as IdeaStatus }))}
                            disabled={saving}
                          >
                            <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {(Object.keys(statusConfig) as IdeaStatus[]).map((s) => (
                                <SelectItem key={s} value={s}>{statusConfig[s].label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="rounded-xl border border-amber-200/40 bg-amber-50/40 dark:border-amber-900/20 dark:bg-amber-950/10 p-3 space-y-3">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                            <Shield className="h-3 w-3" /> Admin
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Note admin <span className="font-normal text-muted-foreground/60">(interne)</span></label>
                            <Textarea
                              value={form.adminNote}
                              onChange={(e) => setForm((p) => ({ ...p, adminNote: e.target.value }))}
                              placeholder="Notes internes, contexte de décision, points d'attention…"
                              disabled={saving}
                              rows={3}
                              className="rounded-lg text-sm resize-none"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Assigné à <span className="font-normal text-muted-foreground/60">(UUID utilisateur)</span></label>
                            <Input
                              value={form.assignedTo}
                              onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))}
                              placeholder="3fa85f64-5717-4562-b3fc-2c963f66afa6"
                              disabled={saving}
                              className="rounded-lg text-xs font-mono"
                            />
                            <p className="mt-1 text-[10px] text-muted-foreground">Laisse vide pour retirer l&apos;assignation.</p>
                          </div>
                        </div>
                      </>
                    )}

                    {mode === "create" && (
                      <div>
                        <label className="mb-2 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                          Date de publication <span className="font-normal text-muted-foreground/60">(optionnel)</span>
                        </label>
                        <Input
                          type="date"
                          value={form.publishDate}
                          onChange={(e) => setForm((p) => ({ ...p, publishDate: e.target.value }))}
                          className="rounded-xl"
                        />
                        <div className={`mt-2 flex items-start gap-2 rounded-xl p-3 ${form.publishDate ? "bg-violet-500/10 border border-violet-500/20" : "bg-muted/30 border border-border/50"}`}>
                          <CalendarIcon className={`h-4 w-4 mt-0.5 flex-shrink-0 ${form.publishDate ? "text-violet-500" : "text-muted-foreground/40"}`} />
                          <p className="text-xs text-muted-foreground">
                            {form.publishDate
                              ? <>Publication planifiée le <span className="font-semibold text-violet-600">{new Date(form.publishDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</span> — statut &quot;Planifiée&quot;</>
                              : "Si aucune date n'est définie, l'idée sera publiée immédiatement avec le statut \"Nouvelle\""}
                          </p>
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="mb-2 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Pays cibles <span className="font-normal text-muted-foreground/60">({form.countries.length} sélectionné{form.countries.length > 1 ? "s" : ""})</span>
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { code: "fr", label: "Français", country: "fr" },
                          { code: "en", label: "English", country: "gb" },
                          { code: "de", label: "Deutsch", country: "de" },
                          { code: "es", label: "Español", country: "es" },
                          { code: "it", label: "Italiano", country: "it" },
                          { code: "pt", label: "Português", country: "pt" },
                          { code: "nl", label: "Nederlands", country: "nl" },
                          { code: "pl", label: "Polski", country: "pl" },
                          ...(showAllCountries ? [
                            { code: "ro", label: "Română", country: "ro" },
                            { code: "sv", label: "Svenska", country: "se" },
                            { code: "da", label: "Dansk", country: "dk" },
                            { code: "fi", label: "Suomi", country: "fi" },
                            { code: "el", label: "Ελληνικά", country: "gr" },
                            { code: "cs", label: "Čeština", country: "cz" },
                            { code: "hu", label: "Magyar", country: "hu" },
                            { code: "bg", label: "Български", country: "bg" },
                            { code: "hr", label: "Hrvatski", country: "hr" },
                            { code: "sk", label: "Slovenčina", country: "sk" },
                            { code: "sl", label: "Slovenščina", country: "si" },
                            { code: "et", label: "Eesti", country: "ee" },
                            { code: "lv", label: "Latviešu", country: "lv" },
                            { code: "lt", label: "Lietuvių", country: "lt" },
                            { code: "ga", label: "Gaeilge", country: "ie" },
                            { code: "mt", label: "Malti", country: "mt" },
                          ] : []),
                        ].map((lang) => {
                          const isSelected = form.countries.includes(lang.code);
                          return (
                            <button
                              key={lang.code}
                              type="button"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  countries: isSelected
                                    ? p.countries.filter((c) => c !== lang.code)
                                    : [...p.countries, lang.code],
                                }))
                              }
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition-all hover:scale-105 ${
                                isSelected
                                  ? "border-primary bg-primary/10 text-primary shadow-sm"
                                  : "border-border/60 text-muted-foreground hover:border-primary/40"
                              }`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={`https://flagcdn.com/16x12/${lang.country}.png`} alt={lang.label} className="h-3 w-4 rounded-[2px] object-cover" />
                              <span className="uppercase text-[10px]">{lang.code}</span>
                              <span className="hidden sm:inline">{lang.label}</span>
                              {isSelected && <CheckIcon className="h-3 w-3" />}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setShowAllCountries((s) => !s)}
                          className="inline-flex items-center gap-1 rounded-full border border-dashed border-border/50 px-2.5 py-1.5 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:border-border transition-all"
                        >
                          {showAllCountries ? "Moins" : `+17 pays`}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 5: Confirmation */}
                {step === 5 && (
                  <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                    <div className="rounded-2xl border border-border/50 bg-muted/20 p-4">
                      <div className="mb-3 flex items-center gap-2 flex-wrap">
                        {form.categories.map((slug) => {
                          const live = apiCategoryBySlug.get(slug);
                          const knownCfg = (categoryConfig as Record<string, { bg: string; color: string; label: string } | undefined>)[slug];
                          const label = live?.name ?? knownCfg?.label ?? slug;
                          const cls = knownCfg ? `${knownCfg.bg} ${knownCfg.color}` : "bg-primary/10 text-primary";
                          return (
                            <span key={slug} className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${cls}`}>
                              {label}
                            </span>
                          );
                        })}
                      </div>
                      <h3 className="font-semibold leading-snug">{form.title || "Sans titre"}</h3>
                      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{form.summary}</p>
                      {form.media && (
                        <div className="mt-3">
                          {form.media.type === "image" ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={form.media.proxiedUrl} alt={form.media.name} className="h-20 rounded-lg object-cover border" />
                          ) : (
                            <video src={form.media.proxiedUrl} className="h-20 rounded-lg object-cover border bg-black" muted />
                          )}
                        </div>
                      )}
                      <div className="mt-3 flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${targetConfig[form.target].bg} ${targetConfig[form.target].color}`}>
                          {form.target === "b2b" ? "🏢" : form.target === "b2c" ? "👤" : "🌐"} {targetConfig[form.target].label}
                        </span>
                        {mode === "edit" && (
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${statusConfig[form.status].bg} ${statusConfig[form.status].color}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${statusConfig[form.status].dot}`} />
                            {statusConfig[form.status].label}
                          </span>
                        )}
                        {mode === "create" && form.publishDate && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 text-violet-600 px-2 py-0.5 text-[10px] font-medium">
                            <CalendarIcon className="h-2.5 w-2.5" /> {new Date(form.publishDate).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                        )}
                      </div>
                      {form.tags && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {form.tags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                            <span key={t} className="rounded-full border border-border/60 bg-background px-2 py-0.5 text-[10px]">{t}</span>
                          ))}
                        </div>
                      )}
                      {form.countries.length > 0 && (
                        <div className="mt-2 flex items-center gap-1">
                          <span className="text-[10px] text-muted-foreground mr-1">🌍</span>
                          {form.countries.slice(0, 6).map((c) => {
                            const countryMap: Record<string, string> = { fr: "fr", en: "gb", de: "de", es: "es", it: "it", pt: "pt", nl: "nl", pl: "pl", ro: "ro", sv: "se", da: "dk", fi: "fi", el: "gr", cs: "cz", hu: "hu", bg: "bg", hr: "hr", sk: "sk", sl: "si", et: "ee", lv: "lv", lt: "lt", ga: "ie", mt: "mt" };
                            return (
                              <span key={c} className="inline-flex items-center rounded-full border border-border/40 bg-background px-1.5 py-0.5">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={`https://flagcdn.com/16x12/${countryMap[c] || c}.png`} alt={c} className="h-2.5 w-3.5 rounded-[1px] object-cover" />
                              </span>
                            );
                          })}
                          {form.countries.length > 6 && <span className="text-[9px] text-muted-foreground">+{form.countries.length - 6}</span>}
                        </div>
                      )}
                    </div>
                    <div className="flex items-start gap-2 rounded-xl border border-green-200/60 bg-green-50/60 p-3 dark:border-green-900/30 dark:bg-green-950/20">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                      <p className="text-xs text-muted-foreground">
                        {mode === "edit"
                          ? "Les modifications seront appliquées immédiatement."
                          : "Votre idée sera examinée par l'équipe produit et soumise au vote de la communauté."}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between border-t border-border/40 px-6 py-4">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => (step > 1 ? setStep((s) => s - 1) : onOpenChange(false))}
                    disabled={saving}
                    className="rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                  >
                    {step === 1 ? "Annuler" : "Retour"}
                  </button>
                  {mode === "create" && (
                    <button
                      className="flex items-center gap-1 rounded-full px-3 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
                      onClick={() => toast.success("Brouillon sauvegardé")}
                    >
                      <SaveIcon className="h-3 w-3" /> Brouillon
                    </button>
                  )}
                </div>
                <Button
                  onClick={() => {
                    if (step < 5) setStep((s) => s + 1);
                    else handleSubmit();
                  }}
                  disabled={!canNext || saving}
                  className="rounded-full px-6"
                >
                  {saving ? (
                    <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />{mode === "edit" ? "Enregistrement…" : "Publication…"}</>
                  ) : step < 5 ? (
                    <>Suivant <ChevronRightIcon className="ml-1 h-3.5 w-3.5" /></>
                  ) : mode === "edit" ? (
                    <><SaveIcon className="mr-1.5 h-3.5 w-3.5" />Enregistrer</>
                  ) : (
                    <><SparklesIcon className="mr-1.5 h-3.5 w-3.5" />Soumettre l&apos;idée</>
                  )}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </AnimatePresence>
  );
}

export function CreateIdeaDialog({ open, onOpenChange, onCreated }: CreateIdeaDialogProps) {
  return (
    <IdeaWizardDialog
      open={open}
      onOpenChange={onOpenChange}
      onSaved={onCreated}
    />
  );
}

export function EditIdeaDialog({ open, onOpenChange, existing, onUpdated }: EditIdeaDialogProps) {
  return (
    <IdeaWizardDialog
      open={open}
      onOpenChange={onOpenChange}
      existing={existing}
      onSaved={onUpdated}
    />
  );
}
