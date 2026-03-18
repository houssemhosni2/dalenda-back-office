"use client";

import { useState, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  useSpring
} from "motion/react";
import {
  CheckIcon,
  PencilIcon,
  ChevronsUpDown,
  Globe,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Heart,
  Users,
  Award,
  Link2,
  Calendar,
  Dumbbell,
  Music,
  BookOpen,
  Camera,
  Plane,
  Trophy,
  Star,
  TrendingUp,
  Sparkles,
  Plus,
  Trash2,
  X,
  GripVertical,
  ImagePlus
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { usePreferredLanguage } from "@/hooks/use-preferred-language";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Skill {
  id: string;
  name: string;
  level: number;
  color: string;
}

interface Experience {
  id: string;
  role: string;
  company: string;
  period: string;
  description: string;
  current: boolean;
}

interface Activity {
  id: string;
  name: string;
  role: string;
  description: string;
  color: string;
}

interface Interest {
  id: string;
  name: string;
  detail: string;
}

interface Achievement {
  id: string;
  title: string;
  description: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const languages = [
  { code: "fr", label: "Français", country: "fr" },
  { code: "en", label: "English", country: "gb" },
  { code: "de", label: "Deutsch", country: "de" },
  { code: "es", label: "Español", country: "es" },
  { code: "it", label: "Italiano", country: "it" },
  { code: "pt", label: "Português", country: "pt" },
  { code: "nl", label: "Nederlands", country: "nl" },
  { code: "pl", label: "Polski", country: "pl" },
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
  { code: "lu", label: "Lëtzebuergesch", country: "lu" }
];

const skillColors = [
  "bg-primary",
  "bg-blue-500",
  "bg-cyan-500",
  "bg-violet-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-pink-500",
  "bg-rose-500",
  "bg-teal-500",
  "bg-indigo-500"
];

const activityColors = [
  "text-pink-500 bg-pink-50 dark:bg-pink-950",
  "text-red-500 bg-red-50 dark:bg-red-950",
  "text-blue-500 bg-blue-50 dark:bg-blue-950",
  "text-emerald-500 bg-emerald-50 dark:bg-emerald-950",
  "text-violet-500 bg-violet-50 dark:bg-violet-950",
  "text-amber-500 bg-amber-50 dark:bg-amber-950"
];

const interestIcons = [
  { name: "Sport", icon: Dumbbell },
  { name: "Photographie", icon: Camera },
  { name: "Voyages", icon: Plane },
  { name: "Lecture", icon: BookOpen },
  { name: "Musique", icon: Music },
  { name: "Bien-être", icon: Sparkles },
  { name: "Tech", icon: Star },
  { name: "Nature", icon: Heart }
];

// ─── Initial Data ────────────────────────────────────────────────────────────

const initialUserData = {
  name: "Alice Martin",
  email: "alice@jaido.fr",
  phone: "+33 6 12 34 56 78",
  role: "Chef de Projet Digital",
  company: "Jaido Technologies",
  location: "Paris, France",
  website: "alice-martin.dev",
  joinDate: "Mars 2024",
  bio: "Passionnée par l'innovation digitale et la gestion de projets agiles. J'aide les entreprises à transformer leurs idées en produits numériques performants. Toujours curieuse, toujours en mouvement.",
  stats: { projects: 24, collaborators: 156, achievements: 12 }
};

const initialSkills: Skill[] = [
  { id: "1", name: "Gestion de Projet", level: 95, color: "bg-primary" },
  { id: "2", name: "UX/UI Design", level: 82, color: "bg-blue-500" },
  { id: "3", name: "React / Next.js", level: 78, color: "bg-cyan-500" },
  { id: "4", name: "Marketing Digital", level: 88, color: "bg-violet-500" },
  { id: "5", name: "Data Analytics", level: 70, color: "bg-emerald-500" },
  { id: "6", name: "Communication", level: 92, color: "bg-amber-500" }
];

const initialExperiences: Experience[] = [
  {
    id: "1",
    role: "Chef de Projet Digital",
    company: "Jaido Technologies",
    period: "2024 - Présent",
    description: "Direction de projets SaaS B2B, coordination d'équipes pluridisciplinaires.",
    current: true
  },
  {
    id: "2",
    role: "Product Owner",
    company: "TechVision",
    period: "2022 - 2024",
    description: "Pilotage du backlog produit, sprints agiles, livraison continue.",
    current: false
  },
  {
    id: "3",
    role: "Consultante Digital",
    company: "DigiConsult",
    period: "2020 - 2022",
    description: "Stratégie digitale et accompagnement à la transformation numérique.",
    current: false
  }
];

const initialActivities: Activity[] = [
  {
    id: "1",
    name: "Tech Women France",
    role: "Co-fondatrice",
    description: "Promotion des femmes dans la tech",
    color: "text-pink-500 bg-pink-50 dark:bg-pink-950"
  },
  {
    id: "2",
    name: "Code For Good",
    role: "Mentor bénévole",
    description: "Mentorat de juniors en développement",
    color: "text-red-500 bg-red-50 dark:bg-red-950"
  },
  {
    id: "3",
    name: "Paris Startup Network",
    role: "Membre actif",
    description: "Réseau d'entraide entre startups parisiennes",
    color: "text-blue-500 bg-blue-50 dark:bg-blue-950"
  }
];

const initialInterests: Interest[] = [
  { id: "1", name: "Course à pied", detail: "Semi-marathon" },
  { id: "2", name: "Photographie", detail: "Paysages urbains" },
  { id: "3", name: "Voyages", detail: "15 pays visités" },
  { id: "4", name: "Lecture", detail: "Business & Sci-Fi" },
  { id: "5", name: "Musique", detail: "Piano classique" },
  { id: "6", name: "Yoga", detail: "Ashtanga" }
];

const initialAchievements: Achievement[] = [
  { id: "1", title: "Top Performer 2025", description: "Meilleure performance trimestrielle" },
  { id: "2", title: "Certification Agile", description: "SAFe Agilist certifié" },
  { id: "3", title: "Speaker Tech", description: "Conférence Web Summit 2025" }
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const uid = () => Math.random().toString(36).slice(2, 9);

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

function FlagImage({ country, className }: { country: string; className?: string }) {
  return (
    <img
      src={`https://flagcdn.com/24x18/${country}.png`}
      srcSet={`https://flagcdn.com/48x36/${country}.png 2x`}
      width="24"
      height="18"
      alt={country.toUpperCase()}
      className={cn("inline-block rounded-[3px] object-cover", className)}
    />
  );
}

// ─── Form Schema ─────────────────────────────────────────────────────────────

const profileFormSchema = z.object({
  fullName: z.string().min(2, { message: "settings_profile.name_min" }),
  phone: z.string().optional(),
  email: z.string().email({ message: "settings_profile.invalid_email" }),
  role: z.string().optional(),
  company: z.string().optional(),
  location: z.string().optional(),
  website: z.string().optional(),
  bio: z.string().max(300, { message: "settings_profile.max_chars" }).optional()
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

// ─── Animated Wrappers ───────────────────────────────────────────────────────

function AnimatedSection({
  children,
  delay = 0,
  className
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: "easeOut" }}
      className={className}>
      {children}
    </motion.div>
  );
}

// ─── Section Header with Add button ──────────────────────────────────────────

function SectionHeader({
  icon: Icon,
  title,
  onAdd,
  addLabel
}: {
  icon: React.ElementType;
  title: string;
  onAdd: () => void;
  addLabel?: string;
}) {
  return (
    <CardHeader className="flex flex-row items-center justify-between space-y-0">
      <CardTitle className="flex items-center gap-2 text-base">
        <Icon className="size-4" /> {title}
      </CardTitle>
      <Button variant="ghost" size="sm" onClick={onAdd} className="h-8 gap-1.5 text-xs">
        <Plus className="size-3.5" />
        {addLabel}
      </Button>
    </CardHeader>
  );
}

// ─── Inline Edit / Delete Buttons ────────────────────────────────────────────

function ItemActions({
  onEdit,
  onDelete
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" className="size-7" onClick={onEdit}>
            <PencilIcon className="size-3" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("settings_profile.edit")}</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-destructive hover:text-destructive"
            onClick={onDelete}>
            <Trash2 className="size-3" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("settings_profile.delete")}</TooltipContent>
      </Tooltip>
    </div>
  );
}

// ─── Delete Confirm Dialog ───────────────────────────────────────────────────

function DeleteConfirm({
  open,
  onOpenChange,
  itemName,
  onConfirm
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  itemName: string;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("settings_profile.confirm_delete")}</DialogTitle>
          <DialogDescription>
            {t("settings_profile.confirm_delete_msg")} <strong>{itemName}</strong> ? {t("settings_profile.irreversible")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("settings_profile.cancel")}
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            <Trash2 className="size-4" />
            {t("settings_profile.delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── 3D Tilt Card ────────────────────────────────────────────────────────────

function Tilt3DCard({
  children,
  className,
  intensity = 10
}: {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [intensity, -intensity]), {
    stiffness: 200,
    damping: 20
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-intensity, intensity]), {
    stiffness: 200,
    damping: 20
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX,
        rotateY,
        transformStyle: "preserve-3d",
        perspective: 1000
      }}
      className={className}>
      {children}
    </motion.div>
  );
}

// ─── 3D Avatar ───────────────────────────────────────────────────────────────

function Avatar3D({
  avatarUrl,
  name,
  onClick
}: {
  avatarUrl: string | null;
  name: string;
  onClick: () => void;
}) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [20, -20]), {
    stiffness: 250,
    damping: 15
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-20, 20]), {
    stiffness: 250,
    damping: 15
  });
  const glowX = useTransform(mouseX, [-0.5, 0.5], [-50, 50]);
  const glowY = useTransform(mouseY, [-0.5, 0.5], [-50, 50]);

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      className="group/avatar relative"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: 600 }}>
      {/* Animated glow ring */}
      <motion.div
        className="absolute -inset-1.5 rounded-full opacity-0 blur-md transition-opacity group-hover/avatar:opacity-100"
        style={{
          background: `radial-gradient(circle at calc(50% + ${glowX}px) calc(50% + ${glowY}px), hsl(var(--primary) / 0.6), transparent 70%)`,
          // @ts-ignore - motion style accepts MotionValue
          backgroundPositionX: glowX,
          backgroundPositionY: glowY
        }}
      />
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d"
        }}
        className="relative">
        <Avatar
          className="ring-background size-24 cursor-pointer ring-4 transition-shadow hover:ring-primary/50"
          onClick={onClick}>
          {avatarUrl ? (
            <AvatarImage src={avatarUrl} alt={name} className="object-cover" />
          ) : (
            <AvatarImage src="" alt={name} />
          )}
          <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">
            {getInitials(name)}
          </AvatarFallback>
        </Avatar>
        {/* 3D floating camera button */}
        <motion.button
          onClick={onClick}
          style={{ translateZ: 30 }}
          className="absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-110">
          <Camera className="size-3.5" />
        </motion.button>
      </motion.div>
    </div>
  );
}

// ─── 3D Cover with Parallax ──────────────────────────────────────────────────

function Cover3D({
  coverUrl,
  onUpload
}: {
  coverUrl: string | null;
  onUpload: () => void;
}) {
  const { t } = useTranslation();
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const bgX = useSpring(useTransform(mouseX, [0, 1], [52, 48]), {
    stiffness: 100,
    damping: 20
  });
  const bgY = useSpring(useTransform(mouseY, [0, 1], [52, 48]), {
    stiffness: 100,
    damping: 20
  });
  const shineX = useTransform(mouseX, [0, 1], [0, 100]);
  const shineY = useTransform(mouseY, [0, 1], [0, 100]);

  // All useTransform hooks at top level (Rules of Hooks)
  const objectPos = useTransform([bgX, bgY], ([x, y]) => `${x}% ${y}%`);
  const shineGradient = useTransform(
    [shineX, shineY],
    ([x, y]) =>
      `radial-gradient(circle at ${x}% ${y}%, rgba(255,255,255,0.15) 0%, transparent 60%)`
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width);
    mouseY.set((e.clientY - rect.top) / rect.height);
  };

  return (
    <motion.div
      className="group/cover relative h-36 cursor-pointer overflow-hidden sm:h-44"
      onClick={onUpload}
      onMouseMove={handleMouseMove}>
      {/* Background layer with parallax */}
      {coverUrl ? (
        <motion.img
          src={coverUrl}
          alt="Cover"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: objectPos, scale: 1.08 }}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-primary/10 to-background" />
      )}

      {/* 3D shine overlay on hover */}
      <motion.div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover/cover:opacity-100"
        style={{ background: shineGradient }}
      />

      {/* Depth shadow on bottom */}
      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/20 to-transparent" />

      {/* Upload overlay */}
      <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover/cover:bg-black/30 group-hover/cover:opacity-100">
        <div className="flex items-center gap-2 rounded-lg bg-white/90 px-4 py-2.5 text-sm font-medium text-gray-800 shadow-lg backdrop-blur-sm dark:bg-gray-900/90 dark:text-gray-200">
          <ImagePlus className="size-4" />
          {coverUrl ? t("settings_profile.change_cover") : t("settings_profile.add_cover")}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function Page() {
  const { t } = useTranslation();
  const { language: preferredLang, setLanguage: applyLanguage } = usePreferredLanguage();
  // ── Core State ──
  const [selectedLanguage, setSelectedLanguage] = useState<string>(preferredLang);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  // ── Avatar & Cover ──
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string | null) => void,
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(t("settings_profile.invalid_image"));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t("settings_profile.image_too_large"));
      return;
    }
    const url = URL.createObjectURL(file);
    setter(url);
    toast.success(`${label} ${t("settings_profile.updated")}`);
    e.target.value = "";
  };

  // ── User Profile Data ──
  const [userData, setUserData] = useState(initialUserData);

  // ── Editable Data ──
  const [skillsList, setSkills] = useState<Skill[]>(initialSkills);
  const [experiencesList, setExperiences] = useState<Experience[]>(initialExperiences);
  const [activitiesList, setActivities] = useState<Activity[]>(initialActivities);
  const [interestsList, setInterests] = useState<Interest[]>(initialInterests);
  const [achievementsList, setAchievements] = useState<Achievement[]>(initialAchievements);

  // ── Dialog States ──
  const [skillDialog, setSkillDialog] = useState<{ open: boolean; editing: Skill | null }>({
    open: false,
    editing: null
  });
  const [expDialog, setExpDialog] = useState<{ open: boolean; editing: Experience | null }>({
    open: false,
    editing: null
  });
  const [activityDialog, setActivityDialog] = useState<{ open: boolean; editing: Activity | null }>(
    { open: false, editing: null }
  );
  const [interestDialog, setInterestDialog] = useState<{
    open: boolean;
    editing: Interest | null;
  }>({ open: false, editing: null });
  const [achievementDialog, setAchievementDialog] = useState<{
    open: boolean;
    editing: Achievement | null;
  }>({ open: false, editing: null });
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    name: string;
    onConfirm: () => void;
  }>({ open: false, name: "", onConfirm: () => {} });

  // ── Skill Form State ──
  const [skillForm, setSkillForm] = useState({ name: "", level: 75 });

  // ── Experience Form State ──
  const [expForm, setExpForm] = useState({
    role: "",
    company: "",
    period: "",
    description: "",
    current: false
  });

  // ── Activity Form State ──
  const [activityForm, setActivityForm] = useState({ name: "", role: "", description: "" });

  // ── Interest Form State ──
  const [interestForm, setInterestForm] = useState({ name: "", detail: "" });

  // ── Achievement Form State ──
  const [achievementForm, setAchievementForm] = useState({ title: "", description: "" });

  // ── Profile Form ──
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: userData.name,
      phone: userData.phone,
      email: userData.email,
      role: userData.role,
      company: userData.company,
      location: userData.location,
      website: userData.website,
      bio: userData.bio
    },
    mode: "onChange"
  });

  function onSubmit(data: ProfileFormValues) {
    setUserData((prev) => ({
      ...prev,
      name: data.fullName,
      phone: data.phone || prev.phone,
      email: data.email,
      role: data.role || prev.role,
      company: data.company || prev.company,
      location: data.location || prev.location,
      website: data.website || prev.website,
      bio: data.bio || prev.bio
    }));
    setEditOpen(false);
    toast.success(t("settings_profile.profile_updated"));
  }

  const selectedLang = languages.find((l) => l.code === selectedLanguage);

  // ── Skill CRUD ──
  const openSkillAdd = () => {
    setSkillForm({ name: "", level: 75 });
    setSkillDialog({ open: true, editing: null });
  };
  const openSkillEdit = (s: Skill) => {
    setSkillForm({ name: s.name, level: s.level });
    setSkillDialog({ open: true, editing: s });
  };
  const saveSkill = () => {
    if (!skillForm.name.trim()) return;
    if (skillDialog.editing) {
      setSkills((prev) =>
        prev.map((s) =>
          s.id === skillDialog.editing!.id
            ? { ...s, name: skillForm.name, level: skillForm.level }
            : s
        )
      );
      toast.success(t("settings_profile.skill_edited"));
    } else {
      setSkills((prev) => [
        ...prev,
        {
          id: uid(),
          name: skillForm.name,
          level: skillForm.level,
          color: skillColors[prev.length % skillColors.length]
        }
      ]);
      toast.success(t("settings_profile.skill_added"));
    }
    setSkillDialog({ open: false, editing: null });
  };
  const confirmDeleteSkill = (s: Skill) => {
    setDeleteDialog({
      open: true,
      name: s.name,
      onConfirm: () => {
        setSkills((prev) => prev.filter((x) => x.id !== s.id));
        setDeleteDialog((d) => ({ ...d, open: false }));
        toast.success(t("settings_profile.skill_deleted"));
      }
    });
  };

  // ── Experience CRUD ──
  const openExpAdd = () => {
    setExpForm({ role: "", company: "", period: "", description: "", current: false });
    setExpDialog({ open: true, editing: null });
  };
  const openExpEdit = (e: Experience) => {
    setExpForm({
      role: e.role,
      company: e.company,
      period: e.period,
      description: e.description,
      current: e.current
    });
    setExpDialog({ open: true, editing: e });
  };
  const saveExp = () => {
    if (!expForm.role.trim() || !expForm.company.trim()) return;
    if (expDialog.editing) {
      setExperiences((prev) => {
        let updated = prev.map((e) =>
          e.id === expDialog.editing!.id ? { ...e, ...expForm } : e
        );
        // Si on marque comme actuel, retirer "actuel" des autres
        if (expForm.current) {
          updated = updated.map((e) =>
            e.id !== expDialog.editing!.id ? { ...e, current: false } : e
          );
        }
        // Trier: actuel en premier
        return updated.sort((a, b) => (a.current === b.current ? 0 : a.current ? -1 : 1));
      });
      toast.success(t("settings_profile.experience_edited"));
    } else {
      setExperiences((prev) => {
        let updated = expForm.current
          ? prev.map((e) => ({ ...e, current: false }))
          : prev;
        updated = [{ id: uid(), ...expForm }, ...updated];
        return updated.sort((a, b) => (a.current === b.current ? 0 : a.current ? -1 : 1));
      });
      toast.success(t("settings_profile.experience_added"));
    }
    setExpDialog({ open: false, editing: null });
  };
  const confirmDeleteExp = (e: Experience) => {
    setDeleteDialog({
      open: true,
      name: e.role,
      onConfirm: () => {
        setExperiences((prev) => prev.filter((x) => x.id !== e.id));
        setDeleteDialog((d) => ({ ...d, open: false }));
        toast.success(t("settings_profile.experience_deleted"));
      }
    });
  };

  // ── Activity CRUD ──
  const openActivityAdd = () => {
    setActivityForm({ name: "", role: "", description: "" });
    setActivityDialog({ open: true, editing: null });
  };
  const openActivityEdit = (a: Activity) => {
    setActivityForm({ name: a.name, role: a.role, description: a.description });
    setActivityDialog({ open: true, editing: a });
  };
  const saveActivity = () => {
    if (!activityForm.name.trim()) return;
    if (activityDialog.editing) {
      setActivities((prev) =>
        prev.map((a) =>
          a.id === activityDialog.editing!.id ? { ...a, ...activityForm } : a
        )
      );
      toast.success(t("settings_profile.activity_edited"));
    } else {
      setActivities((prev) => [
        ...prev,
        {
          id: uid(),
          ...activityForm,
          color: activityColors[prev.length % activityColors.length]
        }
      ]);
      toast.success(t("settings_profile.activity_added"));
    }
    setActivityDialog({ open: false, editing: null });
  };
  const confirmDeleteActivity = (a: Activity) => {
    setDeleteDialog({
      open: true,
      name: a.name,
      onConfirm: () => {
        setActivities((prev) => prev.filter((x) => x.id !== a.id));
        setDeleteDialog((d) => ({ ...d, open: false }));
        toast.success(t("settings_profile.activity_deleted"));
      }
    });
  };

  // ── Interest CRUD ──
  const openInterestAdd = () => {
    setInterestForm({ name: "", detail: "" });
    setInterestDialog({ open: true, editing: null });
  };
  const openInterestEdit = (i: Interest) => {
    setInterestForm({ name: i.name, detail: i.detail });
    setInterestDialog({ open: true, editing: i });
  };
  const saveInterest = () => {
    if (!interestForm.name.trim()) return;
    if (interestDialog.editing) {
      setInterests((prev) =>
        prev.map((i) =>
          i.id === interestDialog.editing!.id ? { ...i, ...interestForm } : i
        )
      );
      toast.success(t("settings_profile.interest_edited"));
    } else {
      setInterests((prev) => [...prev, { id: uid(), ...interestForm }]);
      toast.success(t("settings_profile.interest_added"));
    }
    setInterestDialog({ open: false, editing: null });
  };
  const confirmDeleteInterest = (i: Interest) => {
    setDeleteDialog({
      open: true,
      name: i.name,
      onConfirm: () => {
        setInterests((prev) => prev.filter((x) => x.id !== i.id));
        setDeleteDialog((d) => ({ ...d, open: false }));
        toast.success(t("settings_profile.interest_deleted"));
      }
    });
  };

  // ── Achievement CRUD ──
  const openAchievementAdd = () => {
    setAchievementForm({ title: "", description: "" });
    setAchievementDialog({ open: true, editing: null });
  };
  const openAchievementEdit = (a: Achievement) => {
    setAchievementForm({ title: a.title, description: a.description });
    setAchievementDialog({ open: true, editing: a });
  };
  const saveAchievement = () => {
    if (!achievementForm.title.trim()) return;
    if (achievementDialog.editing) {
      setAchievements((prev) =>
        prev.map((a) =>
          a.id === achievementDialog.editing!.id ? { ...a, ...achievementForm } : a
        )
      );
      toast.success(t("settings_profile.achievement_edited"));
    } else {
      setAchievements((prev) => [...prev, { id: uid(), ...achievementForm }]);
      toast.success(t("settings_profile.achievement_added"));
    }
    setAchievementDialog({ open: false, editing: null });
  };
  const confirmDeleteAchievement = (a: Achievement) => {
    setDeleteDialog({
      open: true,
      name: a.title,
      onConfirm: () => {
        setAchievements((prev) => prev.filter((x) => x.id !== a.id));
        setDeleteDialog((d) => ({ ...d, open: false }));
        toast.success(t("settings_profile.achievement_deleted"));
      }
    });
  };

  // ─────────────────────────────────────────────────────────────── RENDER ────

  return (
    <div className="space-y-6">
      {/* ── Delete Confirm (shared) ── */}
      <DeleteConfirm
        open={deleteDialog.open}
        onOpenChange={(v) => setDeleteDialog((d) => ({ ...d, open: v }))}
        itemName={deleteDialog.name}
        onConfirm={deleteDialog.onConfirm}
      />

      {/* ── Skill Dialog ── */}
      <Dialog
        open={skillDialog.open}
        onOpenChange={(v) => setSkillDialog((d) => ({ ...d, open: v }))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {skillDialog.editing ? t("settings_profile.edit_skill") : t("settings_profile.add_skill")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("settings_profile.name")}</label>
              <Input
                placeholder="Ex: React, Photoshop, Management..."
                value={skillForm.name}
                onChange={(e) => setSkillForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">{t("settings_profile.level")}</label>
                <span className="text-muted-foreground text-sm font-medium">{skillForm.level}%</span>
              </div>
              <Slider
                value={[skillForm.level]}
                onValueChange={(v) => setSkillForm((f) => ({ ...f, level: v[0] }))}
                max={100}
                min={5}
                step={5}
              />
              <div className="text-muted-foreground flex justify-between text-xs">
                <span>{t("settings_profile.beginner")}</span>
                <span>{t("settings_profile.intermediate")}</span>
                <span>{t("settings_profile.expert")}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSkillDialog({ open: false, editing: null })}>
              {t("settings_profile.cancel")}
            </Button>
            <Button onClick={saveSkill} disabled={!skillForm.name.trim()}>
              <CheckIcon className="size-4" />
              {skillDialog.editing ? t("settings_profile.edit") : t("settings_profile.add")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Experience Dialog ── */}
      <Dialog
        open={expDialog.open}
        onOpenChange={(v) => setExpDialog((d) => ({ ...d, open: v }))}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {expDialog.editing ? t("settings_profile.edit_experience") : t("settings_profile.add_experience")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("settings_profile.position")}</label>
                <Input
                  placeholder="Ex: Product Manager"
                  value={expForm.role}
                  onChange={(e) => setExpForm((f) => ({ ...f, role: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("settings_profile.company")}</label>
                <Input
                  placeholder="Ex: Google"
                  value={expForm.company}
                  onChange={(e) => setExpForm((f) => ({ ...f, company: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("settings_profile.period")}</label>
                <Input
                  placeholder="Ex: 2022 - Present"
                  value={expForm.period}
                  onChange={(e) => setExpForm((f) => ({ ...f, period: e.target.value }))}
                />
              </div>
              <div className="flex items-end gap-2 pb-0.5">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={expForm.current}
                    onChange={(e) => setExpForm((f) => ({ ...f, current: e.target.checked }))}
                    className="accent-primary size-4 rounded"
                  />
                  {t("settings_profile.current_position")}
                </label>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("settings_profile.description")}</label>
              <Textarea
                rows={2}
                placeholder="Décrivez vos responsabilités..."
                value={expForm.description}
                onChange={(e) => setExpForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExpDialog({ open: false, editing: null })}>
              {t("settings_profile.cancel")}
            </Button>
            <Button onClick={saveExp} disabled={!expForm.role.trim() || !expForm.company.trim()}>
              <CheckIcon className="size-4" />
              {expDialog.editing ? t("settings_profile.edit") : t("settings_profile.add")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Activity Dialog ── */}
      <Dialog
        open={activityDialog.open}
        onOpenChange={(v) => setActivityDialog((d) => ({ ...d, open: v }))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {activityDialog.editing ? t("settings_profile.edit_activity") : t("settings_profile.add_activity")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("settings_profile.association_name")}</label>
              <Input
                placeholder="Ex: Tech Women France"
                value={activityForm.name}
                onChange={(e) => setActivityForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("settings_profile.your_role")}</label>
              <Input
                placeholder="Ex: Membre actif, Co-fondateur..."
                value={activityForm.role}
                onChange={(e) => setActivityForm((f) => ({ ...f, role: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("settings_profile.description")}</label>
              <Textarea
                rows={2}
                placeholder="Décrivez l'association..."
                value={activityForm.description}
                onChange={(e) => setActivityForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setActivityDialog({ open: false, editing: null })}>
              {t("settings_profile.cancel")}
            </Button>
            <Button onClick={saveActivity} disabled={!activityForm.name.trim()}>
              <CheckIcon className="size-4" />
              {activityDialog.editing ? t("settings_profile.edit") : t("settings_profile.add")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Interest Dialog ── */}
      <Dialog
        open={interestDialog.open}
        onOpenChange={(v) => setInterestDialog((d) => ({ ...d, open: v }))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {interestDialog.editing
                ? t("settings_profile.edit_interest")
                : t("settings_profile.add_interest")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("settings_profile.name")}</label>
              <Input
                placeholder="Ex: Yoga, Cuisine, Escalade..."
                value={interestForm.name}
                onChange={(e) => setInterestForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("settings_profile.detail")}</label>
              <Input
                placeholder="Ex: Pratique depuis 3 ans"
                value={interestForm.detail}
                onChange={(e) => setInterestForm((f) => ({ ...f, detail: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setInterestDialog({ open: false, editing: null })}>
              {t("settings_profile.cancel")}
            </Button>
            <Button onClick={saveInterest} disabled={!interestForm.name.trim()}>
              <CheckIcon className="size-4" />
              {interestDialog.editing ? t("settings_profile.edit") : t("settings_profile.add")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Achievement Dialog ── */}
      <Dialog
        open={achievementDialog.open}
        onOpenChange={(v) => setAchievementDialog((d) => ({ ...d, open: v }))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {achievementDialog.editing ? t("settings_profile.edit_achievement") : t("settings_profile.add_achievement")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("settings_profile.title")}</label>
              <Input
                placeholder="Ex: Certification AWS"
                value={achievementForm.title}
                onChange={(e) => setAchievementForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("settings_profile.description")}</label>
              <Input
                placeholder="Ex: Obtenue en juin 2025"
                value={achievementForm.description}
                onChange={(e) =>
                  setAchievementForm((f) => ({ ...f, description: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAchievementDialog({ open: false, editing: null })}>
              {t("settings_profile.cancel")}
            </Button>
            <Button onClick={saveAchievement} disabled={!achievementForm.title.trim()}>
              <CheckIcon className="size-4" />
              {achievementDialog.editing ? t("settings_profile.edit") : t("settings_profile.add")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* ── Header ── */}
      <AnimatedSection>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">{t("settings_profile.profile")}</h3>
            <p className="text-muted-foreground text-sm">
              {t("settings_profile.personal_info")}
            </p>
          </div>
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <Button variant="outline" size="sm" onClick={() => {
              form.reset({
                fullName: userData.name,
                phone: userData.phone,
                email: userData.email,
                role: userData.role,
                company: userData.company,
                location: userData.location,
                website: userData.website,
                bio: userData.bio
              });
              setEditOpen(true);
            }}>
              <PencilIcon className="size-4" />
              {t("settings_profile.edit_profile")}
            </Button>
            <DialogContent className="sm:max-w-xl">
              <DialogHeader>
                <DialogTitle>{t("settings_profile.edit_profile")}</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("settings_profile.full_name")}</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("settings_profile.phone")}</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("settings_profile.position")}</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="company"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("settings_profile.company")}</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("settings_profile.location")}</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="website"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("settings_profile.website")}</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("settings_profile.bio")}</FormLabel>
                        <FormControl>
                          <Textarea rows={3} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                      {t("settings_profile.cancel")}
                    </Button>
                    <Button type="submit">
                      <CheckIcon className="size-4" />
                      {t("settings_profile.save")}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </AnimatedSection>

      {/* ── Hidden file inputs ── */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleImageUpload(e, setAvatarUrl, t("settings_profile.profile_photo"))}
      />
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleImageUpload(e, setCoverUrl, t("settings_profile.cover_photo"))}
      />

      {/* ── Hero Profile Card ── */}
      <AnimatedSection delay={0.05}>
        <Tilt3DCard intensity={4}>
          <Card className="overflow-hidden">
            {/* 3D Cover with parallax */}
            <Cover3D
              coverUrl={coverUrl}
              onUpload={() => coverInputRef.current?.click()}
            />

            <CardContent className="relative -mt-14 pb-6" style={{ transformStyle: "preserve-3d" }}>
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:gap-6">
                {/* 3D Avatar */}
                <Avatar3D
                  avatarUrl={avatarUrl}
                  name={userData.name}
                  onClick={() => avatarInputRef.current?.click()}
                />

              <div className="flex-1 text-center sm:text-left">
                <div className="flex flex-col items-center gap-2 sm:flex-row">
                  {/* Animated name - letter by letter */}
                  <h2 className="text-xl font-bold">
                    {userData.name.split("").map((char, i) => (
                      <motion.span
                        key={i}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 + i * 0.03, type: "spring", stiffness: 300 }}
                        className="inline-block"
                        style={{ display: char === " " ? "inline" : "inline-block" }}>
                        {char === " " ? "\u00A0" : char}
                      </motion.span>
                    ))}
                  </h2>
                  <motion.div
                    initial={{ opacity: 0, scale: 0, rotate: -20 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    transition={{ delay: 0.5, type: "spring", stiffness: 400 }}>
                    <Badge variant="info">Pro</Badge>
                  </motion.div>
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 }}
                    className="flex items-center gap-1.5 text-xs text-emerald-600">
                    <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
                    {t("settings_profile.online")}
                  </motion.span>
                </div>
                {/* Animated role with slide + blur */}
                <motion.p
                  initial={{ opacity: 0, x: -30, filter: "blur(8px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  transition={{ delay: 0.4, duration: 0.5 }}
                  className="text-muted-foreground text-sm">
                  {userData.role}
                </motion.p>
                <motion.p
                  initial={{ opacity: 0, x: -20, filter: "blur(6px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  transition={{ delay: 0.5, duration: 0.5 }}
                  className="text-muted-foreground text-xs">
                  {userData.company} &middot; {userData.location}
                </motion.p>
              </div>

              {/* Animated stats with counting effect */}
              <div className="flex gap-4 sm:gap-6 text-center">
                {[
                  { label: t("settings_profile.projects"), value: userData.stats.projects, delay: 0.3 },
                  { label: t("settings_profile.collabs"), value: userData.stats.collaborators, delay: 0.4 },
                  { label: t("settings_profile.awards"), value: userData.stats.achievements, delay: 0.5 }
                ].map((stat) => (
                  <Tooltip key={stat.label}>
                    <TooltipTrigger asChild>
                      <motion.div
                        className="cursor-default"
                        initial={{ opacity: 0, y: 20, scale: 0.8 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ delay: stat.delay, type: "spring", stiffness: 200 }}
                        whileHover={{ scale: 1.15, y: -2 }}>
                        <motion.p
                          className="text-lg font-bold"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: stat.delay + 0.2 }}>
                          {stat.value}
                        </motion.p>
                        <p className="text-muted-foreground text-xs">{stat.label}</p>
                      </motion.div>
                    </TooltipTrigger>
                    <TooltipContent>{stat.label} {t("settings_profile.total")}</TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </div>

            <Separator className="my-4" />
            <div className="grid grid-cols-1 gap-2 text-sm sm:flex sm:flex-wrap sm:gap-4">
              {[
                { icon: Mail, text: userData.email },
                { icon: Phone, text: userData.phone },
                { icon: MapPin, text: userData.location },
                { icon: Link2, text: userData.website, link: true },
                { icon: Calendar, text: `${t("settings_profile.member_since")} ${userData.joinDate}` }
              ].map((item, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 + i * 0.08 }}
                  whileHover={{ y: -2, color: "hsl(var(--primary))" }}
                  className="text-muted-foreground flex cursor-default items-center gap-1.5 transition-colors">
                  <item.icon className="size-3.5" />
                  {item.link ? (
                    <a href="#" className="hover:text-primary hover:underline">
                      {item.text}
                    </a>
                  ) : (
                    item.text
                  )}
                </motion.span>
              ))}
            </div>
          </CardContent>
          </Card>
        </Tilt3DCard>
      </AnimatedSection>

      {/* ── Tabs ── */}
      <AnimatedSection delay={0.1}>
        <Tabs defaultValue="apercu" className="space-y-4">
          <TabsList className="h-auto w-full flex-wrap gap-1 sm:h-10 sm:w-auto sm:flex-nowrap sm:gap-0">
            <TabsTrigger value="apercu" className="text-xs sm:text-sm">{t("settings_profile.overview")}</TabsTrigger>
            <TabsTrigger value="experience" className="text-xs sm:text-sm">{t("settings_profile.experience")}</TabsTrigger>
            <TabsTrigger value="activites" className="text-xs sm:text-sm">{t("settings_profile.activities")}</TabsTrigger>
            <TabsTrigger value="preferences" className="text-xs sm:text-sm">{t("settings_profile.preferences")}</TabsTrigger>
          </TabsList>

          {/* ── Tab: Aperçu ── */}
          <TabsContent value="apercu">
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="space-y-4 lg:col-span-2">
                {/* Bio */}
                <AnimatedSection delay={0.15}>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <BookOpen className="size-4" /> {t("settings_profile.about")}
                      </CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1.5 text-xs"
                        onClick={() => {
                          form.reset({
                            fullName: userData.name,
                            phone: userData.phone,
                            email: userData.email,
                            role: userData.role,
                            company: userData.company,
                            location: userData.location,
                            website: userData.website,
                            bio: userData.bio
                          });
                          setEditOpen(true);
                        }}>
                        <PencilIcon className="size-3.5" />
                        {t("settings_profile.edit")}
                      </Button>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        {userData.bio}
                      </p>
                    </CardContent>
                  </Card>
                </AnimatedSection>

                {/* Skills */}
                <AnimatedSection delay={0.2}>
                  <Card>
                    <SectionHeader icon={Award} title={t("settings_profile.skills")} onAdd={openSkillAdd} addLabel={t("settings_profile.add")} />
                    <CardContent>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <AnimatePresence mode="popLayout">
                          {skillsList.map((skill, i) => (
                            <motion.div
                              key={skill.id}
                              layout
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.9 }}
                              transition={{ duration: 0.2 }}
                              className="group space-y-1.5">
                              <div className="flex items-center justify-between text-sm">
                                <span className="font-medium">{skill.name}</span>
                                <div className="flex items-center gap-1">
                                  <span className="text-muted-foreground text-xs">
                                    {skill.level}%
                                  </span>
                                  <ItemActions
                                    onEdit={() => openSkillEdit(skill)}
                                    onDelete={() => confirmDeleteSkill(skill)}
                                  />
                                </div>
                              </div>
                              <Progress
                                value={skill.level}
                                className="h-2"
                                indicatorColor={skill.color}
                              />
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>
                      {skillsList.length === 0 && (
                        <button
                          onClick={openSkillAdd}
                          className="text-muted-foreground hover:text-foreground hover:border-primary/30 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-6 text-sm transition-colors">
                          <Plus className="size-4" />
                          {t("settings_profile.add_first_skill")}
                        </button>
                      )}
                    </CardContent>
                  </Card>
                </AnimatedSection>

                {/* Achievements */}
                <AnimatedSection delay={0.25}>
                  <Card>
                    <SectionHeader icon={Trophy} title={t("settings_profile.achievements")} onAdd={openAchievementAdd} addLabel={t("settings_profile.add")} />
                    <CardContent>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <AnimatePresence mode="popLayout">
                          {achievementsList.map((item) => (
                            <motion.div
                              key={item.id}
                              layout
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.9 }}
                              whileHover={{ y: -2 }}
                              transition={{ type: "spring", stiffness: 400 }}
                              className="group relative flex flex-col items-center gap-2 rounded-lg border p-4 text-center transition-colors hover:border-primary/30 hover:bg-primary/5">
                              <div className="absolute top-2 right-2">
                                <ItemActions
                                  onEdit={() => openAchievementEdit(item)}
                                  onDelete={() => confirmDeleteAchievement(item)}
                                />
                              </div>
                              <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-full">
                                <Trophy className="size-5" />
                              </div>
                              <p className="text-sm font-medium">{item.title}</p>
                              <p className="text-muted-foreground text-xs">{item.description}</p>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>
                      {achievementsList.length === 0 && (
                        <button
                          onClick={openAchievementAdd}
                          className="text-muted-foreground hover:text-foreground hover:border-primary/30 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-6 text-sm transition-colors">
                          <Plus className="size-4" />
                          {t("settings_profile.add_first_achievement")}
                        </button>
                      )}
                    </CardContent>
                  </Card>
                </AnimatedSection>
              </div>

              {/* Right Column */}
              <div className="space-y-4">
                {/* Interests */}
                <AnimatedSection delay={0.15}>
                  <Card>
                    <SectionHeader icon={Heart} title={t("settings_profile.interests")} onAdd={openInterestAdd} addLabel={t("settings_profile.add")} />
                    <CardContent>
                      <div className="grid grid-cols-2 gap-2">
                        <AnimatePresence mode="popLayout">
                          {interestsList.map((item) => (
                            <motion.div
                              key={item.id}
                              layout
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.9 }}
                              className="group relative">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="flex cursor-default items-center gap-2 rounded-lg border p-2.5 pr-8 transition-colors hover:bg-muted">
                                    <div className="text-primary">
                                      <Sparkles className="size-4" />
                                    </div>
                                    <span className="text-xs font-medium">{item.name}</span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>{item.detail}</TooltipContent>
                              </Tooltip>
                              <div className="absolute top-1 right-1">
                                <ItemActions
                                  onEdit={() => openInterestEdit(item)}
                                  onDelete={() => confirmDeleteInterest(item)}
                                />
                              </div>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>
                      {interestsList.length === 0 && (
                        <button
                          onClick={openInterestAdd}
                          className="text-muted-foreground hover:text-foreground hover:border-primary/30 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-6 text-sm transition-colors">
                          <Plus className="size-4" />
                          {t("settings_profile.add_interest")}
                        </button>
                      )}
                    </CardContent>
                  </Card>
                </AnimatedSection>

                {/* Associations */}
                <AnimatedSection delay={0.2}>
                  <Card>
                    <SectionHeader icon={Users} title={t("settings_profile.associations")} onAdd={openActivityAdd} addLabel={t("settings_profile.add")} />
                    <CardContent className="space-y-1">
                      <AnimatePresence mode="popLayout">
                        {activitiesList.map((item) => (
                          <motion.div
                            key={item.id}
                            layout
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            className="group flex items-start gap-3 rounded-lg p-2 transition-colors hover:bg-muted">
                            <div
                              className={cn(
                                "flex size-8 shrink-0 items-center justify-center rounded-lg",
                                item.color
                              )}>
                              <Users className="size-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium">{item.name}</p>
                              <p className="text-muted-foreground text-xs">{item.role}</p>
                              <p className="text-muted-foreground mt-0.5 text-[11px]">
                                {item.description}
                              </p>
                            </div>
                            <ItemActions
                              onEdit={() => openActivityEdit(item)}
                              onDelete={() => confirmDeleteActivity(item)}
                            />
                          </motion.div>
                        ))}
                      </AnimatePresence>
                      {activitiesList.length === 0 && (
                        <button
                          onClick={openActivityAdd}
                          className="text-muted-foreground hover:text-foreground hover:border-primary/30 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-6 text-sm transition-colors">
                          <Plus className="size-4" />
                          {t("settings_profile.add_activity")}
                        </button>
                      )}
                    </CardContent>
                  </Card>
                </AnimatedSection>
              </div>
            </div>
          </TabsContent>

          {/* ── Tab: Expérience ── */}
          <TabsContent value="experience">
            <AnimatedSection>
              <Card>
                <SectionHeader icon={Briefcase} title={t("settings_profile.career_path")} onAdd={openExpAdd} addLabel={t("settings_profile.add")} />
                <CardContent>
                  <div className="relative space-y-6 pl-6 before:absolute before:left-[9px] before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-border">
                    <AnimatePresence mode="popLayout">
                      {experiencesList.map((exp, i) => (
                        <motion.div
                          key={exp.id}
                          layout
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          transition={{ delay: i * 0.1 }}
                          className="group relative">
                          <div
                            className={cn(
                              "absolute -left-6 top-1.5 size-[18px] rounded-full border-2 border-background",
                              exp.current ? "bg-primary" : "bg-muted-foreground/30"
                            )}
                          />
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold">{exp.role}</h4>
                              {exp.current && (
                                <Badge variant="success" className="text-[10px]">
                                  {t("settings_profile.current")}
                                </Badge>
                              )}
                              <ItemActions
                                onEdit={() => openExpEdit(exp)}
                                onDelete={() => confirmDeleteExp(exp)}
                              />
                            </div>
                            <p className="text-primary text-sm font-medium">{exp.company}</p>
                            <p className="text-muted-foreground text-xs">{exp.period}</p>
                            <p className="text-muted-foreground mt-1 text-sm">{exp.description}</p>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                  {experiencesList.length === 0 && (
                    <button
                      onClick={openExpAdd}
                      className="text-muted-foreground hover:text-foreground hover:border-primary/30 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-8 text-sm transition-colors">
                      <Plus className="size-4" />
                      {t("settings_profile.add_first_experience")}
                    </button>
                  )}
                </CardContent>
              </Card>
            </AnimatedSection>
          </TabsContent>

          {/* ── Tab: Activités ── */}
          <TabsContent value="activites">
            <div className="space-y-6">
              {/* Associations */}
              <Card>
                <SectionHeader icon={Users} title={t("settings_profile.associations_engagements")} onAdd={openActivityAdd} addLabel={t("settings_profile.add")} />
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <AnimatePresence mode="popLayout">
                      {activitiesList.map((item) => (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          whileHover={{ y: -4 }}
                          transition={{ type: "spring", stiffness: 300 }}>
                          <Card className="group relative h-full transition-shadow hover:shadow-md">
                            <div className="absolute top-2 right-2">
                              <ItemActions
                                onEdit={() => openActivityEdit(item)}
                                onDelete={() => confirmDeleteActivity(item)}
                              />
                            </div>
                            <CardContent className="flex flex-col items-center gap-3 pt-6 text-center">
                              <div
                                className={cn(
                                  "flex size-12 items-center justify-center rounded-xl",
                                  item.color
                                )}>
                                <Users className="size-6" />
                              </div>
                              <div>
                                <p className="font-semibold">{item.name}</p>
                                <Badge variant="outline" className="mt-1">
                                  {item.role}
                                </Badge>
                              </div>
                              <p className="text-muted-foreground text-sm">{item.description}</p>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                  {activitiesList.length === 0 && (
                    <button
                      onClick={openActivityAdd}
                      className="text-muted-foreground hover:text-foreground hover:border-primary/30 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-8 text-sm transition-colors">
                      <Plus className="size-4" />
                      {t("settings_profile.add_activity")}
                    </button>
                  )}
                </CardContent>
              </Card>

              {/* Interests */}
              <Card>
                <SectionHeader icon={Heart} title={t("settings_profile.interests")} onAdd={openInterestAdd} addLabel={t("settings_profile.add")} />
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <AnimatePresence mode="popLayout">
                      {interestsList.map((item) => (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          whileHover={{ y: -4 }}
                          transition={{ type: "spring", stiffness: 300 }}>
                          <Card className="group relative h-full transition-shadow hover:shadow-md">
                            <div className="absolute top-2 right-2">
                              <ItemActions
                                onEdit={() => openInterestEdit(item)}
                                onDelete={() => confirmDeleteInterest(item)}
                              />
                            </div>
                            <CardContent className="flex items-center gap-4 py-4">
                              <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                                <Sparkles className="size-5" />
                              </div>
                              <div>
                                <p className="text-sm font-semibold">{item.name}</p>
                                <p className="text-muted-foreground text-xs">{item.detail}</p>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                  {interestsList.length === 0 && (
                    <button
                      onClick={openInterestAdd}
                      className="text-muted-foreground hover:text-foreground hover:border-primary/30 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-8 text-sm transition-colors">
                      <Plus className="size-4" />
                      {t("settings_profile.add_interest")}
                    </button>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ── Tab: Préférences ── */}
          <TabsContent value="preferences">
            <AnimatedSection>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Globe className="size-4" /> {t("settings_profile.languages")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Popover open={languageOpen} onOpenChange={setLanguageOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={languageOpen}
                        className="w-full justify-between h-10 sm:w-[320px]"
                        type="button">
                        {selectedLang ? (
                          <span className="flex items-center gap-2.5">
                            <FlagImage country={selectedLang.country} />
                            <span className="font-medium">{selectedLang.code.toUpperCase()}</span>
                            <span className="text-muted-foreground">{selectedLang.label}</span>
                          </span>
                        ) : (
                          <span className="flex items-center gap-2 text-muted-foreground">
                            <Globe className="size-4" />
                            {t("settings_profile.search_language")}
                          </span>
                        )}
                        <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[320px] p-0" align="start">
                      <Command>
                        <CommandInput placeholder={t("settings_profile.search_language")} />
                        <CommandList>
                          <CommandEmpty>{t("settings_profile.no_language_found")}</CommandEmpty>
                          <CommandGroup>
                            {languages.map((lang) => (
                              <CommandItem
                                key={lang.code}
                                value={`${lang.code} ${lang.label}`}
                                onSelect={() => {
                                  setSelectedLanguage(lang.code);
                                  setLanguageOpen(false);
                                }}
                                className="flex items-center gap-2.5 cursor-pointer">
                                <FlagImage country={lang.country} />
                                <span className="font-medium text-sm">
                                  {lang.code.toUpperCase()}
                                </span>
                                <span className="text-muted-foreground text-sm">{lang.label}</span>
                                {selectedLanguage === lang.code && (
                                  <CheckIcon className="ml-auto size-4 text-primary" />
                                )}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  <div className="mt-6">
                    <Button
                      onClick={() => {
                        toast.success(t("settings_profile.profile_updated"));
                        if (selectedLanguage !== preferredLang) {
                          applyLanguage(selectedLanguage);
                        }
                      }}
                      type="button">
                      <CheckIcon className="size-4" />
                      {t("settings_profile.save")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </AnimatedSection>
          </TabsContent>
        </Tabs>
      </AnimatedSection>
    </div>
  );
}
