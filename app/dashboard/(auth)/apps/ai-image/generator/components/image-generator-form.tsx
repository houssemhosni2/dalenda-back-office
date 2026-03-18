import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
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
import { Card, CardContent } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Wand2, Palette, Image, Sparkles, ChevronDown, Check } from "lucide-react";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ImageGeneratorFormProps {
  onGenerate: (params: GenerationParams) => void;
  isGenerating: boolean;
  editParams?: GenerationParams | null;
}

export interface GenerationParams {
  prompt: string;
  negativePrompt: string;
  style: string;
  aspectRatios: string[];
  quality: string;
  seed: string;
}

const styles = [
  "Realistic",
  "Digital Art",
  "Fantasy",
  "Anime",
  "Photographic",
  "Illustration",
  "Abstract",
  "Vintage",
  "3D"
];

const aspectRatios = [
  { value: "1:1", labelKey: "aig.ratio_square" },
  { value: "16:9", labelKey: "aig.ratio_landscape" },
  { value: "9:16", labelKey: "aig.ratio_portrait" },
  { value: "4:3", labelKey: "aig.ratio_classic" },
  { value: "3:2", labelKey: "aig.ratio_photo" }
];

const qualities = ["Standard", "High", "Ultra"];

const quickPrompts = [
  { labelKey: "aig.quick_futuristic_city", icon: Sparkles },
  { labelKey: "aig.quick_fantasy_dragon", icon: Palette },
  { labelKey: "aig.quick_abstract_art", icon: Image },
  { labelKey: "aig.quick_nature_scene", icon: Wand2 }
];

function CardFormContent({ onGenerate, isGenerating, editParams }: ImageGeneratorFormProps) {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<GenerationParams>({
    prompt: "",
    negativePrompt: "",
    style: "Realistic",
    aspectRatios: [] as string[],
    quality: "Standard",
    seed: ""
  });

  useEffect(() => {
    if (editParams) {
      setFormData(editParams);
    }
  }, [editParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.prompt.trim()) {
      toast.error(t("aig.prompt_required"));
      return;
    }
    onGenerate(formData);
  };

  const handleQuickPrompt = (prompt: string) => {
    setFormData((prev) => ({ ...prev, prompt }));
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Prompt */}
        <div className="space-y-2">
          <Label htmlFor="prompt">{t("aig.prompt")}</Label>
          <Textarea
            id="prompt"
            placeholder={t("aig.prompt_placeholder")}
            value={formData.prompt}
            onChange={(e) => setFormData((prev) => ({ ...prev, prompt: e.target.value }))}
            className="min-h-[100px]"
          />
          <p className="text-muted-foreground text-xs">
            {t("aig.prompt_hint")}
          </p>
        </div>

        {/* Negative Prompt */}
        <div className="space-y-2">
          <Label htmlFor="negative-prompt">{t("aig.negative_prompt")}</Label>
          <Textarea
            id="negative-prompt"
            placeholder={t("aig.negative_prompt_placeholder")}
            value={formData.negativePrompt}
            onChange={(e) => setFormData((prev) => ({ ...prev, negativePrompt: e.target.value }))}
            className="min-h-[80px] resize-none"
          />
        </div>

        {/* Style and Aspect Ratio */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>{t("aig.style")}</Label>
            <Select
              value={formData.style}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, style: value }))}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {styles.map((style) => (
                  <SelectItem key={style} value={style}>
                    {style}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{t("aig.format")}</Label>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-md border border-input px-3 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">
                  <span className={cn(formData.aspectRatios.length > 0 && "text-foreground")}>
                    {formData.aspectRatios.length > 0 ? formData.aspectRatios.join(", ") : t("aig.select")}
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
          <Label>{t("aig.quality")}</Label>
          <Select
            value={formData.quality}
            onValueChange={(value) => setFormData((prev) => ({ ...prev, quality: value }))}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {qualities.map((quality) => (
                <SelectItem key={quality} value={quality}>
                  {quality}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Seed */}
        <div className="space-y-2">
          <Label htmlFor="seed">{t("aig.seed")}</Label>
          <Input
            id="seed"
            placeholder={t("aig.seed_placeholder")}
            value={formData.seed}
            onChange={(e) => setFormData((prev) => ({ ...prev, seed: e.target.value }))}
          />
        </div>

        {/* Generate Button */}
        <Button type="submit" size="lg" className="w-full" disabled={isGenerating}>
          {isGenerating ? (
            <>
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              {t("aig.generating")}
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4" />
              {t("aig.generate")}
            </>
          )}
        </Button>
      </form>

      {/* Quick Prompts */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">{t("aig.quick_suggestions")}</Label>
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((quick) => {
            const Icon = quick.icon;
            const label = t(quick.labelKey);
            return (
              <Button
                key={quick.labelKey}
                variant="outline"
                size="sm"
                onClick={() => handleQuickPrompt(label)}
                className="justify-start">
                <Icon className="h-3 w-3" />
                {label}
              </Button>
            );
          })}
        </div>
      </div>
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
