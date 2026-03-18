"use client";

import { motion } from "motion/react";
import {
  Plus,
  MessageSquare,
  FileText,
  CalendarPlus,
  Image,
  Zap,
  Send,
  Lightbulb
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";

const actions = [
  {
    icon: Plus,
    label: "Nouvelle tâche",
    href: "/dashboard/apps/kanban",
    color: "bg-blue-500",
    lightColor: "bg-blue-500/10 group-hover:bg-blue-500/20",
    textColor: "text-blue-500"
  },
  {
    icon: MessageSquare,
    label: "Chat IA",
    href: "/dashboard/apps/ai-chat-v2",
    color: "bg-emerald-500",
    lightColor: "bg-emerald-500/10 group-hover:bg-emerald-500/20",
    textColor: "text-emerald-500"
  },
  {
    icon: FileText,
    label: "Nouvelle note",
    href: "/dashboard/apps/notes",
    color: "bg-amber-500",
    lightColor: "bg-amber-500/10 group-hover:bg-amber-500/20",
    textColor: "text-amber-500"
  },
  {
    icon: CalendarPlus,
    label: "Événement",
    href: "/dashboard/apps/calendar",
    color: "bg-purple-500",
    lightColor: "bg-purple-500/10 group-hover:bg-purple-500/20",
    textColor: "text-purple-500"
  },
  {
    icon: Image,
    label: "Générer image",
    href: "/dashboard/apps/ai-image/generator",
    color: "bg-pink-500",
    lightColor: "bg-pink-500/10 group-hover:bg-pink-500/20",
    textColor: "text-pink-500"
  },
  {
    icon: Zap,
    label: "Automatiser",
    href: "/dashboard/apps/automatisation",
    color: "bg-orange-500",
    lightColor: "bg-orange-500/10 group-hover:bg-orange-500/20",
    textColor: "text-orange-500"
  },
  {
    icon: Send,
    label: "Envoyer email",
    href: "/dashboard/apps/mail",
    color: "bg-cyan-500",
    lightColor: "bg-cyan-500/10 group-hover:bg-cyan-500/20",
    textColor: "text-cyan-500"
  },
  {
    icon: Lightbulb,
    label: "Proposer idée",
    href: "/dashboard/apps/boite-a-idees",
    color: "bg-yellow-500",
    lightColor: "bg-yellow-500/10 group-hover:bg-yellow-500/20",
    textColor: "text-yellow-500"
  }
];

export function QuickActionsBar() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="flex items-center gap-2 overflow-x-auto pb-1"
    >
      <TooltipProvider delayDuration={200}>
        {actions.map((action, index) => (
          <Tooltip key={action.label}>
            <TooltipTrigger asChild>
              <motion.a
                href={action.href}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 + index * 0.04 }}
                className={`group flex shrink-0 items-center gap-2.5 rounded-full border px-4 py-2 transition-all hover:shadow-md ${action.lightColor}`}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full ${action.color} text-white shadow-sm`}
                >
                  <action.icon className="h-3.5 w-3.5" />
                </div>
                <span className="text-sm font-medium whitespace-nowrap">
                  {action.label}
                </span>
              </motion.a>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              {action.label}
            </TooltipContent>
          </Tooltip>
        ))}
      </TooltipProvider>
    </motion.div>
  );
}

// Keep backward compatibility
export function QuickActionsCard() {
  return <QuickActionsBar />;
}
