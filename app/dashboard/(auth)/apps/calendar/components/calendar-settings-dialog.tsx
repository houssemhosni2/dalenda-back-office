"use client";

import { useState } from "react";
import { Settings } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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
import { useCalendarSettings } from "../use-calendar-settings";

const PRESETS = [
  { label: "Bureau (8h-18h)", start: 8, end: 18 },
  { label: "\u00c9tendu (7h-22h)", start: 7, end: 22 },
  { label: "Nuit (20h-6h)", start: 20, end: 6 },
  { label: "Journ\u00e9e compl\u00e8te (0h-23h)", start: 0, end: 24 },
];

function formatHour(h: number) {
  return `${h}:00`;
}

export function CalendarSettingsDialog() {
  const { startHour, endHour, setRange } = useCalendarSettings();
  const [open, setOpen] = useState(false);
  const [localStart, setLocalStart] = useState(startHour);
  const [localEnd, setLocalEnd] = useState(endHour);

  const handleSave = () => {
    setRange(localStart, localEnd);
    toast.success("Param\u00e8tres enregistr\u00e9s");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v) { setLocalStart(startHour); setLocalEnd(endHour); } }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 max-[479px]:h-8">
          <Settings className="opacity-60 sm:-ms-1" size={16} aria-hidden="true" />
          <span className="max-sm:sr-only">Param{'\u00e8tres'}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Param{'\u00e8tres'} de l&apos;agenda</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Time range selectors */}
          <div className="space-y-3">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {"Plage horaire affich\u00e9e"}
            </span>
            <div className="flex items-center gap-3">
              <div className="flex-1 space-y-1">
                <label className="text-xs text-muted-foreground">{"D\u00e9but"}</label>
                <Select value={String(localStart)} onValueChange={(v) => setLocalStart(Number(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 24 }, (_, i) => (
                      <SelectItem key={i} value={String(i)}>{formatHour(i)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <span className="mt-5 text-muted-foreground">&rarr;</span>
              <div className="flex-1 space-y-1">
                <label className="text-xs text-muted-foreground">Fin</label>
                <Select value={String(localEnd)} onValueChange={(v) => setLocalEnd(Number(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 24 }, (_, i) => i + 1).map((i) => (
                      <SelectItem key={i} value={String(i)}>{formatHour(i)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Presets */}
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => {
              const active = localStart === preset.start && localEnd === preset.end;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => { setLocalStart(preset.start); setLocalEnd(preset.end); }}
                  className={cn(
                    "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                    active ? "border-primary bg-primary text-primary-foreground" : "border-input hover:bg-accent"
                  )}>
                  {preset.label}
                </button>
              );
            })}
          </div>

          <Button className="w-full" onClick={handleSave}>
            Enregistrer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
