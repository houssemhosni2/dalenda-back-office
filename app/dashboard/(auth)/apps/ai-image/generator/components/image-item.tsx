"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, Eye, Trash2, PenLine, Languages, Loader2, Clock } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { GeneratedImage } from "./image-gallery";

interface ImageItemProps {
  image: GeneratedImage;
  onDeleteImage: (id: string) => void;
  onEditPrompt: (image: GeneratedImage) => void;
}

const RATIO_CSS: Record<string, string> = {
  "1:1":  "aspect-square",
  "16:9": "aspect-video",
  "9:16": "aspect-[9/16]",
  "4:3":  "aspect-[4/3]",
  "3:2":  "aspect-[3/2]",
};

export default function ImageItem({ image, onDeleteImage, onEditPrompt }: ImageItemProps) {
  const { t } = useTranslation();
  const [showOriginal, setShowOriginal] = useState(false);

  const handleDownload = (ratio: string) => {
    const link = document.createElement("a");
    link.href = image.url;
    link.download = `${image.id}-${ratio.replace(":", "x")}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(t("aig.downloaded_success"));
  };

  const hasTranslation = !!image.translatedPrompt && image.translatedPrompt !== image.prompt;
  const isTranslating = !image.translatedPrompt;
  const displayedPrompt = showOriginal || !hasTranslation ? image.prompt : image.translatedPrompt;

  return (
    <div className="bg-card rounded-lg border overflow-hidden">
      {/* Variants */}
      <div className={`grid gap-1 p-2 ${image.ratios.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
        {image.ratios.map((ratio) => (
          <div key={ratio} className={`group relative overflow-hidden rounded-md w-full ${RATIO_CSS[ratio] ?? "aspect-square"}`}>
            <img
              src={image.url}
              alt={`${image.prompt} — ${ratio}`}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/20" />
            {/* Ratio badge */}
            <Badge className="absolute bottom-1.5 left-1.5 text-[10px] px-1.5 py-0 bg-black/60 text-white border-0 hover:bg-black/60">
              {ratio}
            </Badge>
            {/* Actions */}
            <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <Button size="icon" variant="secondary"
                className="bg-background/90 hover:bg-background h-7 w-7"
                onClick={() => window.open(image.url, "_blank")}>
                <Eye className="h-3.5 w-3.5" />
              </Button>
              <Button size="icon" variant="secondary"
                className="bg-background/90 hover:bg-background h-7 w-7"
                onClick={() => handleDownload(ratio)}>
                <Download className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="px-3 py-2 border-t space-y-1.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge variant="outline" className="text-xs shrink-0">{image.style}</Badge>
          {image.ratios.map((r) => (
            <Badge key={r} variant="secondary" className="text-xs shrink-0">{r}</Badge>
          ))}
          {isTranslating ? (
            <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              {t("aig.ai_translating")}
            </span>
          ) : hasTranslation ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setShowOriginal((v) => !v)}
                  className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-medium transition-colors ${
                    showOriginal
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Languages className="h-3 w-3" />
                  {showOriginal ? t("aig.original") : t("aig.translated")}
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">
                {showOriginal ? t("aig.view_translation") : t("aig.view_original")}
              </TooltipContent>
            </Tooltip>
          ) : null}
          <div className="flex items-center gap-0.5 ml-auto shrink-0">
            <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-primary"
              title={t("aig.edit_prompt")}
              onClick={() => onEditPrompt(image)}>
              <PenLine className="h-3.5 w-3.5" />
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive"
              onClick={() => onDeleteImage(image.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="text-muted-foreground line-clamp-2 text-xs block cursor-default">{displayedPrompt}</span>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-xs whitespace-normal">
            <p className="text-xs">{displayedPrompt}</p>
          </TooltipContent>
        </Tooltip>
        <span className="text-muted-foreground/60 flex items-center gap-1 text-[10px]">
          <Clock className="h-3 w-3" />
          {image.createdAt.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
