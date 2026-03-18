"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import { ChevronsUpDown, WorkflowIcon, PencilIcon, Trash2Icon  } from "lucide-react";
import { PlusIcon } from "@radix-ui/react-icons";
import { usePathname } from "next/navigation";
import { useIsTablet } from "@/hooks/use-mobile";
import { DeleteConfirm } from "@/components/ui/delete-confirm";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from "@/components/ui/sidebar";
import { NavMain } from "@/components/layout/sidebar/nav-main";
import { NavUser } from "@/components/layout/sidebar/nav-user";
import { ScrollArea } from "@/components/ui/scroll-area";
import Logo from "@/components/layout/logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WorkspaceCreator, applyCustomColors, clearCustomColors, PALETTES, type Workspace } from "./workspace-creator";
import { useThemeConfig } from "@/components/active-theme";
import { useSupervision } from "@/components/layout/header/supervision-context";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();
  const { setOpen, setOpenMobile, isMobile } = useSidebar();
  const isTablet = useIsTablet();
  const [wscOpen, setWscOpen] = useState(false);

  useEffect(() => {
    if (isMobile) setOpenMobile(false);
  }, [pathname]);

  useEffect(() => {
      const down = (e: KeyboardEvent) => {
        if (e.key === "N" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          setWscOpen((wscOpen) => !wscOpen);
        }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  useEffect(() => {
    setOpen(!isTablet);
  }, [isTablet]);

  const {
    isSupervising,
    viewedWorkspaces,
    activeWorkspace,
    setActiveWorkspace,
    addWorkspace,
    updateWorkspace,
    deleteWorkspace,
  } = useSupervision();

  const { setTheme } = useThemeConfig();

  // Apply theme whenever activeWorkspace changes (id, palette, or custom colors)
  useEffect(() => {
    clearCustomColors();
    if (activeWorkspace.palette === "custom" && activeWorkspace.customColors) {
      applyCustomColors(activeWorkspace.customColors);
      document.body.removeAttribute("data-theme-preset");
    } else {
      setTheme((prev) => ({ ...prev, preset: activeWorkspace.palette } as typeof prev));
    }
  }, [activeWorkspace.id, activeWorkspace.palette, activeWorkspace.customColors, setTheme]);

  const switchWorkspace = (ws: Workspace) => {
    setActiveWorkspace(ws);
  };

  const handleCreateWorkspace = (ws: Workspace) => {
    addWorkspace(ws);
    switchWorkspace(ws);
  };

  const handleEditWorkspace = (ws: Workspace) => {
    updateWorkspace(ws);
    if (activeWorkspace.id === ws.id) switchWorkspace(ws);
  };

  const handleDeleteWorkspace = (id: string) => {
    deleteWorkspace(id);
    const remaining = viewedWorkspaces.filter((w) => w.id !== id);
    if (activeWorkspace.id === id && remaining.length > 0) {
      switchWorkspace(remaining[0]);
    }
  };

  const [editingWorkspace, setEditingWorkspace] = useState<Workspace | null>(null);

  const getWorkspaceColor = (ws: Workspace) => {
    if (ws.palette === "custom" && ws.customColors) return ws.customColors.primary;
    return PALETTES.find((p) => p.value === ws.palette)?.colors.primary ?? "#6366f1";
  };


  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton className="hover:text-foreground h-10 group-data-[collapsible=icon]:px-0! hover:bg-[var(--primary)]/5">
                  <Logo />
                  <span className="text-foreground font-semibold"> {activeWorkspace.name} </span>
                  <ChevronsUpDown className="ml-auto group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="mt-4 w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                side={isMobile ? "bottom" : "right"}
                align="end"
                sideOffset={4}>
                <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {viewedWorkspaces.map((item: Workspace) => (
                  <DropdownMenuItem
                    key={item.id}
                    className="group/ws flex items-center gap-3 pr-2"
                    onClick={() => switchWorkspace(item)}
                  >
                    <div
                      className="flex size-8 items-center justify-center rounded-md border"
                      style={{ borderColor: getWorkspaceColor(item) }}
                    >
                      <WorkflowIcon className="size-4" style={{ color: getWorkspaceColor(item) }} />
                    </div>
                    <div className="flex flex-1 flex-col">
                      <span className="text-sm font-medium">{item.name}</span>
                      {activeWorkspace.id === item.id ? (
                        <span className="text-xs text-green-600">Active</span>
                      ) : (
                        <span className="text-muted-foreground text-xs">Inactive</span>
                      )}
                    </div>
                    {!isSupervising && (
                      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover/ws:opacity-100">
                        <button
                          type="button"
                          className="rounded-md p-1 hover:bg-muted"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingWorkspace(item);
                          }}
                        >
                          <PencilIcon className="size-4 text-muted-foreground" />
                        </button>
                        {viewedWorkspaces.length > 1 && (
                          <DeleteConfirm onConfirm={() => handleDeleteWorkspace(item.id)}>
                            <button
                              type="button"
                              className="rounded-md p-1 hover:bg-muted"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Trash2Icon className="size-4 text-muted-foreground" />
                            </button>
                          </DeleteConfirm>
                        )}
                      </div>
                    )}
                  </DropdownMenuItem>
                ))}
                {!isSupervising && (
                  <>
                    <DropdownMenuSeparator />
                    <Button className="w-full" onClick={() => setWscOpen(true)}>
                      <PlusIcon />
                      New Workspace
                    </Button>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <ScrollArea className="h-full">
          <NavMain
            itemOrder={activeWorkspace.sidebarItems}
            onReorder={!isSupervising ? (titles) => {
              updateWorkspace({ ...activeWorkspace, sidebarItems: titles });
            } : undefined}
          />
        </ScrollArea>
      </SidebarContent>
      <SidebarFooter>
        {/* <Card className="gap-4 overflow-hidden py-4 group-data-[collapsible=icon]:hidden">
          <CardHeader className="px-3">
            <CardTitle>Download</CardTitle>
            <CardDescription>
              Unlock lifetime access to all dashboards, templates and components.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-3">
            <Button className="w-full" asChild>
              <Link href="https://shadcnuikit.com/pricing" target="_blank">
                Get Shadcn UI Kit
              </Link>
            </Button>
          </CardContent>
        </Card> */}
        <NavUser />
      </SidebarFooter>


      {/* Create mode */}
      <WorkspaceCreator
        open={wscOpen}
        onOpenChange={setWscOpen}
        onCreate={handleCreateWorkspace}
      />

      {/* Edit mode */}
      <WorkspaceCreator
        open={!!editingWorkspace}
        onOpenChange={(open) => { if (!open) setEditingWorkspace(null); }}
        onCreate={handleEditWorkspace}
        editWorkspace={editingWorkspace ?? undefined}
      />
      </Sidebar>
  );
}
