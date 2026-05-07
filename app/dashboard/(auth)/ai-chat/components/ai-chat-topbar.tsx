"use client";

import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { Bell, Check, ChevronDown, Eye, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAIChatV2Store } from "../useAIChatV2Store";
import { MobileSidebarSheet } from "./ai-chat-sidebar";

// ── Mock team members ─────────────────────────────────────────────────────────

type MemberStatus = "self" | "actif" | "invite";

interface TeamMember {
  id: string;
  initials: string;
  name: string;
  email: string;
  color: string;
  status: MemberStatus;
}

const TEAM_MEMBERS: TeamMember[] = [
  { id: "alice",  initials: "AM", name: i18n.t("ai_chat.my_space"), email: "alice@dalenda.fr",              color: "#6366f1", status: "self"   },
  { id: "thomas", initials: "TD", name: "Thomas Dupont",   email: "thomas.dupont@work.com",      color: "#0891b2", status: "actif"  },
  { id: "sophie", initials: "SL", name: "Sophie Lefèvre",  email: "sophie.l@gmail.com",          color: "#4f46e5", status: "actif"  },
  { id: "marc",   initials: "MP", name: "Marc Petit",      email: "marc.petit@outlook.com",      color: "#2563eb", status: "invite" },
];

// ── Status badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: MemberStatus }) {
  const { t } = useTranslation();
  if (status === "self")   return null;
  if (status === "actif")  return (
    <span className="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400">
      {t("ai_chat.active_status")}
    </span>
  );
  return (
    <span className="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400">
      {t("ai_chat.invited")}
    </span>
  );
}

// ── Main top bar ──────────────────────────────────────────────────────────────

export function AIChatTopBar() {
  const { t } = useTranslation();
  const [viewingAs, setViewingAs] = useState<TeamMember>(TEAM_MEMBERS[0]);
  const { sidebarOpen, toggleSidebar } = useAIChatV2Store();
  const NOTIF_COUNT = 1; // mock — replace with real count

  return (
    <div className="flex h-12 shrink-0 items-center gap-1.5 border-b border-b-primary/20 px-2 bg-background sm:gap-2 sm:px-3 md:hidden">

      {/* ── Sidebar toggle (mobile: sheet trigger, desktop: collapse) ── */}
      <MobileSidebarSheet />
      {/* <Button
        variant="ghost"
        size="icon"
        className="hidden md:flex h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
        onClick={toggleSidebar}
        title={sidebarOpen ? t("ai_chat.close_panel") : t("ai_chat.open_panel")}
      >
        {sidebarOpen
          ? <PanelLeftClose className="h-4 w-4" />
          : <PanelLeftOpen  className="h-4 w-4" />
        }
      </Button>

       ── Search ─────────────────────────────────────────────────────── 
      <div className="relative flex-1 max-w-xs">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-primary/60" />
        <Input
          placeholder={t("ai_chat.search_placeholder")}
          className="h-8 border-primary/30 bg-primary/5 pl-8 text-sm hover:bg-primary/10 focus-visible:bg-primary/10 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/30"
        />
      </div>

      <div className="ml-auto flex items-center gap-1">

        {/* ── Voir en tant que ───────────────────────────────────────────── 
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 px-3 text-sm text-muted-foreground hover:text-foreground"
            >
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{t("ai_chat.view_as")}</span>
              <ChevronDown className="h-3 w-3 shrink-0" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-64 p-1">
            <DropdownMenuLabel className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("ai_chat.view_space_of")}
            </DropdownMenuLabel>

            {TEAM_MEMBERS.map((member) => (
              <DropdownMenuItem
                key={member.id}
                onClick={() => setViewingAs(member)}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2"
              >
                {/* Avatar 
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                  style={{ backgroundColor: member.color }}
                >
                  {member.initials}
                </div>

                {/* Name + email 
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium leading-tight">{member.name}</p>
                  <p className="truncate text-[11px] leading-tight text-muted-foreground">
                    {member.email}
                  </p>
                </div>

                {/* Right indicator 
                {member.status === "self" ? (
                  viewingAs.id === member.id && (
                    <Check className="h-4 w-4 shrink-0 text-primary" />
                  )
                ) : (
                  <StatusBadge status={member.status} />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

         ── Notifications ──────────────────────────────────────────────── 
        <Button variant="ghost" size="icon" className="relative h-8 w-8">
          <Bell className="h-4 w-4" />
          {NOTIF_COUNT > 0 && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
          )}
        </Button> */}

      </div>
  );
}
