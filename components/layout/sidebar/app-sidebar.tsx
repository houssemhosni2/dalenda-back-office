"use client";

import * as React from "react";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useIsTablet } from "@/hooks/use-mobile";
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
import Logo from "@/components/layout/logo";
import { applyCustomColors, clearCustomColors, PALETTES } from "./workspace-creator";
import { useThemeConfig } from "@/components/active-theme";
import { useSupervision } from "@/components/layout/header/supervision-context";
import { settingsService } from "@/lib/services/settings-service";
import { THEMES } from "@/lib/themes";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();
  const { setOpen, setOpenMobile, isMobile } = useSidebar();
  const isTablet = useIsTablet();

  useEffect(() => {
    if (isMobile) setOpenMobile(false);
  }, [pathname]);

  useEffect(() => {
    setOpen(!isTablet);
  }, [isTablet]);

  const { isSupervising, activeWorkspace, updateWorkspace } = useSupervision();

  const { theme, setTheme } = useThemeConfig();

  const isChatAi =
    pathname.includes("/dashboard/ai-chat");

  // Re-apply the workspace palette whenever the workspace OR the active preset
  // changes. The flag drives whether the palette overrides --primary/--secondary
  // (skip them when a preset is set, so the preset can paint buttons/accents).
  useEffect(() => {
    if (!activeWorkspace) return;
    clearCustomColors();
    const paletteColors = activeWorkspace.palette === "custom" && activeWorkspace.customColors
      ? activeWorkspace.customColors
      : PALETTES.find((p) => p.value === activeWorkspace.palette)?.colors;
    if (paletteColors) {
      applyCustomColors(paletteColors, theme.preset !== "default", activeWorkspace.palette);
    }
  }, [activeWorkspace, theme.preset]);

  // Drive the preset:
  // - On Chat IA: the workspace's themePreset
  // - Elsewhere: the user's saved preference from the API, fetched once.
  //   Subsequent user picks (via PresetSelector) persist locally and to the API
  //   without being clobbered by re-renders.
  const apiLoadedRef = useRef(false);
  useEffect(() => {
    if (!activeWorkspace) return;
    if (isChatAi) {
      apiLoadedRef.current = false;
      setTheme({
        preset: activeWorkspace.themePreset || "default",
        scale: activeWorkspace.scale || "none",
        radius: activeWorkspace.radius || "lg",
        contentLayout: (activeWorkspace.contentLayout as "full" | "centered") || "full",
      });
      return;
    }
    if (apiLoadedRef.current) return;
    apiLoadedRef.current = true;
    let cancelled = false;
    (async () => {
      let presetValue = "default";
      try {
        const res = await settingsService.getAppearance();
        const apiTheme = res.data?.theme;
        if (apiTheme) {
          presetValue =
            THEMES.find((t) => t.name === apiTheme || t.value === apiTheme)?.value
            || "default";
        }
      } catch (err) {
        console.error("Failed to fetch appearance:", err);
      }
      if (cancelled) return;
      setTheme({
        preset: presetValue,
        scale: activeWorkspace.scale || "none",
        radius: activeWorkspace.radius || "lg",
        contentLayout: (activeWorkspace.contentLayout as "full" | "centered") || "full",
      });
    })();
    return () => { cancelled = true; };
  }, [activeWorkspace, isChatAi, setTheme]);


  return (
    <Sidebar
      collapsible="icon"
      variant="floating"
      className="
        [&_[data-sidebar=sidebar]]:bg-[#09090B]
        [&_[data-sidebar=sidebar]]:text-white
        [&_[data-sidebar=sidebar]]:rounded-[20px]
        [&_[data-sidebar=sidebar]]:border-0
        [&_[data-sidebar=sidebar]]:shadow-none
        [&_[data-sidebar=sidebar]]:overflow-hidden
        [&_[data-sidebar=sidebar]]:relative
        data-[mobile=true]:bg-[#09090B]
        data-[mobile=true]:text-white
        data-[mobile=true]:border-0
        data-[mobile=true]:shadow-none
        [&_[data-sidebar=group-label]]:text-white/85
        [&_[data-sidebar=group-label]]:text-[11px]
        [&_[data-sidebar=group-label]]:font-bold
        [&_[data-sidebar=group-label]]:uppercase
        [&_[data-sidebar=group-label]]:tracking-wider
        [&_[data-sidebar=menu-button]_.text-muted-foreground]:!text-white/80
        [&_[data-sidebar=menu-button][data-size=lg]_.text-muted-foreground]:!text-white/80
      "
      {...props}
    >

      {/* Decorative glow — anchored to the bottom of the sidebar (Figma Frame 58) */}
      {/* Scales with header's theme scale: base = sm, [body:not([data-theme-scale])] = md (default), [body[data-theme-scale=lg]] = lg */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -bottom-16 z-0 h-[500px] overflow-hidden rounded-b-[20px] [body:not([data-theme-scale])_&]:-bottom-20 [body:not([data-theme-scale])_&]:h-[600px] [body[data-theme-scale=lg]_&]:-bottom-24 [body[data-theme-scale=lg]_&]:h-[700px] group-data-[collapsible=icon]:hidden"
      >
        {/* Ellipse 30 — violet core */}
        <div className="absolute bottom-[-62px] left-1/2 h-[700px] w-[35px] -translate-x-1/2 translate-y-1/2 rounded-full bg-[var(--primary)] blur-[40px] mix-blend-plus-lighter [body:not([data-theme-scale])_&]:h-[820px] [body:not([data-theme-scale])_&]:w-[42px] [body:not([data-theme-scale])_&]:blur-[48px] [body[data-theme-scale=lg]_&]:h-[950px] [body[data-theme-scale=lg]_&]:w-[50px] [body[data-theme-scale=lg]_&]:blur-[56px]" />
        {/* Ellipse 34 — lavender halo */}
        <div className="absolute bottom-[-67px] left-1/2 h-[400px] w-[100px] -translate-x-1/2 translate-y-1/2 rounded-full bg-[color-mix(in_oklch,var(--primary),white_25%)] opacity-[0.48] blur-[30px] mix-blend-plus-lighter [body:not([data-theme-scale])_&]:h-[460px] [body:not([data-theme-scale])_&]:w-[120px] [body:not([data-theme-scale])_&]:blur-[36px] [body[data-theme-scale=lg]_&]:h-[520px] [body[data-theme-scale=lg]_&]:w-[140px] [body[data-theme-scale=lg]_&]:blur-[42px]" />
        {/* Ellipse 33 — white highlight */}
        <div className="absolute bottom-[-32px] left-1/2 h-[248px] w-[300px] -translate-x-1/2 translate-y-3/5 rounded-full bg-white opacity-60 blur-[12px] mix-blend-plus-lighter [body:not([data-theme-scale])_&]:h-[290px] [body:not([data-theme-scale])_&]:w-[340px] [body:not([data-theme-scale])_&]:blur-[16px] [body[data-theme-scale=lg]_&]:h-[330px] [body[data-theme-scale=lg]_&]:w-[380px] [body[data-theme-scale=lg]_&]:blur-[20px]" />
        {/* Ellipse 31 — deep violet horizontal bar */}
        <div className="absolute bottom-[-30px] left-[-163px] h-[100px] w-[300px] translate-x-1/2 translate-y-3/5 rounded-full bg-[#8F19FF] blur-[50px] mix-blend-plus-lighter [body:not([data-theme-scale])_&]:h-[120px] [body:not([data-theme-scale])_&]:w-[340px] [body:not([data-theme-scale])_&]:blur-[60px] [body[data-theme-scale=lg]_&]:h-[140px] [body[data-theme-scale=lg]_&]:w-[380px] [body[data-theme-scale=lg]_&]:blur-[70px]" />
        {/* Ellipse 32 — white horizontal highlight */}
        <div className="absolute bottom-[-14px] left-[-135px] h-[26px] w-[300px] rounded-full bg-white opacity-[0.54] blur-[24px] mix-blend-plus-lighter [body:not([data-theme-scale])_&]:h-[30px] [body:not([data-theme-scale])_&]:w-[340px] [body:not([data-theme-scale])_&]:blur-[30px] [body[data-theme-scale=lg]_&]:h-[36px] [body[data-theme-scale=lg]_&]:w-[380px] [body[data-theme-scale=lg]_&]:blur-[36px]" />
      </div>


      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="h-10 group-data-[collapsible=icon]:px-0! text-white hover:text-white hover:bg-primary/20 active:bg-primary/30 transition-colors duration-200">
              <Logo />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain
          itemOrder={activeWorkspace?.sidebarItems}
          hiddenItems={activeWorkspace?.sidebarHidden}
          onReorder={!isSupervising && activeWorkspace ? (ids) => {
            updateWorkspace({ ...activeWorkspace, sidebarItems: ids });
          } : undefined}
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      </Sidebar>
  );
}
