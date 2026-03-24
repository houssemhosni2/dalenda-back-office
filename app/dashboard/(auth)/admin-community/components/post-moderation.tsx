"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  SearchIcon,
  FilterIcon,
  EyeIcon,
  TrashIcon,
  EyeOffIcon,
  CheckCircleIcon,
  FlagIcon,
  MessageSquareIcon,
  HeartIcon,
  ImageIcon,
  FileTextIcon,
  VideoIcon,
  MoreHorizontalIcon,
  ChevronDownIcon,
  UserIcon,
  ClockIcon,
  XIcon,
  AlertTriangleIcon,
  ShieldCheckIcon,
  ExternalLinkIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Types ──────────────────────────────────────────────────────────────────

type PostStatus = "published" | "hidden" | "flagged" | "approved";
type PostType = "text" | "image" | "video";

interface ModerationPost {
  id: string;
  author: { name: string; username: string; avatar: string; verified: boolean };
  content: string;
  type: PostType;
  status: PostStatus;
  community: string;
  likes: number;
  comments: number;
  reports: number;
  reportReasons: string[];
  date: string;
  image?: string;
}

// ─── Mock Data ──────────────────────────────────────────────────────────────

const initialPosts: ModerationPost[] = [
  {
    id: "post-1",
    author: { name: "crunchtech", username: "@crunchtech", avatar: "CT", verified: true },
    content: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    type: "image",
    status: "flagged",
    community: "React Developers",
    likes: 1243,
    comments: 3,
    reports: 3,
    reportReasons: ["Spam", "Contenu trompeur", "Hors sujet"],
    date: "Il y a 2h",
  },
  {
    id: "post-2",
    author: { name: "thoughts_daily", username: "@thoughts_daily", avatar: "TD", verified: false },
    content: "Le succès n'est pas la clé du bonheur. Le bonheur est la clé du succès. Si vous aimez ce que vous faites, vous réussirez.",
    type: "text",
    status: "flagged",
    community: "Career Advice",
    likes: 892,
    comments: 45,
    reports: 2,
    reportReasons: ["Harcèlement", "Contenu inapproprié"],
    date: "Il y a 5h",
  },
  {
    id: "post-3",
    author: { name: "travel_vibes", username: "@travel_vibes", avatar: "TV", verified: true },
    content: "Exploring the beautiful landscapes of Iceland! The Northern Lights were absolutely breathtaking.",
    type: "video",
    status: "published",
    community: "Photography Club",
    likes: 3421,
    comments: 128,
    reports: 0,
    reportReasons: [],
    date: "Il y a 1j",
  },
  {
    id: "post-4",
    author: { name: "dev_master", username: "@dev_master", avatar: "DM", verified: false },
    content: "FREE MONEY! Click this link to get free crypto. No scam, 100% real. Limited time offer!!!",
    type: "text",
    status: "flagged",
    community: "JavaScript Wizards",
    likes: 12,
    comments: 89,
    reports: 8,
    reportReasons: ["Spam", "Arnaque", "Spam", "Spam", "Contenu dangereux", "Spam", "Arnaque", "Spam"],
    date: "Il y a 3h",
  },
  {
    id: "post-5",
    author: { name: "foodie_paradise", username: "@foodie_paradise", avatar: "FP", verified: false },
    content: "Recette du jour : Pad Thai maison avec des crevettes fraîches. Un délice en 30 minutes !",
    type: "image",
    status: "published",
    community: "Cooking Club",
    likes: 2156,
    comments: 67,
    reports: 0,
    reportReasons: [],
    date: "Il y a 8h",
  },
  {
    id: "post-6",
    author: { name: "toxic_user99", username: "@toxic99", avatar: "TU", verified: false },
    content: "Contenu offensant et irrespectueux envers les membres de la communauté. Propos haineux et discriminatoires.",
    type: "text",
    status: "flagged",
    community: "UI/UX Design",
    likes: 5,
    comments: 34,
    reports: 12,
    reportReasons: ["Harcèlement", "Discours haineux", "Harcèlement", "Intimidation", "Contenu offensant", "Discours haineux", "Harcèlement", "Intimidation", "Contenu offensant", "Harcèlement", "Discours haineux", "Intimidation"],
    date: "Il y a 1h",
  },
  {
    id: "post-7",
    author: { name: "sofia_dev", username: "@sofia_dev", avatar: "SD", verified: true },
    content: "Nouveau tutoriel React 19 : Server Components expliqués simplement avec des exemples concrets.",
    type: "text",
    status: "approved",
    community: "React Developers",
    likes: 4521,
    comments: 156,
    reports: 0,
    reportReasons: [],
    date: "Il y a 12h",
  },
  {
    id: "post-8",
    author: { name: "mysterious_one", username: "@mysterious", avatar: "MO", verified: false },
    content: "Vente de comptes premium à prix réduit. Contactez-moi en DM pour plus d'infos. 100% sûr.",
    type: "text",
    status: "flagged",
    community: "Open Source",
    likes: 8,
    comments: 5,
    reports: 5,
    reportReasons: ["Spam", "Arnaque", "Contenu trompeur", "Activité suspecte", "Spam"],
    date: "Il y a 30 min",
  },
];

const statusConfig: Record<PostStatus, { label: string; color: string; bg: string; dot: string }> = {
  published: { label: "Publié", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/30", dot: "bg-blue-500" },
  hidden: { label: "Masqué", color: "text-slate-600 dark:text-slate-400", bg: "bg-slate-50 dark:bg-slate-900/30", dot: "bg-slate-500" },
  flagged: { label: "Signalé", color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500" },
  approved: { label: "Approuvé", color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/30", dot: "bg-emerald-500" },
};

const typeIcons: Record<PostType, typeof ImageIcon> = {
  text: FileTextIcon,
  image: ImageIcon,
  video: VideoIcon,
};

// ─── Component ──────────────────────────────────────────────────────────────

export function PostModeration() {
  const [posts, setPosts] = useState(initialPosts);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");
  const [selectedPost, setSelectedPost] = useState<ModerationPost | null>(null);

  const filtered = useMemo(() => {
    let list = posts;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.content.toLowerCase().includes(q) ||
          p.author.name.toLowerCase().includes(q) ||
          p.community.toLowerCase().includes(q)
      );
    }
    if (filterStatus !== "all") list = list.filter((p) => p.status === filterStatus);
    if (filterType !== "all") list = list.filter((p) => p.type === filterType);
    return list;
  }, [posts, search, filterStatus, filterType]);

  const handleAction = (postId: string, action: "approve" | "hide" | "delete") => {
    setPosts((prev) =>
      action === "delete"
        ? prev.filter((p) => p.id !== postId)
        : prev.map((p) =>
            p.id === postId
              ? { ...p, status: action === "approve" ? ("approved" as PostStatus) : ("hidden" as PostStatus) }
              : p
          )
    );
    setSelectedPost(null);
    const labels = { approve: "approuvé", hide: "masqué", delete: "supprimé" };
    toast.success(`Post ${labels[action]} avec succès`);
  };

  const flaggedCount = posts.filter((p) => p.status === "flagged").length;

  return (
    <div className="space-y-4">
      {/* Alert banner for flagged */}
      {flaggedCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900 dark:bg-red-950/30"
        >
          <AlertTriangleIcon className="h-5 w-5 text-red-500 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-red-700 dark:text-red-400">
              {flaggedCount} post{flaggedCount > 1 ? "s" : ""} signalé{flaggedCount > 1 ? "s" : ""} en attente de modération
            </p>
            <p className="text-xs text-red-600/70 dark:text-red-400/70">Actions requises pour maintenir la qualité de la communauté</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="border-red-200 text-red-600 hover:bg-red-100 dark:border-red-800 dark:text-red-400"
            onClick={() => setFilterStatus("flagged")}
          >
            Voir les signalés
          </Button>
        </motion.div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par contenu, auteur, communauté..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="flagged">Signalé</SelectItem>
              <SelectItem value="published">Publié</SelectItem>
              <SelectItem value="hidden">Masqué</SelectItem>
              <SelectItem value="approved">Approuvé</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous types</SelectItem>
              <SelectItem value="text">Texte</SelectItem>
              <SelectItem value="image">Image</SelectItem>
              <SelectItem value="video">Vidéo</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {filtered.length} post{filtered.length !== 1 ? "s" : ""} trouvé{filtered.length !== 1 ? "s" : ""}
        </p>
        {filterStatus !== "all" && (
          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setFilterStatus("all"); setFilterType("all"); setSearch(""); }}>
            <XIcon className="h-3 w-3 mr-1" /> Réinitialiser les filtres
          </Button>
        )}
      </div>

      {/* Posts Table */}
      <Card className="border-0 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Auteur</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contenu</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Communauté</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Statut</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Signalements</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Engagement</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((post, i) => {
                const status = statusConfig[post.status];
                const TypeIcon = typeIcons[post.type];
                return (
                  <motion.tr
                    key={post.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className={`hover:bg-muted/20 transition-colors cursor-pointer ${post.status === "flagged" ? "bg-red-50/50 dark:bg-red-950/10" : ""}`}
                    onClick={() => setSelectedPost(post)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200 text-xs font-bold dark:from-slate-800 dark:to-slate-700">
                          {post.author.avatar}
                        </div>
                        <div>
                          <div className="flex items-center gap-1">
                            <span className="text-sm font-medium">{post.author.name}</span>
                            {post.author.verified && <ShieldCheckIcon className="h-3.5 w-3.5 text-blue-500" />}
                          </div>
                          <span className="text-[11px] text-muted-foreground">{post.author.username}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-[250px]">
                      <p className="text-sm truncate">{post.content}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{post.date}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <TypeIcon className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-xs capitalize text-muted-foreground">{post.type}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="text-[11px]">{post.community}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${status.bg} ${status.color}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                        {status.label}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {post.reports > 0 ? (
                        <Badge variant="destructive" className="text-[11px]">
                          <FlagIcon className="h-3 w-3 mr-1" />
                          {post.reports}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-3 text-muted-foreground">
                        <span className="flex items-center gap-1 text-xs"><HeartIcon className="h-3 w-3" />{post.likes}</span>
                        <span className="flex items-center gap-1 text-xs"><MessageSquareIcon className="h-3 w-3" />{post.comments}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50" onClick={() => handleAction(post.id, "approve")} title="Approuver">
                          <CheckCircleIcon className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-amber-600 hover:text-amber-700 hover:bg-amber-50" onClick={() => handleAction(post.id, "hide")} title="Masquer">
                          <EyeOffIcon className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => handleAction(post.id, "delete")} title="Supprimer">
                          <TrashIcon className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Post Detail Modal */}
      <AnimatePresence>
        {selectedPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setSelectedPost(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-lg rounded-2xl bg-background border shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200 font-bold text-sm dark:from-slate-800 dark:to-slate-700">
                    {selectedPost.author.avatar}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold">{selectedPost.author.name}</span>
                      {selectedPost.author.verified && <ShieldCheckIcon className="h-4 w-4 text-blue-500" />}
                    </div>
                    <span className="text-xs text-muted-foreground">{selectedPost.author.username} · {selectedPost.date}</span>
                  </div>
                </div>
                <Button size="icon" variant="ghost" onClick={() => setSelectedPost(null)}>
                  <XIcon className="h-4 w-4" />
                </Button>
              </div>

              {/* Content */}
              <div className="px-5 py-4 space-y-4">
                <p className="text-sm leading-relaxed">{selectedPost.content}</p>

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><HeartIcon className="h-4 w-4" /> {selectedPost.likes}</span>
                  <span className="flex items-center gap-1"><MessageSquareIcon className="h-4 w-4" /> {selectedPost.comments}</span>
                  <span className="flex items-center gap-1"><EyeIcon className="h-4 w-4" /> {selectedPost.likes * 3}</span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline">{selectedPost.community}</Badge>
                  <Badge variant="outline" className="capitalize">{selectedPost.type}</Badge>
                  <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${statusConfig[selectedPost.status].bg} ${statusConfig[selectedPost.status].color}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${statusConfig[selectedPost.status].dot}`} />
                    {statusConfig[selectedPost.status].label}
                  </div>
                </div>

                {/* Reports detail */}
                {selectedPost.reports > 0 && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
                    <div className="flex items-center gap-2 mb-2">
                      <FlagIcon className="h-4 w-4 text-red-500" />
                      <span className="text-sm font-semibold text-red-700 dark:text-red-400">{selectedPost.reports} signalement{selectedPost.reports > 1 ? "s" : ""}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[...new Set(selectedPost.reportReasons)].map((reason) => {
                        const count = selectedPost.reportReasons.filter((r) => r === reason).length;
                        return (
                          <Badge key={reason} variant="outline" className="border-red-200 text-red-600 bg-red-100/50 dark:border-red-800 dark:text-red-400 dark:bg-red-900/30 text-[11px]">
                            {reason} {count > 1 && `(${count})`}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 border-t px-5 py-4">
                <Button variant="outline" size="sm" onClick={() => setSelectedPost(null)}>
                  Fermer
                </Button>
                <Button size="sm" variant="outline" className="text-amber-600 border-amber-200 hover:bg-amber-50" onClick={() => handleAction(selectedPost.id, "hide")}>
                  <EyeOffIcon className="h-4 w-4 mr-1.5" />
                  Masquer
                </Button>
                <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleAction(selectedPost.id, "delete")}>
                  <TrashIcon className="h-4 w-4 mr-1.5" />
                  Supprimer
                </Button>
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => handleAction(selectedPost.id, "approve")}>
                  <CheckCircleIcon className="h-4 w-4 mr-1.5" />
                  Approuver
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-16 text-center">
          <MessageSquareIcon className="h-10 w-10 text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground">Aucun post trouvé avec ces filtres.</p>
          <Button variant="ghost" size="sm" className="mt-2" onClick={() => { setSearch(""); setFilterStatus("all"); setFilterType("all"); }}>
            Réinitialiser
          </Button>
        </div>
      )}
    </div>
  );
}
