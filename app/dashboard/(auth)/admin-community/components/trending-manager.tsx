"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  TrendingUpIcon,
  PinIcon,
  StarIcon,
  EyeIcon,
  EyeOffIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  HashIcon,
  FlameIcon,
  SparklesIcon,
  MessageSquareIcon,
  HeartIcon,
  BarChart3Icon,
  GripVerticalIcon,
  ZapIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

// ─── Types ──────────────────────────────────────────────────────────────────

interface TrendingTopic {
  id: string;
  name: string;
  posts: number;
  views: number;
  engagement: number;
  growth: number;
  pinned: boolean;
  promoted: boolean;
  hidden: boolean;
  category: string;
}

interface PromotedContent {
  id: string;
  type: "post" | "community" | "topic";
  title: string;
  author: string;
  reach: number;
  startDate: string;
  endDate: string;
  active: boolean;
}

// ─── Mock Data ──────────────────────────────────────────────────────────────

const initialTopics: TrendingTopic[] = [
  { id: "t-1", name: "nextjs", posts: 234, views: 45600, engagement: 12.3, growth: 45, pinned: true, promoted: false, hidden: false, category: "Tech" },
  { id: "t-2", name: "react19", posts: 189, views: 38200, engagement: 10.8, growth: 32, pinned: false, promoted: true, hidden: false, category: "Tech" },
  { id: "t-3", name: "design", posts: 156, views: 29800, engagement: 8.5, growth: -5, pinned: false, promoted: false, hidden: false, category: "Design" },
  { id: "t-4", name: "typescript", posts: 145, views: 27400, engagement: 9.2, growth: 18, pinned: false, promoted: false, hidden: false, category: "Tech" },
  { id: "t-5", name: "career", posts: 134, views: 25100, engagement: 11.7, growth: 28, pinned: false, promoted: false, hidden: false, category: "Career" },
  { id: "t-6", name: "opensource", posts: 112, views: 21300, engagement: 7.8, growth: 12, pinned: false, promoted: false, hidden: false, category: "Tech" },
  { id: "t-7", name: "ux-research", posts: 98, views: 18700, engagement: 6.4, growth: -2, pinned: false, promoted: false, hidden: false, category: "Design" },
  { id: "t-8", name: "ai-tools", posts: 87, views: 16900, engagement: 13.2, growth: 67, pinned: false, promoted: false, hidden: false, category: "IA" },
  { id: "t-9", name: "remote-work", posts: 76, views: 14200, engagement: 5.9, growth: 8, pinned: false, promoted: false, hidden: false, category: "Career" },
  { id: "t-10", name: "startup", posts: 65, views: 12100, engagement: 8.1, growth: 15, pinned: false, promoted: false, hidden: true, category: "Business" },
];

const promotedContent: PromotedContent[] = [
  { id: "p-1", type: "post", title: "Tutoriel React 19 Server Components", author: "sofia_dev", reach: 12400, startDate: "2026-03-15", endDate: "2026-03-30", active: true },
  { id: "p-2", type: "community", title: "React Developers", author: "admin", reach: 8900, startDate: "2026-03-10", endDate: "2026-04-10", active: true },
  { id: "p-3", type: "topic", title: "#ai-tools", author: "admin", reach: 5600, startDate: "2026-03-20", endDate: "2026-03-27", active: true },
];

// ─── Component ──────────────────────────────────────────────────────────────

export function TrendingManager() {
  const [topics, setTopics] = useState(initialTopics);

  const handleTogglePin = (id: string) => {
    setTopics((prev) => prev.map((t) => t.id === id ? { ...t, pinned: !t.pinned } : t));
    toast.success("Mise à jour du pin");
  };

  const handleTogglePromote = (id: string) => {
    setTopics((prev) => prev.map((t) => t.id === id ? { ...t, promoted: !t.promoted } : t));
    toast.success("Promotion mise à jour");
  };

  const handleToggleVisibility = (id: string) => {
    setTopics((prev) => prev.map((t) => t.id === id ? { ...t, hidden: !t.hidden } : t));
    toast.success("Visibilité mise à jour");
  };

  const visibleTopics = topics.filter((t) => !t.hidden);
  const hiddenTopics = topics.filter((t) => t.hidden);
  const totalViews = topics.reduce((sum, t) => sum + t.views, 0);
  const avgEngagement = topics.reduce((sum, t) => sum + t.engagement, 0) / topics.length;

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Topics actifs", value: visibleTopics.length.toString(), icon: HashIcon, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/40" },
          { label: "Vues totales", value: `${(totalViews / 1000).toFixed(0)}K`, icon: EyeIcon, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-950/40" },
          { label: "Engagement moyen", value: `${avgEngagement.toFixed(1)}%`, icon: TrendingUpIcon, color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-950/40" },
          { label: "Promus", value: promotedContent.filter((p) => p.active).length.toString(), icon: SparklesIcon, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/40" },
        ].map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Card className="border-0 shadow-sm">
              <CardContent className="flex items-center gap-3 p-4">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${kpi.bg}`}>
                  <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                </div>
                <div>
                  <p className="text-xl font-bold">{kpi.value}</p>
                  <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Trending Topics Table */}
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center gap-2">
            <FlameIcon className="h-4 w-4 text-orange-500" />
            <h3 className="text-sm font-semibold">Topics en tendance</h3>
            <Badge variant="secondary" className="text-[10px]">{visibleTopics.length} actifs</Badge>
          </div>

          <Card className="border-0 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground w-8">#</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Topic</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Posts</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Vues</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Engagement</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Croissance</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {topics.map((topic, i) => (
                    <motion.tr
                      key={topic.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.03 }}
                      className={`hover:bg-muted/20 transition-colors ${topic.hidden ? "opacity-40" : ""}`}
                    >
                      <td className="px-4 py-3 text-sm font-bold text-muted-foreground">{i + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">#{topic.name}</span>
                          {topic.pinned && (
                            <Badge variant="outline" className="text-[9px] gap-0.5 border-blue-200 text-blue-600 bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:bg-blue-950/30">
                              <PinIcon className="h-2.5 w-2.5" />Épinglé
                            </Badge>
                          )}
                          {topic.promoted && (
                            <Badge variant="outline" className="text-[9px] gap-0.5 border-amber-200 text-amber-600 bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:bg-amber-950/30">
                              <SparklesIcon className="h-2.5 w-2.5" />Promu
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-[9px]">{topic.category}</Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center text-sm">{topic.posts}</td>
                      <td className="px-4 py-3 text-center text-sm">{(topic.views / 1000).toFixed(1)}K</td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                            <div className="h-full rounded-full bg-violet-500" style={{ width: `${Math.min(topic.engagement * 7, 100)}%` }} />
                          </div>
                          <span className="text-xs">{topic.engagement}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${topic.growth >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                          {topic.growth >= 0 ? <ArrowUpIcon className="h-3 w-3" /> : <ArrowDownIcon className="h-3 w-3" />}
                          {Math.abs(topic.growth)}%
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button size="icon" variant="ghost" className={`h-7 w-7 ${topic.pinned ? "text-blue-500" : "text-muted-foreground"}`} onClick={() => handleTogglePin(topic.id)} title={topic.pinned ? "Retirer l'épingle" : "Épingler"}>
                            <PinIcon className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className={`h-7 w-7 ${topic.promoted ? "text-amber-500" : "text-muted-foreground"}`} onClick={() => handleTogglePromote(topic.id)} title={topic.promoted ? "Arrêter la promo" : "Promouvoir"}>
                            <SparklesIcon className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className={`h-7 w-7 ${topic.hidden ? "text-red-500" : "text-muted-foreground"}`} onClick={() => handleToggleVisibility(topic.id)} title={topic.hidden ? "Afficher" : "Masquer"}>
                            {topic.hidden ? <EyeOffIcon className="h-3.5 w-3.5" /> : <EyeIcon className="h-3.5 w-3.5" />}
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {hiddenTopics.length > 0 && (
            <p className="text-xs text-muted-foreground">{hiddenTopics.length} topic{hiddenTopics.length > 1 ? "s" : ""} masqué{hiddenTopics.length > 1 ? "s" : ""}</p>
          )}
        </div>

        {/* Promoted Content Sidebar */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2">
            <SparklesIcon className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-semibold">Contenu promu</h3>
          </div>

          <div className="space-y-3">
            {promotedContent.map((item, i) => (
              <motion.div key={item.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08 }}>
                <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline" className="text-[9px] capitalize">{item.type}</Badge>
                          {item.active && <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>}
                        </div>
                        <p className="text-sm font-medium mt-1">{item.title}</p>
                        <p className="text-[11px] text-muted-foreground">par @{item.author}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><EyeIcon className="h-3 w-3" />{item.reach.toLocaleString()} portée</span>
                      <span>{item.startDate} → {item.endDate}</span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Quick tips */}
          <Card className="border-0 shadow-sm bg-gradient-to-br from-violet-50 to-blue-50 dark:from-violet-950/30 dark:to-blue-950/30">
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-2">
                <ZapIcon className="h-4 w-4 text-violet-500" />
                <p className="text-sm font-semibold">Conseils</p>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                <li className="flex items-start gap-1.5">
                  <PinIcon className="h-3 w-3 mt-0.5 text-blue-500 shrink-0" />
                  <span><strong>Épingler</strong> un topic le place en tête du feed</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <SparklesIcon className="h-3 w-3 mt-0.5 text-amber-500 shrink-0" />
                  <span><strong>Promouvoir</strong> augmente sa visibilité dans les suggestions</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <EyeOffIcon className="h-3 w-3 mt-0.5 text-red-500 shrink-0" />
                  <span><strong>Masquer</strong> retire le topic des tendances publiques</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
