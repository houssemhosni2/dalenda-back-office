"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";
import { useLocalePath } from "@/hooks/use-locale";
import { BookOpen, Clock, Filter, GraduationCap, Plus, Search, Star, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ── Data ──

export interface Formation {
  id: string;
  title: string;
  description: string;
  image: string;
  category: string;
  level: "Debutant" | "Intermediaire" | "Avance";
  duration: string;
  lessons: number;
  students: number;
  rating: number;
  instructor: string;
  instructorAvatar: string;
  progress: number;
  tags: string[];
}

const defaultFormations: Formation[] = [
  {
    id: "f1",
    title: "Introduction a React",
    description: "Apprenez les bases de React, les composants, le state et les hooks pour creer des interfaces modernes.",
    image: "/images/tech/react.svg",
    category: "Developpement Web",
    level: "Debutant",
    duration: "12h",
    lessons: 24,
    students: 1250,
    rating: 4.8,
    instructor: "Sarah Martin",
    instructorAvatar: "https://i.pravatar.cc/150?img=5",
    progress: 60,
    tags: ["React", "JavaScript", "Frontend"],
  },
  {
    id: "f2",
    title: "Machine Learning avec Python",
    description: "Decouvrez les algorithmes de ML, le traitement de donnees et les modeles predictifs avec Python et scikit-learn.",
    image: "/images/tech/angular.svg",
    category: "Data Science",
    level: "Intermediaire",
    duration: "20h",
    lessons: 36,
    students: 890,
    rating: 4.6,
    instructor: "Ahmed Benali",
    instructorAvatar: "https://i.pravatar.cc/150?img=12",
    progress: 25,
    tags: ["Python", "ML", "Data"],
  },
  {
    id: "f3",
    title: "Design UX/UI Avance",
    description: "Maitrisez les principes de design d'interface, le prototypage et les tests utilisateurs pour creer des experiences exceptionnelles.",
    image: "/images/tech/css.svg",
    category: "Design",
    level: "Avance",
    duration: "16h",
    lessons: 28,
    students: 650,
    rating: 4.9,
    instructor: "Marie Dupont",
    instructorAvatar: "https://i.pravatar.cc/150?img=9",
    progress: 0,
    tags: ["Figma", "UX", "UI"],
  },
  {
    id: "f4",
    title: "Vue.js 3 - Le Guide Complet",
    description: "Apprenez Vue.js 3 de A a Z : Composition API, Pinia, Vue Router et deploiement en production.",
    image: "/images/tech/vue.svg",
    category: "Developpement Web",
    level: "Intermediaire",
    duration: "18h",
    lessons: 32,
    students: 720,
    rating: 4.7,
    instructor: "Lucas Bernard",
    instructorAvatar: "https://i.pravatar.cc/150?img=15",
    progress: 0,
    tags: ["Vue.js", "JavaScript", "Frontend"],
  },
  {
    id: "f5",
    title: "Python pour Debutants",
    description: "Premiers pas en programmation avec Python : syntaxe, structures de donnees, fonctions et projets pratiques.",
    image: "/images/tech/html.svg",
    category: "Programmation",
    level: "Debutant",
    duration: "10h",
    lessons: 20,
    students: 2100,
    rating: 4.5,
    instructor: "Emma Richard",
    instructorAvatar: "https://i.pravatar.cc/150?img=20",
    progress: 100,
    tags: ["Python", "Programmation"],
  },
  {
    id: "f6",
    title: "Svelte - Framework Moderne",
    description: "Decouvrez Svelte, le framework compile qui offre des performances exceptionnelles et une syntaxe intuitive.",
    image: "/images/tech/svelte.svg",
    category: "Developpement Web",
    level: "Intermediaire",
    duration: "14h",
    lessons: 26,
    students: 430,
    rating: 4.8,
    instructor: "Thomas Leroy",
    instructorAvatar: "https://i.pravatar.cc/150?img=33",
    progress: 0,
    tags: ["Svelte", "JavaScript", "Frontend"],
  },
  {
    id: "f7",
    title: "Marketing Digital",
    description: "Strategies SEO, publicite en ligne, reseaux sociaux et analytics pour developper votre presence digitale.",
    image: "/images/tech/angular.svg",
    category: "Marketing",
    level: "Debutant",
    duration: "8h",
    lessons: 16,
    students: 1800,
    rating: 4.3,
    instructor: "Julie Moreau",
    instructorAvatar: "https://i.pravatar.cc/150?img=25",
    progress: 0,
    tags: ["SEO", "Ads", "Social Media"],
  },
  {
    id: "f8",
    title: "TypeScript Avance",
    description: "Types generiques, decorateurs, patterns avances et integration avec React/Node pour un code robuste.",
    image: "/images/tech/react.svg",
    category: "Programmation",
    level: "Avance",
    duration: "15h",
    lessons: 30,
    students: 560,
    rating: 4.7,
    instructor: "Nicolas Petit",
    instructorAvatar: "https://i.pravatar.cc/150?img=8",
    progress: 10,
    tags: ["TypeScript", "JavaScript"],
  },
];

const categoryOptions = ["Developpement Web", "Data Science", "Design", "Programmation", "Marketing"];
const levels: ("Tous" | Formation["level"])[] = ["Tous", "Debutant", "Intermediaire", "Avance"];

const levelColors: Record<string, string> = {
  Debutant: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  Intermediaire: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  Avance: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

export default function FormationsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const localePath = useLocalePath();
  const [formations, setFormations] = useState<Formation[]>(defaultFormations);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tous");
  const [selectedLevel, setSelectedLevel] = useState<string>("Tous");

  // Create dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newLevel, setNewLevel] = useState<Formation["level"]>("Debutant");
  const [newTags, setNewTags] = useState("");

  const categories = ["Tous", ...Array.from(new Set(formations.map((f) => f.category)))];

  const filtered = formations.filter((f) => {
    const matchSearch =
      f.title.toLowerCase().includes(search.toLowerCase()) ||
      f.description.toLowerCase().includes(search.toLowerCase()) ||
      f.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));
    const matchCategory = selectedCategory === "Tous" || f.category === selectedCategory;
    const matchLevel = selectedLevel === "Tous" || f.level === selectedLevel;
    return matchSearch && matchCategory && matchLevel;
  });

  const inProgress = formations.filter((f) => f.progress > 0 && f.progress < 100);
  const completed = formations.filter((f) => f.progress === 100);

  const handleStart = (id: string) => {
    setFormations((prev) =>
      prev.map((f) =>
        f.id === id && f.progress === 0
          ? { ...f, progress: 5, students: f.students + 1 }
          : f
      )
    );
    toast.success(t("formations.started"));
    router.push(localePath(`/dashboard/academy/formations/${id}`));
  };

  const handleContinue = (id: string) => {
    router.push(localePath(`/dashboard/academy/formations/${id}`));
  };

  const handleCreate = () => {
    if (!newTitle.trim() || !newCategory) {
      toast.error(t("formations.required_fields"));
      return;
    }
    // Auto-calculate: 10 default lessons, ~20min each
    const autoLessons = 10;
    const autoDuration = `${Math.ceil((autoLessons * 20) / 60)}h`;
    const newFormation: Formation = {
      id: `f${Date.now()}`,
      title: newTitle.trim(),
      description: newDescription.trim(),
      image: "/images/tech/react.svg",
      category: newCategory,
      level: newLevel,
      duration: autoDuration,
      lessons: autoLessons,
      students: 0,
      rating: 0,
      instructor: "Vous",
      instructorAvatar: "https://i.pravatar.cc/150?img=19",
      progress: 0,
      tags: newTags.split(",").map((t) => t.trim()).filter(Boolean),
    };
    setFormations((prev) => [newFormation, ...prev]);
    setCreateOpen(false);
    setNewTitle("");
    setNewDescription("");
    setNewCategory("");
    setNewLevel("Debutant");
    setNewTags("");
    toast.success(t("formations.created_success"));
    // Navigate to detail page in edit mode for customization
    router.push(localePath(`/dashboard/academy/formations/${newFormation.id}?edit=true`));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("formations.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("formations.subtitle")}</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" />
          {t("formations.create")}
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="bg-primary/10 flex size-10 items-center justify-center rounded-lg">
              <BookOpen className="text-primary size-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{formations.length}</p>
              <p className="text-muted-foreground text-xs">{t("formations.title")}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-yellow-100 dark:bg-yellow-900/30">
              <Clock className="size-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{inProgress.length}</p>
              <p className="text-muted-foreground text-xs">{t("formations.in_progress")}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
              <GraduationCap className="size-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{completed.length}</p>
              <p className="text-muted-foreground text-xs">{t("formations.completed")}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <Users className="size-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{formations.reduce((sum, f) => sum + f.students, 0).toLocaleString()}</p>
              <p className="text-muted-foreground text-xs">{t("formations.learners")}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
          <Input
            className="pl-9"
            placeholder={t("formations.search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const categoryLabels: Record<string, string> = {
              "Tous": t("formations.all"),
              "Developpement Web": t("formations.web_dev"),
              "Data Science": t("formations.data_science"),
              "Design": t("formations.design"),
              "Programmation": t("formations.programming"),
              "Marketing": t("formations.marketing"),
            };
            return (
              <Button
                key={cat}
                variant={selectedCategory === cat ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(cat)}>
                {categoryLabels[cat] ?? cat}
              </Button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <Filter className="text-muted-foreground mt-1 size-4" />
          {levels.map((lvl) => {
            const levelLabels: Record<string, string> = {
              "Tous": t("formations.all"),
              "Debutant": t("formations.beginner"),
              "Intermediaire": t("formations.intermediate"),
              "Avance": t("formations.advanced"),
            };
            return (
              <Button
                key={lvl}
                variant={selectedLevel === lvl ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedLevel(lvl)}>
                {levelLabels[lvl] ?? lvl}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Formations grid */}
      {filtered.length === 0 ? (
        <div className="text-muted-foreground py-12 text-center text-sm">
          {t("formations.no_results")}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((formation) => (
            <Card
              key={formation.id}
              className="group cursor-pointer overflow-hidden transition-shadow hover:shadow-lg"
              onClick={() => formation.progress > 0 ? handleContinue(formation.id) : undefined}>
              {/* Image */}
              <div className="bg-muted flex h-40 items-center justify-center p-6">
                <img
                  src={formation.image}
                  alt={formation.title}
                  className="h-16 w-16 object-contain transition-transform group-hover:scale-110"
                />
              </div>

              <CardContent className="space-y-3 p-4">
                {/* Category + Level */}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-xs">{formation.category}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", levelColors[formation.level])}>
                    {{ Debutant: t("formations.beginner"), Intermediaire: t("formations.intermediate"), Avance: t("formations.advanced") }[formation.level]}
                  </span>
                </div>

                {/* Title */}
                <h3 className="line-clamp-2 text-sm font-semibold leading-tight">{formation.title}</h3>

                {/* Description */}
                <p className="text-muted-foreground line-clamp-2 text-xs">{formation.description}</p>

                {/* Tags */}
                <div className="flex flex-wrap gap-1">
                  {formation.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-[10px]">
                      {tag}
                    </Badge>
                  ))}
                </div>

                {/* Meta */}
                <div className="text-muted-foreground flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1">
                    <Clock className="size-3" />
                    {formation.duration}
                  </span>
                  <span className="flex items-center gap-1">
                    <BookOpen className="size-3" />
                    {formation.lessons} {t("formations.lessons")}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="size-3" />
                    {formation.students}
                  </span>
                </div>

                {/* Rating */}
                {formation.rating > 0 && (
                  <div className="flex items-center gap-1">
                    <Star className="size-3.5 fill-yellow-500 text-yellow-500" />
                    <span className="text-xs font-medium">{formation.rating}</span>
                    <span className="text-muted-foreground text-xs">({formation.students} {t("formations.reviews")})</span>
                  </div>
                )}

                {/* Progress or CTA */}
                {formation.progress > 0 ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">
                        {formation.progress === 100 ? t("formations.completed_status") : t("formations.in_progress_status")}
                      </span>
                      <span className="text-muted-foreground text-xs">{formation.progress}%</span>
                    </div>
                    <Progress value={formation.progress} className="h-1.5" />
                    <Button
                      size="sm"
                      className="mt-1 w-full"
                      variant={formation.progress === 100 ? "outline" : "default"}
                      onClick={(e) => { e.stopPropagation(); handleContinue(formation.id); }}>
                      {formation.progress === 100 ? t("formations.review") : t("formations.continue")}
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    className="w-full"
                    variant="outline"
                    onClick={(e) => { e.stopPropagation(); handleStart(formation.id); }}>
                    {t("formations.start")}
                  </Button>
                )}

                {/* Instructor */}
                <div className="flex items-center gap-2 border-t pt-3">
                  <img src={formation.instructorAvatar} alt={formation.instructor} className="size-6 rounded-full object-cover" />
                  <span className="text-muted-foreground text-xs">{formation.instructor}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Formation Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("formations.create_title")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t("formations.title_field")} *</Label>
              <Input
                placeholder={t("formations.title_placeholder")}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("formations.description")}</Label>
              <Textarea
                placeholder={t("formations.description_placeholder")}
                className="min-h-20 resize-none"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t("formations.category")} *</Label>
                <Select value={newCategory} onValueChange={setNewCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("formations.choose")} />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t("formations.level")}</Label>
                <Select value={newLevel} onValueChange={(v) => setNewLevel(v as Formation["level"])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Debutant">{t("formations.beginner")}</SelectItem>
                    <SelectItem value="Intermediaire">{t("formations.intermediate")}</SelectItem>
                    <SelectItem value="Avance">{t("formations.advanced")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t("formations.tags")}</Label>
              <Input
                placeholder={t("formations.tags_placeholder")}
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>{t("formations.cancel")}</Button>
              <Button onClick={handleCreate}>{t("formations.create")}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
