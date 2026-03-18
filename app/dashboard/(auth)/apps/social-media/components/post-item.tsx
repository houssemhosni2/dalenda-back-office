"use client";

import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";
import {
  ArrowBigDown,
  ArrowBigUp,
  BadgeCheck,
  Bookmark,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Flag,
  History,
  Link2,
  MessageCircle,
  Mic,
  MicOff,
  MoreHorizontal,
  Pencil,
  Play,
  Repeat2,
  Trash2,
  Users,
  Languages,
  UserX,
  X
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

import { Post } from "../data";
import { useSpeechToText } from "../hooks/use-speech-to-text";
import type { Community } from "./social-media-sidebar";
import { CommentEditor } from "./comment-editor";

interface PostItemProps {
  post: Post;
  isSaved?: boolean;
  isFollowing?: boolean;
  onToggleSave?: (postId: string) => void;
  onToggleFollow?: (username: string) => void;
  onDeletePost?: (postId: string) => void;
  onEditPost?: (postId: string, updates: { caption?: string; text?: string; tags?: string[] }) => void;
  communities?: Community[];
  onSelectCommunity?: (id: string) => void;
  onShareToProfile?: (post: Post, comment?: string) => string | void;
  onRemoveRepost?: (repostId: string) => void;
}

export function PostItem({ post, isSaved = false, isFollowing = true, onToggleSave, onToggleFollow, onDeletePost, onEditPost, communities = [], onSelectCommunity, onShareToProfile, onRemoveRepost }: PostItemProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const router = useRouter();
  const [votedPosts, setVotedPosts] = useState<Record<string, "up" | "down">>({});
  const [voteCount, setVoteCount] = useState(post.voteCount);

  const [newComments, setNewComments] = useState<Record<string, string>>({});
  const [votedComments, setVotedComments] = useState<Record<string, "up" | "down">>({});
  const [comments, setComments] = useState(post.comments);
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [repostId, setRepostId] = useState<string | null>(null);
  const [repostDialogOpen, setRepostDialogOpen] = useState(false);
  const [repostComment, setRepostComment] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editContent, setEditContent] = useState(post.type === "text" ? (post.text || "") : (post.caption || ""));
  const [editTags, setEditTags] = useState<string[]>(post.tags || []);
  const [editTagInput, setEditTagInput] = useState("");
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState("");
  const [showHistory, setShowHistory] = useState<string | null>(null);
  const [reported, setReported] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [commentDialogOpen, setCommentDialogOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reports, setReports] = useState(post.reports || []);
  const [showOriginal, setShowOriginal] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleCommentSpeech = useCallback((text: string) => {
    setNewComments((prev) => {
      const current = prev[post.id] || "";
      const base = current.endsWith(" ") || current === "" ? current : current + " ";
      return { ...prev, [post.id]: base + text };
    });
  }, [post.id]);
  const { isListening: isCommentListening, toggle: toggleCommentSpeech } = useSpeechToText(handleCommentSpeech);

  const handleReplySpeech = useCallback((text: string) => {
    if (!replyingTo) return;
    setReplyInputs((prev) => {
      const current = prev[replyingTo] || "";
      const base = current.endsWith(" ") || current === "" ? current : current + " ";
      return { ...prev, [replyingTo]: base + text };
    });
  }, [replyingTo]);
  const { isListening: isReplyListening, toggle: toggleReplySpeech } = useSpeechToText(handleReplySpeech);

  const hasTranslation = lang !== "en" && !!(post.translations?.[lang]);

  const getPostCaption = () => {
    if (showOriginal || !hasTranslation) return post.caption;
    return post.translations?.[lang]?.caption ?? post.caption;
  };

  const getPostText = () => {
    if (showOriginal || !hasTranslation) return post.text;
    return post.translations?.[lang]?.text ?? post.text;
  };

  const getCommentText = (comment: { text: string; translations?: Record<string, { text: string }> }) => {
    if (showOriginal || lang === "en" || !comment.translations?.[lang]) return comment.text;
    return comment.translations[lang].text;
  };

  if (hidden) return (
    <div className="flex items-center justify-between rounded-xl border p-4">
      <div className="flex items-center gap-2">
        <EyeOff className="text-muted-foreground size-4" />
        <span className="text-muted-foreground text-sm">{t("social_media.post_hidden")}</span>
      </div>
      <Button variant="ghost" size="sm" onClick={() => setHidden(false)}>
        {t("social_media.undo")}
      </Button>
    </div>
  );

  const handleVote = (postId: string, direction: "up" | "down") => {
    const current = votedPosts[postId];
    setVotedPosts((prev) => {
      if (current === direction) {
        const { [postId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [postId]: direction };
    });
    if (current === direction) {
      setVoteCount((c) => c + (direction === "up" ? -1 : 1));
    } else if (current) {
      setVoteCount((c) => c + (direction === "up" ? 2 : -2));
    } else {
      setVoteCount((c) => c + (direction === "up" ? 1 : -1));
    }
  };

  const toggleSave = (postId: string) => {
    onToggleSave?.(postId);
  };


  const handleCommentVote = (commentId: string, direction: "up" | "down") => {
    setVotedComments((prev) => {
      const current = prev[commentId];
      if (current === direction) {
        const { [commentId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [commentId]: direction };
    });
  };

  const handleAddComment = (postId: string, html?: string) => {
    const commentText = html || newComments[postId]?.trim();
    if (!commentText) return;

    const newComment = {
      id: Date.now().toString(),
      username: "You",
      avatar: "https://i.pravatar.cc/150?img=50",
      text: commentText,
      timeAgo: "now",
      votes: 0,
      replies: [],
    };
    setComments((prev) => [...prev, newComment]);
    setNewComments((prev) => ({ ...prev, [postId]: "" }));
  };

  const handleReply = (commentId: string) => {
    const replyText = replyInputs[commentId]?.trim()
    if (!replyText) return

    const newReply = {
      id: Date.now().toString(),
      username: "You",
      avatar: "https://i.pravatar.cc/150?img=51",
      text: replyText,
      timeAgo: "now",
      votes: 0,
      replies: []
    }

    setComments(prev =>
      prev.map(comment =>
        comment.id === commentId
          ? { ...comment, replies: [...(comment.replies || []), newReply] }
          : comment
      )
    )

    setReplyInputs(prev => ({ ...prev, [commentId]: "" }))
  }

  const stripHtml = (html: string) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  };

  const startEditComment = (commentId: string, currentText: string) => {
    setEditingComment(commentId);
    setEditCommentText(currentText.startsWith("<") ? stripHtml(currentText) : currentText);
  };

  const saveEditComment = (commentId: string) => {
    const newText = editCommentText.trim();
    if (!newText) return;
    setComments(prev =>
      prev.map(comment => {
        if (comment.id === commentId) {
          return { ...comment, text: newText, editHistory: [...(comment.editHistory || []), comment.text] };
        }
        return {
          ...comment,
          replies: (comment.replies || []).map(reply =>
            reply.id === commentId
              ? { ...reply, text: newText, editHistory: [...(reply.editHistory || []), reply.text] }
              : reply
          ),
        };
      })
    );
    setEditingComment(null);
    setEditCommentText("");
  };

  const repostedFrom = (post as Post & { repostedFrom?: { username: string; displayName: string; avatar: string; comment?: string } }).repostedFrom;

  return (
    <div className="space-y-3 rounded-xl border">
      {/* Repost indicator */}
      {repostedFrom && (
        <div className="space-y-1 px-4 pt-3">
          <div className="flex items-center gap-2 text-xs">
            <Repeat2 className="size-3.5 text-green-500" />
            <button
              type="button"
              className="text-muted-foreground hover:underline"
              onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/apps/social-media/profile/${repostedFrom.username}`); }}>
              {t("social_media.reposted_by")} <strong className="text-foreground">{repostedFrom.displayName}</strong>
            </button>
          </div>
          {repostedFrom.comment && (
            <p className="text-sm pl-5">{repostedFrom.comment}</p>
          )}
        </div>
      )}
      <div className="space-y-3 px-4">
        {/* Community Header */}
        {(() => {
          const communityId = (post as Post & { communityId?: string }).communityId;
          const community = communityId ? communities.find((c) => c.id === communityId) : undefined;
          return community ? (
            <button
              className="hover:bg-accent flex items-center gap-2 rounded-lg p-1 transition-colors"
              onClick={() => onSelectCommunity?.(community.id)}>
              {community.cover ? (
                <img src={community.cover} alt={community.name} className="size-6 rounded-full object-cover" />
              ) : (
                <div className="bg-primary/10 flex size-6 items-center justify-center rounded-full">
                  <Users className="text-primary size-3" />
                </div>
              )}
              <span className="text-sm font-semibold">c/{community.name}</span>
            </button>
          ) : null;
        })()}

        {/* Post Header */}
        <div className="flex items-start justify-between">
          <button className="flex cursor-pointer items-center gap-3" onClick={() => router.push(`/dashboard/apps/social-media/profile/${post.username}`)}>
            <Avatar>
              <AvatarImage src={post.avatar} />
              <AvatarFallback>{post.username[0]}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-0.5 text-left">
              <div className="flex items-center gap-1">
                <span className="text-sm font-semibold hover:underline">{post.username}</span>
                {post.verified && <BadgeCheck className="text-foreground size-4" />}
              </div>
              <span className="text-muted-foreground text-xs">{post.timeAgo}</span>
            </div>
          </button>
          <div className="flex items-center gap-1">
          {hasTranslation && (
            <button
              type="button"
              onClick={() => setShowOriginal((v) => !v)}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                showOriginal ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground hover:text-foreground"
              }`}>
              <Languages className="h-3.5 w-3.5" />
              {showOriginal ? t("social_media.original") : t("social_media.translated")}
            </button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => toggleSave(post.id)}>
                <Bookmark className={isSaved ? "fill-current" : ""} />
                {isSaved ? t("social_media.unsave_post_label") : t("social_media.save_post_label")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => {
                try {
                  navigator.clipboard.writeText(`https://jaido.app/post/${post.id}`);
                } catch {
                  const ta = document.createElement("textarea");
                  ta.value = `https://jaido.app/post/${post.id}`;
                  document.body.appendChild(ta);
                  ta.select();
                  document.execCommand("copy");
                  document.body.removeChild(ta);
                }
                toast.success(t("social_media.link_copied"));
              }}>
                <Link2 />
                {t("social_media.copy_link_menu")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => {
                if (reposted && repostId) {
                  onRemoveRepost?.(repostId);
                  setReposted(false);
                  setRepostId(null);
                  toast.success(t("social_media.repost_removed"));
                } else if (!reposted) {
                  setRepostComment("");
                  setRepostDialogOpen(true);
                }
              }}>
                <Repeat2 className={reposted ? "text-green-500" : ""} />
                {reposted ? t("social_media.undo_repost") : t("social_media.share_to_profile")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setHidden(true)}>
                <EyeOff />
                {t("social_media.hide_post")}
              </DropdownMenuItem>
              {post.username !== "toby" && (
                <DropdownMenuItem onClick={() => onToggleFollow?.(post.username)}>
                  <UserX />
                  {isFollowing ? t("social_media.unfollow_user") : t("social_media.follow_user")} @{post.username}
                </DropdownMenuItem>
              )}
              {post.username === "toby" && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setEditOpen(true)}>
                    <Edit3 />
                    {t("social_media.edit_post")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive"
                    onClick={() => {
                      onDeletePost?.(post.id);
                      toast.success(t("social_media.post_deleted"));
                    }}>
                    <Trash2 />
                    {t("social_media.delete_post")}
                  </DropdownMenuItem>
                </>
              )}
              {post.username !== "toby" && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive"
                    disabled={reported}
                    onClick={() => setReportOpen(true)}>
                    <Flag />
                    {reported ? t("social_media.reported") : t("social_media.report_post")}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          </div>
        </div>

        {/* Caption */}
        {post.caption && (
          <div className="text-sm">
            <p className={expanded ? "whitespace-pre-line" : "line-clamp-4"}>
              <span className="mr-1 font-semibold">{post.username}</span>
              {getPostCaption()}
            </p>
            {!expanded && (post.caption.length > 200 || post.caption.split("\n").length > 4) && (
              <button
                className="text-muted-foreground hover:text-foreground mt-1 text-xs font-medium"
                onClick={() => setExpanded(true)}
              >
                ...{t("social_media.show_more")}
              </button>
            )}
          </div>
        )}

        {/* Tags */}
        {post.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {post.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                #{tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Post Content */}
        {post.type === "image" && post.image && (
          <div className="cursor-pointer overflow-hidden rounded-lg" onClick={() => router.push(`/dashboard/apps/social-media/post/${post.id}`)}>
            <img src={post.image} alt="Post" className="aspect-video w-full object-cover" />
          </div>
        )}

        {post.type === "video" && post.videoThumbnail && (
          <div className="relative cursor-pointer overflow-hidden rounded-lg" onClick={() => router.push(`/dashboard/apps/social-media/post/${post.id}`)}>
            {post.videoThumbnail.startsWith("blob:") ? (
              <video
                src={post.videoThumbnail}
                controls
                onClick={(e) => e.stopPropagation()}
                className="aspect-video w-full rounded-lg object-cover"
              />
            ) : (
              <>
                <img
                  src={post.videoThumbnail}
                  alt="Video thumbnail"
                  className="aspect-video w-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <div className="bg-background/90 flex h-16 w-16 items-center justify-center rounded-full">
                    <Play className="h-8 w-8 fill-current" />
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {post.type === "text" && post.text && (
          <div className="rounded-lg">
            <p className={`text-sm ${expanded ? "whitespace-pre-line" : "line-clamp-4 whitespace-pre-line"}`}>{getPostText()}</p>
            {!expanded && (post.text.length > 200 || post.text.split("\n").length > 4) && (
              <button
                className="text-muted-foreground hover:text-foreground mt-1 text-xs font-medium"
                onClick={() => setExpanded(true)}
              >
                ...{t("social_media.show_more")}
              </button>
            )}
          </div>
        )}

        {/* Post Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <div className="flex items-center gap-0">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                onClick={() => handleVote(post.id, "up")}>
                <ArrowBigUp
                  className={votedPosts[post.id] === "up" ? "fill-primary text-primary" : ""}
                />
              </Button>
              <span className="min-w-8 text-center text-sm font-semibold" suppressHydrationWarning>
                {voteCount.toLocaleString()}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                onClick={() => handleVote(post.id, "down")}>
                <ArrowBigDown
                  className={votedPosts[post.id] === "down" ? "fill-destructive text-destructive" : ""}
                />
              </Button>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              onClick={() => setCommentDialogOpen(true)}>
              <MessageCircle />
            </Button>
            <Button
              variant="ghost"
              className={`rounded-full ${reposted ? "text-green-500" : ""}`}
              size="icon"
              onClick={() => {
                if (reposted && repostId) {
                  onRemoveRepost?.(repostId);
                  setReposted(false);
                  setRepostId(null);
                  toast.success(t("social_media.repost_removed"));
                } else if (!reposted) {
                  setRepostComment("");
                  setRepostDialogOpen(true);
                }
              }}>
              <Repeat2 className={reposted ? "fill-green-500" : ""} />
            </Button>
          </div>
          <Button
            variant="ghost"
            className="rounded-full"
            size="icon"
            onClick={() => toggleSave(post.id)}>
            <Bookmark
              className={` ${isSaved ? "fill-blue-500 text-blue-500" : ""}`}
            />
          </Button>
        </div>

        {/* Views */}
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground flex items-center gap-1 text-sm">
            <Eye className="size-3.5" />
            {post.views.toLocaleString()}
          </span>
        </div>

        {/* Comments Link */}
        <Button
          variant="link"
          className="text-muted-foreground hover:text-foreground h-auto p-0 text-xs font-normal"
          onClick={() => setCommentDialogOpen(true)}>
          {t("social_media.view_all_comments", { count: comments.length })}
        </Button>
      </div>

      {/* Comment Dialog */}
      <Dialog open={commentDialogOpen} onOpenChange={setCommentDialogOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
          <DialogTitle className="sr-only">Post by {post.username}</DialogTitle>
          {/* Dialog header with user info */}
          <div className="flex items-center gap-3 border-b px-4 py-3">
            <button className="cursor-pointer" onClick={() => { setCommentDialogOpen(false); router.push(`/dashboard/apps/social-media/profile/${post.username}`); }}>
              <Avatar className="size-9">
                <AvatarImage src={post.avatar} />
                <AvatarFallback>{post.username[0]}</AvatarFallback>
              </Avatar>
            </button>
            <div className="flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold">{post.username}</span>
                {post.verified && <BadgeCheck className="text-primary size-4" />}
              </div>
              <span className="text-muted-foreground text-xs">{post.timeAgo}</span>
            </div>
          </div>

          {/* Post content */}
          <div className="flex-1 overflow-y-auto">
            <div className="space-y-3 p-4">
              {/* Caption / Text */}
              {post.caption && (
                <p className="text-sm">
                  <span className="mr-1 font-semibold">{post.username}</span>
                  {getPostCaption()}
                </p>
              )}
              {post.type === "text" && post.text && (
                <p className="text-sm whitespace-pre-line">{getPostText()}</p>
              )}

              {/* Tags */}
              {post.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {post.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      #{tag}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Image */}
              {post.type === "image" && post.image && (
                <div className="overflow-hidden rounded-lg">
                  <img src={post.image} alt="Post" className="w-full object-cover" />
                </div>
              )}

              {/* Video */}
              {post.type === "video" && post.videoThumbnail && (
                <div className="overflow-hidden rounded-lg">
                  {post.videoThumbnail.startsWith("blob:") ? (
                    <video src={post.videoThumbnail} controls className="w-full rounded-lg" />
                  ) : (
                    <div className="relative">
                      <img src={post.videoThumbnail} alt="Video" className="w-full object-cover" />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <div className="bg-background/90 flex h-16 w-16 items-center justify-center rounded-full">
                          <Play className="h-8 w-8 fill-current" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Post actions */}
              <div className="flex items-center gap-1 border-y py-2">
                <div className="flex items-center gap-0">
                  <Button variant="ghost" size="icon" className="size-8 rounded-full" onClick={() => handleVote(post.id, "up")}>
                    <ArrowBigUp className={`size-5 ${votedPosts[post.id] === "up" ? "fill-primary text-primary" : ""}`} />
                  </Button>
                  <span className="min-w-6 text-center text-sm font-semibold" suppressHydrationWarning>{voteCount.toLocaleString()}</span>
                  <Button variant="ghost" size="icon" className="size-8 rounded-full" onClick={() => handleVote(post.id, "down")}>
                    <ArrowBigDown className={`size-5 ${votedPosts[post.id] === "down" ? "fill-destructive text-destructive" : ""}`} />
                  </Button>
                </div>
                <span className="text-muted-foreground ml-auto flex items-center gap-1 text-xs">
                  <MessageCircle className="size-3.5" />
                  {comments.length}
                </span>
              </div>

              {/* Comments */}
              <div className="space-y-3">
                {comments.map((comment) => {
                  const hasReplies = (comment.replies && comment.replies.length > 0) || replyingTo === comment.id;
                  return (
                    <div key={comment.id} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <button className="cursor-pointer" onClick={() => { setCommentDialogOpen(false); router.push(`/dashboard/apps/social-media/profile/${comment.username}`); }}>
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={comment.avatar} />
                            <AvatarFallback>{comment.username[0]}</AvatarFallback>
                          </Avatar>
                        </button>
                        {hasReplies && <div className="bg-border mt-1 w-0.5 flex-1" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <button className="cursor-pointer text-sm font-semibold hover:underline" onClick={() => { setCommentDialogOpen(false); router.push(`/dashboard/apps/social-media/profile/${comment.username}`); }}>{comment.username}</button>
                            {editingComment === comment.id ? (
                              <div className="mt-1 flex gap-2">
                                <Input className="h-8 flex-1 text-sm" value={editCommentText} onChange={(e) => setEditCommentText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveEditComment(comment.id); if (e.key === "Escape") setEditingComment(null); }} autoFocus />
                                <Button size="sm" className="h-8" onClick={() => saveEditComment(comment.id)}><Check className="size-3.5" /></Button>
                                <Button size="sm" variant="ghost" className="h-8" onClick={() => setEditingComment(null)}><X className="size-3.5" /></Button>
                              </div>
                            ) : (
                              <>
                                {comment.text.startsWith("<") ? (
                                  <span className="comment-rich-text ml-2 text-sm [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_code]:bg-muted [&_code]:rounded [&_code]:px-1 [&_code]:text-xs" dangerouslySetInnerHTML={{ __html: getCommentText(comment) }} />
                                ) : (
                                  <span className="ml-2 text-sm">{getCommentText(comment)}</span>
                                )}
                                {comment.editHistory && comment.editHistory.length > 0 && (
                                  <span className="text-muted-foreground ml-1 text-xs italic">({t("social_media.edited")})</span>
                                )}
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-0">
                            <button className={`cursor-pointer rounded p-0.5 transition-colors hover:bg-accent ${votedComments[comment.id] === "up" ? "text-primary" : "text-muted-foreground"}`} onClick={() => handleCommentVote(comment.id, "up")}>
                              <ArrowBigUp className={`size-4 ${votedComments[comment.id] === "up" ? "fill-primary" : ""}`} />
                            </button>
                            <span className="min-w-5 text-center text-xs font-medium">{comment.votes + (votedComments[comment.id] === "up" ? 1 : votedComments[comment.id] === "down" ? -1 : 0)}</span>
                            <button className={`cursor-pointer rounded p-0.5 transition-colors hover:bg-accent ${votedComments[comment.id] === "down" ? "text-destructive" : "text-muted-foreground"}`} onClick={() => handleCommentVote(comment.id, "down")}>
                              <ArrowBigDown className={`size-4 ${votedComments[comment.id] === "down" ? "fill-destructive" : ""}`} />
                            </button>
                          </div>
                        </div>
                        <div className="mt-1 flex items-center gap-3">
                          <span className="text-muted-foreground text-xs">{comment.timeAgo}</span>
                          <button className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium" onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}>{t("social_media.reply")}</button>
                          {comment.username === "You" && (
                            <button className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium" onClick={() => startEditComment(comment.id, comment.text)} title="Edit"><Pencil className="size-3" /></button>
                          )}
                          {comment.editHistory && comment.editHistory.length > 0 && (
                            <button className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium" onClick={() => setShowHistory(showHistory === comment.id ? null : comment.id)}><History className="size-3" /></button>
                          )}
                        </div>
                        {showHistory === comment.id && comment.editHistory && comment.editHistory.length > 0 && (
                          <div className="bg-muted/50 mt-2 space-y-1 rounded-lg p-2">
                            <p className="text-muted-foreground text-xs font-medium">{t("social_media.edit_history")}</p>
                            {comment.editHistory.map((oldText, i) => (
                              <div key={i} className="text-muted-foreground border-l-2 pl-2 text-xs">
                                {oldText.startsWith("<") ? <span dangerouslySetInnerHTML={{ __html: oldText }} /> : <span>{oldText}</span>}
                              </div>
                            ))}
                          </div>
                        )}
                        {/* Replies */}
                        {comment.replies?.map((reply, replyIndex) => {
                          const isLastReply = replyIndex === (comment.replies?.length ?? 0) - 1 && replyingTo !== comment.id;
                          return (
                            <div key={reply.id} className="relative mt-2 ml-[-28px] flex gap-3 pl-7">
                              <div className="bg-border absolute top-3 left-0 h-0.5 w-7" />
                              {!isLastReply && <div className="bg-border absolute top-0 left-0 h-full w-0.5" />}
                              {isLastReply && <div className="bg-border absolute top-0 left-0 h-3 w-0.5" />}
                              <button className="relative z-10 cursor-pointer" onClick={() => { setCommentDialogOpen(false); router.push(`/dashboard/apps/social-media/profile/${reply.username}`); }}>
                                <Avatar className="h-6 w-6">
                                  <AvatarImage src={reply.avatar} />
                                  <AvatarFallback>{reply.username[0]}</AvatarFallback>
                                </Avatar>
                              </button>
                              <div className="relative z-10 flex-1">
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <button className="cursor-pointer text-sm font-semibold hover:underline" onClick={() => { setCommentDialogOpen(false); router.push(`/dashboard/apps/social-media/profile/${reply.username}`); }}>{reply.username}</button>
                                    {editingComment === reply.id ? (
                                      <div className="mt-1 flex gap-2">
                                        <Input className="h-7 flex-1 text-sm" value={editCommentText} onChange={(e) => setEditCommentText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveEditComment(reply.id); if (e.key === "Escape") setEditingComment(null); }} autoFocus />
                                        <Button size="sm" className="h-7" onClick={() => saveEditComment(reply.id)}><Check className="size-3" /></Button>
                                        <Button size="sm" variant="ghost" className="h-7" onClick={() => setEditingComment(null)}><X className="size-3" /></Button>
                                      </div>
                                    ) : (
                                      <>
                                        {reply.text.startsWith("<") ? (
                                          <span className="comment-rich-text ml-2 text-sm [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_code]:bg-muted [&_code]:rounded [&_code]:px-1 [&_code]:text-xs" dangerouslySetInnerHTML={{ __html: getCommentText(reply) }} />
                                        ) : (
                                          <span className="ml-2 text-sm">{getCommentText(reply)}</span>
                                        )}
                                        {reply.editHistory && reply.editHistory.length > 0 && (
                                          <span className="text-muted-foreground ml-1 text-xs italic">({t("social_media.edited")})</span>
                                        )}
                                      </>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-0">
                                    <button className={`cursor-pointer rounded p-0.5 transition-colors hover:bg-accent ${votedComments[reply.id] === "up" ? "text-primary" : "text-muted-foreground"}`} onClick={() => handleCommentVote(reply.id, "up")}>
                                      <ArrowBigUp className={`size-3.5 ${votedComments[reply.id] === "up" ? "fill-primary" : ""}`} />
                                    </button>
                                    <span className="min-w-4 text-center text-xs font-medium">{reply.votes + (votedComments[reply.id] === "up" ? 1 : votedComments[reply.id] === "down" ? -1 : 0)}</span>
                                    <button className={`cursor-pointer rounded p-0.5 transition-colors hover:bg-accent ${votedComments[reply.id] === "down" ? "text-destructive" : "text-muted-foreground"}`} onClick={() => handleCommentVote(reply.id, "down")}>
                                      <ArrowBigDown className={`size-3.5 ${votedComments[reply.id] === "down" ? "fill-destructive" : ""}`} />
                                    </button>
                                  </div>
                                </div>
                                <div className="mt-1 flex items-center gap-3">
                                  <span className="text-muted-foreground text-xs">{reply.timeAgo}</span>
                                  <button className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium" onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}>{t("social_media.reply")}</button>
                                  {reply.username === "You" && (
                                    <button className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium" onClick={() => startEditComment(reply.id, reply.text)} title="Edit"><Pencil className="size-3" /></button>
                                  )}
                                  {reply.editHistory && reply.editHistory.length > 0 && (
                                    <button className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium" onClick={() => setShowHistory(showHistory === reply.id ? null : reply.id)}><History className="size-3" /></button>
                                  )}
                                </div>
                                {showHistory === reply.id && reply.editHistory && reply.editHistory.length > 0 && (
                                  <div className="bg-muted/50 mt-2 space-y-1 rounded-lg p-2">
                                    <p className="text-muted-foreground text-xs font-medium">{t("social_media.edit_history")}</p>
                                    {reply.editHistory.map((oldText, i) => (
                                      <div key={i} className="text-muted-foreground border-l-2 pl-2 text-xs">
                                        {oldText.startsWith("<") ? <span dangerouslySetInnerHTML={{ __html: oldText }} /> : <span>{oldText}</span>}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                        {/* Reply input */}
                        {replyingTo === comment.id && (
                          <div className="relative mt-2 ml-[-28px] flex items-center gap-3 pl-7">
                            <div className="bg-border absolute top-4 left-0 h-0.5 w-7" />
                            <div className="bg-border absolute top-0 left-0 h-4 w-0.5" />
                            <Input placeholder={t("social_media.reply_placeholder")} className="relative z-10 h-8 flex-1 text-sm" value={replyInputs[comment.id] || ""} onChange={(e) => setReplyInputs((prev) => ({ ...prev, [comment.id]: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter") { handleReply(comment.id); setReplyingTo(null); } }} autoFocus />
                            <Button variant="ghost" size="icon" className={`relative z-10 size-8 shrink-0 rounded-full ${isReplyListening ? "text-destructive animate-pulse" : "text-muted-foreground"}`} onClick={toggleReplySpeech}>
                              {isReplyListening ? <MicOff className="size-3.5" /> : <Mic className="size-3.5" />}
                            </Button>
                            <Button size="sm" className="relative z-10 h-8 shrink-0" disabled={!replyInputs[comment.id]?.trim()} onClick={() => { handleReply(comment.id); setReplyingTo(null); }}>{t("social_media.reply")}</Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Comment input at bottom */}
          <div className="border-t px-4 py-3">
            <div className="flex items-end gap-2">
              <Avatar className="mt-1 size-8">
                <AvatarImage src="https://i.pravatar.cc/150?img=19" />
                <AvatarFallback>TB</AvatarFallback>
              </Avatar>
              <CommentEditor
                className="flex-1"
                placeholder={t("social_media.add_comment")}
                onSubmit={(html) => handleAddComment(post.id, html)}
              />
              <Button
                variant="ghost"
                size="icon"
                className={`mb-0.5 size-8 shrink-0 rounded-full ${isCommentListening ? "text-destructive animate-pulse" : "text-muted-foreground"}`}
                onClick={toggleCommentSpeech}>
                {isCommentListening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Post Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("social_media.edit_post")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              placeholder={post.type === "text" ? t("social_media.whats_on_your_mind") : t("social_media.caption_placeholder")}
              className="min-h-32 resize-none"
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
            />
            <div className="space-y-2">
              <p className="text-muted-foreground text-xs font-medium">{t("social_media.tags")}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                {editTags.map((tag) => (
                  <Badge key={tag} variant="default" className="gap-1">
                    #{tag}
                    <button
                      className="hover:text-destructive ml-0.5"
                      onClick={() => setEditTags((prev) => prev.filter((t) => t !== tag))}>
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
                <input
                  type="text"
                  className="placeholder:text-muted-foreground h-6 min-w-24 flex-1 bg-transparent text-sm outline-none"
                  placeholder={t("social_media.tag_placeholder")}
                  value={editTagInput}
                  onChange={(e) => setEditTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const tag = editTagInput.trim().toLowerCase().replace(/^#/, "");
                      if (tag && !editTags.includes(tag)) {
                        setEditTags((prev) => [...prev, tag]);
                      }
                      setEditTagInput("");
                    }
                  }}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                {t("social_media.cancel")}
              </Button>
              <Button onClick={() => {
                onEditPost?.(post.id, {
                  ...(post.type === "text" ? { text: editContent } : { caption: editContent }),
                  tags: editTags,
                });
                setEditOpen(false);
                toast.success(t("social_media.post_updated"));
              }}>
                {t("social_media.save")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Post Dialog */}
      <Dialog open={reportOpen} onOpenChange={(open) => { setReportOpen(open); if (!open) { setReportReason(""); setReportDetails(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("social_media.report_post")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-muted-foreground text-sm">{t("social_media.report_reason")}</p>
            <div className="space-y-2">
              {["Spam", "Harassment or bullying", "Hate speech", "Violence or threats", "Misinformation", "Nudity or sexual content", "Intellectual property violation", "Other"].map((reason) => (
                <button
                  key={reason}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ${reportReason === reason ? "border-primary bg-primary/5 text-foreground" : "hover:bg-accent"}`}
                  onClick={() => setReportReason(reason)}>
                  {reason}
                </button>
              ))}
            </div>
            {reportReason && (
              <Textarea
                placeholder={t("social_media.add_details_placeholder")}
                className="min-h-20 resize-none"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
              />
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setReportOpen(false)}>
                {t("social_media.cancel")}
              </Button>
              <Button
                variant="destructive"
                disabled={!reportReason}
                onClick={() => {
                  const newReport = {
                    reason: reportReason,
                    details: reportDetails.trim() || undefined,
                    reportedBy: "toby",
                    reportedAt: new Date().toISOString(),
                  };
                  setReports((prev) => [...prev, newReport]);
                  setReported(true);
                  setReportOpen(false);
                  setReportReason("");
                  setReportDetails("");
                  toast.success(t("social_media.post_reported"));
                }}>
                {t("social_media.submit_report")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Repost Dialog */}
      <Dialog open={repostDialogOpen} onOpenChange={setRepostDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("social_media.share_to_profile")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Original post preview */}
            <div className="flex gap-3 rounded-lg border p-3">
              {(post.image || post.videoThumbnail) && (
                <img
                  src={post.image || post.videoThumbnail}
                  alt=""
                  className="size-14 flex-shrink-0 rounded-lg object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Avatar className="size-5">
                    <AvatarImage src={post.avatar} />
                    <AvatarFallback>{post.username[0]}</AvatarFallback>
                  </Avatar>
                  <p className="text-xs font-semibold">@{post.username}</p>
                </div>
                <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
                  {post.caption || post.text}
                </p>
              </div>
            </div>
            <Textarea
              placeholder={t("social_media.add_comment_optional")}
              className="min-h-20 resize-none"
              value={repostComment}
              onChange={(e) => setRepostComment(e.target.value)}
              maxLength={280}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRepostDialogOpen(false)}>
                {t("social_media.cancel")}
              </Button>
              <Button onClick={() => {
                const id = onShareToProfile?.(post, repostComment.trim() || undefined);
                setReposted(true);
                if (id) setRepostId(id);
                setRepostDialogOpen(false);
                toast.success(t("social_media.reposted"));
              }}>
                <Repeat2 className="size-4" />
                {t("social_media.repost")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
