"use client";

import { useState, useEffect, useCallback, type ComponentType } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, GripVertical, Lock, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import { AddWidgetModal } from "./add-widget-modal";
import { BackgroundCustomizerButton } from "./dashboard-background";
import {
  defaultEnabledWidgets,
  getWidgetById
} from "./widget-registry";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  DragOverlay
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// Widget component imports
import { TasksSummaryCard } from "./tasks-summary";
import { UpcomingEventsCard } from "./upcoming-events";
import { AIUsageCard } from "./ai-usage-card";
import { RecentNotesCard } from "./recent-notes";
import { StorageCard } from "./storage-card";
import { ActivityTimelineCard } from "./activity-timeline";
import { WeeklyProgressChart } from "./weekly-progress";
import { ModuleUsageCard } from "./module-usage";
import { TrendingIdeasCard } from "./trending-ideas";
import { FormationsProgressCard } from "./formations-progress";
import { AIConversationsCard } from "./ai-conversations";
import { AIImagesCard } from "./ai-images-card";
import { RecentEmailsCard } from "./recent-emails";
import { AutomationsStatusCard } from "./automations-status";

// Map widget IDs to components
const widgetComponents: Record<string, ComponentType> = {
  "tasks-summary": TasksSummaryCard,
  "upcoming-events": UpcomingEventsCard,
  "ai-usage": AIUsageCard,
  "recent-notes": RecentNotesCard,
  "storage": StorageCard,
  "activity-timeline": ActivityTimelineCard,
  "weekly-progress": WeeklyProgressChart,
  "module-usage": ModuleUsageCard,
  "trending-ideas": TrendingIdeasCard,
  "formations-progress": FormationsProgressCard,
  "ai-conversations": AIConversationsCard,
  "ai-images": AIImagesCard,
  "recent-emails": RecentEmailsCard,
  "automations-status": AutomationsStatusCard
};

const DEFAULT_STORAGE_KEY = "jaido-dashboard-widgets";

function loadWidgets(key: string, fallback: string[]): string[] {
  if (typeof window === "undefined") return fallback;
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (id: string) => id !== "welcome" && id !== "quick-actions"
        );
      }
    }
  } catch {}
  return fallback;
}

function saveWidgets(key: string, widgets: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(widgets));
  } catch {}
}

// ─── Sortable Widget Item ────────────────────────────────────────────────────

interface SortableWidgetProps {
  id: string;
  colSpan: number;
  isEditMode: boolean;
  onRemove: (id: string) => void;
}

function SortableWidget({
  id,
  colSpan,
  isEditMode,
  onRemove
}: SortableWidgetProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id, disabled: !isEditMode });

  const Component = widgetComponents[id];
  if (!Component) return null;

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    gridColumn: `span ${colSpan} / span ${colSpan}`,
    zIndex: isDragging ? 50 : undefined
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group/widget relative ${
        isDragging ? "opacity-50" : ""
      } ${isEditMode ? "cursor-default" : ""}`}
    >
      {/* Edit mode overlay controls */}
      {isEditMode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-20 rounded-xl border-2 border-dashed border-primary/30 bg-primary/[0.02] pointer-events-none"
        />
      )}

      {/* Drag handle - top left */}
      {isEditMode && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute -left-2 -top-2 z-30"
        >
          <button
            {...attributes}
            {...listeners}
            className="flex h-7 w-7 cursor-grab items-center justify-center rounded-full border-2 border-primary/20 bg-background shadow-md transition-colors hover:border-primary hover:bg-primary/10 active:cursor-grabbing"
          >
            <GripVertical className="h-3.5 w-3.5 text-primary" />
          </button>
        </motion.div>
      )}

      {/* Remove button - top right */}
      {isEditMode && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute -right-2 -top-2 z-30"
        >
          <button
            onClick={() => onRemove(id)}
            className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-destructive/20 bg-background shadow-md transition-colors hover:border-destructive hover:bg-destructive/10"
          >
            <X className="h-3.5 w-3.5 text-destructive" />
          </button>
        </motion.div>
      )}

      {/* Non-edit mode: subtle X on hover */}
      {!isEditMode && (
        <Button
          variant="outline"
          size="icon"
          className="absolute -right-2 -top-2 z-10 h-6 w-6 rounded-full border-2 bg-background opacity-0 shadow-md transition-opacity group-hover/widget:opacity-100"
          onClick={() => onRemove(id)}
        >
          <X className="h-3 w-3" />
        </Button>
      )}

      {/* Widget content - disable pointer events during edit mode to prevent accidental clicks */}
      <div className={isEditMode ? "pointer-events-none" : ""}>
        <Component />
      </div>
    </div>
  );
}

// ─── Drag Overlay Widget (ghost preview) ─────────────────────────────────────

function DragOverlayWidget({ id }: { id: string }) {
  const Component = widgetComponents[id];
  if (!Component) return null;

  return (
    <div className="rounded-xl shadow-2xl ring-2 ring-primary/20 opacity-90 pointer-events-none">
      <Component />
    </div>
  );
}

// ─── Build Rows ──────────────────────────────────────────────────────────────

function buildRows(widgetIds: string[]) {
  const rows: { id: string; colSpan: number }[][] = [];
  let currentRow: { id: string; colSpan: number }[] = [];
  let currentCols = 0;

  for (const id of widgetIds) {
    const def = getWidgetById(id);
    if (!def) continue;

    const span = def.colSpan;

    if (span === 12) {
      if (currentRow.length > 0) {
        rows.push(currentRow);
        currentRow = [];
        currentCols = 0;
      }
      rows.push([{ id, colSpan: span }]);
      continue;
    }

    if (currentCols + span > 12) {
      rows.push(currentRow);
      currentRow = [];
      currentCols = 0;
    }

    currentRow.push({ id, colSpan: span });
    currentCols += span;
  }

  if (currentRow.length > 0) {
    rows.push(currentRow);
  }

  return rows;
}

// ─── Dashboard Grid ──────────────────────────────────────────────────────────

interface DashboardGridProps {
  /** localStorage key used to persist the widget list. Defaults to the admin dashboard key. */
  storageKey?: string;
  /** Widgets shown on first visit (when nothing is stored under `storageKey`). */
  initialWidgets?: string[];
}

export function DashboardGrid({
  storageKey = DEFAULT_STORAGE_KEY,
  initialWidgets = defaultEnabledWidgets,
}: DashboardGridProps = {}) {
  const [enabledWidgets, setEnabledWidgets] =
    useState<string[]>(initialWidgets);
  const [mounted, setMounted] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  useEffect(() => {
    setEnabledWidgets(loadWidgets(storageKey, initialWidgets));
    setMounted(true);
  }, [storageKey, initialWidgets]);

  const handleToggleWidget = useCallback((widgetId: string) => {
    setEnabledWidgets((prev) => {
      const next = prev.includes(widgetId)
        ? prev.filter((id) => id !== widgetId)
        : [...prev, widgetId];
      saveWidgets(storageKey, next);
      return next;
    });
  }, [storageKey]);

  const handleRemoveWidget = useCallback((widgetId: string) => {
    setEnabledWidgets((prev) => {
      const next = prev.filter((id) => id !== widgetId);
      saveWidgets(storageKey, next);
      return next;
    });
  }, [storageKey]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  }, []);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setEnabledWidgets((prev) => {
        const oldIndex = prev.indexOf(active.id as string);
        const newIndex = prev.indexOf(over.id as string);
        const next = arrayMove(prev, oldIndex, newIndex);
        saveWidgets(storageKey, next);
        return next;
      });
    }
  }, [storageKey]);

  const handleDragCancel = useCallback(() => {
    setActiveId(null);
  }, []);

  if (!mounted) {
    return null;
  }

  const rows = buildRows(enabledWidgets);

  return (
    <div className="space-y-4">
      {/* Header with controls */}
      <div className="flex items-center justify-end gap-2">
        <BackgroundCustomizerButton />

        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={isEditMode ? "default" : "outline"}
                size="sm"
                onClick={() => setIsEditMode(!isEditMode)}
                className={`gap-2 transition-all ${
                  isEditMode
                    ? "bg-primary text-primary-foreground shadow-lg"
                    : ""
                }`}
              >
                {isEditMode ? (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>Verrouiller</span>
                  </>
                ) : (
                  <>
                    <Unlock className="h-4 w-4" />
                    <span>Réorganiser</span>
                  </>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {isEditMode
                ? "Cliquez pour verrouiller la disposition"
                : "Glissez-déposez les widgets pour les réorganiser"}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <AddWidgetModal
          enabledWidgets={enabledWidgets}
          onToggleWidget={handleToggleWidget}
        />
      </div>

      {/* Edit mode banner */}
      <AnimatePresence>
        {isEditMode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                <GripVertical className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">Mode réorganisation actif</p>
                <p className="text-xs text-muted-foreground">
                  Glissez les widgets par la poignée{" "}
                  <GripVertical className="inline h-3 w-3" /> pour les
                  réorganiser. Cliquez sur{" "}
                  <X className="inline h-3 w-3 text-destructive" /> pour
                  retirer.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Widget grid with DnD */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext
          items={enabledWidgets}
          strategy={rectSortingStrategy}
        >
          {rows.map((row, rowIndex) => (
            <div
              key={`row-${rowIndex}-${row.map((w) => w.id).join("-")}`}
              className="gap-4 space-y-4 lg:grid lg:grid-cols-12 lg:space-y-0 mb-4"
            >
              {row.map((widget) => (
                <SortableWidget
                  key={widget.id}
                  id={widget.id}
                  colSpan={widget.colSpan}
                  isEditMode={isEditMode}
                  onRemove={handleRemoveWidget}
                />
              ))}
            </div>
          ))}
        </SortableContext>

        {/* Drag overlay - shows a preview while dragging */}
        <DragOverlay dropAnimation={null}>
          {activeId ? <DragOverlayWidget id={activeId} /> : null}
        </DragOverlay>
      </DndContext>

      {/* Empty state */}
      {enabledWidgets.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-16 text-center"
        >
          <p className="text-muted-foreground text-sm">
            Votre tableau de bord est vide.
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            Cliquez sur &quot;Ajouter un widget&quot; pour personnaliser votre
            espace.
          </p>
        </motion.div>
      )}
    </div>
  );
}
