"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  XIcon,
  PlayCircleIcon,
  FileTextIcon,
  StarIcon,
  SparklesIcon,
  Loader2Icon,
  TrashIcon,
  PlusIcon,
  GripVerticalIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  CheckIcon,
  ClockIcon,
  EyeIcon,
  Wand2Icon,
  LinkIcon,
  AlertCircleIcon,
  ImageIcon,
  YoutubeIcon,
  UploadCloudIcon,
  FileVideoIcon,
  FileImageIcon,
  Building2Icon,
  Users2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  TUTORIAL_CATEGORIES,
  type Tutorial,
  type TutorialAudience,
  type TutorialCategoryId,
} from "./tutorials-data";
import { slugify } from "./tutorials-store";
import { adminTutorialsService, toProxiedMediaUrl } from "@/lib/services/admin-tutorials-service";

// ─── Tone palette (must match admin-tutorials-page) ───────────────────────────
type Tone = "blue" | "violet" | "rose" | "amber" | "emerald" | "cyan" | "purple" | "pink" | "slate" | "yellow";

const TONE_BG: Record<Tone, string> = {
  blue: "bg-blue-500/10",
  violet: "bg-violet-500/10",
  rose: "bg-rose-500/10",
  amber: "bg-amber-500/10",
  emerald: "bg-emerald-500/10",
  cyan: "bg-cyan-500/10",
  purple: "bg-purple-500/10",
  pink: "bg-pink-500/10",
  slate: "bg-slate-500/10",
  yellow: "bg-yellow-500/10",
};

const TONE_TEXT: Record<Tone, string> = {
  blue: "text-blue-500",
  violet: "text-violet-500",
  rose: "text-rose-500",
  amber: "text-amber-500",
  emerald: "text-emerald-500",
  cyan: "text-cyan-500",
  purple: "text-purple-500",
  pink: "text-pink-500",
  slate: "text-slate-500",
  yellow: "text-yellow-500",
};

const TONE_GRADIENT: Record<Tone, string> = {
  blue: "from-blue-500 to-cyan-500",
  violet: "from-violet-500 to-purple-600",
  rose: "from-rose-500 to-pink-500",
  amber: "from-amber-500 to-orange-500",
  emerald: "from-emerald-500 to-teal-500",
  cyan: "from-cyan-500 to-blue-500",
  purple: "from-purple-500 to-fuchsia-500",
  pink: "from-pink-500 to-rose-500",
  slate: "from-slate-500 to-slate-600",
  yellow: "from-yellow-500 to-amber-500",
};

const TONE_BORDER_SOFT: Record<Tone, string> = {
  blue: "border-blue-200 dark:border-blue-500/30",
  violet: "border-violet-200 dark:border-violet-500/30",
  rose: "border-rose-200 dark:border-rose-500/30",
  amber: "border-amber-200 dark:border-amber-500/30",
  emerald: "border-emerald-200 dark:border-emerald-500/30",
  cyan: "border-cyan-200 dark:border-cyan-500/30",
  purple: "border-purple-200 dark:border-purple-500/30",
  pink: "border-pink-200 dark:border-pink-500/30",
  slate: "border-slate-200 dark:border-slate-500/30",
  yellow: "border-yellow-200 dark:border-yellow-500/30",
};

const LEVELS: { id: Tutorial["level"]; label: string; dots: number }[] = [
  { id: "debutant", label: "Débutant", dots: 1 },
  { id: "intermediaire", label: "Intermédiaire", dots: 2 },
  { id: "avance", label: "Avancé", dots: 3 },
];

const DURATION_PRESETS = ["3 min", "5 min", "7 min", "10 min", "15 min"];

// Map a category id → tone (same as page-side helper).
function getCategoryTone(id: TutorialCategoryId): Tone {
  return TUTORIAL_CATEGORIES.find(c => c.id === id)?.tone ?? "slate";
}

function getCategoryLabel(id: TutorialCategoryId): string {
  return TUTORIAL_CATEGORIES.find(c => c.id === id)?.label ?? id;
}

/**
 * Detect a known video host and return an iframe-embeddable URL — or the
 * URL itself if it's a direct media file. `null` means the URL isn't
 * playable in-browser (encourage the admin to paste a real source).
 */
export function videoEmbedUrl(rawUrl: string): { kind: "youtube" | "vimeo" | "file" | "upload"; embed: string } | null {
  const url = rawUrl.trim();
  if (!url) return null;
  // Locally-uploaded file (base64 data URL) — kept for backwards-compat with
  // tutorials still cached from the localStorage era.
  if (/^data:video\//i.test(url)) return { kind: "upload", embed: url };
  // Backend GridFS-served video via our proxy. Has no file extension, so it
  // wouldn't match the generic .mp4/.webm regex below.
  if (/^\/api\/tutorials\/media\//.test(url)) return { kind: "file", embed: url };
  // YouTube — short, watch, or embed forms
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|v\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { kind: "youtube", embed: `https://www.youtube.com/embed/${yt[1]}?rel=0&modestbranding=1` };
  // Vimeo
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { kind: "vimeo", embed: `https://player.vimeo.com/video/${vm[1]}` };
  // Direct media file
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)) return { kind: "file", embed: url };
  return null;
}

/** Human-readable size: 1234567 → "1.2 Mo". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

/** Get the rough size of a base64 data URL in bytes. */
export function dataUrlSize(dataUrl: string): number {
  // base64 has 4 chars per 3 bytes — minus padding
  const head = dataUrl.indexOf(",");
  if (head < 0) return 0;
  const b64 = dataUrl.slice(head + 1);
  const padding = (b64.match(/=+$/)?.[0]?.length ?? 0);
  return Math.floor((b64.length * 3) / 4) - padding;
}

/** Extract MIME type from a data URL ("data:video/mp4;base64,..." → "video/mp4"). */
function dataUrlMime(dataUrl: string): string | null {
  const m = dataUrl.match(/^data:([^;,]+)/);
  return m?.[1] ?? null;
}

/**
 * Soft limits enforced client-side before hitting the backend upload endpoint.
 * Large files are slow over the proxy and the backend likely has its own
 * hard limit anyway — warn early so the admin can pick a different source
 * (e.g. a YouTube/Vimeo link for big videos).
 */
export const VIDEO_UPLOAD_SOFT_LIMIT_BYTES = 50 * 1024 * 1024;
export const IMAGE_UPLOAD_SOFT_LIMIT_BYTES = 5 * 1024 * 1024;

// ─── Live preview card (mirrors the public TutorialCard layout) ──────────────

function PreviewCard({ tutorial }: { tutorial: Tutorial }) {
  const tone = getCategoryTone(tutorial.category);
  const TypeIcon = tutorial.type === "video" ? PlayCircleIcon : FileTextIcon;

  return (
    <div className="relative overflow-hidden rounded-xl border bg-background shadow-sm">
      {tutorial.isFeatured && (
        <div className={cn("absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r", TONE_GRADIENT[tone])} />
      )}
      {/* Top visual */}
      <div className={cn("relative flex h-24 items-center justify-center bg-gradient-to-br", TONE_GRADIENT[tone])}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(255,255,255,0.25),transparent_55%)]" />
        <TypeIcon className="relative h-10 w-10 text-white drop-shadow-md" />

        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-foreground shadow-sm">
          <TypeIcon className="h-2.5 w-2.5" />
          {tutorial.type === "video" ? "Vidéo" : "Article"}
        </span>

        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/30 px-1.5 py-0.5 text-[9px] font-medium text-white backdrop-blur-sm">
          <ClockIcon className="h-2.5 w-2.5" />
          {tutorial.duration}
        </span>

        {tutorial.isNew && (
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-600 shadow-sm">
            <SparklesIcon className="h-2.5 w-2.5" />
            Nouveau
          </span>
        )}

        {tutorial.isFeatured && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-900 shadow-sm">
            <StarIcon className="h-2.5 w-2.5 fill-current" />
            À la une
          </span>
        )}
      </div>

      <div className="space-y-2.5 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
              TONE_BG[tone],
              TONE_TEXT[tone],
              "border-border/60",
            )}
          >
            {getCategoryLabel(tutorial.category)}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
            <span className="inline-flex gap-0.5">
              {[1, 2, 3].map(i => (
                <span
                  key={i}
                  className={cn(
                    "h-1 w-1 rounded-full",
                    i <= LEVELS.find(l => l.id === tutorial.level)!.dots
                      ? "bg-foreground/70"
                      : "bg-muted-foreground/25",
                  )}
                />
              ))}
            </span>
            <span>{LEVELS.find(l => l.id === tutorial.level)!.label}</span>
          </span>
        </div>

        <div>
          <h3 className="font-semibold tracking-tight text-sm line-clamp-1">{tutorial.title}</h3>
          <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">{tutorial.description}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Step editor (one input per step + reorder/remove) ───────────────────────

function StepEditor({
  steps,
  onChange,
}: {
  steps: string[];
  onChange: (next: string[]) => void;
}) {
  const update = (i: number, value: string) => {
    onChange(steps.map((s, idx) => (idx === i ? value : s)));
  };
  const remove = (i: number) => {
    onChange(steps.filter((_, idx) => idx !== i));
  };
  const add = () => {
    onChange([...steps, ""]);
  };
  const move = (i: number, dir: -1 | 1) => {
    const next = [...steps];
    const target = i + dir;
    if (target < 0 || target >= next.length) return;
    [next[i], next[target]] = [next[target], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      {steps.length === 0 && (
        <div className="rounded-lg border border-dashed border-muted-foreground/30 bg-muted/20 p-4 text-center">
          <p className="text-xs text-muted-foreground">Aucune étape pour le moment</p>
        </div>
      )}

      {steps.map((step, i) => (
        <div
          key={i}
          className="group/step flex items-start gap-2 rounded-lg border border-border bg-background p-2 transition-colors hover:bg-muted/30"
        >
          <span className="mt-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-[10px] font-bold text-white shrink-0">
            {i + 1}
          </span>
          <Textarea
            value={step}
            onChange={e => update(i, e.target.value)}
            placeholder={`Étape ${i + 1} — sois concis et actionable`}
            rows={1}
            className="flex-1 min-h-[36px] resize-none border-0 bg-transparent p-1 focus-visible:ring-0 text-xs"
          />
          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover/step:opacity-100">
            <button
              type="button"
              onClick={() => move(i, -1)}
              disabled={i === 0}
              className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
              title="Monter"
            >
              <ArrowUpIcon className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => move(i, 1)}
              disabled={i === steps.length - 1}
              className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
              title="Descendre"
            >
              <ArrowDownIcon className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => remove(i)}
              className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-rose-500/10 hover:text-rose-600"
              title="Supprimer"
            >
              <TrashIcon className="h-3 w-3" />
            </button>
          </div>
          <GripVerticalIcon className="mt-1 h-4 w-4 text-muted-foreground/30 group-hover/step:text-muted-foreground/60 hidden sm:block" />
        </div>
      ))}

      <button
        type="button"
        onClick={add}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-muted-foreground/30 bg-muted/10 px-3 py-2 text-xs font-medium text-muted-foreground transition-all hover:border-violet-500/40 hover:bg-violet-500/5 hover:text-violet-600"
      >
        <PlusIcon className="h-3.5 w-3.5" />
        Ajouter une étape
      </button>
    </div>
  );
}

// ─── Visual category picker (tone-colored pill grid) ─────────────────────────

function CategoryPicker({
  value,
  onChange,
}: {
  value: TutorialCategoryId;
  onChange: (id: TutorialCategoryId) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
      {TUTORIAL_CATEGORIES.map(c => {
        const active = c.id === value;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onChange(c.id)}
            className={cn(
              "group/cat relative inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-all",
              active
                ? cn("border-transparent text-white shadow-sm bg-gradient-to-br", TONE_GRADIENT[c.tone])
                : cn(
                    "bg-background hover:bg-muted/30 hover:shadow-sm",
                    TONE_BORDER_SOFT[c.tone],
                    TONE_TEXT[c.tone],
                  ),
            )}
          >
            <c.icon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{c.label}</span>
            {active && <CheckIcon className="ml-auto h-3.5 w-3.5 shrink-0" />}
          </button>
        );
      })}
    </div>
  );
}

// ─── Section header ──────────────────────────────────────────────────────────

function SectionHeader({
  number,
  title,
  hint,
}: {
  number: number;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-[10px] font-bold text-white">
        {number}
      </span>
      <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
      {hint && <span className="text-[10px] text-muted-foreground">— {hint}</span>}
    </div>
  );
}

// ─── Local file upload button ────────────────────────────────────────────────

function FileUploadButton({
  accept,
  softLimitBytes,
  uploader,
  onUpload,
  label,
  size = "default",
}: {
  accept: string;
  softLimitBytes: number;
  /** Uploads the file to the backend and returns the URL to persist. */
  uploader: (file: File) => Promise<string>;
  /** Called once the upload succeeds; receives the final URL + the original File. */
  onUpload: (url: string, file: File) => void;
  label: string;
  size?: "default" | "sm";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File) => {
    if (file.size > softLimitBytes) {
      const allowed = formatFileSize(softLimitBytes);
      const got = formatFileSize(file.size);
      toast.error("Fichier trop lourd", {
        description: `${got} — la limite est ~${allowed}. Utilise une URL externe (YouTube/Vimeo) pour les fichiers plus grands.`,
      });
      return;
    }
    setBusy(true);
    try {
      const url = await uploader(file);
      onUpload(url, file);
      toast.success("Fichier importé", { description: `${file.name} · ${formatFileSize(file.size)}` });
    } catch (err) {
      toast.error("Échec de l'import", {
        description: err instanceof Error ? err.message : "Upload backend impossible",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) await handleFile(f);
          // Reset so re-uploading the same file fires onChange again.
          e.target.value = "";
        }}
      />
      <Button
        type="button"
        variant="outline"
        size={size}
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="gap-1.5 shrink-0"
      >
        {busy ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <UploadCloudIcon className="h-3.5 w-3.5" />}
        {label}
      </Button>
    </>
  );
}

// ─── Uploaded file card (shown when value is a data: URL) ────────────────────

function UploadedFileCard({
  url,
  fileName,
  fileSize,
  fileMime,
  icon,
  tone,
  onClear,
}: {
  /** Either a backend media path (post-upload) or a legacy data: URL. */
  url: string;
  fileName?: string;
  /** Provided for backend uploads (we know the File); falls back to data-URL math otherwise. */
  fileSize?: number;
  fileMime?: string;
  icon: React.ElementType;
  tone: Tone;
  onClear: () => void;
}) {
  const Icon = icon;
  // Backend URLs don't carry size/mime — caller supplies them. Data URLs
  // (legacy) still self-describe.
  const isDataUrl = url.startsWith("data:");
  const sizeBytes = fileSize ?? (isDataUrl ? dataUrlSize(url) : 0);
  const mime = fileMime ?? (isDataUrl ? dataUrlMime(url) : null);

  return (
    <div className={cn("flex items-center gap-3 rounded-lg border p-3 bg-background", TONE_BORDER_SOFT[tone])}>
      <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg shrink-0 bg-gradient-to-br text-white shadow-sm", TONE_GRADIENT[tone])}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold truncate">{fileName ?? "Fichier importé"}</p>
        <p className="text-[10px] text-muted-foreground">
          {mime ?? "media"}{sizeBytes ? ` · ${formatFileSize(sizeBytes)}` : ""}
        </p>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 transition-colors"
        title="Retirer ce fichier"
        aria-label="Retirer ce fichier"
      >
        <XIcon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

// ─── Video embed (used in form preview + drawer) ─────────────────────────────

export function VideoEmbed({ url, cover }: { url: string; cover?: string }) {
  const detected = videoEmbedUrl(url);
  if (!detected) {
    return (
      <div className="flex aspect-video items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-center">
        <div>
          <AlertCircleIcon className="mx-auto h-5 w-5 text-amber-500" />
          <p className="mt-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">URL non reconnue</p>
          <p className="text-[10px] text-amber-600/80">YouTube, Vimeo ou .mp4/.webm uniquement</p>
        </div>
      </div>
    );
  }
  if (detected.kind === "file") {
    return (
      <video
        src={detected.embed}
        controls
        poster={cover}
        className="aspect-video w-full rounded-lg border bg-black"
      />
    );
  }
  return (
    <div className="aspect-video overflow-hidden rounded-lg border bg-black">
      <iframe
        src={detected.embed}
        title="Aperçu vidéo"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="h-full w-full"
      />
    </div>
  );
}

// ─── Video fields (URL + cover) ──────────────────────────────────────────────

function VideoFields({
  videoUrl,
  onVideoUrlChange,
  videoFileName,
  onVideoFileNameChange,
  coverImage,
  onCoverImageChange,
  coverFileName,
  onCoverFileNameChange,
  onMediaUploaded,
  tone,
}: {
  videoUrl: string;
  onVideoUrlChange: (v: string) => void;
  videoFileName: string | undefined;
  onVideoFileNameChange: (v: string | undefined) => void;
  coverImage: string;
  onCoverImageChange: (v: string) => void;
  coverFileName: string | undefined;
  onCoverFileNameChange: (v: string | undefined) => void;
  /** Called when a file lands on GridFS — parent records the URL for orphan cleanup. */
  onMediaUploaded?: (url: string) => void;
  tone: Tone;
}) {
  const detected = videoEmbedUrl(videoUrl);
  // Show the upload card for: legacy data URLs, OR a freshly-uploaded backend
  // file (we know it's an upload because we just set the filename for it).
  const isUploaded = detected?.kind === "upload" || (!!videoFileName && !!videoUrl);
  const detectedLabel =
    detected?.kind === "youtube" ? "YouTube détecté"
    : detected?.kind === "vimeo" ? "Vimeo détecté"
    : detected?.kind === "file" ? "Fichier vidéo détecté"
    : detected?.kind === "upload" ? "Vidéo importée localement"
    : null;

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="tut-video-url">Vidéo *</Label>

        {isUploaded ? (
          // Show the upload card right after a fresh upload (filename is set) or
          // for legacy data: URLs cached from before the backend integration.
          <UploadedFileCard
            url={videoUrl}
            fileName={videoFileName}
            icon={FileVideoIcon}
            tone={tone}
            onClear={() => { onVideoUrlChange(""); onVideoFileNameChange(undefined); }}
          />
        ) : (
          <div className="flex gap-2">
            <div className="relative flex-1">
              <YoutubeIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                id="tut-video-url"
                value={videoUrl}
                onChange={e => onVideoUrlChange(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=… ou https://vimeo.com/…"
                className="pl-8"
              />
            </div>
            <FileUploadButton
              accept="video/mp4,video/webm,video/ogg,video/quicktime"
              softLimitBytes={VIDEO_UPLOAD_SOFT_LIMIT_BYTES}
              label="Uploader"
              uploader={async (file) => {
                const res = await adminTutorialsService.uploadVideo(file);
                return toProxiedMediaUrl(res.url);
              }}
              onUpload={(url, file) => {
                onVideoUrlChange(url);
                onVideoFileNameChange(file.name);
                onMediaUploaded?.(url);
              }}
            />
          </div>
        )}

        {/* Detection chip */}
        {videoUrl.trim() && (
          detected ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
              <CheckIcon className="h-2.5 w-2.5" />
              {detectedLabel}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600">
              <AlertCircleIcon className="h-2.5 w-2.5" />
              Hôte non reconnu — vérifie l&apos;URL
            </div>
          )
        )}

        <p className="text-[10px] text-muted-foreground">
          <strong>YouTube</strong>, <strong>Vimeo</strong>, ou upload local (<code className="rounded bg-muted px-1">.mp4</code> / <code className="rounded bg-muted px-1">.webm</code>, max {formatFileSize(VIDEO_UPLOAD_SOFT_LIMIT_BYTES)}).
        </p>
      </div>

      {/* Inline embed preview (also visible in the right pane) */}
      {detected && (
        <div className="space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Aperçu</p>
          <VideoEmbed url={videoUrl} cover={coverImage} />
        </div>
      )}

      <CoverImageField
        value={coverImage}
        onChange={onCoverImageChange}
        fileName={coverFileName}
        onFileNameChange={onCoverFileNameChange}
        onMediaUploaded={onMediaUploaded}
        hint="optionnelle — utilisée comme poster avant lecture"
        tone={tone}
      />
    </div>
  );
}

// ─── Article fields (body + cover) ───────────────────────────────────────────

function ArticleFields({
  articleBody,
  onArticleBodyChange,
  coverImage,
  onCoverImageChange,
  coverFileName,
  onCoverFileNameChange,
  onMediaUploaded,
}: {
  articleBody: string;
  onArticleBodyChange: (v: string) => void;
  coverImage: string;
  onCoverImageChange: (v: string) => void;
  coverFileName: string | undefined;
  onCoverFileNameChange: (v: string | undefined) => void;
  onMediaUploaded?: (url: string) => void;
}) {
  const wordCount = articleBody.trim() ? articleBody.trim().split(/\s+/).length : 0;
  const minutesReading = Math.max(1, Math.ceil(wordCount / 220)); // 220 wpm avg

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="tut-article-body">Corps de l'article *</Label>
          <span className="text-[10px] tabular-nums text-muted-foreground">
            {wordCount} mot{wordCount > 1 ? "s" : ""} · ~{minutesReading} min de lecture
          </span>
        </div>
        <Textarea
          id="tut-article-body"
          value={articleBody}
          onChange={e => onArticleBodyChange(e.target.value)}
          placeholder={"Écris ton article ici. Sauter une ligne crée un nouveau paragraphe.\n\nUtilise les étapes (section 5) pour la structure principale, et ce champ pour les explications détaillées, exemples, captures, etc."}
          rows={8}
          className="font-sans text-xs leading-relaxed"
        />
        <p className="text-[10px] text-muted-foreground">
          Le texte est rendu tel quel avec respect des sauts de ligne. Pas de markdown — privilégie des paragraphes courts.
        </p>
      </div>

      <CoverImageField
        value={coverImage}
        onChange={onCoverImageChange}
        fileName={coverFileName}
        onFileNameChange={onCoverFileNameChange}
        onMediaUploaded={onMediaUploaded}
        hint="optionnelle — affichée en tête de l'article"
        tone="cyan"
      />
    </div>
  );
}

// ─── Cover image field (shared between video + article) ──────────────────────

function CoverImageField({
  value,
  onChange,
  fileName,
  onFileNameChange,
  onMediaUploaded,
  hint,
  tone = "slate",
}: {
  value: string;
  onChange: (v: string) => void;
  fileName: string | undefined;
  onFileNameChange: (v: string | undefined) => void;
  onMediaUploaded?: (url: string) => void;
  hint: string;
  tone?: Tone;
}) {
  const trimmed = value.trim();
  // "Uploaded" view: legacy data: URLs, OR a backend-served cover that the
  // user just uploaded in this session (tracked via the filename state).
  const isLegacyDataUrl = /^data:image\//i.test(trimmed);
  const isFreshUpload = !!fileName && !!trimmed;
  const isUploaded = isLegacyDataUrl || isFreshUpload;
  const isHttpUrl = /^https?:\/\//.test(trimmed);
  const isProxiedBackend = trimmed.startsWith("/api/tutorials/media/");
  const isPreviewable = isUploaded || isHttpUrl || isProxiedBackend;

  return (
    <div className="space-y-1.5">
      <Label htmlFor="tut-cover">Image de couverture</Label>

      {isUploaded ? (
        <UploadedFileCard
          url={value}
          fileName={fileName}
          icon={FileImageIcon}
          tone={tone}
          onClear={() => { onChange(""); onFileNameChange(undefined); }}
        />
      ) : (
        <div className="flex gap-2">
          <div className="relative flex-1">
            <ImageIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              id="tut-cover"
              value={value}
              onChange={e => onChange(e.target.value)}
              placeholder="https://images.unsplash.com/…"
              className="pl-8"
            />
          </div>
          <FileUploadButton
            accept="image/png,image/jpeg,image/webp,image/gif"
            softLimitBytes={IMAGE_UPLOAD_SOFT_LIMIT_BYTES}
            label="Uploader"
            size="default"
            uploader={async (file) => {
              const res = await adminTutorialsService.uploadThumbnail(file);
              return toProxiedMediaUrl(res.url);
            }}
            onUpload={(url, file) => {
              onChange(url);
              onFileNameChange(file.name);
              onMediaUploaded?.(url);
            }}
          />
        </div>
      )}

      <p className="text-[10px] text-muted-foreground">
        {hint} · upload max {formatFileSize(IMAGE_UPLOAD_SOFT_LIMIT_BYTES)}
      </p>

      {isPreviewable && !isUploaded && (
        <div className="mt-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt=""
            className="h-20 w-full rounded-lg border object-cover bg-muted"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
          />
        </div>
      )}
    </div>
  );
}

// ─── Form modal ──────────────────────────────────────────────────────────────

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
  const [steps, setSteps] = useState<string[]>(tutorial?.steps ?? [""]);
  const [category, setCategory] = useState<TutorialCategoryId>(tutorial?.category ?? "dashboard");
  const [type, setType] = useState<Tutorial["type"]>(tutorial?.type ?? "article");
  const [duration, setDuration] = useState(tutorial?.duration ?? "5 min");
  const [level, setLevel] = useState<Tutorial["level"]>(tutorial?.level ?? "debutant");
  // Audience is multi-select — a tutorial can be aimed at B2B, B2C, or both.
  const [audiences, setAudiences] = useState<TutorialAudience[]>(tutorial?.audiences ?? []);
  const toggleAudience = (id: TutorialAudience) => {
    setAudiences(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]);
  };
  const [videoUrl, setVideoUrl] = useState(tutorial?.videoUrl ?? "");
  const [articleBody, setArticleBody] = useState(tutorial?.articleBody ?? "");
  const [coverImage, setCoverImage] = useState(tutorial?.coverImage ?? "");
  // Filenames are session-only — they help identify uploaded files in the UI
  // but aren't persisted (no backend, and the data URL already carries the
  // bytes). On reload of an existing tutorial, the card shows "Fichier importé"
  // as a fallback label.
  const [videoFileName, setVideoFileName] = useState<string | undefined>(undefined);
  const [coverFileName, setCoverFileName] = useState<string | undefined>(undefined);
  const [isFeatured, setIsFeatured] = useState(!!tutorial?.isFeatured);
  const [isNew, setIsNew] = useState(!!tutorial?.isNew);
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<"title" | "description" | "steps" | "audiences" | null>(null);

  // Refs used to scroll the offending field into view on validation failure.
  const titleRef = useRef<HTMLInputElement>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const audiencesRef = useRef<HTMLDivElement>(null);

  // ─── Media cleanup tracking ─────────────────────────────────────────────
  // Every URL the user uploaded during THIS modal session. If they close
  // without saving, every entry here is an orphan and gets deleted from the
  // backend on unmount. If they save, entries that didn't end up in the
  // final tutorial are also deleted (e.g. uploaded then cleared then re-uploaded).
  const sessionUploadsRef = useRef<Set<string>>(new Set());
  // The pre-existing media URLs the modal was opened with. On save, if these
  // have been replaced (URL changed) and they were backend-managed, we delete
  // the old GridFS file so it doesn't linger.
  const originalVideoUrlRef = useRef<string>(tutorial?.videoUrl ?? "");
  const originalCoverImageRef = useRef<string>(tutorial?.coverImage ?? "");
  // Flag set just before onSave() so the unmount cleanup knows to skip the
  // session-uploads wipe (those URLs are now legitimately referenced).
  const didSaveRef = useRef(false);

  // Fire-and-forget DELETE — best-effort. We don't surface failures to the
  // admin because they didn't initiate the delete, the cleanup did.
  const deleteMediaIfBackend = (url: string) => {
    if (!url || !url.startsWith("/api/tutorials/media/")) return;
    const fileId = url.split("/").filter(Boolean).pop();
    if (!fileId) return;
    adminTutorialsService.deleteMedia(fileId).catch(() => { /* ignore */ });
  };

  // Unmount cleanup: if the modal closed without a save, every URL the user
  // uploaded during this session is now orphan — best-effort DELETE each.
  // Pre-existing media (originals) is kept since the tutorial still references it.
  useEffect(() => {
    return () => {
      if (didSaveRef.current) return;
      for (const url of sessionUploadsRef.current) {
        deleteMediaIfBackend(url);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lock body scroll while open + Esc to close + Cmd/Ctrl+Enter to save.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saving, title, description, steps, category, type, duration, level, audiences, videoUrl, articleBody, coverImage, isFeatured, isNew]);

  // Build the live preview tutorial — always defined so the preview never goes
  // blank (placeholder strings fill in when the form is empty).
  const previewTutorial: Tutorial = useMemo(() => {
    const cleanSteps = steps.map(s => s.trim()).filter(Boolean);
    return {
      slug: tutorial?.slug ?? slugify(title) ?? "preview",
      title: title.trim() || "Titre de votre tutoriel",
      description: description.trim() || "Description courte qui apparaîtra sur la carte du tutoriel.",
      steps: cleanSteps.length > 0 ? cleanSteps : ["Première étape de votre tutoriel"],
      category,
      type,
      duration: duration.trim() || "5 min",
      level,
      audiences: audiences.length > 0 ? audiences : undefined,
      videoUrl: videoUrl.trim() || undefined,
      articleBody: articleBody.trim() || undefined,
      coverImage: coverImage.trim() || undefined,
      isFeatured: isFeatured || undefined,
      isNew: isNew || undefined,
    };
  }, [tutorial, title, description, steps, category, type, duration, level, audiences, videoUrl, articleBody, coverImage, isFeatured, isNew]);

  // Field-level helpers
  const titleCharCount = title.length;
  const descriptionCharCount = description.length;
  const stepCount = steps.filter(s => s.trim()).length;
  const previewSlug = isEdit ? tutorial!.slug : slugify(title) || "tutoriel";

  // Auto-suggest duration when step count changes (only if user hasn't set
  // a custom one matching a preset — avoids overwriting their typed value).
  const suggestedDuration = useMemo(() => {
    if (stepCount === 0) return null;
    const m = Math.min(15, Math.max(2, stepCount * 2));
    return `${m} min`;
  }, [stepCount]);

  const tone = getCategoryTone(category);

  function failWith(message: string, field: "title" | "description" | "steps" | "audiences") {
    setError(message);
    setErrorField(field);
    // Scroll the offending field into view + focus it so the user can fix it
    // without hunting around the long form.
    requestAnimationFrame(() => {
      const target =
        field === "title" ? titleRef.current :
        field === "description" ? descRef.current :
        field === "audiences" ? audiencesRef.current :
        stepsRef.current;
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (field === "title") titleRef.current?.focus();
      else if (field === "description") descRef.current?.focus();
    });
  }

  function handleSave() {
    setError(null);
    setErrorField(null);
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const cleanSteps = steps.map(s => s.trim()).filter(Boolean);

    if (!trimmedTitle) return failWith("Le titre est obligatoire", "title");
    if (trimmedTitle.length < 5) return failWith("Le titre doit faire au moins 5 caractères", "title");
    if (!trimmedDescription) return failWith("La description est obligatoire", "description");
    // Audience and steps are no longer validated — the backend doesn't have
    // those fields yet (kept in the form for future use; not sent on save).

    // Slug is cosmetic only — derived from title for the form header chip.
    // The backend uses `id` (UUID) as the real key.
    const slug = isEdit ? tutorial!.slug : (slugify(trimmedTitle) || "tutoriel");

    const finalVideoUrl = type === "video" && videoUrl.trim() ? videoUrl.trim() : undefined;
    const finalArticleBody = type === "article" && articleBody.trim() ? articleBody.trim() : undefined;
    const finalCoverImage = coverImage.trim() || undefined;

    const next: Tutorial = {
      // Preserve the backend uuid on edit so the store knows which record to PUT.
      id: tutorial?.id,
      slug,
      title: trimmedTitle,
      description: trimmedDescription,
      steps: cleanSteps,
      category,
      type,
      duration: duration.trim() || "5 min",
      level,
      audiences,
      // Only persist the field that matches the chosen type — switching from
      // video to article and back shouldn't leave orphan data behind.
      videoUrl: finalVideoUrl,
      articleBody: finalArticleBody,
      coverImage: finalCoverImage,
      isFeatured: isFeatured || undefined,
      isNew: isNew || undefined,
    };

    // ─── Orphan cleanup ────────────────────────────────────────────────────
    // Build the set of media URLs that are no longer in the saved tutorial,
    // then DELETE them from GridFS. We trigger this BEFORE onSave so that
    // even if the parent unmounts the modal synchronously, the requests have
    // already gone out. They're fire-and-forget so they don't block save.
    const keep = new Set<string>();
    if (finalVideoUrl) keep.add(finalVideoUrl);
    if (finalCoverImage) keep.add(finalCoverImage);

    const candidates = new Set<string>();
    // Originals that have been replaced or cleared.
    if (originalVideoUrlRef.current) candidates.add(originalVideoUrlRef.current);
    if (originalCoverImageRef.current) candidates.add(originalCoverImageRef.current);
    // Session uploads that didn't make it into the final form.
    for (const url of sessionUploadsRef.current) candidates.add(url);

    for (const url of candidates) {
      if (!keep.has(url)) deleteMediaIfBackend(url);
    }

    didSaveRef.current = true;
    onSave(next);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 8 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 8 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b bg-background/95 backdrop-blur-sm px-5 py-3">
          <div className="flex items-center gap-3">
            <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg text-white shadow-md bg-gradient-to-br", TONE_GRADIENT[tone])}>
              {type === "video" ? <PlayCircleIcon className="h-4 w-4" /> : <FileTextIcon className="h-4 w-4" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">
                  {isEdit ? "Modifier le tutoriel" : "Nouveau tutoriel"}
                </h2>
                {isEdit && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-mono text-muted-foreground">
                    {tutorial!.slug}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {isEdit ? "Met à jour le contenu et les métadonnées" : "Crée un guide ou une vidéo pour le centre d'apprentissage"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden lg:inline-flex items-center gap-1 rounded-md bg-muted/50 px-2 py-1 text-[10px] font-mono text-muted-foreground">
              <kbd className="rounded bg-background border px-1 py-0.5 text-[9px]">⌘</kbd>
              <kbd className="rounded bg-background border px-1 py-0.5 text-[9px]">↵</kbd>
              <span className="ml-1">pour enregistrer</span>
            </span>
            <button
              onClick={onClose}
              disabled={saving}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-muted transition-colors disabled:opacity-50"
              aria-label="Fermer"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body — split pane */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-[1fr_360px]">
          {/* LEFT: form */}
          <div className="relative overflow-y-auto">
            {/* Sticky validation banner — always visible while there's an error */}
            {error && (
              <div className="sticky top-0 z-20 mx-5 mt-5 flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-600 shadow-sm backdrop-blur-sm">
                <AlertCircleIcon className="h-4 w-4 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="font-medium">{error}</p>
                  <p className="text-[10px] text-rose-600/70">Le champ a été mis en évidence ci-dessous.</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setError(null); setErrorField(null); }}
                  className="text-rose-600/70 hover:text-rose-600"
                  aria-label="Fermer"
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="px-5 py-5 space-y-6">

            {/* Section 1: Identité */}
            <section className="space-y-3">
              <SectionHeader number={1} title="Identité" hint="ce que vos utilisateurs voient en premier" />
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="tut-title">Titre *</Label>
                    <span className={cn(
                      "text-[10px] tabular-nums",
                      titleCharCount > 80 ? "text-rose-500" : "text-muted-foreground",
                    )}>
                      {titleCharCount}/80
                    </span>
                  </div>
                  <Input
                    ref={titleRef}
                    id="tut-title"
                    value={title}
                    onChange={e => { setTitle(e.target.value); if (errorField === "title") { setError(null); setErrorField(null); } }}
                    placeholder="Ex: Maîtriser le Chat IA"
                    autoFocus={!isEdit}
                    maxLength={120}
                    className={cn(errorField === "title" && "border-rose-500 ring-2 ring-rose-500/20 focus-visible:ring-rose-500/30")}
                  />
                  {!isEdit && title && (
                    <p className="text-[10px] text-muted-foreground inline-flex items-center gap-1">
                      <LinkIcon className="h-2.5 w-2.5" />
                      Slug : <code className="rounded bg-muted px-1 py-0.5 font-mono">{previewSlug}</code>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="tut-desc">Description courte *</Label>
                    <span className={cn(
                      "text-[10px] tabular-nums",
                      descriptionCharCount > 160 ? "text-rose-500" : "text-muted-foreground",
                    )}>
                      {descriptionCharCount}/160
                    </span>
                  </div>
                  <Textarea
                    ref={descRef}
                    id="tut-desc"
                    value={description}
                    onChange={e => { setDescription(e.target.value); if (errorField === "description") { setError(null); setErrorField(null); } }}
                    placeholder="Une phrase qui résume ce que l'utilisateur va apprendre. Apparaît sur la carte."
                    rows={2}
                    maxLength={240}
                    className={cn(errorField === "description" && "border-rose-500 ring-2 ring-rose-500/20 focus-visible:ring-rose-500/30")}
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Public cible (multi-sélection B2B / B2C) */}
            <section className="space-y-3">
              <SectionHeader
                number={2}
                title="Public cible *"
                hint="B2B, B2C ou les deux"
              />
              <div
                ref={audiencesRef}
                className={cn(
                  "rounded-xl transition-all",
                  errorField === "audiences" && "ring-2 ring-rose-500/30 ring-offset-2 ring-offset-background",
                )}
              >
                <div className="grid grid-cols-2 gap-2">
                  {([
                    {
                      id: "b2b" as const,
                      label: "B2B",
                      sublabel: "Entreprises / professionnels",
                      icon: Building2Icon,
                      activeClass: "border-blue-500 bg-blue-500/10 text-blue-600",
                    },
                    {
                      id: "b2c" as const,
                      label: "B2C",
                      sublabel: "Particuliers / grand public",
                      icon: Users2Icon,
                      activeClass: "border-rose-500 bg-rose-500/10 text-rose-600",
                    },
                  ]).map((opt) => {
                    const active = audiences.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          toggleAudience(opt.id);
                          if (errorField === "audiences") { setError(null); setErrorField(null); }
                        }}
                        className={cn(
                          "group/aud relative flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all",
                          active
                            ? cn(opt.activeClass, "shadow-sm")
                            : "border-border hover:border-foreground/30",
                        )}
                        aria-pressed={active}
                      >
                        <div className="flex items-center gap-1.5">
                          <opt.icon className={cn("h-4 w-4 transition-transform group-hover/aud:scale-110", active ? "" : "text-muted-foreground")} />
                          <span className="text-sm font-semibold">{opt.label}</span>
                          {active && (
                            <CheckIcon className="ml-auto h-4 w-4 shrink-0" />
                          )}
                        </div>
                        <span className={cn("text-[10px]", active ? "text-current/80" : "text-muted-foreground")}>
                          {opt.sublabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Tu peux sélectionner <strong>B2B</strong>, <strong>B2C</strong> ou les <strong>deux</strong>. Le tutoriel n&apos;apparaîtra que pour les segments cochés.
              </p>
            </section>

            {/* Section 3: Type & niveau */}
            <section className="space-y-3">
              <SectionHeader number={3} title="Type & difficulté" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Format</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setType("video")}
                      className={cn(
                        "flex items-center justify-center gap-2 rounded-lg border p-2.5 text-xs font-medium transition-all",
                        type === "video"
                          ? "border-violet-500 bg-violet-500/10 text-violet-600 shadow-sm"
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
                          ? "border-violet-500 bg-violet-500/10 text-violet-600 shadow-sm"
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
                  <div className="grid grid-cols-3 gap-1.5">
                    {LEVELS.map(l => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setLevel(l.id)}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1 rounded-lg border p-2 text-[11px] font-medium transition-all",
                          level === l.id
                            ? "border-violet-500 bg-violet-500/10 text-violet-600 shadow-sm"
                            : "border-border hover:border-foreground/30",
                        )}
                      >
                        <span className="inline-flex gap-0.5">
                          {[1, 2, 3].map(i => (
                            <span
                              key={i}
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                i <= l.dots
                                  ? level === l.id ? "bg-violet-600" : "bg-foreground/70"
                                  : "bg-muted-foreground/25",
                              )}
                            />
                          ))}
                        </span>
                        <span>{l.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Section 4: Catégorie */}
            <section className="space-y-3">
              <SectionHeader number={4} title="Catégorie" />
              <CategoryPicker value={category} onChange={setCategory} />
            </section>

            {/* Section 5: Durée */}
            <section className="space-y-3">
              <SectionHeader number={5} title="Durée" hint="estimation pour le badge de la carte" />
              <div className="flex flex-wrap items-center gap-2">
                {DURATION_PRESETS.map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDuration(d)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-all",
                      duration === d
                        ? "border-violet-500 bg-violet-500/10 text-violet-600"
                        : "border-border bg-background hover:bg-muted/40",
                    )}
                  >
                    <ClockIcon className="h-3 w-3" />
                    {d}
                  </button>
                ))}
                <Input
                  value={duration}
                  onChange={e => setDuration(e.target.value)}
                  placeholder="ou personnalisée…"
                  className="h-8 w-32 text-xs"
                />
                {suggestedDuration && suggestedDuration !== duration.trim() && (
                  <button
                    type="button"
                    onClick={() => setDuration(suggestedDuration)}
                    className="inline-flex items-center gap-1 text-[10px] text-violet-600 hover:underline"
                    title={`Suggéré d'après ${stepCount} étape${stepCount > 1 ? "s" : ""}`}
                  >
                    <Wand2Icon className="h-3 w-3" />
                    Suggéré : {suggestedDuration}
                  </button>
                )}
              </div>
            </section>

            {/* Section 6: Étapes */}
            <section className="space-y-3">
              <SectionHeader
                number={6}
                title="Étapes"
                hint={`${stepCount} étape${stepCount > 1 ? "s" : ""} — pas encore synchronisé avec le backend (session uniquement)`}
              />
              <div
                ref={stepsRef}
                className={cn(
                  "rounded-xl transition-all",
                  errorField === "steps" && "ring-2 ring-rose-500/30 ring-offset-2 ring-offset-background",
                )}
              >
                <StepEditor
                  steps={steps}
                  onChange={(next) => {
                    setSteps(next);
                    if (errorField === "steps") { setError(null); setErrorField(null); }
                  }}
                />
              </div>
            </section>

            {/* Section 7: Contenu (dynamique selon le type) */}
            <section className="space-y-3">
              <SectionHeader
                number={7}
                title={type === "video" ? "Vidéo" : "Contenu de l'article"}
                hint={type === "video" ? "YouTube, Vimeo ou MP4" : "rendu dans le drawer de détail"}
              />

              {type === "video" ? (
                <VideoFields
                  videoUrl={videoUrl}
                  onVideoUrlChange={setVideoUrl}
                  videoFileName={videoFileName}
                  onVideoFileNameChange={setVideoFileName}
                  coverImage={coverImage}
                  onCoverImageChange={setCoverImage}
                  coverFileName={coverFileName}
                  onCoverFileNameChange={setCoverFileName}
                  onMediaUploaded={(url) => sessionUploadsRef.current.add(url)}
                  tone={tone}
                />
              ) : (
                <ArticleFields
                  articleBody={articleBody}
                  onArticleBodyChange={setArticleBody}
                  coverImage={coverImage}
                  onCoverImageChange={setCoverImage}
                  coverFileName={coverFileName}
                  onCoverFileNameChange={setCoverFileName}
                  onMediaUploaded={(url) => sessionUploadsRef.current.add(url)}
                />
              )}
            </section>

            {/* Section 8: Mise en avant */}
            <section className="space-y-3">
              <SectionHeader number={8} title="Mise en avant" />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-all",
                    isFeatured
                      ? "border-amber-500/50 bg-amber-500/5"
                      : "border-border hover:bg-muted/30",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={e => setIsFeatured(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-input"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold flex items-center gap-1.5">
                      <StarIcon className={cn("h-3.5 w-3.5", isFeatured ? "text-amber-500 fill-current" : "text-muted-foreground")} />
                      À la une
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground leading-snug">
                      Affiché en hero card en haut de la page. Un seul autorisé.
                    </p>
                  </div>
                </label>
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-all",
                    isNew
                      ? "border-emerald-500/50 bg-emerald-500/5"
                      : "border-border hover:bg-muted/30",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isNew}
                    onChange={e => setIsNew(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-input"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold flex items-center gap-1.5">
                      <SparklesIcon className={cn("h-3.5 w-3.5", isNew ? "text-emerald-500" : "text-muted-foreground")} />
                      Marquer comme nouveau
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground leading-snug">
                      Badge &quot;Nouveau&quot; sur la carte — à retirer après quelques semaines.
                    </p>
                  </div>
                </label>
              </div>
            </section>

            </div>
          </div>

          {/* RIGHT: live preview */}
          <div className="hidden lg:block border-l bg-muted/20 overflow-y-auto">
            <div className="sticky top-0 z-10 border-b bg-muted/40 backdrop-blur-sm px-4 py-2.5 flex items-center gap-2">
              <EyeIcon className="h-3.5 w-3.5 text-muted-foreground" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Aperçu en temps réel
              </p>
            </div>

            <div className="p-4 space-y-4">
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Carte
                </p>
                <PreviewCard tutorial={previewTutorial} />
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Étapes ({stepCount})
                </p>
                <ol className="space-y-1.5">
                  {previewTutorial.steps.map((s, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 rounded-md border border-border/50 bg-background p-2 text-[11px] leading-snug"
                    >
                      <span className={cn(
                        "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white bg-gradient-to-br",
                        TONE_GRADIENT[tone],
                      )}>
                        {i + 1}
                      </span>
                      <span className="line-clamp-2">{s}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Type-specific media preview */}
              {previewTutorial.type === "video" && previewTutorial.videoUrl && (
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Vidéo
                  </p>
                  <VideoEmbed url={previewTutorial.videoUrl} cover={previewTutorial.coverImage} />
                </div>
              )}

              {previewTutorial.type === "article" && previewTutorial.articleBody && (
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Contenu
                  </p>
                  <div className="max-h-40 overflow-y-auto rounded-lg border bg-background p-3 text-[11px] leading-relaxed text-foreground/85 whitespace-pre-wrap">
                    {previewTutorial.articleBody}
                  </div>
                </div>
              )}

              {previewTutorial.coverImage && (
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Couverture
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewTutorial.coverImage}
                    alt=""
                    className="w-full h-24 rounded-lg border object-cover bg-muted"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t bg-muted/20 px-5 py-3">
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
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose} disabled={saving} size="sm">
              Annuler
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              size="sm"
              className="gap-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white hover:opacity-90"
            >
              {saving ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <CheckIcon className="h-4 w-4" />}
              {isEdit ? "Enregistrer" : "Créer le tutoriel"}
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
