import React from "react";
import { useTranslation } from "react-i18next";
import { Image as ImageIcon } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import ImageItem from "./image-item";

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  /** Prompt translated to the current UI language (mock) */
  translatedPrompt?: string;
  style: string;
  ratios: string[];
  seed?: string;
  createdAt: Date;
}

interface ImageGalleryProps {
  images: GeneratedImage[];
  isGenerating: boolean;
  onDeleteImage: (id: string) => void;
  onEditPrompt: (image: GeneratedImage) => void;
}

export const ImageGallery: React.FC<ImageGalleryProps> = ({
  images,
  isGenerating,
  onDeleteImage,
  onEditPrompt
}) => {
  const { t } = useTranslation();

  if (images.length === 0 && !isGenerating) {
    return (
      <div className="flex items-center justify-center lg:h-full">
        <div className="space-y-4 text-center">
          <div className="bg-muted mx-auto flex h-16 w-16 items-center justify-center rounded-lg">
            <ImageIcon className="text-muted-foreground h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-muted-foreground text-lg font-medium">{t("aig.no_images")}</h3>
            <p className="text-muted-foreground mx-auto max-w-sm text-sm">
              {t("aig.no_images_hint")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full min-h-0 *:h-full">
      <div className="space-y-4">
        <div className="space-y-4">
          {isGenerating && (
            <div className="border-muted-foreground/25 space-y-4 rounded-lg border-2 border-dashed p-8 text-center">
              <div className="mx-auto h-12 w-12">
                <div className="from-primary/20 to-primary-glow/20 flex h-full w-full animate-pulse items-center justify-center rounded-lg bg-gradient-to-br">
                  <div className="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-muted-foreground text-sm font-medium">
                  {t("aig.generating_progress")}
                </p>
                <p className="text-muted-foreground text-xs">{t("aig.generating_wait")}</p>
              </div>
            </div>
          )}

          {images.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {images.map((image, key) => (
                <ImageItem key={key} image={image} onDeleteImage={onDeleteImage} onEditPrompt={onEditPrompt} />
              ))}
            </div>
          )}
        </div>
      </div>
    </ScrollArea>
  );
};
