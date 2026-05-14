"use client";

import { useEffect, useState } from "react";
import { Image as ImageIcon, Loader2, Video as VideoIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  adminIdeasService,
  toProxiedMediaUrl,
  type IdeaDTO,
} from "@/lib/services/admin-ideas-service";

interface IdeaMediaCardProps {
  ideaId: string;
}

/**
 * Self-contained card that fetches a single idea via `GET /ideas/{id}` and
 * displays its primary media (image or video) if present. Returns null when
 * the idea has no media so the parent layout doesn't reserve empty space.
 *
 * Why a dedicated component: the legacy detail view (`idea-detail-admin.tsx`)
 * still reads from the mock `allIdeas` for most of its UI. Wiring just the
 * media block via this card lets us add real-API media display incrementally
 * without rewriting the whole detail view.
 */
export function IdeaMediaCard({ ideaId }: IdeaMediaCardProps) {
  const [idea, setIdea] = useState<IdeaDTO | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    adminIdeasService
      .getIdea(ideaId)
      .then((res) => {
        if (cancelled) return;
        setIdea(res);
        setStatus("success");
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("error");
      });
    return () => { cancelled = true; };
  }, [ideaId]);

  if (status === "loading") {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-6 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
          Chargement du média…
        </CardContent>
      </Card>
    );
  }

  if (status === "error") {
    // Don't show a destructive banner for missing/mock ideas — most likely
    // the user clicked on a mock entry that doesn't exist server-side. Just
    // render nothing so the rest of the detail view stays clean.
    return null;
  }

  if (!idea || !idea.media_url) {
    return null;
  }

  const isVideo = idea.media_type === "video";
  const src = idea.media_url.startsWith("data:")
    ? idea.media_url
    : toProxiedMediaUrl(idea.media_url);

  return (
    <Card>
      <CardContent className="p-3 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {isVideo ? <VideoIcon className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
          Média
        </div>
        {isVideo ? (
          <video
            src={src}
            controls
            className="w-full max-h-[400px] rounded-lg border bg-black"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={idea.title}
            className="w-full max-h-[400px] rounded-lg border object-contain bg-muted/20"
          />
        )}
      </CardContent>
    </Card>
  );
}
