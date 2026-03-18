"use client";

import { motion } from "motion/react";
import { Crown, Medal, Award, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface TopUser {
  rank: number;
  name: string;
  initials: string;
  actions: number;
  sessions: number;
  aiUsage: number;
  plan: "Premium" | "Standard" | "Entreprise";
}

const topUsers: TopUser[] = [
  { rank: 1, name: "Rachid M.", initials: "RM", actions: 847, sessions: 42, aiUsage: 89, plan: "Entreprise" },
  { rank: 2, name: "Sara M.", initials: "SM", actions: 723, sessions: 38, aiUsage: 95, plan: "Premium" },
  { rank: 3, name: "Ahmed B.", initials: "AB", actions: 651, sessions: 35, aiUsage: 72, plan: "Premium" },
  { rank: 4, name: "Nadia R.", initials: "NR", actions: 589, sessions: 31, aiUsage: 68, plan: "Standard" },
  { rank: 5, name: "Omar T.", initials: "OT", actions: 534, sessions: 28, aiUsage: 54, plan: "Premium" },
  { rank: 6, name: "Fatima Z.", initials: "FZ", actions: 498, sessions: 25, aiUsage: 61, plan: "Entreprise" },
  { rank: 7, name: "Karim D.", initials: "KD", actions: 467, sessions: 23, aiUsage: 45, plan: "Standard" },
  { rank: 8, name: "Lina F.", initials: "LF", actions: 423, sessions: 22, aiUsage: 78, plan: "Premium" },
  { rank: 9, name: "Youssef K.", initials: "YK", actions: 398, sessions: 20, aiUsage: 42, plan: "Standard" },
  { rank: 10, name: "Imane A.", initials: "IA", actions: 367, sessions: 18, aiUsage: 56, plan: "Premium" }
];

const maxActions = topUsers[0].actions;

const planColors: Record<string, string> = {
  Premium: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  Standard: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  Entreprise: "bg-amber-500/10 text-amber-500 border-amber-500/20"
};

const rankIcons: Record<number, { icon: typeof Crown; color: string }> = {
  1: { icon: Crown, color: "text-amber-500" },
  2: { icon: Medal, color: "text-gray-400" },
  3: { icon: Award, color: "text-amber-700" }
};

export function AdminTopUsers() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.65, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            Top 10 utilisateurs les plus actifs
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {topUsers.map((user, index) => {
            const rankConfig = rankIcons[user.rank];
            return (
              <motion.div
                key={user.name}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.04 * index }}
                className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted/50"
              >
                <div className="flex h-6 w-6 shrink-0 items-center justify-center">
                  {rankConfig ? (
                    <rankConfig.icon className={`h-4 w-4 ${rankConfig.color}`} />
                  ) : (
                    <span className="text-xs font-bold text-muted-foreground">#{user.rank}</span>
                  )}
                </div>
                <Avatar className="h-7 w-7 shrink-0">
                  <AvatarFallback className="text-[10px] font-medium bg-primary/10 text-primary">
                    {user.initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{user.name}</span>
                    <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${planColors[user.plan]}`}>
                      {user.plan}
                    </Badge>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <motion.div
                      className="h-full rounded-full bg-primary"
                      initial={{ width: 0 }}
                      animate={{ width: `${(user.actions / maxActions) * 100}%` }}
                      transition={{ duration: 0.6, delay: 0.3 + index * 0.04 }}
                    />
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold">{user.actions}</p>
                  <p className="text-[10px] text-muted-foreground">actions</p>
                </div>
              </motion.div>
            );
          })}
        </CardContent>
      </Card>
    </motion.div>
  );
}
