"use client";

import { use, useState, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocalePath } from "@/hooks/use-locale";
import { ArrowLeft, BookOpen, CheckCircle2, Circle, Clock, Download, Edit3, FileText, GraduationCap, ImageIcon, Play, Plus, Save, Star, Trash2, Upload, Users, Video, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

// ── Types ──

interface Lesson {
  id: string;
  title: string;
  duration: string;
  completed: boolean;
  type: "video" | "file" | "text";
  description?: string;
  videoUrl?: string;
  fileUrl?: string;
  fileName?: string;
}

interface Chapter {
  id: string;
  title: string;
  lessons: Lesson[];
}

interface FormationMeta {
  title: string;
  description: string;
  image: string;
  category: string;
  level: string;
  students: number;
  rating: number;
  instructor: string;
  instructorAvatar: string;
  tags: string[];
}

// ── Formation data ──

const formationDetails: Record<string, { chapters: Chapter[] }> = {
  f1: {
    chapters: [
      {
        id: "ch1", title: "Les bases de React", lessons: [
          { id: "l1", title: "Introduction et installation", duration: "15min", completed: true, type: "video", description: "Decouvrez React et configurez votre environnement de developpement avec Create React App et Vite.", videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" },
          { id: "l2", title: "JSX et les composants", duration: "25min", completed: true, type: "video", description: "Apprenez la syntaxe JSX et comment creer vos premiers composants React.", videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" },
          { id: "l3", title: "Guide des Props", duration: "10min", completed: true, type: "file", description: "Document PDF resumant les bonnes pratiques pour passer des props entre composants.", fileName: "guide-props-react.pdf", fileUrl: "#" },
          { id: "l4", title: "Props et communication", duration: "20min", completed: true, type: "video", description: "Comprenez le flux de donnees unidirectionnel et la communication parent-enfant.", videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" },
          { id: "l5", title: "Le State avec useState", duration: "30min", completed: false, type: "video", description: "Maitrisez le hook useState pour gerer l'etat local de vos composants.", videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" },
          { id: "l6", title: "Exercices Chapitre 1", duration: "5min", completed: false, type: "file", description: "Fichier d'exercices pratiques pour le chapitre 1.", fileName: "exercices-ch1.zip", fileUrl: "#" },
        ]
      },
      {
        id: "ch2", title: "Hooks avances", lessons: [
          { id: "l7", title: "useEffect et cycle de vie", duration: "25min", completed: false, type: "video", description: "Gerez les effets de bord et le cycle de vie des composants avec useEffect.", videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" },
          { id: "l8", title: "useContext et Provider", duration: "20min", completed: false, type: "video", description: "Partagez des donnees globalement sans prop drilling grace au Context API.", videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" },
          { id: "l9", title: "Memo sur les Hooks", duration: "8min", completed: false, type: "text", description: "Les Hooks sont des fonctions qui permettent d'utiliser le state et d'autres fonctionnalites de React dans des composants fonctionnels.\n\n**Regles des Hooks :**\n- Appelez les Hooks uniquement au niveau superieur\n- Appelez les Hooks uniquement depuis des composants React\n- Les noms des Hooks commencent toujours par 'use'\n\n**Hooks les plus utilises :**\n1. useState - gestion de l'etat local\n2. useEffect - effets de bord\n3. useContext - acces au contexte\n4. useReducer - gestion d'etat complexe\n5. useMemo / useCallback - optimisation" },
          { id: "l10", title: "useReducer", duration: "30min", completed: false, type: "video", description: "Gerez des etats complexes avec useReducer comme alternative a useState.", videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" },
          { id: "l11", title: "Custom Hooks", duration: "25min", completed: false, type: "video", description: "Creez vos propres hooks reutilisables pour abstraire la logique metier.", videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" },
        ]
      },
      {
        id: "ch3", title: "Projet pratique", lessons: [
          { id: "l12", title: "Architecture du projet", duration: "20min", completed: false, type: "video", description: "Planifiez et structurez un projet React professionnel.", videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" },
          { id: "l13", title: "Cahier des charges", duration: "5min", completed: false, type: "file", description: "Document decrivant les specifications du projet final.", fileName: "cahier-des-charges.pdf", fileUrl: "#" },
          { id: "l14", title: "Implementation des features", duration: "40min", completed: false, type: "video", description: "Implementez les fonctionnalites principales du projet etape par etape.", videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" },
          { id: "l15", title: "Tests et deploiement", duration: "30min", completed: false, type: "video", description: "Ecrivez des tests unitaires et deployez votre application.", videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" },
        ]
      },
    ],
  },
};

function generateChapters(lessonCount: number): Chapter[] {
  const chapCount = Math.max(2, Math.ceil(lessonCount / 5));
  const chapters: Chapter[] = [];
  let lessonIdx = 0;
  const types: Array<"video" | "file" | "text"> = ["video", "video", "video", "file", "text"];
  for (let i = 0; i < chapCount; i++) {
    const lessonsInChap = Math.min(5, lessonCount - lessonIdx);
    const chLessons: Lesson[] = [];
    for (let j = 0; j < lessonsInChap; j++) {
      lessonIdx++;
      const type = types[j % types.length];
      chLessons.push({
        id: `l${lessonIdx}`,
        title: `Lecon ${lessonIdx}`,
        duration: `${15 + Math.floor(Math.random() * 20)}min`,
        completed: false,
        type,
        description: type === "text"
          ? "Contenu textuel de la lecon avec des notes et explications detaillees."
          : type === "file"
          ? "Fichier de ressources pour cette lecon."
          : "Video de cours pour cette lecon.",
        ...(type === "video" && { videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4" }),
        ...(type === "file" && { fileName: `ressource-lecon-${lessonIdx}.pdf`, fileUrl: "#" }),
      });
    }
    chapters.push({ id: `ch${i + 1}`, title: `Chapitre ${i + 1}`, lessons: chLessons });
  }
  return chapters;
}

const formationMetaData: Record<string, FormationMeta> = {
  f1: { title: "Introduction a React", description: "Apprenez les bases de React, les composants, le state et les hooks pour creer des interfaces modernes.", image: "/images/tech/react.svg", category: "Developpement Web", level: "Debutant", students: 1250, rating: 4.8, instructor: "Sarah Martin", instructorAvatar: "https://i.pravatar.cc/150?img=5", tags: ["React", "JavaScript", "Frontend"] },
  f2: { title: "Machine Learning avec Python", description: "Decouvrez les algorithmes de ML, le traitement de donnees et les modeles predictifs.", image: "/images/tech/angular.svg", category: "Data Science", level: "Intermediaire", students: 890, rating: 4.6, instructor: "Ahmed Benali", instructorAvatar: "https://i.pravatar.cc/150?img=12", tags: ["Python", "ML", "Data"] },
  f3: { title: "Design UX/UI Avance", description: "Maitrisez les principes de design d'interface et le prototypage.", image: "/images/tech/css.svg", category: "Design", level: "Avance", students: 650, rating: 4.9, instructor: "Marie Dupont", instructorAvatar: "https://i.pravatar.cc/150?img=9", tags: ["Figma", "UX", "UI"] },
  f4: { title: "Vue.js 3 - Le Guide Complet", description: "Apprenez Vue.js 3 de A a Z.", image: "/images/tech/vue.svg", category: "Developpement Web", level: "Intermediaire", students: 720, rating: 4.7, instructor: "Lucas Bernard", instructorAvatar: "https://i.pravatar.cc/150?img=15", tags: ["Vue.js", "JavaScript"] },
  f5: { title: "Python pour Debutants", description: "Premiers pas en programmation avec Python.", image: "/images/tech/html.svg", category: "Programmation", level: "Debutant", students: 2100, rating: 4.5, instructor: "Emma Richard", instructorAvatar: "https://i.pravatar.cc/150?img=20", tags: ["Python"] },
  f6: { title: "Svelte - Framework Moderne", description: "Decouvrez Svelte et ses performances exceptionnelles.", image: "/images/tech/svelte.svg", category: "Developpement Web", level: "Intermediaire", students: 430, rating: 4.8, instructor: "Thomas Leroy", instructorAvatar: "https://i.pravatar.cc/150?img=33", tags: ["Svelte", "JavaScript"] },
  f7: { title: "Marketing Digital", description: "Strategies SEO, publicite en ligne et reseaux sociaux.", image: "/images/tech/angular.svg", category: "Marketing", level: "Debutant", students: 1800, rating: 4.3, instructor: "Julie Moreau", instructorAvatar: "https://i.pravatar.cc/150?img=25", tags: ["SEO", "Ads"] },
  f8: { title: "TypeScript Avance", description: "Types generiques, decorateurs et patterns avances.", image: "/images/tech/react.svg", category: "Programmation", level: "Avance", students: 560, rating: 4.7, instructor: "Nicolas Petit", instructorAvatar: "https://i.pravatar.cc/150?img=8", tags: ["TypeScript"] },
};

const levelColors: Record<string, string> = {
  Debutant: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  Intermediaire: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  Avance: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

const typeIcon = {
  video: Video,
  file: FileText,
  text: BookOpen,
};

const typeLabel = {
  video: "Video",
  file: "Fichier",
  text: "Texte",
};

function parseDuration(d: string): number {
  const match = d.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
}

function formatTotalDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h${m}min` : `${h}h`;
}

function nextId(prefix: string) {
  return `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export default function FormationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const localePath = useLocalePath();
  const searchParams = useSearchParams();
  const isNew = searchParams.get("edit") === "true";

  // For unknown formations (newly created), generate a default meta
  const staticMeta = formationMetaData[id];
  const defaultMeta: FormationMeta = staticMeta || {
    title: "Nouvelle formation",
    description: "",
    image: "/images/tech/react.svg",
    category: "Programmation",
    level: "Debutant",
    students: 0,
    rating: 0,
    instructor: "Vous",
    instructorAvatar: "https://i.pravatar.cc/150?img=19",
    tags: [],
  };

  const initialChapters = formationDetails[id]?.chapters || (isNew ? [{ id: "ch1", title: "Chapitre 1", lessons: [] }] : generateChapters(10));
  const [chapters, setChapters] = useState<Chapter[]>(initialChapters);
  const [meta, setMeta] = useState<FormationMeta>(defaultMeta);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(isNew);

  // Edit lesson dialog
  const [editLessonOpen, setEditLessonOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<{ chapterId: string; lesson: Lesson } | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editType, setEditType] = useState<"video" | "file" | "text">("video");
  const [editDuration, setEditDuration] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editVideoUrl, setEditVideoUrl] = useState("");
  const [editFileName, setEditFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const inlineVideoInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Get video duration from a blob URL
  const getVideoDuration = useCallback((url: string): Promise<number> => {
    return new Promise((resolve) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        resolve(Math.ceil(video.duration / 60));
      };
      video.onerror = () => resolve(0);
      video.src = url;
    });
  }, []);

  const allLessons = chapters.flatMap((ch) => ch.lessons.map((l) => ({ ...l, chapterId: ch.id, chapterTitle: ch.title })));
  const totalLessons = allLessons.length;
  const completedLessons = allLessons.filter((l) => l.completed).length;
  const progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const totalDuration = formatTotalDuration(allLessons.reduce((sum, l) => sum + parseDuration(l.duration), 0));

  const selectedLesson = selectedLessonId
    ? allLessons.find((l) => l.id === selectedLessonId) || null
    : null;

  const handleToggleLesson = (chapterId: string, lessonId: string) => {
    setChapters((prev) =>
      prev.map((ch) =>
        ch.id === chapterId
          ? { ...ch, lessons: ch.lessons.map((l) => l.id === lessonId ? { ...l, completed: !l.completed } : l) }
          : ch
      )
    );
  };

  const nextLesson = allLessons.find((l) => !l.completed);

  // ── Edit actions ──

  const handleAddChapter = () => {
    const newCh: Chapter = { id: nextId("ch"), title: `Chapitre ${chapters.length + 1}`, lessons: [] };
    setChapters((prev) => [...prev, newCh]);
  };

  const handleRenameChapter = (chId: string, title: string) => {
    setChapters((prev) => prev.map((ch) => ch.id === chId ? { ...ch, title } : ch));
  };

  const handleDeleteChapter = (chId: string) => {
    setChapters((prev) => prev.filter((ch) => ch.id !== chId));
    if (selectedLessonId) {
      const ch = chapters.find((c) => c.id === chId);
      if (ch?.lessons.some((l) => l.id === selectedLessonId)) {
        setSelectedLessonId(null);
      }
    }
  };

  const handleAddLesson = (chapterId: string) => {
    const newLesson: Lesson = {
      id: nextId("l"),
      title: "Nouvelle lecon",
      duration: "20min",
      completed: false,
      type: "video",
      description: "",
    };
    setChapters((prev) =>
      prev.map((ch) => ch.id === chapterId ? { ...ch, lessons: [...ch.lessons, newLesson] } : ch)
    );
    // Open edit dialog immediately
    openEditLesson(chapterId, newLesson);
  };

  const handleDeleteLesson = (chapterId: string, lessonId: string) => {
    setChapters((prev) =>
      prev.map((ch) => ch.id === chapterId ? { ...ch, lessons: ch.lessons.filter((l) => l.id !== lessonId) } : ch)
    );
    if (selectedLessonId === lessonId) setSelectedLessonId(null);
  };

  const openEditLesson = (chapterId: string, lesson: Lesson) => {
    setEditingLesson({ chapterId, lesson });
    setEditTitle(lesson.title);
    setEditType(lesson.type);
    setEditDuration(lesson.duration);
    setEditDescription(lesson.description || "");
    setEditVideoUrl(lesson.videoUrl || "");
    setEditFileName(lesson.fileName || "");
    setEditLessonOpen(true);
  };

  const handleSaveLesson = () => {
    if (!editingLesson || !editTitle.trim()) return;
    const updated: Lesson = {
      ...editingLesson.lesson,
      title: editTitle.trim(),
      type: editType,
      duration: editDuration.trim() || "20min",
      description: editDescription.trim(),
      videoUrl: editType === "video" ? (editVideoUrl || undefined) : undefined,
      fileName: editType === "file" ? (editFileName.trim() || "fichier.pdf") : undefined,
      fileUrl: editType === "file" ? "#" : undefined,
    };
    setChapters((prev) =>
      prev.map((ch) =>
        ch.id === editingLesson.chapterId
          ? { ...ch, lessons: ch.lessons.map((l) => l.id === updated.id ? updated : l) }
          : ch
      )
    );
    setEditLessonOpen(false);
    setEditingLesson(null);
    toast.success("Lecon mise a jour");
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: "dialog" | { chapterId: string; lessonId: string }) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const durationMin = await getVideoDuration(url);
    const duration = durationMin > 0 ? `${durationMin}min` : "20min";

    if (target === "dialog") {
      setEditVideoUrl(url);
      setEditDuration(duration);
      setEditFileName(file.name);
    } else {
      setChapters((prev) =>
        prev.map((ch) => ch.id === target.chapterId
          ? { ...ch, lessons: ch.lessons.map((l) => l.id === target.lessonId ? { ...l, videoUrl: url, duration, fileName: file.name } : l) }
          : ch
        )
      );
    }
    e.target.value = "";
  };

  const handleSaveFormation = () => {
    if (totalLessons === 0) {
      toast.error("Ajoutez au moins une lecon");
      return;
    }
    setEditMode(false);
    toast.success("Formation sauvegardee !");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setEditFileName(file.name);
    }
    e.target.value = "";
  };

  return (
    <div className="space-y-4 py-4">
      {/* Back + Title bar */}
      <div className="flex flex-wrap items-start gap-3">
        <Button variant="ghost" size="icon-sm" className="mt-1" onClick={() => router.push(localePath("/dashboard/academy/formations"))}>
          <ArrowLeft className="size-4" />
        </Button>
        <div className="min-w-0 flex-1">
          {editMode ? (
            <Input
              value={meta.title}
              onChange={(e) => setMeta((prev) => ({ ...prev, title: e.target.value }))}
              className="h-9 max-w-md text-lg font-bold"
              placeholder="Titre de la formation"
            />
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold">{meta.title}</h1>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", levelColors[meta.level])}>
                {meta.level}
              </span>
            </div>
          )}
          <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <span className="flex items-center gap-1"><Clock className="size-3" />{totalDuration}</span>
            <span className="flex items-center gap-1"><BookOpen className="size-3" />{totalLessons} lecons</span>
            {!editMode && (
              <>
                <span className="flex items-center gap-1"><Users className="size-3" />{meta.students.toLocaleString()}</span>
                <span className="flex items-center gap-1"><Star className="size-3 fill-yellow-500 text-yellow-500" />{meta.rating}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!editMode && (
            <div className="hidden items-center gap-2 sm:flex">
              <Progress value={progress} className="h-2 w-24" />
              <span className="text-muted-foreground text-xs">{progress}%</span>
            </div>
          )}
          {editMode ? (
            <>
              <Button variant="outline" size="sm" onClick={() => { setEditMode(false); if (isNew) router.push(localePath("/dashboard/academy/formations")); }}>
                <X className="size-3" />
                Annuler
              </Button>
              <Button size="sm" onClick={handleSaveFormation}>
                <Save className="size-3" />
                Sauvegarder
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => setEditMode(true)}>
                <Edit3 className="size-3" />
                Modifier
              </Button>
              {nextLesson && (
                <Button size="sm" onClick={() => setSelectedLessonId(nextLesson.id)}>
                  <Play className="size-3" />
                  {completedLessons === 0 ? "Commencer" : "Continuer"}
                </Button>
              )}
              {!nextLesson && completedLessons > 0 && (
                <div className="flex items-center gap-1.5 text-green-600">
                  <GraduationCap className="size-4" />
                  <span className="text-sm font-semibold">Terminee !</span>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Two-panel layout */}
      <div className="flex gap-4" style={{ height: "calc(100vh - var(--header-height) - 10rem)" }}>
        {/* Left panel - Content viewer / Edit form */}
        <div className="flex-1 overflow-y-auto">
          {editMode ? (
            // Edit mode: formation settings
            <Card className="h-full">
              <CardContent className="space-y-5 overflow-y-auto p-6">
                {selectedLesson ? (
                  // Editing a selected lesson inline
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold">Modifier la lecon</h2>
                      <Button variant="ghost" size="sm" onClick={() => setSelectedLessonId(null)}>
                        <X className="size-4" />
                      </Button>
                    </div>
                    <div className="space-y-2">
                      <Label>Titre</Label>
                      <Input
                        value={(() => {
                          const ch = chapters.find((c) => c.id === selectedLesson.chapterId);
                          const l = ch?.lessons.find((ls) => ls.id === selectedLesson.id);
                          return l?.title || "";
                        })()}
                        onChange={(e) => {
                          const val = e.target.value;
                          setChapters((prev) =>
                            prev.map((ch) => ch.id === selectedLesson.chapterId
                              ? { ...ch, lessons: ch.lessons.map((l) => l.id === selectedLesson.id ? { ...l, title: val } : l) }
                              : ch
                            )
                          );
                        }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Type</Label>
                        <Select
                          value={selectedLesson.type}
                          onValueChange={(v) => {
                            const type = v as "video" | "file" | "text";
                            setChapters((prev) =>
                              prev.map((ch) => ch.id === selectedLesson.chapterId
                                ? {
                                    ...ch, lessons: ch.lessons.map((l) => l.id === selectedLesson.id ? {
                                      ...l, type,
                                      videoUrl: type === "video" ? l.videoUrl : undefined,
                                      fileName: type === "file" ? (l.fileName || "fichier.pdf") : undefined,
                                      fileUrl: type === "file" ? "#" : undefined,
                                    } : l)
                                  }
                                : ch
                              )
                            );
                          }}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="video">Video</SelectItem>
                            <SelectItem value="file">Fichier</SelectItem>
                            <SelectItem value="text">Texte</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {selectedLesson.type !== "video" && (
                        <div className="space-y-2">
                          <Label>Duree</Label>
                          <Input
                            value={(() => {
                              const ch = chapters.find((c) => c.id === selectedLesson.chapterId);
                              return ch?.lessons.find((l) => l.id === selectedLesson.id)?.duration || "";
                            })()}
                            onChange={(e) => {
                              const val = e.target.value;
                              setChapters((prev) =>
                                prev.map((ch) => ch.id === selectedLesson.chapterId
                                  ? { ...ch, lessons: ch.lessons.map((l) => l.id === selectedLesson.id ? { ...l, duration: val } : l) }
                                  : ch
                                )
                              );
                            }}
                            placeholder="ex: 20min"
                          />
                        </div>
                      )}
                      {selectedLesson.type === "video" && (
                        <div className="space-y-2">
                          <Label>Duree</Label>
                          <p className="text-muted-foreground text-sm mt-1">
                            {(() => {
                              const ch = chapters.find((c) => c.id === selectedLesson.chapterId);
                              return ch?.lessons.find((l) => l.id === selectedLesson.id)?.duration || "—";
                            })()}
                            <span className="text-xs ml-1">(auto)</span>
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Textarea
                        className="min-h-24 resize-none"
                        value={(() => {
                          const ch = chapters.find((c) => c.id === selectedLesson.chapterId);
                          return ch?.lessons.find((l) => l.id === selectedLesson.id)?.description || "";
                        })()}
                        onChange={(e) => {
                          const val = e.target.value;
                          setChapters((prev) =>
                            prev.map((ch) => ch.id === selectedLesson.chapterId
                              ? { ...ch, lessons: ch.lessons.map((l) => l.id === selectedLesson.id ? { ...l, description: val } : l) }
                              : ch
                            )
                          );
                        }}
                        placeholder="Description de la lecon..."
                      />
                    </div>
                    {selectedLesson.type === "video" && (
                      <div className="space-y-2">
                        <Label>Video</Label>
                        {(() => {
                          const ch = chapters.find((c) => c.id === selectedLesson.chapterId);
                          const lesson = ch?.lessons.find((l) => l.id === selectedLesson.id);
                          const hasVideo = !!lesson?.videoUrl;
                          return (
                            <div className="space-y-3">
                              {hasVideo && (
                                <div className="bg-muted aspect-video w-full overflow-hidden rounded-lg">
                                  <video src={lesson!.videoUrl} className="size-full object-cover" />
                                </div>
                              )}
                              {lesson?.fileName && (
                                <p className="text-muted-foreground text-xs truncate">{lesson.fileName}</p>
                              )}
                              <input
                                ref={inlineVideoInputRef}
                                type="file"
                                accept="video/*"
                                className="hidden"
                                onChange={(e) => handleVideoUpload(e, { chapterId: selectedLesson.chapterId, lessonId: selectedLesson.id })}
                              />
                              <Button
                                variant="outline"
                                className="w-full"
                                onClick={() => inlineVideoInputRef.current?.click()}
                              >
                                <Upload className="size-4" />
                                {hasVideo ? "Changer la video" : "Importer une video"}
                              </Button>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                    {selectedLesson.type === "file" && (
                      <div className="space-y-2">
                        <Label>Fichier</Label>
                        <div className="flex items-center gap-2">
                          <Input
                            value={(() => {
                              const ch = chapters.find((c) => c.id === selectedLesson.chapterId);
                              return ch?.lessons.find((l) => l.id === selectedLesson.id)?.fileName || "";
                            })()}
                            onChange={(e) => {
                              const val = e.target.value;
                              setChapters((prev) =>
                                prev.map((ch) => ch.id === selectedLesson.chapterId
                                  ? { ...ch, lessons: ch.lessons.map((l) => l.id === selectedLesson.id ? { ...l, fileName: val } : l) }
                                  : ch
                                )
                              );
                            }}
                            placeholder="nom-du-fichier.pdf"
                          />
                          <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setChapters((prev) =>
                                prev.map((ch) => ch.id === selectedLesson.chapterId
                                  ? { ...ch, lessons: ch.lessons.map((l) => l.id === selectedLesson.id ? { ...l, fileName: file.name } : l) }
                                  : ch
                                )
                              );
                            }
                            e.target.value = "";
                          }} />
                          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                            Parcourir
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  // Formation-level settings
                  <>
                    <h2 className="text-lg font-semibold">Parametres de la formation</h2>
                    <div className="space-y-2">
                      <Label>Couverture</Label>
                      <div
                        className="bg-muted group relative flex h-40 cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed transition-colors hover:border-primary/50"
                        onClick={() => imageInputRef.current?.click()}
                      >
                        {meta.image ? (
                          <>
                            <img src={meta.image} alt="Couverture" className="size-full object-cover" />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                              <div className="flex items-center gap-2 text-sm font-medium text-white">
                                <Upload className="size-4" />
                                Changer la couverture
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <ImageIcon className="size-8" />
                            <span className="text-sm">Cliquez pour ajouter une couverture</span>
                            <span className="text-xs">JPG, PNG ou SVG</span>
                          </div>
                        )}
                      </div>
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const url = URL.createObjectURL(file);
                            setMeta((prev) => ({ ...prev, image: url }));
                          }
                          e.target.value = "";
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Textarea
                        className="min-h-20 resize-none"
                        value={meta.description}
                        onChange={(e) => setMeta((prev) => ({ ...prev, description: e.target.value }))}
                        placeholder="Description de la formation..."
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Categorie</Label>
                        <Select value={meta.category} onValueChange={(v) => setMeta((prev) => ({ ...prev, category: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Developpement Web">Developpement Web</SelectItem>
                            <SelectItem value="Data Science">Data Science</SelectItem>
                            <SelectItem value="Design">Design</SelectItem>
                            <SelectItem value="Programmation">Programmation</SelectItem>
                            <SelectItem value="Marketing">Marketing</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Niveau</Label>
                        <Select value={meta.level} onValueChange={(v) => setMeta((prev) => ({ ...prev, level: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Debutant">Debutant</SelectItem>
                            <SelectItem value="Intermediaire">Intermediaire</SelectItem>
                            <SelectItem value="Avance">Avance</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Tags (separes par des virgules)</Label>
                      <Input
                        value={meta.tags.join(", ")}
                        onChange={(e) => setMeta((prev) => ({ ...prev, tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) }))}
                        placeholder="ex: React, JavaScript, Frontend"
                      />
                    </div>
                    <div className="bg-muted/50 rounded-lg p-4 space-y-1">
                      <p className="text-sm font-medium">Statistiques auto-calculees</p>
                      <p className="text-muted-foreground text-xs">Duree totale: {totalDuration}</p>
                      <p className="text-muted-foreground text-xs">Nombre de lecons: {totalLessons}</p>
                      <p className="text-muted-foreground text-xs">Chapitres: {chapters.length}</p>
                    </div>
                    <p className="text-muted-foreground text-xs">Selectionnez une lecon dans le programme a droite pour la modifier, ou ajoutez de nouvelles lecons et chapitres.</p>
                  </>
                )}
              </CardContent>
            </Card>
          ) : !selectedLesson ? (
            // View mode: Formation overview
            <Card className="h-full overflow-hidden">
              {/* Cover image */}
              <div className="bg-muted relative flex h-48 items-center justify-center overflow-hidden">
                <img src={meta.image} alt={meta.title} className="size-full object-cover" />
              </div>
              <CardContent className="flex flex-1 flex-col items-center gap-4 p-6 text-center">
                <div className="max-w-md space-y-2">
                  <h2 className="text-xl font-semibold">{meta.title}</h2>
                  <p className="text-muted-foreground text-sm">{meta.description}</p>
                  <div className="flex flex-wrap justify-center gap-1">
                    {meta.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-3 border-t pt-4">
                  <Avatar className="size-9">
                    <AvatarImage src={meta.instructorAvatar} />
                    <AvatarFallback>{meta.instructor[0]}</AvatarFallback>
                  </Avatar>
                  <div className="text-left">
                    <p className="text-sm font-medium">{meta.instructor}</p>
                    <p className="text-muted-foreground text-xs">Formateur</p>
                  </div>
                </div>
                {nextLesson && (
                  <Button className="mt-2" onClick={() => setSelectedLessonId(nextLesson.id)}>
                    <Play className="size-4" />
                    {completedLessons === 0 ? "Commencer la formation" : "Continuer la formation"}
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            // View mode: Lesson content
            <Card className="h-full">
              <CardContent className="flex h-full flex-col gap-4 overflow-y-auto p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-muted-foreground text-xs">{selectedLesson.chapterTitle}</p>
                    <h2 className="text-lg font-semibold">{selectedLesson.title}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="gap-1">
                      {(() => { const Icon = typeIcon[selectedLesson.type]; return <Icon className="size-3" />; })()}
                      {typeLabel[selectedLesson.type]}
                    </Badge>
                    <span className="text-muted-foreground text-xs">{selectedLesson.duration}</span>
                  </div>
                </div>

                {selectedLesson.type === "video" && selectedLesson.videoUrl && (
                  <div className="bg-muted aspect-video w-full overflow-hidden rounded-lg">
                    <video src={selectedLesson.videoUrl} controls className="size-full object-cover" poster={meta.image} />
                  </div>
                )}

                {selectedLesson.type === "file" && (
                  <div className="bg-muted flex flex-col items-center justify-center gap-4 rounded-lg py-16">
                    <FileText className="text-muted-foreground size-16" strokeWidth={1} />
                    <div className="text-center">
                      <p className="font-medium">{selectedLesson.fileName}</p>
                      <p className="text-muted-foreground text-sm">Cliquez pour telecharger</p>
                    </div>
                    <Button variant="outline" asChild>
                      <a href={selectedLesson.fileUrl} download={selectedLesson.fileName}>
                        <Download className="size-4" />
                        Telecharger
                      </a>
                    </Button>
                  </div>
                )}

                {selectedLesson.type === "text" && (
                  <div className="bg-muted rounded-lg p-6">
                    <div className="prose dark:prose-invert max-w-none text-sm whitespace-pre-line">
                      {selectedLesson.description}
                    </div>
                  </div>
                )}

                {selectedLesson.type !== "text" && selectedLesson.description && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold">Description</h3>
                    <p className="text-muted-foreground text-sm">{selectedLesson.description}</p>
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between border-t pt-4">
                  <Button
                    variant={selectedLesson.completed ? "outline" : "default"}
                    onClick={() => {
                      handleToggleLesson(selectedLesson.chapterId, selectedLesson.id);
                      if (!selectedLesson.completed) {
                        toast.success(`"${selectedLesson.title}" terminee !`);
                        const currentIdx = allLessons.findIndex((l) => l.id === selectedLesson.id);
                        const next = allLessons.slice(currentIdx + 1).find((l) => !l.completed);
                        if (next) setTimeout(() => setSelectedLessonId(next.id), 500);
                      }
                    }}
                  >
                    {selectedLesson.completed ? (
                      <><CheckCircle2 className="size-4" />Marquer comme non terminee</>
                    ) : (
                      <><CheckCircle2 className="size-4" />Marquer comme terminee</>
                    )}
                  </Button>
                  {(() => {
                    const currentIdx = allLessons.findIndex((l) => l.id === selectedLesson.id);
                    const nextL = allLessons[currentIdx + 1];
                    if (!nextL) return null;
                    return (
                      <Button variant="ghost" size="sm" onClick={() => setSelectedLessonId(nextL.id)}>
                        Suivant: {nextL.title}
                        <ArrowLeft className="size-3 rotate-180" />
                      </Button>
                    );
                  })()}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right sidebar - Lesson list */}
        <Card className="hidden w-80 shrink-0 overflow-hidden lg:flex lg:flex-col xl:w-96">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold">Programme</h3>
              <p className="text-muted-foreground text-xs">{completedLessons}/{totalLessons} lecons terminees</p>
            </div>
            {editMode && (
              <Button variant="outline" size="sm" onClick={handleAddChapter}>
                <Plus className="size-3" />
                Chapitre
              </Button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto">
            {chapters.map((chapter, chIdx) => {
              const chCompleted = chapter.lessons.filter((l) => l.completed).length;
              const chTotal = chapter.lessons.length;
              return (
                <div key={chapter.id}>
                  {/* Chapter header */}
                  <div className="bg-muted/50 flex items-center justify-between gap-2 px-4 py-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                        {chIdx + 1}
                      </span>
                      {editMode ? (
                        <Input
                          value={chapter.title}
                          onChange={(e) => handleRenameChapter(chapter.id, e.target.value)}
                          className="h-7 text-sm font-medium"
                        />
                      ) : (
                        <span className="text-sm font-medium truncate">{chapter.title}</span>
                      )}
                    </div>
                    {editMode ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <Button variant="ghost" size="icon-sm" onClick={() => handleAddLesson(chapter.id)} title="Ajouter une lecon">
                          <Plus className="size-3" />
                        </Button>
                        {chapters.length > 1 && (
                          <Button variant="ghost" size="icon-sm" onClick={() => handleDeleteChapter(chapter.id)} className="text-destructive hover:text-destructive" title="Supprimer le chapitre">
                            <Trash2 className="size-3" />
                          </Button>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-xs shrink-0">{chCompleted}/{chTotal}</span>
                    )}
                  </div>
                  {/* Lessons */}
                  <div className="divide-y">
                    {chapter.lessons.length === 0 && editMode && (
                      <div className="px-4 py-3 text-center">
                        <p className="text-muted-foreground text-xs">Aucune lecon</p>
                        <Button variant="link" size="sm" className="text-xs" onClick={() => handleAddLesson(chapter.id)}>
                          <Plus className="size-3" />
                          Ajouter une lecon
                        </Button>
                      </div>
                    )}
                    {chapter.lessons.map((lesson) => {
                      const Icon = typeIcon[lesson.type];
                      const isSelected = selectedLessonId === lesson.id;
                      return (
                        <div
                          key={lesson.id}
                          className={cn(
                            "flex w-full items-center gap-2.5 px-4 py-2.5 text-left transition-colors hover:bg-accent",
                            isSelected && "bg-accent border-primary border-l-2"
                          )}
                        >
                          <button
                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5"
                            onClick={() => setSelectedLessonId(lesson.id)}
                          >
                            {!editMode && (
                              lesson.completed ? (
                                <CheckCircle2 className="size-4 shrink-0 text-green-500" />
                              ) : (
                                <Circle className="text-muted-foreground size-4 shrink-0" />
                              )
                            )}
                            <div className="min-w-0 flex-1">
                              <span className={cn("block truncate text-sm", !editMode && lesson.completed && "text-muted-foreground line-through")}>
                                {lesson.title}
                              </span>
                              <span className="text-muted-foreground flex items-center gap-1 text-xs">
                                <Icon className="size-3" />
                                {typeLabel[lesson.type]} · {lesson.duration}
                              </span>
                            </div>
                          </button>
                          {editMode && (
                            <div className="flex items-center gap-0.5 shrink-0">
                              <Button variant="ghost" size="icon-sm" onClick={() => openEditLesson(chapter.id, lesson)} title="Modifier">
                                <Edit3 className="size-3" />
                              </Button>
                              <Button variant="ghost" size="icon-sm" onClick={() => handleDeleteLesson(chapter.id, lesson.id)} className="text-destructive hover:text-destructive" title="Supprimer">
                                <Trash2 className="size-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Edit lesson dialog */}
      <Dialog open={editLessonOpen} onOpenChange={setEditLessonOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Modifier la lecon</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Titre</Label>
              <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Titre de la lecon" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={editType} onValueChange={(v) => setEditType(v as "video" | "file" | "text")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="file">Fichier</SelectItem>
                    <SelectItem value="text">Texte</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Duree</Label>
                {editType === "video" ? (
                  <p className="text-muted-foreground text-sm mt-1">{editDuration || "—"} <span className="text-xs">(auto)</span></p>
                ) : (
                  <Input value={editDuration} onChange={(e) => setEditDuration(e.target.value)} placeholder="ex: 20min" />
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea className="min-h-20 resize-none" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} placeholder="Description..." />
            </div>
            {editType === "video" && (
              <div className="space-y-2">
                <Label>Video</Label>
                {editVideoUrl && (
                  <div className="bg-muted aspect-video w-full overflow-hidden rounded-lg">
                    <video src={editVideoUrl} className="size-full object-cover" />
                  </div>
                )}
                {editFileName && <p className="text-muted-foreground text-xs truncate">{editFileName}</p>}
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => handleVideoUpload(e, "dialog")}
                />
                <Button variant="outline" className="w-full" onClick={() => videoInputRef.current?.click()}>
                  <Upload className="size-4" />
                  {editVideoUrl ? "Changer la video" : "Importer une video"}
                </Button>
              </div>
            )}
            {editType === "file" && (
              <div className="space-y-2">
                <Label>Nom du fichier</Label>
                <div className="flex items-center gap-2">
                  <Input value={editFileName} onChange={(e) => setEditFileName(e.target.value)} placeholder="fichier.pdf" />
                  <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileUpload} />
                  <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>Parcourir</Button>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditLessonOpen(false)}>Annuler</Button>
              <Button onClick={handleSaveLesson}>Sauvegarder</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
