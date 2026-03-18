"use client";

import React, { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  Search, MapPin, Users, Mountain, Building2, Building,
  UtensilsCrossed, PawPrint, PartyPopper, Trophy, Palette,
  UserPlus, Pencil, Trash2, Plus, Infinity, X, ImageIcon,
  HardDrive, Cloud, FolderOpen, ChevronRight, FolderHeart, Clock, Eye
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";

// ── Types ──────────────────────────────────────────────────────────────────────

interface Person {
  id: string;
  name: string;
  initials: string;
  color: string;
  referencePhotos: string[]; // blob or url
}

interface SearchResult {
  id: string;
  url: string;
  label: string;
}

interface Album {
  id: string;
  name: string;
  createdAt: Date;
  personNames: string[];
  location: string;
  photoCount: number;
  thumbnails: string[]; // first 4 result urls
  results: SearchResult[];
}

// ── Mapbox ─────────────────────────────────────────────────────────────────────

const MAPBOX_TOKEN = "***REMOVED_MAPBOX_TOKEN***";

async function fetchAddressSuggestions(query: string): Promise<string[]> {
  if (!query.trim()) return [];
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${MAPBOX_TOKEN}&autocomplete=true&limit=5`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.features as { place_name: string }[]).map((f) => f.place_name);
}

// ── Constants ──────────────────────────────────────────────────────────────────

const CLOUD_PROVIDERS = [
  { id: "google-drive", label: "Google Drive" },
  { id: "dropbox",      label: "Dropbox" },
  { id: "onedrive",     label: "OneDrive" },
  { id: "icloud",       label: "iCloud" },
];

const CONTENT_TYPES = [
  { id: "people",       labelKey: "aia.ct_people",        descKey: "aia.ct_people_desc",        icon: Users },
  { id: "landscapes",   labelKey: "aia.ct_landscapes",    descKey: "aia.ct_landscapes_desc",    icon: Mountain },
  { id: "architecture", labelKey: "aia.ct_architecture",  descKey: "aia.ct_architecture_desc",  icon: Building2 },
  { id: "urban",        labelKey: "aia.ct_urban",         descKey: "aia.ct_urban_desc",         icon: Building },
  { id: "food",         labelKey: "aia.ct_food",          descKey: "aia.ct_food_desc",          icon: UtensilsCrossed },
  { id: "animals",      labelKey: "aia.ct_animals",       descKey: "aia.ct_animals_desc",       icon: PawPrint },
  { id: "events",       labelKey: "aia.ct_events",        descKey: "aia.ct_events_desc",        icon: PartyPopper },
  { id: "sport",        labelKey: "aia.ct_sport",         descKey: "aia.ct_sport_desc",         icon: Trophy },
  { id: "art",          labelKey: "aia.ct_art",           descKey: "aia.ct_art_desc",           icon: Palette },
];

const COLORS = [
  "bg-indigo-500", "bg-violet-500", "bg-rose-500",
  "bg-emerald-500", "bg-amber-500", "bg-sky-500",
  "bg-pink-500", "bg-teal-500",
];

const INITIAL_PERSONS: Person[] = [
  {
    id: "1", name: "Alice Martin", initials: "AM", color: "bg-indigo-500",
    referencePhotos: [
      "https://picsum.photos/80/80?random=101",
      "https://picsum.photos/80/80?random=102",
    ],
  },
  {
    id: "2", name: "Thomas Renaud", initials: "TR", color: "bg-violet-500",
    referencePhotos: ["https://picsum.photos/80/80?random=201"],
  },
];

function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

// ── Person Dialog ──────────────────────────────────────────────────────────────

interface PersonDialogProps {
  open: boolean;
  person?: Person | null;
  onClose: () => void;
  onSave: (name: string, photos: string[]) => void;
  t: (key: string) => string;
}

function PersonDialog({ open, person, onClose, onSave, t }: PersonDialogProps) {
  const [name, setName] = useState(person?.name ?? "");
  const [photos, setPhotos] = useState<string[]>(person?.referencePhotos ?? []);
  const fileRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      setName(person?.name ?? "");
      setPhotos(person?.referencePhotos ?? []);
    }
  }, [open, person]);

  const handleAddPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const urls = files.map((f) => URL.createObjectURL(f));
    setPhotos((prev) => [...prev, ...urls]);
    e.target.value = "";
  };

  const handleRemovePhoto = (i: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== i));
  };

  const handleSave = () => {
    if (!name.trim()) { toast.error(t("aia.name_required")); return; }
    onSave(name.trim(), photos);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{person ? t("aia.edit_person") : t("aia.add_person")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="person-name">{t("aia.name_label")}</Label>
            <Input
              id="person-name"
              placeholder={t("aia.name_placeholder")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
              autoFocus
            />
          </div>

          {/* Reference photos */}
          <div className="space-y-2">
            <Label>{t("aia.reference_photos")}</Label>
            <div className="flex flex-wrap gap-2">
              {photos.map((url, i) => (
                <div key={i} className="group relative size-16 overflow-hidden rounded-lg border">
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(i)}
                    className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                    <X className="size-4 text-white" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex size-16 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-muted-foreground hover:bg-muted transition-colors">
                <Plus className="size-4" />
                <span className="text-[10px]">{t("aia.add_photo")}</span>
              </button>
              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleAddPhoto} />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t("aia.cancel")}</Button>
          <Button onClick={handleSave}>{person ? t("aia.save") : t("aia.add")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export default function AlbumPage() {
  const { t } = useTranslation();
  const [persons, setPersons] = useState<Person[]>(INITIAL_PERSONS);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);

  // Search state
  const [selectedPersonIds, setSelectedPersonIds] = useState<string[]>([]);
  const [location, setLocation] = useState("");
  const [locationSuggestions, setLocationSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const locationDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [searchDirType, setSearchDirType] = useState<"all" | "local" | "cloud">("local");
  const [searchLocalPath, setSearchLocalPath] = useState("");
  const [searchCloudProvider, setSearchCloudProvider] = useState("");
  const [searchCloudFolder, setSearchCloudFolder] = useState("");

  const [saveDirType, setSaveDirType] = useState<"local" | "cloud">("local");
  const [saveLocalPath, setSaveLocalPath] = useState("");
  const [saveCloudProvider, setSaveCloudProvider] = useState("");
  const [saveCloudFolder, setSaveCloudFolder] = useState("");

  const searchFolderRef = useRef<HTMLInputElement>(null);
  const saveFolderRef = useRef<HTMLInputElement>(null);

  const [selectedContentTypes, setSelectedContentTypes] = useState<string[]>(["people"]);
  const [limitMode, setLimitMode] = useState<"all" | "limit">("limit");
  const [limitCount, setLimitCount] = useState("10");

  // Sidebar collapse + tab
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<"persons" | "albums">("persons");

  // Albums state
  const [albums, setAlbums] = useState<Album[]>([]);
  const [activeAlbumId, setActiveAlbumId] = useState<string | null>(null);

  // Results state
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[] | null>(null);

  // ── Persons CRUD ─────────────────────────────────────────────────────────────

  const openAdd = () => { setEditingPerson(null); setDialogOpen(true); };
  const openEdit = (p: Person) => { setEditingPerson(p); setDialogOpen(true); };

  const handleSavePerson = (name: string, photos: string[]) => {
    const initials = getInitials(name);
    if (editingPerson) {
      setPersons((prev) =>
        prev.map((p) => p.id === editingPerson.id ? { ...p, name, initials, referencePhotos: photos } : p)
      );
      toast.success(t("aia.person_edited"));
    } else {
      const color = COLORS[persons.length % COLORS.length];
      setPersons((prev) => [...prev, { id: Date.now().toString(), name, initials, color, referencePhotos: photos }]);
      toast.success(t("aia.person_added"));
    }
    setDialogOpen(false);
  };

  const handleDelete = (id: string) => {
    setPersons((prev) => prev.filter((p) => p.id !== id));
    setSelectedPersonIds((prev) => prev.filter((pid) => pid !== id));
    toast.success(t("aia.person_deleted"));
  };

  const handleAddRefPhoto = (personId: string, files: FileList | null) => {
    if (!files) return;
    const urls = Array.from(files).map((f) => URL.createObjectURL(f));
    setPersons((prev) =>
      prev.map((p) => p.id === personId ? { ...p, referencePhotos: [...p.referencePhotos, ...urls] } : p)
    );
  };

  // ── Search ────────────────────────────────────────────────────────────────────

  const togglePerson = (id: string) =>
    setSelectedPersonIds((prev) => prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]);

  const toggleContentType = (id: string) =>
    setSelectedContentTypes((prev) => prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]);

  const handleSearch = async () => {
    setIsSearching(true);
    setResults(null);
    await new Promise((r) => setTimeout(r, 1500));
    const count = limitMode === "limit" ? parseInt(limitCount) || 10 : 12;
    const mockResults: SearchResult[] = Array.from({ length: Math.min(count, 20) }, (_, i) => ({
      id: `r-${i}`,
      url: `https://picsum.photos/300/300?random=${Date.now() + i}`,
      label: `Photo ${i + 1}`,
    }));
    setResults(mockResults);
    setIsSearching(false);

    // Create album from search
    const selectedNames = persons.filter((p) => selectedPersonIds.includes(p.id)).map((p) => p.name);
    const albumName = selectedNames.length > 0
      ? selectedNames.join(", ")
      : location
        ? location.split(",")[0]
        : `Album ${albums.length + 1}`;
    const newAlbum: Album = {
      id: Date.now().toString(),
      name: albumName,
      createdAt: new Date(),
      personNames: selectedNames,
      location: location,
      photoCount: mockResults.length,
      thumbnails: mockResults.slice(0, 4).map((r) => r.url),
      results: mockResults,
    };
    setAlbums((prev) => [newAlbum, ...prev]);
    setActiveAlbumId(newAlbum.id);
    setSidebarTab("albums");
    if (sidebarCollapsed) setSidebarCollapsed(false);

    toast.success(t("aia.photos_found", { count: mockResults.length }));
  };

  const handleViewAlbum = (album: Album) => {
    setResults(album.results);
    setActiveAlbumId(album.id);
  };

  const handleDeleteAlbum = (albumId: string) => {
    setAlbums((prev) => prev.filter((a) => a.id !== albumId));
    if (activeAlbumId === albumId) {
      setActiveAlbumId(null);
      setResults(null);
    }
    toast.success(t("aia.album_deleted"));
  };

  const DIR_LABELS: Record<string, string> = {
    all: t("aia.dir_all"),
    local: t("aia.dir_local"),
    cloud: t("aia.dir_cloud"),
  };

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <>
      <div className="flex h-[calc(100vh-var(--header-height)-2rem)] gap-4 overflow-hidden">

      {/* ── Left: Search + Results ─────────────────────────────────────────── */}
      <ScrollArea className="flex-1 min-w-0">
        <div className="space-y-6 pb-8 pr-2">

          {/* ── Search Card ───────────────────────────────────────────────── */}
          <div className="bg-card rounded-xl border p-6 space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Search className="size-5 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold text-base">{t("aia.search_title")}</h2>
                <p className="text-muted-foreground text-sm">{t("aia.search_subtitle")}</p>
              </div>
            </div>

            {/* Personnes */}
            {persons.length > 0 && (
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("aia.persons_label")}</Label>
                <div className="flex flex-wrap gap-2">
                  {persons.map((p) => {
                    const active = selectedPersonIds.includes(p.id);
                    return (
                      <button key={p.id} type="button" onClick={() => togglePerson(p.id)}
                        className={cn(
                          "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors",
                          active ? "border-primary bg-primary/10 text-primary" : "border-border text-foreground hover:bg-muted"
                        )}>
                        <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white", p.color)}>
                          {p.initials}
                        </span>
                        {p.name}
                        <Badge variant={active ? "default" : "secondary"} className="h-5 px-1.5 text-[10px]">
                          {p.referencePhotos.length}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Lieu + Période */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("aia.location_label")}</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none z-10" />
                  <Input
                    placeholder={t("aia.location_placeholder")}
                    value={location}
                    className="pl-9"
                    autoComplete="off"
                    onChange={(e) => {
                      const val = e.target.value;
                      setLocation(val);
                      if (locationDebounceRef.current) clearTimeout(locationDebounceRef.current);
                      if (!val.trim()) { setLocationSuggestions([]); setShowSuggestions(false); return; }
                      locationDebounceRef.current = setTimeout(async () => {
                        const suggestions = await fetchAddressSuggestions(val);
                        setLocationSuggestions(suggestions);
                        setShowSuggestions(suggestions.length > 0);
                      }, 300);
                    }}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                    onFocus={() => locationSuggestions.length > 0 && setShowSuggestions(true)}
                  />
                  {showSuggestions && (
                    <ul className="absolute z-20 mt-1 w-full rounded-md border bg-popover shadow-md">
                      {locationSuggestions.map((s) => (
                        <li
                          key={s}
                          onMouseDown={() => { setLocation(s); setShowSuggestions(false); setLocationSuggestions([]); }}
                          className="flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-muted"
                        >
                          <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("aia.period_label")}</Label>
                <div className="flex items-center gap-2">
                  <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
                  <span className="text-muted-foreground shrink-0">→</span>
                  <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
                </div>
              </div>
            </div>

            {/* Répertoire + Sauvegarder */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

              {/* Search dir */}
              <div className="space-y-3">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("aia.search_dir_label")}</Label>
                <div className="flex gap-2">
                  {(["all", "local", "cloud"] as const).map((dt) => (
                    <button key={dt} type="button" onClick={() => setSearchDirType(dt)}
                      className={cn("flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
                        searchDirType === dt ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted")}>
                      {dt === "all" && <Search className="size-3.5" />}
                      {dt === "local" && <HardDrive className="size-3.5" />}
                      {dt === "cloud" && <Cloud className="size-3.5" />}
                      {DIR_LABELS[dt]}
                    </button>
                  ))}
                </div>
                {(searchDirType === "local" || searchDirType === "all") && (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <HardDrive className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                      <Input
                        placeholder={searchDirType === "all" ? t("aia.local_path_all_placeholder") : t("aia.local_path_placeholder")}
                        value={searchLocalPath} onChange={(e) => setSearchLocalPath(e.target.value)} className="pl-9" />
                    </div>
                    <Button type="button" variant="outline" size="icon" title={t("aia.choose_folder")}
                      onClick={() => searchFolderRef.current?.click()}>
                      <FolderOpen className="size-4" />
                    </Button>
                    <input ref={searchFolderRef} type="file" className="hidden"
                      {...{ webkitdirectory: "true" } as React.InputHTMLAttributes<HTMLInputElement>}
                      onChange={(e) => {
                        const rel = e.target.files?.[0]?.webkitRelativePath;
                        if (rel) setSearchLocalPath(rel.split("/")[0]);
                      }} />
                  </div>
                )}
                {searchDirType === "cloud" && (
                  <div className="space-y-2">
                    <Select value={searchCloudProvider} onValueChange={setSearchCloudProvider}>
                      <SelectTrigger><SelectValue placeholder={t("aia.cloud_provider_placeholder")} /></SelectTrigger>
                      <SelectContent>
                        {CLOUD_PROVIDERS.map((p) => (
                          <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {searchCloudProvider && (
                      <Input placeholder={t("aia.cloud_folder_placeholder")}
                        value={searchCloudFolder} onChange={(e) => setSearchCloudFolder(e.target.value)} />
                    )}
                  </div>
                )}
              </div>

              {/* Save dir */}
              <div className="space-y-3">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("aia.save_dir_label")}</Label>
                <div className="flex gap-2">
                  {(["local", "cloud"] as const).map((dt) => (
                    <button key={dt} type="button" onClick={() => setSaveDirType(dt)}
                      className={cn("flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
                        saveDirType === dt ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted")}>
                      {dt === "local" ? <HardDrive className="size-3.5" /> : <Cloud className="size-3.5" />}
                      {DIR_LABELS[dt]}
                    </button>
                  ))}
                </div>
                {saveDirType === "local" && (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <HardDrive className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                      <Input placeholder={t("aia.local_path_placeholder")}
                        value={saveLocalPath} onChange={(e) => setSaveLocalPath(e.target.value)} className="pl-9" />
                    </div>
                    <Button type="button" variant="outline" size="icon" title={t("aia.choose_folder")}
                      onClick={() => saveFolderRef.current?.click()}>
                      <FolderOpen className="size-4" />
                    </Button>
                    <input ref={saveFolderRef} type="file" className="hidden"
                      {...{ webkitdirectory: "true" } as React.InputHTMLAttributes<HTMLInputElement>}
                      onChange={(e) => {
                        const rel = e.target.files?.[0]?.webkitRelativePath;
                        if (rel) setSaveLocalPath(rel.split("/")[0]);
                      }} />
                  </div>
                )}
                {saveDirType === "cloud" && (
                  <div className="space-y-2">
                    <Select value={saveCloudProvider} onValueChange={setSaveCloudProvider}>
                      <SelectTrigger><SelectValue placeholder={t("aia.cloud_provider_placeholder")} /></SelectTrigger>
                      <SelectContent>
                        {CLOUD_PROVIDERS.map((p) => (
                          <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {saveCloudProvider && (
                      <Input placeholder={t("aia.cloud_folder_placeholder")}
                        value={saveCloudFolder} onChange={(e) => setSaveCloudFolder(e.target.value)} />
                    )}
                  </div>
                )}
              </div>

            </div>

            {/* Nombre de photos */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("aia.photo_count_label")}</Label>
              <div className="flex items-center gap-3 flex-wrap">
                <button type="button" onClick={() => setLimitMode("all")}
                  className={cn("flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
                    limitMode === "all" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted")}>
                  <Infinity className="size-4" /> {t("aia.photo_count_all")}
                </button>
                <button type="button" onClick={() => setLimitMode("limit")}
                  className={cn("flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
                    limitMode === "limit" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted")}>
                  {t("aia.photo_count_limit")}
                </button>
                {limitMode === "limit" ? (
                  <Input type="number" min="1" value={limitCount}
                    onChange={(e) => setLimitCount(e.target.value)} className="w-24" />
                ) : (
                  <span className="text-muted-foreground text-sm italic">{t("aia.photo_count_all_desc")}</span>
                )}
              </div>
            </div>

            {/* Types de contenu */}
            <div className="space-y-3">
              <div>
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("aia.content_types_label")}</Label>
                <p className="text-muted-foreground text-sm mt-0.5">{t("aia.content_types_desc")}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {CONTENT_TYPES.map((ct) => {
                  const Icon = ct.icon;
                  const active = selectedContentTypes.includes(ct.id);
                  return (
                    <button key={ct.id} type="button" onClick={() => toggleContentType(ct.id)}
                      className={cn("flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors",
                        active ? "border-primary bg-primary/10" : "border-border hover:bg-muted")}>
                      <div className="flex w-full items-center justify-between">
                        <Icon className={cn("size-4", active ? "text-primary" : "text-muted-foreground")} />
                        {active && (
                          <svg className="size-3.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      <span className={cn("text-sm font-medium leading-tight", active ? "text-primary" : "text-foreground")}>{t(ct.labelKey)}</span>
                      <span className="text-muted-foreground text-xs leading-tight">{t(ct.descKey)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <Button size="lg" className="w-full sm:w-auto" onClick={handleSearch} disabled={isSearching}>
              {isSearching ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <Search className="size-4" />
              )}
              {isSearching ? t("aia.searching") : t("aia.search_all_photos")}
            </Button>
          </div>

          {/* ── Results ───────────────────────────────────────────────────── */}
          {results !== null && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-base">{t("aia.results_count", { count: results.length })}</h2>
                <Button variant="ghost" size="sm" onClick={() => setResults(null)}>
                  <X className="size-4" /> {t("aia.clear")}
                </Button>
              </div>
              {results.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
                  <ImageIcon className="size-10 text-muted-foreground" />
                  <p className="text-muted-foreground text-sm">{t("aia.no_results")}</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {results.map((r) => (
                    <div key={r.id} className="group relative aspect-square overflow-hidden rounded-lg border">
                      <img src={r.url} alt={r.label} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                      <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </ScrollArea>

      {/* ── Right Sidebar: Personnes + Albums ─────────────────────────────── */}
      <div className={cn("shrink-0 flex flex-col gap-2 h-full transition-all duration-300", sidebarCollapsed ? "w-10" : "w-72")}>

        {/* Collapse toggle */}
        {sidebarCollapsed ? (
          <button type="button" onClick={() => setSidebarCollapsed(false)}
            className="flex flex-col items-center gap-2 py-3 text-muted-foreground hover:text-foreground transition-colors">
            <ChevronRight className="size-4" />
            <Users className="size-4" />
            <FolderHeart className="size-4" />
          </button>
        ) : (
          <>
            {/* Tab switcher + collapse */}
            <div className="flex items-center gap-1 shrink-0">
              <div className="flex flex-1 rounded-lg bg-muted p-0.5">
                <button
                  onClick={() => setSidebarTab("persons")}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all",
                    sidebarTab === "persons"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Users className="size-3.5" />
                  {t("aia.persons_collapsed")}
                </button>
                <button
                  onClick={() => setSidebarTab("albums")}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all",
                    sidebarTab === "albums"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <FolderHeart className="size-3.5" />
                  Albums
                  {albums.length > 0 && (
                    <Badge variant="secondary" className="h-4 px-1 text-[9px]">{albums.length}</Badge>
                  )}
                </button>
              </div>
              <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => setSidebarCollapsed(true)}>
                <ChevronRight className="size-4" />
              </Button>
            </div>

            {/* ── Persons tab ── */}
            {sidebarTab === "persons" && (
              <>
                <div className="flex items-center justify-between shrink-0">
                  <h2 className="font-semibold text-sm">{t("aia.registered_persons")}</h2>
                  <Button size="sm" onClick={openAdd}>
                    <UserPlus className="size-3.5" /> {t("aia.add")}
                  </Button>
                </div>
                <ScrollArea className="flex-1 min-h-0">
                  {persons.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-12 text-center">
                      <Users className="size-8 text-muted-foreground" />
                      <p className="text-muted-foreground text-xs">{t("aia.no_persons")}</p>
                      <Button size="sm" variant="outline" onClick={openAdd}>
                        <UserPlus className="size-3.5" /> {t("aia.add")}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3 pr-2 pb-4">
                      {persons.map((p) => {
                        const fileRef = React.createRef<HTMLInputElement>();
                        return (
                          <div key={p.id} className="bg-card rounded-xl border p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white", p.color)}>
                                  {p.initials}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-sm truncate">{p.name}</p>
                                  <p className="text-muted-foreground text-xs">
                                    {t("aia.photos_count", { count: p.referencePhotos.length })}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-foreground"
                                  onClick={() => openEdit(p)}>
                                  <Pencil className="size-3" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                  onClick={() => handleDelete(p.id)}>
                                  <Trash2 className="size-3" />
                                </Button>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {p.referencePhotos.map((url, i) => (
                                <div key={i} className="relative size-12 shrink-0 overflow-hidden rounded-lg border">
                                  <img src={url} alt="" className="h-full w-full object-cover" />
                                  <span className="absolute bottom-0.5 right-0.5 flex size-3.5 items-center justify-center rounded-full bg-black/60 text-[8px] font-bold text-white">
                                    {i + 1}
                                  </span>
                                </div>
                              ))}
                              <button type="button" onClick={() => fileRef.current?.click()}
                                className="flex size-12 shrink-0 items-center justify-center rounded-lg border-2 border-dashed text-muted-foreground hover:bg-muted transition-colors">
                                <Plus className="size-4" />
                              </button>
                              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden"
                                onChange={(e) => handleAddRefPhoto(p.id, e.target.files)} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </ScrollArea>
              </>
            )}

            {/* ── Albums tab ── */}
            {sidebarTab === "albums" && (
              <ScrollArea className="flex-1 min-h-0">
                {albums.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-12 text-center">
                    <FolderHeart className="size-8 text-muted-foreground" />
                    <p className="text-muted-foreground text-xs">{t("aia.no_albums")}</p>
                    <p className="text-muted-foreground text-[11px] max-w-[200px]">{t("aia.no_albums_desc")}</p>
                  </div>
                ) : (
                  <div className="space-y-2 pr-2 pb-4">
                    {albums.map((album) => {
                      const isActive = activeAlbumId === album.id;
                      return (
                        <button
                          key={album.id}
                          type="button"
                          onClick={() => handleViewAlbum(album)}
                          className={cn(
                            "w-full rounded-xl border p-3 text-left transition-all space-y-2",
                            isActive
                              ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                              : "bg-card hover:bg-muted/50"
                          )}
                        >
                          {/* Thumbnails grid */}
                          <div className="grid grid-cols-4 gap-1">
                            {album.thumbnails.map((url, i) => (
                              <div key={i} className="aspect-square overflow-hidden rounded-md">
                                <img src={url} alt="" className="h-full w-full object-cover" />
                              </div>
                            ))}
                            {Array.from({ length: Math.max(0, 4 - album.thumbnails.length) }).map((_, i) => (
                              <div key={`empty-${i}`} className="aspect-square rounded-md bg-muted" />
                            ))}
                          </div>

                          {/* Info */}
                          <div className="space-y-1">
                            <p className="font-semibold text-sm truncate">{album.name}</p>
                            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <ImageIcon className="size-3" />
                                {album.photoCount}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="size-3" />
                                {album.createdAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>
                            {album.location && (
                              <p className="text-[11px] text-muted-foreground truncate flex items-center gap-1">
                                <MapPin className="size-3 shrink-0" />
                                {album.location.split(",")[0]}
                              </p>
                            )}
                            {album.personNames.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {album.personNames.map((name) => (
                                  <Badge key={name} variant="secondary" className="text-[9px] h-4 px-1.5">
                                    {name}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-1 pt-1">
                            <span
                              className={cn(
                                "flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium transition-colors",
                                isActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                              )}
                            >
                              <Eye className="size-3" />
                              {t("aia.view")}
                            </span>
                            <span
                              role="button"
                              onClick={(e) => { e.stopPropagation(); handleDeleteAlbum(album.id); }}
                              className="flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors ml-auto"
                            >
                              <Trash2 className="size-3" />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            )}
          </>
        )}
      </div>

      </div>

      {/* ── Person Dialog ─────────────────────────────────────────────────── */}
      <PersonDialog
        open={dialogOpen}
        person={editingPerson}
        onClose={() => setDialogOpen(false)}
        onSave={handleSavePerson}
        t={t}
      />
    </>
  );
}
