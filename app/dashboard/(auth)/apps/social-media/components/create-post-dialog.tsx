"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  Plus,
  Video,
  ImageIcon,
  X,
  Hash,
  Mic,
  MicOff,
  Paperclip,
  Smile,
  BarChart3,
  Maximize2,
  Minimize2,
  Sparkles,
  ChevronDown,
  FileText,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useSpeechToText } from "../hooks/use-speech-to-text";
import type { Community } from "./social-media-sidebar";

interface CreatePostDialogProps {
  onPostCreated?: (post: {
    id: string;
    username: string;
    avatar: string;
    verified: boolean;
    timeAgo: string;
    type: string;
    image?: string;
    videoThumbnail?: string;
    text?: string;
    voteCount: number;
    views: number;
    tags: string[];
    caption: string;
    communityId?: string;
    comments: {
      id: string;
      username: string;
      avatar: string;
      text: string;
      timeAgo: string;
      votes: number;
      replies: never[];
    }[];
  }) => void;
  communities?: Community[];
  activeCommunityId?: string | null;
}

export function CreatePostDialog({
  onPostCreated,
  communities = [],
  activeCommunityId,
}: CreatePostDialogProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [attachedFiles, setAttachedFiles] = useState<{ name: string; size: number; type: string }[]>([]);
  const [selectedCommunityId, setSelectedCommunityId] = useState<
    string | undefined
  >(activeCommunityId ?? undefined);
  const [showCommunityPicker, setShowCommunityPicker] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const handleSpeechResult = useCallback((text: string) => {
    setContent((prev) => {
      const base = prev.endsWith(" ") || prev === "" ? prev : prev + " ";
      return base + text;
    });
  }, []);
  const {
    isListening,
    toggle: toggleSpeechToText,
    stop: stopListening,
  } = useSpeechToText(handleSpeechResult);

  useEffect(() => {
    if (!open) stopListening();
  }, [open, stopListening]);

  const addTag = (value: string) => {
    const tag = value.trim().toLowerCase().replace(/^#/, "");
    if (tag && !tags.includes(tag) && tags.length < 5) {
      setTags((prev) => [...prev, tag]);
    }
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const handleAttachmentSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newFiles = Array.from(files).map((f) => ({
        name: f.name,
        size: f.size,
        type: f.type,
      }));
      setAttachedFiles((prev) => [...prev, ...newFiles]);
    }
    if (e.target) e.target.value = "";
  };

  const removeAttachment = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const toDataURL = (file: File): Promise<string> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const dataUrl = await toDataURL(file);
      setImagePreview(dataUrl);
    }
  };

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setVideoPreview(url);
    }
  };

  const selectedCommunity = communities.find(
    (c) => c.id === selectedCommunityId
  );
  const communityLabel =
    selectedCommunity?.name || t("social_media.main_community");

  const handlePost = () => {
    if (!content.trim() && !imagePreview && !videoPreview) return;

    const hashtagMatches = content.match(/#(\w+)/g) || [];
    const extractedTags = hashtagMatches.map((h) => h.slice(1).toLowerCase());
    const allTags = [...new Set([...tags, ...extractedTags])];

    const postType = imagePreview ? "image" : videoPreview ? "video" : "text";

    const newPost = {
      id: Date.now().toString(),
      username: "toby",
      avatar: "https://i.pravatar.cc/150?img=19",
      verified: false,
      timeAgo: "now",
      type: postType,
      ...(postType === "text"
        ? { text: title ? `**${title}**\n\n${content}` : content }
        : postType === "video"
          ? { videoThumbnail: videoPreview || undefined }
          : { image: imagePreview || undefined }),
      voteCount: 0,
      views: 0,
      tags: allTags,
      caption:
        postType !== "text"
          ? title
            ? `**${title}**\n\n${content}`
            : content
          : "",
      communityId: selectedCommunityId,
      comments: [] as {
        id: string;
        username: string;
        avatar: string;
        text: string;
        timeAgo: string;
        votes: number;
        replies: never[];
      }[],
    };

    onPostCreated?.(newPost);
    toast.success(t("social_media.post_published"));

    // Reset
    setContent("");
    setTitle("");
    setTags([]);
    setTagInput("");
    setImagePreview(null);
    setVideoPreview(null);
    setAttachedFiles([]);
    setSelectedCommunityId(activeCommunityId ?? undefined);
    setIsExpanded(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="mt-4 w-full">
          <Plus />
          {t("social_media.create_post")}
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseIcon={false}
        style={{ resize: "both", overflow: "hidden" }}
        className={`flex flex-col gap-0 p-0 transition-all duration-200 ${
          isExpanded
            ? "sm:max-w-4xl h-[80vh] w-[80vw]"
            : "sm:max-w-2xl h-[85vh] sm:h-[70vh] sm:min-h-[400px] sm:min-w-[340px]"
        }`}
      >
        {/* Header */}
        <DialogHeader className="flex flex-row items-center justify-between border-b px-6 py-4">
          <DialogTitle className="text-lg font-bold">
            {t("social_media.create_post")}
          </DialogTitle>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="size-8 text-muted-foreground">
              <Sparkles className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? (
                <Minimize2 className="size-4" />
              ) : (
                <Maximize2 className="size-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground"
              onClick={() => setOpen(false)}
            >
              <X className="size-4" />
            </Button>
          </div>
        </DialogHeader>

        {/* Content Area */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Title Input */}
          <div className="px-6 pt-5">
            <input
              type="text"
              placeholder={t("social_media.title_optional")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-transparent text-2xl font-semibold text-muted-foreground placeholder:text-muted-foreground/50 outline-none"
            />
          </div>

          {/* Content + Media area */}
          <div
            ref={contentRef}
            className={`flex flex-1 flex-col overflow-y-auto px-6 py-3 ${isExpanded ? "min-h-[300px]" : "min-h-[200px]"}`}
          >
            {/* Textarea takes half when media is present, full otherwise */}
            <div className={imagePreview || videoPreview ? "h-1/2 min-h-[100px]" : "flex-1"}>
              <textarea
                placeholder={t("social_media.write_something")}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="size-full resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 outline-none"
              />
            </div>

            {/* Image fills remaining space */}
            {imagePreview && (
              <div className="relative flex-1 min-h-0 mt-2">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="size-full rounded-lg object-cover"
                />
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute top-2 right-2 size-6"
                  onClick={() => setImagePreview(null)}
                >
                  <X className="size-3" />
                </Button>
              </div>
            )}

            {/* Video fills remaining space */}
            {videoPreview && (
              <div className="relative flex-1 min-h-0 mt-2">
                <video
                  src={videoPreview}
                  controls
                  className="size-full rounded-lg object-contain"
                />
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute top-2 right-2 size-6"
                  onClick={() => setVideoPreview(null)}
                >
                  <X className="size-3" />
                </Button>
              </div>
            )}
          </div>

          {/* Attached Files */}
          {attachedFiles.length > 0 && (
            <div className="px-6 pb-2 space-y-2">
              {attachedFiles.map((file, index) => (
                <div
                  key={`${file.name}-${index}`}
                  className="flex items-center gap-3 rounded-lg border bg-muted/50 px-3 py-2"
                >
                  <FileText className="size-5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 shrink-0"
                    onClick={() => removeAttachment(index)}
                  >
                    <X className="size-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Topics / Tags */}
          <div className="border-t px-6 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.map((tag) => (
                <Badge key={tag} variant="default" className="max-w-full gap-1">
                  <span className="truncate">#{tag}</span>
                  <button
                    className="hover:text-destructive ml-0.5 shrink-0"
                    onClick={() => removeTag(tag)}
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              ))}
              <input
                type="text"
                className="placeholder:text-muted-foreground/50 h-6 min-w-32 flex-1 bg-transparent text-sm outline-none"
                placeholder={
                  tags.length === 0 ? t("social_media.choose_topics") : tags.length < 5 ? t("social_media.tag_placeholder") : ""
                }
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                disabled={tags.length >= 5}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag(tagInput);
                  }
                }}
              />
            </div>
          </div>

          {/* Bottom Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t px-4 py-3">
            {/* Left: Action Icons */}
            <div className="flex items-center gap-0.5 overflow-x-auto">
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
                title={t("social_media.add_tags")}
              >
                <Plus className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
                title={t("social_media.tags")}
              >
                <Hash className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
                onClick={() => attachmentInputRef.current?.click()}
                title={t("social_media.attach_file")}
              >
                <Paperclip className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
                onClick={() => videoInputRef.current?.click()}
                title={t("social_media.upload_video")}
              >
                <Video className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
                title="GIF"
              >
                <span className="text-xs font-bold">GIF</span>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
                onClick={() => fileInputRef.current?.click()}
                title={t("social_media.photo")}
              >
                <ImageIcon className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
                title="Emoji"
              >
                <Smile className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
                title="Poll"
              >
                <BarChart3 className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={`size-8 ${
                  isListening
                    ? "text-destructive animate-pulse"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                onClick={toggleSpeechToText}
                title="Voice"
              >
                {isListening ? (
                  <MicOff className="size-4" />
                ) : (
                  <Mic className="size-4" />
                )}
              </Button>
            </div>

            {/* Right: Community Selector + Publish */}
            <div className="flex items-center justify-between sm:justify-end gap-3">
              <div className="relative">
                <button
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                  onClick={() => setShowCommunityPicker(!showCommunityPicker)}
                >
                  <span>{t("social_media.posting_in")}</span>
                  <span className="font-medium text-foreground">
                    {communityLabel}
                  </span>
                  <ChevronDown className="size-3" />
                </button>

                {showCommunityPicker && (
                  <div className="absolute right-0 bottom-full mb-2 z-50 w-56 rounded-lg border bg-popover p-1 shadow-lg">
                    <button
                      className={`w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent ${
                        !selectedCommunityId ? "bg-accent font-medium" : ""
                      }`}
                      onClick={() => {
                        setSelectedCommunityId(undefined);
                        setShowCommunityPicker(false);
                      }}
                    >
                      {t("social_media.main_community")}
                    </button>
                    {communities.map((c) => (
                      <button
                        key={c.id}
                        className={`w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent ${
                          selectedCommunityId === c.id
                            ? "bg-accent font-medium"
                            : ""
                        }`}
                        onClick={() => {
                          setSelectedCommunityId(c.id);
                          setShowCommunityPicker(false);
                        }}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <Button
                onClick={handlePost}
                disabled={!content.trim() && !imagePreview && !videoPreview}
                className="rounded-full px-6"
              >
                {t("social_media.publish")}
              </Button>
            </div>
          </div>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelect}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={handleVideoSelect}
        />
        <input
          ref={attachmentInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar,.csv"
          multiple
          className="hidden"
          onChange={handleAttachmentSelect}
        />
      </DialogContent>
    </Dialog>
  );
}
