"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { UploadIcon, Wand2, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface GenerationParams {
  image: File | null;
  instruction: string;
  action: string;
  style: string;
  aspectRatios: string[];
  quality: string;
  seed: string;
}

interface ImageGeneratorFormProps {
  onGenerate: (params: GenerationParams) => void;
  isGenerating: boolean;
  editParams?: GenerationParams | null;
}

const ACTIONS = [
  { value: "ameliorer", labelKey: "aim.action_enhance" },
  { value: "suppr-fond", labelKey: "aim.action_remove_bg" },
  { value: "agrandir", labelKey: "aim.action_upscale" },
  { value: "coloriser", labelKey: "aim.action_colorize" },
];

const styles = [
  "Realistic", "Digital Art", "Fantasy", "Anime",
  "Photographic", "Illustration", "Abstract", "Vintage", "3D"
];

const aspectRatios = [
  { value: "1:1", labelKey: "aim.ratio_square" },
  { value: "16:9", labelKey: "aim.ratio_landscape" },
  { value: "9:16", labelKey: "aim.ratio_portrait" },
  { value: "4:3", labelKey: "aim.ratio_classic" },
  { value: "3:2", labelKey: "aim.ratio_photo" }
];

const qualities = ["Standard", "High", "Ultra"];


function CardFormContent({ onGenerate, isGenerating, editParams }: ImageGeneratorFormProps) {
  const { t } = useTranslation();
  const [image, setImage] = useState<File | null>(null);
  const [instruction, setInstruction] = useState("");
  const [action, setAction] = useState("ameliorer");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    style: "Realistic",
    aspectRatios: [] as string[],
    quality: "Standard",
    seed: ""
  });

  useEffect(() => {
    if (editParams) {
      setInstruction(editParams.instruction);
      setAction(editParams.action);
      setFormData({
        style: editParams.style,
        aspectRatios: editParams.aspectRatios,
        quality: editParams.quality,
        seed: editParams.seed,
      });
    }
  }, [editParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate({ image, instruction, action, ...formData });
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Upload zone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 hover:bg-muted/30 transition-colors">
          <UploadIcon className="size-7 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {image ? image.name : t("aim.upload_hint")}
          </span>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) setImage(f); }}
        />

        {/* Instruction */}
        <div className="space-y-2">
          <Label htmlFor="instruction">{t("aim.instruction")}</Label>
          <Textarea
            id="instruction"
            placeholder={t("aim.instruction_placeholder")}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            rows={3}
          />
        </div>

        {/* Action presets */}
        <div className="grid grid-cols-2 gap-2">
          {ACTIONS.map((a) => (
            <button
              key={a.value}
              type="button"
              onClick={() => setAction(a.value)}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                action === a.value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-input text-muted-foreground hover:bg-muted"
              )}>
              {t(a.labelKey)}
            </button>
          ))}
        </div>

        {/* Style and Aspect Ratio */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>{t("aim.style")}</Label>
            <Select
              value={formData.style}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, style: value }))}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {styles.map((style) => (
                  <SelectItem key={style} value={style}>{style}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t("aim.format")}</Label>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-md border border-input px-3 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">
                  <span className={cn(formData.aspectRatios.length > 0 && "text-foreground")}>
                    {formData.aspectRatios.length > 0 ? formData.aspectRatios.join(", ") : t("aim.select")}
                  </span>
                  <ChevronDown className="size-4 opacity-50" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-44 p-1" align="start">
                {aspectRatios.map((ratio) => {
                  const active = formData.aspectRatios.includes(ratio.value);
                  return (
                    <button
                      key={ratio.value}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          aspectRatios: active
                            ? prev.aspectRatios.filter((r) => r !== ratio.value)
                            : [...prev.aspectRatios, ratio.value],
                        }))
                      }
                      className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-sm hover:bg-accent">
                      {ratio.value}
                      {active && <Check className="size-3.5 text-primary" />}
                    </button>
                  );
                })}
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Quality */}
        <div className="space-y-2">
          <Label>{t("aim.quality")}</Label>
          <Select
            value={formData.quality}
            onValueChange={(value) => setFormData((prev) => ({ ...prev, quality: value }))}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {qualities.map((quality) => (
                <SelectItem key={quality} value={quality}>{quality}</SelectItem>
              ))}
            </SelectContent>
            </Select>
          </div>

        {/* Seed */}
        <div className="space-y-2">
          <Label htmlFor="seed">{t("aim.seed")}</Label>
          <Input
            id="seed"
            placeholder={t("aim.seed_placeholder")}
            value={formData.seed}
            onChange={(e) => setFormData((prev) => ({ ...prev, seed: e.target.value }))}
          />
        </div>

        {/* Generate Button */}
        <Button type="submit" size="lg" className="w-full" disabled={isGenerating || !image || !instruction.trim()}>
          {isGenerating ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <Wand2 className="h-4 w-4" />
          )}
          {isGenerating ? t("aim.applying") : t("aim.apply")}
        </Button>
      </form>

    </>
  );
}

export const ImageGeneratorForm: React.FC<ImageGeneratorFormProps> = ({
  onGenerate,
  isGenerating,
  editParams
}) => {
  return (
    <>
      {/* Desktop */}
      <ScrollArea className="hidden h-full min-h-0 lg:block">
        <Card>
          <CardContent className="space-y-6">
            <CardFormContent onGenerate={onGenerate} isGenerating={isGenerating} editParams={editParams} />
          </CardContent>
        </Card>
      </ScrollArea>

      {/* Mobile */}
      <div className="block space-y-4 overflow-y-auto px-4 pb-4 lg:hidden">
        <CardFormContent onGenerate={onGenerate} isGenerating={isGenerating} editParams={editParams} />
      </div>
    </>
  );
};
