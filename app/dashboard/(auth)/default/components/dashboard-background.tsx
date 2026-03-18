"use client";

import {
  useState,
  useEffect,
  useCallback,
  createContext,
  useContext,
  type ReactNode
} from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Paintbrush,
  X,
  Check,
  Sparkles,
  TreePine,
  Sun,
  Snowflake,
  Flower2,
  Upload,
  RotateCcw,
  Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";

// ─── Types ───────────────────────────────────────────────────────────────────

type BackgroundType = "none" | "gradient" | "particles" | "image" | "seasonal";

interface GradientPreset {
  id: string;
  name: string;
  colors: string[];
  css: string;
}

interface BackgroundConfig {
  type: BackgroundType;
  gradient: string; // preset id
  particlesEnabled: boolean;
  particlesColor: string;
  imageUrl: string;
  imageBlur: number;
  imageOverlay: number;
  season: "auto" | "spring" | "summer" | "autumn" | "winter";
}

const defaultConfig: BackgroundConfig = {
  type: "none",
  gradient: "aurora",
  particlesEnabled: false,
  particlesColor: "rgba(99, 102, 241, 0.3)",
  imageUrl: "",
  imageBlur: 20,
  imageOverlay: 0.6,
  season: "auto"
};

// ─── Gradient Presets ────────────────────────────────────────────────────────

const gradientPresets: GradientPreset[] = [
  {
    id: "aurora",
    name: "Aurora",
    colors: ["#6366f1", "#8b5cf6", "#ec4899"],
    css: "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.1), rgba(236,72,153,0.15))"
  },
  {
    id: "sunset",
    name: "Coucher de soleil",
    colors: ["#f97316", "#ec4899", "#8b5cf6"],
    css: "linear-gradient(135deg, rgba(249,115,22,0.15), rgba(236,72,153,0.1), rgba(139,92,246,0.15))"
  },
  {
    id: "ocean",
    name: "Océan",
    colors: ["#06b6d4", "#3b82f6", "#10b981"],
    css: "linear-gradient(135deg, rgba(6,182,212,0.15), rgba(59,130,246,0.1), rgba(16,185,129,0.15))"
  },
  {
    id: "forest",
    name: "Forêt",
    colors: ["#10b981", "#059669", "#06b6d4"],
    css: "linear-gradient(135deg, rgba(16,185,129,0.15), rgba(5,150,105,0.1), rgba(6,182,212,0.15))"
  },
  {
    id: "rose",
    name: "Rose",
    colors: ["#f43f5e", "#ec4899", "#f97316"],
    css: "linear-gradient(135deg, rgba(244,63,94,0.15), rgba(236,72,153,0.1), rgba(249,115,22,0.15))"
  },
  {
    id: "midnight",
    name: "Minuit",
    colors: ["#1e1b4b", "#312e81", "#4338ca"],
    css: "linear-gradient(135deg, rgba(30,27,75,0.15), rgba(49,46,129,0.1), rgba(67,56,202,0.15))"
  },
  {
    id: "gold",
    name: "Or",
    colors: ["#f59e0b", "#eab308", "#d97706"],
    css: "linear-gradient(135deg, rgba(245,158,11,0.15), rgba(234,179,8,0.1), rgba(217,119,6,0.15))"
  },
  {
    id: "lavender",
    name: "Lavande",
    colors: ["#a78bfa", "#c4b5fd", "#818cf8"],
    css: "linear-gradient(135deg, rgba(167,139,250,0.15), rgba(196,181,253,0.1), rgba(129,140,248,0.15))"
  }
];

// ─── Seasonal configs ────────────────────────────────────────────────────────

function getCurrentSeason(): "spring" | "summer" | "autumn" | "winter" {
  const month = new Date().getMonth();
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  if (month >= 8 && month <= 10) return "autumn";
  return "winter";
}

const seasonalConfigs = {
  spring: {
    name: "Printemps",
    icon: Flower2,
    gradient:
      "linear-gradient(135deg, rgba(134,239,172,0.12), rgba(167,139,250,0.08), rgba(251,191,36,0.1))",
    particleColor: "rgba(134, 239, 172, 0.4)",
    emoji: "🌸"
  },
  summer: {
    name: "Été",
    icon: Sun,
    gradient:
      "linear-gradient(135deg, rgba(251,191,36,0.15), rgba(249,115,22,0.08), rgba(59,130,246,0.1))",
    particleColor: "rgba(251, 191, 36, 0.4)",
    emoji: "☀️"
  },
  autumn: {
    name: "Automne",
    icon: TreePine,
    gradient:
      "linear-gradient(135deg, rgba(249,115,22,0.15), rgba(220,38,38,0.08), rgba(217,119,6,0.1))",
    particleColor: "rgba(249, 115, 22, 0.4)",
    emoji: "🍂"
  },
  winter: {
    name: "Hiver",
    icon: Snowflake,
    gradient:
      "linear-gradient(135deg, rgba(147,197,253,0.15), rgba(199,210,254,0.08), rgba(224,231,255,0.12))",
    particleColor: "rgba(147, 197, 253, 0.5)",
    emoji: "❄️"
  }
};

// ─── Storage ─────────────────────────────────────────────────────────────────

const BG_STORAGE_KEY = "jaido-dashboard-bg";

function loadBgConfig(): BackgroundConfig {
  if (typeof window === "undefined") return defaultConfig;
  try {
    const saved = localStorage.getItem(BG_STORAGE_KEY);
    if (saved) return { ...defaultConfig, ...JSON.parse(saved) };
  } catch {}
  return defaultConfig;
}

function saveBgConfig(config: BackgroundConfig) {
  try {
    localStorage.setItem(BG_STORAGE_KEY, JSON.stringify(config));
  } catch {}
}

// ─── Context ─────────────────────────────────────────────────────────────────

interface BgContextValue {
  config: BackgroundConfig;
  setConfig: (config: BackgroundConfig) => void;
}

const BgContext = createContext<BgContextValue>({
  config: defaultConfig,
  setConfig: () => {}
});

export function useDashboardBackground() {
  return useContext(BgContext);
}

// ─── Provider ────────────────────────────────────────────────────────────────

export function DashboardBackgroundProvider({
  children
}: {
  children: ReactNode;
}) {
  const [config, setConfigState] = useState<BackgroundConfig>(defaultConfig);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setConfigState(loadBgConfig());
    setMounted(true);
  }, []);

  const setConfig = useCallback((newConfig: BackgroundConfig) => {
    setConfigState(newConfig);
    saveBgConfig(newConfig);
  }, []);

  if (!mounted) {
    return <>{children}</>;
  }

  return (
    <BgContext.Provider value={{ config, setConfig }}>
      <div className="relative">
        {/* Background layer */}
        <DashboardBackgroundRenderer config={config} />
        {/* Content */}
        <div className="relative z-10">{children}</div>
      </div>
    </BgContext.Provider>
  );
}

// ─── Background Renderer ─────────────────────────────────────────────────────

function DashboardBackgroundRenderer({
  config
}: {
  config: BackgroundConfig;
}) {
  if (config.type === "none" && !config.particlesEnabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <AnimatePresence mode="wait">
        {config.type === "gradient" && (
          <GradientBackground key="gradient" presetId={config.gradient} />
        )}
        {config.type === "seasonal" && (
          <SeasonalBackground key="seasonal" season={config.season} />
        )}
        {config.type === "image" && config.imageUrl && (
          <ImageBackground
            key="image"
            url={config.imageUrl}
            blur={config.imageBlur}
            overlay={config.imageOverlay}
          />
        )}
      </AnimatePresence>

      {/* Particles overlay - works with any type */}
      {config.particlesEnabled && (
        <ParticlesOverlay color={config.particlesColor} />
      )}
    </div>
  );
}

// ─── Gradient Animated Background ────────────────────────────────────────────

function GradientBackground({ presetId }: { presetId: string }) {
  const preset = gradientPresets.find((p) => p.id === presetId) || gradientPresets[0];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
      className="absolute inset-0"
    >
      {/* Main animated gradient */}
      <div
        className="absolute inset-0"
        style={{ background: preset.css }}
      />

      {/* Animated blobs */}
      {preset.colors.map((color, i) => (
        <motion.div
          key={`${preset.id}-${i}`}
          className="absolute rounded-full blur-3xl"
          style={{
            background: color,
            opacity: 0.08,
            width: `${30 + i * 10}%`,
            height: `${30 + i * 10}%`
          }}
          animate={{
            x: [
              `${10 + i * 20}%`,
              `${50 - i * 15}%`,
              `${20 + i * 10}%`,
              `${10 + i * 20}%`
            ],
            y: [
              `${10 + i * 15}%`,
              `${30 - i * 5}%`,
              `${60 - i * 20}%`,
              `${10 + i * 15}%`
            ],
            scale: [1, 1.2, 0.9, 1]
          }}
          transition={{
            duration: 20 + i * 5,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      ))}
    </motion.div>
  );
}

// ─── Seasonal Background ─────────────────────────────────────────────────────

function SeasonalBackground({
  season
}: {
  season: "auto" | "spring" | "summer" | "autumn" | "winter";
}) {
  const activeSeason = season === "auto" ? getCurrentSeason() : season;
  const cfg = seasonalConfigs[activeSeason];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
      className="absolute inset-0"
    >
      <div className="absolute inset-0" style={{ background: cfg.gradient }} />

      {/* Floating seasonal elements */}
      {Array.from({ length: 12 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute text-lg select-none"
          style={{
            left: `${Math.random() * 100}%`,
            top: `-5%`,
            opacity: 0.15
          }}
          animate={{
            y: ["0vh", "110vh"],
            x: [
              `${Math.random() * 20 - 10}px`,
              `${Math.random() * 40 - 20}px`,
              `${Math.random() * 20 - 10}px`
            ],
            rotate: [0, 360]
          }}
          transition={{
            duration: 15 + Math.random() * 15,
            repeat: Infinity,
            delay: Math.random() * 10,
            ease: "linear"
          }}
        >
          {cfg.emoji}
        </motion.div>
      ))}

      {/* Ambient blobs */}
      <motion.div
        className="absolute rounded-full blur-3xl"
        style={{
          background: cfg.particleColor,
          width: "40%",
          height: "40%",
          opacity: 0.15
        }}
        animate={{
          x: ["10%", "50%", "10%"],
          y: ["10%", "40%", "10%"],
          scale: [1, 1.3, 1]
        }}
        transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.div>
  );
}

// ─── Image Background ────────────────────────────────────────────────────────

function ImageBackground({
  url,
  blur,
  overlay
}: {
  url: string;
  blur: number;
  overlay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
      className="absolute inset-0"
    >
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url(${url})`,
          filter: `blur(${blur}px)`,
          transform: "scale(1.1)" // prevent blur edges
        }}
      />
      <div
        className="absolute inset-0 bg-background"
        style={{ opacity: overlay }}
      />
    </motion.div>
  );
}

// ─── Particles Overlay ───────────────────────────────────────────────────────

function ParticlesOverlay({ color }: { color: string }) {
  return (
    <div className="absolute inset-0">
      {Array.from({ length: 25 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            background: color,
            width: `${3 + Math.random() * 6}px`,
            height: `${3 + Math.random() * 6}px`,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`
          }}
          animate={{
            y: [0, -30 - Math.random() * 40, 0],
            x: [0, Math.random() * 30 - 15, 0],
            opacity: [0.2, 0.6, 0.2],
            scale: [1, 1.3, 1]
          }}
          transition={{
            duration: 6 + Math.random() * 8,
            repeat: Infinity,
            delay: Math.random() * 5,
            ease: "easeInOut"
          }}
        />
      ))}
    </div>
  );
}

// ─── Customizer Panel (Sheet/Drawer) ─────────────────────────────────────────

export function BackgroundCustomizerButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpen(true)}
              className="gap-2"
            >
              <Paintbrush className="h-4 w-4" />
              <span className="hidden sm:inline">Personnaliser</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            Personnaliser le fond du tableau de bord
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <AnimatePresence>
        {open && <CustomizerPanel onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </>
  );
}

// ─── Customizer Panel Content ────────────────────────────────────────────────

function CustomizerPanel({ onClose }: { onClose: () => void }) {
  const { config, setConfig } = useDashboardBackground();
  const [localConfig, setLocalConfig] = useState<BackgroundConfig>(config);

  const updateLocal = useCallback(
    (patch: Partial<BackgroundConfig>) => {
      setLocalConfig((prev) => {
        const next = { ...prev, ...patch };
        // Defer live preview to avoid setState-during-render
        queueMicrotask(() => setConfig(next));
        return next;
      });
    },
    [setConfig]
  );

  const handleReset = useCallback(() => {
    setLocalConfig(defaultConfig);
    queueMicrotask(() => setConfig(defaultConfig));
  }, [setConfig]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const url = ev.target?.result as string;
      updateLocal({ type: "image", imageUrl: url });
    };
    reader.readAsDataURL(file);
  };

  const activeSeason =
    localConfig.season === "auto" ? getCurrentSeason() : localConfig.season;

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <motion.div
        initial={{ x: "100%", opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l bg-background shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
              <Paintbrush className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Personnaliser le fond</h3>
              <p className="text-xs text-muted-foreground">
                Choisissez l&apos;ambiance de votre dashboard
              </p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Body - scrollable */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* ── Type selector ── */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground">
              Type de fond
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { type: "none", label: "Aucun", desc: "Fond par défaut" },
                  { type: "gradient", label: "Gradient", desc: "Dégradé animé" },
                  {
                    type: "particles",
                    label: "Particules",
                    desc: "Points flottants"
                  },
                  { type: "image", label: "Image", desc: "Photo personnelle" },
                  {
                    type: "seasonal",
                    label: "Saisonnier",
                    desc: "Change auto"
                  }
                ] as { type: BackgroundType | "particles"; label: string; desc: string }[]
              ).map((opt) => {
                const isParticleOnly = opt.type === "particles";
                const isActive = isParticleOnly
                  ? localConfig.type === "none" && localConfig.particlesEnabled
                  : localConfig.type === opt.type;

                return (
                  <motion.button
                    key={opt.type}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      if (isParticleOnly) {
                        updateLocal({
                          type: "none",
                          particlesEnabled: true
                        });
                      } else {
                        updateLocal({
                          type: opt.type as BackgroundType,
                          particlesEnabled:
                            opt.type === "none"
                              ? false
                              : localConfig.particlesEnabled
                        });
                      }
                    }}
                    className={`relative flex flex-col items-start rounded-xl border-2 px-4 py-3 text-left transition-all ${
                      isActive
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-transparent bg-muted/50 hover:border-muted-foreground/20"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="bg-type-check"
                        className="absolute right-2 top-2"
                      >
                        <Check className="h-4 w-4 text-primary" />
                      </motion.div>
                    )}
                    <span className="text-sm font-medium">{opt.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {opt.desc}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* ── Gradient presets ── */}
          {localConfig.type === "gradient" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <p className="text-sm font-medium text-muted-foreground">
                Palette de couleurs
              </p>
              <div className="grid grid-cols-4 gap-2">
                {gradientPresets.map((preset) => (
                  <motion.button
                    key={preset.id}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => updateLocal({ gradient: preset.id })}
                    className={`group relative flex flex-col items-center gap-1.5 rounded-xl p-2 transition-all ${
                      localConfig.gradient === preset.id
                        ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    {/* Color preview circle */}
                    <div
                      className="h-10 w-10 rounded-full shadow-inner"
                      style={{
                        background: `linear-gradient(135deg, ${preset.colors.join(", ")})`
                      }}
                    />
                    <span className="text-[10px] font-medium text-muted-foreground">
                      {preset.name}
                    </span>
                    {localConfig.gradient === preset.id && (
                      <motion.div
                        layoutId="gradient-check"
                        className="absolute -right-1 -top-1"
                      >
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white">
                          <Check className="h-3 w-3" />
                        </div>
                      </motion.div>
                    )}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── Seasonal settings ── */}
          {localConfig.type === "seasonal" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <p className="text-sm font-medium text-muted-foreground">
                Saison
              </p>
              <div className="grid grid-cols-5 gap-2">
                {(
                  [
                    { key: "auto", label: "Auto" },
                    { key: "spring", label: "🌸" },
                    { key: "summer", label: "☀️" },
                    { key: "autumn", label: "🍂" },
                    { key: "winter", label: "❄️" }
                  ] as const
                ).map((s) => (
                  <motion.button
                    key={s.key}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() =>
                      updateLocal({
                        season: s.key as BackgroundConfig["season"]
                      })
                    }
                    className={`flex flex-col items-center gap-1 rounded-xl border-2 py-2.5 text-center transition-all ${
                      localConfig.season === s.key
                        ? "border-primary bg-primary/5"
                        : "border-transparent bg-muted/50 hover:border-muted-foreground/20"
                    }`}
                  >
                    <span className="text-lg">
                      {s.key === "auto" ? "🔄" : s.label}
                    </span>
                    <span className="text-[10px] font-medium">
                      {s.key === "auto"
                        ? "Auto"
                        : seasonalConfigs[s.key].name}
                    </span>
                  </motion.button>
                ))}
              </div>
              {localConfig.season === "auto" && (
                <p className="text-xs text-muted-foreground italic flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  Actuellement : {seasonalConfigs[activeSeason].name}{" "}
                  {seasonalConfigs[activeSeason].emoji}
                </p>
              )}
            </motion.div>
          )}

          {/* ── Image upload ── */}
          {localConfig.type === "image" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {/* Upload area */}
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  Image de fond
                </p>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/20 bg-muted/30 py-8 transition-colors hover:border-primary/40 hover:bg-primary/5">
                  <Upload className="mb-2 h-8 w-8 text-muted-foreground" />
                  <span className="text-sm font-medium">
                    Cliquez pour uploader
                  </span>
                  <span className="text-xs text-muted-foreground mt-1">
                    JPG, PNG, WebP
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                  />
                </label>
              </div>

              {/* Image preview */}
              {localConfig.imageUrl && (
                <div className="relative h-32 overflow-hidden rounded-xl">
                  <img
                    src={localConfig.imageUrl}
                    alt="Preview"
                    className="h-full w-full object-cover"
                    style={{
                      filter: `blur(${localConfig.imageBlur / 4}px)`
                    }}
                  />
                  <div
                    className="absolute inset-0 bg-background"
                    style={{ opacity: localConfig.imageOverlay }}
                  />
                </div>
              )}

              {/* Blur slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Flou</p>
                  <span className="text-xs font-mono text-muted-foreground">
                    {localConfig.imageBlur}px
                  </span>
                </div>
                <Slider
                  value={[localConfig.imageBlur]}
                  onValueChange={([v]) => updateLocal({ imageBlur: v })}
                  min={0}
                  max={40}
                  step={1}
                  className="w-full"
                />
              </div>

              {/* Overlay slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Opacité de l&apos;overlay
                  </p>
                  <span className="text-xs font-mono text-muted-foreground">
                    {Math.round(localConfig.imageOverlay * 100)}%
                  </span>
                </div>
                <Slider
                  value={[localConfig.imageOverlay * 100]}
                  onValueChange={([v]) =>
                    updateLocal({ imageOverlay: v / 100 })
                  }
                  min={10}
                  max={90}
                  step={5}
                  className="w-full"
                />
              </div>
            </motion.div>
          )}

          {/* ── Particles toggle (for all types except none-without-particles) ── */}
          {localConfig.type !== "none" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">
                  Particules flottantes
                </p>
                <button
                  onClick={() =>
                    updateLocal({
                      particlesEnabled: !localConfig.particlesEnabled
                    })
                  }
                  className={`relative h-6 w-11 rounded-full transition-colors ${
                    localConfig.particlesEnabled
                      ? "bg-primary"
                      : "bg-muted-foreground/20"
                  }`}
                >
                  <motion.div
                    className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-md"
                    animate={{
                      left: localConfig.particlesEnabled ? "calc(100% - 22px)" : "2px"
                    }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>
              {localConfig.particlesEnabled && (
                <p className="text-xs text-muted-foreground">
                  Des points lumineux flottent doucement en arrière-plan
                </p>
              )}
            </motion.div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t px-6 py-4 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="gap-2 text-muted-foreground"
          >
            <RotateCcw className="h-4 w-4" />
            Réinitialiser
          </Button>
          <Button size="sm" onClick={onClose} className="gap-2 px-6">
            <Sparkles className="h-4 w-4" />
            C&apos;est parfait
          </Button>
        </div>
      </motion.div>
    </>
  );
}
