"use client";

import { CheckIcon, ChevronDownIcon, EyeIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSupervision, type TeamMember } from "./supervision-context";

function statusBadge(status: TeamMember["status"]) {
  switch (status) {
    case "active":
      return <Badge variant="success" className="text-[10px] px-1.5 py-0">Actif</Badge>;
    case "invited":
      return <Badge variant="warning" className="text-[10px] px-1.5 py-0">Invit\u00e9</Badge>;
    default:
      return null;
  }
}

export function SpaceSwitcher() {
  const { currentUser, viewingUser, teamMembers, setViewingUser } = useSupervision();
  const displayName = viewingUser?.name ?? currentUser.name;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="default" className="gap-2 font-medium">
          <EyeIcon className="size-4" />
          <span className="hidden sm:inline">{displayName}</span>
          <ChevronDownIcon className="size-3.5 opacity-60" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Voir l&apos;espace de&hellip;
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {/* Current user's own space */}
        <button
          className="flex w-full items-center gap-3 rounded-sm px-2 py-2 text-left text-sm hover:bg-accent transition-colors"
          onClick={() => setViewingUser(null)}
        >
          <Avatar className="size-8">
            <AvatarFallback style={{ backgroundColor: currentUser.color, color: "#fff" }}>
              {currentUser.initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="truncate font-medium">Mon espace</div>
            <div className="truncate text-xs text-muted-foreground">{currentUser.email}</div>
          </div>
          {!viewingUser && <CheckIcon className="size-4 shrink-0 text-green-600" />}
        </button>

        <DropdownMenuSeparator />

        {/* Team members */}
        {teamMembers.map((member) => {
          const isSelected = viewingUser?.id === member.id;
          return (
            <button
              key={member.id}
              className="flex w-full items-center gap-3 rounded-sm px-2 py-2 text-left text-sm hover:bg-accent transition-colors"
              onClick={() => setViewingUser(member)}
            >
              <Avatar className="size-8">
                <AvatarFallback style={{ backgroundColor: member.color, color: "#fff" }}>
                  {member.initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="truncate font-medium">{member.name}</div>
                <div className="truncate text-xs text-muted-foreground">{member.email}</div>
              </div>
              {statusBadge(member.status)}
              {isSelected && <CheckIcon className="size-4 shrink-0 text-green-600" />}
            </button>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
