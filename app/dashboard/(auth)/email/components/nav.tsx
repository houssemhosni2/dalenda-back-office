"use client";

import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface NavProps {
  isCollapsed: boolean;
  links: {
    title: string;
    label?: string;
    icon: LucideIcon;
    dot?: ReactNode;
    iconColor?: string;
    variant: "default" | "ghost";
    onClick?: () => void;
  }[];
}

export function Nav({ links, isCollapsed }: NavProps) {
  return (
    <div
      data-collapsed={isCollapsed}
      className="group flex flex-col gap-4 py-2 data-[collapsed=true]:py-2">
      <nav className="grid gap-1 px-2 group-[[data-collapsed=true]]:justify-center group-[[data-collapsed=true]]:px-2">
        {links.map((link, index) =>
          isCollapsed ? (
            <Tooltip key={index} delayDuration={0}>
              <TooltipTrigger asChild>
                <button
                  onClick={link.onClick}
                  className={cn(
                    buttonVariants({ variant: link.variant, size: "icon" }),
                    "h-9 w-9 cursor-pointer",
                    link.variant === "ghost" && "hover:bg-primary/10 hover:text-primary",
                    link.variant === "default" &&
                      "bg-primary text-primary-foreground hover:bg-primary/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
                  )}>
                    {link.dot ?? <link.icon className="size-4" style={link.iconColor ? { color: link.iconColor, fill: link.iconColor } : undefined} />}
                  <span className="sr-only">{link.title}</span> 
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="flex items-center gap-4">
                {link.title}
                {link.label && <span className="text-muted-foreground ml-auto">{link.label}</span>}
              </TooltipContent>
            </Tooltip>
          ) : (
            <button
              key={index}
              onClick={link.onClick}
              className={cn(
                buttonVariants({ variant: link.variant, size: "sm" }),
                "justify-start cursor-pointer",
                link.variant === "ghost" && "hover:bg-primary/10 hover:text-primary",
                link.variant === "default" &&
                  "bg-primary text-primary-foreground hover:bg-primary/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
              )}>
              {link.dot ?? <link.icon className="mr-2 h-4 w-4" style={link.iconColor ? { color: link.iconColor, fill: link.iconColor } : undefined} />}
              {link.title}
              {link.label && (
                <span
                  className={cn(
                    "ml-auto",
                    link.variant === "default" && "text-background dark:text-white"
                  )}>
                  {link.label}
                </span>
              )}
            </button>
          )
        )}
      </nav>
    </div>
  );
}
