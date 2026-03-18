"use client";

import React from "react";
import { useTranslation } from "react-i18next";
import { Wand2, DownloadCloud } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
} from "@/components/ui/drawer";

import { ImageGeneratorForm, type GenerationParams } from "./image-modificator-form";
import { ImageGallery, GeneratedImage } from "./image-gallery";
import HistorySheet from "./history-sheet";

import { translatePromptAI } from "../../translate-prompt";

export default function ImageModificator() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const [images, setImages] = React.useState<GeneratedImage[]>([
    {
      id: "sample-1",
      url: "https://picsum.photos/512/512?random=1001",
      prompt: "A majestic mountain landscape at sunset",
      translatedPrompt: "Un majestueux montagne paysage à coucher de soleil",
      style: "realistic",
      ratios: ["1:1", "16:9"],
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000)
    },
    {
      id: "sample-2",
      url: "https://picsum.photos/512/512?random=1003",
      prompt: "Cyberpunk cityscape with neon lights",
      translatedPrompt: "Cyberpunk paysage urbain avec néon lumières",
      style: "digital-art",
      ratios: ["1:1"],
      createdAt: new Date(Date.now() - 60 * 60 * 1000)
    },
  ]);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [mobileFormOpen, setMobileFormOpen] = React.useState(false);
  const [editParams, setEditParams] = React.useState<GenerationParams | null>(null);

  const handleGenerate = async (params: GenerationParams) => {
    setIsGenerating(true);

    try {
      // Simulate modification (replace with actual API call)
      await new Promise((resolve) => setTimeout(resolve, 3000));

      const url = params.image
        ? URL.createObjectURL(params.image)
        : `https://picsum.photos/512/512?random=${Date.now()}`;

      const newImage: GeneratedImage = {
        id: `${Date.now()}`,
        url,
        prompt: params.instruction || params.action,
        style: params.action,
        ratios: params.aspectRatios.length > 0 ? params.aspectRatios : ["1:1"],
        createdAt: new Date()
      };

      setImages((prev) => [newImage, ...prev]);
      setMobileFormOpen(false);
      setEditParams(null);
      toast.success(t("aim.modified_success"));

      // Trigger async AI translation in background (translate to current UI language)
      translatePromptAI(newImage.prompt, lang).then((translated) => {
        setImages((prev) =>
          prev.map((img) =>
            img.id === newImage.id ? { ...img, translatedPrompt: translated } : img
          )
        );
      });
    } catch (error) {
      toast.error(t("aim.modification_failed"));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeleteImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
    toast.success(t("aim.deleted_success"));
  };

  const handleEditPrompt = (image: GeneratedImage) => {
    setEditParams({
      image: null,
      instruction: image.prompt,
      action: image.style,
      style: image.style,
      aspectRatios: image.ratios,
      quality: "Standard",
      seed: image.seed || "",
    });
    toast.info(t("aim.prompt_loaded"));
  };

  const handleDownload = async (image: GeneratedImage) => {
    try {
      const response = await fetch(image.url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `generated-image-${image.id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(url);
      toast.success(t("aim.downloaded_success"));
    } catch (error) {
      toast.error(t("aim.download_failed"));
    }
  };

  const handleDownloadAll = async () => {
    if (images.length === 0) {
      toast.error(t("aim.no_images_download"));
      return;
    }

    toast.promise(Promise.all(images.map((image) => handleDownload(image))), {
      loading: t("aim.downloading"),
      success: t("aim.all_downloaded"),
      error: t("aim.some_download_failed")
    });
  };

  return (
    <>
      <header className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="from-primary to-primary-glow flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br lg:size-10">
            <span className="text-primary-foreground text-lg font-bold">AI</span>
          </div>
          <div>
            <h1 className="font-bold lg:text-xl">{t("aim.title")}</h1>
            <p className="text-muted-foreground hidden text-sm sm:block">
              {t("aim.subtitle")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* mobile generator form */}
          <Drawer open={mobileFormOpen} onOpenChange={setMobileFormOpen} repositionInputs={false}>
            <DrawerTrigger asChild className="flex lg:hidden">
              <Button variant="default" size="sm">
                <Wand2 />
              </Button>
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>{t("aim.modify_image")}</DrawerTitle>
                <DrawerDescription>{t("aim.modify_with_ai")}</DrawerDescription>
              </DrawerHeader>
              <div className="overflow-y-auto lg:mt-6 lg:h-[calc(90vh-120px)]">
                <ImageGeneratorForm onGenerate={handleGenerate} isGenerating={isGenerating} editParams={editParams} />
              </div>
            </DrawerContent>
          </Drawer>

          {images.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleDownloadAll}>
              <DownloadCloud />
              <span className="hidden lg:inline">{t("aim.download_all")}</span>
            </Button>
          )}

          <HistorySheet />
        </div>
      </header>

      <div className="grid h-[calc(100vh-var(--header-height)-3rem)] grid-cols-1 gap-4 lg:grid-cols-[400px_1fr]">
        <div className="hidden h-full min-h-0 lg:block">
          <ImageGeneratorForm onGenerate={handleGenerate} isGenerating={isGenerating} editParams={editParams} />
        </div>

        <div className="min-h-0">
          <ImageGallery
            images={images}
            isGenerating={isGenerating}
            onDeleteImage={handleDeleteImage}
            onEditPrompt={handleEditPrompt}
          />
        </div>
      </div>
    </>
  );
}
