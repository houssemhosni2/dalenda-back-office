"use client";

import { useState, useMemo, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Check, Edit3, Globe, ImageIcon, Lock, Search, Settings, Users, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { SocialMediaSidebar, exploreCommunities, type Community } from "./social-media-sidebar";
import { SocialMediaStories } from "./social-media-stories";
import { AsideRight } from "./aside-right";
import { PostItem } from "./post-item";

import { type Post } from "../data";
import { useFollowStore } from "../hooks/use-follow-store";
import { usePostStore } from "../hooks/use-post-store";

const defaultCommunities: Community[] = [
  {
    id: "c1",
    name: "React Developers",
    description: "A community for React enthusiasts to share tips, projects, and best practices.",
    cover: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&h=300&fit=crop",
    members: 12400,
    createdAt: "Jan 15, 2024",
    role: "moderator",
    visibility: "public",
  },
  {
    id: "c2",
    name: "UI/UX Design",
    description: "Discuss design trends, share your work, and get feedback from fellow designers.",
    cover: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&h=300&fit=crop",
    members: 8750,
    createdAt: "Mar 22, 2024",
    role: "member",
    visibility: "public",
  },
  {
    id: "c3",
    name: "Open Source",
    description: "Collaborate on open source projects and discover new repositories.",
    cover: "https://images.unsplash.com/photo-1618401471353-b98afee0b2eb?w=800&h=300&fit=crop",
    members: 5320,
    createdAt: "Jun 8, 2024",
    role: "member",
    visibility: "private",
  },
  {
    id: "c4",
    name: "Career Advice",
    description: "Share career tips, interview experiences, and job opportunities in tech.",
    members: 3100,
    createdAt: "Sep 1, 2024",
    role: "moderator",
    visibility: "private",
  },
];

export function SocialMediaView() {
  const { t } = useTranslation();
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const { allPosts, addPost, deletePost: deleteUserPost, editPost: editUserPost } = usePostStore();
  const [savedPostIds, setSavedPostIds] = useState<Set<string>>(new Set());
  const [showSaved, setShowSaved] = useState(false);
  const [showFollowing, setShowFollowing] = useState(false);
  const [showExplore, setShowExplore] = useState(false);
  const [exploreSearch, setExploreSearch] = useState("");
  const { followedUsernames, toggleFollow: handleToggleFollow } = useFollowStore();
  const [communities, setCommunities] = useState<Community[]>(defaultCommunities);
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null);
  const [editCommunityOpen, setEditCommunityOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editVisibility, setEditVisibility] = useState<"public" | "private">("public");
  const [editCoverPreview, setEditCoverPreview] = useState<string | null>(null);
  const editCoverRef = useRef<HTMLInputElement>(null);
  const [userBio, setUserBio] = useState("Just vibing. Sharing my thoughts and creations.");
  const [isProfilePrivate, setIsProfilePrivate] = useState(false);
  const [pendingRequests, setPendingRequests] = useState<Record<string, { username: string; avatar: string; requestedAt: string }[]>>({
    c4: [
      { username: "alex_coder", avatar: "https://i.pravatar.cc/150?img=45", requestedAt: "2h ago" },
      { username: "maria_dev", avatar: "https://i.pravatar.cc/150?img=46", requestedAt: "5h ago" },
      { username: "sam_writes", avatar: "https://i.pravatar.cc/150?img=47", requestedAt: "1d ago" },
    ],
  });

  // Compute trending topics dynamically from all post tags
  const trendingTopics = useMemo(() => {
    const tagCounts: Record<string, number> = {};
    for (const post of allPosts) {
      if (post.tags) {
        for (const tag of post.tags) {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        }
      }
    }
    return Object.entries(tagCounts)
      .map(([tag, posts]) => ({ tag, posts }))
      .sort((a, b) => b.posts - a.posts);
  }, [allPosts]);

  const selectedCommunity = useMemo(() => communities.find((c) => c.id === selectedCommunityId) || exploreCommunities.find((c) => c.id === selectedCommunityId), [communities, selectedCommunityId]);

  const isMemberOfSelected = useMemo(() => {
    if (!selectedCommunityId) return false;
    const joined = communities.find((c) => c.id === selectedCommunityId);
    return joined?.role === "member" || joined?.role === "moderator";
  }, [communities, selectedCommunityId]);

  const isPrivateAndNotMember = selectedCommunity?.visibility === "private" && !isMemberOfSelected;

  const filteredPosts = useMemo(() => {
    let posts = allPosts;
    if (selectedCommunityId) {
      posts = posts.filter((post) => (post as Post & { communityId?: string }).communityId === selectedCommunityId);
    }
    if (showSaved) {
      posts = posts.filter((post) => savedPostIds.has(post.id));
    }
    if (showFollowing) {
      posts = posts.filter((post) => followedUsernames.has(post.username));
    }
    if (selectedTopic) {
      posts = posts.filter((post) => post.tags?.includes(selectedTopic));
    }
    return posts;
  }, [selectedTopic, allPosts, showSaved, savedPostIds, showFollowing, followedUsernames, selectedCommunityId]);


  const handleTopicSelect = (topic: string | null) => {
    setSelectedTopic((prev) => (prev === topic ? null : topic));
  };

  const handlePostCreated = useCallback((post: Post) => {
    const taggedPost = selectedCommunityId ? { ...post, communityId: selectedCommunityId } : post;
    addPost(taggedPost as Post);
  }, [selectedCommunityId, addPost]);

  const handleToggleSave = useCallback((postId: string) => {
    setSavedPostIds((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) {
        next.delete(postId);
      } else {
        next.add(postId);
      }
      return next;
    });
  }, []);

  const handleDeletePost = useCallback((postId: string) => {
    deleteUserPost(postId);
  }, [deleteUserPost]);

  const handleEditPost = useCallback((postId: string, updates: { caption?: string; text?: string; tags?: string[] }) => {
    editUserPost(postId, updates);
  }, [editUserPost]);

  const handleCommunityCreated = useCallback((community: Community) => {
    setCommunities((prev) => [community, ...prev]);
  }, []);

  const handleLeaveCommunity = useCallback((communityId: string) => {
    setCommunities((prev) => prev.filter((c) => c.id !== communityId));
    if (selectedCommunityId === communityId) setSelectedCommunityId(null);
  }, [selectedCommunityId]);

  const handleDeleteCommunity = useCallback((communityId: string) => {
    setCommunities((prev) => prev.filter((c) => c.id !== communityId));
    if (selectedCommunityId === communityId) setSelectedCommunityId(null);
  }, [selectedCommunityId]);

  const handleApproveRequest = useCallback((communityId: string, username: string) => {
    setPendingRequests((prev) => ({
      ...prev,
      [communityId]: (prev[communityId] || []).filter((r) => r.username !== username),
    }));
    setCommunities((prev) =>
      prev.map((c) => (c.id === communityId ? { ...c, members: c.members + 1 } : c))
    );
  }, []);

  const handleRefuseRequest = useCallback((communityId: string, username: string) => {
    setPendingRequests((prev) => ({
      ...prev,
      [communityId]: (prev[communityId] || []).filter((r) => r.username !== username),
    }));
  }, []);

  const openEditCommunity = useCallback((community: Community) => {
    setEditName(community.name);
    setEditDescription(community.description);
    setEditVisibility(community.visibility);
    setEditCoverPreview(community.cover || null);
    setEditCommunityOpen(true);
  }, []);

  const handleSaveEditCommunity = useCallback(() => {
    if (!selectedCommunityId || !editName.trim()) return;
    setCommunities((prev) =>
      prev.map((c) =>
        c.id === selectedCommunityId
          ? { ...c, name: editName.trim(), description: editDescription.trim(), visibility: editVisibility, cover: editCoverPreview || undefined }
          : c
      )
    );
    setEditCommunityOpen(false);
  }, [selectedCommunityId, editName, editDescription, editVisibility, editCoverPreview]);

  const handleShareToProfile = useCallback((originalPost: Post, comment?: string): string => {
    const repostId = `repost-${Date.now()}`;
    const repost: Post = {
      ...originalPost,
      id: repostId,
      timeAgo: "Just now",
      voteCount: 0,
      views: 0,
      comments: [],
      repostedFrom: {
        username: "toby",
        displayName: "Toby Belhome",
        avatar: "https://i.pravatar.cc/150?img=19",
        comment: comment || undefined,
      },
    } as Post;
    addPost(repost);
    return repostId;
  }, [addPost]);

  const handleRemoveRepost = useCallback((repostId: string) => {
    deleteUserPost(repostId);
  }, [deleteUserPost]);

  const handleEditCommunity = useCallback((communityId: string, updates: Partial<Community>) => {
    setCommunities((prev) =>
      prev.map((c) => (c.id === communityId ? { ...c, ...updates } : c))
    );
  }, []);

  return (
    <div className="grid h-[var(--content-full-height)] flex-1 gap-4 overflow-hidden md:grid-cols-[280px_auto] lg:grid-cols-[280px_auto_280px]">
      <SocialMediaSidebar
        onPostCreated={handlePostCreated}
        savedCount={savedPostIds.size}
        showSaved={showSaved}
        onShowSaved={setShowSaved}
        followingCount={followedUsernames.size}
        showFollowing={showFollowing}
        onShowFollowing={setShowFollowing}
        showExplore={showExplore}
        onShowExplore={setShowExplore}
        onCommunityCreated={handleCommunityCreated}
        communities={communities}
        activeCommunityId={selectedCommunityId}
        onClearCommunity={() => setSelectedCommunityId(null)}
        userBio={userBio}
        onBioChange={setUserBio}
        isPrivate={isProfilePrivate}
        onPrivateChange={setIsProfilePrivate}
      />

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full px-2 sm:px-4 lg:px-6">
          <div className="space-y-4">
            {/* Stories */}
            {/* <SocialMediaStories /> */}

            {/* Community header */}
            {selectedCommunity && (
              <div className="overflow-hidden rounded-xl border">
                {/* Cover */}
                {selectedCommunity.cover ? (
                  <div className="h-32 w-full">
                    <img src={selectedCommunity.cover} alt={selectedCommunity.name} className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <div className="bg-primary/10 h-32 w-full" />
                )}

                {/* Info */}
                <div className="relative space-y-3 px-4 pb-4">
                  {/* Community avatar */}
                  <div className="bg-background -mt-8 flex size-16 items-center justify-center rounded-full border-4">
                    {selectedCommunity.cover ? (
                      <img src={selectedCommunity.cover} alt={selectedCommunity.name} className="size-full rounded-full object-cover" />
                    ) : (
                      <span className="text-primary text-xl font-bold">{selectedCommunity.name[0]}</span>
                    )}
                  </div>

                  {/* Name & description */}
                  <div>
                    <h2 className="text-lg font-bold">c/{selectedCommunity.name}</h2>
                    {selectedCommunity.description && (
                      <p className="text-muted-foreground mt-1 text-sm">{selectedCommunity.description}</p>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
                    <span className="flex items-center gap-1">
                      <Users className="size-3.5" />
                      <strong className="text-foreground">{selectedCommunity.members.toLocaleString()}</strong> {t("social_media.members")}
                    </span>
                    <span className="flex items-center gap-1 capitalize">
                      {selectedCommunity.visibility === "private" ? <Lock className="size-3.5" /> : <Globe className="size-3.5" />}
                      {selectedCommunity.visibility}
                    </span>
                    {(() => {
                      const joined = communities.find((c) => c.id === selectedCommunity.id);
                      return joined ? (
                        <span className={`rounded-full px-2 py-0.5 capitalize ${joined.role === "pending" ? "bg-yellow-500/10 text-yellow-600" : "bg-muted text-foreground"}`}>
                          {joined.role === "pending" ? t("social_media.pending_approval") : joined.role === "moderator" ? t("social_media.moderator") : t("social_media.member")}
                        </span>
                      ) : null;
                    })()}
                    <span>{t("social_media.created")} {selectedCommunity.createdAt}</span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {(() => {
                      const joined = communities.find((c) => c.id === selectedCommunity.id);
                      if (joined?.role === "moderator") return (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditCommunity(selectedCommunity)}>
                            <Edit3 className="size-3.5" />
                            {t("common.edit")}
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteCommunity(selectedCommunity.id)}>
                            {t("social_media.delete")}
                          </Button>
                        </>
                      );
                      if (joined?.role === "member") return (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleLeaveCommunity(selectedCommunity.id)}>
                          {t("social_media.leave")}
                        </Button>
                      );
                      if (joined?.role === "pending") return (
                        <Button size="sm" variant="secondary" disabled>
                          {t("social_media.pending_approval")}
                        </Button>
                      );
                      return (
                        <Button
                          size="sm"
                          onClick={() => {
                            if (selectedCommunity.visibility === "private") {
                              setCommunities((prev) => {
                                if (prev.some((c) => c.id === selectedCommunity.id)) return prev;
                                return [...prev, { ...selectedCommunity, role: "pending" }];
                              });
                            } else {
                              setCommunities((prev) => {
                                if (prev.some((c) => c.id === selectedCommunity.id)) return prev;
                                return [...prev, { ...selectedCommunity, members: selectedCommunity.members + 1, role: "member" }];
                              });
                            }
                          }}>
                          {selectedCommunity.visibility === "private" ? t("social_media.request_to_join") : t("social_media.join_community")}
                        </Button>
                      );
                    })()}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedCommunityId(null)}>
                      {t("social_media.back_to_feed")}
                    </Button>
                  </div>

                  {/* Pending Requests (moderator only) */}
                  {(() => {
                    const joined = communities.find((c) => c.id === selectedCommunity.id);
                    const requests = pendingRequests[selectedCommunity.id] || [];
                    if (joined?.role !== "moderator" || requests.length === 0) return null;
                    return (
                      <div className="space-y-2 border-t pt-3">
                        <p className="text-sm font-semibold">{t("social_media.pending_requests")} ({requests.length})</p>
                        <div className="space-y-2">
                          {requests.map((req) => (
                            <div key={req.username} className="flex items-center gap-3">
                              <Avatar className="size-8">
                                <AvatarImage src={req.avatar} />
                                <AvatarFallback>{req.username[0]}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{req.username}</p>
                                <p className="text-muted-foreground text-xs">{req.requestedAt}</p>
                              </div>
                              <div className="flex gap-1">
                                <Button
                                  size="sm"
                                  variant="default"
                                  className="h-7 text-xs"
                                  onClick={() => handleApproveRequest(selectedCommunity.id, req.username)}>
                                  <Check className="size-3" />
                                  {t("social_media.approve")}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  className="h-7 text-xs"
                                  onClick={() => handleRefuseRequest(selectedCommunity.id, req.username)}>
                                  <X className="size-3" />
                                  {t("social_media.refuse")}
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* Edit Community Dialog */}
            <Dialog open={editCommunityOpen} onOpenChange={setEditCommunityOpen}>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>{t("social_media.edit_community")}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  {/* Cover */}
                  {editCoverPreview ? (
                    <div className="relative">
                      <img src={editCoverPreview} alt="Cover" className="h-32 w-full rounded-lg object-cover" />
                      <Button
                        variant="secondary"
                        size="icon"
                        className="absolute top-2 right-2 size-6"
                        onClick={() => setEditCoverPreview(null)}>
                        <X className="size-3" />
                      </Button>
                    </div>
                  ) : (
                    <div
                      className="flex h-32 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed"
                      onClick={() => editCoverRef.current?.click()}>
                      <ImageIcon className="text-muted-foreground/50 size-8" />
                      <p className="text-muted-foreground mt-1 text-xs">{t("social_media.add_cover_image")}</p>
                      <input
                        ref={editCoverRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setEditCoverPreview(URL.createObjectURL(file));
                        }}
                      />
                    </div>
                  )}

                  {/* Name */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">{t("social_media.community_name")}</label>
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </div>

                  {/* Description */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">{t("social_media.description")}</label>
                    <Textarea
                      className="min-h-20 resize-none"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                    />
                  </div>

                  {/* Visibility */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">{t("social_media.visibility")}</label>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant={editVisibility === "public" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setEditVisibility("public")}>
                        <Globe className="size-3.5" />
                        {t("social_media.public")}
                      </Button>
                      <Button
                        type="button"
                        variant={editVisibility === "private" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setEditVisibility("private")}>
                        <Settings className="size-3.5" />
                        {t("social_media.private")}
                      </Button>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setEditCommunityOpen(false)}>
                      {t("social_media.cancel")}
                    </Button>
                    <Button disabled={!editName.trim()} onClick={handleSaveEditCommunity}>
                      {t("social_media.save_changes")}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* Explore Communities View */}
            {showExplore && !selectedCommunityId && (() => {
              const joinedIds = new Set(communities.map((c) => c.id));
              const filtered = exploreCommunities.filter(
                (c) => !joinedIds.has(c.id) && (c.name.toLowerCase().includes(exploreSearch.toLowerCase()) || c.description.toLowerCase().includes(exploreSearch.toLowerCase()))
              );
              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">{t("social_media.explore_communities")}</h2>
                    <Button variant="ghost" size="sm" onClick={() => setShowExplore(false)}>{t("social_media.back_to_feed")}</Button>
                  </div>
                  <div className="relative">
                    <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <Input
                      placeholder={t("social_media.search_communities")}
                      className="pl-9"
                      value={exploreSearch}
                      onChange={(e) => setExploreSearch(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {filtered.map((community) => {
                      return (
                      <div
                        key={community.id}
                        className="hover:border-primary/50 cursor-pointer overflow-hidden rounded-xl border transition-colors"
                        onClick={() => {
                          setSelectedCommunityId(community.id);
                          setShowExplore(false);
                        }}>
                        {community.cover ? (
                          <img src={community.cover} alt={community.name} className="h-28 w-full object-cover" />
                        ) : (
                          <div className="bg-primary/10 flex h-28 items-center justify-center">
                            <Users className="text-primary/30 size-10" />
                          </div>
                        )}
                        <div className="space-y-3 p-4">
                          <div>
                            <h3 className="font-semibold">{community.name}</h3>
                            <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">{community.description}</p>
                          </div>
                          <div className="text-muted-foreground flex items-center gap-3 text-xs">
                            <span className="flex items-center gap-1">
                              <Users className="size-3.5" />
                              {community.members.toLocaleString()} members
                            </span>
                            <span className="flex items-center gap-1 capitalize">
                              {community.visibility === "private" ? <Lock className="size-3.5" /> : <Globe className="size-3.5" />}
                              {community.visibility}
                            </span>
                          </div>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                  {filtered.length === 0 && (
                    <div className="text-muted-foreground py-12 text-center text-sm">
                      {exploreSearch ? t("social_media.no_communities_found") : t("social_media.all_communities_joined")}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Filter indicators */}
            {!showExplore && (selectedTopic || showSaved || showFollowing) && !selectedCommunityId && (
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-sm">
                  {showFollowing && t("social_media.following")}
                  {showFollowing && (showSaved || selectedTopic) && " · "}
                  {showSaved && t("social_media.saved_posts")}
                  {showSaved && selectedTopic && " · "}
                  {selectedTopic && `#${selectedTopic}`}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs"
                  onClick={() => {
                    setSelectedTopic(null);
                    setShowSaved(false);
                    setShowFollowing(false);
                  }}>
                  {t("social_media.clear")}
                </Button>
              </div>
            )}

            {/* Private community lock message */}
            {!showExplore && isPrivateAndNotMember && (
              <div className="flex flex-col items-center gap-3 py-12 text-center">
                <Lock className="text-muted-foreground size-10" />
                <div>
                  <p className="font-semibold">{t("social_media.private_community")}</p>
                  <p className="text-muted-foreground mt-1 text-sm">{t("social_media.join_to_see")}</p>
                </div>
              </div>
            )}

            {/* Posts */}
            {!showExplore && !isPrivateAndNotMember && (
              <div className="space-y-4 divide-y lg:space-y-6 [&>div]:py-4">
                {filteredPosts.map((post) => (
                  <PostItem
                    key={post.id}
                    post={post}
                    isSaved={savedPostIds.has(post.id)}
                    isFollowing={followedUsernames.has(post.username)}
                    onToggleSave={handleToggleSave}
                    onToggleFollow={handleToggleFollow}
                    onDeletePost={handleDeletePost}
                    onEditPost={handleEditPost}
                    communities={communities}
                    onSelectCommunity={setSelectedCommunityId}
                    onShareToProfile={handleShareToProfile}
                    onRemoveRepost={handleRemoveRepost}
                  />
                ))}

                {filteredPosts.length === 0 && (
                  <div className="text-muted-foreground py-8 text-center text-sm">
                    {selectedCommunityId ? t("social_media.no_posts_community") : showFollowing ? t("social_media.no_posts_following") : showSaved ? t("social_media.no_posts_saved") : t("social_media.no_posts_topic")}
                  </div>
                )}

                {filteredPosts.length > 0 && (
                  <div className="text-center">
                    <Button variant="outline">{t("social_media.more_posts")}</Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <AsideRight
        selectedTopic={selectedTopic}
        onTopicSelect={handleTopicSelect}
        followedUsernames={followedUsernames}
        onToggleFollow={handleToggleFollow}
        communities={communities}
        selectedCommunityId={selectedCommunityId}
        onSelectCommunity={setSelectedCommunityId}
        trendingTopics={trendingTopics}
      />
    </div>
  );
}
