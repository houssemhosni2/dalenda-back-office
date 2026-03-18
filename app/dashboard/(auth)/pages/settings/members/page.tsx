"use client";

import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  UsersIcon,
  PlusIcon,
  Trash2Icon,
  ShieldIcon,
  UserIcon,
  EyeIcon,
  CheckIcon,
  SearchIcon,
  XIcon,
  MailIcon
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

// --- Types & Data ---

type Role = "Admin principal" | "Membre" | "Lecteur";
type Status = "Actif" | "Invité";

interface Member {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarColor: string;
  role: Role;
  status: Status;
  isOwner?: boolean;
}

// Simulated user directory (people the user can invite)
interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarColor: string;
  department?: string;
  avatar?: string;
}

const userDirectory: DirectoryUser[] = [
  { id: "d1", name: "Thomas Dupont", email: "thomas.dupont@work.co", initials: "TD", avatarColor: "bg-blue-500 text-white", department: "Développement" },
  { id: "d2", name: "Sophie Lefèvre", email: "sophie.l@gmail.com", initials: "SL", avatarColor: "bg-purple-500 text-white", department: "Design" },
  { id: "d3", name: "Marc Petit", email: "marc.petit@outlook.fr", initials: "MP", avatarColor: "bg-green-500 text-white", department: "Marketing" },
  { id: "d4", name: "Julie Bernard", email: "julie.bernard@jaido.fr", initials: "JB", avatarColor: "bg-pink-500 text-white", department: "Produit" },
  { id: "d5", name: "Lucas Moreau", email: "lucas.moreau@jaido.fr", initials: "LM", avatarColor: "bg-cyan-500 text-white", department: "Développement" },
  { id: "d6", name: "Emma Rousseau", email: "emma.r@outlook.fr", initials: "ER", avatarColor: "bg-amber-500 text-white", department: "RH" },
  { id: "d7", name: "Nathan Garcia", email: "nathan.garcia@work.co", initials: "NG", avatarColor: "bg-red-500 text-white", department: "Commercial" },
  { id: "d8", name: "Léa Fournier", email: "lea.fournier@jaido.fr", initials: "LF", avatarColor: "bg-indigo-500 text-white", department: "Design" },
  { id: "d9", name: "Hugo Lambert", email: "hugo.lambert@gmail.com", initials: "HL", avatarColor: "bg-teal-500 text-white", department: "Développement" },
  { id: "d10", name: "Chloé Dubois", email: "chloe.dubois@jaido.fr", initials: "CD", avatarColor: "bg-violet-500 text-white", department: "Produit" },
  { id: "d11", name: "Antoine Mercier", email: "antoine.m@work.co", initials: "AM", avatarColor: "bg-orange-500 text-white", department: "Commercial" },
  { id: "d12", name: "Camille Bonnet", email: "camille.bonnet@jaido.fr", initials: "CB", avatarColor: "bg-rose-500 text-white", department: "Marketing" },
  { id: "d13", name: "Maxime Girard", email: "maxime.g@outlook.fr", initials: "MG", avatarColor: "bg-lime-600 text-white", department: "Développement" },
  { id: "d14", name: "Inès Leroy", email: "ines.leroy@jaido.fr", initials: "IL", avatarColor: "bg-sky-500 text-white", department: "Design" },
  { id: "d15", name: "Raphaël Simon", email: "raphael.simon@work.co", initials: "RS", avatarColor: "bg-emerald-500 text-white", department: "RH" }
];

const initialMembers: Member[] = [
  {
    id: "1",
    name: "Alice Martin",
    email: "alice@jaido.fr",
    initials: "AM",
    avatarColor: "bg-primary text-primary-foreground",
    role: "Admin principal",
    status: "Actif",
    isOwner: true
  },
  {
    id: "2",
    name: "Thomas Dupont",
    email: "thomas.dupont@work.co",
    initials: "TD",
    avatarColor: "bg-blue-500 text-white",
    role: "Membre",
    status: "Actif"
  },
  {
    id: "3",
    name: "Sophie Lefèvre",
    email: "sophie.l@gmail.com",
    initials: "SL",
    avatarColor: "bg-purple-500 text-white",
    role: "Membre",
    status: "Actif"
  },
  {
    id: "4",
    name: "Marc Petit",
    email: "marc.petit@outlook.fr",
    initials: "MP",
    avatarColor: "bg-green-500 text-white",
    role: "Lecteur",
    status: "Invité"
  }
];

const MAX_SEATS = 10;

type InviteRole = "Administrateur" | "Membre" | "Lecteur";

interface InviteRoleOption {
  value: InviteRole;
  icon: React.ReactNode;
  color: string;
  bgActive: string;
  description: string;
}

const inviteRoleOptions: InviteRoleOption[] = [
  {
    value: "Administrateur",
    icon: <span className="text-sm">👑</span>,
    color: "text-orange-600",
    bgActive: "bg-orange-50 border-orange-200 dark:bg-orange-950/20 dark:border-orange-900",
    description: "Accès total, gestion des membres"
  },
  {
    value: "Membre",
    icon: <UserIcon className="size-4 text-blue-600" />,
    color: "text-blue-600",
    bgActive: "bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-900",
    description: "Créer, modifier, supprimer son contenu"
  },
  {
    value: "Lecteur",
    icon: <EyeIcon className="size-4 text-gray-600" />,
    color: "text-gray-600",
    bgActive: "bg-gray-50 border-gray-200 dark:bg-gray-950/20 dark:border-gray-900",
    description: "Consultation uniquement, aucune modification"
  }
];

const roleConfig: Record<Role, { icon: React.ReactNode; color: string }> = {
  "Admin principal": {
    icon: <span className="text-sm">👑</span>,
    color: "text-orange-600 bg-orange-50 border-orange-200"
  },
  Membre: {
    icon: <UserIcon className="size-3.5" />,
    color: "text-blue-600 bg-blue-50 border-blue-200"
  },
  Lecteur: {
    icon: <EyeIcon className="size-3.5" />,
    color: "text-gray-600 bg-gray-50 border-gray-200"
  }
};

const statusConfig: Record<Status, { color: string; dot: string }> = {
  Actif: { color: "text-green-600", dot: "bg-green-500" },
  Invité: { color: "text-orange-500", dot: "bg-orange-400" }
};

interface RolePermissions {
  role: string;
  icon: React.ReactNode;
  color: string;
  permissions: string[];
}

const rolesPermissions: RolePermissions[] = [
  {
    role: "Administrateur",
    icon: <span className="text-sm">👑</span>,
    color: "text-orange-600",
    permissions: ["Tout gérer", "Inviter/supprimer", "Facturation", "Paramètres"]
  },
  {
    role: "Membre",
    icon: <UserIcon className="size-4 text-blue-600" />,
    color: "text-blue-600",
    permissions: ["Créer contenu", "Modifier son contenu", "Chat IA", "Apps MCP"]
  },
  {
    role: "Lecteur",
    icon: <EyeIcon className="size-4 text-gray-600" />,
    color: "text-gray-600",
    permissions: ["Consulter", "Commenter", "Exporter"]
  }
];

// --- User search component ---

function UserSearchInput({
  value,
  selectedUser,
  onSelect,
  onClear,
  existingMemberEmails
}: {
  value: string;
  selectedUser: DirectoryUser | null;
  onSelect: (user: DirectoryUser) => void;
  onClear: () => void;
  existingMemberEmails: string[];
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Filter users based on query (search by name or email), exclude existing members
  const results = query.trim().length > 0
    ? userDirectory.filter((u) => {
        const q = query.toLowerCase();
        const matchesQuery = u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
        const notAlreadyMember = !existingMemberEmails.includes(u.email);
        return matchesQuery && notAlreadyMember;
      })
    : [];

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        inputRef.current &&
        !inputRef.current.contains(e.target as Node) &&
        listRef.current &&
        !listRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleSelect = (user: DirectoryUser) => {
    onSelect(user);
    setQuery(user.name);
    setOpen(false);
    setFocusIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && focusIndex >= 0) {
      e.preventDefault();
      handleSelect(results[focusIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  if (selectedUser) {
    return (
      <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-3 py-2 flex-1">
        <Avatar className="size-8">
          <AvatarFallback className={cn("text-xs font-medium", selectedUser.avatarColor)}>
            {selectedUser.initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{selectedUser.name}</p>
          <p className="text-xs text-muted-foreground truncate">{selectedUser.email}</p>
        </div>
        <button
          onClick={onClear}
          className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
        >
          <XIcon className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex-1">
      <SearchIcon className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
      <Input
        ref={inputRef}
        placeholder={t("settings_members.search_placeholder")}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setFocusIndex(-1);
        }}
        onFocus={() => query.trim().length > 0 && setOpen(true)}
        onKeyDown={handleKeyDown}
        className="pl-9"
      />

      {/* Dropdown suggestions */}
      <AnimatePresence>
        {open && query.trim().length > 0 && (
          <motion.div
            ref={listRef}
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 left-0 right-0 top-full mt-1 rounded-lg border bg-background shadow-lg overflow-hidden"
          >
            {results.length > 0 ? (
              <div className="max-h-64 overflow-y-auto py-1">
                {results.map((user, i) => (
                  <motion.button
                    key={user.id}
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    onClick={() => handleSelect(user)}
                    className={cn(
                      "flex items-center gap-3 w-full px-3 py-2.5 text-left transition-colors",
                      focusIndex === i
                        ? "bg-primary/10"
                        : "hover:bg-muted/50"
                    )}
                  >
                    <Avatar className="size-9">
                      <AvatarFallback className={cn("text-xs font-medium", user.avatarColor)}>
                        {user.initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium truncate">{user.name}</span>
                        {user.department && (
                          <span className="text-[10px] text-muted-foreground bg-muted rounded-full px-2 py-0.5">
                            {user.department}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                        <MailIcon className="size-3 shrink-0" />
                        {user.email}
                      </p>
                    </div>
                  </motion.button>
                ))}
              </div>
            ) : (
              <div className="px-4 py-6 text-center">
                <p className="text-sm text-muted-foreground">{t("settings_members.no_user_found")}</p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  {t("settings_members.enter_email")}
                </p>
              </div>
            )}

            {/* Manual email option */}
            {query.includes("@") && results.every((u) => u.email !== query) && (
              <>
                <div className="border-t" />
                <button
                  onClick={() => {
                    const manual: DirectoryUser = {
                      id: `manual-${Date.now()}`,
                      name: query,
                      email: query,
                      initials: query.substring(0, 2).toUpperCase(),
                      avatarColor: "bg-gray-500 text-white"
                    };
                    handleSelect(manual);
                  }}
                  className="flex items-center gap-3 w-full px-3 py-2.5 text-left hover:bg-muted/50 transition-colors"
                >
                  <div className="flex size-9 items-center justify-center rounded-full bg-muted">
                    <MailIcon className="size-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{t("settings_members.invite_by_email")}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("settings_members.send_invite_to")} {query}
                    </p>
                  </div>
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Main page ---

export default function Page() {
  const { t } = useTranslation();
  const [members, setMembers] = useState(initialMembers);
  const [showInvite, setShowInvite] = useState(false);
  const [selectedUser, setSelectedUser] = useState<DirectoryUser | null>(null);
  const [inviteRole, setInviteRole] = useState<InviteRole>("Membre");

  const usedSeats = members.length;
  const seatProgress = (usedSeats / MAX_SEATS) * 100;

  const existingEmails = members.map((m) => m.email);

  function handleRemove(id: string) {
    setMembers((prev) => prev.filter((m) => m.id !== id));
    toast.success(t("settings_members.member_removed"));
  }

  function handleSendInvite() {
    if (!selectedUser) return;
    if (usedSeats >= MAX_SEATS) {
      toast.error(t("settings_members.max_seats"));
      return;
    }

    const roleMap: Record<InviteRole, Role> = {
      Administrateur: "Admin principal",
      Membre: "Membre",
      Lecteur: "Lecteur"
    };

    const newMember: Member = {
      id: Date.now().toString(),
      name: selectedUser.name,
      email: selectedUser.email,
      initials: selectedUser.initials,
      avatarColor: selectedUser.avatarColor,
      role: roleMap[inviteRole],
      status: "Invité"
    };

    setMembers((prev) => [...prev, newMember]);
    toast.success(`${t("settings_members.invite_sent")} ${selectedUser.name}`);
    setSelectedUser(null);
    setInviteRole("Membre");
    setShowInvite(false);
  }

  function handleCancelInvite() {
    setSelectedUser(null);
    setInviteRole("Membre");
    setShowInvite(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">{t("settings_members.title")}</h3>
        <p className="text-muted-foreground text-sm">
          {t("settings_members.subtitle")}
        </p>
      </div>

      {/* Seats + Invite */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <UsersIcon className="size-5 shrink-0 text-muted-foreground" />
          <span className="text-sm font-medium whitespace-nowrap">
            {usedSeats} / {MAX_SEATS} {t("settings_members.seats_used")}
          </span>
          <Progress value={seatProgress} className="h-2 w-20 sm:w-28" />
        </div>
        <Button onClick={() => setShowInvite(true)} className="w-full sm:w-auto">
          <PlusIcon className="size-4" />
          {t("settings_members.invite_member")}
        </Button>
      </div>

      {/* Invite form */}
      <AnimatePresence>
        {showInvite && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <Card className="border-primary/30">
              <CardContent className="py-5 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-base">🚀</span>
                  <h4 className="font-semibold text-sm">{t("settings_members.invite_new")}</h4>
                </div>

                {/* Search by name + Role selector */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <UserSearchInput
                    value=""
                    selectedUser={selectedUser}
                    onSelect={setSelectedUser}
                    onClear={() => setSelectedUser(null)}
                    existingMemberEmails={existingEmails}
                  />
                  <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as InviteRole)}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {inviteRoleOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          <span className="flex items-center gap-2">
                            {opt.icon}
                            {opt.value}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Role descriptions */}
                <div className="space-y-2">
                  {inviteRoleOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setInviteRole(opt.value)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-all w-full text-left",
                        inviteRole === opt.value
                          ? opt.bgActive
                          : "border-transparent hover:bg-muted/50"
                      )}>
                      {opt.icon}
                      <span className={`font-medium ${opt.color}`}>{opt.value}</span>
                      <span className="text-muted-foreground">— {opt.description}</span>
                    </button>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex items-center justify-center gap-3 pt-1">
                  <Button variant="outline" onClick={handleCancelInvite}>
                    {t("settings_members.cancel")}
                  </Button>
                  <Button
                    onClick={handleSendInvite}
                    disabled={!selectedUser}
                    className="bg-primary/80 hover:bg-primary">
                    {t("settings_members.send_invite")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Members table */}
      <Card>
        <CardContent className="p-0">
          {/* Header — hidden on mobile */}
          <div className="hidden sm:grid grid-cols-[1.5fr_1.5fr_1fr_0.8fr_auto] gap-4 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b">
            <span>{t("settings_members.member_table")}</span>
            <span>{t("settings_members.email")}</span>
            <span>{t("settings_members.role")}</span>
            <span>{t("settings_members.status")}</span>
            <span className="w-8" />
          </div>

          {/* Rows */}
          <AnimatePresence>
            {members.map((member) => (
              <motion.div
                key={member.id}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10, height: 0 }}
                transition={{ duration: 0.2 }}
                className="border-b last:border-b-0"
              >
                {/* Desktop row */}
                <div className="hidden sm:grid grid-cols-[1.5fr_1.5fr_1fr_0.8fr_auto] gap-4 items-center px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-8">
                      <AvatarFallback className={`text-xs font-medium ${member.avatarColor}`}>
                        {member.initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium">{member.name}</span>
                  </div>
                  <span className="text-sm text-muted-foreground truncate">{member.email}</span>
                  <div>
                    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${roleConfig[member.role].color}`}>
                      {roleConfig[member.role].icon}
                      {member.role}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`size-2 rounded-full ${statusConfig[member.status].dot}`} />
                    <span className={`text-sm font-medium ${statusConfig[member.status].color}`}>{member.status}</span>
                  </div>
                  <div className="w-8 flex justify-center">
                    {member.isOwner ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <button onClick={() => handleRemove(member.id)} className="text-red-400 hover:text-red-600 transition-colors">
                        <Trash2Icon className="size-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Mobile card layout */}
                <div className="sm:hidden flex items-center gap-3 px-4 py-3">
                  <Avatar className="size-9 shrink-0">
                    <AvatarFallback className={`text-xs font-medium ${member.avatarColor}`}>
                      {member.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">{member.name}</span>
                      <span className={`size-1.5 shrink-0 rounded-full ${statusConfig[member.status].dot}`} />
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                    <span className={`mt-1 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium ${roleConfig[member.role].color}`}>
                      {roleConfig[member.role].icon}
                      {member.role}
                    </span>
                  </div>
                  <div className="shrink-0">
                    {member.isOwner ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : (
                      <button onClick={() => handleRemove(member.id)} className="rounded-full p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors">
                        <Trash2Icon className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Droits par rôle */}
      <Card>
        <CardContent className="py-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldIcon className="size-4 text-muted-foreground" />
            <h4 className="font-semibold text-sm">{t("settings_members.role_permissions")}</h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-px rounded-lg border overflow-hidden bg-border">
            {rolesPermissions.map((role) => (
              <div key={role.role} className="bg-background p-4 space-y-3">
                <div className="flex items-center gap-2">
                  {role.icon}
                  <span className={`text-sm font-semibold ${role.color}`}>
                    {role.role}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {role.permissions.map((perm) => (
                    <li key={perm} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckIcon className="size-3.5 text-primary" />
                      {perm}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
