"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  PlusIcon,
  SearchIcon,
  UsersIcon,
  LockIcon,
  GlobeIcon,
  MoreHorizontalIcon,
  PencilIcon,
  TrashIcon,
  ShieldIcon,
  XIcon,
  EyeIcon,
  MessageSquareIcon,
  CalendarIcon,
  UserPlusIcon,
  ShieldCheckIcon,
  BanIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

// ─── Types ──────────────────────────────────────────────────────────────────

interface Community {
  id: string;
  name: string;
  description: string;
  visibility: "public" | "private";
  members: number;
  posts: number;
  moderators: string[];
  createdAt: string;
  status: "active" | "suspended" | "archived";
  color: string;
}

// ─── Mock Data ──────────────────────────────────────────────────────────────

const initialCommunities: Community[] = [
  { id: "c-1", name: "React Developers", description: "Communauté dédiée aux développeurs React. Partagez vos projets, astuces et bonnes pratiques.", visibility: "public", members: 12400, posts: 3420, moderators: ["crunchtech", "sofia_dev"], createdAt: "2025-01-15", status: "active", color: "bg-blue-500" },
  { id: "c-2", name: "UI/UX Design", description: "Espace de partage pour les designers UI/UX. Tendances, outils et inspiration.", visibility: "public", members: 8750, posts: 2180, moderators: ["lisa_k"], createdAt: "2025-02-08", status: "active", color: "bg-pink-500" },
  { id: "c-3", name: "Open Source", description: "Discussions autour des projets open source. Contributions, reviews et actualités.", visibility: "private", members: 5320, posts: 1560, moderators: ["mattias_r", "dev_master"], createdAt: "2025-01-22", status: "active", color: "bg-emerald-500" },
  { id: "c-4", name: "Career Advice", description: "Conseils de carrière, préparation d'entretiens et partage d'expériences professionnelles.", visibility: "private", members: 3100, posts: 1980, moderators: ["hugo_p"], createdAt: "2025-03-01", status: "active", color: "bg-violet-500" },
  { id: "c-5", name: "JavaScript Wizards", description: "Tout sur JavaScript : ES2025, frameworks, patterns et performance.", visibility: "public", members: 2800, posts: 1340, moderators: ["crunchtech"], createdAt: "2025-02-14", status: "active", color: "bg-amber-500" },
  { id: "c-6", name: "Startup Founders", description: "Réseau de fondateurs de startups. Partage de retours d'expérience et networking.", visibility: "public", members: 1950, posts: 890, moderators: ["nadia_b"], createdAt: "2025-03-10", status: "suspended", color: "bg-red-500" },
];

const statusConfig = {
  active: { label: "Active", color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/30", dot: "bg-emerald-500" },
  suspended: { label: "Suspendue", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500" },
  archived: { label: "Archivée", color: "text-slate-600", bg: "bg-slate-50 dark:bg-slate-900/30", dot: "bg-slate-500" },
};

// ─── Component ──────────────────────────────────────────────────────────────

export function CommunityManagement() {
  const [communities, setCommunities] = useState(initialCommunities);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editCommunity, setEditCommunity] = useState<Community | null>(null);
  const [selectedCommunity, setSelectedCommunity] = useState<Community | null>(null);

  // Create/Edit form
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formVisibility, setFormVisibility] = useState<"public" | "private">("public");

  const filtered = communities.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setFormName("");
    setFormDesc("");
    setFormVisibility("public");
    setShowCreate(true);
    setEditCommunity(null);
  };

  const openEdit = (c: Community) => {
    setFormName(c.name);
    setFormDesc(c.description);
    setFormVisibility(c.visibility);
    setEditCommunity(c);
    setShowCreate(true);
  };

  const handleSave = () => {
    if (!formName.trim()) { toast.error("Le nom est requis"); return; }
    if (editCommunity) {
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === editCommunity.id
            ? { ...c, name: formName, description: formDesc, visibility: formVisibility }
            : c
        )
      );
      toast.success("Communauté mise à jour");
    } else {
      const newC: Community = {
        id: `c-${Date.now()}`,
        name: formName,
        description: formDesc,
        visibility: formVisibility,
        members: 0,
        posts: 0,
        moderators: ["admin"],
        createdAt: new Date().toISOString().split("T")[0],
        status: "active",
        color: ["bg-blue-500", "bg-pink-500", "bg-emerald-500", "bg-violet-500", "bg-amber-500"][Math.floor(Math.random() * 5)],
      };
      setCommunities((prev) => [newC, ...prev]);
      toast.success("Communauté créée avec succès");
    }
    setShowCreate(false);
  };

  const handleDelete = (id: string) => {
    setCommunities((prev) => prev.filter((c) => c.id !== id));
    setSelectedCommunity(null);
    toast.success("Communauté supprimée");
  };

  const handleToggleStatus = (id: string) => {
    setCommunities((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: c.status === "active" ? "suspended" : "active" }
          : c
      )
    );
    toast.success("Statut mis à jour");
  };

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher une communauté..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={openCreate} className="gap-2">
          <PlusIcon className="h-4 w-4" />
          Nouvelle communauté
        </Button>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40">
              <MessageSquareIcon className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{communities.length}</p>
              <p className="text-xs text-muted-foreground">Communautés total</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
              <UsersIcon className="h-5 w-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{communities.reduce((sum, c) => sum + c.members, 0).toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Membres total</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40">
              <BanIcon className="h-5 w-5 text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{communities.filter((c) => c.status === "suspended").length}</p>
              <p className="text-xs text-muted-foreground">Suspendues</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Communities grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((community, i) => {
          const status = statusConfig[community.status];
          return (
            <motion.div
              key={community.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="border-0 shadow-sm hover:shadow-md transition-all cursor-pointer group overflow-hidden" onClick={() => setSelectedCommunity(community)}>
                {/* Color bar */}
                <div className={`h-1.5 ${community.color}`} />
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${community.color} text-white text-sm font-bold`}>
                        {community.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold">{community.name}</h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {community.visibility === "private" ? (
                            <LockIcon className="h-3 w-3 text-muted-foreground" />
                          ) : (
                            <GlobeIcon className="h-3 w-3 text-muted-foreground" />
                          )}
                          <span className="text-[11px] text-muted-foreground capitalize">{community.visibility === "public" ? "Publique" : "Privée"}</span>
                        </div>
                      </div>
                    </div>
                    <div className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${status.bg} ${status.color}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                      {status.label}
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2">{community.description}</p>

                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><UsersIcon className="h-3 w-3" />{community.members.toLocaleString()}</span>
                    <span className="flex items-center gap-1"><MessageSquareIcon className="h-3 w-3" />{community.posts.toLocaleString()}</span>
                    <span className="flex items-center gap-1"><ShieldIcon className="h-3 w-3" />{community.moderators.length} mod</span>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1 border-t" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="sm" className="h-7 text-xs flex-1" onClick={() => openEdit(community)}>
                      <PencilIcon className="h-3 w-3 mr-1" />Modifier
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 text-xs flex-1 text-amber-600 hover:text-amber-700" onClick={() => handleToggleStatus(community.id)}>
                      {community.status === "active" ? "Suspendre" : "Activer"}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-600" onClick={() => handleDelete(community.id)}>
                      <TrashIcon className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setShowCreate(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md rounded-2xl bg-background border shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b">
                <h3 className="font-semibold">{editCommunity ? "Modifier la communauté" : "Nouvelle communauté"}</h3>
                <Button size="icon" variant="ghost" onClick={() => setShowCreate(false)}><XIcon className="h-4 w-4" /></Button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Nom</label>
                  <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Ex: Machine Learning Club" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Description</label>
                  <Textarea value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Décrivez la communauté..." rows={3} />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Visibilité</label>
                  <div className="flex gap-2">
                    <Button
                      variant={formVisibility === "public" ? "default" : "outline"}
                      size="sm"
                      className="flex-1 gap-2"
                      onClick={() => setFormVisibility("public")}
                    >
                      <GlobeIcon className="h-4 w-4" /> Publique
                    </Button>
                    <Button
                      variant={formVisibility === "private" ? "default" : "outline"}
                      size="sm"
                      className="flex-1 gap-2"
                      onClick={() => setFormVisibility("private")}
                    >
                      <LockIcon className="h-4 w-4" /> Privée
                    </Button>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 px-5 py-4 border-t">
                <Button variant="outline" onClick={() => setShowCreate(false)}>Annuler</Button>
                <Button onClick={handleSave}>{editCommunity ? "Enregistrer" : "Créer"}</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedCommunity && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setSelectedCommunity(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-lg rounded-2xl bg-background border shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`h-2 ${selectedCommunity.color}`} />
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${selectedCommunity.color} text-white text-lg font-bold`}>
                      {selectedCommunity.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">{selectedCommunity.name}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge variant="outline" className="text-[11px]">
                          {selectedCommunity.visibility === "public" ? <><GlobeIcon className="h-3 w-3 mr-1" />Publique</> : <><LockIcon className="h-3 w-3 mr-1" />Privée</>}
                        </Badge>
                        <div className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${statusConfig[selectedCommunity.status].bg} ${statusConfig[selectedCommunity.status].color}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${statusConfig[selectedCommunity.status].dot}`} />
                          {statusConfig[selectedCommunity.status].label}
                        </div>
                      </div>
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => setSelectedCommunity(null)}><XIcon className="h-4 w-4" /></Button>
                </div>

                <p className="text-sm text-muted-foreground">{selectedCommunity.description}</p>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-muted/30 p-3 text-center">
                    <p className="text-xl font-bold">{selectedCommunity.members.toLocaleString()}</p>
                    <p className="text-[11px] text-muted-foreground">Membres</p>
                  </div>
                  <div className="rounded-xl bg-muted/30 p-3 text-center">
                    <p className="text-xl font-bold">{selectedCommunity.posts.toLocaleString()}</p>
                    <p className="text-[11px] text-muted-foreground">Posts</p>
                  </div>
                  <div className="rounded-xl bg-muted/30 p-3 text-center">
                    <p className="text-xl font-bold">{selectedCommunity.moderators.length}</p>
                    <p className="text-[11px] text-muted-foreground">Modérateurs</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium mb-2">Modérateurs</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedCommunity.moderators.map((mod) => (
                      <Badge key={mod} variant="outline" className="gap-1">
                        <ShieldCheckIcon className="h-3 w-3 text-blue-500" />
                        {mod}
                      </Badge>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <CalendarIcon className="h-3 w-3" />
                  Créée le {selectedCommunity.createdAt}
                </p>
              </div>
              <div className="flex items-center justify-end gap-2 border-t px-5 py-4">
                <Button variant="outline" size="sm" onClick={() => { setSelectedCommunity(null); openEdit(selectedCommunity); }}>
                  <PencilIcon className="h-4 w-4 mr-1.5" /> Modifier
                </Button>
                <Button variant="outline" size="sm" className="text-amber-600 border-amber-200" onClick={() => { handleToggleStatus(selectedCommunity.id); setSelectedCommunity(null); }}>
                  {selectedCommunity.status === "active" ? "Suspendre" : "Activer"}
                </Button>
                <Button variant="outline" size="sm" className="text-red-600 border-red-200" onClick={() => handleDelete(selectedCommunity.id)}>
                  <TrashIcon className="h-4 w-4 mr-1.5" /> Supprimer
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
