"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { ArrowBigDown, ArrowBigUp, ArrowLeft, BadgeCheck, Bookmark, Check, Eye, History, Languages, Maximize, MessageCircle, Mic, MicOff, Minimize, Minus, Pencil, Plus, RotateCcw, Send, X } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

import { useTranslation } from "react-i18next";

import { useSpeechToText } from "../../hooks/use-speech-to-text";
import { usePostStore } from "../../hooks/use-post-store";
import { CommentEditor } from "../../components/comment-editor";
import { useState, useRef, useCallback, useEffect } from "react";

export default function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { findPost } = usePostStore();
  const post = findPost(id);

  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [showOriginal, setShowOriginal] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [voteCount, setVoteCount] = useState(post?.voteCount ?? 0);
  const [saved, setSaved] = useState(false);
  const [comments, setComments] = useState(post?.comments ?? []);
  const [newComment, setNewComment] = useState("");
  const [votedComments, setVotedComments] = useState<Record<string, "up" | "down">>({});
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState("");
  const [showHistory, setShowHistory] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const panStart = useRef({ x: 0, y: 0 });
  const mediaRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const hasTranslation = !!(post && lang !== "en" && post.translations?.[lang]);

  const getPostCaption = () => {
    if (!post) return "";
    if (showOriginal || !hasTranslation) return post.caption;
    return post.translations?.[lang]?.caption ?? post.caption;
  };

  const getPostText = () => {
    if (!post) return "";
    if (showOriginal || !hasTranslation) return post.text;
    return post.translations?.[lang]?.text ?? post.text;
  };

  const getCommentText = (comment: { text: string; translations?: Record<string, { text: string }> }) => {
    if (showOriginal || lang === "en" || !comment.translations?.[lang]) return comment.text;
    return comment.translations[lang].text;
  };

  const handleCommentSpeech = useCallback((text: string) => {
    setNewComment((prev) => {
      const base = prev.endsWith(" ") || prev === "" ? prev : prev + " ";
      return base + text;
    });
  }, []);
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

  const clampPan = (newPan: { x: number; y: number }, currentZoom: number) => {
    const viewport = viewportRef.current;
    if (!viewport || currentZoom <= 1) return { x: 0, y: 0 };
    const img = viewport.querySelector("img, video") as HTMLElement | null;
    if (!img) return newPan;
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const iw = img.clientWidth;
    const ih = img.clientHeight;
    const maxX = Math.max(0, (iw * currentZoom - vw) / 2);
    const maxY = Math.max(0, (ih * currentZoom - vh) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, newPan.x)),
      y: Math.max(-maxY, Math.min(maxY, newPan.y)),
    };
  };

  const zoomIn = () => setZoom((z) => {
    const next = Math.min(z + 0.25, 3);
    setPan((p) => clampPan(p, next));
    return next;
  });
  const zoomOut = () => setZoom((z) => {
    const next = Math.max(z - 0.25, 0.5);
    if (next <= 1) { setPan({ x: 0, y: 0 }); return next; }
    setPan((p) => clampPan(p, next));
    return next;
  });
  const resetZoom = () => { setZoom(1); setPan({ x: 0, y: 0 }); };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    panStart.current = { ...pan };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const raw = {
      x: panStart.current.x + (e.clientX - dragStart.current.x),
      y: panStart.current.y + (e.clientY - dragStart.current.y),
    };
    setPan(clampPan(raw, zoom));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.15 : 0.15;
      setZoom((z) => {
        const next = Math.min(Math.max(z + delta, 0.5), 3);
        if (next <= 1) { setPan({ x: 0, y: 0 }); return next; }
        setPan((p) => clampPan(p, next));
        return next;
      });
    }
  };

  const toggleFullscreen = useCallback(async () => {
    if (!mediaRef.current) return;
    if (!document.fullscreenElement) {
      await mediaRef.current.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  if (!post) {
    return (
      <div className="flex h-[var(--content-full-height)] items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground text-lg">{t("social_media.post_not_found")}</p>
          <Button variant="outline" className="mt-4" onClick={() => router.back()}>
            <ArrowLeft className="size-4" /> {t("social_media.go_back")}
          </Button>
        </div>
      </div>
    );
  }

  const handleVote = (direction: "up" | "down") => {
    if (vote === direction) {
      setVote(null);
      setVoteCount((c) => c + (direction === "up" ? -1 : 1));
    } else if (vote) {
      setVote(direction);
      setVoteCount((c) => c + (direction === "up" ? 2 : -2));
    } else {
      setVote(direction);
      setVoteCount((c) => c + (direction === "up" ? 1 : -1));
    }
  };

  const handleAddComment = (html?: string) => {
    const text = html || newComment.trim();
    if (!text) return;
    setComments((prev) => [...prev, {
      id: Date.now().toString(),
      username: "You",
      avatar: "https://i.pravatar.cc/150?img=50",
      text,
      timeAgo: "now",
      votes: 0,
      replies: [],
    }]);
    setNewComment("");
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

  const handleReply = (commentId: string) => {
    const text = replyInputs[commentId]?.trim();
    if (!text) return;
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? { ...c, replies: [...(c.replies || []), { id: Date.now().toString(), username: "You", avatar: "https://i.pravatar.cc/150?img=50", text, timeAgo: "now", votes: 0, replies: [] }] }
          : c
      )
    );
    setReplyInputs((prev) => ({ ...prev, [commentId]: "" }));
    setReplyingTo(null);
  };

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

  return (
    <div className="flex h-[var(--content-full-height)] flex-col overflow-hidden p-4">
      {/* Back button */}
      <Button variant="ghost" size="sm" className="mb-4 w-fit" onClick={() => router.back()}>
        <ArrowLeft className="size-4" /> {t("social_media.back")}
      </Button>

      <div className="flex min-h-0 flex-1 flex-col gap-6 lg:flex-row">
        {/* Media side */}
        <div ref={mediaRef} className={`relative flex flex-col overflow-hidden lg:w-3/5 ${isFullscreen ? "bg-black" : ""}`}>
          <div
            ref={viewportRef}
            className={`flex min-h-0 flex-1 items-center justify-center overflow-hidden ${zoom > 1 ? "cursor-grab" : ""} ${isDragging ? "cursor-grabbing" : ""}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
          >
            {post.type === "image" && post.image && (
              <img
                src={post.image}
                alt="Post"
                draggable={false}
                className={`max-h-full w-full select-none rounded-xl object-contain ${isDragging ? "" : "transition-transform duration-200"}`}
                style={{ transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)` }}
              />
            )}
            {post.type === "video" && post.videoThumbnail && (
              <div className="flex h-full w-full items-center justify-center">
                {post.videoThumbnail.startsWith("blob:") ? (
                  <video
                    src={post.videoThumbnail}
                    controls
                    draggable={false}
                    className={`max-h-full w-full select-none rounded-xl object-contain ${isDragging ? "" : "transition-transform duration-200"}`}
                    style={{ transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)` }}
                  />
                ) : (
                  <img
                    src={post.videoThumbnail}
                    alt="Video"
                    draggable={false}
                    className={`max-h-full w-full select-none rounded-xl object-contain ${isDragging ? "" : "transition-transform duration-200"}`}
                    style={{ transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)` }}
                  />
                )}
              </div>
            )}
            {post.type === "text" && post.text && (
              <Card className="w-full overflow-y-auto p-6">
                <p className="text-lg whitespace-pre-line">{getPostText()}</p>
              </Card>
            )}
          </div>
          {/* Zoom controls */}
          {(post.type === "image" || post.type === "video") && (
            <div className="bg-background/80 absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border px-2 py-1 shadow-sm backdrop-blur-sm">
              <Button variant="ghost" size="icon" className="size-7 rounded-full" onClick={zoomOut} disabled={zoom <= 0.5}>
                <Minus className="size-4" />
              </Button>
              <button
                className="text-muted-foreground hover:text-foreground min-w-10 text-center text-xs font-medium"
                onClick={resetZoom}>
                {Math.round(zoom * 100)}%
              </button>
              <Button variant="ghost" size="icon" className="size-7 rounded-full" onClick={zoomIn} disabled={zoom >= 3}>
                <Plus className="size-4" />
              </Button>
              {zoom !== 1 && (
                <Button variant="ghost" size="icon" className="size-7 rounded-full" onClick={resetZoom}>
                  <RotateCcw className="size-3.5" />
                </Button>
              )}
              <div className="bg-border mx-1 h-4 w-px" />
              <Button variant="ghost" size="icon" className="size-7 rounded-full" onClick={toggleFullscreen}>
                {isFullscreen ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
              </Button>
            </div>
          )}
        </div>

        {/* Details side */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:w-2/5">
          {/* Header */}
          <div className="mb-4 flex items-center gap-3">
            <button className="flex cursor-pointer items-center gap-3" onClick={() => router.push(`/dashboard/apps/social-media/profile/${post.username}`)}>
              <Avatar className="size-10">
                <AvatarImage src={post.avatar} />
                <AvatarFallback>{post.username[0]}</AvatarFallback>
              </Avatar>
              <div className="text-left">
                <div className="flex items-center gap-1">
                  <span className="font-semibold hover:underline">{post.username}</span>
                  {post.verified && <BadgeCheck className="text-foreground size-4" />}
                </div>
                <span className="text-muted-foreground text-xs">{post.timeAgo}</span>
              </div>
            </button>
            {hasTranslation && (
              <button
                type="button"
                onClick={() => setShowOriginal((v) => !v)}
                className={`ml-auto inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                  showOriginal ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground hover:text-foreground"
                }`}>
                <Languages className="h-3.5 w-3.5" />
                {showOriginal ? t("social_media.original") : t("social_media.translated")}
              </button>
            )}
          </div>

          {/* Caption */}
          {post.caption && (
            <div className="mb-3 text-sm">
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
            <div className="mb-4 flex flex-wrap gap-1">
              {post.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  #{tag}
                </Badge>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="mb-3 flex items-center gap-1">
            <div className="flex items-center gap-0">
              <Button variant="ghost" size="icon" className="rounded-full" onClick={() => handleVote("up")}>
                <ArrowBigUp className={`size-5 ${vote === "up" ? "fill-primary text-primary" : ""}`} />
              </Button>
              <span className="min-w-8 text-center text-sm font-semibold" suppressHydrationWarning>
                {voteCount.toLocaleString()}
              </span>
              <Button variant="ghost" size="icon" className="rounded-full" onClick={() => handleVote("down")}>
                <ArrowBigDown className={`size-5 ${vote === "down" ? "fill-destructive text-destructive" : ""}`} />
              </Button>
            </div>
            <Button variant="ghost" size="icon" className="rounded-full">
              <MessageCircle className="size-5" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Send className="size-5" />
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setSaved(!saved)}>
              <Bookmark className={`size-5 ${saved ? "fill-blue-500 text-blue-500" : ""}`} />
            </Button>
          </div>

          <div className="mb-4 flex items-center gap-3">
            <span className="text-muted-foreground flex items-center gap-1 text-sm">
              <Eye className="size-3.5" />
              {post.views.toLocaleString()}
            </span>
          </div>

          {/* Comments */}
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
            {comments.map((comment) => {
              const hasReplies = (comment.replies && comment.replies.length > 0) || replyingTo === comment.id;
              return (
              <div key={comment.id} className="flex gap-3">
                {/* Avatar + thread line column */}
                <div className="flex flex-col items-center">
                  <button className="cursor-pointer" onClick={() => router.push(`/dashboard/apps/social-media/profile/${comment.username}`)}>
                    <Avatar className="size-7">
                      <AvatarImage src={comment.avatar} />
                      <AvatarFallback>{comment.username[0]}</AvatarFallback>
                    </Avatar>
                  </button>
                  {hasReplies && (
                    <div className="bg-border mt-1 w-0.5 flex-1" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 text-sm">
                      <button className="mr-1 cursor-pointer font-semibold hover:underline" onClick={() => router.push(`/dashboard/apps/social-media/profile/${comment.username}`)}>{comment.username}</button>
                      {editingComment === comment.id ? (
                        <div className="mt-1 flex gap-2">
                          <Input
                            className="h-7 flex-1 text-sm"
                            value={editCommentText}
                            onChange={(e) => setEditCommentText(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") saveEditComment(comment.id); if (e.key === "Escape") setEditingComment(null); }}
                            autoFocus
                          />
                          <Button size="sm" className="h-7" onClick={() => saveEditComment(comment.id)}>
                            <Check className="size-3" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7" onClick={() => setEditingComment(null)}>
                            <X className="size-3" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          {comment.text.startsWith("<") ? (
                            <span className="[&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_code]:bg-muted [&_code]:rounded [&_code]:px-1 [&_code]:text-xs" dangerouslySetInnerHTML={{ __html: getCommentText(comment) }} />
                          ) : (
                            <span>{getCommentText(comment)}</span>
                          )}
                          {comment.editHistory && comment.editHistory.length > 0 && (
                            <span className="text-muted-foreground ml-1 text-xs italic">{t("social_media.edited")}</span>
                          )}
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-0">
                      <button
                        className={`cursor-pointer rounded p-0.5 transition-colors hover:bg-accent ${votedComments[comment.id] === "up" ? "text-primary" : "text-muted-foreground"}`}
                        onClick={() => handleCommentVote(comment.id, "up")}>
                        <ArrowBigUp className={`size-4 ${votedComments[comment.id] === "up" ? "fill-primary" : ""}`} />
                      </button>
                      <span className="min-w-5 text-center text-xs font-medium">
                        {comment.votes + (votedComments[comment.id] === "up" ? 1 : votedComments[comment.id] === "down" ? -1 : 0)}
                      </span>
                      <button
                        className={`cursor-pointer rounded p-0.5 transition-colors hover:bg-accent ${votedComments[comment.id] === "down" ? "text-destructive" : "text-muted-foreground"}`}
                        onClick={() => handleCommentVote(comment.id, "down")}>
                        <ArrowBigDown className={`size-4 ${votedComments[comment.id] === "down" ? "fill-destructive" : ""}`} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-1 flex items-center gap-3">
                    <span className="text-muted-foreground text-xs">{comment.timeAgo}</span>
                    <button
                      className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium"
                      onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}>
                      {t("social_media.reply")}
                    </button>
                    {comment.username === "You" && (
                      <button
                        className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium"
                        onClick={() => startEditComment(comment.id, comment.text)}>
                        <Pencil className="size-3" />
                      </button>
                    )}
                    {comment.editHistory && comment.editHistory.length > 0 && (
                      <button
                        className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium"
                        onClick={() => setShowHistory(showHistory === comment.id ? null : comment.id)}>
                        <History className="size-3" />
                      </button>
                    )}
                  </div>
                  {/* Edit history */}
                  {showHistory === comment.id && comment.editHistory && comment.editHistory.length > 0 && (
                    <div className="bg-muted/50 mt-2 space-y-1 rounded-lg p-2">
                      <p className="text-muted-foreground text-xs font-medium">{t("social_media.edit_history")}</p>
                      {comment.editHistory.map((oldText, i) => (
                        <div key={i} className="text-muted-foreground border-l-2 pl-2 text-xs">
                          {oldText.startsWith("<") ? (
                            <span dangerouslySetInnerHTML={{ __html: oldText }} />
                          ) : (
                            <span>{oldText}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Replies */}
                  {comment.replies?.map((reply, replyIndex) => {
                    const isLastReply = replyIndex === (comment.replies?.length ?? 0) - 1 && replyingTo !== comment.id;
                    return (
                    <div key={reply.id} className="relative mt-2 ml-[-18px] flex gap-2 pl-4">
                      {/* Horizontal connector line */}
                      <div className="bg-border absolute top-3 left-0 h-0.5 w-4" />
                      {/* Vertical continuation line */}
                      {!isLastReply && (
                        <div className="bg-border absolute top-0 left-0 h-full w-0.5" />
                      )}
                      {isLastReply && (
                        <div className="bg-border absolute top-0 left-0 h-3 w-0.5" />
                      )}
                      <button className="relative z-10 cursor-pointer" onClick={() => router.push(`/dashboard/apps/social-media/profile/${reply.username}`)}>
                        <Avatar className="size-5">
                          <AvatarImage src={reply.avatar} />
                          <AvatarFallback>{reply.username[0]}</AvatarFallback>
                        </Avatar>
                      </button>
                      <div className="relative z-10 flex-1">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 text-sm">
                            <button className="mr-1 cursor-pointer font-semibold hover:underline" onClick={() => router.push(`/dashboard/apps/social-media/profile/${reply.username}`)}>{reply.username}</button>
                            {editingComment === reply.id ? (
                              <div className="mt-1 flex gap-2">
                                <Input
                                  className="h-7 flex-1 text-sm"
                                  value={editCommentText}
                                  onChange={(e) => setEditCommentText(e.target.value)}
                                  onKeyDown={(e) => { if (e.key === "Enter") saveEditComment(reply.id); if (e.key === "Escape") setEditingComment(null); }}
                                  autoFocus
                                />
                                <Button size="sm" className="h-7" onClick={() => saveEditComment(reply.id)}>
                                  <Check className="size-3" />
                                </Button>
                                <Button size="sm" variant="ghost" className="h-7" onClick={() => setEditingComment(null)}>
                                  <X className="size-3" />
                                </Button>
                              </div>
                            ) : (
                              <>
                                {reply.text.startsWith("<") ? (
                                  <span className="[&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_code]:bg-muted [&_code]:rounded [&_code]:px-1 [&_code]:text-xs" dangerouslySetInnerHTML={{ __html: getCommentText(reply) }} />
                                ) : (
                                  <span>{getCommentText(reply)}</span>
                                )}
                                {reply.editHistory && reply.editHistory.length > 0 && (
                                  <span className="text-muted-foreground ml-1 text-xs italic">{t("social_media.edited")}</span>
                                )}
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-0">
                            <button
                              className={`cursor-pointer rounded p-0.5 transition-colors hover:bg-accent ${votedComments[reply.id] === "up" ? "text-primary" : "text-muted-foreground"}`}
                              onClick={() => handleCommentVote(reply.id, "up")}>
                              <ArrowBigUp className={`size-3.5 ${votedComments[reply.id] === "up" ? "fill-primary" : ""}`} />
                            </button>
                            <span className="min-w-4 text-center text-xs font-medium">
                              {reply.votes + (votedComments[reply.id] === "up" ? 1 : votedComments[reply.id] === "down" ? -1 : 0)}
                            </span>
                            <button
                              className={`cursor-pointer rounded p-0.5 transition-colors hover:bg-accent ${votedComments[reply.id] === "down" ? "text-destructive" : "text-muted-foreground"}`}
                              onClick={() => handleCommentVote(reply.id, "down")}>
                              <ArrowBigDown className={`size-3.5 ${votedComments[reply.id] === "down" ? "fill-destructive" : ""}`} />
                            </button>
                          </div>
                        </div>
                        <div className="mt-1 flex items-center gap-3">
                          <span className="text-muted-foreground text-xs">{reply.timeAgo}</span>
                          <button
                            className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium"
                            onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}>
                            {t("social_media.reply")}
                          </button>
                          {reply.username === "You" && (
                            <button
                              className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium"
                              onClick={() => startEditComment(reply.id, reply.text)}>
                              <Pencil className="size-3" />
                            </button>
                          )}
                          {reply.editHistory && reply.editHistory.length > 0 && (
                            <button
                              className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium"
                              onClick={() => setShowHistory(showHistory === reply.id ? null : reply.id)}>
                              <History className="size-3" />
                            </button>
                          )}
                        </div>
                        {/* Reply edit history */}
                        {showHistory === reply.id && reply.editHistory && reply.editHistory.length > 0 && (
                          <div className="bg-muted/50 mt-2 space-y-1 rounded-lg p-2">
                            <p className="text-muted-foreground text-xs font-medium">{t("social_media.edit_history")}</p>
                            {reply.editHistory.map((oldText, i) => (
                              <div key={i} className="text-muted-foreground border-l-2 pl-2 text-xs">
                                {oldText.startsWith("<") ? (
                                  <span dangerouslySetInnerHTML={{ __html: oldText }} />
                                ) : (
                                  <span>{oldText}</span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    );
                  })}
                  {replyingTo === comment.id && (
                    <div className="relative mt-2 ml-[-18px] flex items-center gap-2 pl-4">
                      {/* Horizontal connector line */}
                      <div className="bg-border absolute top-4 left-0 h-0.5 w-4" />
                      {/* Vertical line ending at this connector */}
                      <div className="bg-border absolute top-0 left-0 h-4 w-0.5" />
                      <Input
                        placeholder={t("social_media.reply_placeholder")}
                        className="relative z-10 h-8 flex-1 text-sm"
                        value={replyInputs[comment.id] || ""}
                        onChange={(e) => setReplyInputs((prev) => ({ ...prev, [comment.id]: e.target.value }))}
                        onKeyDown={(e) => { if (e.key === "Enter") handleReply(comment.id); }}
                        autoFocus
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className={`relative z-10 size-8 shrink-0 rounded-full ${isReplyListening ? "text-destructive animate-pulse" : "text-muted-foreground"}`}
                        onClick={toggleReplySpeech}>
                        {isReplyListening ? <MicOff className="size-3.5" /> : <Mic className="size-3.5" />}
                      </Button>
                      <Button
                        size="sm"
                        className="relative z-10 h-8 shrink-0"
                        disabled={!replyInputs[comment.id]?.trim()}
                        onClick={() => handleReply(comment.id)}>
                        {t("social_media.reply")}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              );
            })}
          </div>

          {/* Add comment */}
          <div className="mt-4 border-t pt-4">
            <CommentEditor
              placeholder={t("social_media.add_comment_placeholder")}
              onSubmit={(html) => handleAddComment(html)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
