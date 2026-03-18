"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  widgetCategories,
  widgetDefinitions,
  getWidgetsByCategory,
  type WidgetCategory
} from "./widget-registry";

interface AddWidgetModalProps {
  enabledWidgets: string[];
  onToggleWidget: (widgetId: string) => void;
}

export function AddWidgetModal({ enabledWidgets, onToggleWidget }: AddWidgetModalProps) {
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>(widgetCategories[0].id);

  const categoryWidgets = getWidgetsByCategory(activeCategory);
  const activeCategoryData = widgetCategories.find((c) => c.id === activeCategory);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 rounded-full shadow-lg" size="sm">
          <Plus className="h-4 w-4" />
          <span>Ajouter un widget</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b px-6 py-4">
          <DialogTitle className="text-lg">Ajouter un widget</DialogTitle>
        </DialogHeader>

        <div className="flex h-[420px]">
          {/* Category sidebar */}
          <div className="w-48 shrink-0 border-r">
            <ScrollArea className="h-full">
              <div className="space-y-1 p-3">
                {widgetCategories.map((category) => {
                  const isActive = activeCategory === category.id;
                  const categoryCount = getWidgetsByCategory(category.id).length;
                  const enabledCount = getWidgetsByCategory(category.id).filter((w) =>
                    enabledWidgets.includes(w.id)
                  ).length;

                  return (
                    <button
                      key={category.id}
                      onClick={() => setActiveCategory(category.id)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition-all",
                        isActive
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <div
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: isActive ? category.color : "transparent",
                          border: isActive ? "none" : "1.5px solid currentColor"
                        }}
                      />
                      <span className="flex-1 truncate">{category.name}</span>
                      {enabledCount > 0 && (
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-medium text-white"
                          style={{ backgroundColor: category.color }}
                        >
                          {enabledCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>

          {/* Widget grid */}
          <div className="flex-1">
            <ScrollArea className="h-full">
              <div className="p-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCategory}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.15 }}
                    className="grid grid-cols-2 gap-3"
                  >
                    {categoryWidgets.map((widget) => {
                      const isEnabled = enabledWidgets.includes(widget.id);

                      return (
                        <motion.button
                          key={widget.id}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => onToggleWidget(widget.id)}
                          className={cn(
                            "group relative flex flex-col items-start gap-2 rounded-xl border-2 p-4 text-left transition-all",
                            isEnabled
                              ? "border-primary/30 bg-primary/5"
                              : "border-border hover:border-primary/20 hover:bg-muted/50"
                          )}
                        >
                          {/* Status indicator */}
                          <div
                            className={cn(
                              "absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full transition-all",
                              isEnabled
                                ? "bg-primary text-primary-foreground"
                                : "border border-muted-foreground/30"
                            )}
                          >
                            {isEnabled && <Check className="h-3 w-3" />}
                          </div>

                          <div
                            className="flex h-9 w-9 items-center justify-center rounded-lg"
                            style={{
                              backgroundColor: `${activeCategoryData?.color}15`,
                              color: activeCategoryData?.color
                            }}
                          >
                            <widget.icon className="h-4.5 w-4.5" />
                          </div>

                          <div>
                            <p className="text-sm font-medium pr-5">{widget.name}</p>
                            <p className="text-muted-foreground mt-0.5 text-[11px] leading-tight">
                              {isEnabled ? (
                                <span style={{ color: activeCategoryData?.color }}>Ajouté</span>
                              ) : (
                                widget.description
                              )}
                            </p>
                          </div>
                        </motion.button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>

                {categoryWidgets.length === 0 && (
                  <div className="flex h-40 items-center justify-center text-muted-foreground text-sm">
                    Aucun widget disponible dans cette catégorie
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t px-6 py-3 flex items-center justify-between">
          <p className="text-muted-foreground text-xs">
            {enabledWidgets.length} widget{enabledWidgets.length > 1 ? "s" : ""} actif{enabledWidgets.length > 1 ? "s" : ""}
          </p>
          <Button size="sm" onClick={() => setOpen(false)}>
            Terminé
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
