"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  SearchIcon,
  ShieldCheckIcon,
  BanIcon,
  VolumeOffIcon,
  BadgeCheckIcon,
  MoreHorizontalIcon,
  XIcon,
  UserIcon,
  CalendarIcon,
  MessageSquareIcon,
  HeartIcon,
  FlagIcon,
  ClockIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  EyeIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Types ──────────────────────────────────────────────────────────────────

type UserStatus = "active" | "banned" | "muted";

interface CommunityUser {
  id: string;
  name: string;
  username: string;
  avatar: string;
  verified: boolean;
  status: UserStatus;
  role: "member" | "moderator" | "admin";
  posts: number;
  likes: number;
  reports: number;
  reportsReceived: number;
  joinedAt: string;
  lastActive: string;
  communities: string[];
  muteUntil?: string;
  banReason?: string;
}

// ─── Mock Data ──────────────────────────────────────────────────────────────

const initialUsers: CommunityUser[] = [
  { id: "u-1", name: "Sofia Martin", username: "@sofia_dev", avatar: "SM", verified: true, status: "active", role: "moderator", posts: 342, likes: 12400, reports: 0, reportsReceived: 0, joinedAt: "2025-01-15", lastActive: "Il y a 2 min", communities: ["React Developers", "UI/UX Design", "Open Source"] },
  { id: "u-2", name: "Crunchtech", username: "@crunchtech", avatar: "CT", verified: true, status: "active", role: "moderator", posts: 189, likes: 8900, reports: 1, reportsReceived: 0, joinedAt: "2025-01-10", lastActive: "Il y a 15 min", communities: ["React Developers", "JavaScript Wizards"] },
  { id: "u-3", name: "Lisa Keller", username: "@lisa_k", avatar: "LK", verified: false, status: "active", role: "moderator", posts: 245, likes: 6700, reports: 0, reportsReceived: 1, joinedAt: "2025-02-01", lastActive: "Il y a 1h", communities: ["UI/UX Design"] },
  { id: "u-4", name: "Hugo Pascal", username: "@hugo_p", avatar: "HP", verified: false, status: "active", role: "member", posts: 78, likes: 2300, reports: 0, reportsReceived: 0, joinedAt: "2025-03-01", lastActive: "Il y a 3h", communities: ["Career Advice", "Open Source"] },
  { id: "u-5", name: "Toxic User", username: "@toxic99", avatar: "TU", verified: false, status: "banned", role: "member", posts: 23, likes: 45, reports: 0, reportsReceived: 12, joinedAt: "2025-03-10", lastActive: "Il y a 2j", communities: ["UI/UX Design"], banReason: "Harcèlement répété et discours haineux" },
  { id: "u-6", name: "Mattias R.", username: "@mattias_r", avatar: "MR", verified: true, status: "active", role: "moderator", posts: 156, likes: 5400, reports: 2, reportsReceived: 0, joinedAt: "2025-01-20", lastActive: "Il y a 30 min", communities: ["Open Source", "JavaScript Wizards"] },
  { id: "u-7", name: "Dev Master", username: "@dev_master", avatar: "DM", verified: false, status: "muted", role: "member", posts: 67, likes: 890, reports: 0, reportsReceived: 5, joinedAt: "2025-02-15", lastActive: "Il y a 5h", communities: ["JavaScript Wizards"], muteUntil: "2026-04-01" },
  { id: "u-8", name: "Nadia B.", username: "@nadia_b", avatar: "NB", verified: false, status: "active", role: "member", posts: 112, likes: 3200, reports: 0, reportsReceived: 0, joinedAt: "2025-02-20", lastActive: "Il y a 45 min", communities: ["Startup Founders", "Career Advice", "React Developers"] },
];

const statusConfig = {
  active: { label: "Actif", color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/30", dot: "bg-emerald-500" },
  banned: { label: "Banni", color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500" },
  muted: { label: "Muté", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500" },
};

const roleConfig = {
  admin: { label: "Admin", color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-900/30" },
  moderator: { label: "Modérateur", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/30" },
  member: { label: "Membre", color: "text-slate-600", bg: "bg-slate-50 dark:bg-slate-900/30" },
};

// ─── Component ──────────────────────────────────────────────────────────────

export function UserManagement() {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterRole, setFilterRole] = useState("all");
  const [selectedUser, setSelectedUser] = useState<CommunityUser | null>(null);

  const filtered = useMemo(() => {
    let list = users;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((u) => u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q));
    }
    if (filterStatus !== "all") list = list.filter((u) => u.status === filterStatus);
    if (filterRole !== "all") list = list.filter((u) => u.role === filterRole);
    return list;
  }, [users, search, filterStatus, filterRole]);

  const handleBan = (userId: string) => {
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, status: "banned" as UserStatus, banReason: "Décision admin" } : u));
    setSelectedUser(null);
    toast.success("Utilisateur banni");
  };

  const handleUnban = (userId: string) => {
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, status: "active" as UserStatus, banReason: undefined } : u));
    setSelectedUser(null);
    toast.success("Utilisateur débanni");
  };

  const handleMute = (userId: string) => {
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, status: "muted" as UserStatus, muteUntil: "2026-04-23" } : u));
    setSelectedUser(null);
    toast.success("Utilisateur muté pour 30 jours");
  };

  const handleUnmute = (userId: string) => {
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, status: "active" as UserStatus, muteUntil: undefined } : u));
    setSelectedUser(null);
    toast.success("Utilisateur démuté");
  };

  const handleVerify = (userId: string) => {
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, verified: !u.verified } : u));
    toast.success("Badge vérifié mis à jour");
  };

  const handlePromote = (userId: string) => {
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, role: u.role === "member" ? "moderator" : "member" } : u));
    toast.success("Rôle mis à jour");
  };

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Rechercher un utilisateur..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex gap-2">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[130px]"><SelectValue placeholder="Statut" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="active">Actifs</SelectItem>
              <SelectItem value="banned">Bannis</SelectItem>
              <SelectItem value="muted">Mutés</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterRole} onValueChange={setFilterRole}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Rôle" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous rôles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="moderator">Modérateur</SelectItem>
              <SelectItem value="member">Membre</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">{filtered.length} utilisateur{filtered.length !== 1 ? "s" : ""}</p>

      {/* Users Table */}
      <Card className="border-0 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Utilisateur</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Rôle</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Statut</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Posts</th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Signalements</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Dernière activité</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((user, i) => {
                const status = statusConfig[user.status];
                const role = roleConfig[user.role];
                return (
                  <motion.tr
                    key={user.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="hover:bg-muted/20 transition-colors cursor-pointer"
                    onClick={() => setSelectedUser(user)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200 text-xs font-bold dark:from-slate-800 dark:to-slate-700">
                          {user.avatar}
                        </div>
                        <div>
                          <div className="flex items-center gap-1">
                            <span className="text-sm font-medium">{user.name}</span>
                            {user.verified && <BadgeCheckIcon className="h-3.5 w-3.5 text-blue-500" />}
                          </div>
                          <span className="text-[11px] text-muted-foreground">{user.username}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${role.bg} ${role.color}`}>
                        {role.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${status.bg} ${status.color}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                        {status.label}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center text-sm">{user.posts}</td>
                    <td className="px-4 py-3 text-center">
                      {user.reportsReceived > 0 ? (
                        <Badge variant="destructive" className="text-[11px]">
                          <FlagIcon className="h-3 w-3 mr-1" />{user.reportsReceived}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{user.lastActive}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleVerify(user.id)} title={user.verified ? "Retirer badge" : "Vérifier"}>
                          <BadgeCheckIcon className={`h-4 w-4 ${user.verified ? "text-blue-500" : "text-muted-foreground"}`} />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handlePromote(user.id)} title={user.role === "moderator" ? "Rétrograder" : "Promouvoir"}>
                          <ShieldCheckIcon className={`h-4 w-4 ${user.role === "moderator" ? "text-violet-500" : "text-muted-foreground"}`} />
                        </Button>
                        {user.status === "banned" ? (
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-emerald-600" onClick={() => handleUnban(user.id)} title="Débannir">
                            <CheckCircleIcon className="h-4 w-4" />
                          </Button>
                        ) : user.status === "muted" ? (
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-amber-600" onClick={() => handleUnmute(user.id)} title="Démuter">
                            <VolumeOffIcon className="h-4 w-4" />
                          </Button>
                        ) : (
                          <>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-amber-600" onClick={() => handleMute(user.id)} title="Muter">
                              <VolumeOffIcon className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-red-600" onClick={() => handleBan(user.id)} title="Bannir">
                              <BanIcon className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* User Detail Modal */}
      <AnimatePresence>
        {selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setSelectedUser(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md rounded-2xl bg-background border shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200 text-lg font-bold dark:from-slate-800 dark:to-slate-700">
                      {selectedUser.avatar}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-lg font-bold">{selectedUser.name}</h3>
                        {selectedUser.verified && <BadgeCheckIcon className="h-5 w-5 text-blue-500" />}
                      </div>
                      <p className="text-sm text-muted-foreground">{selectedUser.username}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${roleConfig[selectedUser.role].bg} ${roleConfig[selectedUser.role].color}`}>
                          {roleConfig[selectedUser.role].label}
                        </span>
                        <div className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${statusConfig[selectedUser.status].bg} ${statusConfig[selectedUser.status].color}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${statusConfig[selectedUser.status].dot}`} />
                          {statusConfig[selectedUser.status].label}
                        </div>
                      </div>
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => setSelectedUser(null)}><XIcon className="h-4 w-4" /></Button>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <div className="rounded-xl bg-muted/30 p-3 text-center">
                    <p className="text-lg font-bold">{selectedUser.posts}</p>
                    <p className="text-[10px] text-muted-foreground">Posts</p>
                  </div>
                  <div className="rounded-xl bg-muted/30 p-3 text-center">
                    <p className="text-lg font-bold">{selectedUser.likes.toLocaleString()}</p>
                    <p className="text-[10px] text-muted-foreground">Likes</p>
                  </div>
                  <div className="rounded-xl bg-muted/30 p-3 text-center">
                    <p className="text-lg font-bold">{selectedUser.communities.length}</p>
                    <p className="text-[10px] text-muted-foreground">Communautés</p>
                  </div>
                  <div className="rounded-xl bg-muted/30 p-3 text-center">
                    <p className={`text-lg font-bold ${selectedUser.reportsReceived > 0 ? "text-red-500" : ""}`}>{selectedUser.reportsReceived}</p>
                    <p className="text-[10px] text-muted-foreground">Signalements</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium mb-1.5">Communautés</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedUser.communities.map((c) => (
                      <Badge key={c} variant="outline" className="text-[11px]">{c}</Badge>
                    ))}
                  </div>
                </div>

                {selectedUser.banReason && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
                    <p className="text-sm font-medium text-red-700 dark:text-red-400">Raison du ban</p>
                    <p className="text-xs text-red-600/80 dark:text-red-400/80 mt-0.5">{selectedUser.banReason}</p>
                  </div>
                )}

                {selectedUser.muteUntil && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
                    <p className="text-sm font-medium text-amber-700 dark:text-amber-400">Muté jusqu&apos;au {selectedUser.muteUntil}</p>
                  </div>
                )}

                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><CalendarIcon className="h-3 w-3" />Inscrit le {selectedUser.joinedAt}</span>
                  <span className="flex items-center gap-1"><ClockIcon className="h-3 w-3" />{selectedUser.lastActive}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t px-5 py-4">
                <Button variant="outline" size="sm" onClick={() => handleVerify(selectedUser.id)}>
                  <BadgeCheckIcon className="h-4 w-4 mr-1.5" />
                  {selectedUser.verified ? "Retirer badge" : "Vérifier"}
                </Button>
                <Button variant="outline" size="sm" onClick={() => handlePromote(selectedUser.id)}>
                  <ShieldCheckIcon className="h-4 w-4 mr-1.5" />
                  {selectedUser.role === "moderator" ? "Rétrograder" : "Promouvoir mod"}
                </Button>
                {selectedUser.status === "banned" ? (
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => handleUnban(selectedUser.id)}>
                    Débannir
                  </Button>
                ) : selectedUser.status === "muted" ? (
                  <Button size="sm" variant="outline" className="text-amber-600" onClick={() => handleUnmute(selectedUser.id)}>
                    Démuter
                  </Button>
                ) : (
                  <>
                    <Button size="sm" variant="outline" className="text-amber-600 border-amber-200" onClick={() => handleMute(selectedUser.id)}>
                      <VolumeOffIcon className="h-4 w-4 mr-1.5" />Muter
                    </Button>
                    <Button size="sm" variant="outline" className="text-red-600 border-red-200" onClick={() => handleBan(selectedUser.id)}>
                      <BanIcon className="h-4 w-4 mr-1.5" />Bannir
                    </Button>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
