"use client";

import React, { useState } from "react";
import { LocaleLink as Link } from "@/components/locale-link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bookmark,
  Compass,
  CreditCard,
  Globe,
  HelpCircle,
  Home,
  ImageIcon,
  Lock,
  ListTodo,
  MenuIcon,
  MessageSquare,
  Settings,
  SettingsIcon,
  Users,
  UsersRound,
  X
} from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

import { CreatePostDialog } from "./create-post-dialog";
import { useTranslation } from "react-i18next";
import { useLocalePath } from "@/hooks/use-locale";

interface NavItem {
  icon: React.ReactNode;
  label: string;
  badge?: number;
  key: string;
}

import { Post } from "../data";

export interface Community {
  id: string;
  name: string;
  description: string;
  cover?: string;
  members: number;
  createdAt: string;
  role: "moderator" | "member" | "pending";
  visibility: "public" | "private";
}

export const exploreCommunities: Community[] = [
  {
    id: "exp1",
    name: "JavaScript Wizards",
    description: "A community for JS enthusiasts discussing frameworks, patterns, and the latest ECMAScript features.",
    cover: "https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=800&h=300&fit=crop",
    members: 31200,
    createdAt: "Nov 10, 2023",
    role: "member",
    visibility: "public",
  },
  {
    id: "exp2",
    name: "Startup Founders",
    description: "Connect with fellow founders, share your journey, and get advice on building your startup.",
    cover: "https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=800&h=300&fit=crop",
    members: 18400,
    createdAt: "Feb 5, 2024",
    role: "member",
    visibility: "public",
  },
  {
    id: "exp3",
    name: "Photography Club",
    description: "Share your best shots, get feedback, and learn new techniques from fellow photographers.",
    cover: "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=800&h=300&fit=crop",
    members: 9800,
    createdAt: "Apr 18, 2024",
    role: "member",
    visibility: "public",
  },
  {
    id: "exp4",
    name: "Gaming Lounge",
    description: "Discuss the latest games, share clips, and find teammates for your favorite multiplayer games.",
    cover: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&h=300&fit=crop",
    members: 45600,
    createdAt: "Jan 2, 2023",
    role: "member",
    visibility: "private",
  },
  {
    id: "exp5",
    name: "Fitness & Wellness",
    description: "Share workout routines, nutrition tips, and support each other on the fitness journey.",
    cover: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=300&fit=crop",
    members: 22100,
    createdAt: "Jul 15, 2023",
    role: "member",
    visibility: "public",
  },
  {
    id: "exp6",
    name: "Book Worms",
    description: "Monthly book clubs, reading recommendations, and literary discussions.",
    members: 7300,
    createdAt: "Sep 20, 2024",
    role: "member",
    visibility: "private",
  },
];

interface SocialMediaSidebarProps {
  onPostCreated?: (post: Post) => void;
  savedCount: number;
  showSaved: boolean;
  onShowSaved: (show: boolean) => void;
  followingCount: number;
  showFollowing: boolean;
  onShowFollowing: (show: boolean) => void;
  showExplore: boolean;
  onShowExplore: (show: boolean) => void;
  onCommunityCreated?: (community: Community) => void;
  communities?: Community[];
  activeCommunityId?: string | null;
  onClearCommunity?: () => void;
  userBio?: string;
  onBioChange?: (bio: string) => void;
  isPrivate?: boolean;
  onPrivateChange?: (isPrivate: boolean) => void;
}

export function SocialMediaSidebar({ onPostCreated, savedCount, showSaved, onShowSaved, followingCount, showFollowing, onShowFollowing, showExplore, onShowExplore, onCommunityCreated, communities = [], activeCommunityId, onClearCommunity, userBio = "Just vibing. Sharing my thoughts and creations.", onBioChange, isPrivate = false, onPrivateChange }: SocialMediaSidebarProps) {
  const isMobile = useIsMobile();
  const router = useRouter();
  const localePath = useLocalePath();
  const { t } = useTranslation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editBioValue, setEditBioValue] = useState(userBio);

  const navItems: NavItem[] = [
    { key: "home", icon: <Home />, label: t("social_media.home"), badge: 10 },
    { key: "explore", icon: <Compass />, label: t("social_media.explore_communities") },
    { key: "following", icon: <Users />, label: t("social_media.following"), badge: followingCount || undefined },
    { key: "saved", icon: <Bookmark />, label: t("social_media.saved"), badge: savedCount || undefined },
  ];

  const handleNavClick = (key: string) => {
    if (key === "chat") {
      router.push(localePath("/dashboard/apps/social-media/chat"));
      return;
    }
    onClearCommunity?.();
    if (key === "explore") {
      onShowExplore(!showExplore);
      if (!showExplore) { onShowSaved(false); onShowFollowing(false); }
    } else if (key === "following") {
      onShowFollowing(!showFollowing);
      if (!showFollowing) { onShowSaved(false); onShowExplore(false); }
    } else if (key === "saved") {
      onShowSaved(!showSaved);
      if (!showSaved) { onShowFollowing(false); onShowExplore(false); }
    } else if (key === "home") {
      onShowSaved(false);
      onShowFollowing(false);
      onShowExplore(false);
    }
  };

  const getActiveKey = () => (showExplore ? "explore" : showFollowing ? "following" : showSaved ? "saved" : "home");

  const SidebarContent = () => {
    return (
      <>
        {/* <div className="relative mb-4 lg:mb-6">
          <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
          <Input placeholder="Search..." className="pl-9" />
        </div> */}

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => (
            <Button
              variant="ghost"
              key={item.key}
              onClick={() => handleNavClick(item.key)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors ${
                getActiveKey() === item.key
                  ? "bg-accent text-foreground font-medium"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}>
              <div className="flex items-center gap-3">
                {item.icon}
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <Badge
                  variant="secondary"
                  className="h-5 min-w-5 justify-center rounded-full px-1.5 text-xs">
                  {item.badge}
                </Badge>
              )}
            </Button>
          ))}
        </nav>
      </>
    );
  };

  if (isMobile)
    return (
      <Card className="bg-muted flex-1 py-4">
        <CardHeader className="flex items-center gap-3 px-4">
          <button
            className="flex cursor-pointer items-center gap-3"
            onClick={() => router.push(localePath("/dashboard/apps/social-media/profile/toby"))}>
            <Avatar>
              <AvatarImage src="https://i.pravatar.cc/150?img=19" />
              <AvatarFallback>TB</AvatarFallback>
            </Avatar>
            <div className="text-left">
              <div className="text-sm font-semibold hover:underline">Toby Belhome</div>
              <div className="text-muted-foreground text-xs">@toby</div>
            </div>
          </button>
          <div className="ms-auto flex">
            <Button size="icon" variant="ghost" onClick={() => { setEditBioValue(userBio); setSettingsOpen(true); }}>
              <SettingsIcon />
            </Button>
            <Sheet>
              <SheetTrigger asChild>
                <Button size="icon" variant="ghost">
                  <MenuIcon />
                </Button>
              </SheetTrigger>
              <SheetContent className="p-4">
                <div className="flex-1">
                  <SidebarContent />
                </div>
                {/* <ProBanner /> */}
                <CreatePostDialog onPostCreated={onPostCreated} communities={communities} activeCommunityId={activeCommunityId} />
                <StartCommunityDialog onCommunityCreated={onCommunityCreated} />
              </SheetContent>
            </Sheet>
          </div>
        </CardHeader>

        {/* Profile Settings Dialog (mobile) */}
        <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t("social_media.profile_settings")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="mobile-edit-bio">{t("social_media.bio_label")}</Label>
                <Textarea
                  id="mobile-edit-bio"
                  className="min-h-24 resize-none"
                  placeholder={t("social_media.bio_placeholder")}
                  value={editBioValue}
                  onChange={(e) => setEditBioValue(e.target.value)}
                  maxLength={160}
                />
                <p className="text-muted-foreground text-right text-xs">
                  {editBioValue.length}/160
                </p>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                  <Label htmlFor="mobile-private-mode" className="text-sm font-medium">
                    {t("social_media.private_profile")}
                  </Label>
                  <p className="text-muted-foreground text-xs">
                    {t("social_media.private_profile_desc")}
                  </p>
                </div>
                <Switch
                  id="mobile-private-mode"
                  checked={isPrivate}
                  onCheckedChange={(checked) => onPrivateChange?.(checked)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setSettingsOpen(false)}>
                  {t("social_media.cancel")}
                </Button>
                <Button onClick={() => {
                  onBioChange?.(editBioValue.trim() || "No bio yet.");
                  setSettingsOpen(false);
                }}>
                  {t("social_media.save_bio")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </Card>
    );

  return (
    <aside className="sticky top-0 flex max-h-screen flex-col gap-4 overflow-y-auto">
      {/* Profile Card */}
      <Card className="bg-muted">
        <div className="relative">
          <div className="bg-primary/10 h-16 w-full rounded-t-lg" />
          <Link href="/dashboard/apps/social-media/profile/toby" className="absolute bottom-0 left-4 translate-y-1/2">
            <Avatar className="border-background size-16 border-4">
              <AvatarImage src="https://i.pravatar.cc/150?img=19" />
              <AvatarFallback>TB</AvatarFallback>
            </Avatar>
          </Link>
        </div>
        <div className="mt-8 px-4 pb-4">
          <div className="flex items-start justify-between">
            <div>
              <Link href="/dashboard/apps/social-media/profile/toby" className="hover:underline">
                <p className="text-sm font-semibold">Toby Belhome</p>
              </Link>
              <p className="text-muted-foreground text-xs">@toby</p>
            </div>
            <Button size="icon" variant="ghost" className="size-7" onClick={() => { setEditBioValue(userBio); setSettingsOpen(true); }}>
              <SettingsIcon className="size-3.5" />
            </Button>
          </div>
          <p className="text-muted-foreground mt-1 text-xs">{userBio}</p>
          {isPrivate && (
            <div className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
              <Lock className="size-3" />
              {t("social_media.private_profile")}
            </div>
          )}
          <div className="mt-3 flex gap-4 text-xs">
            <div>
              <span className="font-semibold">850</span>{" "}
              <span className="text-muted-foreground">{t("social_media.profile_followers")}</span>
            </div>
            <div>
              <span className="font-semibold">215</span>{" "}
              <span className="text-muted-foreground">{t("social_media.profile_following")}</span>
            </div>
          </div>
        </div>
      </Card>

      <Card className="bg-muted flex-1">
        <CardContent>
          <SidebarContent />
          <CreatePostDialog onPostCreated={onPostCreated} communities={communities} activeCommunityId={activeCommunityId} />
          <StartCommunityDialog onCommunityCreated={onCommunityCreated} />
        </CardContent>
      </Card>

      {/* <ProBanner /> */}

      {/* Profile Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("social_media.profile_settings")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sidebar-edit-bio">{t("social_media.bio_label")}</Label>
              <Textarea
                id="sidebar-edit-bio"
                className="min-h-24 resize-none"
                placeholder={t("social_media.bio_placeholder")}
                value={editBioValue}
                onChange={(e) => setEditBioValue(e.target.value)}
                maxLength={160}
              />
              <p className="text-muted-foreground text-right text-xs">
                {editBioValue.length}/160
              </p>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="sidebar-private-mode" className="text-sm font-medium">
                  {t("social_media.private_profile")}
                </Label>
                <p className="text-muted-foreground text-xs">
                  {t("social_media.private_profile_desc")}
                </p>
              </div>
              <Switch
                id="sidebar-private-mode"
                checked={isPrivate}
                onCheckedChange={(checked) => onPrivateChange?.(checked)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSettingsOpen(false)}>
                {t("social_media.cancel")}
              </Button>
              <Button onClick={() => {
                onBioChange?.(editBioValue.trim() || "No bio yet.");
                setSettingsOpen(false);
              }}>
                {t("social_media.save_bio")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </aside>
  );
}

const StartCommunityDialog = ({ onCommunityCreated }: { onCommunityCreated?: (community: Community) => void }) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const { t } = useTranslation();

  const handleCreate = () => {
    if (!name.trim()) return;
    onCommunityCreated?.({
      id: Date.now().toString(),
      name: name.trim(),
      description: description.trim(),
      cover: coverPreview || undefined,
      members: 1,
      createdAt: "now",
      role: "moderator",
      visibility,
    });
    setName("");
    setDescription("");
    setVisibility("public");
    setCoverPreview(null);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="mt-2 w-full">
          <UsersRound className="size-4" />
          {t("social_media.start_community")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("social_media.start_community")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Cover image */}
          {coverPreview ? (
            <div className="relative">
              <img src={coverPreview} alt="Cover" className="h-32 w-full rounded-lg object-cover" />
              <Button
                variant="secondary"
                size="icon"
                className="absolute top-2 right-2 size-6"
                onClick={() => setCoverPreview(null)}>
                <X className="size-3" />
              </Button>
            </div>
          ) : (
            <div className="flex h-32 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed" onClick={() => fileRef.current?.click()}>
              <ImageIcon className="text-muted-foreground/50 size-8" />
              <p className="text-muted-foreground mt-1 text-xs">{t("social_media.add_cover_image")}</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setCoverPreview(URL.createObjectURL(file));
                }}
              />
            </div>
          )}

          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">{t("social_media.community_name")}</label>
            <Input
              placeholder={t("social_media.community_name_placeholder")}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">{t("social_media.description")}</label>
            <Textarea
              placeholder={t("social_media.description_placeholder")}
              className="min-h-20 resize-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Visibility */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">{t("social_media.visibility")}</label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={visibility === "public" ? "default" : "outline"}
                size="sm"
                onClick={() => setVisibility("public")}>
                <Globe className="size-3.5" />
                {t("social_media.public")}
              </Button>
              <Button
                type="button"
                variant={visibility === "private" ? "default" : "outline"}
                size="sm"
                onClick={() => setVisibility("private")}>
                <Settings className="size-3.5" />
                {t("social_media.private")}
              </Button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("social_media.cancel")}
            </Button>
            <Button disabled={!name.trim()} onClick={handleCreate}>
              {t("social_media.create_community")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// const ProBanner = () => {
//   const [showProBanner, setShowProBanner] = useState(true);
//   return (
//     showProBanner && (
//       <Card className="bg-muted relative">
//         <Button
//           onClick={() => setShowProBanner(false)}
//           variant="ghost"
//           size="sm"
//           className="text-muted-foreground hover:text-foreground absolute top-2 right-2">
//           <X />
//         </Button>
//         <CardContent>
//           <div className="bg-background mb-3 flex size-8 items-center justify-center rounded-lg border">
//             <AlertTriangle className="size-4" />
//           </div>
//           <p className="text-muted-foreground mb-3 text-sm">
//             Enjoy unlimited access to our template by paying just a small fee.
//           </p>
//           <div className="flex gap-2">
//             <Button variant="ghost" size="sm">
//               Dismiss
//             </Button>
//             <Button size="sm" asChild>
//               <Link href="https://shadcnuikit.com/pricing" target="_blank">
//                 Go Pro
//               </Link>
//             </Button>
//           </div>
//         </CardContent>
//       </Card>
//     )
//   );
// };
