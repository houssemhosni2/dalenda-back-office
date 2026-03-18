"use client";

import { use, useState } from "react";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";
import { ArrowBigUp, ArrowLeft, BadgeCheck, CalendarDays, Edit3, Eye, Languages, Lock, MapPin, MessageCircle, Play, Repeat2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

import { postsData } from "../../data";
import { useFollowStore } from "../../hooks/use-follow-store";

const CURRENT_USER = "toby";

interface UserListItem {
  username: string;
  displayName: string;
  avatar: string;
  verified: boolean;
}

const userFollowersMap: Record<string, UserListItem[]> = {
  crunchtech: [
    { username: "toby", displayName: "Toby Belhome", avatar: "https://i.pravatar.cc/150?img=50", verified: false },
    { username: "johndoe", displayName: "John Doe", avatar: "https://i.pravatar.cc/150?img=33", verified: false },
    { username: "x_ae_a_22", displayName: "X AE A-22", avatar: "https://i.pravatar.cc/150?img=51", verified: false },
    { username: "nyancat221b", displayName: "Azunyan Senpai", avatar: "https://i.pravatar.cc/150?img=11", verified: false },
    { username: "davidgilmore", displayName: "David Gilmore", avatar: "https://i.pravatar.cc/150?img=13", verified: false },
  ],
  x_ae_a_22: [
    { username: "toby", displayName: "Toby Belhome", avatar: "https://i.pravatar.cc/150?img=50", verified: false },
    { username: "crunchtech", displayName: "CrunchTech", avatar: "https://i.pravatar.cc/150?img=10", verified: true },
    { username: "gerardway", displayName: "Gerard Way", avatar: "https://i.pravatar.cc/150?img=14", verified: false },
  ],
  johndoe: [
    { username: "toby", displayName: "Toby Belhome", avatar: "https://i.pravatar.cc/150?img=50", verified: false },
    { username: "crunchtech", displayName: "CrunchTech", avatar: "https://i.pravatar.cc/150?img=10", verified: true },
    { username: "marysuez821", displayName: "Mary Suez", avatar: "https://i.pravatar.cc/150?img=15", verified: false },
    { username: "edgarwright", displayName: "Edgar Wright", avatar: "https://i.pravatar.cc/150?img=16", verified: false },
  ],
  toby: [
    { username: "crunchtech", displayName: "CrunchTech", avatar: "https://i.pravatar.cc/150?img=10", verified: true },
    { username: "johndoe", displayName: "John Doe", avatar: "https://i.pravatar.cc/150?img=33", verified: false },
    { username: "x_ae_a_22", displayName: "X AE A-22", avatar: "https://i.pravatar.cc/150?img=51", verified: false },
    { username: "nyancat221b", displayName: "Azunyan Senpai", avatar: "https://i.pravatar.cc/150?img=11", verified: false },
    { username: "oarackbabama", displayName: "Oarack Babama", avatar: "https://i.pravatar.cc/150?img=12", verified: false },
    { username: "gerardway", displayName: "Gerard Way", avatar: "https://i.pravatar.cc/150?img=14", verified: false },
  ],
};

const userFollowingMap: Record<string, UserListItem[]> = {
  crunchtech: [
    { username: "x_ae_a_22", displayName: "X AE A-22", avatar: "https://i.pravatar.cc/150?img=51", verified: false },
    { username: "johndoe", displayName: "John Doe", avatar: "https://i.pravatar.cc/150?img=33", verified: false },
    { username: "toby", displayName: "Toby Belhome", avatar: "https://i.pravatar.cc/150?img=50", verified: false },
  ],
  x_ae_a_22: [
    { username: "crunchtech", displayName: "CrunchTech", avatar: "https://i.pravatar.cc/150?img=10", verified: true },
    { username: "toby", displayName: "Toby Belhome", avatar: "https://i.pravatar.cc/150?img=50", verified: false },
  ],
  johndoe: [
    { username: "crunchtech", displayName: "CrunchTech", avatar: "https://i.pravatar.cc/150?img=10", verified: true },
    { username: "toby", displayName: "Toby Belhome", avatar: "https://i.pravatar.cc/150?img=50", verified: false },
    { username: "x_ae_a_22", displayName: "X AE A-22", avatar: "https://i.pravatar.cc/150?img=51", verified: false },
    { username: "gerardway", displayName: "Gerard Way", avatar: "https://i.pravatar.cc/150?img=14", verified: false },
  ],
  toby: [
    { username: "crunchtech", displayName: "CrunchTech", avatar: "https://i.pravatar.cc/150?img=10", verified: true },
    { username: "x_ae_a_22", displayName: "X AE A-22", avatar: "https://i.pravatar.cc/150?img=51", verified: false },
    { username: "johndoe", displayName: "John Doe", avatar: "https://i.pravatar.cc/150?img=33", verified: false },
    { username: "nyancat221b", displayName: "Azunyan Senpai", avatar: "https://i.pravatar.cc/150?img=11", verified: false },
    { username: "davidgilmore", displayName: "David Gilmore", avatar: "https://i.pravatar.cc/150?img=13", verified: false },
  ],
};

const initialUserProfiles: Record<string, { displayName: string; bio: string; location: string; joined: string; followers: number; following: number; verified: boolean; isPrivate: boolean; translations?: Record<string, { bio: string }> }> = {
  crunchtech: { displayName: "CrunchTech", bio: "Tech news, reviews, and insights. Bringing you the latest from the world of technology.", location: "San Francisco, CA", joined: "March 2022", followers: 24500, following: 180, verified: true, isPrivate: false, translations: { fr: { bio: "Actualités tech, critiques et analyses. Nous vous apportons les dernières nouvelles du monde de la technologie." } } },
  x_ae_a_22: { displayName: "X AE A-22", bio: "Digital creator & futurist. Building the next generation of experiences.", location: "Austin, TX", joined: "January 2023", followers: 12800, following: 95, verified: false, isPrivate: false, translations: { fr: { bio: "Créateur numérique et futuriste. Construire la prochaine génération d'expériences." } } },
  johndoe: { displayName: "John Doe", bio: "Software engineer by day, photographer by night.", location: "New York, NY", joined: "June 2021", followers: 3200, following: 420, verified: false, isPrivate: false, translations: { fr: { bio: "Ingénieur logiciel le jour, photographe la nuit." } } },
  toby: { displayName: "Toby Belhome", bio: "Just vibing. Sharing my thoughts and creations.", location: "London, UK", joined: "September 2023", followers: 850, following: 215, verified: false, isPrivate: false, translations: { fr: { bio: "Juste en train de vibrer. Je partage mes pensées et mes créations." } } },
};

const defaultProfile = { displayName: "", bio: "No bio yet.", location: "Earth", joined: "2024", followers: 0, following: 0, verified: false, isPrivate: false };

interface RepostedPost {
  id: string;
  originalPostId: string;
  originalUsername: string;
  originalAvatar: string;
  originalCaption: string;
  image?: string;
  videoThumbnail?: string;
  type: string;
  repostedAt: string;
  comment?: string;
}

const userReposts: Record<string, RepostedPost[]> = {
  toby: [
    {
      id: "repost-1",
      originalPostId: "1",
      originalUsername: "crunchtech",
      originalAvatar: "https://i.pravatar.cc/150?img=10",
      originalCaption: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
      image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&h=600&fit=crop",
      type: "image",
      repostedAt: "2h ago",
      comment: "Amazing architecture!",
    },
    {
      id: "repost-2",
      originalPostId: "5",
      originalUsername: "dev_community",
      originalAvatar: "https://i.pravatar.cc/150?img=30",
      originalCaption: "",
      type: "text",
      repostedAt: "1d ago",
    },
  ],
  crunchtech: [
    {
      id: "repost-3",
      originalPostId: "3",
      originalUsername: "travel_vibes",
      originalAvatar: "https://i.pravatar.cc/150?img=20",
      originalCaption: "An amazing sunset in the Alps",
      videoThumbnail: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=600&fit=crop",
      type: "video",
      repostedAt: "3d ago",
    },
  ],
};

export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const router = useRouter();

  const isOwnProfile = username === CURRENT_USER;
  const [profiles, setProfiles] = useState(initialUserProfiles);
  const profile = profiles[username] || { ...defaultProfile, displayName: username };
  const userPosts = postsData.filter((p) => p.username === username);
  const reposts = userReposts[username] || [];
  const userAvatar = userPosts[0]?.avatar || `https://i.pravatar.cc/150?u=${username}`;
  const { isFollowing, toggleFollow, followedUsernames } = useFollowStore();
  const following = isFollowing(username);
  const [followerDelta, setFollowerDelta] = useState(0);
  const [showOriginal, setShowOriginal] = useState(false);

  // Edit bio state
  const [editBioOpen, setEditBioOpen] = useState(false);
  const [editBioValue, setEditBioValue] = useState(profile.bio);

  // Followers / Following dialog state
  const [listDialogOpen, setListDialogOpen] = useState(false);
  const [listDialogType, setListDialogType] = useState<"followers" | "following">("followers");

  const hasTranslation = lang !== "en" && !!profile.translations?.[lang];

  // Check if profile is private and viewer is not the owner and not following
  const isPrivateAndNotFollowing = profile.isPrivate && !isOwnProfile && !following;

  const getDisplayedBio = () => {
    if (showOriginal || !hasTranslation) return profile.bio === "No bio yet." ? t("social_media.no_bio") : profile.bio;
    return profile.translations?.[lang]?.bio ?? profile.bio;
  };

  const handleSaveBio = () => {
    setProfiles((prev) => ({
      ...prev,
      [username]: { ...prev[username], bio: editBioValue.trim() || "No bio yet." },
    }));
    setEditBioOpen(false);
  };

  const handleTogglePrivate = (checked: boolean) => {
    setProfiles((prev) => ({
      ...prev,
      [username]: { ...prev[username], isPrivate: checked },
    }));
  };

  const openListDialog = (type: "followers" | "following") => {
    setListDialogType(type);
    setListDialogOpen(true);
  };

  const listUsers = listDialogType === "followers"
    ? (userFollowersMap[username] || [])
    : (userFollowingMap[username] || []);

  return (
    <div className="mx-auto max-w-2xl py-4">
      {/* Back button */}
      <Button variant="ghost" size="sm" className="mb-4" onClick={() => router.back()}>
        <ArrowLeft className="size-4" />
        {t("social_media.back")}
      </Button>

      {/* Profile card */}
      <div className="overflow-hidden rounded-xl border">
        {/* Banner */}
        <div className="bg-primary/10 h-32 w-full" />

        {/* Info */}
        <div className="relative space-y-4 px-6 pb-6">
          {/* Avatar */}
          <Avatar className="border-background -mt-12 size-24 border-4">
            <AvatarImage src={userAvatar} />
            <AvatarFallback className="text-2xl">{username[0].toUpperCase()}</AvatarFallback>
          </Avatar>

          {/* Name & follow */}
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-xl font-bold">{profile.displayName}</h1>
                {profile.verified && <BadgeCheck className="text-foreground size-5" />}
              </div>
              <p className="text-muted-foreground text-sm">@{username}</p>
            </div>
            {!isOwnProfile && (
              <div className="flex gap-4">
                <Button
                  variant={following ? "ghost" : "outline"}
                  size="sm"
                  onClick={() => {
                    toggleFollow(username);
                    setFollowerDelta((prev) => prev + (following ? -1 : 1));
                  }}>
                  {following ? t("social_media.following_label") : t("social_media.follow")}
                </Button>
              </div>
            )}
          </div>

          {/* Bio */}
          <div className="flex items-start gap-2">
            <p className="text-sm">{getDisplayedBio()}</p>
            {hasTranslation && (
              <button
                type="button"
                onClick={() => setShowOriginal((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                  showOriginal ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground hover:text-foreground"
                }`}>
                <Languages className="h-3.5 w-3.5" />
                {showOriginal ? t("social_media.original") : t("social_media.translated")}
              </button>
            )}
            {isOwnProfile && (
              <Button
                variant="ghost"
                size="sm"
                className="shrink-0"
                onClick={() => {
                  setEditBioValue(profile.bio === "No bio yet." ? "" : profile.bio);
                  setEditBioOpen(true);
                }}>
                <Edit3 className="size-3.5" />
                {t("social_media.edit_bio")}
              </Button>
            )}
          </div>

          {/* Meta */}
          <div className="text-muted-foreground flex flex-wrap gap-4 text-sm">
            <span className="flex items-center gap-1">
              <MapPin className="size-4" />
              {profile.location}
            </span>
            <span className="flex items-center gap-1">
              <CalendarDays className="size-4" />
              {t("social_media.joined")} {profile.joined}
            </span>
            {profile.isPrivate && (
              <span className="flex items-center gap-1">
                <Lock className="size-3.5" />
                {t("social_media.private_profile")}
              </span>
            )}
          </div>

          {/* Stats */}
          <div className="flex gap-5 text-sm">
            <button
              type="button"
              className="hover:underline"
              onClick={() => openListDialog("following")}>
              <strong>{profile.following}</strong> <span className="text-muted-foreground">{t("social_media.profile_following")}</span>
            </button>
            <button
              type="button"
              className="hover:underline"
              onClick={() => openListDialog("followers")}>
              <strong>{(profile.followers + followerDelta).toLocaleString()}</strong> <span className="text-muted-foreground">{t("social_media.profile_followers")}</span>
            </button>
            <span>
              <strong>{userPosts.length}</strong> <span className="text-muted-foreground">{t("social_media.posts")}</span>
            </span>
          </div>

          {/* Private mode toggle (own profile only) */}
          {isOwnProfile && (
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <Label htmlFor="private-mode" className="text-sm font-medium">
                  {t("social_media.private_profile")}
                </Label>
                <p className="text-muted-foreground text-xs">
                  {t("social_media.private_profile_desc")}
                </p>
              </div>
              <Switch
                id="private-mode"
                checked={profile.isPrivate}
                onCheckedChange={handleTogglePrivate}
              />
            </div>
          )}
        </div>
      </div>

      {/* Private profile lock message */}
      {isPrivateAndNotFollowing && (
        <div className="mt-6 flex flex-col items-center gap-3 py-12 text-center">
          <Lock className="text-muted-foreground size-10" />
          <div>
            <p className="font-semibold">{t("social_media.profile_is_private")}</p>
            <p className="text-muted-foreground mt-1 text-sm">{t("social_media.follow_to_see")}</p>
          </div>
        </div>
      )}

      {/* Posts (hidden if private and not following) */}
      {!isPrivateAndNotFollowing && userPosts.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-3 text-sm font-semibold">{t("social_media.posts")}</h2>
          <div className="grid grid-cols-3 gap-2">
            {userPosts.map((p) => (
              <button
                key={p.id}
                className="group relative aspect-square cursor-pointer overflow-hidden rounded-lg"
                onClick={() => router.push(`/dashboard/apps/social-media/post/${p.id}`)}>
                {p.type === "image" && p.image ? (
                  <img src={p.image} alt="" className="size-full object-cover" />
                ) : p.type === "video" && p.videoThumbnail ? (
                  <div className="relative size-full">
                    <img src={p.videoThumbnail} alt="" className="size-full object-cover" />
                    <Play className="absolute top-2 right-2 size-5 text-white drop-shadow" />
                  </div>
                ) : (
                  <div className="bg-muted flex size-full items-center justify-center p-3">
                    <p className="text-muted-foreground line-clamp-4 text-center text-xs">{p.text || p.caption}</p>
                  </div>
                )}
                {/* Hover overlay */}
                <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                  <span className="flex items-center gap-1 text-sm font-medium text-white">
                    <ArrowBigUp className="size-4" />
                    {p.voteCount}
                  </span>
                  <span className="flex items-center gap-1 text-sm font-medium text-white">
                    <MessageCircle className="size-4" />
                    {p.comments.length}
                  </span>
                  <span className="flex items-center gap-1 text-sm font-medium text-white">
                    <Eye className="size-4" />
                    {p.views.toLocaleString()}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Reposts */}
      {!isPrivateAndNotFollowing && reposts.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold">
            <Repeat2 className="size-4" />
            {t("social_media.repost")}
          </h2>
          <div className="space-y-3">
            {reposts.map((rp) => (
              <div
                key={rp.id}
                className="cursor-pointer overflow-hidden rounded-xl border transition-colors hover:border-primary/50"
                onClick={() => router.push(`/dashboard/apps/social-media/post/${rp.originalPostId}`)}>
                {/* Repost header */}
                <div className="bg-muted/50 flex items-center gap-2 px-4 py-2 text-xs">
                  <Repeat2 className="text-green-500 size-3.5" />
                  <span className="text-muted-foreground">
                    {t("social_media.reposted_by")} <strong className="text-foreground">{profile.displayName}</strong>
                  </span>
                  <span className="text-muted-foreground ml-auto">{rp.repostedAt}</span>
                </div>
                {/* Repost comment */}
                {rp.comment && (
                  <div className="px-4 pt-2">
                    <p className="text-sm">{rp.comment}</p>
                  </div>
                )}
                {/* Original post */}
                <div className="m-3 rounded-lg border">
                  <div className="flex items-center gap-2 p-3">
                    <Avatar className="size-6">
                      <AvatarImage src={rp.originalAvatar} />
                      <AvatarFallback>{rp.originalUsername[0]}</AvatarFallback>
                    </Avatar>
                    <button
                      type="button"
                      className="text-xs font-semibold hover:underline"
                      onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/apps/social-media/profile/${rp.originalUsername}`); }}>
                      @{rp.originalUsername}
                    </button>
                  </div>
                  {rp.image && (
                    <img src={rp.image} alt="" className="w-full object-cover" style={{ maxHeight: 200 }} />
                  )}
                  {rp.videoThumbnail && (
                    <div className="relative">
                      <img src={rp.videoThumbnail} alt="" className="w-full object-cover" style={{ maxHeight: 200 }} />
                      <Play className="absolute top-2 right-2 size-5 text-white drop-shadow" />
                    </div>
                  )}
                  {rp.originalCaption && (
                    <p className="text-muted-foreground line-clamp-2 px-3 py-2 text-xs">{rp.originalCaption}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!isPrivateAndNotFollowing && userPosts.length === 0 && reposts.length === 0 && (
        <div className="text-muted-foreground mt-8 text-center text-sm">
          {t("social_media.no_posts_yet")}
        </div>
      )}

      {/* Edit Bio Dialog */}
      <Dialog open={editBioOpen} onOpenChange={setEditBioOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("social_media.edit_bio")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-bio">{t("social_media.bio_label")}</Label>
              <Textarea
                id="edit-bio"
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
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditBioOpen(false)}>
                {t("social_media.cancel")}
              </Button>
              <Button onClick={handleSaveBio}>
                {t("social_media.save_bio")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Followers / Following Dialog */}
      <Dialog open={listDialogOpen} onOpenChange={setListDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {listDialogType === "followers" ? t("social_media.followers_list") : t("social_media.following_list")}
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {listUsers.length === 0 && (
              <p className="text-muted-foreground py-8 text-center text-sm">
                {listDialogType === "followers" ? t("social_media.no_followers") : t("social_media.no_following")}
              </p>
            )}
            {listUsers.map((user) => {
              const isFollowedByViewer = followedUsernames.has(user.username);
              const isSelf = user.username === CURRENT_USER;
              return (
                <div key={user.username} className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted/50">
                  <button
                    type="button"
                    className="flex flex-1 cursor-pointer items-center gap-3"
                    onClick={() => {
                      setListDialogOpen(false);
                      router.push(`/dashboard/apps/social-media/profile/${user.username}`);
                    }}>
                    <Avatar className="size-10">
                      <AvatarImage src={user.avatar} />
                      <AvatarFallback>{user.displayName[0]}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 text-left">
                      <div className="flex items-center gap-1">
                        <p className="truncate text-sm font-medium">{user.displayName}</p>
                        {user.verified && <BadgeCheck className="text-foreground size-3.5" />}
                      </div>
                      <p className="text-muted-foreground truncate text-xs">@{user.username}</p>
                    </div>
                  </button>
                  {!isSelf && (
                    <Button
                      variant={isFollowedByViewer ? "ghost" : "outline"}
                      size="sm"
                      className="shrink-0"
                      onClick={() => toggleFollow(user.username)}>
                      {isFollowedByViewer ? t("social_media.following_label") : t("social_media.follow")}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
