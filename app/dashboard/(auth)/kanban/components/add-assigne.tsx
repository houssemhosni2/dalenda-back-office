import * as React from "react";
import { Link2, Share2 } from "lucide-react";
import { usePermissions } from "@/hooks/use-permissions";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useBoardMembers } from "../use-board-members";

export default function AddAssigne() {
  // All hooks must run unconditionally — early return below the hooks.
  const [open, setOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState<"member" | "admin">("member");
  const { members, addMember, updateRole } = useBoardMembers();
  const { hasPermission } = usePermissions();
  if (!hasPermission("kanban", "share")) return null;

  const handleShare = () => {
    if (!inviteEmail.trim()) return;
    const name = inviteEmail.split("@")[0];
    addMember({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      username: `@${name}`,
      email: inviteEmail.trim(),
      avatar: "",
      role: inviteRole,
    });
    setInviteEmail("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Share2 className="size-4" />
          <span className="hidden lg:inline">Share</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px] gap-0 p-0 overflow-hidden">
        <DialogHeader className="px-4 sm:px-6 pt-6 pb-4">
          <DialogTitle>Share board</DialogTitle>
        </DialogHeader>

        {/* Invite row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 px-4 sm:px-6 pb-4">
          <Input
            placeholder="Email address or name"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            className="flex-1"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleShare();
              }
            }}
          />
          <div className="flex items-center gap-2">
            <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as "member" | "admin")}>
              <SelectTrigger className="w-[100px] shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">Member</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleShare} disabled={!inviteEmail.trim()} className="flex-1 sm:flex-none">
              Share
            </Button>
          </div>
        </div>

        {/* Share with link */}
        <div className="flex items-center gap-3 px-4 sm:px-6 pb-4">
          <div className="flex size-9 items-center justify-center rounded-full bg-muted">
            <Link2 className="size-4 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium">Share this board with a link</p>
            <button
              type="button"
              className="text-xs text-primary hover:underline"
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
              }}>
              Create link
            </button>
          </div>
        </div>

        <Separator />

        {/* Board members */}
        <div className="px-4 sm:px-6 py-4 space-y-3 overflow-hidden">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-primary">Board members</span>
            <Badge variant="outline" className="text-xs">
              {members.length}
            </Badge>
          </div>

          <div className="space-y-1 max-h-[240px] overflow-y-auto">
            {members.map((member) => (
              <div
                key={member.username}
                className="flex items-center gap-2 sm:gap-3 rounded-md p-2 hover:bg-muted/50 transition-colors overflow-hidden">
                <Avatar className="shrink-0 h-8 w-8 sm:h-10 sm:w-10">
                  <AvatarImage src={member.avatar} alt={member.name} />
                  <AvatarFallback className={member.role === "admin" ? "bg-green-600 text-white text-xs" : "bg-primary text-primary-foreground text-xs"}>
                    {member.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase()
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0 overflow-hidden">
                  <p className="text-sm font-medium truncate">
                    {member.name}
                    {member.isYou && <span className="text-muted-foreground font-normal"> (you)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {member.username} &bull; Workspace {member.role === "admin" ? "admin" : "guest"}
                  </p>
                </div>
                {member.role === "admin" ? (
                  <span className="text-xs text-muted-foreground px-2 py-1 shrink-0">Admin</span>
                ) : (
                  <Select
                    value={member.role}
                    onValueChange={(v) => updateRole(member.username, v as "admin" | "member")}>
                    <SelectTrigger className="w-[90px] shrink-0 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="member">Member</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
