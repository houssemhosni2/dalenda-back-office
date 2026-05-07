"use client";

import React from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import {
  ChevronRight,
  Folder,
  House,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useAIChatV2Store } from "../../useAIChatV2Store";

export function MoveToDropdown({ convId }: { convId: string }) {
  const { t } = useTranslation();
  const { folders, moveConversation } = useAIChatV2Store();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "shrink-0 ml-1 transition-colors cursor-pointer",
            "rounded p-0.5 text-primary/60 hover:text-primary hover:bg-primary/10"
          )}
          onClick={(e) => e.stopPropagation()}
          title={t("ai_chat.move_to")}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent side="right" align="start" className="w-52 py-1">
        <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-3 py-1.5">
          {t("ai_chat.move_to")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {/* Root */}
        <DropdownMenuItem
          className="gap-2"
          onClick={() => moveConversation(convId, null, null)}
        >
          <House className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          {t("ai_chat.root")}
        </DropdownMenuItem>

        {/* Folders + their subfolders */}
        {folders.map((folder) => (
          <React.Fragment key={folder.id}>
            <DropdownMenuItem
              className="gap-2"
              onClick={() => moveConversation(convId, folder.id, null)}
            >
              <Folder className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="truncate">{folder.name}</span>
            </DropdownMenuItem>

            {folder.subFolders.map((sf) => (
              <DropdownMenuItem
                key={sf.id}
                className="gap-2 pl-7"
                onClick={() => moveConversation(convId, folder.id, sf.id)}
              >
                <Folder className="h-3 w-3 text-muted-foreground shrink-0" />
                <span className="truncate text-muted-foreground">{sf.name}</span>
              </DropdownMenuItem>
            ))}
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
