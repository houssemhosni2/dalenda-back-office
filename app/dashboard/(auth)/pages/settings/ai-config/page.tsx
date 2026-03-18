"use client";

import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  SparklesIcon,
  PlusIcon,
  Trash2Icon,
  BrainIcon,
  SearchIcon,
  PenLineIcon,
  ZapIcon,
  BookOpenIcon,
  FileTextIcon,
  HardDriveIcon,
  BarChart3Icon,
  BotIcon,
  MonitorIcon,
  GlobeIcon,
  ImageIcon,
  PlugIcon,
  RadioIcon,
  RefreshCwIcon,
  PuzzleIcon,
  CheckIcon
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { AI_MODELS } from "@/app/dashboard/(auth)/apps/ai-chat-v2/ai-models";
import { getLLMIcon } from "@/app/dashboard/(auth)/apps/ai-chat-v2/llm-icons";
import { useAIChatV2Store, formatDurationLabel } from "@/app/dashboard/(auth)/apps/ai-chat-v2/useAIChatV2Store";

// --- Data ---

interface ApiProvider {
  id: string;
  name: string;
  key: string;
}

interface SkillCategory {
  icon: React.ReactNode;
  label: string;
  active: number;
  total: number;
}

const initialProviders: ApiProvider[] = [
  { id: "openai", name: "OpenAI", key: "sk-•••••" },
  { id: "anthropic", name: "Anthropic", key: "sk-ant-•••••" }
];

const skillCategories: SkillCategory[] = [
  { icon: <FileTextIcon className="size-4 text-blue-500" />, label: "Documents & Fichiers", active: 12, total: 16 },
  { icon: <HardDriveIcon className="size-4 text-purple-500" />, label: "Stockage Cloud & Mail", active: 6, total: 6 },
  { icon: <BarChart3Icon className="size-4 text-green-500" />, label: "Données & Analyse", active: 6, total: 6 },
  { icon: <BotIcon className="size-4 text-orange-500" />, label: "Intelligence Artificielle", active: 13, total: 13 },
  { icon: <MonitorIcon className="size-4 text-indigo-500" />, label: "Système & Contrôle PC", active: 6, total: 9 },
  { icon: <GlobeIcon className="size-4 text-cyan-500" />, label: "Réseaux & Web", active: 7, total: 8 },
  { icon: <ImageIcon className="size-4 text-pink-500" />, label: "Média & Images", active: 5, total: 6 },
  { icon: <PlugIcon className="size-4 text-violet-500" />, label: "Interfaces & Applications", active: 5, total: 6 },
  { icon: <RadioIcon className="size-4 text-teal-500" />, label: "Surveillance & Monitoring", active: 6, total: 6 },
  { icon: <RefreshCwIcon className="size-4 text-blue-600" />, label: "Automatisation & Workflows", active: 5, total: 7 },
  { icon: <BrainIcon className="size-4 text-red-500" />, label: "Recherche & Mémoire IA", active: 4, total: 6 },
  { icon: <PuzzleIcon className="size-4 text-emerald-500" />, label: "Scénarios Avancés", active: 6, total: 8 }
];

const totalSkills = skillCategories.reduce((sum, c) => sum + c.total, 0);

function SettingsDurationPicker({ totalSec, onChange }: { totalSec: number; onChange: (sec: number) => void }) {
  const { t } = useTranslation();
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const update = (nh: number, nm: number, ns: number) => onChange(Math.max(1, nh * 3600 + nm * 60 + ns));

  const inputCls = "w-16 h-9 rounded-lg text-center text-sm font-semibold tabular-nums border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30";

  return (
    <div className="flex items-end gap-3">
      <div className="space-y-1">
        <label className="text-[11px] font-medium text-muted-foreground">{t("settings_ai.hours")}</label>
        <input type="number" min={0} max={23} value={h}
          onChange={(e) => update(Math.min(23, Math.max(0, parseInt(e.target.value) || 0)), m, s)}
          className={inputCls} />
      </div>
      <div className="space-y-1">
        <label className="text-[11px] font-medium text-muted-foreground">{t("settings_ai.minutes")}</label>
        <input type="number" min={0} max={59} value={m}
          onChange={(e) => update(h, Math.min(59, Math.max(0, parseInt(e.target.value) || 0)), s)}
          className={inputCls} />
      </div>
      <div className="space-y-1">
        <label className="text-[11px] font-medium text-muted-foreground">{t("settings_ai.seconds")}</label>
        <input type="number" min={0} max={59} value={s}
          onChange={(e) => update(h, m, Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
          className={inputCls} />
      </div>
    </div>
  );
}

export default function Page() {
  const { t } = useTranslation();
  const { defaultModelId: onlineModel, setDefaultModelId: setOnlineModel, ephemeralDurationSec, setEphemeralDuration } = useAIChatV2Store();
  const [localModel, setLocalModel] = useState("mistral");
  const [uploadCloud, setUploadCloud] = useState(true);
  const [providers, setProviders] = useState(initialProviders);
  const [skillSearch, setSkillSearch] = useState("");

  function handleRemoveProvider(id: string) {
    setProviders((prev) => prev.filter((p) => p.id !== id));
    toast.success(t("settings_ai.key_deleted"));
  }

  function handleAddProvider() {
    toast.success(t("settings_ai.add_api_key"));
  }

  const filteredSkills = skillCategories.filter((c) =>
    c.label.toLowerCase().includes(skillSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">{t("settings_ai.title")}</h3>
        <p className="text-muted-foreground text-sm">
          {t("settings_ai.subtitle")}
        </p>
      </div>

      {/* IA par défaut (en ligne) + IA locale — compact inline */}
      <Card>
        <CardContent className="py-4 space-y-4">
          {/* IA en ligne */}
          <div className="flex items-center gap-4">
            <div className="shrink-0 w-40">
              <p className="text-sm font-medium">{t("settings_ai.default_ai")}</p>
              <p className="text-[11px] text-muted-foreground">{t("settings_ai.online")}</p>
            </div>
            <Select value={onlineModel} onValueChange={setOnlineModel}>
              <SelectTrigger className="flex-1 h-10">
                <div className="flex items-center gap-2.5">
                  {(() => {
                    const sel = AI_MODELS.find((m) => m.id === onlineModel) ?? AI_MODELS[0];
                    return (
                      <>
                        {getLLMIcon(sel.id, 16)}
                        <span className="text-sm font-medium">{sel.name}</span>
                        <span className="text-[11px] text-muted-foreground">— {sel.provider}</span>
                      </>
                    );
                  })()}
                </div>
              </SelectTrigger>
              <SelectContent className="max-h-[320px]">
                {AI_MODELS.map((model, i) => {
                  const prevProvider = i > 0 ? AI_MODELS[i - 1].provider.split("—")[0].trim() : "";
                  const curProvider = model.provider.split("—")[0].trim();
                  const showSep = i > 0 && prevProvider !== curProvider && !model.isJaido;
                  return (
                    <React.Fragment key={model.id}>
                      {showSep && <div className="my-1 border-t mx-1" />}
                      <SelectItem value={model.id} className="py-2">
                        <div className="flex items-center gap-2.5">
                          {getLLMIcon(model.id, 16)}
                          <span className="text-sm font-medium">{model.name}</span>
                          <span className="text-[11px] text-muted-foreground">— {model.provider}</span>
                        </div>
                      </SelectItem>
                    </React.Fragment>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="border-t" />

          {/* IA locale */}
          <div className="flex items-center gap-4">
            <div className="shrink-0 w-40">
              <p className="text-sm font-medium">{t("settings_ai.local_ai")}</p>
              <p className="text-[11px] text-muted-foreground">{t("settings_ai.offline")}</p>
            </div>
            <Select value={localModel} onValueChange={setLocalModel}>
              <SelectTrigger className="flex-1 h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mistral">Mistral (local)</SelectItem>
                <SelectItem value="llama">LLaMA 3 (local)</SelectItem>
                <SelectItem value="phi">Phi-3 (local)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Conversation éphémère */}
      <Card>
        <CardContent className="py-4 space-y-3">
          <p className="text-sm font-semibold">{t("settings_ai.ephemeral")}</p>
          <p className="text-xs text-muted-foreground">
            {t("settings_ai.ephemeral_desc")}
          </p>

          {/* Session vs Personnalisé toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setEphemeralDuration(0)}
              className={cn(
                "rounded-lg border px-4 py-2 text-sm font-medium transition-all",
                ephemeralDurationSec === 0
                  ? "border-primary bg-primary/10 ring-1 ring-primary/20 text-primary"
                  : "hover:bg-muted/60"
              )}
            >
              {t("settings_ai.session")}
            </button>
            <button
              onClick={() => ephemeralDurationSec === 0 && setEphemeralDuration(300)}
              className={cn(
                "rounded-lg border px-4 py-2 text-sm font-medium transition-all",
                ephemeralDurationSec > 0
                  ? "border-primary bg-primary/10 ring-1 ring-primary/20 text-primary"
                  : "hover:bg-muted/60"
              )}
            >
              {t("settings_ai.custom")}
            </button>
            {ephemeralDurationSec > 0 && (
              <span className="text-xs text-muted-foreground ml-2">
                {formatDurationLabel(ephemeralDurationSec)}
              </span>
            )}
          </div>

          {/* H / M / S inputs */}
          {ephemeralDurationSec > 0 && (
            <SettingsDurationPicker totalSec={ephemeralDurationSec} onChange={setEphemeralDuration} />
          )}
        </CardContent>
      </Card>

      {/* Upload Fichier Cloud Jaido */}
      <Card>
        <CardContent className="flex items-center justify-between py-4">
          <div>
            <p className="text-sm font-semibold">{t("settings_ai.cloud_upload")}</p>
            <p className="text-muted-foreground text-sm">
              {t("settings_ai.cloud_upload_desc")}
            </p>
          </div>
          <Switch checked={uploadCloud} onCheckedChange={setUploadCloud} />
        </CardContent>
      </Card>

      {/* Clés API fournisseurs */}
      <Card>
        <CardContent className="py-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm">{t("settings_ai.provider_keys")}</h4>
            <Button variant="outline" size="sm" onClick={handleAddProvider}>
              {t("settings_ai.add")}
            </Button>
          </div>

          <div>
            {providers.map((provider) => (
              <div
                key={provider.id}
                className="flex items-center justify-between border-t px-2 py-3 first:border-t-0">
                <span className="text-sm font-medium w-28">{provider.name}</span>
                <span className="text-sm text-muted-foreground font-mono">
                  {provider.key}
                </span>
                <button
                  onClick={() => handleRemoveProvider(provider.id)}
                  className="text-red-400 hover:text-red-600 transition-colors">
                  <Trash2Icon className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Skills & Capacités */}
      <Card className="border-primary/20">
        <CardContent className="py-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrainIcon className="size-5 text-primary" />
              <div>
                <h4 className="font-semibold text-sm">{t("settings_ai.skills_capabilities")}</h4>
                <p className="text-muted-foreground text-xs">
                  {t("settings_ai.skills_desc")}
                </p>
              </div>
            </div>
            <Badge variant="outline" className="text-xs">
              {totalSkills} {t("settings_ai.skills")}
            </Badge>
          </div>

          {/* Search */}
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder={t("settings_ai.search_skill")}
              value={skillSearch}
              onChange={(e) => setSkillSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-xs text-green-600">
              <BookOpenIcon className="size-3.5" />
              {t("settings_ai.read")}
            </span>
            <span className="flex items-center gap-1.5 text-xs text-orange-500">
              <PenLineIcon className="size-3.5" />
              {t("settings_ai.write")}
            </span>
            <span className="flex items-center gap-1.5 text-xs text-red-500">
              <ZapIcon className="size-3.5" />
              {t("settings_ai.execute")}
            </span>
          </div>

          {/* Skill list */}
          <div className="space-y-1">
            {filteredSkills.map((cat) => (
              <div
                key={cat.label}
                className="flex items-center justify-between rounded-lg border px-4 py-2.5">
                <div className="flex items-center gap-3">
                  {cat.icon}
                  <span className="text-sm font-medium">{cat.label}</span>
                </div>
                <span
                  className={`text-xs font-mono ${
                    cat.active === cat.total
                      ? "text-green-600"
                      : cat.active < cat.total * 0.7
                        ? "text-red-500"
                        : "text-muted-foreground"
                  }`}>
                  {cat.active}/{cat.total}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
