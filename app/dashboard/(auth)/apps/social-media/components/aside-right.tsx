"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Hash, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocalePath } from "@/hooks/use-locale";
import type { Community } from "./social-media-sidebar";

export interface SuggestedUser {
  id: string;
  name: string;
  username: string;
  avatar: string;
}

export const suggestedUsers: SuggestedUser[] = [
  {
    id: "1",
    name: "Azunyan Senpai",
    username: "nyancat221b",
    avatar: "https://i.pravatar.cc/150?img=11"
  },
  {
    id: "2",
    name: "Oarack Babama",
    username: "oarackbabama",
    avatar: "https://i.pravatar.cc/150?img=12"
  },
  {
    id: "3",
    name: "David Gilmore",
    username: "davidgilmore",
    avatar: "https://i.pravatar.cc/150?img=13"
  },
  {
    id: "4",
    name: "Gerard Way",
    username: "gerardway",
    avatar: "https://i.pravatar.cc/150?img=14"
  },
  {
    id: "5",
    name: "Mary Suez",
    username: "marysuez821",
    avatar: "https://i.pravatar.cc/150?img=15"
  },
  {
    id: "6",
    name: "Edgar Wright",
    username: "edgarwright",
    avatar: "https://i.pravatar.cc/150?img=16"
  }
];

export interface TrendingTopic {
  tag: string;
  posts: number;
}

interface AsideRightProps {
  selectedTopic?: string | null;
  onTopicSelect?: (topic: string | null) => void;
  followedUsernames: Set<string>;
  onToggleFollow?: (username: string) => void;
  communities?: Community[];
  selectedCommunityId?: string | null;
  onSelectCommunity?: (id: string | null) => void;
  trendingTopics?: TrendingTopic[];
}

export function AsideRight({ selectedTopic = null, onTopicSelect, followedUsernames, onToggleFollow, communities = [], selectedCommunityId, onSelectCommunity, trendingTopics = [] }: AsideRightProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const localePath = useLocalePath();

  return (
    <aside className="hidden flex-col gap-4 overflow-y-auto lg:flex">
      <Card className="bg-muted">
        <CardHeader className="flex items-center justify-between">
          <CardTitle>{t("social_media.suggested_for_you")}</CardTitle>
          <CardAction>
            <Button variant="link" size="sm" className="text-xs font-normal">
              {t("social_media.see_all")}
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-3">
          {suggestedUsers.map((user) => {
            const isFollowed = followedUsernames.has(user.username);
            return (
              <div key={user.id} className="flex items-center justify-between">
                <button className="flex cursor-pointer items-center gap-3" onClick={() => router.push(localePath(`/dashboard/apps/social-media/profile/${user.username}`))}>
                  <Avatar>
                    <AvatarImage src={user.avatar} />
                    <AvatarFallback>{user.name[0]}</AvatarFallback>
                  </Avatar>
                  <div className="text-left">
                    <p className="text-sm font-medium hover:underline">{user.name}</p>
                    <p className="text-muted-foreground text-xs">@{user.username}</p>
                  </div>
                </button>
                <Button
                  variant="link"
                  size="sm"
                  className={isFollowed ? "text-muted-foreground" : ""}
                  onClick={() => onToggleFollow?.(user.username)}>
                  {isFollowed ? t("social_media.following_label") : t("social_media.follow")}
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {communities.length > 0 && (
        <Card className="bg-muted">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="size-4" />
              {t("social_media.my_communities")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {communities.map((community) => (
              <button
                key={community.id}
                onClick={() => onSelectCommunity?.(selectedCommunityId === community.id ? null : community.id)}
                className={`hover:bg-accent flex w-full cursor-pointer items-center gap-3 rounded-lg p-2 transition-colors ${selectedCommunityId === community.id ? "bg-accent" : ""}`}>
                {community.cover ? (
                  <img src={community.cover} alt={community.name} className="size-9 flex-shrink-0 rounded-lg object-cover" />
                ) : (
                  <div className="bg-primary/10 flex size-9 flex-shrink-0 items-center justify-center rounded-lg">
                    <Users className="text-primary size-4" />
                  </div>
                )}
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate text-sm font-medium">{community.name}</p>
                  <p className="text-muted-foreground truncate text-xs">
                    {community.members.toLocaleString()} members · <span className="capitalize">{community.role}</span> · <span className="capitalize">{community.visibility}</span>
                  </p>
                </div>
              </button>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="bg-muted">
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="size-4 text-emerald-500" />
            {t("social_media.trending_topics")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 p-0">
          {trendingTopics.map((topic) => (
            <button
              key={topic.tag}
              onClick={() => onTopicSelect?.(topic.tag)}
              className={`hover:bg-accent flex w-full cursor-pointer items-center justify-between px-6 py-2.5 text-sm transition-colors ${selectedTopic === topic.tag ? "bg-accent" : ""}`}>
              <div className="flex items-center gap-2">
                <Hash className="text-muted-foreground size-3.5" />
                <span className="font-medium">{topic.tag}</span>
                <span className="size-1.5 rounded-full bg-emerald-500" />
              </div>
              <span className="text-muted-foreground text-xs">{topic.posts} {t("social_media.posts_count")}</span>
            </button>
          ))}
        </CardContent>
      </Card>
    </aside>
  );
}
